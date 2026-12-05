package authorization

import (
	"testing"

	"mk-pos/internal/domain"
	"mk-pos/internal/service/mock"
)

func TestMasterDataOutletFixtureRemainsCompatibleWithAuthorization(t *testing.T) {
	identity := mock.NewIdentityService()
	master := mock.NewMasterDataService()
	user, err := identity.GetUser(nil, "usr-cashier-mk2")
	if err != nil {
		t.Fatal(err)
	}
	outlets, err := master.ListOutlets(nil)
	if err != nil {
		t.Fatal(err)
	}
	roles := map[string]domain.Role{"role-cashier": {ID: "role-cashier", PermissionIDs: []string{"sale.create"}}}
	permissions := map[string]domain.Permission{"sale.create": {ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeAssignedOutlet}}
	outletMap := make(map[string]domain.Outlet, len(outlets))
	for _, outlet := range outlets {
		outletMap[outlet.ID] = outlet
	}
	if err := Authorize(user, roles, permissions, outletMap, AccessRequest{Resource: "sale", Action: "create", OutletID: "out-mk2"}); err != nil {
		t.Fatalf("expected valid MK2 authorization with shared outlet fixture: %v", err)
	}
	if err := Authorize(user, roles, permissions, outletMap, AccessRequest{Resource: "sale", Action: "create", OutletID: "out-mk5"}); err == nil {
		t.Fatal("expected cross-outlet transaction to remain denied")
	}
}
