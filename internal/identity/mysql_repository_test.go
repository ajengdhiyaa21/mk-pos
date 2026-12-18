package identity

import (
	"context"
	"database/sql"
	"testing"
)

func TestMySQLRepositoryRejectsInvalidScopedLookup(t *testing.T) {
	r := MySQLRepository{}
	if _, err := r.GetUser(context.Background(), 1, 1); err == nil {
		t.Fatal("nil database must fail closed")
	}
	var _ Repository = r
	_ = sql.ErrNoRows
}
