# Batch 1B Master Data Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a minimal, read-oriented master-data foundation for outlets, categories, units, products, and free-text item references that can be consumed by later mutation, receiving, inventory, pricing, POS, and reporting batches.

**Architecture:** Reuse `domain.Outlet` from Batch 1A so authorization and master-data fixtures have one outlet entity. Add focused master-data types and validation in `internal/domain/`, expose one read-only `MasterDataService` in `internal/service/`, and provide a centralized mock implementation with immutable-by-copy results. Existing POS sample data remains unchanged and is not promoted to the master-data source of truth.

**Tech Stack:** Go 1.22, standard library, existing Gin/server-rendered HTML architecture, Go `testing`; no new dependency.

**Spec:** `docs/requirements/business-rules.md`, `docs/requirements/open-decisions.md`, `docs/architecture/frontend-architecture.md`, and this Batch 1B scope.

## Global Constraints

- Keep Go, Gin, server-rendered HTML, Tailwind CSS v4, and vanilla JavaScript ES modules.
- Do not change existing frontend pages, templates, JavaScript, routes, or handlers.
- Do not create a second `Outlet` entity or a conflicting outlet master.
- Actual company outlet master and routing map remain missing source/TBD; mock outlets must be clearly simulated fixtures.
- Keep master data, configuration data, and transaction data separate.
- Master product data must not contain stock balance, sale price, mutation monetary value, asset identity, or transaction notes.
- A free-text item reference must not create a product master record automatically.
- Do not implement automatic unit conversion, FIFO, asset lifecycle, pricing, mutation, receiving, inventory, POS, payment, reporting, database, login, session, CRUD UI, or production authorization.
- Do not add permissions or grant permissions to any role without an approved requirement.
- Preserve default-deny authorization and the Batch 1A.1 compatibility behavior.
- Do not install dependencies or change `tmp/`.

## Review Focus

- A map entry whose key differs from `Outlet.ID` must be rejected by shared outlet validation; add a regression test in the master-data validation package.
- A product referencing an unknown category or unit must be rejected without mutating the fixture catalog; add referential-integrity tests.
- A free-text item reference with no product ID must be valid when its description is non-empty, while an empty reference must fail; add boundary tests.
- Category-specific metadata must not silently become inventory workflow: test only confirmed field requirements for asset number and Dus/Duplek free text.
- Returned slices and nested references must not allow callers to mutate mock state; add copy/immutability tests and an authorization compatibility regression.

---

## Existing Baseline

- `internal/domain/identity.go` defines `domain.Outlet` with stable `ID`, `Code`, `Name`, and `Type` fields and Batch 1A authorization depends on it.
- `internal/service/identity.go` exposes `IdentityService.ListOutlets`; Batch 1B must not duplicate or silently redefine that identity source.
- `internal/service/mock/identity.go` owns simulated outlets used by identity fixtures. The Batch 1B mock must either consume the same outlet catalog through a shared constructor/fixture boundary or document a single shared fixture source; it must not introduce divergent outlet IDs.
- `internal/data/products.go` contains UI-oriented sample rows with category labels, stock, price, and origin mixed together. It remains legacy sample data and must not be used as the master-data contract.
- Requirement Analysis, SRS, company note references, and approved outlet routing master remain `Missing source`.

## Proposed Domain Model

Reuse `domain.Outlet` and add only the following minimal concepts:

- `Category { ID, Code, Name, AssetNumberRequired, FreeTextMetadataRequired }`.
- `Unit { ID, Code, Name }`.
- `Product { ID, Code, Name, CategoryID, DefaultUnitID, Active }`.
- `ItemReference { ProductID *string, FreeText *string }`.

`ItemReference` is an input/reference value, not a transaction record. Exactly one of `ProductID` or non-empty `FreeText` is required after whitespace validation, including when a non-nil pointer contains an empty string. Product references are validated against the master catalog; free text is preserved without creating a product. Operational items in later batches still require a valid category and unit, including free-text items; this batch does not implement operational items.

Category metadata is intentionally limited to confirmed requirements: Aset/Barkas requires an asset number at the later operational-item boundary, while Dus/Duplek requires the free-text bundle-per-kilogram information. Residu/Ex. Property may have an asset number but does not require one. Batch 1B validates the metadata and reference shape only; it does not model asset identity or inventory lifecycle.

## Service Interface Proposal

Create a read-only interface in `internal/service/masterdata.go`:

```go
type MasterDataService interface {
    ListOutlets(ctx context.Context) ([]domain.Outlet, error)
    GetOutlet(ctx context.Context, outletID string) (domain.Outlet, error)
    ListCategories(ctx context.Context) ([]domain.Category, error)
    GetCategory(ctx context.Context, categoryID string) (domain.Category, error)
    ListUnits(ctx context.Context) ([]domain.Unit, error)
    GetUnit(ctx context.Context, unitID string) (domain.Unit, error)
    ListProducts(ctx context.Context) ([]domain.Product, error)
    GetProduct(ctx context.Context, productID string) (domain.Product, error)
}
```

