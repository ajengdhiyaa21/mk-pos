package config_test

import (
	"strings"
	"testing"

	"mk-pos/internal/config"
)

func env(values map[string]string) func(string) string {
	return func(key string) string { return values[key] }
}

func validEnv() map[string]string {
	return map[string]string{
		"APP_ENV":                 "development",
		"DB_HOST":                 "127.0.0.1",
		"DB_PORT":                 "3306",
		"DB_NAME":                 "mk_pos_dev",
		"DB_APPROVED_NAME":        "mk_pos_dev",
		"DB_USER":                 "mk_pos_app",
		"DB_PASSWORD":             "test-only-secret",
		"DB_MAX_OPEN_CONNS":       "10",
		"DB_MAX_IDLE_CONNS":       "5",
		"DB_CONN_MAX_LIFETIME":    "5m",
		"DB_CONN_MAX_IDLE_TIME":   "1m",
		"DB_CONNECT_TIMEOUT":      "2s",
		"DB_READ_TIMEOUT":         "3s",
		"DB_WRITE_TIMEOUT":        "3s",
		"DB_TIMEZONE":             "UTC",
		"APP_TIMEZONE":            "Asia/Jakarta",
		"DB_OPTIONAL_DEVELOPMENT": "false",
	}
}

func TestLoadConfigRequiresExplicitEnvironment(t *testing.T) {
	values := validEnv()
	delete(values, "APP_ENV")
	if _, err := config.LoadConfig(env(values)); err == nil {
		t.Fatal("missing APP_ENV was accepted")
	}
	values["APP_ENV"] = "staging"
	if _, err := config.LoadConfig(env(values)); err == nil {
		t.Fatal("unknown APP_ENV was accepted")
	}
}

func TestLoadConfigRejectsDatabaseTargetDifferentFromApprovedTarget(t *testing.T) {
	values := validEnv()
	values["DB_NAME"] = "another_database"
	if _, err := config.LoadConfig(env(values)); err == nil {
		t.Fatal("database target different from approved target was accepted")
	}

	values = validEnv()
	values["APP_ENV"] = "production"
	delete(values, "DB_APPROVED_NAME")
	if _, err := config.LoadConfig(env(values)); err == nil {
		t.Fatal("production without approved database target was accepted")
	}
}

func TestLoadConfigRequiresTLSForNonLocalDatabase(t *testing.T) {
	values := validEnv()
	values["DB_HOST"] = "db.example.internal"
	if _, err := config.LoadConfig(env(values)); err == nil {
		t.Fatal("non-local database without TLS configuration was accepted")
	}
	values["DB_TLS_CA_FILE"] = "C:\\certs\\mkpos-ca.pem"
	values["DB_TLS_SERVER_NAME"] = "db.example.internal"
	if _, err := config.LoadConfig(env(values)); err != nil {
		t.Fatalf("non-local database with TLS configuration rejected: %v", err)
	}
}

func TestLoadConfigRejectsOfflineModeForNonLocalHost(t *testing.T) {
	values := validEnv()
	values["DB_HOST"] = "db.example.internal"
	values["DB_OPTIONAL_DEVELOPMENT"] = "true"
	if _, err := config.LoadConfig(env(values)); err == nil {
		t.Fatal("offline mode was accepted for non-local host")
	}
}

func TestLoadConfigAcceptsValidConfiguration(t *testing.T) {
	cfg, err := config.LoadConfig(env(validEnv()))
	if err != nil {
		t.Fatalf("LoadConfig() error = %v", err)
	}
	if cfg.DBHost != "127.0.0.1" || cfg.DBPort != 3306 || cfg.DBName != "mk_pos_dev" {
		t.Fatalf("unexpected database target: %+v", cfg)
	}
	if cfg.DBMaxOpenConns != 10 || cfg.DBMaxIdleConns != 5 {
		t.Fatalf("unexpected pool configuration: %+v", cfg)
	}
	if cfg.DBPassword != "test-only-secret" {
		t.Fatal("configuration did not retain password for driver use")
	}
	if strings.Contains(cfg.RedactedDSN(), "test-only-secret") {
		t.Fatal("redacted DSN contains the database password")
	}
}

