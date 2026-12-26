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
- MVP-2A implementation started: password/session/CSRF primitives and additive credential/session schema are being prepared. Password policy remains pending; account provisioning and password-setting flow are intentionally not activated.
- MVP-2A owner password policy is now approved: minimum 8 Unicode characters, bcrypt, explicit 72-byte input limit, local common-password blocklist, no composition rule, and bounded login attempts. Temporary passwords have no time expiry but require mandatory backend password change.
- Isolated migration verification found and fixed a MariaDB 10.4 compatibility issue in un-applied `000009_sessions`: `TIMESTAMP NOT NULL` fields without defaults were rejected. The failed pending record was explicitly recovered after confirming no session table existed; migrations 000008–000009 then applied and safely reran on `mk_pos_test`.
- MVP-2A provisioning command, password reset transaction flow, and server HTTP authentication/session integration remain incomplete and are not claimed PASS.

## MVP-2A administrative reset verification — 2026-12-19

- Owner manual Windows provisioning verification is PASS, including echo suppression, console restoration after completion, confirmation mismatch, persisted account, and fixture cleanup.
- Administrative reset authorization option B is implemented: explicit `password.reset`, Admin may reset operational users across outlets, Superadmin may reset operational users and Admins, and protected roles/unknown roles are denied.
- Actual `mk_pos_test` integration PASS: cross-outlet reset, old-password rejection, temporary-password login, target-session revocation, unrelated-session preservation, unauthorized Admin-target rejection, and mandatory-change actor rejection.
- Outlet code decision remains deferred: existing `VARCHAR(16)` schema and owner-observed truncation require master-outlet policy before change.

## MVP-2A authentication audit persistence — 2026-12-19

- Additive migration `000010_audit_events` applied and safely rerun on `mk_pos_test`; migrations 1–9 remain unchanged.
- Audit repository validates allowlisted event types, outcomes, and reason codes; timestamps are server-generated UTC and identity references use `ON DELETE SET NULL` for historical retention.
- Provisioning, login success, password change, password reset, and logout success events are persisted. No password, hash, session token, CSRF token, or request body columns exist.
- Actual isolated integration PASS: four security events persisted with zero sensitive schema columns; fixtures were cleaned.
- Pending: denied/failure event coverage and audit-failure fault injection for every authentication path.

## MVP-2A cookie configuration follow-up — 2026-12-19

- Central configuration now validates `SESSION_ABSOLUTE` (default 8h) and `SESSION_INACTIVITY` (default 30m, never greater than absolute lifetime).
- Session policy can be constructed explicitly for development or production; production requires Secure cookies, with HttpOnly/SameSite=Lax/host-only Path `/` attributes.
- Production HTTPS/reverse-proxy runtime remains NOT VERIFIED; forwarded headers are not trusted implicitly.

- `cmd/server` now constructs and validates the session policy from centralized configuration before startup; configured absolute/inactivity lifetimes are applied by `NewPolicyFromConfig`.
- Remaining audit failure-path integration and fault-injection verification are still pending; no PASS is claimed for those scenarios.

- Failure-path source handling added: provisioning, password-change, and password-reset errors append safe allowlisted events after the primary transaction path; login failures distinguish invalid credentials from throttling.
- Denied reset events are persisted with nullable identities and no sensitive payload. Focused unit/regression tests and Go verification pass; database fault injection remains part of final integration verification.

## MVP-2A Final Verification B closure — 2026-12-19

- Credential revalidation uses the current credential row under `FOR UPDATE` before session issuance; stale login is rejected after a committed password change or reset.
- Targeted `mk_pos_test` regression passed: provisioning/password-change HTTP flow, administrative reset, login-audit failure, password-change audit rollback, administrative-reset audit rollback, and logout-audit revocation.
- Audit failure hook is test-only, mutex-protected, scoped by each test, and not reachable through HTTP or runtime configuration. Hooks are restored with test cleanup.
- Existing concurrency evidence remains PASS for login/reset ordering and login/password-change ordering. No new concurrency scenario was added in this closure.

## MVP-2A Final Verification C3 closure — 2026-12-21