`IdentityService.ListOutlets` remains for identity compatibility. The mock master-data service must source the same simulated outlet records or be constructed from the identity outlet catalog; no production integration or CRUD methods are added.

The shared simulated outlet catalog must be constructed once and passed into both mock services, or exposed by one minimal fixture provider consumed by both. Do not maintain two independent hardcoded outlet maps. Duplicate IDs must be checked while constructing fixture records, before conversion to maps; map validation alone cannot detect records already overwritten by a duplicate key.

## Proposed Fixture Dataset

- Categories: stable fixtures for `barang-dagangan`, `aset-barkas`, `residu-ex-property`, and `dus-duplek`.
- Units: `kg`, `pcs`, `unit`, and `ikat`; no conversion factors.
- Outlets: reuse the simulated `out-mk2`, `out-mk5`, and `out-mk3` records from Batch 1A; do not claim they are the company master.
- Products: a small sanitized catalog with stable product IDs, category IDs, and unit IDs; no prices, stock balances, outlet origins, employee data, or credentials.
- No product fixture is generated from the legacy `POSProducts` rows automatically.

## Implementation Tasks

### Task 1: Master-data domain types and reference validation

**Files:**
- Create: `internal/domain/master_data.go`
- Create: `internal/domain/master_data_test.go`

**Interfaces:**
- Consumes: existing `domain.Outlet` from `internal/domain/identity.go`.
- Produces: `Category`, `Unit`, `Product`, `ItemReference`, and validation functions with stable error categories.

- [ ] Write failing tests for stable IDs, four category fixtures, unit codes, valid product references, valid free-text references, and empty/multiple item references.
- [ ] Run `go test ./internal/domain -run 'TestMaster|TestItemReference' -v` and verify failure before implementation.
- [ ] Implement the minimal types and `ValidateItemReference(reference ItemReference, products map[string]Product) error`; require exactly one non-empty reference source and reject unknown product IDs.
- [ ] Implement `ValidateCategoryMetadata(category Category) error` only for structural metadata consistency; do not add a generic rule engine.
- [ ] Run the focused tests and verify PASS.

### Task 2: Master-data catalog and referential validation

**Files:**
- Create: `internal/validation/master_data.go`
- Create: `internal/validation/master_data_test.go`

**Interfaces:**
- Consumes: domain master-data types and `map[string]domain.Outlet`.
- Produces: `ValidateMasterData(outlets map[string]domain.Outlet, categories map[string]domain.Category, units map[string]domain.Unit, products map[string]domain.Product) error`.

- [ ] Write failing table-driven tests for duplicate/mismatched IDs, duplicate category/unit/product codes, unknown category reference, unknown unit reference, invalid outlet map key/ID, and invalid category metadata.
- [ ] Run `go test ./internal/validation -v` and verify failure.
- [ ] Implement deterministic validation that checks map key equals entity ID, non-empty stable IDs/codes, uniqueness of codes, known references, and allowed category metadata.
- [ ] Run focused tests and verify PASS.
- [ ] Add a regression test proving the catalog validation does not change `authorization.Authorize` behavior for a valid Batch 1A outlet fixture.

### Task 3: Read-only service interface

**Files:**
- Create: `internal/service/masterdata.go`
- Create: `internal/service/masterdata_test.go`

**Interfaces:**
- Consumes: domain master-data types.
- Produces: the `MasterDataService` interface listed above; no CRUD or mutation methods.

- [ ] Add compile-time interface assertions for the mock implementation planned in Task 4.
- [ ] Test that the interface exposes only read operations required by this batch.
- [ ] Run `go test ./internal/service -v` and verify the interface package compiles.

### Task 4: Centralized mock master-data service

**Files:**
- Create: `internal/service/mock/masterdata.go`
- Create: `internal/service/mock/masterdata_test.go`
- Modify: `internal/service/mock/identity.go` only if needed to consume the shared outlet fixture without duplicating outlet definitions.

**Interfaces:**
- Consumes: `service.MasterDataService`, domain types, and the existing simulated outlet IDs.
- Produces: `NewMasterDataService() *MasterDataService`, `GetOutlet`, `ListOutlets`, category/unit/product lookups, and fixture validation.

- [ ] Write failing tests for all list/get operations, missing IDs, deterministic ordering, stable fixture IDs, and no real employee/credential fields.
- [ ] Add tests that mutate returned slices and verify a later lookup is unchanged, including nested `ItemReference`-relevant product data.
- [ ] Run `go test ./internal/service/mock -run 'TestMasterData' -v` and verify failure.
- [ ] Implement centralized in-memory fixtures, sorted list results, not-found errors, and defensive copies; keep outlet records consistent with Batch 1A. Add a minimal shared outlet fixture provider or constructor boundary used by identity and master-data mocks.
- [ ] Run focused tests and `go test ./internal/service/mock -v` and verify PASS.

