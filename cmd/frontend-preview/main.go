package main

import (
	"fmt"
	"log"
	"os"
	"strconv"

	"mk-pos/internal/router"
)

type previewRuntimeConfig struct {
	Address string
}

func previewConfig(appEnv, rawPort string) (previewRuntimeConfig, error) {
	if appEnv != "development" {
		return previewRuntimeConfig{}, fmt.Errorf("frontend preview requires APP_ENV=development")
	}
	port, err := strconv.Atoi(rawPort)
	if err != nil || port < 1 || port > 65535 {
		return previewRuntimeConfig{}, fmt.Errorf("PORT must be a valid TCP port from 1 to 65535")
	}
	return previewRuntimeConfig{Address: fmt.Sprintf("127.0.0.1:%d", port)}, nil
}

func main() {
	cfg, err := previewConfig(os.Getenv("APP_ENV"), envOr("PORT", "8080"))
	if err != nil {
		log.Fatal(err)
	}
	r, err := router.New(true)
	if err != nil {
		log.Fatal(err)
	}
	log.Printf("FRONTEND PREVIEW ONLY — NOT FOR PRODUCTION")
	log.Printf("Frontend preview berjalan di http://%s", cfg.Address)
	if err := r.Run(cfg.Address); err != nil {
		log.Fatal(err)
	}
}

func envOr(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
