package mock

import (
	"context"
	"fmt"
	"sort"

	"mk-pos/internal/domain"
	"mk-pos/internal/service"
)

var ErrUserNotFound = service.ErrUserNotFound

type IdentityService struct {
	users       map[string]domain.User
	employees   map[string]domain.Employee
	roles       map[string]domain.Role
	permissions map[string]domain.Permission
	outlets     map[string]domain.Outlet
}

func NewIdentityService() *IdentityService {
	permissions := map[string]domain.Permission{
		"sale.create":       {ID: "sale.create", Resource: "sale", Action: "create", Scope: domain.PermissionScopeAssignedOutlet},
		"report.view":       {ID: "report.view", Resource: "report", Action: "view", Scope: domain.PermissionScopeReporting},
		"price.manage":      {ID: "price.manage", Resource: "price", Action: "manage", Scope: domain.PermissionScopeReporting},
		"mutation.create":   {ID: "mutation.create", Resource: "mutation", Action: "create", Scope: domain.PermissionScopeAssignedOutlet},
		"receiving.approve": {ID: "receiving.approve", Resource: "receiving", Action: "approve", Scope: domain.PermissionScopeAssignedOutlet},
		"admin.user.manage": {ID: "admin.user.manage", Resource: "admin.user", Action: "manage", Scope: domain.PermissionScopeGlobal},
		"audit.view":        {ID: "audit.view", Resource: "audit", Action: "view", Scope: domain.PermissionScopeReporting},
		"payment.verify":    {ID: "payment.verify", Resource: "payment", Action: "verify", Scope: domain.PermissionScopeAssignedOutlet},
	}
	roles := map[string]domain.Role{
		"role-admin":      {ID: "role-admin", Name: "Admin", PermissionIDs: []string{"admin.user.manage", "audit.view"}},
		"role-superadmin": {ID: "role-superadmin", Name: "Superadmin", PermissionIDs: []string{"admin.user.manage", "audit.view"}},
		"role-management": {ID: "role-management", Name: "Management", PermissionIDs: []string{"report.view", "price.manage"}},
		"role-sender":     {ID: "role-sender", Name: "Petugas Outlet Pengirim", PermissionIDs: []string{"mutation.create"}},
		"role-receiver":   {ID: "role-receiver", Name: "Petugas Penerimaan", PermissionIDs: []string{"receiving.approve"}},
		"role-cashier":    {ID: "role-cashier", Name: "Kasir", PermissionIDs: []string{"sale.create"}},
		"role-supervisor": {ID: "role-supervisor", Name: "Supervisor"},
	}
	employees := map[string]domain.Employee{}
	users := map[string]domain.User{}
	add := func(id, outlet string, status domain.AccountStatus, roles ...string) {
		employeeID := "emp-" + id[4:]
		employees[employeeID] = domain.Employee{ID: employeeID, Name: "Demo " + id, Department: "Operations"}
		users[id] = domain.User{ID: id, EmployeeID: employeeID, RoleIDs: append([]string(nil), roles...), OutletID: outlet, Status: status}
	}
	add("usr-admin", "out-mk2", domain.AccountStatusActive, "role-admin")
	add("usr-superadmin", "out-mk2", domain.AccountStatusActive, "role-superadmin")
	add("usr-management", "out-mk2", domain.AccountStatusActive, "role-management")
	add("usr-sender", "out-mk3", domain.AccountStatusActive, "role-sender")
	add("usr-receiver", "out-mk2", domain.AccountStatusActive, "role-receiver")
	add("usr-cashier-mk2", "out-mk2", domain.AccountStatusActive, "role-cashier")
	add("usr-cashier-mk5", "out-mk5", domain.AccountStatusActive, "role-cashier")
	add("usr-multi-role", "out-mk2", domain.AccountStatusActive, "role-management", "role-cashier")
	add("usr-inactive", "out-mk2", domain.AccountStatusInactive, "role-cashier")

	outletMap, err := newValidatedOutletMap(SimulatedOutlets())
	if err != nil {
		panic(err)
	}
	return &IdentityService{
		users:       users,
		employees:   employees,
		roles:       roles,
		permissions: permissions,
		outlets:     outletMap,
	}
}

