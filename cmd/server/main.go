package main

import (
	"log"
	"os"

	"mk-pos/internal/router"
)

func main() {
	dev := os.Getenv("APP_ENV") != "production"
	addr := ":" + envOr("PORT", "8080")

	r, err := router.New(dev)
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
