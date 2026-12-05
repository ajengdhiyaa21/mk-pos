package service

import (
	"context"
	"testing"

	"mk-pos/internal/domain"
)

type masterDataConsumer struct{ service MasterDataService }

func TestMasterDataServiceReadContract(t *testing.T) {
	var _ MasterDataService = (*contractMasterDataService)(nil)
	consumer := masterDataConsumer{service: &contractMasterDataService{}}
	if consumer.service == nil {
		t.Fatal("expected service contract to be assignable")
	}
}

type contractMasterDataService struct{}

func (*contractMasterDataService) ListOutlets(context.Context) ([]domain.Outlet, error) {
	return nil, nil
}
func (*contractMasterDataService) GetOutlet(context.Context, string) (domain.Outlet, error) {
	return domain.Outlet{}, nil
}
func (*contractMasterDataService) ListCategories(context.Context) ([]domain.Category, error) {
	return nil, nil
}
func (*contractMasterDataService) GetCategory(context.Context, string) (domain.Category, error) {
	return domain.Category{}, nil
}
func (*contractMasterDataService) ListUnits(context.Context) ([]domain.Unit, error) { return nil, nil }
func (*contractMasterDataService) GetUnit(context.Context, string) (domain.Unit, error) {
	return domain.Unit{}, nil
}
func (*contractMasterDataService) ListProducts(context.Context) ([]domain.Product, error) {
	return nil, nil
}
func (*contractMasterDataService) GetProduct(context.Context, string) (domain.Product, error) {
	return domain.Product{}, nil
}
