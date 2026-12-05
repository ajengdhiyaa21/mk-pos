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

- `go test -count=1 ./...` is a functional automated test run for packages
  containing tests; packages reported as `[no test files]` remain compilation
  coverage only.
- Current tested packages include app, authorization, domain, middleware,
  service, service/mock, session, and validation.
- Browser testing is blocked until Python and Playwright are available, even
  though browser executables are installed on the machine.

## Batch 3A authentication verification

- Go tests cover bcrypt verification, credential parsing, password limits,
  opaque session lifecycle, expiration, logout invalidation, and CSRF token
  consumption.
- Gin and local HTTP smoke tests cover login rendering, protected redirects,
  static asset loading, and generic denial behavior.
- `npm run build:css` and `node --check` verify login UI assets.
- Browser automation is not claimed because Python, Playwright, and a managed
  browser runtime were explicitly deferred. Manual browser acceptance remains
  required for responsive layout, focus states, password toggle, and visual
  review.
- Managed Codex Security is unavailable; only limited manual security review
  is performed.

## Frontend environment preparation

- `npm ci` is the reproducible installation command after the generated
  `package-lock.json` is retained.
- `npm run build:css` verifies Tailwind CSS v4 output generation.
- JavaScript syntax is verified with `node --check` for each `web/static/js/**/*.js`.
- Local HTTP smoke testing uses `APP_ENV=development PORT=<local-port> go run ./cmd/server`.
- Playwright browser smoke testing remains Not tested/Blocked until Python,
  the isolated virtual environment, and Playwright-managed Chromium are
  available.
- Batch 3A acceptance must combine Go unit tests, Gin `httptest` integration
  tests, HTTP smoke tests, JavaScript syntax verification, Tailwind build
  verification, and manual browser acceptance testing by the user.
- Browser automation and managed Codex Security are not claimed as completed.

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
