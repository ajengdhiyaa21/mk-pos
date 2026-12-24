package main

import "testing"

func TestPreviewConfigRequiresExplicitDevelopment(t *testing.T) {
	for _, env := range []string{"", "production", "staging"} {
		if _, err := previewConfig(env, "8080"); err == nil {
			t.Fatalf("APP_ENV=%q must be rejected", env)
		}
	}
	if cfg, err := previewConfig("development", "8080"); err != nil || cfg.Address != "127.0.0.1:8080" {
		t.Fatalf("development preview config = %#v, err=%v", cfg, err)
	}
}

func TestPreviewConfigRejectsInvalidPorts(t *testing.T) {
	for _, port := range []string{"", "0", "65536", "abc"} {
		if _, err := previewConfig("development", port); err == nil {
			t.Fatalf("port %q must be rejected", port)
		}
	}
}

func TestPreviewConfigAlwaysUsesLoopback(t *testing.T) {
	cfg, err := previewConfig("development", "18080")
	if err != nil {
		t.Fatal(err)
	}
	if cfg.Address != "127.0.0.1:18080" {
		t.Fatalf("address = %q", cfg.Address)
	}
}
