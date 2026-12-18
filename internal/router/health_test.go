package router_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"mk-pos/internal/router"
)

func TestHealthAndReadinessEndpoints(t *testing.T) {
	r, err := router.NewWithReadiness(true, func(context.Context) error { return nil })
	if err != nil {
		t.Fatalf("router creation failed: %v", err)
	}
	for _, path := range []string{"/healthz", "/readyz"} {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		res := httptest.NewRecorder()
		r.ServeHTTP(res, req)
		if res.Code != http.StatusOK {
			t.Fatalf("%s status = %d, want 200", path, res.Code)
		}
	}
}

func TestReadinessFailsWhenNoDatabaseReadinessIsProvided(t *testing.T) {
	r, err := router.NewWithReadiness(true, nil)
	if err != nil {
		t.Fatalf("router creation failed: %v", err)
	}
	req := httptest.NewRequest(http.MethodGet, "/readyz", nil)
	res := httptest.NewRecorder()
	r.ServeHTTP(res, req)
	if res.Code != http.StatusServiceUnavailable {
		t.Fatalf("/readyz status = %d, want 503", res.Code)
	}
}
