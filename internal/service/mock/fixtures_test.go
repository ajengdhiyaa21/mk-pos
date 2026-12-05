package mock

import (
	"errors"
	"testing"

	"mk-pos/internal/domain"
)

func TestOutletFixtureConstructionRejectsDuplicateIDBeforeMapConversion(t *testing.T) {
	records := []domain.Outlet{
		{ID: "out-1", Code: "MK1", Name: "One", Type: "source"},
		{ID: "out-1", Code: "MK2", Name: "Two", Type: "center"},
	}
	_, err := newValidatedOutletMap(records)
	if !errors.Is(err, ErrInvalidOutletFixture) {
		t.Fatalf("expected duplicate outlet ID to be rejected, got %v", err)
	}
}

func TestOutletFixtureConstructionRejectsDuplicateCodeBeforeMapConversion(t *testing.T) {
	records := []domain.Outlet{
		{ID: "out-1", Code: "MK1", Name: "One", Type: "source"},
		{ID: "out-2", Code: "MK1", Name: "Two", Type: "center"},
	}
	_, err := newValidatedOutletMap(records)
	if !errors.Is(err, ErrInvalidOutletFixture) {
		t.Fatalf("expected duplicate outlet code to be rejected, got %v", err)
	}
}

func TestOutletFixtureConstructionRejectsInvalidIdentity(t *testing.T) {
	_, err := newValidatedOutletMap([]domain.Outlet{{ID: " ", Code: "MK1", Name: "One", Type: "source"}})
	if !errors.Is(err, ErrInvalidOutletFixture) {
		t.Fatalf("expected invalid outlet identity to be rejected, got %v", err)
	}
}
