package domain

import (
	"errors"
	"testing"
)

func TestValidateItemReferenceAcceptsKnownProduct(t *testing.T) {
	productID := "prod-001"
	err := ValidateItemReference(ItemReference{ProductID: &productID}, map[string]Product{
		productID: {ID: productID},
	})
	if err != nil {
		t.Fatalf("expected known product reference to be valid: %v", err)
	}
}

func TestValidateItemReferenceAcceptsNonEmptyFreeText(t *testing.T) {
	freeText := "Kardus bekas"
	if err := ValidateItemReference(ItemReference{FreeText: &freeText}, nil); err != nil {
		t.Fatalf("expected free-text reference to be valid: %v", err)
	}
}

func TestValidateItemReferenceRejectsEmptyAndAmbiguousReferences(t *testing.T) {
	empty := "  "
	productID := "prod-001"
	cases := []struct {
		name string
		ref  ItemReference
	}{
		{name: "empty", ref: ItemReference{}},
		{name: "whitespace free text", ref: ItemReference{FreeText: &empty}},
		{name: "both sources", ref: ItemReference{ProductID: &productID, FreeText: &empty}},
		{name: "empty product pointer", ref: ItemReference{ProductID: &empty}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if err := ValidateItemReference(tc.ref, nil); err == nil {
				t.Fatal("expected invalid item reference to be rejected")
			}
		})
	}
}

func TestValidateItemReferenceRejectsUnknownProduct(t *testing.T) {
	productID := "missing"
	err := ValidateItemReference(ItemReference{ProductID: &productID}, map[string]Product{})
	if !errors.Is(err, ErrUnknownProduct) {
		t.Fatalf("expected unknown product error, got %v", err)
	}
}

func TestValidateItemReferenceRejectsNonNilEmptyOrWhitespaceSecondPointer(t *testing.T) {
	productID := "prod-001"
	freeTextValues := []string{"", "  "}
	products := map[string]Product{productID: {ID: productID}}
	for _, freeText := range freeTextValues {
		err := ValidateItemReference(ItemReference{ProductID: &productID, FreeText: &freeText}, products)
		if !errors.Is(err, ErrInvalidItemReference) {
			t.Fatalf("expected non-nil free-text %q to be ambiguous, got %v", freeText, err)
		}
	}
}

func TestValidateItemReferenceRejectsEmptyProductWithValidFreeText(t *testing.T) {
	productID := "  "
	freeText := "Kardus bekas"
	err := ValidateItemReference(ItemReference{ProductID: &productID, FreeText: &freeText}, nil)
	if !errors.Is(err, ErrInvalidItemReference) {
		t.Fatalf("expected empty product pointer to be ambiguous, got %v", err)
	}
}

func TestValidateItemReferenceRejectsTwoValidPointers(t *testing.T) {
	productID := "prod-001"
	freeText := "Kardus bekas"
	err := ValidateItemReference(ItemReference{ProductID: &productID, FreeText: &freeText}, map[string]Product{
		productID: {ID: productID},
	})
	if !errors.Is(err, ErrInvalidItemReference) {
		t.Fatalf("expected two valid pointers to be ambiguous, got %v", err)
	}
}

func TestValidateItemReferenceDoesNotMutateInput(t *testing.T) {
	productID := "  prod-001  "
	freeText := "  "
	reference := ItemReference{ProductID: &productID, FreeText: &freeText}
	products := map[string]Product{"prod-001": {ID: "prod-001"}}
	_ = ValidateItemReference(reference, products)
	if productID != "  prod-001  " || freeText != "  " {
		t.Fatal("validation mutated input values")
	}
}

func TestCategoryMetadataUsesConfirmedFlags(t *testing.T) {
	cases := []Category{
		{ID: "cat-goods", Code: "BARANG_DAGANGAN", Name: "Barang Dagangan"},
		{ID: "cat-asset", Code: "ASET_BARKAS", Name: "Aset/Barkas", AssetNumberRequired: true},
		{ID: "cat-residue", Code: "RESIDU_EX_PROPERTY", Name: "Residu/Ex. Property"},
		{ID: "cat-box", Code: "DUS_DUPLEK", Name: "Dus/Duplek", FreeTextMetadataRequired: true},
	}
	for _, category := range cases {
		if err := ValidateCategoryMetadata(category); err != nil {
			t.Errorf("category %s should be valid: %v", category.ID, err)
		}
	}
}

func TestCategoryMetadataRejectsIncorrectConfirmedFlags(t *testing.T) {
	cases := []Category{
		{ID: "cat-asset", Code: "ASET_BARKAS", Name: "Aset/Barkas"},
		{ID: "cat-box", Code: "DUS_DUPLEK", Name: "Dus/Duplek"},
		{ID: "cat-residue", Code: "RESIDU_EX_PROPERTY", Name: "Residu/Ex. Property", AssetNumberRequired: true},
		{ID: "cat-goods", Code: "BARANG_DAGANGAN", Name: "Barang Dagangan", FreeTextMetadataRequired: true},
	}
	for _, category := range cases {
		if !errors.Is(ValidateCategoryMetadata(category), ErrInvalidCategory) {
			t.Errorf("expected invalid flags for %s to be rejected", category.Code)
		}
	}
}
