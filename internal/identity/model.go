package identity

type Outlet struct {
	ID         int64
	Code, Name string
	Active     bool
}
type User struct {
	ID                    int64
	Username, DisplayName string
	OutletID              int64
	OutletActive          bool
	Active                bool
	Roles                 []Role
}
type Role struct {
	ID          int64
	Code, Name  string
	Active      bool
	Permissions []Permission
}
type Permission struct {
	ID         int64
	Code, Name string
	Active     bool
}
