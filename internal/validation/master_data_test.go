package validation

import (
	"errors"
	"testing"

	"mk-pos/internal/domain"
)

func TestValidateMasterDataRecordsRejectsDuplicateIDsAndCodes(t *testing.T) {
	baseOutlets := []domain.Outlet{{ID: "out-1", Code: "MK1", Name: "One", Type: "source"}}
	baseCategories := []domain.Category{{ID: "cat-1", Code: "GOODS", Name: "Goods"}}
	baseUnits := []domain.Unit{{ID: "unit-1", Code: "kg", Name: "Kilogram"}}
	baseProducts := []domain.Product{{ID: "prod-1", Code: "P-1", Name: "Product", CategoryID: "cat-1", DefaultUnitID: "unit-1", Active: true}}

	cases := []struct {
		name       string
		outlets    []domain.Outlet
		categories []domain.Category
		units      []domain.Unit
		products   []domain.Product
	}{
		{name: "duplicate outlet id", outlets: append(baseOutlets, baseOutlets[0])},
		{name: "duplicate outlet code", outlets: append(baseOutlets, domain.Outlet{ID: "out-2", Code: "MK1", Name: "Two", Type: "source"})},
		{name: "duplicate category id", outlets: baseOutlets, categories: append(baseCategories, baseCategories[0]), units: baseUnits, products: baseProducts},
		{name: "duplicate category code", outlets: baseOutlets, categories: append(baseCategories, domain.Category{ID: "cat-2", Code: "GOODS", Name: "Other"}), units: baseUnits, products: baseProducts},
		{name: "duplicate unit id", outlets: baseOutlets, categories: baseCategories, units: append(baseUnits, baseUnits[0]), products: baseProducts},
		{name: "duplicate unit code", outlets: baseOutlets, categories: baseCategories, units: append(baseUnits, domain.Unit{ID: "unit-2", Code: "kg", Name: "Other"}), products: baseProducts},
		{name: "duplicate product id", outlets: baseOutlets, categories: baseCategories, units: baseUnits, products: append(baseProducts, baseProducts[0])},
		{name: "duplicate product code", outlets: baseOutlets, categories: baseCategories, units: baseUnits, products: append(baseProducts, domain.Product{ID: "prod-2", Code: "P-1", Name: "Other", CategoryID: "cat-1", DefaultUnitID: "unit-1", Active: true})},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if err := ValidateMasterDataRecords(tc.outlets, tc.categories, tc.units, tc.products); err == nil {
				t.Fatal("expected duplicate fixture to be rejected")
			}
		})
	}
}

func TestValidateMasterDataRejectsInvalidReferencesAndMapKeys(t *testing.T) {
	baseOutlets := map[string]domain.Outlet{"out-1": {ID: "out-1", Code: "MK1", Name: "One", Type: "source"}}
	baseCategories := map[string]domain.Category{"cat-1": {ID: "cat-1", Code: "BARANG_DAGANGAN", Name: "Goods"}}
	baseUnits := map[string]domain.Unit{"unit-1": {ID: "unit-1", Code: "kg", Name: "Kilogram"}}
	baseProducts := map[string]domain.Product{"prod-1": {ID: "prod-1", Code: "P-1", Name: "Product", CategoryID: "cat-1", DefaultUnitID: "unit-1", Active: true}}
	cases := []struct {
		name       string
		outlets    map[string]domain.Outlet
		categories map[string]domain.Category
		units      map[string]domain.Unit
		products   map[string]domain.Product
	}{
		{"outlet key mismatch", map[string]domain.Outlet{"wrong": baseOutlets["out-1"]}, baseCategories, baseUnits, baseProducts},
		{"category key mismatch", baseOutlets, map[string]domain.Category{"wrong": baseCategories["cat-1"]}, baseUnits, baseProducts},
		{"unit key mismatch", baseOutlets, baseCategories, map[string]domain.Unit{"wrong": baseUnits["unit-1"]}, baseProducts},
		{"product key mismatch", baseOutlets, baseCategories, baseUnits, map[string]domain.Product{"wrong": baseProducts["prod-1"]}},
		{"unknown category", baseOutlets, baseCategories, baseUnits, map[string]domain.Product{"prod-1": {ID: "prod-1", Code: "P-1", Name: "Product", CategoryID: "missing", DefaultUnitID: "unit-1", Active: true}}},
		{"unknown unit", baseOutlets, baseCategories, baseUnits, map[string]domain.Product{"prod-1": {ID: "prod-1", Code: "P-1", Name: "Product", CategoryID: "cat-1", DefaultUnitID: "missing", Active: true}}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if err := ValidateMasterData(tc.outlets, tc.categories, tc.units, tc.products); err == nil {
				t.Fatal("expected invalid map catalog to be rejected")
			}
		})
	}
}

