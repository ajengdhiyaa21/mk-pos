# Master Barang Hybrid Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** Add controlled global Master Barang identity, manual-item proposals, and safe mutation reference integration without changing historical or outlet-scoped operational data.

**Architecture:** Extend the existing browser-local Master Barang envelope and existing mutation item schema with nullable stable references, proposal sources, pending operations, and append-only history. Reuse existing mutation, receipt, pricing, POS, report, and mock-auth boundaries; backend-ready contracts remain documented but are not implemented in this frontend plan.

**Tech Stack:** Vanilla JavaScript ES modules, Node built-in test runner, Go/Gin templates, Tailwind CSS, existing browser storage namespaces.

**Spec:** `docs/production/master-barang-hybrid-requirements.md`

**Approval:** MB-04 owner review APPROVED WITH MINOR REVISIONS; this plan remains pending owner approval before MB-05 checkpoint commit.

## Global Constraints

- Stay on `production/mvp`.
- Preserve all data and existing untracked files.
- Do not reset browser storage or use destructive Git operations.
- Manual input remains valid; standardization is never required for Pricing/POS eligibility.
- Do not rewrite mutation, receipt, pricing, FIFO, sales, or nota snapshots.
- Do not use fuzzy matching as automatic identity assignment.
- Do not claim browser localStorage is production-grade atomic storage or audit storage.
- Stop on unknown identity, malformed storage, unauthorized outlet scope, or ambiguous category conflict.
- Use selective staging per task; never stage generated CSS, recovery directories, secrets, or unrelated work.

## Review Focus

- A stale/inactive reference in a draft must require explicit replace/release; test draft reload and send guard in MB-06.
- A failed proposal write after successful send must remain retryable and idempotent; test pending recovery in MB-05.
- A same-name item without official identity must not group in POS; test grouping and FIFO preservation in MB-08.
- A standardization correction after partial sale must preserve sale snapshots and availability; test in MB-08.
- An unauthorized sender must search only minimal active reference data; test scope and field redaction in MB-06.

## File map

- Modify `web/static/js/core/master-items.mjs` for official/proposal/alias persistence and recovery.
- Modify `web/static/js/core/mock-auth.mjs` for action-level permission evaluation.
- Modify `web/static/js/core/mutation-form-state.mjs`, `mutation-schema.mjs`, `mutation-storage.mjs`, and `web/static/js/pages/mutation-form.js` for nullable references and draft/send behavior.
- Reuse `receipt-storage.mjs`, `pricing-storage.mjs`, `pos-sales.mjs`, report adapters, and existing templates; change only where identity propagation is required.
- Add focused tests under `web/static/js/tests/` per task.
- Keep `web/templates/pages/master-items.html` two-tab structure.

### Task 1: MB-05 — Hybrid foundation

**Files:** Modify `master-items.mjs`, `mock-auth.mjs`; test `master-items-hybrid.test.mjs`.

- [ ] Write failing tests for nullable official identity, normalized collision detection, alias uniqueness, proposal source identity, rejected status persistence, and idempotent pending operation.
- [ ] Run `node --test web/static/js/tests/master-items-hybrid.test.mjs`; verify expected failures.
- [ ] Implement stable official/proposal/source/history/pending records while preserving schema compatibility and existing CRUD APIs.
- [ ] Implement minimal reference read contract returning only active ID/name/category/aliases.
- [ ] Implement permission checks without granting management, pricing, receiving, POS, or cross-outlet access.
- [ ] Verify focused tests and existing Master Barang tests pass.
- [ ] Stop if old records cannot be parsed without migration or if uniqueness conflicts cannot be reported without data deletion.

**Recovery decision:** use separate proposal and operations envelopes for MB-05 foundation, plus a later reconciliation scan of immutable sent mutation documents in MB-06. This keeps existing mutation storage untouched and gives a deterministic source key (`sourceDocumentId:sourceItemId`) without pretending cross-namespace atomicity exists. Backend must replace this with a durable transactional outbox.

### Task 2: MB-06 — Mutasi Keluar autocomplete and proposal trigger

**Files:** Modify `mutation-form-state.mjs`, `mutation-schema.mjs`, `mutation-storage.mjs`, `mutation-form.js`; test `mutation-master-reference.test.mjs`.

- [ ] Write failing tests for active-only search, alias search, category display, manual input, locked name/category, release/replace, draft hydration, send guard, and sender permission.
- [ ] Run the focused test and confirm RED.
- [ ] Add nullable `masterItemId` normalization and reference snapshot fields without changing existing manual item behavior.
- [ ] Connect autocomplete to the minimal reference API; do not expose price/stock/audit/source data.
- [ ] Add post-send proposal creation as an idempotent pending operation; draft save must not create a proposal.
- [ ] Verify direct send, send draft, retry, malformed reference, and storage failure behavior.
- [ ] Stop if reference resolution could alter existing sent snapshots or if proposal failure could duplicate a mutation.

