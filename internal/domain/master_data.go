package domain

import (
	"errors"
	"strings"
)

var (
	ErrInvalidItemReference = errors.New("item reference is invalid")
	ErrUnknownProduct       = errors.New("product is unknown")
	ErrInvalidCategory      = errors.New("category metadata is invalid")
)

type Category struct {
	ID                       string
	Code                     string
	Name                     string
	AssetNumberRequired      bool
	FreeTextMetadataRequired bool
}

type Unit struct {
	ID   string
	Code string
	Name string
}

type Product struct {
	ID            string
	Code          string
	Name          string
	CategoryID    string
	DefaultUnitID string
	Active        bool
}

type ItemReference struct {
	ProductID *string
	FreeText  *string
}

func ValidateItemReference(reference ItemReference, products map[string]Product) error {
	if reference.ProductID == nil && reference.FreeText == nil {
		return ErrInvalidItemReference
	}
	if reference.ProductID != nil && reference.FreeText != nil {
		return ErrInvalidItemReference
	}
	if reference.ProductID == nil {
		if strings.TrimSpace(*reference.FreeText) == "" {
			return ErrInvalidItemReference
		}
		return nil
	}
	if strings.TrimSpace(*reference.ProductID) == "" {
		return ErrInvalidItemReference
	}
	id := strings.TrimSpace(*reference.ProductID)
	product, ok := products[id]
	if !ok || product.ID != id {
		return ErrUnknownProduct
	}
	return nil
}

func ValidateCategoryMetadata(category Category) error {
	if strings.TrimSpace(category.ID) == "" || strings.TrimSpace(category.Code) == "" || strings.TrimSpace(category.Name) == "" {
		return ErrInvalidCategory
	}
	if category.Code == "ASET_BARKAS" && !category.AssetNumberRequired {
		return ErrInvalidCategory
	}
	if category.Code != "ASET_BARKAS" && category.AssetNumberRequired {
		return ErrInvalidCategory
	}
	if category.Code == "DUS_DUPLEK" && !category.FreeTextMetadataRequired {
		return ErrInvalidCategory
	}
	if category.Code != "DUS_DUPLEK" && category.FreeTextMetadataRequired {
		return ErrInvalidCategory
	}
	return nil
}
