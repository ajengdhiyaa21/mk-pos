# Production Development Progress

## MVP-0C — Transition

Status: transition completed; ready for MVP-1A approval.

- Preservation commit: `b476e5574978d30de7553f3aa174141c127996c8`.
- Production branch: `production/mvp`.
- Prototype branch remains `prototype/main-preserved`.
- P4A-C2 is preserved but not accepted.
- Prototype metric remains historical: 50%.
- Node baseline at transition: 56/56 PASS.
- Go test, vet, build, and diff checks passed before preservation commit.
- `.superpowers/` remains a local untracked execution ledger and is excluded from project commits.

## MVP-1A status

Source implementation completed for database infrastructure; database provisioning and integration verification remain blocked by the local MariaDB environment.

- Historical target: MariaDB 10.4.32 at `127.0.0.1:3306`; current XAMPP instance is not healthy and no listener/process was present during the latest audit.
- Existing XAMPP data contains a `mk_pos_dev` directory, but it is not treated as a verified database and will not be used as a recovery/development target.
- Recovery copy on port 3307 is explicitly excluded pending integrity/privilege verification.
- No isolated clean instance is currently available on port 3308 or another local port.
- Driver: `github.com/go-sql-driver/mysql` v1.8.1.
- Added configuration validation, redacted connection handling, pool lifecycle, explicit transactions, migration discovery/identity guard, and `/healthz`/`/readyz`.
- Normal startup fails closed when required database configuration or connectivity is unavailable.
- Explicit `DB_OPTIONAL_DEVELOPMENT=true` is local-only and keeps readiness unavailable; it is not a production fallback.
- No provisioning, migration execution, database creation, or use of another application database was performed.
- Batch 1B and MVP-2 have not started.
- `cmd/migrate` now provides the explicit migration entry point and uses separate `DB_MIGRATOR_USER`/`DB_MIGRATOR_PASSWORD` variables.
- Database integration tests remain blocked pending an owner-approved clean MariaDB instance, dedicated data directory, provisioning, and non-logged application/migration credentials.
- MVP-1B preparation is limited to design review; no identity/outlet implementation may start before MVP-1A acceptance.

## Clean isolated database audit — 2026-12-17

- Owner-approved target: standalone MariaDB 10.11 LTS, dedicated server/data directories on `D:\MariaDB-MKPOS`, port `3308`.
- Repository preflight remains on `production/mvp` at `b476e5574978d30de7553f3aa174141c127996c8`; no source or database changes were made during this audit.
- `D:` exists with approximately 399 GB free; target directories do not yet exist.
- No listener was found on ports 3306, 3307, or 3308 and no MariaDB service was detected.
- No standalone MariaDB distribution, Docker, or package manager command suitable for installation was verified locally.
- Installation, service creation, data-directory initialization, provisioning, and migration execution are blocked pending owner-executed installer/admin actions.
- MariaDB official documentation supports a Windows ZIP installation for isolated/custom data directories; the official download/documentation source must be used and checksum verified before installation.

## XAMPP database recheck — 2026-12-17

- Owner reports the XAMPP MariaDB repair completed.
- Targeted local observation found `c:\xampp\mysql\bin\mysqld.exe` running with `c:\xampp\mysql\bin\my.ini`.
- No TCP listener was observed on port 3306 and no connection was associated with the process at audit time.
- Database authentication, `mysql.db`/`mysql.global_priv`, `mk_pos_dev`, application account, and migration account therefore remain unverified.
- Provisioning and migration are blocked until the owner confirms the server is listening and performs root-password-prompt SQL verification.

## Owner targeted preflight — 2026-12-17

- Owner verified TCP connectivity to `127.0.0.1:3306`.
- Owner verified MariaDB `10.4.32-MariaDB`, hostname `DESKTOP-MQUOG1I`, and data directory `C:\\xampp\\mysql\\data\\`.
- Owner verified database `mk_pos_dev` exists.
- Query found no `mk_pos_app` or `mk_pos_migrator` rows in `mysql.global_priv`.
- `mysql.db`/`mysql.global_priv` integrity checks and account provisioning remain pending owner-local SQL execution.

## Owner provisioning evidence — 2026-12-17

