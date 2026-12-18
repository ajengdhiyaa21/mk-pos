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
