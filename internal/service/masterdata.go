package service

import (
	"context"

	"mk-pos/internal/domain"
)

type MasterDataService interface {
	ListOutlets(ctx context.Context) ([]domain.Outlet, error)
	GetOutlet(ctx context.Context, outletID string) (domain.Outlet, error)
	ListCategories(ctx context.Context) ([]domain.Category, error)
	GetCategory(ctx context.Context, categoryID string) (domain.Category, error)
	ListUnits(ctx context.Context) ([]domain.Unit, error)
	GetUnit(ctx context.Context, unitID string) (domain.Unit, error)
	ListProducts(ctx context.Context) ([]domain.Product, error)
	GetProduct(ctx context.Context, productID string) (domain.Product, error)
}
