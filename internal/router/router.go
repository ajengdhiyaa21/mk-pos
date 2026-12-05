// Package router mendaftarkan seluruh route aplikasi.
package router

import (
	"errors"
	"io/fs"
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"

	"mk-pos/internal/app"
	"mk-pos/internal/auth"
	"mk-pos/internal/csrf"
	"mk-pos/internal/handler"
	"mk-pos/internal/middleware"
	"mk-pos/internal/render"
	"mk-pos/internal/service/mock"
	"mk-pos/internal/session"
	"mk-pos/web"
)

// New membuat engine Gin. dev=true membaca template & aset langsung dari ./web
// (jalankan dari root proyek) sehingga perubahan terlihat tanpa build ulang.
// dev=false memakai file yang di-embed ke dalam binary.
func New(dev bool) (*gin.Engine, error) {
	var site fs.FS = web.FS
	if dev {
		site = os.DirFS("web")
	}
	staticFS, err := fs.Sub(site, "static")
	if err != nil {
		return nil, err
	}

	if dev {
		gin.SetMode(gin.DebugMode)
	} else {
		gin.SetMode(gin.ReleaseMode)
	}
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())
	r.StaticFS("/static", http.FS(staticFS))

	h := &handler.Handler{R: render.New(site, dev, os.Getenv("ASSET_VERSION"))}
	identity := mock.NewIdentityService()
	masterData := mock.NewMasterDataService()
	deps, err := app.NewDependencies(identity, masterData)
	if err != nil {
		return nil, err
	}
	enabled := dev && os.Getenv("MKPOS_DEV_AUTH_ENABLED") == "true"
	var credentials map[string]string
	if enabled {
		path := os.Getenv("MKPOS_DEV_CREDENTIALS_FILE")
		if path == "" {
			return nil, errors.New("development authentication requires MKPOS_DEV_CREDENTIALS_FILE")
		}
		credentials, err = auth.LoadCredentialFile(path)
		if err != nil {
			return nil, err
		}
	}
	authService, err := auth.NewService(identity, credentials, enabled)
	if err != nil {
		return nil, err
	}
	sessions, err := session.NewMemoryStore(8 * time.Hour)
	if err != nil {
		return nil, err
	}
	csrfManager, err := csrf.NewManager(30 * time.Minute)
	if err != nil {
		return nil, err
	}
	application, err := app.NewAuthenticatedApplication(deps, authService, sessions, csrfManager)
	if err != nil {
		return nil, err
	}
	secureCookie := os.Getenv("MKPOS_SECURE_COOKIE") == "true"
	h.LogoutToken = func(c *gin.Context) string {
		token, _ := csrfManager.Issue(c.Writer, secureCookie)
		return token
	}
	authHandler := &handler.AuthHandler{R: h.R, Auth: application.AuthService(), Sessions: application.SessionStore(), CSRF: application.CSRFManager(), SecureCookie: secureCookie}
	authHandler.Resolver = application.IdentityResolver()
	errorWriter := func(c *gin.Context, status int) {
		page := "internal-error"
		if status == http.StatusForbidden {
			page = "forbidden"
		}
		h.R.AuthHTML(c, status, page, gin.H{"Title": http.StatusText(status)})
	}
	access := middleware.NewWithSessionStore(application.IdentityResolver(), application.SessionStore(), errorWriter)
	authHandler.Landing = func(c *gin.Context) string { return landingPath(c) }
	r.GET("/login", authHandler.LoginPage)
	r.POST("/login", authHandler.Login)
	r.POST("/logout", authHandler.Logout)
	protected := r.Group("")
	protected.Use(access.ResolveIdentityForBrowser("/login"), access.RequireAuthenticated(), access.RequireActive())
	protected.GET("/akses-terbatas", authHandler.LogoutForm)
	for _, p := range pages {
		route := protected
		policy, known := routePolicies[p.Path]
		if !known {
			route.GET(p.Path, func(c *gin.Context) { accessError(c, h.R, http.StatusForbidden) })
			continue
		}
		if policy.permission != "" {
			route.GET(p.Path, access.RequirePermission(policy.resource, policy.action, nil), pageHandler(h, p))
		} else {
			route.GET(p.Path, func(c *gin.Context) { accessError(c, h.R, http.StatusForbidden) })
		}
		continue
		/*
			if p.Key == "pos" {
				r.GET(p.Path, h.POS(p.Title, p.Location, p.Active))
				continue
			}
			r.GET(p.Path, h.Page(p.Key, p.Title, p.Location, p.Active))
		*/
	}
	r.NoRoute(func(c *gin.Context) { c.Redirect(http.StatusFound, "/") })
	return r, nil
}

type routePolicy struct{ resource, action, permission string }

var routePolicies = map[string]routePolicy{
	"/pos":               {resource: "sale", action: "create", permission: "sale.create"},
	"/mutasi-keluar":     {resource: "mutation", action: "create", permission: "mutation.create"},
	"/mutasi/baru":       {resource: "mutation", action: "create", permission: "mutation.create"},
	"/mutasi-masuk":      {resource: "receiving", action: "approve", permission: "receiving.approve"},
	"/pengaturan-harga":  {resource: "price", action: "manage", permission: "price.manage"},
	"/riwayat-penjualan": {resource: "report", action: "view", permission: "report.view"},
	"/laporan-penjualan": {resource: "report", action: "view", permission: "report.view"},
	"/kontribusi-outlet": {resource: "report", action: "view", permission: "report.view"},
	"/log-aktivitas":     {resource: "audit", action: "view", permission: "audit.view"},
}

func pageHandler(h *handler.Handler, p Page) gin.HandlerFunc {
	if p.Key == "pos" {
		return h.POS(p.Title, p.Location, p.Active)
	}
	return h.Page(p.Key, p.Title, p.Location, p.Active)
}
func accessError(c *gin.Context, r *render.Renderer, status int) {
	r.AuthHTML(c, status, "forbidden", gin.H{"Title": "Akses ditolak"})
	c.Abort()
}
func landingPath(c *gin.Context) string {
	ctx, ok := middleware.Context(c)
	if !ok {
		return "/akses-terbatas"
	}
	allowed := map[string]bool{}
	for _, p := range ctx.EffectivePermissions {
		allowed[p.ID] = true
	}
	for _, candidate := range []struct{ id, path string }{{"sale.create", "/pos"}, {"mutation.create", "/mutasi-keluar"}, {"receiving.approve", "/mutasi-masuk"}, {"price.manage", "/pengaturan-harga"}, {"report.view", "/laporan-penjualan"}, {"audit.view", "/log-aktivitas"}} {
		if allowed[candidate.id] {
			return candidate.path
		}
	}
	return "/akses-terbatas"
}
