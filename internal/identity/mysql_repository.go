package identity

import (
	"context"
	"database/sql"
	"fmt"
)

type MySQLRepository struct{ DB *sql.DB }

func (r MySQLRepository) CreateOutlet(ctx context.Context, outlet Outlet) (int64, error) {
	return r.insert(ctx, `INSERT INTO mk_pos_outlets (code, name, is_active) VALUES (?, ?, ?)`, outlet.Code, outlet.Name, outlet.Active)
}
func (r MySQLRepository) CreateUser(ctx context.Context, user User) (int64, error) {
	return r.insert(ctx, `INSERT INTO mk_pos_users (username, display_name, outlet_id, is_active) VALUES (?, ?, ?, ?)`, user.Username, user.DisplayName, user.OutletID, user.Active)
}
func (r MySQLRepository) CreateRole(ctx context.Context, role Role) (int64, error) {
	return r.insert(ctx, `INSERT INTO mk_pos_roles (code, name, is_active) VALUES (?, ?, ?)`, role.Code, role.Name, role.Active)
}
func (r MySQLRepository) CreatePermission(ctx context.Context, permission Permission) (int64, error) {
	return r.insert(ctx, `INSERT INTO mk_pos_permissions (code, name, is_active) VALUES (?, ?, ?)`, permission.Code, permission.Name, permission.Active)
}
func (r MySQLRepository) UpdateOutlet(ctx context.Context, outlet Outlet) error {
	return r.update(ctx, `UPDATE mk_pos_outlets SET code = ?, name = ?, is_active = ? WHERE id = ?`, outlet.Code, outlet.Name, outlet.Active, outlet.ID)
}
func (r MySQLRepository) UpdateUser(ctx context.Context, user User) error {
	return r.update(ctx, `UPDATE mk_pos_users SET username = ?, display_name = ?, outlet_id = ?, is_active = ? WHERE id = ?`, user.Username, user.DisplayName, user.OutletID, user.Active, user.ID)
}
func (r MySQLRepository) UpdateRole(ctx context.Context, role Role) error {
	return r.update(ctx, `UPDATE mk_pos_roles SET code = ?, name = ?, is_active = ? WHERE id = ?`, role.Code, role.Name, role.Active, role.ID)
}
func (r MySQLRepository) UpdatePermission(ctx context.Context, permission Permission) error {
	return r.update(ctx, `UPDATE mk_pos_permissions SET code = ?, name = ?, is_active = ? WHERE id = ?`, permission.Code, permission.Name, permission.Active, permission.ID)
}
func (r MySQLRepository) AssignRole(ctx context.Context, userID, roleID int64) error {
	return r.exec(ctx, `INSERT INTO mk_pos_user_roles (user_id, role_id) VALUES (?, ?)`, userID, roleID)
}
func (r MySQLRepository) GrantPermission(ctx context.Context, roleID, permissionID int64) error {
	return r.exec(ctx, `INSERT INTO mk_pos_role_permissions (role_id, permission_id) VALUES (?, ?)`, roleID, permissionID)
}

func (r MySQLRepository) insert(ctx context.Context, query string, args ...any) (int64, error) {
	if r.DB == nil {
		return 0, fmt.Errorf("identity repository dependencies are required")
	}
	result, err := r.DB.ExecContext(ctx, query, args...)
	if err != nil {
		return 0, err
	}
	return result.LastInsertId()
}
func (r MySQLRepository) exec(ctx context.Context, query string, args ...any) error {
	if r.DB == nil {
		return fmt.Errorf("identity repository dependencies are required")
	}
	_, err := r.DB.ExecContext(ctx, query, args...)
	return err
}
func (r MySQLRepository) update(ctx context.Context, query string, args ...any) error {
	if r.DB == nil {
		return fmt.Errorf("identity repository dependencies are required")
	}
	_, err := r.DB.ExecContext(ctx, query, args...)
	return err
}

func (r MySQLRepository) GetUser(ctx context.Context, userID, outletID int64) (User, error) {
	if r.DB == nil || userID <= 0 || outletID <= 0 {
		return User{}, fmt.Errorf("identity repository dependencies are required")
	}
	tx, err := r.DB.BeginTx(ctx, &sql.TxOptions{Isolation: sql.LevelRepeatableRead, ReadOnly: true})
	if err != nil {
		return User{}, fmt.Errorf("identity snapshot unavailable")
	}
	defer tx.Rollback()
	var user User
	err = tx.QueryRowContext(ctx, `SELECT u.id, u.username, u.display_name, u.outlet_id, u.is_active, o.is_active FROM mk_pos_users u JOIN mk_pos_outlets o ON o.id = u.outlet_id WHERE u.id = ? AND u.outlet_id = ?`, userID, outletID).Scan(&user.ID, &user.Username, &user.DisplayName, &user.OutletID, &user.Active, &user.OutletActive)
	if err != nil {
		return User{}, err
	}
	rows, err := tx.QueryContext(ctx, `SELECT r.id, r.code, r.name, r.is_active, p.id, p.code, p.name, p.is_active FROM mk_pos_user_roles ur JOIN mk_pos_roles r ON r.id = ur.role_id LEFT JOIN mk_pos_role_permissions rp ON rp.role_id = r.id LEFT JOIN mk_pos_permissions p ON p.id = rp.permission_id WHERE ur.user_id = ? ORDER BY r.id, p.id`, userID)
	if err != nil {
		return User{}, err
	}
	defer rows.Close()
	roleIndex := map[int64]int{}
	for rows.Next() {
		var role Role
		var permissionID sql.NullInt64
		var permissionCode, permissionName sql.NullString
		var permissionActive sql.NullBool
		if err := rows.Scan(&role.ID, &role.Code, &role.Name, &role.Active, &permissionID, &permissionCode, &permissionName, &permissionActive); err != nil {
			return User{}, err
		}
		idx, ok := roleIndex[role.ID]
		if !ok {
			user.Roles = append(user.Roles, role)
			idx = len(user.Roles) - 1
			roleIndex[role.ID] = idx
		}
		if permissionID.Valid {
			user.Roles[idx].Permissions = append(user.Roles[idx].Permissions, Permission{ID: permissionID.Int64, Code: permissionCode.String, Name: permissionName.String, Active: permissionActive.Bool})
		}
	}
	if err := rows.Err(); err != nil {
		return User{}, err
	}
	return user, nil
}
