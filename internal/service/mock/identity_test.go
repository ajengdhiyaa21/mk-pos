package mock

import (
	"context"
	"errors"
	"testing"

	"mk-pos/internal/domain"
	"mk-pos/internal/service"
)

func TestIdentityServiceProvidesStableFixturesAndIntegrity(t *testing.T) {
	store := NewIdentityService()
	if err := store.ValidateFixtures(); err != nil {
		t.Fatalf("fixture validation failed: %v", err)
	}

	users := store.ListUsers()
	if len(users) < 8 {
		t.Fatalf("expected minimal identity fixture set, got %d users", len(users))
	}
	if _, ok := users["usr-cashier-mk2"]; !ok {
		t.Fatal("missing MK2 cashier fixture")
	}
	if _, ok := users["usr-cashier-mk5"]; !ok {
		t.Fatal("missing MK5 cashier fixture")
	}
	if users["usr-cashier-mk2"].RoleIDs != nil && len(users["usr-cashier-mk2"].RoleIDs) != 1 {
		t.Fatal("cashier fixture must use one shared cashier role")
	}
	if users["usr-cashier-mk2"].OutletID == users["usr-cashier-mk5"].OutletID {
		t.Fatal("cashier fixtures must have different assigned outlets")
	}
	for id, user := range users {
		if user.Status != domain.AccountStatusActive && user.Status != domain.AccountStatusInactive {
			t.Fatalf("user %s has invalid status %q", id, user.Status)
		}
		if user.OutletID == "" {
			t.Fatalf("user %s has no outlet assignment", id)
		}
	}
}

func TestIdentityServiceImplementsRepositoryReplaceableInterface(t *testing.T) {
	var _ service.IdentityService = NewIdentityService()
	user, err := NewIdentityService().GetUser(context.Background(), "usr-cashier-mk2")
	if err != nil {
		t.Fatalf("GetUser() error = %v", err)
	}
	if user.ID != "usr-cashier-mk2" {
		t.Fatalf("unexpected user ID %q", user.ID)
	}
	if _, err := NewIdentityService().GetUser(context.Background(), "usr-missing"); err == nil {
		t.Fatal("missing user should return an error")
	}
}

func TestIdentityServiceProvidesReadOnlyIdentityLookups(t *testing.T) {
	store := NewIdentityService()
	ctx := context.Background()
	employee, err := store.GetEmployee(ctx, "emp-cashier-mk2")
	if err != nil || employee.ID != "emp-cashier-mk2" {
		t.Fatalf("GetEmployee() = %+v, %v", employee, err)
	}
	role, err := store.GetRole(ctx, "role-cashier")
	if err != nil || role.ID != "role-cashier" || len(role.PermissionIDs) != 1 {
		t.Fatalf("GetRole() = %+v, %v", role, err)
	}
	role.PermissionIDs[0] = "mutated"
	roleAgain, _ := store.GetRole(ctx, "role-cashier")
	if roleAgain.PermissionIDs[0] == "mutated" {
		t.Fatal("role permission slice leaked fixture state")
	}
	permission, err := store.GetPermission(ctx, "sale.create")
	if err != nil || permission.ID != "sale.create" {
		t.Fatalf("GetPermission() = %+v, %v", permission, err)
	}
	if _, err := store.GetEmployee(ctx, "missing"); !errors.Is(err, service.ErrEmployeeNotFound) {
		t.Fatalf("missing employee error = %v", err)
	}
}

func TestIdentityServiceReturnsCopiesNotMutableFixtureReferences(t *testing.T) {
	store := NewIdentityService()
	first, err := store.GetUser(context.Background(), "usr-multi-role")
	if err != nil {
		t.Fatal(err)
	}
	first.RoleIDs[0] = "role-mutated"
	second, err := store.GetUser(context.Background(), "usr-multi-role")
	if err != nil {
		t.Fatal(err)
	}
	if second.RoleIDs[0] == "role-mutated" {
		t.Fatal("fixture was mutated through returned slice")
	}
}

func TestIdentityServiceListsKnownOutlets(t *testing.T) {
	outlets, err := NewIdentityService().ListOutlets(context.Background())
	if err != nil {
		t.Fatalf("ListOutlets() error = %v", err)
	}
	if len(outlets) < 3 {
		t.Fatalf("expected fixture outlets, got %d", len(outlets))
	}
}
