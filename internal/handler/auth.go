package handler

import (
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"mk-pos/internal/auth"
	"mk-pos/internal/csrf"
	"mk-pos/internal/render"
	"mk-pos/internal/session"
)

type AuthHandler struct {
	R            *render.Renderer
	Auth         *auth.Service
	Sessions     *session.MemoryStore
	Resolver     *session.Resolver
	CSRF         *csrf.Manager
	SecureCookie bool
	Landing      func(*gin.Context) string
}

func (h *AuthHandler) LoginPage(c *gin.Context) {
	if h.hasSession(c) && h.Landing != nil {
		if resolved, err := h.Resolver.Resolve(c.Request.Context(), h.Sessions.Source(c.Request)); err == nil {
			c.Set("mkpos.session.context", resolved)
			c.Redirect(http.StatusFound, h.Landing(c))
			return
		}
	}
	token, err := h.CSRF.Issue(c.Writer, h.SecureCookie)
	if err != nil {
		h.R.AuthHTML(c, http.StatusInternalServerError, "internal-error", gin.H{"Title": "Kesalahan internal"})
		return
	}
	h.R.AuthHTML(c, http.StatusOK, "login", gin.H{"Title": "Masuk", "CSRFToken": token, "Next": safeNext(c.Query("next"))})
}

func (h *AuthHandler) Login(c *gin.Context) {
	if err := h.CSRF.Validate(c.Request, c.PostForm("csrf_token")); err != nil {
		h.renderLoginError(c)
		return
	}
	user, err := h.Auth.Authenticate(c.Request.Context(), strings.TrimSpace(c.PostForm("username")), c.PostForm("password"))
	if err != nil || user.ID == "" {
		h.renderLoginError(c)
		return
	}
	id, err := h.Sessions.Create(user.ID)
	if err != nil {
		h.R.AuthHTML(c, http.StatusInternalServerError, "internal-error", gin.H{"Title": "Kesalahan internal"})
		return
	}
	session.SetCookie(c.Writer, id, h.SecureCookie, nowPlus(8*60*60))
	request := c.Request.Clone(c.Request.Context())
	request.AddCookie(&http.Cookie{Name: session.CookieName, Value: id})
	if resolved, resolveErr := h.Resolver.Resolve(request.Context(), h.Sessions.Source(request)); resolveErr == nil {
		c.Set("mkpos.session.context", resolved)
		if h.Landing != nil {
			c.Redirect(http.StatusFound, h.Landing(c))
			return
		}
	}
	c.Redirect(http.StatusFound, safeNext(c.PostForm("next")))
}

func (h *AuthHandler) Logout(c *gin.Context) {
	if err := h.CSRF.Validate(c.Request, c.PostForm("csrf_token")); err != nil {
		h.R.AuthHTML(c, http.StatusForbidden, "forbidden", gin.H{"Title": "Akses ditolak"})
		return
	}
	if cookie, err := c.Request.Cookie(session.CookieName); err == nil {
		h.Sessions.Delete(cookie.Value)
	}
	session.ClearCookie(c.Writer, h.SecureCookie)
	c.Redirect(http.StatusFound, "/login")
}

func (h *AuthHandler) LogoutForm(c *gin.Context) {
	token, err := h.CSRF.Issue(c.Writer, h.SecureCookie)
	if err != nil {
		h.R.AuthHTML(c, 500, "internal-error", gin.H{"Title": "Kesalahan internal"})
		return
	}
	h.R.AuthHTML(c, http.StatusOK, "access-limited", gin.H{"Title": "Ruang kerja", "CSRFToken": token})
}

func (h *AuthHandler) renderLoginError(c *gin.Context) {
	token, _ := h.CSRF.Issue(c.Writer, h.SecureCookie)
	h.R.AuthHTML(c, http.StatusUnauthorized, "login", gin.H{"Title": "Masuk", "Error": "Nama pengguna atau kata sandi tidak valid.", "CSRFToken": token, "Next": safeNext(c.PostForm("next"))})
}
func (h *AuthHandler) hasSession(c *gin.Context) bool {
	cookie, err := c.Request.Cookie(session.CookieName)
	if err != nil {
		return false
	}
	_, err = h.Sessions.UserID(cookie.Value)
	return err == nil
}
func safeNext(raw string) string {
	if raw == "" {
		return "/"
	}
	u, err := url.QueryUnescape(raw)
	if err != nil || u == "" || !strings.HasPrefix(u, "/") || strings.HasPrefix(u, "//") {
		return "/"
	}
	return u
}
func nowPlus(d time.Duration) time.Time { return time.Now().Add(d) }
