package domain

// AccountStatus is the minimal account lifecycle required by Batch 1A.
type AccountStatus string

const (
	AccountStatusActive   AccountStatus = "active"
	AccountStatusInactive AccountStatus = "inactive"
)

// PermissionScope describes where a permission may be exercised.
type PermissionScope string

const (
	PermissionScopeAssignedOutlet PermissionScope = "assigned_outlet"
	PermissionScopeReporting      PermissionScope = "reporting"
	PermissionScopeGlobal         PermissionScope = "global"
)

type Employee struct {
	ID         string
	Name       string
	Department string
}

type User struct {
	ID         string
	EmployeeID string
	RoleIDs    []string
	OutletID   string
	Status     AccountStatus
}

type Role struct {
	ID            string
	Name          string
	PermissionIDs []string
}

type Permission struct {
	ID       string
	Resource string
	Action   string
	Scope    PermissionScope
}

type Outlet struct {
	ID   string
	Code string
	Name string
	Type string
}

// IdentityRecord is a fixture aggregate. It intentionally has no credential
// or authentication fields.
type IdentityRecord struct {
	User     User
	Employee Employee
}