- Original RED defect: reactivation made sessions issued before user/outlet deactivation usable again.
- Owner-approved Option A was implemented with backend-only transactional activation/deactivation services.
- User and outlet deactivation update status and revoke affected sessions in one transaction; reactivation never restores revoked sessions.
- C3.1 core inactive identity integration: PASS. C3.2 rollback: 2/2 PASS. C3.3 concurrent user deactivation: 2/2 PASS. C3.4 concurrent outlet deactivation: 2/2 PASS.
- Targeted regression passed: provisioning/password change, reset, concurrency, audit rollback, CSRF, and session expiration tests.
- Direct SQL status mutation is an unsupported operational bypass; callers must use the activation/deactivation services. Administrative authorization and activation/deactivation audit events remain future MVP-2B decisions.

## MVP-2A Final Verification C5.3 — 2026-12-21

- Database failure handling passed with an isolated closed connection pool: authentication failed closed, protected access was denied, password change did not report success, readiness returned HTTP 503, liveness remained HTTP 200, and recovery through a healthy connection succeeded.
- Isolated runtime wiring passed on `mk_pos_test`: `LoadConfig` → `NewPolicyFromConfig` → `session.Store` → `HTTPHandler` → isolated auth routes. Custom 17-minute absolute and 6-minute inactivity values were applied; persisted session expiry and cookie attributes were verified.
- Production policy produced Secure, HttpOnly, SameSite=Lax, host-only `/` cookies; untrusted `X-Forwarded-Proto` did not weaken the policy.
- Main production server authentication wiring remains NOT VERIFIED and explicitly deferred to MVP-2B, where router registration, protected business routes, and removal of mock-auth bypass must be verified.

## Frontend-first development transition — 2026-12-24

- Owner directed development to prioritize frontend, UI/UX, and complete business workflows while MariaDB recovery and database-dependent integration remain suspended.
- Existing frontend preview remains available through `APP_ENV=development` with explicit `DB_OPTIONAL_DEVELOPMENT=true`; this is development-only and does not grant production authorization or replace authentication.
- Frontend status: dashboard, login presentation, navigation shell, access-denied page, Mutasi Keluar, Mutasi Masuk, POS Kasir, reports, activity log, and reusable JavaScript components are present. Mutation form state/domain tests and existing browser-oriented frontend work remain reusable evidence.
- Current frontend limitations: login is presentation/prototype-only on the main router; business data is mock/static or browser-local where applicable; full backend authentication, server authorization, database persistence, and production route protection are not active in this frontend preview.
- Recommended next batch: complete the Mutasi Keluar workflow using the existing mutation form state, domain, numbering, routing, storage, toast, overlay, and table components, including validation, draft persistence, review, submit, and visible success/error states.
- Deferred mandatory verification: MariaDB recovery, disposable authorization database provisioning, C6.3 remaining authorization verification, C6.4 closure, Batch D final consolidation, and all database-dependent integration verification. These remain required before production acceptance and are not PASS.

## Master Barang & Atur Harga Phase 01 - 2026-12-24

- Phase 01 audit completed on `production/mvp`; existing uncommitted work was preserved.
- Existing reusable foundation: SSR shell/sidebar/header, Tailwind visual system, mock identity/permission evaluator, toast/overlay/table search, mutation domain/form/storage, POS page/script, sales reports, and activity-log presentation.
- Master Barang and Atur Harga are NOT IMPLEMENTED: no page, route, mock domain model, or permission mapping exists yet.
- POS is INCOMPLETE for approved MB-07 integration: existing catalog/cart/payment UI is mock/static and does not resolve Master Barang or active outlet/unit pricing.
- Riwayat Penjualan, Laporan Penjualan, and Log Aktivitas are NEEDS IMPROVEMENT because they are static/mock and not backend-persisted.
- Approved requirements and proposed frontend contract are recorded in `docs/production/master-items-pricing.md`.
- Phase 02 implementation plan is recorded in `docs/superpowers/plans/2026-12-24-master-items-pricing.md`.
- Phase 02 is READY for owner approval, not started. No application source, database, migration, dependency, or production authorization change was made in Phase 01.

## Master Barang Phase 02 implementation - 2026-12-24

- Frontend preview implementation added at `/master-barang` using browser-local namespaced storage `mk-pos.main-preserved.master-items`.
- Four built-in categories are seeded and protected; custom categories support create/edit/active-state changes with required deactivation reasons.
- Items support create/edit/active-state changes with required name, active category, and approved unit validation. Price and stock fields are intentionally absent.
- Page-level `master-items.read` and action-level `master-items.manage` permissions use the existing mock permission evaluator. Superadmin, Admin, and Management receive both permissions in preview; other roles remain unchanged.
- Mock activity records are prepared in the Master Barang storage envelope for later Log Aktivitas presentation; they are not production audit evidence.
- Automated frontend regression: 65/65 Node tests PASS. Browser visual automation was not available; manual preview remains required.
- Phase 02 remains unaccepted pending owner review. Phase 03 Atur Harga has not started.