func TestValidateMasterDataAcceptsValidMapCatalog(t *testing.T) {
	err := ValidateMasterData(
		map[string]domain.Outlet{"out-1": {ID: "out-1", Code: "MK1", Name: "One", Type: "source"}},
		map[string]domain.Category{"cat-1": {ID: "cat-1", Code: "BARANG_DAGANGAN", Name: "Goods"}},
		map[string]domain.Unit{"unit-1": {ID: "unit-1", Code: "kg", Name: "Kilogram"}},
		map[string]domain.Product{"prod-1": {ID: "prod-1", Code: "P-1", Name: "Product", CategoryID: "cat-1", DefaultUnitID: "unit-1", Active: true}},
	)
	if err != nil {
		t.Fatalf("expected valid map catalog: %v", err)
	}
}

func TestValidateMasterDataRejectsEmptyIDsAndCodes(t *testing.T) {
	cases := []struct {
		name       string
		outlets    []domain.Outlet
		categories []domain.Category
		units      []domain.Unit
		products   []domain.Product
	}{
		{"outlet ID", []domain.Outlet{{ID: " ", Code: "MK1", Name: "One", Type: "source"}}, nil, nil, nil},
		{"category code", []domain.Outlet{{ID: "out-1", Code: "MK1", Name: "One", Type: "source"}}, []domain.Category{{ID: "cat-1", Code: " ", Name: "Goods"}}, nil, nil},
		{"unit code", []domain.Outlet{{ID: "out-1", Code: "MK1", Name: "One", Type: "source"}}, []domain.Category{{ID: "cat-1", Code: "GOODS", Name: "Goods"}}, []domain.Unit{{ID: "unit-1", Code: " ", Name: "Kilogram"}}, nil},
		{"product code", []domain.Outlet{{ID: "out-1", Code: "MK1", Name: "One", Type: "source"}}, []domain.Category{{ID: "cat-1", Code: "GOODS", Name: "Goods"}}, []domain.Unit{{ID: "unit-1", Code: "kg", Name: "Kilogram"}}, []domain.Product{{ID: "prod-1", Code: " ", Name: "Product", CategoryID: "cat-1", DefaultUnitID: "unit-1", Active: true}}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if !errors.Is(ValidateMasterDataRecords(tc.outlets, tc.categories, tc.units, tc.products), ErrInvalidMasterData) {
				t.Fatal("expected empty identity field to be rejected")
			}
		})
	}
}

func TestValidateMasterDataAcceptsValidCatalog(t *testing.T) {
	err := ValidateMasterDataRecords(
		[]domain.Outlet{{ID: "out-1", Code: "MK1", Name: "One", Type: "source"}},
		[]domain.Category{{ID: "cat-1", Code: "BARANG_DAGANGAN", Name: "Barang Dagangan"}},
		[]domain.Unit{{ID: "unit-1", Code: "kg", Name: "Kilogram"}},
		[]domain.Product{{ID: "prod-1", Code: "P-1", Name: "Product", CategoryID: "cat-1", DefaultUnitID: "unit-1", Active: true}},
	)
	if err != nil {
		t.Fatalf("expected valid catalog: %v", err)
	}
}
