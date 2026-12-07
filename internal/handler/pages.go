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

type Handler struct{ R *render.Renderer }

// Page membuat handler untuk halaman statis (tanpa data dinamis).
func (h *Handler) Page(key, title, location, active string) gin.HandlerFunc {
	return func(c *gin.Context) {
		h.R.HTML(c, http.StatusOK, key, gin.H{
			"Key": key, "Title": title, "Breadcrumb": title, "Location": location, "Active": active,
		})
	}
}

func (h *Handler) Login(title string) gin.HandlerFunc {
	return func(c *gin.Context) {
		h.R.HTML(c, http.StatusOK, "login", gin.H{"Key": "login", "Title": title})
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
			"ProductsJSON": template.JS(raw),
		})
	}
}
