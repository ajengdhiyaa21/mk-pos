package identity

import "testing"

func TestInvalidIdentityCannotGrant(t *testing.T) {
	for _, user := range []User{{ID: 0, OutletID: 1}, {ID: 1, OutletID: 0}, {ID: 1, OutletID: -1}} {
		user.Active = true
		user.Roles = []Role{{ID: 1, Active: true, Permissions: []Permission{{ID: 1, Code: "pos", Active: true}}}}
		if HasPermission(user, "pos") {
			t.Errorf("permission granted for invalid user/outlet %d/%d", user.ID, user.OutletID)
		}
	}
}

func TestHasPermissionIsDefaultDenyAndSupportsMultipleRoles(t *testing.T) {
	user := User{Active: true, OutletActive: true, Roles: []Role{
		{Active: true, Permissions: []Permission{{Code: "mutation.create", Active: true}}},
		{Active: true, Permissions: []Permission{{Code: "sales.read", Active: true}}},
	}}
	if !HasPermission(user, "mutation.create") || !HasPermission(user, "sales.read") {
		t.Fatal("active role permissions should be granted")
	}
	if HasPermission(user, "unknown") {
		t.Fatal("unknown permission must deny")
	}
	user.Active = false
	if HasPermission(user, "mutation.create") {
		t.Fatal("inactive user must deny")
	}
}

func TestHasPermissionDeniesInactiveRolesAndPermissions(t *testing.T) {
	user := User{Active: true, OutletActive: true, Roles: []Role{{Active: false, Permissions: []Permission{{Code: "x", Active: true}}}, {Active: true, Permissions: []Permission{{Code: "y", Active: false}}}}}
	if HasPermission(user, "x") || HasPermission(user, "y") {
		t.Fatal("inactive role or permission must deny")
	}
}

func TestHasPermissionDeniesInactiveOutlet(t *testing.T) {
	user := User{Active: true, OutletActive: false, Roles: []Role{{Active: true, Permissions: []Permission{{Code: "x", Active: true}}}}}
	if HasPermission(user, "x") {
		t.Fatal("inactive outlet must deny")
	}
}
