package config

import (
	"fmt"
	"strconv"
	"strings"
	"time"
)

// Config contains runtime database and application settings. Password is kept
// in memory only for driver construction and must never be logged or returned
// in diagnostics.
type Config struct {
	AppEnv                  string
	DBHost                  string
	DBPort                  int
	DBName                  string
	ApprovedDBName          string
	DBUser                  string
	DBPassword              string
	DBMaxOpenConns          int
	DBMaxIdleConns          int
	DBConnMaxLifetime       time.Duration
	DBConnMaxIdleTime       time.Duration
	DBConnectTimeout        time.Duration
	DBReadTimeout           time.Duration
	DBWriteTimeout          time.Duration
	DBTimezone              string
	OperationalTimezone     string
	DBTLSCAFile             string
	DBTLSServerName         string
	AllowOfflineDevelopment bool
}

func LoadConfig(getenv func(string) string) (Config, error) {
	if getenv == nil {
		return Config{}, fmt.Errorf("configuration reader is required")
	}
	appEnv := strings.TrimSpace(getenv("APP_ENV"))
	if appEnv == "" {
		return Config{}, fmt.Errorf("APP_ENV is required")
	}
	c := Config{AppEnv: appEnv}
	if c.AppEnv != "development" && c.AppEnv != "production" {
		return Config{}, fmt.Errorf("APP_ENV must be development or production")
	}
	if c.AppEnv == "production" && strings.EqualFold(strings.TrimSpace(getenv("DB_OPTIONAL_DEVELOPMENT")), "true") {
		return Config{}, fmt.Errorf("DB_OPTIONAL_DEVELOPMENT is development-only")
	}
	c.DBHost = strings.TrimSpace(getenv("DB_HOST"))
	c.DBName = strings.TrimSpace(getenv("DB_NAME"))
	c.ApprovedDBName = strings.TrimSpace(getenv("DB_APPROVED_NAME"))
	if c.ApprovedDBName == "" && c.AppEnv == "development" && c.DBHost == "127.0.0.1" {
		c.ApprovedDBName = "mk_pos_dev"
	}
	if c.ApprovedDBName == "" {
		return Config{}, fmt.Errorf("DB_APPROVED_NAME is required")
	}
	c.DBUser = strings.TrimSpace(getenv("DB_USER"))
	c.DBPassword = getenv("DB_PASSWORD")
	if c.DBHost == "" || c.DBName == "" || c.DBUser == "" {
		if !offlineDevelopment(getenv, c.AppEnv) {
			return Config{}, fmt.Errorf("DB_HOST, DB_NAME, and DB_USER are required")
		}
	}
	if c.DBName != c.ApprovedDBName {
		return Config{}, fmt.Errorf("DB_NAME does not match approved database target")
	}
	localDevelopment := c.AppEnv == "development" && c.DBHost == "127.0.0.1"
	optional := offlineDevelopment(getenv, c.AppEnv) && localDevelopment
	if strings.EqualFold(strings.TrimSpace(getenv("DB_OPTIONAL_DEVELOPMENT")), "true") && !localDevelopment {
		return Config{}, fmt.Errorf("DB_OPTIONAL_DEVELOPMENT requires development loopback host")
	}
	if c.DBPassword == "" && !localDevelopment && !optional {
		return Config{}, fmt.Errorf("DB_PASSWORD is required")
	}
	var err error
	if c.DBPort, err = positiveInt(getenv("DB_PORT"), 3306); err != nil {
		return Config{}, fmt.Errorf("DB_PORT is invalid")
	}
	if c.DBMaxOpenConns, err = positiveInt(getenv("DB_MAX_OPEN_CONNS"), 10); err != nil {
		return Config{}, fmt.Errorf("DB_MAX_OPEN_CONNS is invalid")
	}
	if c.DBMaxIdleConns, err = nonNegativeInt(getenv("DB_MAX_IDLE_CONNS"), 5); err != nil || c.DBMaxIdleConns > c.DBMaxOpenConns {
		return Config{}, fmt.Errorf("DB_MAX_IDLE_CONNS is invalid")
	}
	if c.DBConnMaxLifetime, err = duration(getenv("DB_CONN_MAX_LIFETIME"), 5*time.Minute); err != nil {
		return Config{}, fmt.Errorf("DB_CONN_MAX_LIFETIME is invalid")
	}
	if c.DBConnMaxIdleTime, err = duration(getenv("DB_CONN_MAX_IDLE_TIME"), time.Minute); err != nil {
		return Config{}, fmt.Errorf("DB_CONN_MAX_IDLE_TIME is invalid")
	}
	if c.DBConnectTimeout, err = duration(getenv("DB_CONNECT_TIMEOUT"), 3*time.Second); err != nil {
		return Config{}, fmt.Errorf("DB_CONNECT_TIMEOUT is invalid")
	}
	if c.DBReadTimeout, err = duration(getenv("DB_READ_TIMEOUT"), 5*time.Second); err != nil {
		return Config{}, fmt.Errorf("DB_READ_TIMEOUT is invalid")
	}
	if c.DBWriteTimeout, err = duration(getenv("DB_WRITE_TIMEOUT"), 5*time.Second); err != nil {
		return Config{}, fmt.Errorf("DB_WRITE_TIMEOUT is invalid")
	}
	c.DBTimezone = valueOr(getenv, "DB_TIMEZONE", "UTC")
	c.OperationalTimezone = valueOr(getenv, "APP_TIMEZONE", "Asia/Jakarta")
	c.DBTLSCAFile = strings.TrimSpace(getenv("DB_TLS_CA_FILE"))
	c.DBTLSServerName = strings.TrimSpace(getenv("DB_TLS_SERVER_NAME"))
	if !localDevelopment && (c.DBTLSCAFile == "" || c.DBTLSServerName == "") {
		return Config{}, fmt.Errorf("non-local database requires TLS configuration")
	}
	if _, err := time.LoadLocation(c.DBTimezone); err != nil {
		return Config{}, fmt.Errorf("DB_TIMEZONE is invalid")
	}
	if _, err := time.LoadLocation(c.OperationalTimezone); err != nil {
		return Config{}, fmt.Errorf("APP_TIMEZONE is invalid")
	}
	c.AllowOfflineDevelopment = optional
	return c, nil
}

