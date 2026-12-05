package validation

import (
	"errors"
	"fmt"
	"strings"

	"mk-pos/internal/domain"
)

var ErrInvalidMasterData = errors.New("master data is invalid")

func ValidateMasterDataRecords(outlets []domain.Outlet, categories []domain.Category, units []domain.Unit, products []domain.Product) error {
	if err := ValidateOutletRecords(outlets); err != nil {
		return err
	}
	if err := validateCategories(categories); err != nil {
		return err
	}
	if err := validateUnits(units); err != nil {
		return err
	}
	if err := validateProducts(products, categories, units); err != nil {
		return err
	}
	return nil
}

func ValidateOutletRecords(records []domain.Outlet) error {
	return validateOutlets(records)
}

func ValidateMasterData(outlets map[string]domain.Outlet, categories map[string]domain.Category, units map[string]domain.Unit, products map[string]domain.Product) error {
	for id, outlet := range outlets {
		if id != outlet.ID {
			return fmt.Errorf("%w: outlet map key mismatch", ErrInvalidMasterData)
		}
	}
	for id, category := range categories {
		if id != category.ID {
			return fmt.Errorf("%w: category map key mismatch", ErrInvalidMasterData)
		}
	}
	for id, unit := range units {
		if id != unit.ID {
			return fmt.Errorf("%w: unit map key mismatch", ErrInvalidMasterData)
		}
	}
	for id, product := range products {
		if id != product.ID {
			return fmt.Errorf("%w: product map key mismatch", ErrInvalidMasterData)
		}
	}
	return ValidateMasterDataRecords(mapValues(outlets), mapCategoryValues(categories), mapUnitValues(units), mapProductValues(products))
}

func validateOutlets(records []domain.Outlet) error {
	ids, codes := map[string]bool{}, map[string]bool{}
	for _, record := range records {
		if strings.TrimSpace(record.ID) == "" || strings.TrimSpace(record.Code) == "" || strings.TrimSpace(record.Name) == "" || strings.TrimSpace(record.Type) == "" {
			return fmt.Errorf("%w: outlet has empty identity field", ErrInvalidMasterData)
		}
		if ids[record.ID] || codes[record.Code] {
			return fmt.Errorf("%w: duplicate outlet identity", ErrInvalidMasterData)
		}
		ids[record.ID], codes[record.Code] = true, true
	}
	return nil
}

func validateCategories(records []domain.Category) error {
	ids, codes := map[string]bool{}, map[string]bool{}
	for _, record := range records {
		if err := domain.ValidateCategoryMetadata(record); err != nil {
			return fmt.Errorf("%w: %v", ErrInvalidMasterData, err)
		}
		if ids[record.ID] || codes[record.Code] {
			return fmt.Errorf("%w: duplicate category identity", ErrInvalidMasterData)
		}
		ids[record.ID], codes[record.Code] = true, true
	}
	return nil
}

func validateUnits(records []domain.Unit) error {
	ids, codes := map[string]bool{}, map[string]bool{}
	for _, record := range records {
		if strings.TrimSpace(record.ID) == "" || strings.TrimSpace(record.Code) == "" || strings.TrimSpace(record.Name) == "" || ids[record.ID] || codes[record.Code] {
			return fmt.Errorf("%w: invalid or duplicate unit identity", ErrInvalidMasterData)
		}
		ids[record.ID], codes[record.Code] = true, true
	}
	return nil
}

func validateProducts(records []domain.Product, categories []domain.Category, units []domain.Unit) error {
	ids, codes := map[string]bool{}, map[string]bool{}
	categoryIDs, unitIDs := map[string]bool{}, map[string]bool{}
	for _, category := range categories {
		categoryIDs[category.ID] = true
	}
	for _, unit := range units {
		unitIDs[unit.ID] = true
	}
	for _, record := range records {
		if strings.TrimSpace(record.ID) == "" || strings.TrimSpace(record.Code) == "" || strings.TrimSpace(record.Name) == "" || !categoryIDs[record.CategoryID] || !unitIDs[record.DefaultUnitID] || ids[record.ID] || codes[record.Code] {
			return fmt.Errorf("%w: invalid or duplicate product reference", ErrInvalidMasterData)
		}
		ids[record.ID], codes[record.Code] = true, true
	}
	return nil
}

func mapValues(m map[string]domain.Outlet) []domain.Outlet {
	result := make([]domain.Outlet, 0, len(m))
	for _, value := range m {
		result = append(result, value)
	}
	return result
}
func mapCategoryValues(m map[string]domain.Category) []domain.Category {
	result := make([]domain.Category, 0, len(m))
	for _, value := range m {
		result = append(result, value)
	}
	return result
}
func mapUnitValues(m map[string]domain.Unit) []domain.Unit {
	result := make([]domain.Unit, 0, len(m))
	for _, value := range m {
		result = append(result, value)
	}
	return result
}
func mapProductValues(m map[string]domain.Product) []domain.Product {
	result := make([]domain.Product, 0, len(m))
	for _, value := range m {
		result = append(result, value)
	}
	return result
}