## Atur Harga Phase 03 implementation - 2026-12-24

- Phase 03 frontend preview is implemented at `/atur-harga` with browser-local pricing storage `mk-pos.main-preserved.pricing`.
- Category, item, and special-item pricing support MK2/MK5, integer rupiah validation, active-state changes, required reasons for changes/deactivation, and immutable mock history.
- Price resolution is reusable but is intentionally not connected to POS until Phase 04. Item pricing takes priority over category pricing only for matching active item/category, outlet, and unit.
- Permissions `pricing.read`, `pricing.manage`, `special-pricing.manage`, and `pricing-history.read` are assigned to Superadmin, Admin, and Management in the mock preview. Transaction permissions and outlet assignment rules are unchanged.
- Pricing history and activity records are frontend-preview data only, not production audit evidence. No database, migration, or production authentication changes were made.
- Automated frontend regression: 71/71 Node tests PASS; focused pricing tests: 6/6 PASS. CSS build and `git diff --check` PASS. Browser visual automation remains unavailable; owner manual responsive review is pending.
- Phase 03 remains IMPLEMENTED — OWNER REVIEW DEFERRED. Phase 02 remains IMPLEMENTED — OWNER REVIEW DEFERRED and is not marked accepted. Phase 04 POS integration has not started.

## POS Kasir Phase 04 implementation - 2026-12-24

- POS Kasir now reads regular items from Master Barang and special items/prices from the pricing domain. Static product catalog data is no longer used as a runtime fallback.
- Added `pos-sales.mjs` for catalog construction, safe quantity validation, rounded subtotal calculation, price revalidation, and browser-local sale snapshots under `mk-pos.main-preserved.sales`.
- POS enforces active item/category/price resolution, MK2/MK5 outlet scope, regular/special filters, cart quantity rules, mandatory customer name, payment validation, and price-change confirmation before payment.
- Completed sales store immutable item/category/unit/price snapshots. Mock activity/audit integration remains preview-only; no database or production payment integration was added.
- Focused Phase 04 tests: 6/6 PASS. Full frontend Node regression: 77/77 PASS. Phase 04 remains IMPLEMENTED — OWNER REVIEW DEFERRED; browser visual/manual testing and owner acceptance are pending. Phase 05 has not started.

## MK POS Barkas Aset Property Phase 03A - 2026-12-24

- User-facing application branding is now MK POS Barkas Aset Property; MANNA KAMPUS is the displayed company name. Internal repository, branch, storage keys, permissions, and module naming remain unchanged.
- Pricing landing page is available at `/pricing`; `/atur-harga` remains a compatible alias. The landing page offers Atur Harga Jual and Koreksi Harga Jual, with dedicated routes `/pricing/atur-harga-jual` and `/pricing/koreksi-harga-jual`.
- Existing pricing domain and storage are reused. Initial category pricing refuses an already-established combination; correction requires a reason and retains price history. Phase 04 POS data remains preserved.
- Phase 03A remains IMPLEMENTED — OWNER REVIEW DEFERRED. Browser visual testing is not verified; production authorization and audit remain deferred.

## MVP-1B owner acceptance and MVP-1C verification — 2026-12-18

- Owner accepted MVP-1B with limitations and authorized local checkpoint commit.
- Evidence accepted: migrations 1–7 on `mk_pos_test`, safe rerun, repository create/read, multi-role loading, outlet isolation, inactive outlet rejection, cleanup, Go and Node regression.
- Verification gaps carried into MVP-1C: repository update operations, actual FK/unique rejection, concurrent identity consistency, and independent approvals for MVP-1A/MVP-1B.
-
## R02D Frontend Foundation Recovery - 2026-12-24

