# Testing Strategy

## Batch 2

Batch 2 uses Go unit tests and isolated Gin `httptest` routers. Coverage
includes identity re-resolution, inactive and invalid identities, trusted
session absence, defensive copies, permission/outlet enforcement, generic HTTP
errors, and handler non-execution after denial. Browser testing is not claimed.

Existing routes are not middleware-integrated in this batch; their pending
integration is documented and must be tested in Batch 3A with login/session
flow and browser coverage when the environment supports it.

Batch 2.1 adds focused tests for typed-nil application dependencies, ownership
of dependency bindings, invalid identity references, unexpected service errors,
session re-resolution, typed authentication context validation, empty outlet
targets, and protected-handler non-execution.
## Current baseline

- `go test ./...` is compilation verification only because packages currently
  contain no test files.
- Browser testing is blocked until Python/Playwright and a browser are
  available.

## Incremental strategy

- Go unit tests for domain validation, permission evaluation, outlet scope, and
  status transitions.
- Mock service tests for success, loading, validation, not-found, forbidden,
  and retry outcomes.
- Browser tests for navigation, role access, outlet isolation, forms, and key
  workflows using `$webapp-testing` when tooling is available.
- UI review for labels, focus states, responsive layout, status semantics, and
  loading/empty/error states.
- Security review for server-side authorization requirements, cross-outlet
  exposure, unsafe rendering, and sensitive data handling.

Batch 1A.1 adds regression coverage for invalid permission scopes and
resource/action compatibility, deterministic role combinations, inactive and
unknown identity, outlet-map key/ID mismatches, and cross-outlet sales.

## Evidence rules

Report `Passed`, `Failed`, `Blocked`, or `Not tested`. Do not call a build a
functional test suite, and do not call frontend simulation production security.
