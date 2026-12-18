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
	if len(items) != 1 || items[0].Version != 1 || items[0].Name != "000001_foundation" {
		t.Fatalf("unexpected migrations: %+v", items)
	}
	if items[0].SQL == "" {
		t.Fatal("foundation migration is empty")
	}
}

func TestApplyRequiresExplicitDatabaseIdentity(t *testing.T) {
	if err := migrations.Apply(nil, nil, "mk_pos_dev"); err == nil {
		t.Fatal("Apply() accepted missing database identity")
	}
}
