package migrations

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"embed"
	"encoding/hex"
	"errors"
	"fmt"
	"io/fs"
	"regexp"
	"sort"
	"strconv"
	"strings"
)

//go:embed *.sql
var files embed.FS

type Migration struct {
	Version  int
	Name     string
	SQL      string
	Checksum string
}

var filePattern = regexp.MustCompile(`^(\d{6})_([a-z0-9_]+)\.sql$`)

const migrationLockName = "mk-pos:schema-migrations"
const migrationLockTimeoutSeconds = 5
const migrationStateApplied = "applied"
const migrationStatePending = "pending"

var errInjectedAfterDDL = errors.New("injected failure after ddl")

func Checksum(content string) string {
	sum := sha256.Sum256([]byte(content))
	return hex.EncodeToString(sum[:])
}

func validateMigrationState(state string) error {
	if state != migrationStateApplied {
		return fmt.Errorf("migration has incomplete state")
	}
	return nil
}

func List() ([]Migration, error) {
	entries, err := fs.ReadDir(files, ".")
	if err != nil {
		return nil, fmt.Errorf("read migrations: %w", err)
	}
	result := make([]Migration, 0, len(entries))
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		match := filePattern.FindStringSubmatch(entry.Name())
		if match == nil {
			return nil, fmt.Errorf("invalid migration filename %q", entry.Name())
		}
		version, _ := strconv.Atoi(match[1])
		contents, err := fs.ReadFile(files, entry.Name())
		if err != nil {
			return nil, fmt.Errorf("read migration %q: %w", entry.Name(), err)
		}
		checksum := Checksum(string(contents))
		result = append(result, Migration{Version: version, Name: strings.TrimSuffix(entry.Name(), ".sql"), SQL: string(contents), Checksum: checksum})
	}
	sort.Slice(result, func(i, j int) bool { return result[i].Version < result[j].Version })
	for i := 1; i < len(result); i++ {
		if result[i-1].Version == result[i].Version {
			return nil, fmt.Errorf("duplicate migration version %d", result[i].Version)
		}
	}
	return result, nil
}

type queryExecutor interface {
	ExecContext(context.Context, string, ...any) (sql.Result, error)
	QueryRowContext(context.Context, string, ...any) *sql.Row
	QueryContext(context.Context, string, ...any) (*sql.Rows, error)
}

func ValidateDatabaseIdentity(ctx context.Context, database queryExecutor, expectedName string) error {
	if database == nil || strings.TrimSpace(expectedName) == "" {
		return fmt.Errorf("migration database identity is required")
	}
	var actual string
	if err := database.QueryRowContext(ctx, "SELECT DATABASE()").Scan(&actual); err != nil {
		return fmt.Errorf("database identity check failed")
	}
	if actual != expectedName {
		return fmt.Errorf("database identity mismatch")
	}
	return nil
}

// Apply is explicit migration execution. It is never called by normal app startup.
func Apply(ctx context.Context, database *sql.DB, expectedDatabase string) error {
	if database == nil {
		return fmt.Errorf("migration database identity is required")
	}
	conn, err := database.Conn(ctx)
	if err != nil {
		return fmt.Errorf("migration connection unavailable")
	}
	defer conn.Close()
	var acquired int
	if err := conn.QueryRowContext(ctx, "SELECT GET_LOCK(?, ?)", migrationLockName, migrationLockTimeoutSeconds).Scan(&acquired); err != nil || acquired != 1 {
		return fmt.Errorf("migration lock unavailable")
	}
	defer func() { _, _ = conn.ExecContext(context.Background(), "SELECT RELEASE_LOCK(?)", migrationLockName) }()
	if err := ValidateDatabaseIdentity(ctx, conn, expectedDatabase); err != nil {
		return err
	}
	if _, err := conn.ExecContext(ctx, `CREATE TABLE IF NOT EXISTS mk_pos_schema_migrations (
        version INT UNSIGNED NOT NULL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        checksum CHAR(64) NULL,
        state VARCHAR(16) NOT NULL DEFAULT 'applied',
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`); err != nil {
		return fmt.Errorf("migration tracking setup failed")
	}
	if err := ensureChecksumColumn(ctx, conn); err != nil {
		return err
	}
	if err := ensureStateColumn(ctx, conn); err != nil {
		return err
	}
	migrations, err := List()
	if err != nil {
		return err
	}
	for _, migration := range migrations {
		var name string
		var checksum sql.NullString
		var state string
		err := conn.QueryRowContext(ctx, "SELECT name, checksum, state FROM mk_pos_schema_migrations WHERE version = ?", migration.Version).Scan(&name, &checksum, &state)
		if err == sql.ErrNoRows {
			if _, err := conn.ExecContext(ctx, "INSERT INTO mk_pos_schema_migrations (version, name, checksum, state) VALUES (?, ?, ?, ?)", migration.Version, migration.Name, migration.Checksum, migrationStatePending); err != nil {
				return fmt.Errorf("migration pending record failed")
			}
			if _, err := conn.ExecContext(ctx, migration.SQL); err != nil {
				return fmt.Errorf("migration %s failed; recovery inspection required", migration.Name)
			}
			if _, err := conn.ExecContext(ctx, "UPDATE mk_pos_schema_migrations SET state = ? WHERE version = ? AND state = ?", migrationStateApplied, migration.Version, migrationStatePending); err != nil {
				return fmt.Errorf("migration completion record failed")
			}
			continue
		}
		if err != nil {
			return fmt.Errorf("migration status check failed")
		}
		if name != migration.Name {
			return fmt.Errorf("migration history name mismatch for version %d", migration.Version)
		}
		if err := validateMigrationState(state); err != nil {
			return err
		}
		if checksum.Valid && checksum.String != "" {
			if checksum.String != migration.Checksum {
				return fmt.Errorf("migration checksum mismatch for %s", migration.Name)
			}
			continue
		}
		if migration.Version != 1 || migration.Name != "000001_foundation" || !foundationSchemaMatches(ctx, conn) {
			return fmt.Errorf("migration checksum is missing for %s and cannot be safely backfilled", migration.Name)
		}
		if _, err := conn.ExecContext(ctx, "UPDATE mk_pos_schema_migrations SET checksum = ? WHERE version = ? AND (checksum IS NULL OR checksum = '')", migration.Checksum, migration.Version); err != nil {
			return fmt.Errorf("migration checksum backfill failed")
		}
	}
	return nil
}

