# Batch 3A Login, Logout & Route Protection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Add development-only bcrypt authentication, trusted server-side sessions, login/logout, and actual default-deny protection for existing business routes.

**Architecture:** Keep identity and authorization in existing services. Add a small authentication service that reads bcrypt hashes from an external development credential file, an in-memory concurrent session store, and request middleware that resolves sessions through the existing `session.Resolver`. Gin routes use explicit policy middleware; unresolved page permissions remain denied. Login and error pages use a separate server-rendered auth layout.

**Tech Stack:** Go 1.22 module target, Gin, `golang.org/x/crypto/bcrypt`, standard library crypto/randomness, Tailwind CSS v4, vanilla ES modules.

**Spec:** Approved Batch 3A prompt and bcrypt refinement in the conversation.

## Global Constraints

- Development-only authentication is explicitly enabled and non-development environments fail closed.
- Passwords never enter source, templates, JavaScript, Git, logs, or command-line arguments.
- Bcrypt cost is 12; passwords over 72 bytes are rejected without truncation.
- Sessions are opaque, cryptographically random, server-side, expiring, and invalidated on logout.
- Login/logout use POST for state changes and CSRF protection.
- Existing authorization evaluator and confirmed business rules remain unchanged.
- Existing business pages are protected; unresolved permissions default-deny.
- No Python, Playwright, new frontend framework, database, or production authentication infrastructure.

## Review Focus

- Unknown usernames must perform dummy bcrypt verification and return the same generic error; authentication tests cover this.
- Expired, malformed, rotated, and logged-out session IDs must not resolve identity; session tests cover this.
- CSRF tokens must be required for login/logout and not be accepted from an unrelated cookie; HTTP tests cover this.
- Unresolved route permissions must not become authenticated allow; route policy tests cover this.
- Login UI must retain labels, keyboard focus, live errors, mobile layout, and reduced-motion behavior; template/source review covers this.

### Task 1: Dependency and authentication service

**Files:** `go.mod`, `go.sum`, create `internal/auth/auth.go`, `internal/auth/auth_test.go`, create `cmd/mkpos-credential-hash/main.go`.

- [ ] Make `golang.org/x/crypto` a direct dependency at the existing compatible version.
- [ ] Implement bcrypt hash provisioning from stdin and file-backed credential loading.
- [ ] Implement constant-shape unknown-user verification, max 72-byte validation, inactive-account rejection, and development-only enablement.
- [ ] Test valid/invalid/malformed/empty/oversize/inactive/unknown credentials and provisioning failures.

### Task 2: Server-side sessions and CSRF

**Files:** create `internal/session/store.go`, `internal/session/store_test.go`, create `internal/csrf/token.go`, `internal/csrf/token_test.go`.

- [ ] Implement concurrent in-memory session creation, rotation, expiry, lookup, and deletion using secure random opaque IDs.
- [ ] Implement request cookie source compatible with existing `TrustedSessionSource`.
- [ ] Implement server-side single-use CSRF tokens with SameSite cookie configuration.
- [ ] Test logout invalidation, expiry, concurrent access, cookie attributes, and CSRF mismatch/expiry/reuse.

### Task 3: HTTP auth handlers and middleware integration

**Files:** modify `internal/middleware/access.go`, create `internal/handler/auth.go`, tests in `internal/handler/auth_test.go` and `internal/middleware/access_test.go`.

- [ ] Add request-aware session resolution and generic unauthorized/forbidden/internal responses.
- [ ] Add GET/POST login and POST logout with safe internal redirect validation.
- [ ] Rotate session on successful login, never create a session on failure, and clear cookie on logout.
- [ ] Add HTTP integration tests for all authentication/session/error paths.

### Task 4: Application composition and router protection

**Files:** modify `internal/app/application.go`, `internal/router/router.go`, `internal/router/pages.go`, `cmd/server/main.go`, add router tests.

- [ ] Compose mock identity/master data, auth service, session store, CSRF manager, and application at startup.
- [ ] Fail closed when development authentication is not explicitly configured.
- [ ] Register public auth routes and protect every existing business route with explicit policy.
- [ ] Add deterministic authorized landing and access-limited page.
- [ ] Keep existing route handlers and business workflows unchanged behind middleware.

### Task 5: Login/error UI and docs

**Files:** create auth templates and login JS; modify CSS through existing Tailwind build; update architecture, route mapping, testing, progress, and API docs.

- [ ] Build responsive Indonesian login, unauthorized, forbidden, internal-error, and access-limited pages.
- [ ] Apply accessibility review: labels, autocomplete, live errors, focus-visible states, keyboard submission, and reduced motion.
- [ ] Document external credential file format, startup command, session lifecycle, route enforcement, and production limitations.

### Task 6: Verification

- [ ] Run focused and full Go tests, race tests for auth/session packages, vet, build, Tailwind build, JS syntax, local HTTP smoke tests, sensitive scan, and diff/scope checks.
- [ ] Record browser automation as Not tested because Python/Playwright remain deferred; provide manual acceptance checklist.

## Self-review

The plan uses no new business permission grants. Dashboard, discrepancy, and inventory routes stay default-deny until their page permissions are approved; users without an allowed page receive the authenticated access-limited page. Production authentication, persistent sessions, and database storage remain out of scope.
