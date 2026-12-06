# Development Progress

## Batch 0B — Development Preparation

Status: READY WITH LIMITATIONS

Completed:

- Verified repository baseline and created local development branch.
- Added development guidance and architecture/requirements documentation.
- Confirmed technology boundary and business-rule baseline.
- Prepared Batch 1A implementation plan.
- Verified Go package compilation through `go test ./...`.

Batch 1A implementation status:

- Domain identity types implemented with minimal active/inactive status.
- Default-deny permission and outlet-scope evaluators implemented.
- Central mock identity service and fixture integrity validation implemented.
- Automated Go tests added for identity, permission, scope, and fixtures.

Verification evidence:

- `go test -count=1 ./...`: Passed; existing packages without tests reported
  `no test files`.
- `go test -count=1 -cover ./internal/domain ./internal/authorization
  ./internal/service/mock`: Passed; authorization 91.5%, mock service 86.2%,
  domain has no executable statements outside type declarations.
- `go vet ./...`: Passed.
- `go build ./...`: Passed.
- `gofmt -l` for Batch 1A Go files: no output.
- `git diff --check`: Passed for tracked diff; untracked files were also
  checked for trailing whitespace.
- Manual security diff review: no credentials or production middleware added;
  evaluator is default-deny and mock data has no credential fields.

Limitations:

- Requirement Analysis, SRS, and company document references are missing from
  the repository.
- This historical checkpoint predates the laptop migration; the laptop now
  has `package-lock.json` and installed frontend dependencies.
- Python executable and browser testing are unavailable in the environment.
- Existing Go packages report `no test files`; no functional test suite exists.
- Existing UI-only behavior and static data remain unchanged.
- Codex Security diff-scan runtime was not callable, so the security result is
  a limited manual review rather than a managed scan.

## Batch 1A.1 — Authorization Hardening

Status: PASSED WITH LIMITATIONS pending explicit approval to continue.

- Invalid, empty, and unknown permission scopes now fail closed.
- Permission resource/action/scope compatibility is validated against the
  Batch 1A catalog.
- Assignment validation is reused by `Authorize`.
- Requested outlet map keys must match `Outlet.ID`.
- Authorization regression tests cover deterministic role combinations,
  duplicate references, unknown role after valid role, and MK2/MK5
  cross-outlet sales.
- `TestIdentityRecordContainsNoCredentialFields` was renamed to accurately
  describe its stable identity-reference assertion.

Findings not reproduced:

- Duplicate role/permission references do not change authorization decisions.
- Valid multiple-role grants remain additive; a missing grant on one role does
  not revoke a valid grant from another role.
- `payment.verify` is not granted by the mock fixtures.

AUTH-004 clarification:

- The original conflicting-permission configuration, where the same
  resource/action was declared with different scopes, was reproduced as an
  order-dependent authorization risk and fixed by validating definitions
  against the Batch 1A permission catalog before authorization.
- Duplicate role/permission references were tested separately and were not
  reproduced as an order-dependent defect.

Limitations:

- Management reporting dataset boundaries remain a later integration decision.
- Production server-side authorization and data isolation are not implemented.
- Managed Codex Security diff scan was unavailable; manual review only.

## Batch 1B — Master Data Foundation

Status: IMPLEMENTED; targeted review completed, pending user approval before
Git checkpoint.

- Reused `domain.Outlet` and a shared simulated outlet fixture provider for
  identity and master-data mocks.
- Added read-only master-data types for categories, units, products, and
  product/free-text item references.
- Added catalog validation with duplicate detection before map construction,
  stable IDs/codes, referential integrity, and defensive mock-service copies.
- Category metadata only represents confirmed Aset/Barkas, Residu/Ex.
  Property, and Dus/Duplek requirements; no operational-item or inventory
  workflow is implemented.
- Product `Active` is the only lifecycle field; inactive products remain
  readable and archive/CRUD behavior remains deferred.
- No new permissions, role grants, frontend changes, endpoints, database, or
  transaction workflow were added.

Requirement Analysis, SRS, company outlet master, and routing references remain
Missing source. Actual company outlet routing is still TBD.

Checkpoint history:

- Batch 1A and Batch 1A.1 were approved and committed in `e5fe87e` and
  `b348e95`.
- Batch 1B implementation remains uncommitted pending user approval.

## Batch 1B.1 — Targeted Master Data Hardening

Status: PASSED WITH LIMITATIONS; pending user approval before checkpoint.

Findings and resolutions:

- REV-1B-005 was reproduced: non-nil empty/whitespace reference pointers were
  previously treated as absent. `ValidateItemReference` now enforces exactly
  one non-nil pointer and validates its trimmed value without mutating input.
