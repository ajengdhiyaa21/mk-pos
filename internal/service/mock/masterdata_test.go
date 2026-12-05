package mock

import (
	"context"
	"errors"
	"testing"

	"mk-pos/internal/domain"
)

func TestMasterDataServiceListsAndGetsAllEntities(t *testing.T) {
	service := NewMasterDataService()
	ctx := context.Background()

	outlets, err := service.ListOutlets(ctx)
	if err != nil || len(outlets) != 3 {
		t.Fatalf("expected three outlets, got %d, %v", len(outlets), err)
	}
	if outlets[0].ID >= outlets[1].ID || outlets[1].ID >= outlets[2].ID {
		t.Fatalf("expected deterministic outlet ordering: %#v", outlets)
	}

	categories, err := service.ListCategories(ctx)
	if err != nil || len(categories) != 4 {
		t.Fatalf("expected four categories, got %d, %v", len(categories), err)
	}
	units, err := service.ListUnits(ctx)
	if err != nil || len(units) != 4 {
		t.Fatalf("expected four units, got %d, %v", len(units), err)
	}
	products, err := service.ListProducts(ctx)
	if err != nil || len(products) == 0 {
		t.Fatalf("expected products, got %d, %v", len(products), err)
	}

	if _, err := service.GetOutlet(ctx, outlets[0].ID); err != nil {
		t.Fatal(err)
	}
	if _, err := service.GetCategory(ctx, categories[0].ID); err != nil {
		t.Fatal(err)
	}
	if _, err := service.GetUnit(ctx, units[0].ID); err != nil {
		t.Fatal(err)
	}
	if _, err := service.GetProduct(ctx, products[0].ID); err != nil {
		t.Fatal(err)
	}
}

func TestMasterDataServiceReturnsNotFound(t *testing.T) {
	service := NewMasterDataService()
	ctx := context.Background()
	for name, lookup := range map[string]func() error{
		"outlet":   func() error { _, err := service.GetOutlet(ctx, "missing"); return err },
		"category": func() error { _, err := service.GetCategory(ctx, "missing"); return err },
		"unit":     func() error { _, err := service.GetUnit(ctx, "missing"); return err },
		"product":  func() error { _, err := service.GetProduct(ctx, "missing"); return err },
	} {
		t.Run(name, func(t *testing.T) {
			if err := lookup(); !errors.Is(err, ErrMasterDataNotFound) {
				t.Fatalf("expected not found, got %v", err)
			}
		})
	}
}

func TestMasterDataServiceProtectsFixtureState(t *testing.T) {
	service := NewMasterDataService()
	ctx := context.Background()
	outlets, _ := service.ListOutlets(ctx)
	outlets[0].Name = "mutated"
	products, _ := service.ListProducts(ctx)
	products[0].Name = "mutated"
	currentOutlet, _ := service.GetOutlet(ctx, outlets[0].ID)
	currentProduct, _ := service.GetProduct(ctx, products[0].ID)
	if currentOutlet.Name == "mutated" || currentProduct.Name == "mutated" {
		t.Fatal("fixture state was mutated through returned values")
	}
}

func TestMasterDataServiceKeepsInactiveProductReadable(t *testing.T) {
	service := NewMasterDataService()
	ctx := context.Background()
	products, _ := service.ListProducts(ctx)
	found := false
	for _, product := range products {
		if !product.Active {
			found = true
			if _, err := service.GetProduct(ctx, product.ID); err != nil {
				t.Fatal(err)
			}
		}
	}
	if !found {
		t.Fatal("expected an inactive fixture product")
	}
}

func TestMasterDataOutletCatalogMatchesIdentityFixture(t *testing.T) {
	master := NewMasterDataService()
	identity := NewIdentityService()
	ctx := context.Background()
	masterOutlets, _ := master.ListOutlets(ctx)
	identityOutlets, _ := identity.ListOutlets(ctx)
	if len(masterOutlets) != len(identityOutlets) {
		t.Fatal("outlet catalog lengths differ")
	}
	for i := range masterOutlets {
		if masterOutlets[i] != identityOutlets[i] {
			t.Fatalf("outlet mismatch at %d: %#v != %#v", i, masterOutlets[i], identityOutlets[i])
		}
	}
}

var _ interface {
	ListOutlets(context.Context) ([]domain.Outlet, error)
} = (*MasterDataService)(nil)
