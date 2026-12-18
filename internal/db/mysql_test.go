package db_test

import (
	"context"
	"strings"
	"testing"
	"time"

	"mk-pos/internal/config"
	"mk-pos/internal/db"
)

func unavailableConfig() config.Config {
	return config.Config{
		AppEnv:           "development",
		DBHost:           "127.0.0.1",
		DBPort:           1,
		DBName:           "mk_pos_dev",
		DBUser:           "mk_pos_app",
		DBPassword:       "test-only-secret",
		DBMaxOpenConns:   2,
		DBMaxIdleConns:   1,
		DBConnectTimeout: 50 * time.Millisecond,
		DBReadTimeout:    50 * time.Millisecond,
		DBWriteTimeout:   50 * time.Millisecond,
		DBTimezone:       "UTC",
	}
}

func TestOpenMySQLFailsClosedWhenDatabaseUnavailable(t *testing.T) {
	_, err := db.OpenMySQL(unavailableConfig())
	if err == nil {
		t.Fatal("OpenMySQL() unexpectedly succeeded")
	}
	if strings.Contains(err.Error(), "test-only-secret") {
		t.Fatalf("connection error leaked secret: %v", err)
	}
}

func TestCheckReadinessRejectsMissingDatabase(t *testing.T) {
	if err := db.CheckReadiness(context.Background(), nil); err == nil {
		t.Fatal("CheckReadiness() accepted nil database")
	}
}
