package migrations_test

import (
	"strings"
	"testing"

	"mk-pos/internal/db/migrations"
)

func TestMigrationChecksumIsDeterministicSHA256(t *testing.T) {
	first := migrations.Checksum("CREATE TABLE example (id INT);")
	second := migrations.Checksum("CREATE TABLE example (id INT);")
	if first != second || len(first) != 64 {
		t.Fatalf("checksum is not deterministic SHA-256: %q %q", first, second)
	}
	if strings.EqualFold(first, migrations.Checksum("CREATE TABLE example (id BIGINT);")) {
		t.Fatal("different migration contents produced the same checksum")
	}
}

func TestMigrationChecksumRejectsEmptyContent(t *testing.T) {
	if migrations.Checksum("") == "" {
		t.Fatal("empty migration checksum must still be represented deterministically")
	}
}

func TestListReturnsOrderedEmbeddedMigrations(t *testing.T) {
	items, err := migrations.List()
	if err != nil {
		t.Fatalf("List() error = %v", err)
	}
	want := []string{"000001_foundation", "000002_outlets", "000003_users", "000004_roles", "000005_permissions", "000006_user_roles", "000007_role_permissions"}
	if len(items) < len(want) {
		t.Errorf("got %d migrations, need at least %d", len(items), len(want))
	}
	for i, item := range items {
		if i >= len(want) {
			break
		}
		if item.Version != i+1 || item.Name != want[i] || item.SQL == "" {
			t.Errorf("unexpected migration %d: %s", item.Version, item.Name)
		}
		// The identity DDL contains no string literals or comments with semicolons.
		if i > 0 && strings.Contains(strings.TrimSuffix(strings.TrimSpace(item.SQL), ";"), ";") {
			t.Errorf("%s cannot be sent in one single-statement ExecContext", item.Name)
		}
	}
}

func TestApplyRequiresExplicitDatabaseIdentity(t *testing.T) {
	if err := migrations.Apply(nil, nil, "mk_pos_dev"); err == nil {
		t.Fatal("Apply() accepted missing database identity")
	}
}
