package service

import (
	"context"
	"errors"

	"mk-pos/internal/domain"
)

var (
	ErrUserNotFound       = errors.New("user not found")
	ErrEmployeeNotFound   = errors.New("employee not found")
	ErrRoleNotFound       = errors.New("role not found")
	ErrPermissionNotFound = errors.New("permission not found")
)

type IdentityService interface {
	GetUser(ctx context.Context, userID string) (domain.User, error)
	GetEmployee(ctx context.Context, employeeID string) (domain.Employee, error)
	GetRole(ctx context.Context, roleID string) (domain.Role, error)
	GetPermission(ctx context.Context, permissionID string) (domain.Permission, error)
	ListOutlets(ctx context.Context) ([]domain.Outlet, error)
}
