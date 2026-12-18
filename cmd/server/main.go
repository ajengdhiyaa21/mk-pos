package main

import (
	"context"
	"log"
	"os"

	"mk-pos/internal/config"
	database "mk-pos/internal/db"
	"mk-pos/internal/router"
)

func main() {
	cfg, err := config.LoadConfig(os.Getenv)
	if err != nil {
		log.Fatal(err)
	}
	dev := cfg.AppEnv != "production"
	addr := ":" + envOr("PORT", "8080")

	var readiness func(context.Context) error
	if cfg.AllowOfflineDevelopment {
		log.Printf("database is explicitly optional for development; readiness will remain unavailable")
	} else {
		databaseConn, openErr := database.OpenMySQL(cfg)
		if openErr != nil {
			log.Fatal(openErr)
		}
		defer databaseConn.Close()
		readiness = func(ctx context.Context) error { return database.CheckReadiness(ctx, databaseConn) }
	}

	r, err := router.NewWithReadiness(dev, readiness)
	if err != nil {
		log.Fatal(err)
	}
	log.Printf("MK POS berjalan di http://localhost%s (dev=%v)", addr, dev)
	if err := r.Run(addr); err != nil {
		log.Fatal(err)
	}
}

func envOr(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}
