# API Contract Draft Principles

## Batch 2 internal service contract

`IdentityService` now exposes read-only `GetEmployee`, `GetRole`, and
`GetPermission` lookups in addition to the existing user and outlet operations.
Callers classify not-found conditions with `errors.Is` against the shared
service sentinel errors. These are internal Go service contracts, not public
HTTP endpoints.

The session resolver requires a trusted server-side source and returns a
validated context. No browser-provided identity, credential, cookie, or public
impersonation mechanism is part of this contract.
This is not a final endpoint contract. It records integration boundaries only.

Every future API operation should define:

- HTTP method and proposed endpoint.
- Request and response DTOs.
- Stable identifiers.
- Validation errors.
- Permission required.
- Outlet scope.
- Pagination, search, filters, and sorting where relevant.
- Idempotency behavior for business mutations.
- Audit event behavior.

Backend requirements include server-side authorization, outlet data isolation,
database transaction boundaries, stock consistency, concurrency control,
payment verification, and immutable audit trail entries.

## Batch 1C service boundary

The application composition boundary uses explicit constructor injection:
`app.NewDependencies` receives the existing `service.IdentityService` and
`service.MasterDataService` interfaces. Missing or typed-nil required
dependencies return `app.ErrMissingDependency` and no partial dependency
object. Service-specific errors remain owned by their domain/service packages;
callers should use `errors.Is` rather than string matching. HTTP status mapping
is deferred until a future handler/API integration batch.
