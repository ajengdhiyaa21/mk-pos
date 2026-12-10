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

func TestContributionRouteIsReplacedByMutationReport(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatalf("New(false) error: %v", err)
	}

	for _, tc := range []struct {
		path string
		want int
	}{
		{path: "/laporan-mutasi", want: 200},
		{path: "/kontribusi-outlet", want: 302},
	} {
		req := httptest.NewRequest("GET", tc.path, nil)
		res := httptest.NewRecorder()
		r.ServeHTTP(res, req)
		if res.Code != tc.want {
			t.Errorf("GET %s status = %d, want %d", tc.path, res.Code, tc.want)
		}
	}
}

func TestExistingRoutesStillRender(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatalf("New(false) error: %v", err)
	}

	for _, path := range []string{"/", "/mutasi-keluar", "/mutasi/baru", "/mutasi-masuk", "/laporan-selisih", "/pos", "/riwayat-penjualan", "/laporan-penjualan", "/laporan-mutasi", "/log-aktivitas"} {
		req := httptest.NewRequest("GET", path, nil)
		res := httptest.NewRecorder()
		r.ServeHTTP(res, req)

		if res.Code != 200 {
			t.Errorf("GET %s status = %d, want 200", path, res.Code)
		}
	}
}
