# Frontend Architecture

## Batch 2 access-control boundary

**Confirmed:** `app.Application` composes immutable service dependencies and a
server-side identity resolver through explicit constructor injection. The
resolver re-reads user, employee, role, permission, account status, and outlet
data; it does not accept browser-supplied identity.

**Confirmed:** `internal/middleware` provides testable Gin middleware for
identity resolution, active-account checks, permission checks, and assigned
outlet checks. Denied requests stop the handler and return generic 401/403/500
responses.

**Not enforced yet:** existing page routes remain unchanged and are
`UNPROTECTED / PENDING INTEGRATION` until Batch 3A supplies coordinated login
and trusted session handling. This is not a production security claim.

**Denied:** query parameters, public headers, localStorage, unsigned cookies,
automatic demo login, and client-side role/outlet selection as authority.
## Boundary

Keep Go, Gin, server-rendered HTML, Tailwind CSS v4, and vanilla ES modules.
This phase prepares frontend integration; it does not implement a production
backend or database.

## Recommended layers

```text
Template/page → page state → service interface → mock service / API adapter
                                         ↓
                              domain validation and authorization
```

- `internal/domain/`: Go domain models and status/value types.
- `internal/service/`: service interfaces and mock implementations.
- `internal/app/`: application dependency composition using explicit interface injection.
- `internal/validation/`: master-data and domain input validation.
- `internal/authorization/`: default-deny permission and scope evaluation.
- `internal/validation/`: domain input validation.
- `web/static/js/services/`: browser service adapters.
- `web/static/js/pages/`: UI interaction and rendering only.

Important business rules must not exist only in JavaScript. Do not use
localStorage as the source of truth for roles, permissions, outlet assignment,
or transactions.

## Mock service recommendation

Use Go as the source of domain simulation and service contracts. JavaScript may
hold transient interaction state and render loading/error/success states. This
reduces duplication and makes a future API adapter replaceable.

Batch 1B adds a read-only `MasterDataService` for outlet, category, unit, and
product lookup. Its mock implementation is not an HTTP endpoint, production
authorization boundary, or database replacement yet. Free-text item references
remain reference values and do not create product records; operational-item
category and unit validation remains deferred to later transaction batches.

Batch 1C adds `app.Dependencies` as a small composition boundary for
`service.IdentityService` and `service.MasterDataService`. It accepts interface
implementations, rejects nil and typed-nil required dependencies, and does not
select concrete mocks or create a global service locator. Batch 2/3 may receive
this boundary for session/login preparation without changing the existing
router or frontend behavior.

Batch 3A uses the application composition root to select mock identity/master
data services, development-only bcrypt credentials, an in-memory server-side
session store, and CSRF manager. Browser cookies carry only an opaque session
identifier; identity, roles, permissions, account status, and outlet are
resolved again on protected requests. Development authentication requires
explicit local environment configuration and is not production auth/session
infrastructure.