// LoadMigrationConfig uses the migration account without placing its
// credentials in the application runtime configuration.
func LoadMigrationConfig(getenv func(string) string) (Config, error) {
	return LoadConfig(func(key string) string {
		switch key {
		case "DB_USER":
			return getenv("DB_MIGRATOR_USER")
		case "DB_PASSWORD":
			return getenv("DB_MIGRATOR_PASSWORD")
		case "DB_OPTIONAL_DEVELOPMENT":
			return "false"
		default:
			return getenv(key)
		}
	})
}

func (c Config) RedactedDSN() string {
	return fmt.Sprintf("%s@tcp(%s:%d)/%s", c.DBUser, c.DBHost, c.DBPort, c.DBName)
}

func valueOr(getenv func(string) string, key, fallback string) string {
	if value := strings.TrimSpace(getenv(key)); value != "" {
		return value
	}
	return fallback
}

func offlineDevelopment(getenv func(string) string, appEnv string) bool {
	return appEnv == "development" && strings.EqualFold(strings.TrimSpace(getenv("DB_OPTIONAL_DEVELOPMENT")), "true")
}

func positiveInt(raw string, fallback int) (int, error) {
	if strings.TrimSpace(raw) == "" {
		return fallback, nil
	}
	v, err := strconv.Atoi(raw)
	if err != nil || v <= 0 {
		return 0, fmt.Errorf("not positive")
	}
	return v, nil
}

func nonNegativeInt(raw string, fallback int) (int, error) {
	if strings.TrimSpace(raw) == "" {
		return fallback, nil
	}
	v, err := strconv.Atoi(raw)
	if err != nil || v < 0 {
		return 0, fmt.Errorf("negative")
	}
	return v, nil
}

func duration(raw string, fallback time.Duration) (time.Duration, error) {
	if strings.TrimSpace(raw) == "" {
		return fallback, nil
	}
	v, err := time.ParseDuration(raw)
	if err != nil || v <= 0 {
		return 0, fmt.Errorf("not positive")
	}
	return v, nil
}
