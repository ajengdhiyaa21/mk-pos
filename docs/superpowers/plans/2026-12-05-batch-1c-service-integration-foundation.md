# Batch 1C Service Integration Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Provide a minimal explicit dependency-composition boundary for `IdentityService` and `MasterDataService` without changing routes, frontend behavior, authorization, or business rules.

**Architecture:** Add an `internal/app` package containing a `Dependencies` struct with interface-typed fields and a constructor that rejects nil and typed-nil dependencies. Keep concrete mock selection outside the application boundary; no global service locator or DI framework is introduced.

**Tech Stack:** Go 1.22 standard library and existing service interfaces; no new dependency.

**Spec:** Batch 1C Service Integration Foundation prompt and existing `docs/architecture/frontend-architecture.md`.

## Global Constraints

- Use explicit constructor injection.
- Use existing `service.IdentityService` and `service.MasterDataService` interfaces.
- Do not implement login, session, authentication, CRUD, database, API endpoints, or Batch 2/3 behavior.
- Do not change authorization evaluator, permission catalog, business rules, routes, handlers, templates, CSS, JavaScript, `internal/data/products.go`, or `tmp/`.
- Do not use a global mutable service locator, DI framework, generic repository, or event bus.
- Do not silently accept nil or typed-nil required dependencies.
- Preserve existing mock constructors and service interfaces for backward compatibility.

## Review Focus

- A typed-nil interface must be rejected before application dependencies are exposed; test pointer, map, slice, function, and interface nil forms where applicable.
- Alternative fake implementations must satisfy the existing interfaces without importing mock packages; test interface-driven composition.
- A failed constructor must return no partial dependency object; assert the returned pointer is nil on every invalid input.
- Existing service errors remain discoverable with `errors.Is`; test with existing mock not-found errors without introducing string matching.
- Composition must not alter outlet or authorization behavior; run existing authorization and shared-outlet regressions unchanged.

## Task 1: Dependency composition boundary

**Files:**
- Create: `internal/app/dependencies.go`
- Test: `internal/app/dependencies_test.go`

**Interfaces:**
- Consumes: `service.IdentityService` and `service.MasterDataService`.
- Produces: `type Dependencies struct { Identity service.IdentityService; MasterData service.MasterDataService }`, `var ErrMissingDependency`, and `func NewDependencies(identity service.IdentityService, masterData service.MasterDataService) (*Dependencies, error)`.

- [ ] Write failing tests for valid composition, nil identity, nil master-data service, typed-nil identity, typed-nil master-data service, alternative fake implementations, and nil result on failure.
- [ ] Run `go test ./internal/app -v` and verify RED because the package/constructor does not exist.
- [ ] Implement reflection-based typed-nil detection limited to nil-capable kinds; return `ErrMissingDependency` with a dependency-specific wrapped message and no partial result.
- [ ] Run focused tests and verify GREEN.

## Task 2: Error-contract and compatibility documentation

**Files:**
- Modify: `docs/architecture/frontend-architecture.md`
- Modify: `docs/architecture/api-contract.md`
- Modify: `docs/progress/development-progress.md`

- [ ] Document that application composition owns dependency lifecycle, while service-specific not-found and validation errors remain owned by their service/domain packages.
- [ ] Document that mock constructor panic behavior is unchanged for static fixtures; Batch 1C composition rejects missing dependencies explicitly, while constructor error handling for dynamic repository-backed services remains a Batch 1C integration consideration.
- [ ] Record that no route or frontend behavior is changed and Batch 2/3 still own session/login integration.

## Task 3: Regression and verification

**Files:**
- Test: existing `internal/authorization/*_test.go`, `internal/service/mock/*_test.go`

- [ ] Run composition tests and existing identity/master-data/authorization regression tests.
- [ ] Run `go test -count=1 ./...`, focused verbose tests, coverage for `internal/app`, `internal/service/mock`, and `internal/authorization`, `go vet ./...`, `go build ./...`, gofmt, diff check, and whitespace verification.
- [ ] Verify changed-file scope contains only the plan, `internal/app`, and relevant documentation; no frontend, routes, handlers, authorization source, `internal/data/products.go`, or `tmp/` changes.

## Acceptance Criteria

- `NewDependencies` accepts any valid implementations of the existing interfaces.
- Nil and typed-nil required dependencies return `ErrMissingDependency` and a nil result.
- No concrete mock type is referenced by `internal/app`.
- Existing not-found errors remain service-owned and compatible with `errors.Is`.
- No permission, role, outlet, authorization, route, frontend, or business-rule behavior changes.
- Batch 2 session and Batch 3 login can receive the composed interfaces without requiring a new container or framework.

## Self-Review

- The plan covers composition, typed-nil validation, error boundaries, compatibility, documentation, and regression verification.
- The only new production abstraction is the requested `Dependencies` struct and constructor.
- No business decision is introduced; constructor error handling for future dynamic repositories remains documented as a later integration consideration.
