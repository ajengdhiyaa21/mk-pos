package authorization

import (
	"testing"

	"mk-pos/internal/domain"
)

func TestValidateAssignmentRequiresKnownSingleOutlet(t *testing.T) {
	outlets := map[string]domain.Outlet{
		"out-mk2": {ID: "out-mk2", Code: "MK2", Name: "Demo Outlet MK2", Type: "center"},
	}
	tests := []struct {
		name string
		user domain.User
		want bool
	}{
		{name: "valid", user: domain.User{ID: "usr-1", OutletID: "out-mk2"}, want: true},
		{name: "missing", user: domain.User{ID: "usr-2"}, want: false},
		{name: "unknown", user: domain.User{ID: "usr-3", OutletID: "out-mk9"}, want: false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := ValidateAssignment(tt.user, outlets) == nil; got != tt.want {
				t.Fatalf("ValidateAssignment() = %v, want %v", got, tt.want)
			}
		})
	}
}

func TestHasOutletScopeDoesNotGrantAnotherOutlet(t *testing.T) {
	user := domain.User{ID: "usr-1", OutletID: "out-mk2"}
	if !HasOutletScope(user, "out-mk2") {
		t.Fatal("assigned outlet should be in scope")
	}
	if HasOutletScope(user, "out-mk5") {
		t.Fatal("another outlet must not be in transaction scope")
	}
}
