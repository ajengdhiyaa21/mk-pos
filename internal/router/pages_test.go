package router

import (
	"net/http/httptest"
	"strings"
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

func TestP3PublicAuthRoutesRenderDedicatedPages(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatalf("New(false) error: %v", err)
	}
	for _, tc := range []struct {
		path string
		want string
	}{
		{path: "/login", want: `id="login-form"`},
		{path: "/akses-ditolak", want: "Akses ditolak"},
	} {
		res := httptest.NewRecorder()
		r.ServeHTTP(res, httptest.NewRequest("GET", tc.path, nil))
		if res.Code != 200 || !strings.Contains(res.Body.String(), tc.want) {
			t.Errorf("GET %s did not render contract %q: status=%d", tc.path, tc.want, res.Code)
		}
		if tc.path == "/login" && strings.Contains(res.Body.String(), `id="sidebar"`) {
			t.Error("login page must not render internal sidebar")
		}
	}
}

func TestP3ProtectedShellContainsAuthHooks(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatalf("New(false) error: %v", err)
	}
	res := httptest.NewRecorder()
	r.ServeHTTP(res, httptest.NewRequest("GET", "/pos", nil))
	body := res.Body.String()
	for _, want := range []string{`data-auth-workspace`, `data-auth-profile`, `data-auth-name`, `data-auth-role`, `data-auth-outlet`, `data-auth-logout`, `data-sidebar-section`} {
		if !strings.Contains(body, want) {
			t.Errorf("protected shell missing %q", want)
		}
	}
}

func TestP3ProtectedHeaderRendersAccessibleLogoutProfileControl(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatalf("New(false) error: %v", err)
	}
	res := httptest.NewRecorder()
	r.ServeHTTP(res, httptest.NewRequest("GET", "/pos", nil))
	body := res.Body.String()
	for _, want := range []string{`data-auth-profile-toggle`, `aria-expanded="false"`, `data-auth-menu`, `data-auth-logout`} {
		if !strings.Contains(body, want) {
			t.Errorf("protected header missing accessible logout hook %q", want)
		}
	}
}