// applyMigrationList is an internal test seam for isolated failure injection.
// Normal application startup and the public migration entrypoint never provide a hook.
func applyMigrationList(ctx context.Context, database *sql.DB, expectedDatabase string, list []Migration, afterDDL func(Migration) error) error {
	conn, err := database.Conn(ctx)
	if err != nil {
		return fmt.Errorf("migration connection unavailable")
	}
	defer conn.Close()
	var acquired int
	if err := conn.QueryRowContext(ctx, "SELECT GET_LOCK(?, ?)", migrationLockName, migrationLockTimeoutSeconds).Scan(&acquired); err != nil || acquired != 1 {
		return fmt.Errorf("migration lock unavailable")
	}
	defer func() { _, _ = conn.ExecContext(context.Background(), "SELECT RELEASE_LOCK(?)", migrationLockName) }()
	if err := ValidateDatabaseIdentity(ctx, conn, expectedDatabase); err != nil {
		return err
	}
	for _, migration := range list {
		var name, state string
		var checksum sql.NullString
		err := conn.QueryRowContext(ctx, "SELECT name, checksum, state FROM mk_pos_schema_migrations WHERE version = ?", migration.Version).Scan(&name, &checksum, &state)
		if err == nil {
			if name != migration.Name {
				return fmt.Errorf("migration history name mismatch for version %d", migration.Version)
			}
			if err := validateMigrationState(state); err != nil {
				return err
			}
			if checksum.String != migration.Checksum {
				return fmt.Errorf("migration checksum mismatch for %s", migration.Name)
			}
			continue
		}
		if err != sql.ErrNoRows {
			return fmt.Errorf("migration status check failed")
		}
		if _, err := conn.ExecContext(ctx, "INSERT INTO mk_pos_schema_migrations (version, name, checksum, state) VALUES (?, ?, ?, ?)", migration.Version, migration.Name, migration.Checksum, migrationStatePending); err != nil {
			return err
		}
		if _, err := conn.ExecContext(ctx, migration.SQL); err != nil {
			return err
		}
		if afterDDL != nil {
			if err := afterDDL(migration); err != nil {
				return err
			}
		}
		if _, err := conn.ExecContext(ctx, "UPDATE mk_pos_schema_migrations SET state = 'applied' WHERE version = ? AND state = 'pending'", migration.Version); err != nil {
			return err
		}
	}
	return nil
}

func ensureChecksumColumn(ctx context.Context, conn queryExecutor) error {
	var count int
	if err := conn.QueryRowContext(ctx, `SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'mk_pos_schema_migrations' AND COLUMN_NAME = 'checksum'`).Scan(&count); err != nil {
		return fmt.Errorf("migration checksum column check failed")
	}
	if count == 0 {
		if _, err := conn.ExecContext(ctx, "ALTER TABLE mk_pos_schema_migrations ADD COLUMN checksum CHAR(64) NULL AFTER name"); err != nil {
			return fmt.Errorf("migration checksum column setup failed")
		}
	}
	return nil
}

func ensureStateColumn(ctx context.Context, conn queryExecutor) error {
	var count int
	if err := conn.QueryRowContext(ctx, `SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'mk_pos_schema_migrations' AND COLUMN_NAME = 'state'`).Scan(&count); err != nil {
		return fmt.Errorf("migration state column check failed")
	}
	if count == 0 {
		if _, err := conn.ExecContext(ctx, "ALTER TABLE mk_pos_schema_migrations ADD COLUMN state VARCHAR(16) NOT NULL DEFAULT 'applied' AFTER checksum"); err != nil {
			return fmt.Errorf("migration state column setup failed")
		}
	}
	return nil
}

func foundationSchemaMatches(ctx context.Context, conn queryExecutor) bool {
	var engine, collation string
	if err := conn.QueryRowContext(ctx, `SELECT ENGINE, TABLE_COLLATION FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'mk_pos_schema_metadata'`).Scan(&engine, &collation); err != nil || engine != "InnoDB" || collation != "utf8mb4_unicode_ci" {
		return false
	}
	var count int
	if err := conn.QueryRowContext(ctx, `SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'mk_pos_schema_metadata'`).Scan(&count); err != nil || count != 3 {
		return false
	}
	checks := []string{
		`SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'mk_pos_schema_metadata' AND COLUMN_NAME = 'id' AND DATA_TYPE = 'tinyint' AND COLUMN_TYPE LIKE 'tinyint%unsigned'`,
		`SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'mk_pos_schema_metadata' AND COLUMN_NAME = 'application_name' AND DATA_TYPE = 'varchar' AND CHARACTER_MAXIMUM_LENGTH = 64`,
		`SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'mk_pos_schema_metadata' AND COLUMN_NAME = 'created_at' AND DATA_TYPE = 'timestamp'`,
	}
	for _, query := range checks {
		if err := conn.QueryRowContext(ctx, query).Scan(&count); err != nil || count != 1 {
			return false
		}
	}
	return true
}
