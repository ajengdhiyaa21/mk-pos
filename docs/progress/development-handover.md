# MK POS Development Handover

Status: WIP handover. Batch 3A is implemented but remains pending manual acceptance and source-code review.

## Project

MK POS is a multi-outlet retail operations application for mutation, receiving,
inventory, pricing, POS, payment, and reporting workflows. The current target
is frontend integration readiness, not production backend readiness.

Technology: Go 1.22 module, Gin, server-rendered HTML, Tailwind CSS v4, and
vanilla JavaScript ES modules.

## Confirmed rules

- An account may have multiple roles but exactly one assigned outlet.
- Outlet assignment is controlled by an authorized Admin; users cannot switch outlets.
- Kasir is one role; MK2 and MK5 are different outlet assignments.
- Only MK2 and MK5 may sell, subject to valid permission and outlet scope.
- Admin and Superadmin do not automatically receive business transaction authority.
- Management receives monitoring, reporting, and price-management authority only within granted scope.
- Receiving inspection and approval may be performed by the authorized receiving officer.
- Partial receiving remains pending and held; permanent-loss SOP remains outstanding.
- Transfer verification uses `payment.verify`, not granted by default.
- Cash or transfer payment is supported; price and mutation monetary-value decisions remain bounded by existing documentation.

## Architecture foundation

- `internal/domain/` contains identity and master-data models.
- `internal/service/` contains replaceable service interfaces and mock implementations.
- `internal/authorization/` is the existing default-deny evaluator and was not changed by Batch 3A.
- `internal/app/` composes dependencies through explicit constructor injection.
- `internal/session/` resolves trusted server-side identity and now contains an in-memory opaque session store.
- `internal/auth/` contains development-only bcrypt credential verification.
- `internal/csrf/` contains server-side CSRF token issuance and validation.
- `internal/middleware/` resolves sessions and enforces account, permission, and outlet access.
- `internal/router/` is the current composition root and route protection boundary.
- `web/templates/` contains server-rendered pages; `web/static/` contains Tailwind output and ES modules.

The browser receives only an opaque session cookie. User, employee, role,
permission, account-status, and outlet data are resolved server-side on
protected requests. There is no production authentication, database, or
production session store.

## Completed batches

- Batch 0B: development preparation.
- Batch 1A and 1A.1: identity and hardened authorization foundation.
- Batch 1B and 1B.1: validated master-data foundation.
- Batch 1C: application dependency composition.
- Batch 2 and 2.1: session, access control, middleware foundation.
- Frontend environment preparation.
- Batch 3A: development login, logout, session protection, route protection, and login UI.

The current repository HEAD is `46168d6b8357cab27c23e2733423f98b82d34509`.
Batch 3A source implementation was introduced by `0e36a1a`; `46168d6`
contains only the tracked review artifacts later removed from the index by the
post-migration remediation. This remediation is not committed.

## Batch 3A current state

Status: **IMPLEMENTED — PENDING MANUAL ACCEPTANCE & SOURCE CODE REVIEW**.

Implemented:

- Development-only bcrypt credentials using cost 12 and a 72-byte password limit.
- External credential file loading and interactive hash provisioning.
- Unknown-user dummy-hash verification and bounded development login attempts.
- In-memory opaque sessions with expiration and logout invalidation.
- HttpOnly/SameSite cookies, configurable Secure flag, and server-side CSRF.
- Login, logout, forbidden, internal-error, and access-limited pages.
- Existing business routes are behind authentication and mapped permissions.
- Shared authenticated header now exposes `POST /logout` with CSRF token.
- Development authentication binds to `127.0.0.1:PORT` when enabled.

Manual login testing is still failing. The root cause is not yet known and
must not be assumed from the implementation report. Investigate it on the
laptop using runtime logs, credential-file validation, and request evidence.

Unresolved route permissions remain default-deny:

- `/`
- `/laporan-selisih`
- `/persediaan`

Existing permission-based routes include POS, mutation, receiving, pricing,
reports, and activity log. See `docs/architecture/route-access-mapping.md`.

## Development-only authentication

Provision credentials outside the repository:

```powershell
Set-Location "C:\xampp\htdocs\mk-pos\mk-pos"
$credDir = "$env:LOCALAPPDATA\MKPOS"
New-Item -ItemType Directory -Force $credDir
$credFile = "$credDir\development-credentials.txt"
go run ./cmd/mkpos-credential-hash usr-cashier-mk2
```

