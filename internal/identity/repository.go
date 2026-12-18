package identity

import "context"

type Repository interface {
	CreateOutlet(ctx context.Context, outlet Outlet) (int64, error)
	CreateUser(ctx context.Context, user User) (int64, error)
	CreateRole(ctx context.Context, role Role) (int64, error)
	CreatePermission(ctx context.Context, permission Permission) (int64, error)
	AssignRole(ctx context.Context, userID, roleID int64) error
	GrantPermission(ctx context.Context, roleID, permissionID int64) error
	GetUser(ctx context.Context, userID, outletID int64) (User, error)
}