func (s *IdentityService) GetUser(_ context.Context, userID string) (domain.User, error) {
	user, ok := s.users[userID]
	if !ok {
		return domain.User{}, fmt.Errorf("%w: %s", service.ErrUserNotFound, userID)
	}
	user.RoleIDs = append([]string(nil), user.RoleIDs...)
	return user, nil
}

func (s *IdentityService) GetEmployee(_ context.Context, employeeID string) (domain.Employee, error) {
	employee, ok := s.employees[employeeID]
	if !ok || employee.ID != employeeID {
		return domain.Employee{}, fmt.Errorf("%w: %s", service.ErrEmployeeNotFound, employeeID)
	}
	return employee, nil
}

func (s *IdentityService) GetRole(_ context.Context, roleID string) (domain.Role, error) {
	role, ok := s.roles[roleID]
	if !ok || role.ID != roleID {
		return domain.Role{}, fmt.Errorf("%w: %s", service.ErrRoleNotFound, roleID)
	}
	role.PermissionIDs = append([]string(nil), role.PermissionIDs...)
	return role, nil
}

func (s *IdentityService) GetPermission(_ context.Context, permissionID string) (domain.Permission, error) {
	permission, ok := s.permissions[permissionID]
	if !ok || permission.ID != permissionID {
		return domain.Permission{}, fmt.Errorf("%w: %s", service.ErrPermissionNotFound, permissionID)
	}
	return permission, nil
}

func (s *IdentityService) ListOutlets(_ context.Context) ([]domain.Outlet, error) {
	ids := make([]string, 0, len(s.outlets))
	for id := range s.outlets {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	result := make([]domain.Outlet, 0, len(ids))
	for _, id := range ids {
		result = append(result, s.outlets[id])
	}
	return result, nil
}

func (s *IdentityService) ListUsers() map[string]domain.User {
	result := make(map[string]domain.User, len(s.users))
	for id, user := range s.users {
		user.RoleIDs = append([]string(nil), user.RoleIDs...)
		result[id] = user
	}
	return result
}

func (s *IdentityService) ValidateFixtures() error {
	ids := make(map[string]bool)
	for id, user := range s.users {
		if ids[id] {
			return fmt.Errorf("duplicate user ID: %s", id)
		}
		ids[id] = true
		if user.ID != id || user.EmployeeID == "" || user.OutletID == "" {
			return fmt.Errorf("invalid user fixture: %s", id)
		}
		if _, ok := s.employees[user.EmployeeID]; !ok {
			return fmt.Errorf("unknown employee reference: %s", user.EmployeeID)
		}
		if _, ok := s.outlets[user.OutletID]; !ok {
			return fmt.Errorf("unknown outlet reference: %s", user.OutletID)
		}
		for _, roleID := range user.RoleIDs {
			role, ok := s.roles[roleID]
			if !ok {
				return fmt.Errorf("unknown role reference: %s", roleID)
			}
			for _, permissionID := range role.PermissionIDs {
				if _, ok := s.permissions[permissionID]; !ok {
					return fmt.Errorf("unknown permission reference: %s", permissionID)
				}
			}
		}
	}
	for id, role := range s.roles {
		if id != role.ID {
			return fmt.Errorf("role ID mismatch: %s", id)
		}
	}
	for id, permission := range s.permissions {
		if id != permission.ID {
			return fmt.Errorf("permission ID mismatch: %s", id)
		}
	}
	for _, roleID := range []string{"role-admin", "role-superadmin"} {
		for _, permissionID := range s.roles[roleID].PermissionIDs {
			if permissionID == "sale.create" || permissionID == "payment.verify" {
				return fmt.Errorf("administrative role has business permission: %s", roleID)
			}
		}
	}
	return nil
}
