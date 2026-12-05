package router

import (
	"net/http/httptest"
	"testing"
)

func TestDevelopmentRouterProtectsBusinessPagesWithoutSession(t *testing.T) {
	t.Setenv("MKPOS_DEV_AUTH_ENABLED", "false")
	r, err := New(false)
	if err != nil {
		t.Fatal(err)
	}
	login := httptest.NewRecorder()
	r.ServeHTTP(login, httptest.NewRequest("GET", "/login", nil))
	if login.Code != 200 {
		t.Fatalf("login status = %d", login.Code)
	}
	protected := httptest.NewRecorder()
	r.ServeHTTP(protected, httptest.NewRequest("GET", "/pos", nil))
	if protected.Code != 302 || protected.Header().Get("Location") != "/login" {
		t.Fatalf("protected status=%d location=%q", protected.Code, protected.Header().Get("Location"))
	}
	assets := httptest.NewRecorder()
	r.ServeHTTP(assets, httptest.NewRequest("GET", "/static/css/app.css", nil))
	if assets.Code != 200 {
		t.Fatalf("asset status = %d", assets.Code)
	}
}
