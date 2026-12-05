package authorization

import (
	"errors"
	"fmt"

	"mk-pos/internal/domain"
)

var (
	ErrMissingOutletAssignment = errors.New("outlet assignment is required")
	ErrUnknownOutlet           = errors.New("outlet assignment is unknown")
)

func ValidateAssignment(user domain.User, outlets map[string]domain.Outlet) error {
	if user.OutletID == "" {
		return ErrMissingOutletAssignment
	}
	if outlet, ok := outlets[user.OutletID]; !ok || outlet.ID != user.OutletID {
		return fmt.Errorf("%w: %s", ErrUnknownOutlet, user.OutletID)
	}
	return nil
}

func HasOutletScope(user domain.User, outletID string) bool {
	return user.OutletID != "" && user.OutletID == outletID
}
