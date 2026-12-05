# Batch 2 Access Control Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add server-side identity resolution, a trusted simulated session boundary, and testable Gin access middleware without changing existing route behavior.

**Architecture:** Extend the existing `IdentityService` with read-only lookups. A session resolver uses a trusted server-side user ID source, then re-resolves user, employee, roles, permissions, and outlet on every request. Gin middleware consumes the resolved context and delegates authorization decisions to the existing evaluator. Existing routes remain pending integration.

**Tech Stack:** Go, Gin, standard library `context`, `errors`, `net/http/httptest`.

**Spec:** Approved Batch 2 prompt in the conversation.

## Global Constraints

- No login, password, cookie, public header, query-parameter identity, database, or production authentication.
- No changes to authorization evaluator or confirmed business rules.
- No existing route or frontend behavior changes.
- No new permission grants or wildcard permissions.
- No commits, pushes, branches, dependency installation, or changes to `tmp/`.

## Review Focus

- Missing trusted session source must return unauthenticated, not fallback to a demo user; covered by session tests.
- Invalid identity references must fail closed; covered by resolver tests.
- Client-supplied identity must not affect authority; no request input is consumed by the resolver and covered by middleware tests.
- Cross-outlet and inactive-account access must remain denied by the existing evaluator; covered by middleware regression tests.
- Denied middleware requests must not execute handlers or expose internal errors; covered by HTTP tests.

### Task 1: Identity service lookups

**Files:** modify `internal/service/identity.go`, `internal/service/mock/identity.go`; add tests in `internal/service/mock/identity_test.go`.

- [ ] Add `GetEmployee`, `GetRole`, and `GetPermission` to the existing interface.
- [ ] Add shared service sentinel errors and preserve the existing mock error alias.
- [ ] Implement defensive-copy lookups and fixture validation.
- [ ] Run focused service tests.

### Task 2: Session context and resolution

**Files:** create `internal/session/session.go`, `internal/session/session_test.go`.

- [ ] Define trusted server-side source, `SessionContext`, and resolver.
- [ ] Resolve and validate user, employee, roles, permissions, effective permissions, and assigned outlet.
- [ ] Do not read HTTP request fields or provide fallback identity.
- [ ] Add tests for valid, missing, inactive, invalid-reference, multi-role, and defensive-copy cases.

### Task 3: Gin middleware

**Files:** create `internal/middleware/access.go`, `internal/middleware/access_test.go`.

- [ ] Add context resolver middleware and authentication/active/permission/outlet guards.
- [ ] Return 401, 403, or 500 with generic bodies and stop the handler on denial.
- [ ] Use `authorization.Authorize` with resolved server-side data; do not duplicate its rules.
- [ ] Add isolated `httptest` coverage for allowed and denied requests.

### Task 4: Documentation and verification

**Files:** update architecture, permission, outlet scope, API contract, testing strategy, and development progress docs.

- [ ] Record actual versus intended route enforcement and Batch 3A requirements.
- [ ] Run gofmt, tests, vet, build, coverage, diff/whitespace/sensitive scans, and scope review.

## Self-review

The plan leaves existing route integration intentionally pending because no trusted production session source or login flow exists. It does not alter authorization semantics, add business permissions, or make development identity browser-controlled.

## Batch 2.1 hardening completion notes

- Application dependency validation now covers direct struct literals and typed-nil values.
- Application stores a dependency snapshot behind private fields and exposes only read-only service accessors.
- Session resolution rejects inconsistent user/employee/role/permission references and users without roles.
- Unknown users are classified as unauthenticated; unexpected service failures remain internal errors.
- Middleware authentication context validation requires a typed, non-zero resolved context.
- Route mapping now records HTTP method, purpose, unresolved decision, and enforcement status.