- REV-1B-006 was reproduced: direct outlet slice-to-map conversion could
  silently overwrite duplicate IDs/codes. Both mock services now use the
  shared validated outlet-map boundary before map construction.
- REV-1B-007 was not reproduced. The actual `sortedCategories` implementation
  contains one `result` declaration and one IDs population loop; deterministic
  category ordering remains covered by tests. Earlier duplicate-declaration
  source evidence was inconsistent with the repository source.
- Added valid map-catalog, entity-key mismatch, unknown reference, and category
  metadata regression coverage.

Outstanding decisions remain: unknown category-code governance, product code
normalization/case sensitivity, constructor error handling at the Batch 1C
service boundary, and the missing company outlet master/routing source.

## Batch 1C — Service Integration Foundation

Status: APPROVED; implemented and pending Git checkpoint verification.

- Added a minimal `app.Dependencies` composition boundary using explicit
  constructor injection for the existing IdentityService and MasterDataService
  interfaces.
- Nil and typed-nil required dependencies fail with `app.ErrMissingDependency`
  and no partial dependency object is returned.
- Alternative interface implementations can be injected without importing the
  concrete mock package.
- Existing mock constructor behavior remains unchanged; dynamic repository
  constructor error handling remains a future integration consideration.
- No router, handler, frontend, authorization, permission, role, business-rule,
  API endpoint, database, login, or session behavior was changed.

Batch 2 session and Batch 3 login remain unimplemented. Requirement Analysis,
SRS, and company outlet master/routing sources remain Missing source/TBD.

Batch 1 completion:

- Batch 1A, Batch 1A.1, Batch 1B, Batch 1B.1, and Batch 1C are approved or
  approved with limitations; the complete Batch 1 foundation is ready for
  checkpoint review.
- Batch 1C verification evidence: full Go test suite, focused composition and
  regression tests, vet, build, gofmt, diff, and whitespace checks are recorded
  from the implementation run.
- Batch 1C integration considerations for Batch 2 remain non-implemented:
  router/composition root does not yet use `app.Dependencies`; dependencies
  should not be mutated after application initialization; constructor
  validation does not replace service initialization validation; and
  IdentityService still needs read-only lookup evaluation for employee, role,
  permission, and assigned outlet.
- Production authentication and session security are not implemented.
- Batch 1A dan Batch 1A.1 telah committed pada `e5fe87e` dan `b348e95`.
- Batch 1B dan Batch 1B.1 telah committed pada `199be71` dan `7506e1a`.
- Batch 1C telah committed pada `9ec3c41` dan `f8032c3`.
- Batch 2 dan Batch 2.1 telah committed pada `3c1b8a3` dan `95795b4`.

## Batch 2 — Session, Role, Permission & Outlet Access Control

Status: APPROVED WITH LIMITATIONS; committed in `3c1b8a3` and `95795b4`.

- Extended `IdentityService` with read-only employee, role, and permission
  lookups using defensive copies and shared not-found error contracts.
- Added `internal/session` for trusted server-side identity resolution,
  active-account validation, effective permission resolution, and assigned
  outlet resolution.
- Added `internal/middleware` for isolated Gin access-control tests. It does
  not consume query parameters, public headers, cookies, localStorage, or
  automatic fallback users.
- Added `app.Application` as a minimal composition helper without changing
  router startup or existing page behavior.
- Existing business routes are UNPROTECTED / PENDING INTEGRATION by design;
  Batch 3A must coordinate login, trusted sessions, and actual route guards.
- No new permissions, role grants, business rules, endpoints, database,
  frontend changes, or production authentication were added.

Batch 3A required work: login/logout flow, controlled simulated authentication,
trusted server-side session storage, actual middleware integration, default-deny
route mapping, unauthorized/forbidden UX, HTTP integration tests, and browser
tests where available.

## Batch 2.1 — Targeted Session & Middleware Hardening

Status: APPROVED WITH LIMITATIONS; committed in `3c1b8a3` and `95795b4`.

- Rejected typed-nil dependencies at the `Application` boundary and prevented
  caller-owned dependency-container mutation from changing application bindings.
- Added identity reference validation for user ID, employee reference, role
  references, permission references, and required roles.
- Classified unknown users as unauthenticated and unexpected identity-service
  failures as internal resolution failures.
- Strengthened `RequireAuthenticated` to validate typed, non-zero identity
  context rather than only checking a context key.
- Added regression coverage for invalid references, service failures,
  re-resolution after account-status changes, and invalid middleware context.
- Completed route mapping with method, purpose, proposed policy, unresolved
  decision, and actual enforcement status.
- Existing routes remain UNPROTECTED / PENDING INTEGRATION. No login, route
  middleware integration, permission grant, or business rule was added.

