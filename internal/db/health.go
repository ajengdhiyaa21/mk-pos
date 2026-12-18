package db

import (
	"context"
	"database/sql"
	"fmt"
)

func CheckReadiness(ctx context.Context, database *sql.DB) error {
	if database == nil {
		return fmt.Errorf("database is not configured")
	}
	if err := database.PingContext(ctx); err != nil {
		return fmt.Errorf("database is not ready")
	}
	return nil
}
