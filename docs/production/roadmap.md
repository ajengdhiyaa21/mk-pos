# MK POS Production-First Roadmap

## Owner-approved direction

- Database: MySQL / MariaDB.
- Real authentication and server-side authorization.
- Preserve the main-preserved visual system.
- Prototype acceptance remains historical and is not a prerequisite for production work.

## Roadmap

1. MVP-0 — Audit and transition.
2. MVP-1 — Database and backend foundation.
3. MVP-2 — Authentication, roles, permissions, and outlet scope.
4. MVP-3 — Mutasi Keluar.
5. MVP-4 — Mutasi Masuk and discrepancy.
6. MVP-5 — POS and sales.
7. MVP-6 — Dashboard and reporting.
8. MVP-7 — UAT, security, backup/restore, and deployment.

MVP-1 is the next implementation checkpoint. It must not create the full transaction schema prematurely; it establishes database infrastructure and identity/outlet foundations.

## MVP-1B — Identity & Outlet Foundation

MVP-1B adds additive outlet, user, role, permission, user-role, and role-permission schema plus scoped repositories and default-deny domain evaluation. It does not implement login, sessions, password authentication, transaction modules, or frontend changes.

## MVP-2 — Authentication and authorization

- MVP-2A: Authentication & Session foundation.
- MVP-2B: Authorization & frontend integration.
- MVP-2C: Combined verification and acceptance; independent review must complete before MVP-3.

## Frontend-first Master Barang & Atur Harga transition - 2026-12-24

Owner-approved frontend workflow sequence:

1. Phase 01 - Audit and requirement documentation.
2. Phase 02 - Master Barang.
3. Phase 03 - Atur Harga.
4. Phase 04 - POS Kasir integration.
5. Phase 05 - Riwayat Penjualan and Log Aktivitas alignment.
6. Phase 06 - Role and permission testing.
7. Phase 07 - Frontend acceptance.

Backend persistence, server-side authorization, production audit, and database-dependent verification remain deferred until the frontend-first transition is accepted.
-
## R02D - Frontend Foundation Recovery

R02D restores only the safe frontend shell needed after the confirmed `git clean -fd` incident: Master Barang as an optional reference, Pricing outlet navigation with explicit unavailable states, and POS transaction blocking until receipt-based catalog, available quantity, and FIFO foundations exist. Backend authentication/session/audit, migrations 008-010, MariaDB recovery, and production integration remain deferred. Current status: PARTIAL - PENDING OWNER REVIEW for the frontend scope, with Go compilation blocked by the deferred `internal/session` package and browser verification not verified.

### R03A — Receipt Foundation

R03A establishes receipt domain state, quantity invariants, browser-local persistence, receiving authorization, immutable event history, and a read-only approved-receipt contract. It excludes receipt UI, Pricing allocation, POS catalog integration, stock deduction, FIFO, database persistence, and production authorization.

### R02D.5 closure

Frontend foundation acceptance is complete with limitations based on owner manual evidence (33/33 across R02D.3-R02D.4) and fresh automated verification. The proposed next scope is R03 receipt integration planning and implementation; it must not create fake receipts or Pricing queue data, and must first resolve receipt eligibility, discrepancy handling, and available-quantity decisions.

### R03A.1 regression recovery

R03A.1 is ACCEPTED WITH LIMITATIONS. Persisted source status currently supported is `Dalam Pengiriman`; initial and subsequent receipt events operate on the same verified receipt source, while subsequent receipt lifecycle integration proceeds to R03B. Correction remains fail-closed for unknown or protected allocation and requires explicit quantity buckets for a valid unallocated correction. Complex allocation correction, browser interaction testing, production persistence, authentication, and authorization remain deferred.

### R03B.1 Functional Mutasi Masuk

R03B.1 integrates the Mutasi Masuk list and detail with persisted mutation documents and existing receipt reads. It preserves destination outlet scope, stable source identity, empty/error states, and existing visual components. Receiving actions remain deferred; browser interaction testing is pending an available Playwright runtime.

### R03B.1-FIX.2 Mutation Workflow Recovery