- Owner verified MariaDB 10.4.32 on `127.0.0.1:3306`.
- Owner verified `mk_pos_dev`, `utf8mb4`, and `utf8mb4_unicode_ci`.
- Owner created and granted `mk_pos_app` and `mk_pos_migrator`; passwords are not recorded.
- Owner reported `mysql.db` and `mysql.global_priv` checks as OK.
- Actual account authentication, migration execution, rerun, privilege-boundary tests, and `/readyz` against the database remain pending because credentials are not available to the Codex process.

## Local development password adjustment — 2026-12-17

- Configuration now permits empty application/migrator passwords only for `APP_ENV=development` with `DB_HOST=127.0.0.1`.
- Production and non-local development hosts remain password-required.
- Offline fallback remains disabled; connection failure still fails closed.
- TDD evidence: new local/production/non-local password tests failed before the change and passed after the minimal change.
- Full Go tests, vet, build, Node suite (56/56), and diff check pass.
- Actual database integration remains pending owner-local account password adjustment and verification.

## MVP-1A actual integration evidence — 2026-12-17

- TCP authentication: PASS for `mk_pos_app` and `mk_pos_migrator` against `mk_pos_dev`.
- Database identity: PASS (`mk_pos_dev`, MariaDB 10.4.32).
- Grants: PASS; application account has DML only, migrator has required migration DDL.
- Migration execution: PASS twice; one tracking row, no duplicate migration record.
- Foundation tables: PASS; InnoDB and `utf8mb4_unicode_ci`.
- Transaction verification: PASS using controlled insert/commit, cleanup, and insert/rollback on the foundation metadata table; no residue remained.
- Runtime: PASS from this workspace on `:18085`; `/healthz` and `/readyz` returned HTTP 200 with empty bodies.
- Unit/regression verification: Go test/vet/build PASS; Node 56/56 PASS; diff check PASS.
- Application account temporary-table DDL attempt was rejected as expected; this confirms the intended privilege boundary.

## MVP-1A-R1 remediation status — 2026-12-17

- R1.1 Explicit `APP_ENV`: PASS in unit tests; missing/unknown values fail closed.
- R1.2 Approved database target: PASS in configuration and migration entrypoint; local development target is independently approved as `mk_pos_dev`.
- R1.3 Migration serialization: PASS for bounded concurrent rerun verification. Two runners completed concurrently; migration history remained one record, and failure-path lock reacquisition/release passed on `mk_pos_test`.
- R1.4 TLS: PASS for non-local configuration requirements and verified CA/server-name wiring; remote TLS integration is DEFERRED to production readiness because remote infrastructure is unavailable.
- R1.5 Offline restriction: PASS in unit tests; only explicit development loopback is allowed.
- R1.6 Migration checksum: PASS after owner reprovisioning. The single `000001_foundation` record retains the verified SHA-256 checksum across sequential and concurrent reruns.
- Security scan: DEFERRED; Codex Security launcher could not start because Python was unavailable and owner declined installation. This is not a scan PASS.
- Independent R1 reviewer: one bounded review completed with findings; findings were addressed or documented below.
- Account incident: disappearance of both MK POS accounts has UNKNOWN ROOT CAUSE. Owner reprovisioned them and verified TCP authentication and grants. Restart persistence verification is DEFERRED by owner decision and is not an additional acceptance blocker.
- Isolated partial-failure verification: PASS. A real fixture DDL executed on `mk_pos_test`, the completion hook failed, durable `pending` state remained, a fresh runner rejected unsafe retry, and an independent connection reacquired/released the advisory lock after failure. The fixture migration record was cleaned and the owner completed fixture-table cleanup.
- Operator recovery continuation: PASS in isolated integration test. Schema and checksum were inspected before explicit state recovery; the runner then continued safely without duplicate tracking or repeated DDL. The latest verification created a unique fixture table and requires one final owner cleanup.
- Independent review: NOT VERIFIED; bounded reviewer attempt timed out. This remains a review-process limitation, not an unreported approval.
- Final closure policy: MVP-1A technical verification is complete; independent approval is intentionally deferred to the MVP-1C milestone. This is not recorded as an independent-review PASS.
- Opt-in integration command: set `MVP1A_DB_INTEGRATION=true`, `APP_ENV=development`, loopback `DB_HOST=127.0.0.1`, `DB_APPROVED_NAME=mk_pos_test`, and `DB_USER=mk_pos_test_migrator`, then run `go test ./internal/db/migrations -run 'TestActualPartialFailureLeavesDurablePendingState|TestConcurrentRunnersSerializeOnIsolatedDatabase' -count=1 -v`. The tests fail closed if the target is not exactly `mk_pos_test`; they require provisioned empty-password test credentials and owner cleanup of the generated fixture table afterward. Run only for milestone-end integration verification, not every unit-test cycle.
- Owner accepted MVP-1A with limitations on 2026-12-18. Independent approval remains deferred to MVP-1C; Codex Security scan remains deferred; remote TLS integration remains deferred to production readiness; account restart persistence remains deferred; previous account disappearance remains UNKNOWN ROOT CAUSE.
- Preservation commit: `35e15398be6f06d6c06a894edc591e714012be40` (`feat: establish production database and backend foundation`). Unrelated `access-denied.html` and `.superpowers/` remain outside that commit.
- MVP-1B implementation started without a commit: additive identity/outlet migration, pure identity models/default-deny permission evaluation, and outlet-scoped SQL repository boundary. Login/session/authentication and frontend changes remain out of scope.

