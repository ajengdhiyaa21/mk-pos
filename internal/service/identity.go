package service

import (
	"context"

	"mk-pos/internal/domain"
)

type IdentityService interface {
	GetUser(ctx context.Context, userID string) (domain.User, error)
	ListOutlets(ctx context.Context) ([]domain.Outlet, error)
}
