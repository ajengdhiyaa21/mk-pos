package identity

func HasPermission(user User, code string) bool {
	if !user.Active || !user.OutletActive || code == "" {
		return false
	}
	for _, role := range user.Roles {
		if !role.Active {
			continue
		}
		for _, permission := range role.Permissions {
			if permission.Active && permission.Code == code {
				return true
			}
		}
	}
	return false
}