- The prior untracked implementation loss caused by `git clean -fd` is recorded as confirmed. R02B backup remains the baseline; restore readiness is not verified.
- Recovered frontend foundation work is limited to Master Barang, Pricing navigation shells, explicit unavailable Pricing actions, and POS transaction protection. No backend authentication, session, audit, migration, database, or production authorization recovery was performed.
- Master Barang uses a separate browser-local namespace, stable item IDs, built-in category protection, validation, and fail-closed storage behavior. It does not provide price, stock, FIFO, or sales data.
- Receipt-based Pricing and POS catalog integration remain deferred. Pricing action pages show an explicit unavailable state; POS blocks new transactions rather than using a static catalog.
- Fresh frontend verification: 64/64 Node tests PASS and CSS build PASS. Go verification is BLOCKED by the intentionally deferred missing `internal/session` package. Browser verification is NOT VERIFIED.
-
## R02D.2 Isolated Frontend Preview - 2026-12-24

- Added the development-only `cmd/frontend-preview` entrypoint. It requires explicit `APP_ENV=development`, validates the port, and binds only to `127.0.0.1`.
- Preview reuses the existing router, templates, static assets, and browser mock authentication without importing `internal/session` or opening a database connection.
- Fresh verification: preview tests, router tests, full frontend suite (64/64), JavaScript syntax checks, CSS build, and `git diff --check` passed. Browser automation remains not verified.
- Preview URL: `http://127.0.0.1:18080`. Production `cmd/server/main.go` remains unchanged by R02D.2 and backend recovery remains deferred.

## R02D.5 Frontend Foundation Acceptance - 2026-12-24

- Owner evidence: R02D.3 Master Barang 17/17 PASS and R02D.4 Pricing navigation 16/16 PASS; total manual evidence 33/33 PASS.
- Fresh automated verification: frontend Node suite 71/71 PASS, JavaScript syntax PASS, CSS build PASS, isolated preview/router Go tests PASS, route smoke PASS, and `git diff --check` PASS.
- R02D.4 permission guard changes preserve outlet isolation, read/history-only visibility, and the explicit receipt-based unavailable states. No POS transaction or fake Pricing data was enabled.
- Frontend foundation is accepted with limitations. Browser automation, production Go build, database integration, and backend authentication/session/audit recovery remain deferred or not verified.
- R03 readiness: ready for focused read-only planning of receipt integration; receipt eligibility, discrepancy handling, and available-quantity rules remain owner decisions.

## R03A Receipt Foundation - 2026-12-24

- Added versioned browser-local receipt domain/storage with stable source identities, quantity buckets, immutable events, permission checks, duplicate protection, and approved-source read contract.
- Existing mutation records and POS/Pricing unavailable states remain unchanged. Receipt UI, Pricing queue/allocation, POS catalog, and database integration remain deferred.
- Focused receipt tests: 8/8 PASS. Full regression and final verification remain pending owner review.

## R03A.1 Persisted Mutation Source Verification - 2026-12-25

- Receipt confirmation now verifies source documents/items through persisted mutation storage and derives source snapshots from the stored record.
- Missing, malformed, ineligible, unknown-item, outlet, quantity, and unit source conditions fail closed.
- Correction now rejects unknown/protected allocation and supports only constrained quantity-bucket corrections.
- Status: ACCEPTED WITH LIMITATIONS. Source lifecycle supports `Dalam Pengiriman`; subsequent receipt integration is carried into R03B. Correction requires explicitly unallocated state; complex allocation correction needs owner decision. Browser interaction testing, production persistence, authentication, and authorization remain deferred.

## R03B.1 Functional Mutasi Masuk - 2026-12-25

- Mutasi Masuk now reads persisted mutation documents through a destination-scoped, read-only incoming repository boundary.
- Drafts, other-destination documents, unauthorized actors, malformed storage, and unavailable storage fail closed or show distinct error handling.
- The page now renders actual persisted document/item identity, sender, shipment metadata, status, search, status filter, empty state, and detail data.
- Existing receipts are joined by stable source document/item identity and show actual versus approved quantities without fake approval or duplicate counting.
- Receiving approval, Hold resolution, correction UI, and subsequent receipt workflow remain deferred to later R03B batches.
- Browser interaction testing is NOT VERIFIED because the available Python Playwright runner has no installed Python runtime; HTTP smoke returned 200 and confirmed the dynamic template marker with no static operational row.

## R03B.1-FIX.2 Mutation Workflow Recovery - 2026-12-25