func TestLoadConfigRejectsMissingPasswordOutsideLocalDevelopmentWithoutLeakingSecret(t *testing.T) {
	values := validEnv()
	values["DB_PASSWORD"] = ""
	values["DB_HOST"] = "db.internal"
	_, err := config.LoadConfig(env(values))
	if err == nil {
		t.Fatal("LoadConfig() accepted missing database password")
	}
	if strings.Contains(err.Error(), "test-only-secret") {
		t.Fatalf("configuration error leaked a secret: %v", err)
	}
}

func TestLoadConfigAllowsEmptyPasswordOnlyForLocalDevelopment(t *testing.T) {
	values := validEnv()
	values["DB_PASSWORD"] = ""
	cfg, err := config.LoadConfig(env(values))
	if err != nil {
		t.Fatalf("local development empty password rejected: %v", err)
	}
	if cfg.AppEnv != "development" || cfg.DBHost != "127.0.0.1" || cfg.DBPassword != "" {
		t.Fatalf("unexpected local empty-password configuration: %+v", cfg)
	}
}

func TestLoadConfigRejectsEmptyPasswordInProduction(t *testing.T) {
	values := validEnv()
	values["APP_ENV"] = "production"
	values["DB_PASSWORD"] = ""
	if _, err := config.LoadConfig(env(values)); err == nil {
		t.Fatal("production accepted an empty database password")
	}
}

func TestLoadMigrationConfigAllowsEmptyPasswordOnlyForLocalDevelopment(t *testing.T) {
	values := validEnv()
	values["DB_MIGRATOR_USER"] = "mk_pos_migrator"
	values["DB_MIGRATOR_PASSWORD"] = ""
	if _, err := config.LoadMigrationConfig(env(values)); err != nil {
		t.Fatalf("local development empty migration password rejected: %v", err)
	}

	values["DB_HOST"] = "db.internal"
	if _, err := config.LoadMigrationConfig(env(values)); err == nil {
		t.Fatal("non-local migration configuration accepted an empty password")
	}
}

func TestLoadConfigRejectsInvalidPortAndProductionOfflineMode(t *testing.T) {
	values := validEnv()
	values["DB_PORT"] = "not-a-port"
	if _, err := config.LoadConfig(env(values)); err == nil {
		t.Fatal("LoadConfig() accepted invalid database port")
	}

	values = validEnv()
	values["APP_ENV"] = "production"
	values["DB_OPTIONAL_DEVELOPMENT"] = "true"
	if _, err := config.LoadConfig(env(values)); err == nil {
		t.Fatal("production configuration accepted development-only offline mode")
	}
}

func TestLoadConfigAllowsExplicitDevelopmentOfflineMode(t *testing.T) {
	values := validEnv()
	values["DB_OPTIONAL_DEVELOPMENT"] = "true"
	delete(values, "DB_PASSWORD")
	// Offline mode is explicit and development-only; no credential is required
	// because the application must not attempt a database connection.
	cfg, err := config.LoadConfig(env(values))
	if err != nil {
		t.Fatalf("LoadConfig() error = %v", err)
	}
	if !cfg.AllowOfflineDevelopment {
		t.Fatal("explicit development offline mode was not enabled")
	}
}

func TestLoadMigrationConfigUsesSeparateMigrationCredentials(t *testing.T) {
	values := validEnv()
	values["DB_USER"] = "should-not-be-used"
	values["DB_PASSWORD"] = "application-secret"
	values["DB_MIGRATOR_USER"] = "mk_pos_migrator"
	values["DB_MIGRATOR_PASSWORD"] = "migration-secret"
	cfg, err := config.LoadMigrationConfig(env(values))
	if err != nil {
		t.Fatalf("LoadMigrationConfig() error = %v", err)
	}
	if cfg.DBUser != "mk_pos_migrator" || cfg.DBPassword != "migration-secret" {
		t.Fatalf("migration credentials were not selected")
	}
}
