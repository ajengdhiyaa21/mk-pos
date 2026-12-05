// Package render mem-parse template per halaman: layout + partials + halaman.
package render

import (
	"bytes"
	"fmt"
	"html/template"
	"io/fs"
	"net/http"
	"path"
	"sync"

	"github.com/gin-gonic/gin"
)

type Renderer struct {
	fsys         fs.FS // root yang berisi folder templates/
	dev          bool  // true: parse ulang di tiap request (hot reload template)
	assetVersion string

	mu    sync.RWMutex
	cache map[string]*template.Template
}

func New(fsys fs.FS, dev bool, assetVersion string) *Renderer {
	return &Renderer{fsys: fsys, dev: dev, assetVersion: assetVersion, cache: map[string]*template.Template{}}
}

func (r *Renderer) load(page string) (*template.Template, error) {
	if !r.dev {
		r.mu.RLock()
		t, ok := r.cache[page]
		r.mu.RUnlock()
		if ok {
			return t, nil
		}
	}
	files := []string{
		"templates/layouts/base.html",
		"templates/partials/sidebar.html",
		"templates/partials/header.html",
		path.Join("templates/pages", page+".html"),
	}
	t, err := template.ParseFS(r.fsys, files...)
	if err != nil {
		return nil, fmt.Errorf("parse %s: %w", page, err)
	}
	if !r.dev {
		r.mu.Lock()
		r.cache[page] = t
		r.mu.Unlock()
	}
	return t, nil
}

// HTML merender halaman `page` dengan data tambahan. Field umum (AssetVersion) ditambahkan otomatis.
func (r *Renderer) HTML(c *gin.Context, status int, page string, data gin.H) {
	t, err := r.load(page)
	if err != nil {
		c.String(http.StatusInternalServerError, err.Error())
		return
	}
	data["AssetVersion"] = r.assetVersion
	var buf bytes.Buffer
	if err := t.ExecuteTemplate(&buf, "base", data); err != nil {
		c.String(http.StatusInternalServerError, err.Error())
		return
	}
	c.Data(status, "text/html; charset=utf-8", buf.Bytes())
}

func (r *Renderer) AuthHTML(c *gin.Context, status int, page string, data gin.H) {
	files := []string{"templates/layouts/auth.html", path.Join("templates/pages/auth", page+".html")}
	t, err := template.ParseFS(r.fsys, files...)
	if err != nil {
		c.String(http.StatusInternalServerError, "Terjadi kesalahan internal")
		return
	}
	if data == nil {
		data = gin.H{}
	}
	data["AssetVersion"] = r.assetVersion
	var buf bytes.Buffer
	if err := t.ExecuteTemplate(&buf, "auth", data); err != nil {
		c.String(http.StatusInternalServerError, "Terjadi kesalahan internal")
		return
	}
	c.Data(status, "text/html; charset=utf-8", buf.Bytes())
}