- Root cause: `mutasi-keluar` had no page-module binding and rendered static operational rows/print templates. A successful form notification therefore did not make the persisted document visible in the outgoing list, detail, or note flow; the incoming repository was already reading the shared persisted mutation namespace.
- The outgoing page now reads the existing mutation repository, applies actor/outlet scope, searches and filters persisted documents, renders empty versus storage-error states, and opens a read-only note model from the selected stable document identity. No static operational fallback remains.
- The recovery preserves existing send validation, status `Dalam Pengiriman`, stable numbering/identity, repository idempotency, draft behavior, destination-scoped Mutasi Masuk reads, and receipt integration. Print/preview does not create a mutation or receipt.
- Focused outgoing integration tests: 4/4 PASS. Full frontend suite: 93/93 PASS. Go preview/router/render/handler tests, JavaScript syntax checks, CSS build, HTTP smoke, and `git diff --check` PASS.
- Browser end-to-end interaction is NOT VERIFIED because no usable Playwright runtime is installed. Production persistence, authentication, and server-side authorization remain deferred.
- Status: IMPLEMENTED WITH LIMITATIONS, pending owner browser retest for F09-F13 and owner review before any checkpoint.

## R03B Functional Receiving Preparation - 2026-12-25

- Closed the R03B.1 source-information gap: incoming detail now displays persisted item condition, asset number, and bundle information without caller re-entry or invented values.
- Added the first receiving workflow slice on the existing receipt repository: per-item actual/hold inputs, unit-aware input steps, batch confirmation, atomic batch persistence, destination authorization, persisted-source verification, and duplicate initial-receipt protection.
- Focused receiving integration tests: 6/6 PASS. Full frontend suite: 95/95 PASS. CSS build, JavaScript syntax, Go preview/router/render/handler tests, and `git diff --check` PASS.
- Status lifecycle remains `Dalam Pengiriman` in this slice; `Dalam Penerimaan`/`Selesai`, Hold resolution, shortage resolution, excess decisions, and Pricing allocation integration remain deferred until their repository contracts are explicitly implemented and tested.
- Browser interaction is NOT VERIFIED; owner manual retest remains required.

## Final session checkpoint - Phase C / Phase D.1

- POS checkout retains FIFO source allocations, immutable sales snapshots, availability rollback on failed writes, and nota preview/print from the saved snapshot.
- Riwayat Penjualan is wired to persisted sales snapshots with actor/outlet scope, search, empty/error state, and reprint action.
- Automated verification: 122/122 frontend tests, JavaScript syntax, CSS build, Go preview/router/render/handler, and `git diff --check` PASS. Browser interaction remains NOT VERIFIED.
- Remaining limitations: full recovery interruption matrix, transfer verification, official nota format, complete demo coverage, and reports beyond Riwayat Penjualan.

## R03B Phase A Receipt Contract Extension - 2026-12-25

- Added receipt eligibility read contract exposing only approved quantity and failing closed for unresolved excess.
- Corrected subsequent receipt bucket derivation so quantities beyond an already closed shortage remain unconfirmed excess rather than being misclassified as rejected.
- Added regression coverage for Hold/shortage history preservation and receipt eligibility. Full frontend suite: 97/97 PASS.
- Document lifecycle transitions and receiving resolution UI remain the next unfinished Phase A unit.
## Phase D.2 — Laporan Penjualan

- Connected `/laporan-penjualan` to the persisted `mk-pos.main-preserved.sales` snapshot namespace.
- Added verified-payment filtering, date/outlet/category/search filters, compatible-unit summaries, outlet comparison, and explicit empty/error states.
- Automated verification: 125/125 frontend tests, JavaScript syntax, CSS build, and `git diff --check` passed.
- Browser interaction remains pending; production backend and database remain outside scope.
## Phase D.3 — Laporan Mutasi Antar Outlet

- Connected the report page to persisted mutation documents and receipt records.
- Added canonical lifecycle summaries, draft exclusion, receipt progress/discrepancy indicators, outlet/date/status/search filters, compatible-unit quantity summaries, storage error state, and print action.
- Automated verification: 128/128 frontend tests, JavaScript syntax, CSS build, Go preview/router/render/handler, and `git diff --check` passed.
- Browser interaction remains pending.
## Phase D.4 — Laporan Selisih

Implemented a read-only discrepancy report using the existing mutation and receipt namespaces. The page derives outstanding shortage, excess, hold, rejected, resolved, and unexamined states from persisted records, separates quantity summaries by unit, supports authorized filters, printable output, and historical receipt-event detail. No operational mutation was added. The prior Laporan Mutasi drill-down limitation remains in the integration backlog. Focused discrepancy tests: 5/5 PASS at implementation checkpoint; full regression pending final verification.
## Phase D.5 — Functional Activity Log

