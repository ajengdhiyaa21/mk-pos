package db

import (
	"context"
	"crypto/sha256"
	"crypto/tls"
	"crypto/x509"
	"database/sql"
	"fmt"
	"os"
	"time"

	"github.com/go-sql-driver/mysql"
	"mk-pos/internal/config"
)

func OpenMySQL(cfg config.Config) (*sql.DB, error) {
	if cfg.DBName == "" || cfg.ApprovedDBName == "" || cfg.DBName != cfg.ApprovedDBName {
		return nil, fmt.Errorf("database target is not approved")
	}
	loc, err := time.LoadLocation(cfg.DBTimezone)
	if err != nil {
		return nil, fmt.Errorf("database timezone is invalid")
	}
	driverCfg := mysql.Config{
		User:                 cfg.DBUser,
		Passwd:               cfg.DBPassword,
		Net:                  "tcp",
		Addr:                 fmt.Sprintf("%s:%d", cfg.DBHost, cfg.DBPort),
		DBName:               cfg.DBName,
		Params:               map[string]string{"charset": "utf8mb4", "collation": "utf8mb4_unicode_ci"},
		ParseTime:            true,
		Loc:                  loc,
		Timeout:              cfg.DBConnectTimeout,
		ReadTimeout:          cfg.DBReadTimeout,
		WriteTimeout:         cfg.DBWriteTimeout,
		AllowNativePasswords: true,
	}
	if cfg.DBHost != "127.0.0.1" {
		caPEM, err := os.ReadFile(cfg.DBTLSCAFile)
		if err != nil {
			return nil, fmt.Errorf("database TLS CA could not be loaded")
		}
		roots := x509.NewCertPool()
		if !roots.AppendCertsFromPEM(caPEM) {
			return nil, fmt.Errorf("database TLS CA is invalid")
		}
		tlsConfig := &tls.Config{MinVersion: tls.VersionTLS12, RootCAs: roots, ServerName: cfg.DBTLSServerName}
		name := fmt.Sprintf("mk-pos-verified-%x", sha256.Sum256([]byte(cfg.DBTLSCAFile+"\x00"+cfg.DBTLSServerName)))
		if err := mysql.RegisterTLSConfig(name, tlsConfig); err != nil && err.Error() != "TLS config already exists" {
			return nil, fmt.Errorf("database TLS configuration failed")
		}
		driverCfg.TLSConfig = name
	}
	database, err := sql.Open("mysql", driverCfg.FormatDSN())
	if err != nil {
		return nil, fmt.Errorf("database connection could not be opened")
	}
	database.SetMaxOpenConns(cfg.DBMaxOpenConns)
	database.SetMaxIdleConns(cfg.DBMaxIdleConns)
	database.SetConnMaxLifetime(cfg.DBConnMaxLifetime)
	database.SetConnMaxIdleTime(cfg.DBConnMaxIdleTime)
	ctx, cancel := context.WithTimeout(context.Background(), cfg.DBConnectTimeout)
	defer cancel()
	if err := database.PingContext(ctx); err != nil {
		_ = database.Close()
		return nil, fmt.Errorf("database is unavailable")
	}
	return database, nil
}

func WithTransaction(ctx context.Context, database *sql.DB, fn func(context.Context, *sql.Tx) error) error {
	if database == nil || fn == nil {
		return fmt.Errorf("transaction dependencies are required")
	}
	tx, err := database.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("transaction begin failed: %w", err)
	}
	rollback := true
	defer func() {
		if rollback {
			_ = tx.Rollback()
		}
	}()
	if err := fn(ctx, tx); err != nil {
		return err
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("transaction commit failed: %w", err)
	}
	rollback = false
	return nil
}
