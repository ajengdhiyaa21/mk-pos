package domain

import "testing"

func TestIdentityUsesStableIdentifiersAndMinimalStatuses(t *testing.T) {
	if AccountStatusActive != "active" || AccountStatusInactive != "inactive" {
		t.Fatalf("unexpected account statuses: %q, %q", AccountStatusActive, AccountStatusInactive)
	}

	user := User{ID: "usr-demo-001", EmployeeID: "emp-demo-001", OutletID: "out-mk2", Status: AccountStatusActive}
	if user.ID != "usr-demo-001" || user.EmployeeID != "emp-demo-001" || user.OutletID != "out-mk2" {
		t.Fatalf("identity identifiers are not stable: %#v", user)
	}
}

func TestIdentitySeparatesEmployeeFromUserAccount(t *testing.T) {
	employee := Employee{ID: "emp-demo-001", Name: "Demo Employee", Department: "Operations"}
	user := User{ID: "usr-demo-001", EmployeeID: employee.ID, Status: AccountStatusActive}

	if user.ID == employee.ID {
		t.Fatal("user and employee identifiers must be separate")
	}
	if user.EmployeeID != employee.ID {
		t.Fatalf("user does not reference employee: %#v", user)
	}
}

func TestIdentityRecordContainsStableIdentityReferences(t *testing.T) {
	record := IdentityRecord{
		User:     User{ID: "usr-demo-001", EmployeeID: "emp-demo-001", Status: AccountStatusActive},
		Employee: Employee{ID: "emp-demo-001", Name: "Demo Employee"},
	}
	if record.User.ID == "" || record.Employee.ID == "" {
		t.Fatal("identity record must have stable identifiers")
	}
}