Implemented a read-only unified activity adapter from reliable browser-local history: Master Barang activity, Pricing history, receipt events, persisted POS sales snapshots, and mutation timestamps where available. Events are stable-id deduplicated, sorted by actual timestamp, outlet-scoped, safely escaped, and bounded to 100 rendered rows. Missing actor roles and unsupported historical sources are shown as unavailable rather than inferred. Production audit logging remains deferred; Laporan Mutasi historical drill-down remains in the integration backlog.
## Phase E — Functional Role-Based Dashboard

Implemented a permission-composed Dashboard adapter using persisted sales snapshots, mutation documents with canonical lifecycle, receipt buckets, pricing availability, and authorized sections. Static placeholder metrics and charts were replaced with actual period-aware values, outlet-scoped summaries, unit-separated quantities, current receiving attention, and empty/error-safe states. Existing dashboard visual structure is preserved. Browser interaction and final manual UAT remain pending.
# Phase F.1 — Frontend Functional Audit

- Status: AUDIT COMPLETE — FINDINGS DOCUMENTED, PENDING OWNER REVIEW.
- Baseline audited: `06f29ea49efb4217e387a69b8886d848d53ff948`.
- 23 registered routes and 17 frontend test files inspected.
- Fresh browser verification was NOT VERIFIED because supported browser tooling is unavailable in the office environment.
- Main findings: Dashboard permission sections are calculated but not rendered, Dashboard activity source is empty, and mutation/activity historical drill-down remains incomplete.
- Deliverables: `frontend-functional-audit.md` and `frontend-completion-plan.md`.
- Recommended next step: F.2 Operational Workflow Completion.

# Phase F.2.1 — Receiving UI Completion

- Status: IMPLEMENTED — CHECKPOINT PENDING OWNER REVIEW.
- Replaced receiving `window.prompt` actions with an inline modal form.
- Added Indonesian quantity/reason validation and first-field focus behavior.
- Added persisted receipt event history in Mutasi Masuk detail without fabricated events.
- Focused receiving/UI tests and full frontend suite: 144/144 PASS.
- Browser verification remains NOT VERIFIED because browser automation is unavailable.

# Phase F.2.2 — Receipt to Pricing Integration

- Status: IMPLEMENTED — CHECKPOINT PENDING OWNER REVIEW.
- Pricing queue remains receipt-eligibility based and excludes unresolved receipt states.
- New price records preserve stable price identity, source mutation document/item IDs, outlet, unit, condition, and available quantity.
- Added regression coverage for price provenance and stable record identity.
- Fresh frontend suite: 145/145 PASS.

# Phase F.2.3 — Pricing to POS Integration

- Status: IMPLEMENTED — CHECKPOINT PENDING OWNER REVIEW.
- POS domain now rejects stale unit prices and mismatched transaction totals before persistence.
- New sales snapshots include explicit `paymentStatus` while preserving existing status semantics.
- Stable price record IDs and receipt provenance flow into POS validation and sale snapshots.
- Fresh frontend suite: 146/146 PASS.
- Browser verification remains NOT VERIFIED.

# Phase G — Final Frontend Regression and UAT Readiness

- Repository integration evidence: 166/166 frontend tests PASS, including 3/3 F.5 cross-module tests.
- Current checkpoint: `4626d7f5bbee662fa980e65027bfb572855a9487` on `production/mvp`.
- Owner manual checklist: `docs/production/frontend-manual-uat.md`.
- Browser E2E, physical printing, production authorization, and database persistence remain NOT VERIFIED.
- Status: READY FOR MANUAL UAT WITH DOCUMENTED LIMITATIONS.

# MB-06 — Master Barang Reference Integration

- Status: ACCEPTED after owner manual UAT 14/14 PASS; checkpoint pending.
- UAT-H2-001 resolved: active-only autocomplete, alias search, reference selection, name/category lock, replace, release, manual fallback, and draft reload verified by owner.
- Proposal lifecycle and recovery repository tests verified; localStorage remains non-atomic across namespaces and backend durable outbox remains deferred.
- Browser verification evidence: isolated Chrome interaction passed; owner browser retest passed 14/14.
- Next: MB-07 Standardization UI, pending owner instruction.
