package authorization

import (
	"errors"
	"testing"

	"mk-pos/internal/domain"
)

func TestEffectivePermissionsUnionOnlyGrantedRolePermissions(t *testing.T) {
	roles := []domain.Role{
		{ID: "role-cashier", PermissionIDs: []string{"sale.create"}},
		{ID: "role-reporting", PermissionIDs: []string{"report.view"}},
	}
	granted := map[string][]domain.Permission{
		"role-cashier": {
			{ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeAssignedOutlet},
			{ID: "payment.verify", Resource: "payment", Action: "verify", Scope: domain.PermissionScopeAssignedOutlet},
		},
		"role-reporting": {{ID: "report.view", Resource: "report", Action: "view", Scope: domain.PermissionScopeReporting}},
	}

	effective := EffectivePermissions(roles, granted)
	if !Can("sale.create", effective) || !Can("report.view", effective) {
		t.Fatalf("expected only granted permissions, got %#v", effective)
	}
	if Can("admin.all", effective) || Can("payment.verify", effective) {
		t.Fatalf("unexpected implicit permission in %#v", effective)
	}
}

func TestAuthorizeRejectsInactiveAndUnknownIdentity(t *testing.T) {
	roles := map[string]domain.Role{"role-cashier": {ID: "role-cashier", PermissionIDs: []string{"sale.create"}}}
	permissions := map[string]domain.Permission{
		"sale.create": {ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeAssignedOutlet},
	}
	request := AccessRequest{Resource: "sale", Action: "create", OutletID: "out-mk2"}
	outlets := map[string]domain.Outlet{
		"out-mk2": {ID: "out-mk2", Code: "MK2", Name: "Demo Outlet MK2", Type: "center"},
	}

	active := domain.User{ID: "usr-active", RoleIDs: []string{"role-cashier"}, OutletID: "out-mk2", Status: domain.AccountStatusActive}
	inactive := active
	inactive.Status = domain.AccountStatusInactive
	if err := Authorize(inactive, roles, permissions, outlets, request); err == nil {
		t.Fatal("inactive account must be denied")
	}
	unknownRole := active
	unknownRole.RoleIDs = []string{"role-unknown"}
	if err := Authorize(unknownRole, roles, permissions, outlets, request); err == nil {
		t.Fatal("unknown role must be denied")
	}
	unknownPermission := map[string]domain.Role{"role-cashier": {ID: "role-cashier", PermissionIDs: []string{"unknown.permission"}}}
	if err := Authorize(active, unknownPermission, permissions, outlets, request); err == nil {
		t.Fatal("unknown permission must be denied")
	}
}

func TestAuthorizeSeparatesReportingFromTransactionScope(t *testing.T) {
	roles := map[string]domain.Role{"role-management": {ID: "role-management", PermissionIDs: []string{"report.view"}}}
	permissions := map[string]domain.Permission{
		"report.view": {ID: "report.view", Resource: "report", Action: "view", Scope: domain.PermissionScopeReporting},
	}
	outlets := map[string]domain.Outlet{
		"out-mk2": {ID: "out-mk2", Code: "MK2", Name: "Demo Outlet MK2", Type: "center"},
		"out-mk5": {ID: "out-mk5", Code: "MK5", Name: "Demo Outlet MK5", Type: "center"},
	}
	user := domain.User{ID: "usr-management", RoleIDs: []string{"role-management"}, OutletID: "out-mk2", Status: domain.AccountStatusActive}
	if err := Authorize(user, roles, permissions, outlets, AccessRequest{Resource: "sale", Action: "create", OutletID: "out-mk5"}); err == nil {
		t.Fatal("reporting permission must not grant transaction authority")
	}
}

func TestPaymentVerificationIsNotImplicit(t *testing.T) {
	roles := map[string]domain.Role{"role-cashier": {ID: "role-cashier", PermissionIDs: []string{"sale.create"}}}
	permissions := map[string]domain.Permission{
		"sale.create":    {ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeAssignedOutlet},
		"payment.verify": {ID: "payment.verify", Resource: "payment", Action: "verify", Scope: domain.PermissionScopeAssignedOutlet},
	}
	outlets := map[string]domain.Outlet{
		"out-mk2": {ID: "out-mk2", Code: "MK2", Name: "Demo Outlet MK2", Type: "center"},
	}
	user := domain.User{ID: "usr-cashier", RoleIDs: []string{"role-cashier"}, OutletID: "out-mk2", Status: domain.AccountStatusActive}
	if err := Authorize(user, roles, permissions, outlets, AccessRequest{Resource: "payment", Action: "verify", OutletID: "out-mk2"}); err == nil {
		t.Fatal("payment.verify must not be granted by declaration alone")
	}
}

