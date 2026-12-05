package main

import "testing"

func TestBindAddressUsesLoopbackForDevelopmentAuthentication(t *testing.T) {
	if got := bindAddress(true, true, "18080"); got != "127.0.0.1:18080" {
		t.Fatalf("development authentication binding = %q", got)
	}
	if got := bindAddress(true, false, "18080"); got != ":18080" {
		t.Fatalf("development without authentication binding = %q", got)
	}
	if got := bindAddress(false, true, "18080"); got != ":18080" {
		t.Fatalf("non-development binding = %q", got)
	}
}
