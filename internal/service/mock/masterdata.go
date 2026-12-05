package mock

import (
	"context"
	"errors"
	"fmt"
	"sort"

	"mk-pos/internal/domain"
	"mk-pos/internal/service"
	"mk-pos/internal/validation"
)

var ErrMasterDataNotFound = errors.New("master data not found")

type MasterDataService struct {
	outlets    map[string]domain.Outlet
	categories map[string]domain.Category
	units      map[string]domain.Unit
	products   map[string]domain.Product
}

func NewMasterDataService() *MasterDataService {
	outletRecords := SimulatedOutlets()
	categories := []domain.Category{
		{ID: "cat-barang-dagangan", Code: "BARANG_DAGANGAN", Name: "Barang Dagangan"},
		{ID: "cat-aset-barkas", Code: "ASET_BARKAS", Name: "Aset/Barkas", AssetNumberRequired: true},
		{ID: "cat-residu-ex-property", Code: "RESIDU_EX_PROPERTY", Name: "Residu/Ex. Property"},
		{ID: "cat-dus-duplek", Code: "DUS_DUPLEK", Name: "Dus/Duplek", FreeTextMetadataRequired: true},
	}
	units := []domain.Unit{
		{ID: "unit-kg", Code: "kg", Name: "Kilogram"},
		{ID: "unit-pcs", Code: "pcs", Name: "Pieces"},
		{ID: "unit-unit", Code: "unit", Name: "Unit"},
		{ID: "unit-ikat", Code: "ikat", Name: "Ikat"},
	}
	products := []domain.Product{
		{ID: "prod-demo-shirt", Code: "DEMO-SHIRT", Name: "Demo Kaos Cotton", CategoryID: categories[0].ID, DefaultUnitID: units[1].ID, Active: true},
		{ID: "prod-demo-box", Code: "DEMO-BOX", Name: "Demo Kardus Bekas", CategoryID: categories[3].ID, DefaultUnitID: units[0].ID, Active: true},
		{ID: "prod-demo-display", Code: "DEMO-DISPLAY", Name: "Demo Rak Display", CategoryID: categories[2].ID, DefaultUnitID: units[2].ID, Active: false},
	}
	if err := validation.ValidateMasterDataRecords(outletRecords, categories, units, products); err != nil {
		panic(fmt.Sprintf("invalid mock master data: %v", err))
	}
	outletMap, err := newValidatedOutletMap(outletRecords)
	if err != nil {
		panic(err)
	}
	return &MasterDataService{
		outlets: outletMap, categories: toCategoryMap(categories), units: toUnitMap(units), products: toProductMap(products),
	}
}

var _ service.MasterDataService = (*MasterDataService)(nil)

func (s *MasterDataService) ListOutlets(_ context.Context) ([]domain.Outlet, error) {
	return sortedOutlets(s.outlets), nil
}
func (s *MasterDataService) GetOutlet(_ context.Context, id string) (domain.Outlet, error) {
	value, ok := s.outlets[id]
	if !ok {
		return domain.Outlet{}, fmt.Errorf("%w: outlet %s", ErrMasterDataNotFound, id)
	}
	return value, nil
}
func (s *MasterDataService) ListCategories(_ context.Context) ([]domain.Category, error) {
	return sortedCategories(s.categories), nil
}
func (s *MasterDataService) GetCategory(_ context.Context, id string) (domain.Category, error) {
	value, ok := s.categories[id]
	if !ok {
		return domain.Category{}, fmt.Errorf("%w: category %s", ErrMasterDataNotFound, id)
	}
	return value, nil
}
func (s *MasterDataService) ListUnits(_ context.Context) ([]domain.Unit, error) {
	return sortedUnits(s.units), nil
}
func (s *MasterDataService) GetUnit(_ context.Context, id string) (domain.Unit, error) {
	value, ok := s.units[id]
	if !ok {
		return domain.Unit{}, fmt.Errorf("%w: unit %s", ErrMasterDataNotFound, id)
	}
	return value, nil
}
func (s *MasterDataService) ListProducts(_ context.Context) ([]domain.Product, error) {
	return sortedProducts(s.products), nil
}
func (s *MasterDataService) GetProduct(_ context.Context, id string) (domain.Product, error) {
	value, ok := s.products[id]
	if !ok {
		return domain.Product{}, fmt.Errorf("%w: product %s", ErrMasterDataNotFound, id)
	}
	return value, nil
}

func toOutletMap(values []domain.Outlet) map[string]domain.Outlet {
	result := make(map[string]domain.Outlet, len(values))
	for _, value := range values {
		result[value.ID] = value
	}
	return result
}
func toCategoryMap(values []domain.Category) map[string]domain.Category {
	result := make(map[string]domain.Category, len(values))
	for _, value := range values {
		result[value.ID] = value
	}
	return result
}
func toUnitMap(values []domain.Unit) map[string]domain.Unit {
	result := make(map[string]domain.Unit, len(values))
	for _, value := range values {
		result[value.ID] = value
	}
	return result
}
func toProductMap(values []domain.Product) map[string]domain.Product {
	result := make(map[string]domain.Product, len(values))
	for _, value := range values {
		result[value.ID] = value
	}
	return result
}
func sortedOutlets(values map[string]domain.Outlet) []domain.Outlet {
	ids := make([]string, 0, len(values))
	for id := range values {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	result := make([]domain.Outlet, 0, len(ids))
	for _, id := range ids {
		result = append(result, values[id])
	}
	return result
}
func sortedCategories(values map[string]domain.Category) []domain.Category {
	ids := make([]string, 0, len(values))
	for id := range values {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	result := make([]domain.Category, 0, len(ids))
	for _, id := range ids {
		result = append(result, values[id])
	}
	return result
}
func sortedUnits(values map[string]domain.Unit) []domain.Unit {
	ids := make([]string, 0, len(values))
	for id := range values {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	result := make([]domain.Unit, 0, len(ids))
	for _, id := range ids {
		result = append(result, values[id])
	}
	return result
}
func sortedProducts(values map[string]domain.Product) []domain.Product {
	ids := make([]string, 0, len(values))
	for id := range values {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	result := make([]domain.Product, 0, len(ids))
	for _, id := range ids {
		result = append(result, values[id])
	}
	return result
}