### Task 3: MB-07 — Standardization UI

**Files:** Modify `master-items.js`, `master-items.html`, foundation modules; test `master-standardization.test.mjs`.

- [ ] Write failing tests for proposal list in Daftar Barang, review detail, create/link, alias add, reject, reopen with reason, merge same-category, cross-category rejection, correction with reason, and audit history.
- [ ] Run focused tests and confirm RED.
- [ ] Add status/filter/action rendering inside the existing two-tab layout; do not add a Usulan tab or sidebar menu.
- [ ] Require action-specific permissions and mandatory reasons for sensitive changes.
- [ ] Preserve old IDs and source traceability; never delete historical identity records.
- [ ] Verify empty, malformed, unavailable, unauthorized, and confirmation/error states.
- [ ] Stop if a merge would change historical snapshot, source allocation, asset identity, or FIFO ordering.

### Task 4: MB-08 — Receipt, Pricing, POS, FIFO integration

**Files:** Modify only relevant portions of `receipt-storage.mjs`, `pricing-storage.mjs`, `pos.js`, `pos-sales.mjs`, report adapters; test `master-identity-integration.test.mjs`.

- [ ] Write failing tests for identity propagation, unstandardized eligibility, no name-only grouping, valid official grouping, individual asset separation, partial sale, sold-all correction, FIFO preservation, and stale cart revalidation.
- [ ] Run focused tests and confirm RED.
- [ ] Carry nullable `masterItemId` through receipt/pricing while preserving source item and historical snapshots.
- [ ] Extend grouping keys only when outlet, identity, category, unit, condition, active price, and homogeneous rules match.
- [ ] Keep unstandardized eligible records sellable and independently allocated.
- [ ] Verify no standardization operation creates pricing, changes quantity, or changes availability.
- [ ] Stop on unknown allocation, inconsistent reference, cross-outlet access, or any possibility of double allocation.

### Task 5: MB-09 — Reports and audit traceability

**Files:** Modify `activity-log.js`, `sales-history.js`, `reports.js`, `mutation-report.js`, `dashboard.js`; test `master-reports-audit.test.mjs`.

- [ ] Write failing tests distinguishing source snapshot, current official identity, and aggregate analysis.
- [ ] Verify RED.
- [ ] Add read-only traceability fields and audit event views without rewriting snapshots.
- [ ] Keep outlet filtering and permission scope independent of global identity.
- [ ] Display unavailable/malformed audit state explicitly; never fabricate audit events.
- [ ] Stop if a report would replace historical name/category with current standard identity without labeling the analysis.

### Task 6: MB-10 — Regression and Manual UAT

**Files:** Tests and relevant documentation only after implementation review.

- [ ] Run full frontend regression, focused MB tests, JavaScript syntax, CSS build, Go preview/router/render/handler tests, and `git diff --check`.
- [ ] Add browser tests where tooling exists; otherwise record NOT VERIFIED.
- [ ] Retest UAT-H2-001 and H.2.4: active autocomplete, manual fallback, draft persistence, send snapshot, inactive reference guard, and outlet scope.
- [ ] Verify data protection: old namespace records, app.css local modification, recovery directory, and `.superpowers/` remain intact.
- [ ] Create an exact checkpoint manifest; commit only approved implementation files after owner approval.
- [ ] Stop before release if any source, permission, history, recovery, or outlet-scope test fails.

## Backend-ready follow-up

After frontend acceptance, backend implementation must add database transactions, durable outbox/retry, server-side authorization, normalized unique indexes, concurrency control, and immutable audit storage. These are not part of MB-05–MB-10 frontend implementation.

## Checkpoint and post-Hybrid roadmap

Each MB-05–MB-10 task has its own selective staging and owner-review gate. After Hybrid completion: finish functional UAT H.2.4–H.10, resolve defects, Functional Freeze, create repository/business-rule-backed Operational Dummy Data & Scenario Simulation, perform Full UI/UX Redesign, Final Frontend Acceptance, Backend Development, Frontend-backend Integration, Production UAT, and Deployment. No dummy data or redesign is part of MB-05.

## Self-review

The plan covers all MB-01/MB-02 requirements through foundation, mutation integration, standardization, operational integration, reporting, and regression tasks. It preserves current files and namespaces, explicitly tests the five highest-risk failure modes, and separates frontend MVP limitations from backend production requirements.
