package app

import (
	"context"
	"errors"
	"testing"

	"mk-pos/internal/domain"
	"mk-pos/internal/service"
)

type fakeIdentity struct{}

func (*fakeIdentity) GetUser(context.Context, string) (domain.User, error) { return domain.User{}, nil }
func (*fakeIdentity) GetEmployee(context.Context, string) (domain.Employee, error) {
	return domain.Employee{}, nil
}
func (*fakeIdentity) GetRole(context.Context, string) (domain.Role, error) { return domain.Role{}, nil }
func (*fakeIdentity) GetPermission(context.Context, string) (domain.Permission, error) {
	return domain.Permission{}, nil
}
func (*fakeIdentity) ListOutlets(context.Context) ([]domain.Outlet, error) { return nil, nil }

type fakeMasterData struct{}

func (*fakeMasterData) ListOutlets(context.Context) ([]domain.Outlet, error) { return nil, nil }
func (*fakeMasterData) GetOutlet(context.Context, string) (domain.Outlet, error) {
	return domain.Outlet{}, nil
}
func (*fakeMasterData) ListCategories(context.Context) ([]domain.Category, error) { return nil, nil }
func (*fakeMasterData) GetCategory(context.Context, string) (domain.Category, error) {
	return domain.Category{}, nil
}
func (*fakeMasterData) ListUnits(context.Context) ([]domain.Unit, error) { return nil, nil }
func (*fakeMasterData) GetUnit(context.Context, string) (domain.Unit, error) {
	return domain.Unit{}, nil
}
func (*fakeMasterData) ListProducts(context.Context) ([]domain.Product, error) { return nil, nil }
func (*fakeMasterData) GetProduct(context.Context, string) (domain.Product, error) {
	return domain.Product{}, nil
}

func TestNewDependenciesAcceptsAlternativeInterfaceImplementations(t *testing.T) {
	identity := &fakeIdentity{}
	masterData := &fakeMasterData{}
	deps, err := NewDependencies(identity, masterData)
	if err != nil {
		t.Fatalf("expected valid dependencies: %v", err)
	}
	if deps == nil || deps.Identity != identity || deps.MasterData != masterData {
		t.Fatal("expected interface implementations to be retained")
	}
}

func TestNewDependenciesRejectsMissingRequiredDependenciesWithoutPartialResult(t *testing.T) {
	identity := &fakeIdentity{}
	masterData := &fakeMasterData{}
	cases := []struct {
		name     string
		identity service.IdentityService
		master   interface {
			ListOutlets(context.Context) ([]domain.Outlet, error)
			GetOutlet(context.Context, string) (domain.Outlet, error)
			ListCategories(context.Context) ([]domain.Category, error)
			GetCategory(context.Context, string) (domain.Category, error)
			ListUnits(context.Context) ([]domain.Unit, error)
			GetUnit(context.Context, string) (domain.Unit, error)
			ListProducts(context.Context) ([]domain.Product, error)
			GetProduct(context.Context, string) (domain.Product, error)
		}
	}{
		{name: "nil identity", identity: nil, master: masterData},
		{name: "nil master data", identity: identity, master: nil},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			deps, err := NewDependencies(tc.identity, tc.master)
			if !errors.Is(err, ErrMissingDependency) {
				t.Fatalf("expected missing dependency error, got %v", err)
			}
			if deps != nil {
				t.Fatal("expected no partial dependencies on failure")
			}
		})
	}
}

func TestNewDependenciesRejectsTypedNilDependencies(t *testing.T) {
	var identity *fakeIdentity
	var masterData *fakeMasterData
	validIdentity := &fakeIdentity{}
	validMasterData := &fakeMasterData{}
	cases := []struct {
		name     string
		identity service.IdentityService
		master   interface {
			ListOutlets(context.Context) ([]domain.Outlet, error)
			GetOutlet(context.Context, string) (domain.Outlet, error)
			ListCategories(context.Context) ([]domain.Category, error)
			GetCategory(context.Context, string) (domain.Category, error)
			ListUnits(context.Context) ([]domain.Unit, error)
			GetUnit(context.Context, string) (domain.Unit, error)
			ListProducts(context.Context) ([]domain.Product, error)
			GetProduct(context.Context, string) (domain.Product, error)
		}
	}{
		{name: "typed nil identity", identity: identity, master: validMasterData},
		{name: "typed nil master data", identity: validIdentity, master: masterData},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			deps, err := NewDependencies(tc.identity, tc.master)
			if !errors.Is(err, ErrMissingDependency) || deps != nil {
				t.Fatalf("expected typed nil rejection and no partial result, deps=%v err=%v", deps, err)
			}
		})
	}
}
