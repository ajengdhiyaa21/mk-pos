package handler

import (
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"mk-pos/internal/render"
	"mk-pos/web"
)

func TestAuthenticatedPageLayoutProvidesPostLogoutAction(t *testing.T) {
	gin.SetMode(gin.TestMode)
	h := &Handler{R: render.New(web.FS, false, "test"), LogoutToken: func(_ *gin.Context) string { return "csrf-test" }}
	r := gin.New()
	r.GET("/", h.Page("dashboard", "Dasbor", "MK2", "dashboard"))
	response := httptest.NewRecorder()
	r.ServeHTTP(response, httptest.NewRequest("GET", "/", nil))
	if response.Code != 200 {
		t.Fatalf("status = %d", response.Code)
	}
	if !strings.Contains(response.Body.String(), `method="post" action="/logout"`) || !strings.Contains(response.Body.String(), `name="csrf_token" value="csrf-test"`) {
		t.Fatal("authenticated layout does not expose the CSRF-protected POST logout action")
	}
}
