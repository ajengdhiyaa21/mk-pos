package router

import (
	"io/fs"
	"net/http/httptest"
	"strings"
	"testing"

	"mk-pos/web"
)

func TestP2RemovedInventoryRouteDoesNotRenderInventory(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatal(err)
	}

	rec := httptest.NewRecorder()
	req := httptest.NewRequest("GET", "/persediaan", nil)
	r.ServeHTTP(rec, req)

	if strings.Contains(rec.Body.String(), "Persediaan (Inventory Management)") {
		t.Fatal("removed inventory route still renders inventory page")
	}
}

func TestP2RemovedPricingRouteDoesNotRenderPricing(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatal(err)
	}

	rec := httptest.NewRecorder()
	req := httptest.NewRequest("GET", "/pengaturan-harga", nil)
	r.ServeHTTP(rec, req)

	if strings.Contains(rec.Body.String(), "Aturan harga baru") {
		t.Fatal("removed pricing route still renders pricing page")
	}
}

func TestP2MutationReportRouteRenders(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatal(err)
	}

	rec := httptest.NewRecorder()
	req := httptest.NewRequest("GET", "/laporan-mutasi", nil)
	r.ServeHTTP(rec, req)

	if rec.Code != 200 {
		t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
	}
	if !strings.Contains(rec.Body.String(), "Laporan Mutasi Antar Outlet") {
		t.Fatal("mutation report title missing")
	}
}

func TestP21MutationReportContainsDummySummaryAndDetails(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatal(err)
	}

	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, httptest.NewRequest("GET", "/laporan-mutasi", nil))
	body := rec.Body.String()
	for _, want := range []string{
		"Dokumen mutasi",
		"Selesai",
		"Belum selesai",
		"Aktivitas berdasarkan outlet pengirim",
		"Nomor Mutasi",
		"Outlet Pengirim",
		"Outlet Penerima",
		"Jumlah / Satuan",
		"MUT-MK1-261202-015",
		"Aset / Barkas",
	} {
		if !strings.Contains(body, want) {
			t.Errorf("mutation report missing %q", want)
		}
	}
}

func TestP21SidebarRetainsDrawerHooks(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatal(err)
	}

	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, httptest.NewRequest("GET", "/laporan-mutasi", nil))
	body := rec.Body.String()
	for _, want := range []string{
		`data-sidebar-open`,
		`data-sidebar-close`,
		`id="sidebar"`,
		`id="sidebar-backdrop"`,
		`href="/laporan-mutasi"`,
	} {
		if !strings.Contains(body, want) {
			t.Errorf("sidebar missing %q", want)
		}
	}
}

func TestP3LoginRouteIsPublicAndDedicated(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatal(err)
	}
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, httptest.NewRequest("GET", "/login", nil))
	if rec.Code != 200 {
		t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
	}
	body := rec.Body.String()
	for _, want := range []string{"Masuk", `id="login-form"`, `autocomplete="username"`} {
		if !strings.Contains(body, want) {
			t.Errorf("login page missing %q", want)
		}
	}
	if strings.Contains(body, `id="sidebar"`) {
		t.Fatal("login page must not render internal sidebar")
	}
}

func TestP3AccessDeniedRouteRenders(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatal(err)
	}
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, httptest.NewRequest("GET", "/akses-ditolak", nil))
	if rec.Code != 200 {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	if !strings.Contains(rec.Body.String(), "Akses ditolak") {
		t.Fatal("access denied copy missing")
	}
}

func TestP31ProtectedWorkspaceHasAuthContracts(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatal(err)
	}
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, httptest.NewRequest("GET", "/pos", nil))
	body := rec.Body.String()
	for _, want := range []string{
		`data-auth-workspace`, `hidden`, `data-auth-profile`, `data-auth-name`,
		`data-auth-role`, `data-auth-outlet`, `data-auth-logout`,
		`data-permission="pos"`, `data-sidebar-section`,
	} {
		if !strings.Contains(body, want) {
			t.Errorf("protected layout missing %q", want)
		}
	}
}

func TestP31DiscrepancyIsMonitoringOnly(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatal(err)
	}
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, httptest.NewRequest("GET", "/laporan-selisih", nil))
	body := rec.Body.String()
	if !strings.Contains(body, `data-auth-workspace`) || !strings.Contains(body, `data-dashboard-content`) {
		t.Fatal("discrepancy page is missing protected workspace hooks")
	}
}

func TestP31AuthRuntimeUsesStableHooksAndMonitoringReplacement(t *testing.T) {
	source, err := fs.ReadFile(web.FS, "static/js/app.js")
	if err != nil {
		t.Fatal(err)
	}
	code := string(source)
	for _, want := range []string{"[data-auth-workspace]", "[data-auth-profile]", "[data-auth-logout]", "[data-sidebar-section]", "renderDiscrepancyMonitoring"} {
		if !strings.Contains(code, want) {
			t.Errorf("app.js missing stable runtime contract %q", want)
		}
	}
}

func TestP2OldContributionRouteDoesNotRenderContribution(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatal(err)
	}

	rec := httptest.NewRecorder()
	req := httptest.NewRequest("GET", "/kontribusi-outlet", nil)
	r.ServeHTTP(rec, req)

	if strings.Contains(rec.Body.String(), "Kontribusi Outlet") {
		t.Fatal("old contribution route still renders contribution page")
	}
}

func TestP2POSAndStaticAssetRemainAvailable(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatal(err)
	}

	for _, tc := range []struct {
		path string
		want string
	}{
		{path: "/pos", want: "POS Kasir"},
		{path: "/static/css/app.css", want: "tailwindcss"},
	} {
		t.Run(tc.path, func(t *testing.T) {
			rec := httptest.NewRecorder()
			req := httptest.NewRequest("GET", tc.path, nil)
			r.ServeHTTP(rec, req)

			if rec.Code != 200 {
				t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
			}
			if !strings.Contains(rec.Body.String(), tc.want) {
				t.Fatalf("expected %q in response", tc.want)
			}
		})
	}
}

func TestP2RetainedPagesRenderWithoutTemplateErrors(t *testing.T) {
	r, err := New(false)
	if err != nil {
		t.Fatal(err)
	}

	for _, path := range []string{
		"/",
		"/mutasi-keluar",
		"/mutasi/baru",
		"/mutasi-masuk",
		"/laporan-selisih",
		"/pos",
		"/riwayat-penjualan",
		"/laporan-penjualan",
		"/laporan-mutasi",
		"/log-aktivitas",
	} {
		t.Run(path, func(t *testing.T) {
			rec := httptest.NewRecorder()
			req := httptest.NewRequest("GET", path, nil)
			r.ServeHTTP(rec, req)
			if rec.Code != 200 {
				t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
			}
		})
	}
}
