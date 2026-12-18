# MVP-1 Database and Backend Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. This plan is documentation only until separately approved.

**Goal:** Establish the MySQL/MariaDB-compatible database and identity foundation required for production-first MK POS development.

**Architecture:** Keep Go/Gin as the HTTP boundary and add a small SQL-backed infrastructure layer with explicit configuration, connection pooling, migrations, repositories, and transaction helpers. Use development-only fixtures for identity/outlet data until the official master is supplied; never treat prototype fixtures as production data.

**Tech Stack:** Go 1.22, Gin 1.10, `database/sql`, MySQL/MariaDB-compatible driver selected during Batch 1A, SQL migrations, Node/Go regression tests.

**Spec:** `docs/production/architecture.md`

## Global Constraints

- Database: MySQL / MariaDB.
- Real authentication and server-side permission/outlet scope are production requirements.
- Preserve main-preserved visual design.
- Do not implement the full transaction schema in MVP-1.
- Do not add ORM/framework/dependency without a documented need and approval.
- Do not use production credentials or the POP One database.
- Do not implement inventory, FIFO, stock deduction, pricing, or POS linkage in MVP-1.

## Review Focus

- Missing or malformed configuration must fail before serving protected traffic; test startup validation.
- Database outage must produce readiness failure without leaking credentials; test unavailable connection behavior.
- Migration reruns must be safe and ordered; test empty database and repeat execution.
- User-role and role-permission uniqueness must prevent duplicate authorization; test constraint failures.
- A user must have one assigned outlet while retaining multiple roles; test foreign keys and relation invariants.

---

### Batch 1A: Database Infrastructure

**Files:**

- Create: `internal/config/config.go`
- Create: `internal/db/mysql.go`
- Create: `internal/db/health.go`
- Create: `internal/db/migrations/000001_foundation.sql`
- Create: `internal/db/migrations/runner.go`
- Modify: `cmd/server/main.go`
- Modify: `go.mod`, `go.sum` only after driver approval
- Test: `internal/config/config_test.go`, `internal/db/mysql_test.go`, `internal/db/migrations/runner_test.go`

**Interfaces:**

- `LoadConfig(getenv func(string) string) (Config, error)` validates non-secret configuration.
- `OpenMySQL(cfg Config) (*sql.DB, error)` configures pool limits and ping timeout.
- `CheckReadiness(ctx context.Context, db *sql.DB) error` reports database readiness without exposing credentials.
- Migration runner applies ordered embedded SQL migrations and records applied versions.

- [x] Write failing tests for missing configuration, invalid port, unavailable database, pool configuration, and readiness failure.
- [x] Run focused tests and verify the expected package failure before implementation.
- [x] Select `github.com/go-sql-driver/mysql` v1.8.1 for Go 1.22/MariaDB 10.4 compatibility.
- [x] Implement configuration and connection lifecycle without logging passwords or full DSNs.
- [x] Implement explicit migration discovery/identity guard; normal startup does not execute migrations.
- [x] Add health/readiness behavior and startup failure handling.
- [x] Run focused/full Go tests, `go vet`, `go build`, Node regression tests, and diff checks.

**Acceptance:** configuration validation, connection lifecycle, readiness behavior, and migration ordering are tested; no database is created or migrated without a separate implementation approval.

**Owner input received:** development target `127.0.0.1:3306`, `mk_pos_dev`, MariaDB 10.4.32. Dedicated credentials and authorization are still required before integration execution.

### Batch 1B: Identity and Outlet Foundation

**Files:**

- Create: `internal/identity/models.go`
- Create: `internal/identity/repository.go`
- Create: `internal/identity/repository_mysql.go`
- Create: `internal/db/migrations/000002_identity_outlet.sql`
- Create: `internal/identity/fixtures_dev.go`
- Test: `internal/identity/repository_mysql_test.go`, `internal/identity/fixtures_dev_test.go`

**Interfaces:**

- `UserRepository` reads active users and their assigned outlet.
- `RoleRepository` reads roles and effective permissions.
- `IdentityRepository` resolves a server-trusted identity and its role union.
- Development fixtures are explicitly marked development-only and are not production seed data.

- [ ] Write failing integration tests for outlet foreign keys, unique usernames/codes, one outlet assignment, multiple roles, role-permission union, active/inactive records, and default-deny missing relations.
- [ ] Run tests against an isolated disposable development database only.
- [ ] Implement tables and repositories using parameterized SQL.
- [ ] Add constraints for unique identities, role relations, permissions, and outlet assignments.
- [ ] Verify no official outlet master or routing is invented.

**Acceptance:** server can resolve a user, assigned outlet, roles, and effective permissions from database state; invalid or inactive identities fail closed.

**Owner input:** official outlet master, role catalog, permission ownership, and account administration policy.

### Batch 1C: Foundation Verification

**Files:**

- Modify: `internal/router/router.go` for health/readiness endpoints only
- Create: `internal/db/integration_test.go`
- Create: `docs/production/database.md`
- Test: migration, rollback, unavailable database, foreign-key, uniqueness, and readiness integration tests

**Interfaces:**

- `/healthz` reports process health.
- `/readyz` reports database readiness without authorization data.

- [ ] Verify migration from an empty database and a repeated migration run.
- [ ] Verify transaction rollback leaves no partial identity foundation data.
- [ ] Verify database unavailability and malformed configuration behavior.
- [ ] Run prototype regression tests to ensure visual/static behavior is unchanged.
- [ ] Review changed files and stop for owner approval before MVP-2.

**Acceptance:** MVP-1 foundation is reproducible, tested, and documented; no authentication or transaction feature is silently started beyond the approved foundation scope.

## Stop condition

Stop after Batch 1C verification. Do not start MVP-2 until the owner accepts the MVP-1 evidence and confirms the production database/version and development environment.
