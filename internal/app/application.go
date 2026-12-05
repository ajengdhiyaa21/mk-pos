package app

import (
	"fmt"

	"mk-pos/internal/auth"
	"mk-pos/internal/csrf"
	"mk-pos/internal/service"
	"mk-pos/internal/session"
)

// Application holds immutable, composed application services. It is created
// at the composition boundary and is not a service locator.
type Application struct {
	dependencies     Dependencies
	identityResolver *session.Resolver
	authService      *auth.Service
	sessionStore     *session.MemoryStore
	csrfManager      *csrf.Manager
}

func NewAuthenticatedApplication(dependencies *Dependencies, authService *auth.Service, sessionStore *session.MemoryStore, csrfManager *csrf.Manager) (*Application, error) {
	application, err := NewApplication(dependencies)
	if err != nil {
		return nil, err
	}
	if authService == nil || sessionStore == nil || csrfManager == nil {
		return nil, fmt.Errorf("%w: authentication components", ErrMissingDependency)
	}
	application.authService, application.sessionStore, application.csrfManager = authService, sessionStore, csrfManager
	return application, nil
}

func NewApplication(dependencies *Dependencies) (*Application, error) {
	if dependencies == nil || isNilDependency(dependencies.Identity) || isNilDependency(dependencies.MasterData) {
		return nil, fmt.Errorf("%w: application dependencies", ErrMissingDependency)
	}
	identityResolver, err := session.NewResolver(dependencies.Identity)
	if err != nil {
		return nil, err
	}
	return &Application{
		dependencies:     *dependencies,
		identityResolver: identityResolver,
	}, nil
}

func (a *Application) IdentityResolver() *session.Resolver {
	if a == nil {
		return nil
	}
	return a.identityResolver
}

func (a *Application) IdentityService() service.IdentityService {
	if a == nil {
		return nil
	}
	return a.dependencies.Identity
}

func (a *Application) MasterDataService() service.MasterDataService {
	if a == nil {
		return nil
	}
	return a.dependencies.MasterData
}

func (a *Application) AuthService() *auth.Service {
	if a == nil {
		return nil
	}
	return a.authService
}
func (a *Application) SessionStore() *session.MemoryStore {
	if a == nil {
		return nil
	}
	return a.sessionStore
}
func (a *Application) CSRFManager() *csrf.Manager {
	if a == nil {
		return nil
	}
	return a.csrfManager
}
