// Package router mendaftarkan seluruh route aplikasi.
package router

import (
	"context"
	"io/fs"
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"

	"mk-pos/internal/handler"
	"mk-pos/internal/render"
	"mk-pos/web"
)

// New membuat engine Gin. dev=true membaca template & aset langsung dari ./web
// (jalankan dari root proyek) sehingga perubahan terlihat tanpa build ulang.
// dev=false memakai file yang di-embed ke dalam binary.
func New(dev bool) (*gin.Engine, error) {
	return NewWithReadiness(dev, nil)
}

// NewWithReadiness adds infrastructure health endpoints without coupling the
// HTTP layer to a concrete database implementation.
func NewWithReadiness(dev bool, readiness func(context.Context) error) (*gin.Engine, error) {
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
	r.GET("/healthz", func(c *gin.Context) { c.Status(http.StatusOK) })
	r.GET("/readyz", func(c *gin.Context) {
		if readiness == nil {
			c.Status(http.StatusServiceUnavailable)
			return
		}
		ctx, cancel := context.WithTimeout(c.Request.Context(), 2*time.Second)
		defer cancel()
		if err := readiness(ctx); err != nil {
			c.Status(http.StatusServiceUnavailable)
			return
		}
		c.Status(http.StatusOK)
	})

	h := &handler.Handler{R: render.New(site, dev, os.Getenv("ASSET_VERSION"))}
	for _, p := range pages {
		if p.Key == "pos" {
			r.GET(p.Path, h.POS(p.Title, p.Location, p.Active))
			continue
		}
		r.GET(p.Path, h.Page(p.Key, p.Title, p.Location, p.Active))
	}
	r.NoRoute(func(c *gin.Context) { c.Redirect(http.StatusFound, "/") })
	return r, nil
}
