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
	resolver *session.Resolver
	source   session.TrustedSessionSource
}

func New(resolver *session.Resolver, source session.TrustedSessionSource) *Access {
	return &Access{resolver: resolver, source: source}
}

func (a *Access) ResolveIdentity() gin.HandlerFunc {
	return func(c *gin.Context) {
		if a == nil || a.resolver == nil || a.source == nil {
			writeError(c, http.StatusUnauthorized)
			return
		}
		resolved, err := a.resolver.Resolve(c.Request.Context(), a.source)
		if err != nil {
			switch {
			case errors.Is(err, session.ErrSessionNotFound):
				writeError(c, http.StatusUnauthorized)
			case errors.Is(err, authorization.ErrInactiveAccount):
				writeError(c, http.StatusForbidden)
			default:
				writeError(c, http.StatusInternalServerError)
			}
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
			writeError(c, http.StatusUnauthorized)
			return
		}
		c.Next()
	}
}

func (a *Access) RequireActive() gin.HandlerFunc {
	return func(c *gin.Context) {
		resolved, ok := getContext(c)
		if !ok {
			writeError(c, http.StatusUnauthorized)
			return
		}
		if resolved.User.Status != domain.AccountStatusActive {
			writeError(c, http.StatusForbidden)
			return
		}
		c.Next()
	}
}

func (a *Access) RequirePermission(resource, action string, outletID func(*gin.Context) string) gin.HandlerFunc {
	return func(c *gin.Context) {
		resolved, ok := getContext(c)
		if !ok {
			writeError(c, http.StatusUnauthorized)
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
			writeError(c, http.StatusForbidden)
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

func writeError(c *gin.Context, status int) {
	c.AbortWithStatusJSON(status, gin.H{"error": http.StatusText(status)})
}