func TestSalesRequireValidPermissionAndCenterOutlet(t *testing.T) {
	roles := map[string]domain.Role{"role-cashier": {ID: "role-cashier", PermissionIDs: []string{"sale.create"}}}
	permissions := map[string]domain.Permission{
		"sale.create": {ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeAssignedOutlet},
	}
	outlets := map[string]domain.Outlet{
		"out-mk2": {ID: "out-mk2", Code: "MK2", Name: "Demo Outlet MK2", Type: "center"},
		"out-mk5": {ID: "out-mk5", Code: "MK5", Name: "Demo Outlet MK5", Type: "center"},
		"out-mk3": {ID: "out-mk3", Code: "MK3", Name: "Demo Outlet MK3", Type: "source"},
	}
	user := domain.User{ID: "usr-cashier", RoleIDs: []string{"role-cashier"}, OutletID: "out-mk2", Status: domain.AccountStatusActive}
	if err := Authorize(user, roles, permissions, outlets, AccessRequest{Resource: "sale", Action: "create", OutletID: "out-mk2"}); err != nil {
		t.Fatalf("MK2 sale should be allowed: %v", err)
	}
	user.OutletID = "out-mk3"
	if err := Authorize(user, roles, permissions, outlets, AccessRequest{Resource: "sale", Action: "create", OutletID: "out-mk3"}); err == nil {
		t.Fatal("non-center outlet sale should be denied")
	}
}

func TestAuthorizeRejectsInvalidPermissionScopesAndDefinitions(t *testing.T) {
	outlets := testOutlets()
	user := domain.User{ID: "usr-cashier", RoleIDs: []string{"role-cashier"}, OutletID: "out-mk2", Status: domain.AccountStatusActive}
	cases := []struct {
		name       string
		permission domain.Permission
		want       error
	}{
		{name: "empty scope", permission: domain.Permission{ID: "sale.create", Resource: "sale", Action: "create"}, want: ErrInvalidPermissionScope},
		{name: "unknown scope", permission: domain.Permission{ID: "sale.create", Resource: "sale", Action: "create", Scope: "cross_outlet"}, want: ErrInvalidPermissionScope},
		{name: "reporting sale", permission: domain.Permission{ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeReporting}, want: ErrInvalidPermissionDefinition},
		{name: "global sale", permission: domain.Permission{ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeGlobal}, want: ErrInvalidPermissionDefinition},
		{name: "unknown action", permission: domain.Permission{ID: "sale.create", Resource: "sale", Action: "refund", Scope: domain.PermissionScopeAssignedOutlet}, want: ErrInvalidPermissionDefinition},
	}
	for _, tt := range cases {
		t.Run(tt.name, func(t *testing.T) {
			roles := map[string]domain.Role{"role-cashier": {ID: "role-cashier", PermissionIDs: []string{"sale.create"}}}
			permissions := map[string]domain.Permission{"sale.create": tt.permission}
			err := Authorize(user, roles, permissions, outlets, AccessRequest{Resource: "sale", Action: "create", OutletID: "out-mk2"})
			if !errors.Is(err, tt.want) {
				t.Fatalf("Authorize() error = %v, want errors.Is(..., %v)", err, tt.want)
			}
		})
	}
}

func TestAuthorizeRejectsAmbiguousPermissionDefinitionsRegardlessOfRoleOrder(t *testing.T) {
	roles := map[string]domain.Role{
		"role-a": {ID: "role-a", PermissionIDs: []string{"sale.create"}},
		"role-b": {ID: "role-b", PermissionIDs: []string{"sale.create.alt"}},
	}
	permissions := map[string]domain.Permission{
		"sale.create":     {ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeAssignedOutlet},
		"sale.create.alt": {ID: "sale.create.alt", Resource: "sale", Action: "create", Scope: domain.PermissionScopeReporting},
	}
	outlets := testOutlets()
	for _, roleIDs := range [][]string{{"role-a", "role-b"}, {"role-b", "role-a"}} {
		user := domain.User{ID: "usr-ambiguous", RoleIDs: roleIDs, OutletID: "out-mk2", Status: domain.AccountStatusActive}
		err := Authorize(user, roles, permissions, outlets, AccessRequest{Resource: "sale", Action: "create", OutletID: "out-mk2"})
		if !errors.Is(err, ErrInvalidPermissionDefinition) {
			t.Fatalf("role order %v produced %v, want invalid definition", roleIDs, err)
		}
	}
}

func TestAuthorizeRejectsUnknownAccountStatusAndEmptyRequestedOutlet(t *testing.T) {
	roles := map[string]domain.Role{"role-cashier": {ID: "role-cashier", PermissionIDs: []string{"sale.create"}}}
	permissions := map[string]domain.Permission{"sale.create": {ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeAssignedOutlet}}
	user := domain.User{ID: "usr-unknown-status", RoleIDs: []string{"role-cashier"}, OutletID: "out-mk2", Status: "suspended"}
	if err := Authorize(user, roles, permissions, testOutlets(), AccessRequest{Resource: "sale", Action: "create", OutletID: "out-mk2"}); !errors.Is(err, ErrInactiveAccount) {
		t.Fatalf("unknown status error = %v, want account denial", err)
	}
	user.Status = domain.AccountStatusActive
	if err := Authorize(user, roles, permissions, testOutlets(), AccessRequest{Resource: "sale", Action: "create"}); !errors.Is(err, ErrOutletScopeDenied) {
		t.Fatalf("empty requested outlet error = %v, want outlet denial", err)
	}
}