Enter the password interactively. Store the resulting `username=bcrypt-hash`
line in `$credFile`. Repeat for fixture accounts as needed. Do not store
passwords, hashes, or the credential file in Git.

Start locally:

```powershell
$env:APP_ENV = "development"
$env:MKPOS_DEV_AUTH_ENABLED = "true"
$env:MKPOS_DEV_CREDENTIALS_FILE = $credFile
$env:MKPOS_SECURE_COOKIE = "false"
$env:PORT = "18080"
go run ./cmd/server
```

Open `http://127.0.0.1:18080/login`. With development authentication enabled,
the server binds to loopback. `Secure=false` is only suitable for this explicit
HTTP loopback setup.

## Fixture accounts

| Username | Role | Outlet | Status | Permissions |
|---|---|---|---|---|
| `usr-superadmin` | Superadmin | MK2 | active | `admin.user.manage`, `audit.view` |
| `usr-admin` | Admin | MK2 | active | `admin.user.manage`, `audit.view` |
| `usr-management` | Management | MK2 | active | `report.view`, `price.manage` |
| `usr-sender` | Petugas Pengirim | MK3 | active | `mutation.create` |
| `usr-receiver` | Petugas Penerimaan | MK2 | active | `receiving.approve` |
| `usr-cashier-mk2` | Kasir | MK2 | active | `sale.create` |
| `usr-cashier-mk5` | Kasir | MK5 | active | `sale.create` |
| `usr-multi-role` | Management + Kasir | MK2 | active | `report.view`, `price.manage`, `sale.create` |
| `usr-inactive` | Kasir | MK2 | inactive | rejected during authentication |

## Manual acceptance checklist

- Open login page and inspect desktop/mobile layout.
- Login with valid credentials for each active fixture.
- Verify invalid password, unknown username, empty form, and inactive account.
- Verify password show/hide and keyboard focus behavior.
- Verify unauthorized protected navigation redirects to `/login`.
- Verify allowed and forbidden pages per permission table.
- Verify shared-header `Keluar` submits `POST /logout`.
- Verify session cookie is removed and protected navigation remains denied after logout.
- Verify browser Back followed by refresh does not restore the session.
- Verify no horizontal overflow at desktop, tablet, and mobile widths.

## Skills for the laptop session

Invoke explicitly when applicable:

- `$superpowers:using-superpowers`
- `$superpowers:systematic-debugging`
- `$superpowers:test-driven-development`
- `$superpowers:verification-before-completion`
- `$superpowers:brainstorming`
- `$superpowers:writing-plans`
- `$superpowers:executing-plans`
- `$frontend-design`
- `$web-design-guidelines`
- `$webapp-testing`
- `$codex-security:security-diff-scan`

`$webapp-testing` requires Python/Playwright; those were explicitly deferred.
The Codex Security skill is installed and readable, but no managed security
scan has been run in this session.

## Environment and limitations

- Go tests, vet, build, formatting, CSS build, and JavaScript syntax checks are available.
- Python and Playwright are deferred by user decision; browser automation has not been run.
- Race tests are blocked because GCC is unavailable.
- Managed Codex Security scan has not been run.
- The Codex sandbox previously required a per-process Go cache and
  `-buildvcs=false`; the user's VS Code terminal ran Git and Go tests normally
  with the default configuration.
- Laptop environment verified by the user: Go `1.26.0 windows/amd64`, Node.js
  `24.22.1`, npm `11.19.1`, and Git `2.45.2.windows.1`.
- `go mod download` and `npm ci` completed on the laptop; the lockfile is
  present. npm reported zero vulnerabilities, with the existing
  `@parcel/watcher` `allowScripts` warning retained.
- Production authentication, password reset, MFA, database sessions, and production deployment security are not implemented.
- Batch 3B has not started.

## Required reading on the laptop

Read these first:

1. `AGENTS.md`
2. `docs/requirements/business-rules.md`
3. `docs/requirements/open-decisions.md`
4. `docs/architecture/permission-matrix.md`
5. `docs/architecture/outlet-scope.md`
6. `docs/architecture/frontend-architecture.md`
7. `docs/architecture/api-contract.md`
8. `docs/architecture/route-access-mapping.md`
9. `docs/testing/testing-strategy.md`
10. `docs/progress/development-progress.md`
11. This handover document
12. `docs/superpowers/plans/2026-12-05-batch-3a-login-logout-route-protection.md`

Then inspect `internal/auth`, `internal/session`, `internal/middleware`,
`internal/handler/auth.go`, `internal/router`, and `cmd/server` before changing
anything.