Known review artifact: `tmp/batch2-review` remains from the previous review and
was not modified or removed per repository constraints.

## Frontend Environment Preparation

Status: APPROVED WITH LIMITATIONS; pending local environment checkpoint.

- The prior PC environment was recorded as Go `1.26.5`, Node.js `24.18.1`, and
  npm `11.16.0`; the laptop environment is Go `1.26.0`, Node.js `24.22.1`, and
  npm `11.19.1`.
- Existing Tailwind dependencies were installed locally from `package.json`;
  `package-lock.json` was generated with lockfile version 3 and then verified
  with `npm ci`.
- Resolved top-level frontend tools are `@tailwindcss/cli 4.3.5` and
  `tailwindcss 4.3.5`.
- `npm run build:css` completed successfully. `web/static/css/app.css` changed
  only as generated output and remains uncommitted.
- JavaScript syntax verification with `node --check` passed for all 12 JS
  files.
- Python and Playwright are unavailable. Chrome, Edge, and Firefox executable
  locations were found, but Playwright could not be launched without Python.
- Managed Codex Security remains unavailable because the local Python runtime
  is missing.
- Python and Playwright installation are deferred by explicit user decision.
- Browser automation has not been tested.
- Batch 3A login/logout, authentication, session storage, and route protection
  were implemented after this earlier environment-preparation checkpoint;
  acceptance and source review remain pending in the Batch 3A section below.

## Batch 3A — Login, Logout & Route Protection

Status: IMPLEMENTED — PENDING MANUAL ACCEPTANCE & SOURCE CODE REVIEW.

- Added development-only bcrypt authentication using `golang.org/x/crypto`
  v0.23.0 and `golang.org/x/term` v0.20.0 for no-echo local provisioning.
- Added external credential-file loading, bcrypt cost 12, a 72-byte password
  limit, generic authentication errors, dummy-hash verification for unknown
  usernames, and bounded development login attempts.
- Added concurrency-safe opaque in-memory sessions with expiration, secure
  cookie attributes, server-side CSRF tokens, logout invalidation, and actual
  protected-route middleware wiring.
- Added the orange corporate login UI and access-limited/error pages using
  server-rendered HTML, Tailwind CSS, and a small vanilla ES module.
- Unresolved routes remain default-deny. This is development authentication,
  not production authentication or production session infrastructure.
- Credentials are provisioned outside the repository and are not recorded in
  this document or source fixtures.
- Python, Playwright, browser automation, and managed Codex Security remain
  unavailable/deferred. Visual acceptance is pending manual user review.
- Batch 3B has not started.
- Manual login testing is still problematic; the root cause is currently
  unknown and has not been changed during handover preparation.
- Python and Playwright are deferred by user decision; browser automation has
  not been performed.
- Managed Codex Security is unavailable.
- Race testing is blocked because GCC is unavailable.
- Production authentication and production session infrastructure are not
  available.

## Post-Migration Remediation — 2026-12-06

Status: PASSED WITH LIMITATIONS; no commit or push performed.

- The `.gitignore` change was already present before this remediation session;
  its origin is unconfirmed. The diff contained exactly the approved additions
  `/tmp/batch2-review`, `/tmp/build-errors.log`, and `/tmp/go-build-codex/`,
  while preserving the existing rules.
- `tmp/batch2-review` and `tmp/build-errors.log` were removed from the Git
  index with `git rm --cached`; both files remain physically available locally.
- `tmp/go-build-codex/` remains local and is ignored; it was not deleted.
- Added root `.gitattributes` with `*.go text eol=lf`. The 46 Go files remain
  `i/lf w/crlf`; normalized content has no substantive formatting difference,
  and normalized `gofmt` produced no diff. No `gofmt -w` or renormalization was
  performed.
- Generated CSS investigation used Tailwind CSS v4.3.5. Before the first
  remediation build, `web/static/css/app.css` was 44,743 bytes with SHA-256
  `6CB1C2541B3D366E5297F85C7E8F5AD1782A99E72BA954B7A7595D08B674EF62`.
  Both consecutive builds exited `0` and produced the same size and hash.
- `web/static/css/input.css` explicitly registers `web/templates` and
  `web/static/js`; no configuration change was needed. No evidence showed
  `tmp/` or `docs/` affecting source detection.
- Baseline Go tests, vet, build, JavaScript syntax checks, CSS builds, and Git
  whitespace checks remain subject to the terminal/sandbox distinction
  documented in the handover.
- Batch 3A remains **IMPLEMENTED — PENDING MANUAL ACCEPTANCE & SOURCE CODE
  REVIEW**. Manual login, browser automation, race testing, and managed security
  scanning remain incomplete. Batch 3B has not started.