### Task 5: Cross-package regression and documentation

**Files:**
- Modify: `docs/architecture/frontend-architecture.md`
- Modify: `docs/architecture/outlet-scope.md`
- Modify: `docs/requirements/business-rules.md` only if clarifying implementation status without changing confirmed rules.
- Modify: `docs/progress/development-progress.md`

- [ ] Add documentation stating that `MasterDataService` is read-only, mock-only, and replaceable by a repository/database implementation later.
- [ ] Document that `domain.Outlet` is reused and the simulated outlet catalog is not the company master or routing map.
- [ ] Record legacy `internal/data/products.go` as UI sample data, not the master-data source of truth.
- [ ] Record missing Requirement Analysis, SRS, and company outlet/routing references without inventing content.
- [ ] Run `go test -count=1 ./...` and verify existing identity/authorization tests remain green.
- [ ] Run `go vet ./...`, `go build ./...`, `gofmt -l` for all changed Go files, and `git diff --check`.

## Acceptance Criteria

- Existing Batch 1A and 1A.1 packages compile and all tests remain green.
- There is exactly one reusable `domain.Outlet` type and no divergent outlet IDs in the mock master-data fixture.
- Categories, units, and products have stable IDs and codes with validated references.
- All four confirmed category concepts are represented without a generic rule engine.
- Product master data contains no stock, sale price, mutation value, asset identity, or transaction note fields.
- Both product-backed and free-text item references are supported; empty or ambiguous references are rejected.
- Master-data service operations are read-only and database-replaceable.
- Mock results are deterministic and protected against unintended shared-state mutation.
- No new permissions, role grants, frontend changes, database code, or transaction workflows are introduced.
- Actual company master data and routing remain explicitly marked `Missing source`/`TBD`.

## TDD Scenarios

Implement in Batch 1B: stable IDs, duplicate IDs/codes, unknown references, invalid outlet map key/ID, product/free-text reference boundaries, category metadata boundaries, fixture integrity, defensive-copy behavior, deterministic lists, and authorization compatibility.

Defer to later batches: FIFO, asset identity lifecycle, stock balances, Hold/Pending transitions, pricing, mutation monetary values, outlet routing enforcement, production authorization, and UI workflow tests.

## Authorization Impact

No permission catalog changes are planned. Master-data lookup is not a transaction authority. The existing Batch 1A.1 evaluator remains the authorization boundary for later callers; Batch 1B only verifies outlet model compatibility and does not grant Admin, Superadmin, Management, Supervisor, sender, receiver, or cashier additional access.

## Outstanding Business Decisions

- Actual company outlet master and routing map: **TBD / Missing source**, blocking production mutation routing but not this mock foundation.
- Final master-data management permissions: **TBD**, defer until role/workspace decisions.
- Product code governance and whether codes must be globally unique: **Recommended** globally unique within the mock catalog; business confirmation may refine this before CRUD/master-data administration.
- Product active/archive lifecycle: **Recommended** keep only `Active bool` in the foundation; archive workflow remains deferred.
- Unit conversion rules: **TBD**, no conversion in Batch 1B.

## Blockers and Risks

- Missing approved requirement sources limit production field and outlet-routing certainty.
- Reusing the current mock outlet map requires a shared fixture boundary; duplicating it risks authorization/master-data divergence.
- The legacy POS data shape includes price and stock; accidental reuse would violate master/transaction separation.
- Adding management permissions prematurely could create privilege escalation; keep the service read-only and unassigned to roles.

## Proposed File Summary

Create:

- `internal/domain/master_data.go`
- `internal/domain/master_data_test.go`
- `internal/validation/master_data.go`
- `internal/validation/master_data_test.go`
- `internal/service/masterdata.go`
- `internal/service/masterdata_test.go`
- `internal/service/mock/masterdata.go`
- `internal/service/mock/masterdata_test.go`

Modify only if required by the shared fixture design:

- `internal/service/mock/identity.go`
- `docs/architecture/frontend-architecture.md`
- `docs/architecture/outlet-scope.md`
- `docs/progress/development-progress.md`

Do not modify frontend files, `internal/data/products.go`, authorization behavior, `tmp/`, or Git history during Batch 1B planning.

## Plan Self-Review

- Scope coverage: outlet reuse, categories, units, products, item references, validation, service boundary, mock fixtures, tests, authorization compatibility, documentation, and missing sources are covered by Tasks 1–5.
- Type consistency: all later tasks consume the domain types and service interface defined earlier; the mock implements the exact read-only interface.
- Review focus: each of the five high-risk input classes has a named test location and expected boundary behavior.
- Proportion: the plan defines interfaces, files, tests, and acceptance criteria without implementing domain bodies or future transaction workflows.
