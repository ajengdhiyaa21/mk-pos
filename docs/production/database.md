# MVP-1A Database Infrastructure

## Approved development target

- Engine: MariaDB 10.4.32 Win64 (owner-provided local target; connection verification is still required).
- Database: `mk_pos_dev`.
- Host/port: `127.0.0.1:3306`.
- Driver: `github.com/go-sql-driver/mysql` v1.8.1 through `database/sql`.
- Storage: InnoDB, `utf8mb4`, `utf8mb4_unicode_ci`.
- Database timezone: UTC.
- Operational display timezone: Asia/Jakarta.

MariaDB 10.4 is an end-of-life compatibility target and is not recommended as the new foundation. The owner-approved clean target is MariaDB 10.11 LTS on a standalone Windows installation. MariaDB documents ZIP installation for custom data directories and service setup; use the official download and documentation paths only. [Windows ZIP installation](https://mariadb.com/docs/server/server-management/install-and-upgrade-mariadb/installing-mariadb/binary-packages/installing-mariadb-windows-zip-packages) The application uses standard `database/sql` and the MySQL-compatible driver, but SQL/version compatibility must still be tested against the chosen engine.

## Environment contract

Required for normal application startup:

`APP_ENV`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`.

Optional pool/timeouts use the names in `internal/config/config.go`: `DB_MAX_OPEN_CONNS`, `DB_MAX_IDLE_CONNS`, `DB_CONN_MAX_LIFETIME`, `DB_CONN_MAX_IDLE_TIME`, `DB_CONNECT_TIMEOUT`, `DB_READ_TIMEOUT`, `DB_WRITE_TIMEOUT`, `DB_TIMEZONE`, and `APP_TIMEZONE`.

`DB_OPTIONAL_DEVELOPMENT=true` is an explicit local-only compatibility mode. It is rejected in production, does not use mock persistence, and leaves `/readyz` unavailable.

For local development only, an empty `DB_PASSWORD` or `DB_MIGRATOR_PASSWORD` is permitted when `APP_ENV=development` and `DB_HOST=127.0.0.1`. Production and non-local hosts require non-empty passwords. This does not enable offline fallback; the application still fails closed when the database connection is unavailable.

Never commit credentials, `.env` files, full DSNs, or connection errors containing secrets.

## Accounts and provisioning

Use a dedicated database `mk_pos_dev`, application account `mk_pos_app`, and migration account `mk_pos_migrator`. Do not use root or POP One credentials. Provisioning must be performed by an authorized owner against the dedicated target only; it is not executed by MVP-1A.

Recommended review-only SQL is in `database-provisioning.sql.example`. Replace placeholders outside Git and apply only after target identity and administrative authorization are confirmed. The application account must not receive global or unnecessary DDL privileges; the migration account is limited to the dedicated database.

## Lifecycle and operations

`OpenMySQL` configures pool limits, timeouts, UTC parsing, pings with context, and closes on failed startup. Normal application startup does not run migrations. `go run ./cmd/migrate` is the explicit migration command; it reads `DB_MIGRATOR_USER` and `DB_MIGRATOR_PASSWORD`, validates `SELECT DATABASE()` against the expected dedicated name, then applies ordered migrations.

Migration execution uses a bounded MariaDB session advisory lock on a dedicated connection. The lock is released on success and failure. DDL is not assumed to be transactionally rollbackable. The owner-approved additive checksum strategy is implemented: the legacy tracking table is upgraded in place with nullable `checksum CHAR(64)`, the existing `000001_foundation` record is backfilled only after its name and live foundation schema are verified, and future reruns validate version, name, and SHA-256 checksum before skipping a migration. A checksum mismatch, missing unverifiable checksum, or history-name mismatch fails closed. The backfill provenance is the unchanged embedded migration source previously executed successfully in this workspace plus the live InnoDB/utf8mb4 foundation schema check; no history was deleted or reset.

R1 verification: after owner reprovisioning, both MK POS accounts authenticated over TCP with the approved local empty-password development configuration. Two concurrent migration runners completed successfully; the tracking table retained one record and the checksum remained unchanged. The historical disappearance of both accounts has UNKNOWN ROOT CAUSE. Restart persistence is DEFERRED by owner decision. Remote TLS integration is deferred to production readiness.

Isolated verification on `mk_pos_test` is now available. Migration tracking has an additive `state` column with `pending` and `applied` states. A test-only fixture migration executed real DDL, then a test-only hook failed before completion. The runner returned failure, left durable `pending` state, rejected a new-run retry, and a new connection reacquired/released the advisory lock after failure. Schema and checksum were inspected, state was explicitly recovered, and a subsequent runner continued without duplicate tracking or repeated DDL. The fixture migration record was removed; the latest unique fixture table requires one final owner cleanup. The recovery policy is inspect schema and history, then perform explicit operator recovery; no automatic rollback or retry is performed.

`/healthz` reports process liveness. `/readyz` reports database readiness and never exposes credentials or internal errors. Migration execution, database provisioning, and destructive recovery remain separate owner-authorized operations.

## Verification status

Owner and Codex have verified TCP connectivity to `127.0.0.1:3306`, MariaDB `10.4.32-MariaDB`, database identity `mk_pos_dev`, `utf8mb4`/`utf8mb4_unicode_ci`, account creation, grants, and `mysql.db`/`mysql.global_priv` checks. Passwords are intentionally not recorded. Both migrations and safe rerun passed; application runtime and readiness passed against the real database. The XAMPP 10.4.32 environment remains development-only and is not a production version recommendation.

## MVP-1B identity/outlet schema

Migrations `000002_outlets.sql` through `000007_role_permissions.sql` are additive single-statement migrations in dependency order. They create `mk_pos_outlets`, `mk_pos_users`, `mk_pos_roles`, `mk_pos_permissions`, `mk_pos_user_roles`, and `mk_pos_role_permissions`. A user has one required `outlet_id`; multiple roles and role permissions use composite-key junction tables. No login, session, password, or official master data is created by these migrations. The identity repository loads user, outlet status, roles, and permissions in one repeatable-read transaction and requires an outlet ID for scoped reads. The pure evaluator is default-deny for inactive users, outlets, roles, permissions, and unknown codes. Integration tests are opt-in and target `mk_pos_test`; normal startup never loads fixtures.

MVP-1B was owner-accepted with limitations on 2026-12-18. MVP-1C must verify repository updates, actual relational constraint rejection, and concurrent identity consistency before independent approval is considered.