## MVP-1B focused remediation — 2026-12-18

- HIGH-01 resolved: the original multi-statement migration was replaced by six single-statement migrations `000002`–`000007`; no MultiStatements option was enabled.
- MEDIUM-01 resolved: inactive outlet status is loaded and enforced by default-deny permission evaluation.
- MEDIUM-02 resolved: scoped identity and permissions are loaded through one repeatable-read transaction, including outlet status.
- MEDIUM-03 resolved for the current foundation scope: repository create/lookup and relationship persistence methods exist; isolated opt-in integration verified create, relation loading, outlet mismatch denial, inactive outlet denial, and cleanup.
- Isolated database `mk_pos_test` migration execution: PASS; versions 1–7 applied once and safe rerun completed without duplicate tracking.
- Isolated identity repository integration: PASS; test records were removed and zero test users/outlets remained afterward.
- MVP-1B remains uncommitted and not owner-accepted. Independent approval remains deferred to MVP-1C.
- Owner accepted MVP-1B with limitations on 2026-12-18 and approved commit `9b6cb30` (`feat: establish identity outlet and permission foundation`).
- Controlled `mk_pos_dev` migration PASS: versions 000002–000007 applied through the migration entrypoint; the second execution was a safe rerun with no duplicate tracking records.
- MVP-1C focused constraint integration PASS on `mk_pos_test`: duplicate outlet code and unknown outlet foreign-key writes were rejected; fixtures were cleaned.
- Remaining MVP-1C gap: concurrent identity change behavior has source-level repeatable-read protection but no dedicated concurrent integration test yet. Independent approval remains deferred to MVP-1C.
- Repository update operations are now implemented and exercised against `mk_pos_test`; update persistence is PASS. Concurrent identity consistency remains NOT VERIFIED as a dedicated race scenario.
- MVP-1C dedicated concurrent identity test: PASS on `mk_pos_test`. A writer held an outlet deactivation uncommitted; repository reader observed one pre-commit snapshot, then a subsequent lookup observed the committed inactive outlet and denied permission. Outlet mismatch denial and fixture cleanup also passed.
- Consolidated independent review: NOT VERIFIED; bounded reviewer execution did not return a result. No independent approval is claimed.
- Owner accepted MVP-1C with limitations on 2026-12-18. Independent review for MVP-1A, MVP-1B, and MVP-1C is deferred to MVP-2C and remains NOT VERIFIED.
- MVP-1C mandatory technical verification is PASS: migration versions 1–7 on `mk_pos_dev`, dedicated concurrent identity consistency test, fixture cleanup, and final Go/Node regression.
- Deferred risks remain: Codex Security scan, remote TLS integration, account restart persistence, and UNKNOWN ROOT CAUSE for the previous account disappearance.

## MVP-2 roadmap transition — 2026-12-18

- MVP-2A: Authentication & Session.
- MVP-2B: Authorization & Frontend Integration.
- MVP-2C: Combined Verification & Acceptance; independent review is mandatory before MVP-3.

## MVP-1B owner acceptance and MVP-1C verification — 2026-12-18

- Owner accepted MVP-1B with limitations and authorized local checkpoint commit.
- Evidence accepted: migrations 1–7 on `mk_pos_test`, safe rerun, repository create/read, multi-role loading, outlet isolation, inactive outlet rejection, cleanup, Go and Node regression.
- Verification gaps carried into MVP-1C: repository update operations, actual FK/unique rejection, concurrent identity consistency, and independent approvals for MVP-1A/MVP-1B.
