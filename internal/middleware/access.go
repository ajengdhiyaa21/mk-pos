package middleware

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"mk-pos/internal/authorization"
	"mk-pos/internal/domain"
	"mk-pos/internal/session"
)

const contextKey = "mkpos.session.context"

type Access struct {
	resolver      *session.Resolver
	source        session.TrustedSessionSource
	sourceFactory func(*http.Request) session.TrustedSessionSource
	errorWriter   func(*gin.Context, int)
}

func New(resolver *session.Resolver, source session.TrustedSessionSource) *Access {
	return &Access{resolver: resolver, source: source}
}

func NewWithSessionStore(resolver *session.Resolver, store session.SessionStore, errorWriter func(*gin.Context, int)) *Access {
	return &Access{resolver: resolver, sourceFactory: func(r *http.Request) session.TrustedSessionSource { return store.Source(r) }, errorWriter: errorWriter}
}

func (a *Access) ResolveIdentity() gin.HandlerFunc {
	return func(c *gin.Context) {
		source := a.source
		if a != nil && a.sourceFactory != nil {
			source = a.sourceFactory(c.Request)
		}
		if a == nil || a.resolver == nil || source == nil {
			a.writeError(c, http.StatusUnauthorized)
			return
		}
		resolved, err := a.resolver.Resolve(c.Request.Context(), source)
		if err != nil {
			switch {
			case errors.Is(err, session.ErrSessionNotFound):
				a.writeError(c, http.StatusUnauthorized)
			case errors.Is(err, authorization.ErrInactiveAccount):
				a.writeError(c, http.StatusForbidden)
			default:
				a.writeError(c, http.StatusInternalServerError)
			}
			return
		}
		c.Set(contextKey, resolved)
		c.Next()
	}
}

func (a *Access) ResolveIdentityForBrowser(loginPath string) gin.HandlerFunc {
	return func(c *gin.Context) {
		source := a.source
		if a != nil && a.sourceFactory != nil {
			source = a.sourceFactory(c.Request)
		}
		if a == nil || a.resolver == nil || source == nil {
			a.writeError(c, http.StatusUnauthorized)
			return
		}
		resolved, err := a.resolver.Resolve(c.Request.Context(), source)
		if err != nil {
			if errors.Is(err, session.ErrSessionNotFound) {
				c.Redirect(http.StatusFound, loginPath)
				c.Abort()
				return
			}
			if errors.Is(err, authorization.ErrInactiveAccount) {
				a.writeError(c, http.StatusForbidden)
				return
			}
			a.writeError(c, http.StatusInternalServerError)
			return
		}
		c.Set(contextKey, resolved)
		c.Next()
	}
}

func (a *Access) RequireAuthenticated() gin.HandlerFunc {
	return func(c *gin.Context) {
		resolved, ok := getContext(c)
		if !ok || resolved.User.ID == "" || resolved.Employee.ID == "" || resolved.AssignedOutlet.ID == "" {
			a.writeError(c, http.StatusUnauthorized)
			return
		}
		c.Next()
	}
}

func (a *Access) RequireActive() gin.HandlerFunc {
	return func(c *gin.Context) {
		resolved, ok := getContext(c)
		if !ok {
			a.writeError(c, http.StatusUnauthorized)
			return
		}
		if resolved.User.Status != domain.AccountStatusActive {
			a.writeError(c, http.StatusForbidden)
			return
		}
		c.Next()
	}
}

func (a *Access) RequirePermission(resource, action string, outletID func(*gin.Context) string) gin.HandlerFunc {
	return func(c *gin.Context) {
		resolved, ok := getContext(c)
		if !ok {
			a.writeError(c, http.StatusUnauthorized)
			return
		}
		requestedOutlet := resolved.AssignedOutlet.ID
		if outletID != nil {
			requestedOutlet = outletID(c)
		}
		roles := make(map[string]domain.Role, len(resolved.Roles))
		for _, role := range resolved.Roles {
			roles[role.ID] = role
		}
		permissions := make(map[string]domain.Permission, len(resolved.Permissions))
		for _, permission := range resolved.Permissions {
			permissions[permission.ID] = permission
		}
		outlets := map[string]domain.Outlet{resolved.AssignedOutlet.ID: resolved.AssignedOutlet}
		if err := authorization.Authorize(resolved.User, roles, permissions, outlets, authorization.AccessRequest{Resource: resource, Action: action, OutletID: requestedOutlet}); err != nil {
			a.writeError(c, http.StatusForbidden)
			return
		}
		c.Next()
	}
}

func getContext(c *gin.Context) (session.Context, bool) {
	value, ok := c.Get(contextKey)
	if !ok {
		return session.Context{}, false
	}
	resolved, ok := value.(session.Context)
	return resolved, ok
}

func Context(c *gin.Context) (session.Context, bool) { return getContext(c) }

func (a *Access) writeError(c *gin.Context, status int) {
	if a != nil && a.errorWriter != nil {
		a.errorWriter(c, status)
		c.Abort()
		return
	}
	c.AbortWithStatusJSON(status, gin.H{"error": http.StatusText(status)})
}
