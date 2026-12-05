package session

import (
	"context"
	"errors"
	"fmt"
	"reflect"

	"mk-pos/internal/authorization"
	"mk-pos/internal/domain"
	"mk-pos/internal/service"
)

var (
	ErrSessionNotFound    = errors.New("trusted session is not available")
	ErrIdentityResolution = errors.New("identity resolution failed")
	ErrInactiveAccount    = authorization.ErrInactiveAccount
)

// TrustedSessionSource is intentionally independent from HTTP. Implementations
// must be supplied by a trusted server-side composition or test boundary.
type TrustedSessionSource interface {
	UserID(ctx context.Context) (string, error)
}

type Context struct {
	User                 domain.User
	Employee             domain.Employee
	Roles                []domain.Role
	Permissions          []domain.Permission
	EffectivePermissions []domain.Permission
	AssignedOutlet       domain.Outlet
}

type Resolver struct{ identity service.IdentityService }

func NewResolver(identity service.IdentityService) (*Resolver, error) {
	if nilInterface(identity) {
		return nil, fmt.Errorf("%w: identity service", ErrIdentityResolution)
	}
	return &Resolver{identity: identity}, nil
}

func (r *Resolver) Resolve(ctx context.Context, source TrustedSessionSource) (Context, error) {
	if r == nil || nilInterface(source) {
		return Context{}, ErrSessionNotFound
	}
	userID, err := source.UserID(ctx)
	if err != nil || userID == "" {
		if errors.Is(err, ErrSessionNotFound) {
			return Context{}, ErrSessionNotFound
		}
		return Context{}, fmt.Errorf("%w: session source", ErrIdentityResolution)
	}
	user, err := r.identity.GetUser(ctx, userID)
	if err != nil {
		if errors.Is(err, service.ErrUserNotFound) {
			return Context{}, fmt.Errorf("%w: unknown user", ErrSessionNotFound)
		}
		return Context{}, fmt.Errorf("%w: user: %v", ErrIdentityResolution, err)
	}
	if user.ID == "" || user.ID != userID || user.EmployeeID == "" {
		return Context{}, fmt.Errorf("%w: user reference", ErrIdentityResolution)
	}
	if user.Status != domain.AccountStatusActive {
		return Context{}, ErrInactiveAccount
	}
	employee, err := r.identity.GetEmployee(ctx, user.EmployeeID)
	if err != nil || employee.ID != user.EmployeeID {
		return Context{}, fmt.Errorf("%w: employee", ErrIdentityResolution)
	}
	roles := make([]domain.Role, 0, len(user.RoleIDs))
	if len(user.RoleIDs) == 0 {
		return Context{}, fmt.Errorf("%w: missing roles", ErrIdentityResolution)
	}
	permissions := make([]domain.Permission, 0)
	permissionSeen := make(map[string]bool)
	for _, roleID := range user.RoleIDs {
		role, roleErr := r.identity.GetRole(ctx, roleID)
		if roleErr != nil || role.ID != roleID {
			return Context{}, fmt.Errorf("%w: role", ErrIdentityResolution)
		}
		roles = append(roles, role)
		for _, permissionID := range role.PermissionIDs {
			permission, permissionErr := r.identity.GetPermission(ctx, permissionID)
			if permissionErr != nil || permission.ID != permissionID {
				return Context{}, fmt.Errorf("%w: permission", ErrIdentityResolution)
			}
			if !permissionSeen[permission.ID] {
				permissions = append(permissions, permission)
				permissionSeen[permission.ID] = true
			}
		}
	}
	outlets, err := r.identity.ListOutlets(ctx)
	if err != nil {
		return Context{}, fmt.Errorf("%w: outlets", ErrIdentityResolution)
	}
	var assigned domain.Outlet
	for _, outlet := range outlets {
		if outlet.ID == user.OutletID && outlet.ID != "" {
			assigned = outlet
			break
		}
	}
	if assigned.ID == "" {
		return Context{}, fmt.Errorf("%w: assigned outlet", ErrIdentityResolution)
	}
	roleMap := make(map[string]domain.Role, len(roles))
	for _, role := range roles {
		roleMap[role.ID] = role
	}
	permissionMap := make(map[string]domain.Permission, len(permissions))
	for _, permission := range permissions {
		permissionMap[permission.ID] = permission
	}
	for _, permission := range permissions {
		if err := authorization.Authorize(user, roleMap, permissionMap, map[string]domain.Outlet{assigned.ID: assigned}, authorization.AccessRequest{Resource: permission.Resource, Action: permission.Action, OutletID: assigned.ID}); err != nil {
			return Context{}, fmt.Errorf("%w: permission definition", ErrIdentityResolution)
		}
	}
	effective := authorization.EffectivePermissions(roles, permissionsByRole(roles, permissions))
	return Context{User: user, Employee: employee, Roles: roles, Permissions: permissions, EffectivePermissions: effective, AssignedOutlet: assigned}, nil
}

func permissionsByRole(roles []domain.Role, permissions []domain.Permission) map[string][]domain.Permission {
	byID := make(map[string]domain.Permission, len(permissions))
	for _, permission := range permissions {
		byID[permission.ID] = permission
	}
	result := make(map[string][]domain.Permission, len(roles))
	for _, role := range roles {
		for _, id := range role.PermissionIDs {
			if permission, ok := byID[id]; ok {
				result[role.ID] = append(result[role.ID], permission)
			}
		}
	}
	return result
}

func nilInterface(value any) bool {
	if value == nil {
		return true
	}
	v := reflect.ValueOf(value)
	switch v.Kind() {
	case reflect.Chan, reflect.Func, reflect.Interface, reflect.Map, reflect.Pointer, reflect.Slice:
		return v.IsNil()
	}
	return false
}