func TestAuthorizeRejectsMismatchedOutletMapKeyAndID(t *testing.T) {
	roles := map[string]domain.Role{"role-cashier": {ID: "role-cashier", PermissionIDs: []string{"sale.create"}}}
	permissions := map[string]domain.Permission{"sale.create": {ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeAssignedOutlet}}
	outlets := map[string]domain.Outlet{"out-mk2": {ID: "out-other", Code: "MK2", Name: "Mismatch", Type: "center"}}
	user := domain.User{ID: "usr-mismatch", RoleIDs: []string{"role-cashier"}, OutletID: "out-mk2", Status: domain.AccountStatusActive}
	if err := Authorize(user, roles, permissions, outlets, AccessRequest{Resource: "sale", Action: "create", OutletID: "out-mk2"}); !errors.Is(err, ErrOutletScopeDenied) {
		t.Fatalf("mismatched outlet error = %v, want outlet denial", err)
	}
}

func testOutlets() map[string]domain.Outlet {
	return map[string]domain.Outlet{
		"out-mk2": {ID: "out-mk2", Code: "MK2", Name: "Demo Outlet MK2", Type: "center"},
		"out-mk5": {ID: "out-mk5", Code: "MK5", Name: "Demo Outlet MK5", Type: "center"},
		"out-mk3": {ID: "out-mk3", Code: "MK3", Name: "Demo Outlet MK3", Type: "source"},
	}
}

func TestAuthorizeIsDeterministicAcrossRoleAndPermissionOrder(t *testing.T) {
	roles := map[string]domain.Role{
		"role-cashier":   {ID: "role-cashier", PermissionIDs: []string{"sale.create", "sale.create"}},
		"role-reporting": {ID: "role-reporting", PermissionIDs: []string{"report.view"}},
	}
	permissions := map[string]domain.Permission{
		"sale.create": {ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeAssignedOutlet},
		"report.view": {ID: "report.view", Resource: "report", Action: "view", Scope: domain.PermissionScopeReporting},
	}
	for _, roleIDs := range [][]string{{"role-cashier", "role-reporting"}, {"role-reporting", "role-cashier"}, {"role-cashier", "role-cashier"}} {
		user := domain.User{ID: "usr-deterministic", RoleIDs: roleIDs, OutletID: "out-mk2", Status: domain.AccountStatusActive}
		if err := Authorize(user, roles, permissions, testOutlets(), AccessRequest{Resource: "sale", Action: "create", OutletID: "out-mk2"}); err != nil {
			t.Fatalf("role order %v should authorize consistently: %v", roleIDs, err)
		}
	}
}

func TestAuthorizeRejectsUnknownRoleAfterValidRole(t *testing.T) {
	roles := map[string]domain.Role{"role-cashier": {ID: "role-cashier", PermissionIDs: []string{"sale.create"}}}
	permissions := map[string]domain.Permission{"sale.create": {ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeAssignedOutlet}}
	user := domain.User{ID: "usr-unknown-role", RoleIDs: []string{"role-cashier", "role-missing"}, OutletID: "out-mk2", Status: domain.AccountStatusActive}
	if err := Authorize(user, roles, permissions, testOutlets(), AccessRequest{Resource: "sale", Action: "create", OutletID: "out-mk2"}); !errors.Is(err, ErrUnknownRole) {
		t.Fatalf("error = %v, want unknown role", err)
	}
}

func TestAuthorizeRejectsCrossOutletSalesForBothCenterCashiers(t *testing.T) {
	roles := map[string]domain.Role{"role-cashier": {ID: "role-cashier", PermissionIDs: []string{"sale.create"}}}
	permissions := map[string]domain.Permission{"sale.create": {ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeAssignedOutlet}}
	for _, assigned := range []string{"out-mk2", "out-mk5"} {
		other := "out-mk5"
		if assigned == "out-mk5" {
			other = "out-mk2"
		}
		user := domain.User{ID: "usr-cross-outlet", RoleIDs: []string{"role-cashier"}, OutletID: assigned, Status: domain.AccountStatusActive}
		if err := Authorize(user, roles, permissions, testOutlets(), AccessRequest{Resource: "sale", Action: "create", OutletID: other}); !errors.Is(err, ErrOutletScopeDenied) {
			t.Fatalf("assigned %s selling at %s error = %v, want outlet denial", assigned, other, err)
		}
	}
}
