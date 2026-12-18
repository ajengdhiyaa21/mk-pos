# Production Acceptance Criteria

## Cross-cutting

- All protected operations enforce server-side authentication.
- Authorization is default-deny and outlet-scoped.
- Multi-role permissions are evaluated server-side.
- Database writes use explicit transaction boundaries.
- Failed operations do not report success or leave partial data.
- Duplicate submissions and concurrent numbering are tested.
- Monetary calculations are deterministic and persisted appropriately.
- Audit events exist for security-sensitive and transaction lifecycle actions.
- Backup and restore are rehearsed before deployment.

## Visual preservation

The approved main-preserved header, sidebar, typography, colors, spacing, and component language remain the visual source of truth. Production backend work must not require a global redesign.

## MVP-1 gate

- MySQL/MariaDB configuration contract documented.
- Connection pool and health/readiness checks verified.
- Migrations run from an empty development database.
- Outlet/user/role/permission schema constraints are verified.
- Repository integration tests cover unavailable database and rollback behavior.
- No production credentials are stored in source or committed files.
- Local development may use empty `mk_pos_app` and `mk_pos_migrator` passwords only with `APP_ENV=development` and `DB_HOST=127.0.0.1`; production and non-local environments must reject empty passwords.
- Empty-password development mode must still require a live database connection and must not activate offline fallback.
- `APP_ENV` is explicit and unknown/missing values fail closed.
- Migration target is independently approved and cannot be selected by `DB_NAME` alone.
- Migration execution is serialized with a bounded advisory lock.
- Non-local database configuration requires verified TLS CA and server name.
- Migration history checksum enforcement is implemented with an additive nullable `checksum CHAR(64)` column, verified SHA-256 backfill for `000001_foundation`, and fail-closed version/name/checksum validation.
- R1 status: concurrent migration serialization, lock release, actual partial-failure injection, and explicit recovery continuation PASS; security scan DEFERRED because Python is unavailable; remote TLS integration DEFERRED until production infrastructure exists; account-loss root cause UNKNOWN and restart persistence DEFERRED by owner decision.
- Isolated partial-failure control: PASS for real DDL, durable `pending` detection, unsafe automatic retry prevention, and failure-path advisory lock reacquisition on `mk_pos_test`; latest fixture cleanup is pending one owner/admin action.
- Operator recovery continuation: PASS after schema/checksum inspection and explicit recovery; no duplicate record or repeated DDL observed.
- Independent review: NOT VERIFIED because the bounded reviewer attempt timed out.
- Development policy: feature/milestone delivery with proportional risk-based testing; independent approval for MVP-1A is deferred to MVP-1C and is not treated as PASS.

## MVP-1B foundation criteria

- One required outlet assignment per user; no outlet switcher.
- Multiple roles per user and multiple permissions per role use unique junction relations.
- Server-side permission evaluation is default-deny; inactive records and unknown permissions deny.
- Scoped repository reads require the assigned outlet.
- Official outlet/role masters remain pending; fixtures are development-only and opt-in.

MVP-1B owner acceptance: ACCEPTED WITH LIMITATIONS on 2026-12-18. The following remain MVP-1C verification gaps and are not PASS: repository update operations, actual FK/unique constraint rejection, concurrent identity consistency, and independent approval.

MVP-1C focused evidence: repository update persistence, duplicate outlet rejection, and invalid outlet foreign-key rejection were verified on `mk_pos_test`; controlled migration 000002–000007 application and safe rerun on `mk_pos_dev` passed. Concurrent identity consistency remains NOT VERIFIED as a dedicated integration scenario; the repository uses a repeatable-read transaction as its implementation control.

MVP-1C concurrent identity scenario is now PASS on `mk_pos_test`: deterministic uncommitted writer change, consistent reader snapshot, post-commit state visibility, inactive-outlet denial, and outlet mismatch denial. Consolidated independent review remains NOT VERIFIED because the bounded reviewer did not return a result.

MVP-1C owner acceptance: ACCEPTED WITH LIMITATIONS on 2026-12-18. Independent approval is deferred to MVP-2C and is not recorded as PASS.

## MVP-1A verification record

- Real MariaDB connection and database identity: PASS.
- Application/migrator authentication and grants: PASS.
- Explicit migration and safe rerun: PASS.
- InnoDB foundation tables and migration tracking: PASS.
- Transaction commit/rollback verification: PASS.
- `/healthz` and `/readyz` with live database: PASS.
- Automated Go and Node regression: PASS.
- Development limitation: XAMPP MariaDB 10.4.32 with empty local passwords; not a production configuration.
