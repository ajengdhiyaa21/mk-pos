# MVP-1B Identity & Outlet Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the additive, database-backed outlet and identity foundation with server-side default-deny permission evaluation, without implementing MVP-2 authentication/session flows.

**Architecture:** Add one forward-only migration for outlets, users, roles, permissions, and their two many-to-many relations. Keep pure identity/permission rules in a small domain package and use `database/sql` repositories for scoped reads and writes. Development fixtures are explicit test/development data only and are never loaded by normal production startup.

**Tech Stack:** Go 1.22, `database/sql`, MariaDB/MySQL, existing Gin application, existing migration runner, Go standard-library tests.

**Spec:** `docs/production/roadmap.md`, `docs/production/architecture.md`, `docs/prototype/permission-matrix.md`, `docs/prototype/outlet-scope.md`, and the owner MVP-1B request.

## Global Constraints

- Use an additive migration; do not modify `000001_foundation` or existing migration history.
- One user has exactly one assigned outlet through a required foreign key; no outlet switcher is implemented.
- A user may have multiple roles through a unique junction table.
- Permission evaluation is server-side and default-deny; inactive identities and unknown permissions deny access.
- Do not implement login, sessions, password authentication, or complete MVP-2 authorization flow.
- Do not change frontend/UI, Mutation, POS, business rules, or production master claims.
- Use `database/sql` and existing dependencies; do not add an ORM or unrelated dependency.
- Official outlet and role masters are not yet approved; fixtures must be explicitly labeled development-only.
- Integration tests must target the isolated test database and must not write to `mk_pos_dev`.

## Review Focus

- A user cannot be assigned a second outlet: schema and repository tests cover the required single `outlet_id` invariant.
- Inactive user, role, or permission cannot grant access: domain and repository tests cover default-deny evaluation.
- Duplicate user-role and role-permission links cannot be inserted: composite unique/primary keys and tests cover constraint failures.
- Cross-outlet identity reads are scoped: repository tests require an outlet predicate and reject mismatched outlet access.
- Development fixtures cannot become production seed data: fixture tests/documentation verify explicit opt-in and no startup loading.

### Task 1: Add the Identity and Outlet Schema

**Files:**
- Create: `internal/db/migrations/000002_identity_outlet.sql`
- Test: `internal/db/migrations/identity_outlet_schema_test.go`

**Interfaces:**
- Consumes: existing migration runner and `000001_foundation` tracking conventions.
- Produces: tables `mk_pos_outlets`, `mk_pos_users`, `mk_pos_roles`, `mk_pos_permissions`, `mk_pos_user_roles`, and `mk_pos_role_permissions` with stable foreign keys and uniqueness constraints.

- [ ] **Step 1: Write failing migration/schema tests** asserting table names, required columns, one required `outlet_id`, active flags, composite keys, and foreign-key relationships.
- [ ] **Step 2: Run `go test ./internal/db/migrations -run IdentityOutlet -count=1` and verify RED** because migration 000002 does not yet exist.
- [ ] **Step 3: Implement the additive migration** with InnoDB, `utf8mb4_unicode_ci`, UTC-compatible timestamps, unique outlet/identity/role/permission codes, required user outlet assignment, and `ON DELETE RESTRICT` for ownership relationships.
- [ ] **Step 4: Run the focused tests and verify GREEN**; ensure no change is made to 000001.

### Task 2: Define Identity and Permission Domain Rules

**Files:**
- Create: `internal/identity/model.go`
- Create: `internal/identity/permission.go`
- Test: `internal/identity/permission_test.go`

**Interfaces:**
- Consumes: persisted identity fields and permission codes from Task 1.
- Produces: `User`, `Outlet`, `Role`, `Permission`, `UserRole`, `RolePermission`, and `HasPermission(user User, permissionCode string) bool`.

- [ ] **Step 1: Write failing pure tests** for explicit permission success, unknown permission denial, inactive user/role/permission denial, multiple-role union, and empty relations default-deny.
- [ ] **Step 2: Run `go test ./internal/identity -count=1` and verify RED**.
- [ ] **Step 3: Implement the minimal pure evaluator** with no HTML, handler, session, or frontend dependency; role and permission codes are matched exactly.
- [ ] **Step 4: Run the focused domain tests and verify GREEN**.

