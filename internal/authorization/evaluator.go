package authorization

import (
	"errors"
	"fmt"

	"mk-pos/internal/domain"
)

var (
	ErrInactiveAccount             = errors.New("account is inactive")
	ErrUnknownRole                 = errors.New("role is unknown")
	ErrUnknownPermission           = errors.New("permission is unknown")
	ErrPermissionDenied            = errors.New("permission denied")
	ErrOutletScopeDenied           = errors.New("outlet scope denied")
	ErrSalesOutletDenied           = errors.New("sales are only allowed at MK2 or MK5")
	ErrInvalidPermissionScope      = errors.New("permission scope is invalid")
	ErrInvalidPermissionDefinition = errors.New("permission definition is invalid")
)

type AccessRequest struct {
	Resource string
	Action   string
	OutletID string
}

// EffectivePermissions unions only permissions explicitly attached to the
// supplied roles. It does not infer wildcard privileges from role names.
func EffectivePermissions(roles []domain.Role, granted map[string][]domain.Permission) []domain.Permission {
	seen := make(map[string]bool)
	result := make([]domain.Permission, 0)
	for _, role := range roles {
		declared := make(map[string]bool, len(role.PermissionIDs))
		for _, permissionID := range role.PermissionIDs {
			declared[permissionID] = true
		}
		for _, permission := range granted[role.ID] {
			if permission.ID == "" || !declared[permission.ID] || seen[permission.ID] {
				continue
			}
			seen[permission.ID] = true
			result = append(result, permission)
		}
	}
	return result
}

func Can(permissionID string, effective []domain.Permission) bool {
	if permissionID == "" {
		return false
	}
	for _, permission := range effective {
		if permission.ID == permissionID {
			return true
		}
	}
	return false
}

// Authorize is a pure, fail-closed evaluator for Batch 1A. It is not HTTP
// middleware and does not persist session or assignment changes.
func Authorize(user domain.User, roles map[string]domain.Role, permissions map[string]domain.Permission, outlets map[string]domain.Outlet, request AccessRequest) error {
	if user.Status != domain.AccountStatusActive {
		return ErrInactiveAccount
	}
	if err := ValidateAssignment(user, outlets); err != nil {
		return ErrOutletScopeDenied
	}
	requested, ok := outlets[request.OutletID]
	if !ok || requested.ID != request.OutletID {
		return ErrOutletScopeDenied
	}

	roleList := make([]domain.Role, 0, len(user.RoleIDs))
	granted := make(map[string][]domain.Permission)
	for _, roleID := range user.RoleIDs {
		role, ok := roles[roleID]
		if !ok || role.ID != roleID {
			return fmt.Errorf("%w: %s", ErrUnknownRole, roleID)
		}
		roleList = append(roleList, role)
		for _, permissionID := range role.PermissionIDs {
			permission, ok := permissions[permissionID]
			if !ok || permission.ID != permissionID {
				return fmt.Errorf("%w: %s", ErrUnknownPermission, permissionID)
			}
			if err := validatePermissionDefinition(permission); err != nil {
				return err
			}
			granted[roleID] = append(granted[roleID], permission)
		}
	}

	requestedPermission := findPermission(roleList, granted, request)
	if requestedPermission.ID == "" {
		return ErrPermissionDenied
	}
	if requestedPermission.Scope == domain.PermissionScopeAssignedOutlet && request.OutletID != user.OutletID {
		return ErrOutletScopeDenied
	}
	if request.Resource == "sale" && request.Action == "create" && requested.Code != "MK2" && requested.Code != "MK5" {
		return ErrSalesOutletDenied
	}

	return nil
}

// validatePermissionDefinition is intentionally limited to the permission
// catalog introduced by Batch 1A. Unknown future permissions remain denied
// until their resource and scope contract is defined.
func validatePermissionDefinition(permission domain.Permission) error {
	validScopes := map[domain.PermissionScope]bool{
		domain.PermissionScopeAssignedOutlet: true,
		domain.PermissionScopeReporting:      true,
		domain.PermissionScopeGlobal:         true,
	}
	if !validScopes[permission.Scope] {
		return fmt.Errorf("%w: %s", ErrInvalidPermissionScope, permission.ID)
	}
	catalog := map[string]struct {
		resource string
		action   string
		scope    domain.PermissionScope
	}{
		"sale.create":       {"sale", "create", domain.PermissionScopeAssignedOutlet},
		"report.view":       {"report", "view", domain.PermissionScopeReporting},
		"price.manage":      {"price", "manage", domain.PermissionScopeReporting},
		"mutation.create":   {"mutation", "create", domain.PermissionScopeAssignedOutlet},
		"receiving.approve": {"receiving", "approve", domain.PermissionScopeAssignedOutlet},
		"admin.user.manage": {"admin.user", "manage", domain.PermissionScopeGlobal},
		"audit.view":        {"audit", "view", domain.PermissionScopeReporting},
		"payment.verify":    {"payment", "verify", domain.PermissionScopeAssignedOutlet},
	}
	expected, ok := catalog[permission.ID]
	if !ok || permission.Resource != expected.resource || permission.Action != expected.action || permission.Scope != expected.scope {
		return fmt.Errorf("%w: %s", ErrInvalidPermissionDefinition, permission.ID)
	}
	return nil
}

func findPermission(roles []domain.Role, granted map[string][]domain.Permission, request AccessRequest) domain.Permission {
	for _, role := range roles {
		for _, permission := range granted[role.ID] {
			if permission.Resource == request.Resource && permission.Action == request.Action {
				return permission
			}
		}
	}
	return domain.Permission{}
}
