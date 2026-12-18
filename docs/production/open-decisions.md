# Production Open Decisions

These decisions remain necessary without reopening the approved production-first direction:

- Exact MySQL or MariaDB engine/version for deployment.
- Dedicated development and production database names and hosts.
- Official outlet master and routing source.
- User/account administration ownership.
- Official role and permission ownership.
- Session duration, cookie policy, and deployment domain.
- Receiving and discrepancy SOP.
- Official mutation note format.
- Payment verification and cashier closing rules.
- Audit retention and backup retention.

MVP-1A technical decisions now fixed: dedicated `mk_pos_dev`, `mk_pos_app` and `mk_pos_migrator` account names, `database/sql` with `go-sql-driver/mysql` v1.8.1, InnoDB/utf8mb4, UTC database timestamps, Asia/Jakarta operational display timezone, and a standalone MariaDB 10.11 LTS target. Installation source, exact patch checksum, Windows service versus console process, and owner-admin execution remain operational steps—not application business decisions. Port 3308 remains reserved as the approved target but is not yet active.

Owner later cancelled the standalone target and approved XAMPP MariaDB 10.4.32 for local development. MVP-1A actual integration is verified on that environment. Production deployment must still select a supported MariaDB/MySQL version and must not reuse empty development passwords.

MVP-1A-R1 checksum decision resolved: owner approved the additive column/backfill strategy. The existing tracking table retains its history, now has nullable `checksum CHAR(64)`, and `000001_foundation` has a verified SHA-256 checksum. Future migration content changes fail closed; no migration history deletion, reset, or silent rewrite is permitted.

Remaining R1 gates: partial-failure injection requires either an owner-approved isolated integration database or a non-destructive fault-injection seam. The prior account disappearance remains UNKNOWN ROOT CAUSE; restart persistence is explicitly DEFERRED by owner decision. Codex Security is DEFERRED without Python. Remote TLS integration is deferred to production readiness; strict non-local TLS controls remain mandatory.

Partial-failure decision resolved for the current test environment: the runner persists `pending` before DDL and requires explicit operator inspection/recovery before a rerun. Real isolated DDL failure simulation and failure-path lock reacquisition passed. No automatic destructive rollback or retry is implemented. The temporary `mk_pos_partial_failure_fixture_actual` table requires owner/admin cleanup because the test migrator has no DROP privilege.

Independent review remains NOT VERIFIED after one bounded timeout; it has not been treated as approval. Latest test fixture cleanup remains pending one owner/admin action.

Owner-approved development alignment: proceed by feature and milestone; resolve Critical/High and security, integrity, or foundation-related Medium findings before advancing; schedule Low findings by impact; consolidate full regression and independent review at milestone boundaries. The frontend may evolve without backend/database changes when stable contracts are preserved.

Prototype-only decisions such as LocalStorage namespace and prototype numbering are not production contracts.

MVP-1B open decisions remain the official outlet master and routing source, account administration ownership, official role/permission ownership, and the production authentication/session policy for MVP-2. These do not block the additive foundation schema or pure default-deny evaluator.