The outgoing mutation workflow now consumes the same persisted repository used by the form and incoming page. Valid sent documents are visible in the scoped outgoing list after refresh, can be opened by stable ID, and produce a persisted-document note/print preview without creating duplicate mutations. Incoming visibility remains destination-scoped and receipt behavior remains unchanged. Automated verification is complete; browser interaction and production persistence/authentication remain deferred pending owner retest. Next stage after acceptance is R03B.2.

### R03B receiving workflow slice

Incoming detail now preserves the complete persisted source fields currently available. The first receiving slice adds per-item examination and atomic batch initial receipt persistence using the existing receipt namespace, including actual quantity, Hold quantity, unit validation, destination scope, and duplicate protection. Lifecycle transition to `Dalam Penerimaan`/`Selesai`, Hold/shortage resolution, excess decisions, and Pricing eligibility integration remain the next dependency-gated work; unresolved owner decisions stay fail-closed.

### Next handover

Phase D.2 Laporan Penjualan and D.3 Laporan Mutasi Antar Outlet are implemented against persisted snapshots/documents with authorized filtering. Browser UAT remains pending. Next task: D.4 Laporan Selisih.

Phase D.1 Riwayat Penjualan is connected to persisted sales snapshots. Next executable task: implement D.2 Laporan Penjualan from the same sales namespace, then D.3 mutation report, D.4 discrepancy report, D.5 activity log, and dashboard integration. Manual UAT and browser verification remain pending for the office PC.
### Phase D.4 — Functional Discrepancy Report

Connect `/laporan-selisih` to persisted mutation and receipt data with read-only discrepancy monitoring, unit-safe summaries, filtering, detail history, printing, and storage-error states. Preserve the existing Laporan Mutasi historical drill-down limitation for a later integration backlog item. Next: Phase D.5 — Log Aktivitas.
### Phase D.5 — Functional Activity Log

Connect `/log-aktivitas` to available persisted historical sources with read-only filtering, bounded rendering, stable deduplication, and event detail. Coverage gaps remain for historical permission changes, payment verification, some mutation draft lifecycle events, and production-grade audit persistence. Next: Phase E — Functional Dashboard.
### Phase E — Functional Role-Based Dashboard

Connect the existing Dashboard to canonical persisted sources with permission-based sections and historical date filtering. Preserve backlog items for mutation drill-down, receiving UI integration, activity coverage, payment verification limitations, browser verification, and final UAT. Next: Phase F — Frontend Functional Completion and Integration Audit.

### MB-06 — Master Barang Reference Integration

Accepted after owner manual UAT 14/14 PASS. Reference autocomplete, stable mutation linkage, draft persistence, manual fallback, and proposal source idempotency are checkpointed. Remaining limitations are localStorage recovery/concurrency and deferred backend durable outbox. Next: MB-07 Standardization UI, only after owner instruction.
# Phase F.1 — Frontend Functional Audit

- Audit-only checkpoint completed against current source and regression baseline.
- Classification: READY WITH LIMITATIONS; not final frontend acceptance.
- F.2 must address Dashboard section rendering/scoped calculations and operational workflow evidence before F.3 reports/dashboard closure.

# Phase F.2.1 — Receiving UI Completion

- Inline receiving actions and persisted event history are implemented.
- Next: F.2.2 receipt-to-Pricing integration verification, then F.2.3 Pricing-to-POS end-to-end verification.

# Phase F.2.2 — Receipt to Pricing Integration

- Receipt eligibility remains the only active Pricing source contract.
- Price records now retain stable identity and source receipt/mutation provenance for POS and history.
- Next: F.2.3 Pricing-to-POS integration and revalidation verification.

# Phase F.2.3 — Pricing to POS Integration

- POS revalidation now has a domain-level stale-price and total-integrity guard.
- Sales snapshots retain payment status needed by reports while preserving outlet and price record identity.
- F.2.1–F.2.3 remain pending owner review and browser UAT.

### Phase G — Final Frontend Regression and UAT Readiness

Repository-level regression and cross-module verification are recorded in `frontend-e2e-verification.md`. Owner-facing manual execution is prepared in `frontend-manual-uat.md`. Browser interaction, physical printing, production authorization, database integration, and final acceptance remain deferred to manual UAT/Phase H.
