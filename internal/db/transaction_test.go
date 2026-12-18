package db_test

import (
	"context"
	"database/sql"
	"database/sql/driver"
	"errors"
	"sync"
	"testing"

	"mk-pos/internal/db"
)

type transactionState struct {
	mu         sync.Mutex
	committed  int
	rolledBack int
}

type transactionDriver struct{ state *transactionState }
type transactionConn struct{ state *transactionState }
type transaction struct{ state *transactionState }

func (d transactionDriver) Open(string) (driver.Conn, error) {
	return transactionConn{state: d.state}, nil
}
func (c transactionConn) Prepare(string) (driver.Stmt, error) {
	return nil, errors.New("not supported")
}
func (c transactionConn) Close() error              { return nil }
func (c transactionConn) Begin() (driver.Tx, error) { return transaction{state: c.state}, nil }
func (c transactionConn) BeginTx(context.Context, driver.TxOptions) (driver.Tx, error) {
	return transaction{state: c.state}, nil
}
func (t transaction) Commit() error {
	t.state.mu.Lock()
	defer t.state.mu.Unlock()
	t.state.committed++
	return nil
}
func (t transaction) Rollback() error {
	t.state.mu.Lock()
	defer t.state.mu.Unlock()
	t.state.rolledBack++
	return nil
}

func TestWithTransactionCommitsSuccessfulWorkAndRollsBackFailures(t *testing.T) {
	state := &transactionState{}
	name := "mvp_transaction_test"
	sql.Register(name, transactionDriver{state: state})
	database, err := sql.Open(name, "")
	if err != nil {
		t.Fatal(err)
	}
	defer database.Close()

	if err := db.WithTransaction(context.Background(), database, func(context.Context, *sql.Tx) error { return nil }); err != nil {
		t.Fatalf("successful transaction error = %v", err)
	}
	if err := db.WithTransaction(context.Background(), database, func(context.Context, *sql.Tx) error { return errors.New("expected failure") }); err == nil {
		t.Fatal("failed transaction returned nil")
	}
	state.mu.Lock()
	defer state.mu.Unlock()
	if state.committed != 1 || state.rolledBack != 1 {
		t.Fatalf("commit/rollback counts = %d/%d, want 1/1", state.committed, state.rolledBack)
	}
}