### Task 3: Implement Database-Backed Outlet and Identity Repositories

**Files:**
- Create: `internal/identity/repository.go`
- Create: `internal/identity/mysql_repository.go`
- Test: `internal/identity/mysql_repository_test.go`

**Interfaces:**
- Consumes: `db.WithTransaction`, Task 1 schema, and Task 2 domain types.
- Produces: repository methods for outlet lookup, user lookup by ID/outlet, role/permission relation loading, and transactional creation/update of foundation records.

- [ ] **Step 1: Write failing repository contract tests** for create/read, duplicate codes, one-outlet assignment, multiple roles, inactive records, outlet-mismatch reads, and relation deletion protection.
- [ ] **Step 2: Run the focused repository tests and verify RED**; integration tests are gated and must fail closed when `MVP1B_DB_INTEGRATION` is absent or target is not `mk_pos_test`.
- [ ] **Step 3: Implement parameterized SQL repositories** with explicit outlet predicates for scoped reads, no dynamic identifiers from user input, and transaction use for multi-row relationship writes.
- [ ] **Step 4: Run pure and gated tests; verify GREEN** for all runnable tests and clear NOT RUN status for unconfigured integration tests.

### Task 4: Add Explicit Development-Only Fixtures

**Files:**
- Create: `internal/identity/fixtures.go`
- Test: `internal/identity/fixtures_test.go`
- Modify: `docs/production/database.md`

**Interfaces:**
- Consumes: repository interfaces from Task 3.
- Produces: an explicit `LoadDevelopmentFixtures(ctx, repo) error` helper that is never called by server startup or migrations.

- [ ] **Step 1: Write failing tests** proving fixture loading is explicit, labels data as development-only, is idempotent, and cannot run for a production environment.
- [ ] **Step 2: Run focused fixture tests and verify RED**.
- [ ] **Step 3: Implement minimal fixture loading** using non-official sample outlets/roles/permissions and an explicit environment guard; do not insert fixture data in SQL migrations.
- [ ] **Step 4: Run fixture tests and verify GREEN**, then document the exact opt-in command and production prohibition.

### Task 5: Integration Verification and Documentation

**Files:**
- Test: `internal/identity/integration_test.go`
- Modify: `docs/production/roadmap.md`
- Modify: `docs/production/progress.md`
- Modify: `docs/production/acceptance-criteria.md`
- Modify: `docs/production/open-decisions.md`

**Interfaces:**
- Consumes: Tasks 1–4 and existing migration/connection configuration.
- Produces: reproducible opt-in verification for schema constraints, outlet scope, default-deny permission behavior, rollback, and isolated test targeting.

- [ ] **Step 1: Add gated integration tests** requiring `MVP1B_DB_INTEGRATION=true`, `DB_NAME=mk_pos_test`, `DB_APPROVED_NAME=mk_pos_test`, and the test migrator account; abort before writes on any mismatch.
- [ ] **Step 2: Run focused integration tests with the approved isolated environment** and record PASS/NOT RUN separately from unit tests; do not use `mk_pos_dev`.
- [ ] **Step 3: Run `go test -count=1 ./...`, `go vet ./...`, `go build ./...`, Node tests, and `git diff --check`**; resolve only MVP-1B regressions.
- [ ] **Step 4: Update production docs** with schema, relation rules, fixture policy, exact integration prerequisites, and the fact that official masters and MVP-2 authentication remain pending.
- [ ] **Step 5: Perform focused local review** against the five review-focus risks and leave MVP-1B uncommitted for owner review.

## Self-Review Checklist

- [ ] No applied migration was modified.
- [ ] No login/session/authentication flow was added.
- [ ] No UI, Mutation, or POS files were changed.
- [ ] Single outlet assignment and multi-role support are enforced by schema.
- [ ] Default-deny and inactive-record behavior are covered by pure tests.
- [ ] Integration tests are isolated and opt-in.
- [ ] No official outlet/role master is claimed.
- [ ] MVP-1A unrelated changes remain uncommitted only where previously preserved.
