package main

import (
	"context"
	"log"
	"os"

	"mk-pos/internal/config"
	database "mk-pos/internal/db"
	"mk-pos/internal/db/migrations"
)

// Migration execution is intentionally a separate command and never runs as
// part of normal application startup.
func main() {
	cfg, err := config.LoadMigrationConfig(os.Getenv)
	if err != nil {
		log.Fatal(err)
	}
	databaseConn, err := database.OpenMySQL(cfg)
	if err != nil {
		log.Fatal(err)
	}
	defer databaseConn.Close()
	if err := migrations.Apply(context.Background(), databaseConn, cfg.ApprovedDBName); err != nil {
		log.Fatal(err)
	}
	log.Printf("MK POS migrations applied to the configured dedicated database")
}
