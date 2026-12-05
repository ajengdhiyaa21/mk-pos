# Batch 1A Core Identity Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the minimal, testable identity domain and mock dataset for users, employees, roles, permissions, account status, outlets, and one outlet assignment without implementing login, database, or production authorization.

**Architecture:** Add focused Go domain types and pure evaluators under `internal/domain/` and `internal/authorization/`, with a small mock identity dataset behind a service interface. Keep UI changes out of Batch 1A; Batch 2 will consume these contracts for session and route/action simulation.

**Tech Stack:** Go, standard library testing, existing Gin/server-rendered HTML architecture; no new dependency required.

**Spec:** `docs/requirements/business-rules.md`, `docs/architecture/permission-matrix.md`, `docs/architecture/outlet-scope.md`

## Global Constraints

- Keep Go, Gin, server-rendered HTML, Tailwind CSS v4, and vanilla JavaScript ES modules.
- One account may have one or more roles.
- One account has exactly one outlet assignment.
- Outlet assignment is controlled by an authorized Admin.
- Do not implement an outlet switcher.
- Use default-deny authorization.
- Do not grant Admin or Superadmin automatic business transaction permission.
- Do not use localStorage as a source of truth for identity or authorization.
- Do not implement database, login, production backend, or frontend route enforcement in Batch 1A.
- Do not use real credentials or employee data.

## Review Focus

- A user with multiple roles must receive only the union of explicitly granted permissions; add a test preventing implicit privilege escalation.
- A user must have exactly one outlet assignment; add tests rejecting zero or multiple assignments.
- Management reporting scope must not imply transaction authority; add a test separating reporting and transaction permissions.
- An unknown role or permission must default to denied; add a test for unknown identifiers.
- Identity records must use stable IDs and remain free of real credentials; add a fixture test for deterministic IDs and sanitized mock data.

### Task 1: Domain identity types

**Files:**
- Create: `internal/domain/identity.go`
- Create: `internal/domain/identity_test.go`

**Interfaces:**
- Produces `User`, `Employee`, `Role`, `Permission`, `Outlet`, `AccountStatus`, `PermissionScope`, and `IdentityRecord` types.
- Produces stable string ID conventions for user, employee, role, permission, and outlet records.

- [ ] **Step 1: Write failing tests** for deterministic IDs, allowed account statuses, and identity records with no credential fields.
- [ ] **Step 2: Run `go test ./internal/domain -run TestIdentity -v`** and verify failure because the domain types do not exist.
- [ ] **Step 3: Implement minimal identity types** in `internal/domain/identity.go`; keep fields limited to Batch 1A scope and represent one outlet assignment explicitly.
- [ ] **Step 4: Run `go test ./internal/domain -run TestIdentity -v`** and verify PASS.

### Task 2: Effective permission evaluator

**Files:**
- Create: `internal/authorization/evaluator.go`
- Create: `internal/authorization/evaluator_test.go`

**Interfaces:**
- Consumes identity types from Task 1.
- Produces `EffectivePermissions(roles []domain.Role, granted map[string][]domain.Permission) []domain.Permission`.
- Produces `Can(permissionID string, effective []domain.Permission) bool` with default deny.
- Produces a pure `Authorize` evaluator that also checks account status, known role/permission references, outlet scope, and the MK2/MK5 sales constraint.

- [ ] **Step 1: Write failing tests** for single role, multiple roles, unknown permission, and reporting scope not implying transaction permission.
- [ ] **Step 2: Run `go test ./internal/authorization -v`** and verify failure because the evaluator does not exist.
- [ ] **Step 3: Implement union-and-deduplicate permission evaluation** with no implicit permissions for Admin, Superadmin, Management, or Supervisor.
- [ ] **Step 4: Run `go test ./internal/authorization -v`** and verify PASS.

### Task 3: Single outlet assignment validation

**Files:**
- Create: `internal/authorization/outlet_scope.go`
- Create: `internal/authorization/outlet_scope_test.go`

**Interfaces:**
- Consumes `domain.User` and `domain.Outlet` from Task 1.
- Produces `ValidateAssignment(user domain.User, outlets map[string]domain.Outlet) error`.
- Produces `HasOutletScope(user domain.User, outletID string) bool`.

The outlet catalog is passed to authorization rather than inferred from display
names or hardcoded outlet IDs.

- [ ] **Step 1: Write failing tests** for valid one-outlet assignment, missing assignment, unknown outlet, and multiple-assignment representation.
- [ ] **Step 2: Run `go test ./internal/authorization -run TestOutlet -v`** and verify failure.
- [ ] **Step 3: Implement validation** so a user has one known assignment and cannot self-select another outlet.
- [ ] **Step 4: Run `go test ./internal/authorization -run TestOutlet -v`** and verify PASS.

### Task 4: Mock identity dataset and service interface

**Files:**
- Create: `internal/service/identity.go`
- Create: `internal/service/mock/identity.go`
- Create: `internal/service/mock/identity_test.go`

**Interfaces:**
- Produces `IdentityService` with `GetUser(ctx context.Context, userID string) (domain.User, error)` and `ListOutlets(ctx context.Context) ([]domain.Outlet, error)`.
- Produces deterministic development-only users with sanitized IDs and one assigned outlet each.

- [ ] **Step 1: Write failing tests** for stable fixtures, missing user, outlet listing, and absence of real credentials.
- [ ] **Step 2: Run `go test ./internal/service/mock -v`** and verify failure.
- [ ] **Step 3: Implement the mock service** using in-memory fixtures behind the interface; do not expose mutable global slices.
- [ ] **Step 4: Run `go test ./internal/service/mock -v`** and verify PASS.

### Task 5: Batch verification

**Files:**
- Modify: `docs/progress/development-progress.md`

- [ ] **Step 1: Run `go test ./...`** and record actual package/test results.
- [ ] **Step 2: Run `go vet ./...`** and record actual result.
- [ ] **Step 3: Review the diff** for scope creep: no login, database, production auth, outlet switcher, or unrelated UI changes.
- [ ] **Step 4: Record unresolved decisions** without inventing permission holders or transaction rules.

## Known gaps after Batch 1A

- Login/session behavior remains for Batch 2/3.
- UI route/action guards remain for Batch 2.
- Master product/category/unit data remains for Batch 1B.
- Mutation, receiving, inventory, pricing, sales, and payment models remain out of scope.
