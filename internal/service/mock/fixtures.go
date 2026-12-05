package mock

import (
	"errors"
	"fmt"

	"mk-pos/internal/domain"
	"mk-pos/internal/validation"
)

var ErrInvalidOutletFixture = errors.New("outlet fixture is invalid")

func SimulatedOutlets() []domain.Outlet {
	return []domain.Outlet{
		{ID: "out-mk2", Code: "MK2", Name: "Demo Outlet MK2", Type: "center"},
		{ID: "out-mk5", Code: "MK5", Name: "Demo Outlet MK5", Type: "center"},
		{ID: "out-mk3", Code: "MK3", Name: "Demo Outlet MK3", Type: "source"},
	}
}

func newValidatedOutletMap(records []domain.Outlet) (map[string]domain.Outlet, error) {
	if err := validation.ValidateOutletRecords(records); err != nil {
		return nil, fmt.Errorf("%w: %v", ErrInvalidOutletFixture, err)
	}
	result := make(map[string]domain.Outlet, len(records))
	for _, record := range records {
		result[record.ID] = record
	}
	return result, nil
}
