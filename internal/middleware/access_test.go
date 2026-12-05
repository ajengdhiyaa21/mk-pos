package middleware

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"mk-pos/internal/service/mock"
	"mk-pos/internal/session"
)

type source struct{ id string }

func (s source) UserID(context.Context) (string, error) {
	if s.id == "" {
		return "", session.ErrSessionNotFound
	}
	return s.id, nil
}

func TestProtectedHandlerRunsOnlyWhenIdentityPermissionAndOutletAreValid(t *testing.T) {
	gin.SetMode(gin.TestMode)
	resolver, err := session.NewResolver(mock.NewIdentityService())
	if err != nil {
		t.Fatal(err)
	}
	build := func(userID, outlet string) (*httptest.ResponseRecorder, *bool) {
		r := gin.New()
		called := false
		r.Use(New(resolver, source{id: userID}).ResolveIdentity(), New(resolver, source{id: userID}).RequirePermission("sale", "create", func(*gin.Context) string { return outlet }))
		r.GET("/protected", func(c *gin.Context) { called = true; c.Status(http.StatusNoContent) })
		w := httptest.NewRecorder()
		req := httptest.NewRequest(http.MethodGet, "/protected", nil)
		r.ServeHTTP(w, req)
		return w, &called
	}
	w, called := build("usr-cashier-mk2", "out-mk2")
	if w.Code != http.StatusNoContent || !*called {
		t.Fatalf("allowed request = %d, called=%v", w.Code, *called)
	}
	w, called = build("usr-cashier-mk2", "out-mk5")
	if w.Code != http.StatusForbidden || *called {
		t.Fatalf("cross-outlet request = %d, called=%v", w.Code, *called)
	}
	w, called = build("", "out-mk2")
	if w.Code != http.StatusUnauthorized || *called {
		t.Fatalf("missing session request = %d, called=%v", w.Code, *called)
	}
}

func TestMiddlewareDoesNotTrustClientIdentityInputs(t *testing.T) {
	gin.SetMode(gin.TestMode)
	resolver, _ := session.NewResolver(mock.NewIdentityService())
	r := gin.New()
	r.Use(New(resolver, source{id: ""}).ResolveIdentity())
	r.GET("/protected", func(c *gin.Context) { c.Status(http.StatusNoContent) })
	w := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/protected?user_id=usr-cashier-mk2", nil)
	req.Header.Set("X-User-ID", "usr-cashier-mk2")
	r.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Fatalf("client identity changed result: %d", w.Code)
	}
}

func TestRequireAuthenticatedRejectsInvalidContextValues(t *testing.T) {
	gin.SetMode(gin.TestMode)
	for _, value := range []any{"wrong", session.Context{}} {
		r := gin.New()
		r.Use(func(c *gin.Context) { c.Set(contextKey, value); c.Next() }, New(nil, nil).RequireAuthenticated())
		r.GET("/protected", func(c *gin.Context) { c.Status(http.StatusNoContent) })
		w := httptest.NewRecorder()
		r.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/protected", nil))
		if w.Code != http.StatusUnauthorized {
			t.Fatalf("context %T returned %d", value, w.Code)
		}
	}
}

func TestRequirePermissionRejectsMissingContextAndEmptyOutlet(t *testing.T) {
	gin.SetMode(gin.TestMode)
	resolver, _ := session.NewResolver(mock.NewIdentityService())
	for _, setup := range []func(*gin.Context){
		func(*gin.Context) {},
		func(c *gin.Context) {
			resolved, _ := resolver.Resolve(context.Background(), source{id: "usr-cashier-mk2"})
			c.Set(contextKey, resolved)
		},
	} {
		r := gin.New()
		r.Use(setup, New(resolver, source{id: "usr-cashier-mk2"}).RequirePermission("sale", "create", func(*gin.Context) string { return "" }))
		called := false
		r.GET("/protected", func(c *gin.Context) { called = true; c.Status(http.StatusNoContent) })
		w := httptest.NewRecorder()
		r.ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/protected", nil))
		if w.Code != http.StatusUnauthorized && w.Code != http.StatusForbidden {
			t.Fatalf("unexpected status %d", w.Code)
		}
		if called {
			t.Fatal("protected handler ran after denial")
		}
	}
}
