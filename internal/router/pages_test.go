package router

import (
	"net/http/httptest"
	"testing"
)

func TestRemovedInventoryAndPricingRoutesRedirectToDashboard(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatalf("New(false) error: %v", err)
	}

	for _, path := range []string{"/persediaan", "/pengaturan-harga"} {
		req := httptest.NewRequest("GET", path, nil)
		res := httptest.NewRecorder()
		r.ServeHTTP(res, req)

		if res.Code != 302 {
			t.Errorf("GET %s status = %d, want 302", path, res.Code)
		}
		if got := res.Header().Get("Location"); got != "/" {
			t.Errorf("GET %s Location = %q, want /", path, got)
		}
	}
}

func TestExistingRoutesStillRender(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatalf("New(false) error: %v", err)
	}

	for _, path := range []string{"/", "/mutasi-keluar", "/mutasi/baru", "/mutasi-masuk", "/laporan-selisih", "/pos", "/riwayat-penjualan", "/laporan-penjualan", "/kontribusi-outlet", "/log-aktivitas"} {
		req := httptest.NewRequest("GET", path, nil)
		res := httptest.NewRecorder()
		r.ServeHTTP(res, req)

		if res.Code != 200 {
			t.Errorf("GET %s status = %d, want 200", path, res.Code)
		}
	}
}
