package session

import (
	"context"
	"errors"
	"testing"

	"mk-pos/internal/domain"
	"mk-pos/internal/service"
	"mk-pos/internal/service/mock"
)

type trustedFixtureSource struct{ userID string }

func (s trustedFixtureSource) UserID(context.Context) (string, error) {
	if s.userID == "" {
		return "", ErrSessionNotFound
	}
	return s.userID, nil
}

type identityFake struct {
	user      domain.User
	employee  domain.Employee
	roles     map[string]domain.Role
	perms     map[string]domain.Permission
	outlets   []domain.Outlet
	userError error
}

func (f *identityFake) GetUser(context.Context, string) (domain.User, error) {
	if f.userError != nil {
		return domain.User{}, f.userError
	}
	return f.user, nil
}
func (f *identityFake) GetEmployee(context.Context, string) (domain.Employee, error) {
	return f.employee, nil
}
func (f *identityFake) GetRole(_ context.Context, id string) (domain.Role, error) {
	role, ok := f.roles[id]
	if !ok {
		return domain.Role{}, service.ErrRoleNotFound
	}
	role.PermissionIDs = append([]string(nil), role.PermissionIDs...)
	return role, nil
}
func (f *identityFake) GetPermission(_ context.Context, id string) (domain.Permission, error) {
	permission, ok := f.perms[id]
	if !ok {
		return domain.Permission{}, service.ErrPermissionNotFound
	}
	return permission, nil
}
func (f *identityFake) ListOutlets(context.Context) ([]domain.Outlet, error) {
	return append([]domain.Outlet(nil), f.outlets...), nil
}

func TestResolverBuildsValidatedContext(t *testing.T) {
	resolver, err := NewResolver(mock.NewIdentityService())
	if err != nil {
		t.Fatal(err)
	}
	resolved, err := resolver.Resolve(context.Background(), trustedFixtureSource{userID: "usr-cashier-mk2"})
	if err != nil {
		t.Fatal(err)
	}
	if resolved.User.ID != "usr-cashier-mk2" || resolved.Employee.ID == "" || resolved.AssignedOutlet.Code != "MK2" {
		t.Fatalf("unexpected resolved context: %+v", resolved)
	}
	if len(resolved.EffectivePermissions) != 1 || resolved.EffectivePermissions[0].ID != "sale.create" {
		t.Fatalf("unexpected effective permissions: %+v", resolved.EffectivePermissions)
	}
	resolved.Roles[0].PermissionIDs[0] = "mutated"
	resolvedAgain, _ := resolver.Resolve(context.Background(), trustedFixtureSource{userID: "usr-cashier-mk2"})
	if resolvedAgain.Roles[0].PermissionIDs[0] == "mutated" {
		t.Fatal("resolved role leaked mutable state")
	}
}

func TestResolverFailsClosedWithoutTrustedSessionOrForInvalidIdentity(t *testing.T) {
	resolver, err := NewResolver(mock.NewIdentityService())
	if err != nil {
		t.Fatal(err)
	}
	for _, tc := range []struct {
		name, userID string
		want         error
	}{
		{"missing", "", ErrSessionNotFound},
		{"unknown user", "usr-missing", ErrSessionNotFound},
		{"inactive", "usr-inactive", ErrInactiveAccount},
	} {
		t.Run(tc.name, func(t *testing.T) {
			_, got := resolver.Resolve(context.Background(), trustedFixtureSource{userID: tc.userID})
			if !errors.Is(got, tc.want) {
				t.Fatalf("error = %v, want %v", got, tc.want)
			}
		})
	}
}

func TestResolverRejectsInconsistentIdentityReferences(t *testing.T) {
	base := identityFake{
		user:     domain.User{ID: "usr-1", EmployeeID: "emp-1", RoleIDs: []string{"role-1"}, OutletID: "out-1", Status: domain.AccountStatusActive},
		employee: domain.Employee{ID: "emp-1"},
		roles:    map[string]domain.Role{"role-1": {ID: "role-1", PermissionIDs: []string{"sale.create"}}},
		perms:    map[string]domain.Permission{"sale.create": {ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeAssignedOutlet}},
		outlets:  []domain.Outlet{{ID: "out-1", Code: "MK2"}},
	}
	cases := []struct {
		name   string
		mutate func(*identityFake)
	}{
		{"mismatched user ID", func(f *identityFake) { f.user.ID = "other" }},
		{"empty employee reference", func(f *identityFake) { f.user.EmployeeID = "" }},
		{"empty roles", func(f *identityFake) { f.user.RoleIDs = nil }},
		{"empty role reference", func(f *identityFake) { f.user.RoleIDs = []string{""} }},
		{"empty permission reference", func(f *identityFake) { f.roles["role-1"] = domain.Role{ID: "role-1", PermissionIDs: []string{""}} }},
		{"mismatched employee", func(f *identityFake) { f.employee.ID = "other" }},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			fixture := base
			fixture.roles = map[string]domain.Role{"role-1": {ID: "role-1", PermissionIDs: []string{"sale.create"}}}
			tc.mutate(&fixture)
			resolver, err := NewResolver(&fixture)
			if err != nil {
				t.Fatal(err)
			}
			if _, err := resolver.Resolve(context.Background(), trustedFixtureSource{userID: "usr-1"}); !errors.Is(err, ErrIdentityResolution) {
				t.Fatalf("error = %v, want identity resolution failure", err)
			}
		})
	}
}

func TestResolverClassifiesUnexpectedServiceFailureAsInternalResolutionError(t *testing.T) {
	fixture := &identityFake{userError: errors.New("database unavailable")}
	resolver, err := NewResolver(fixture)
	if err != nil {
		t.Fatal(err)
	}
	_, err = resolver.Resolve(context.Background(), trustedFixtureSource{userID: "usr-1"})
	if !errors.Is(err, ErrIdentityResolution) || errors.Is(err, ErrSessionNotFound) {
		t.Fatalf("error = %v, want internal identity resolution error", err)
	}
}

func TestResolverReReadsMutableIdentityStateOnEveryResolve(t *testing.T) {
	fixture := &identityFake{
		user:     domain.User{ID: "usr-1", EmployeeID: "emp-1", RoleIDs: []string{"role-1"}, OutletID: "out-1", Status: domain.AccountStatusActive},
		employee: domain.Employee{ID: "emp-1"},
		roles:    map[string]domain.Role{"role-1": {ID: "role-1", PermissionIDs: []string{"sale.create"}}},
		perms:    map[string]domain.Permission{"sale.create": {ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeAssignedOutlet}},
		outlets:  []domain.Outlet{{ID: "out-1", Code: "MK2"}},
	}
	resolver, err := NewResolver(fixture)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := resolver.Resolve(context.Background(), trustedFixtureSource{userID: "usr-1"}); err != nil {
		t.Fatal(err)
	}
	fixture.user.Status = domain.AccountStatusInactive
	if _, err := resolver.Resolve(context.Background(), trustedFixtureSource{userID: "usr-1"}); !errors.Is(err, ErrInactiveAccount) {
		t.Fatalf("status change error = %v", err)
	}
}
