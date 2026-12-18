package migrations

import (
	"context"
	"fmt"
	"os"
	"sync"
	"testing"
	"time"

	"mk-pos/internal/config"
	database "mk-pos/internal/db"
)

func TestMigrationStateFailsClosedForIncompleteExecution(t *testing.T) {
	if err := validateMigrationState("pending"); err == nil {
		t.Fatal("pending migration state was accepted as complete")
	}
	if err := validateMigrationState("applied"); err != nil {
		t.Fatalf("applied migration state rejected: %v", err)
	}
}

func TestConcurrentRunnersSerializeOnIsolatedDatabase(t *testing.T) {
	if os.Getenv("MVP1A_DB_INTEGRATION") != "true" {
		t.Skip("set MVP1A_DB_INTEGRATION=true for isolated MariaDB verification")
	}
	cfg, err := config.LoadMigrationConfig(os.Getenv)
	if err != nil {
		t.Fatal(err)
	}
	assertIsolatedTestTarget(t, cfg)
	results := make(chan error, 2)
	var wg sync.WaitGroup
	wg.Add(2)
	for i := 0; i < 2; i++ {
		go func() {
			defer wg.Done()
			db, openErr := database.OpenMySQL(cfg)
			if openErr != nil {
				results <- openErr
				return
			}
			defer db.Close()
			results <- Apply(context.Background(), db, cfg.ApprovedDBName)
		}()
	}
	wg.Wait()
	close(results)
	for err := range results {
		if err != nil {
			t.Fatalf("concurrent migration failed: %v", err)
		}
	}
}

func TestActualPartialFailureLeavesDurablePendingState(t *testing.T) {
	if os.Getenv("MVP1A_DB_INTEGRATION") != "true" {
		t.Skip("set MVP1A_DB_INTEGRATION=true for isolated MariaDB verification")
	}
	cfg, err := config.LoadMigrationConfig(os.Getenv)
	if err != nil {
		t.Fatal(err)
	}
	assertIsolatedTestTarget(t, cfg)
	db, err := database.OpenMySQL(cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	if err := Apply(context.Background(), db, cfg.ApprovedDBName); err != nil {
		t.Fatal(err)
	}
	runID := time.Now().UnixNano() % 1000000000
	tableName := fmt.Sprintf("mk_pos_partial_failure_%d", runID)
	t.Logf("fixture table requires administrative cleanup after verification: %s", tableName)
	fixtureSQL := fmt.Sprintf("CREATE TABLE %s (id INT PRIMARY KEY) ENGINE=InnoDB", tableName)
	fixture := Migration{Version: int(900000000 + runID), Name: fmt.Sprintf("%09d_partial_failure_fixture", runID), SQL: fixtureSQL, Checksum: Checksum(fixtureSQL)}
	err = applyMigrationList(context.Background(), db, cfg.ApprovedDBName, []Migration{fixture}, func(Migration) error { return errInjectedAfterDDL })
	if err == nil {
		t.Fatal("expected injected failure after DDL")
	}
	var state string
	if scanErr := db.QueryRow("SELECT state FROM mk_pos_schema_migrations WHERE version = ?", fixture.Version).Scan(&state); scanErr != nil {
		t.Fatal(scanErr)
	}
	if state != migrationStatePending {
		t.Fatalf("state = %q, want pending", state)
	}
	var tableCount int
	if scanErr := db.QueryRow("SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND ENGINE = 'InnoDB'", tableName).Scan(&tableCount); scanErr != nil || tableCount != 1 {
		t.Fatalf("fixture DDL was not durable: count=%d err=%v", tableCount, scanErr)
	}
	var columnCount int
	if scanErr := db.QueryRow("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = 'id' AND DATA_TYPE = 'int'", tableName).Scan(&columnCount); scanErr != nil || columnCount != 1 {
		t.Fatalf("fixture schema was not fully verified: count=%d err=%v", columnCount, scanErr)
	}
	var storedChecksum string
	if scanErr := db.QueryRow("SELECT checksum FROM mk_pos_schema_migrations WHERE version = ?", fixture.Version).Scan(&storedChecksum); scanErr != nil || storedChecksum != fixture.Checksum {
		t.Fatalf("fixture checksum changed or missing: %q err=%v", storedChecksum, scanErr)
	}
	if retryErr := applyMigrationList(context.Background(), db, cfg.ApprovedDBName, []Migration{fixture}, nil); retryErr == nil {
		t.Fatal("unsafe retry was accepted")
	}
	var acquired int
	if err := db.QueryRow("SELECT GET_LOCK('mk-pos:schema-migrations', 0)").Scan(&acquired); err != nil || acquired != 1 {
		t.Fatalf("migration lock was not released after failure: acquired=%d err=%v", acquired, err)
	}
	var released int
	if err := db.QueryRow("SELECT RELEASE_LOCK('mk-pos:schema-migrations')").Scan(&released); err != nil || released != 1 {
		t.Fatalf("migration lock release probe failed: released=%d err=%v", released, err)
	}
	// Explicit operator recovery is permitted only after independent schema and checksum inspection.
	if _, recoveryErr := db.Exec("UPDATE mk_pos_schema_migrations SET state = 'applied' WHERE version = ? AND state = 'pending'", fixture.Version); recoveryErr != nil {
		t.Fatal(recoveryErr)
	}
	if recoveryErr := applyMigrationList(context.Background(), db, cfg.ApprovedDBName, []Migration{fixture}, nil); recoveryErr != nil {
		t.Fatalf("verified recovery rerun failed: %v", recoveryErr)
	}
	_, _ = db.Exec("DELETE FROM mk_pos_schema_migrations WHERE version = ?", fixture.Version)
}

func assertIsolatedTestTarget(t *testing.T, cfg config.Config) {
	t.Helper()
	if cfg.ApprovedDBName != "mk_pos_test" || cfg.DBHost != "127.0.0.1" || cfg.DBUser != "mk_pos_test_migrator" {
		t.Fatalf("integration test target is not the approved isolated test environment: host=%q database=%q user=%q", cfg.DBHost, cfg.ApprovedDBName, cfg.DBUser)
	}
}
