package identity

import (
	"context"
	"database/sql"
	"fmt"
	"os"
	"testing"

	_ "github.com/go-sql-driver/mysql"
)

func TestIsolatedIdentityRepository(t *testing.T) {
	if os.Getenv("MVP1B_DB_INTEGRATION") != "true" {
		t.Skip("set MVP1B_DB_INTEGRATION=true for isolated database verification")
	}
	if os.Getenv("DB_NAME") != "mk_pos_test" || os.Getenv("DB_APPROVED_NAME") != "mk_pos_test" {
		t.Fatal("integration guard requires mk_pos_test")
	}
	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?parseTime=true&charset=utf8mb4", os.Getenv("DB_USER"), os.Getenv("DB_PASSWORD"), os.Getenv("DB_HOST"), os.Getenv("DB_PORT"), os.Getenv("DB_NAME"))
	db, err := sql.Open("mysql", dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	if err := db.PingContext(context.Background()); err != nil {
		t.Fatal(err)
	}
	r := MySQLRepository{DB: db}
	ctx := context.Background()
	suffix := fmt.Sprintf("%d", os.Getpid())
	outletID, err := r.CreateOutlet(ctx, Outlet{Code: "TEST-" + suffix, Name: "MVP1B Test", Active: true})
	if err != nil {
		t.Fatal(err)
	}
	defer db.ExecContext(ctx, "DELETE FROM mk_pos_outlets WHERE id = ?", outletID)
	userID, err := r.CreateUser(ctx, User{Username: "test-" + suffix, DisplayName: "MVP1B Test", OutletID: outletID, Active: true})
	if err != nil {
		t.Fatal(err)
	}
	roleID, err := r.CreateRole(ctx, Role{Code: "test-" + suffix, Name: "MVP1B Test", Active: true})
	if err != nil {
		t.Fatal(err)
	}
	permissionID, err := r.CreatePermission(ctx, Permission{Code: "test.read." + suffix, Name: "MVP1B Test", Active: true})
	if err != nil {
		t.Fatal(err)
	}
	if err := r.AssignRole(ctx, userID, roleID); err != nil {
		t.Fatal(err)
	}
	if err := r.GrantPermission(ctx, roleID, permissionID); err != nil {
		t.Fatal(err)
	}
	loaded, err := r.GetUser(ctx, userID, outletID)
	if err != nil {
		t.Fatal(err)
	}
	if !HasPermission(loaded, "test.read."+suffix) {
		t.Fatal("expected permission in isolated repository read")
	}
	if err := r.UpdateUser(ctx, User{ID: userID, Username: "updated-" + suffix, DisplayName: "Updated", OutletID: outletID, Active: true}); err != nil {
		t.Fatal(err)
	}
	updated, err := r.GetUser(ctx, userID, outletID)
	if err != nil || updated.Username != "updated-"+suffix {
		t.Fatalf("user update not persisted: %v", err)
	}
	if _, err := r.GetUser(ctx, userID, outletID+1); err == nil {
		t.Fatal("outlet mismatch must deny")
	}
	if _, err := db.ExecContext(ctx, "UPDATE mk_pos_outlets SET is_active = 0 WHERE id = ?", outletID); err != nil {
		t.Fatal(err)
	}
	loaded, err = r.GetUser(ctx, userID, outletID)
	if err != nil {
		t.Fatal(err)
	}
	if HasPermission(loaded, "test.read."+suffix) {
		t.Fatal("inactive outlet must deny")
	}
	_, _ = db.ExecContext(ctx, "DELETE FROM mk_pos_role_permissions WHERE role_id = ?", roleID)
	_, _ = db.ExecContext(ctx, "DELETE FROM mk_pos_user_roles WHERE user_id = ?", userID)
	_, _ = db.ExecContext(ctx, "DELETE FROM mk_pos_permissions WHERE id = ?", permissionID)
	_, _ = db.ExecContext(ctx, "DELETE FROM mk_pos_roles WHERE id = ?", roleID)
	_, _ = db.ExecContext(ctx, "DELETE FROM mk_pos_users WHERE id = ?", userID)
}

func TestIsolatedIdentityConstraintsRejectInvalidRelations(t *testing.T) {
	if os.Getenv("MVP1B_DB_INTEGRATION") != "true" {
		t.Skip("set MVP1B_DB_INTEGRATION=true for isolated database verification")
	}
	if os.Getenv("DB_NAME") != "mk_pos_test" || os.Getenv("DB_APPROVED_NAME") != "mk_pos_test" {
		t.Fatal("integration guard requires mk_pos_test")
	}
	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?parseTime=true&charset=utf8mb4", os.Getenv("DB_USER"), os.Getenv("DB_PASSWORD"), os.Getenv("DB_HOST"), os.Getenv("DB_PORT"), os.Getenv("DB_NAME"))
	db, err := sql.Open("mysql", dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	ctx := context.Background()
	r := MySQLRepository{DB: db}
	suffix := fmt.Sprintf("%d", os.Getpid())
	outletID, err := r.CreateOutlet(ctx, Outlet{Code: "CONSTRAINT-" + suffix, Name: "Constraint Test", Active: true})
	if err != nil {
		t.Fatal(err)
	}
	defer db.ExecContext(ctx, "DELETE FROM mk_pos_outlets WHERE id = ?", outletID)
	if _, err := r.CreateOutlet(ctx, Outlet{Code: "CONSTRAINT-" + suffix, Name: "Duplicate", Active: true}); err == nil {
		t.Fatal("duplicate outlet code must be rejected")
	}
	if _, err := r.CreateUser(ctx, User{Username: "invalid-" + suffix, DisplayName: "Invalid", OutletID: outletID + 999999, Active: true}); err == nil {
		t.Fatal("user with unknown outlet must be rejected")
	}
}

func TestIsolatedIdentityLookupUsesConsistentSnapshotAcrossConcurrentChange(t *testing.T) {
	if os.Getenv("MVP1B_DB_INTEGRATION") != "true" {
		t.Skip("set MVP1B_DB_INTEGRATION=true for isolated database verification")
	}
	if os.Getenv("DB_NAME") != "mk_pos_test" || os.Getenv("DB_APPROVED_NAME") != "mk_pos_test" {
		t.Fatal("integration guard requires mk_pos_test")
	}
	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?parseTime=true&charset=utf8mb4", os.Getenv("DB_USER"), os.Getenv("DB_PASSWORD"), os.Getenv("DB_HOST"), os.Getenv("DB_PORT"), os.Getenv("DB_NAME"))
	readerDB, err := sql.Open("mysql", dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer readerDB.Close()
	writerDB, err := sql.Open("mysql", dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer writerDB.Close()
	ctx := context.Background()
	reader := MySQLRepository{DB: readerDB}
	writer := MySQLRepository{DB: writerDB}
	suffix := fmt.Sprintf("%d", os.Getpid())
	outletID, err := writer.CreateOutlet(ctx, Outlet{Code: "SNAP-" + suffix, Name: "Snapshot Test", Active: true})
	if err != nil {
		t.Fatal(err)
	}
	defer readerDB.ExecContext(ctx, "DELETE FROM mk_pos_outlets WHERE id = ?", outletID)
	userID, err := writer.CreateUser(ctx, User{Username: "snapshot-" + suffix, DisplayName: "Snapshot Test", OutletID: outletID, Active: true})
	if err != nil {
		t.Fatal(err)
	}
	roleID, err := writer.CreateRole(ctx, Role{Code: "snapshot-" + suffix, Name: "Snapshot Test", Active: true})
	if err != nil {
		t.Fatal(err)
	}
	permissionID, err := writer.CreatePermission(ctx, Permission{Code: "snapshot.read." + suffix, Name: "Snapshot Test", Active: true})
	if err != nil {
		t.Fatal(err)
	}
	if err := writer.AssignRole(ctx, userID, roleID); err != nil {
		t.Fatal(err)
	}
	if err := writer.GrantPermission(ctx, roleID, permissionID); err != nil {
		t.Fatal(err)
	}

	changeStarted := make(chan struct{})
	commitChange := make(chan struct{})
	writerTx, err := writerDB.BeginTx(ctx, &sql.TxOptions{Isolation: sql.LevelRepeatableRead})
	if err != nil {
		t.Fatal(err)
	}
	go func() {
		if _, err := writerTx.ExecContext(ctx, "UPDATE mk_pos_outlets SET is_active = 0 WHERE id = ?", outletID); err != nil {
			t.Errorf("writer update: %v", err)
		}
		close(changeStarted)
		<-commitChange
		if err := writerTx.Commit(); err != nil {
			t.Errorf("writer commit: %v", err)
		}
	}()
	<-changeStarted
	beforeCommit, err := reader.GetUser(ctx, userID, outletID)
	if err != nil {
		t.Fatal(err)
	}
	if !HasPermission(beforeCommit, "snapshot.read."+suffix) {
		t.Fatal("reader should see one consistent pre-commit snapshot")
	}
	close(commitChange)
	if _, err := writer.GetUser(ctx, userID, outletID); err != nil {
		t.Fatal(err)
	}
	afterCommit, err := reader.GetUser(ctx, userID, outletID)
	if err != nil {
		t.Fatal(err)
	}
	if HasPermission(afterCommit, "snapshot.read."+suffix) {
		t.Fatal("subsequent lookup must observe committed inactive outlet")
	}
	if _, err := reader.GetUser(ctx, userID, outletID+1); err == nil {
		t.Fatal("outlet mismatch must deny")
	}
	_, _ = readerDB.ExecContext(ctx, "DELETE FROM mk_pos_role_permissions WHERE role_id = ?", roleID)
	_, _ = readerDB.ExecContext(ctx, "DELETE FROM mk_pos_user_roles WHERE user_id = ?", userID)
	_, _ = readerDB.ExecContext(ctx, "DELETE FROM mk_pos_permissions WHERE id = ?", permissionID)
	_, _ = readerDB.ExecContext(ctx, "DELETE FROM mk_pos_roles WHERE id = ?", roleID)
	_, _ = readerDB.ExecContext(ctx, "DELETE FROM mk_pos_users WHERE id = ?", userID)
}
