// Package handler berisi HTTP handler Gin.
package handler

import (
	"encoding/json"
	"html/template"
	"net/http"

	"github.com/gin-gonic/gin"

	"mk-pos/internal/data"
	"mk-pos/internal/render"
)

type Handler struct {
	R           *render.Renderer
	LogoutToken func(*gin.Context) string
}

// Page membuat handler untuk halaman statis (tanpa data dinamis).
func (h *Handler) Page(key, title, location, active string) gin.HandlerFunc {
	return func(c *gin.Context) {
		h.R.HTML(c, http.StatusOK, key, gin.H{
			"Key": key, "Title": title, "Breadcrumb": title, "Location": location, "Active": active, "LogoutToken": h.logoutToken(c),
		})
	}
}

// POS menyuntikkan katalog produk sebagai JSON ke halaman (dibaca oleh static/js/pages/pos.js).
func (h *Handler) POS(title, location, active string) gin.HandlerFunc {
	return func(c *gin.Context) {
		raw, err := json.Marshal(data.POSProducts())
		if err != nil {
			c.String(http.StatusInternalServerError, err.Error())
			return
		}
		h.R.HTML(c, http.StatusOK, "pos", gin.H{
			"Key": "pos", "Title": title, "Breadcrumb": title, "Location": location, "Active": active,
			"ProductsJSON": template.JS(raw), "LogoutToken": h.logoutToken(c),
		})
	}
}

func (h *Handler) logoutToken(c *gin.Context) string {
	if h != nil && h.LogoutToken != nil {
		return h.LogoutToken(c)
	}
	return ""
}
