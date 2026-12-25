# Accelerated Functional Frontend Completion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete the development-preview functional frontend across receiving, pricing, POS, reports, dashboard, and role verification using persisted repositories and approved contracts.

**Architecture:** Extend existing domain/storage modules first, then connect page modules to those repositories. Every operational flow must persist immutable or versioned records, enforce actor/outlet scope at the repository boundary, and expose distinct empty/error states. Existing visual components and mock authentication remain the frontend-preview boundary.

**Tech Stack:** Vanilla JavaScript ES modules, Node test runner, Tailwind CSS, Go frontend preview/router/render/handler tests, browser localStorage isolated in tests.

**Spec:** Owner instruction in the current conversation; approved R03A/R03B documentation under `docs/production/`.

## Global Constraints

- Stay on `production/mvp`; expected starting HEAD is `617f3088e421539f2a09e49d2f973b24d57069c9`.
- Do not change production backend, authentication, database, migrations, or browser owner storage.
- Use existing repositories and namespaces; no static operational fallback or synthetic history.
- Use TDD RED-GREEN-REFACTOR and run full regression after every phase.
- Browser testing remains NOT VERIFIED when no usable Playwright runtime exists.
- Checkpoint commits/pushes are development checkpoints, not production readiness or final owner acceptance.

## Review Focus

- Malformed or unavailable storage must show an error and never become an empty state; test each repository boundary.
- Cross-outlet actor access must be denied for list, detail, mutation, pricing, and sale; test direct IDs as well as list reads.
- Retry/double-click must be idempotent and must not duplicate receipts, prices, or sales; test same stable request identity.
- Quantity and unit edge cases (zero, fractional unit, excess, shortage, overflow) must fail closed or follow the approved bucket contract; test domain and persistence.
- Historical snapshots must remain unchanged after later correction or price changes; test immutable record reads.

---

### Task 1: Initial checkpoint and receiving completion

**Files:**
- Modify: existing receiving/receipt domain, storage, page, tests, and production documentation.
- Test: `web/static/js/tests/receipt.test.mjs`, `web/static/js/tests/receiving-integration.test.mjs`.

**Interfaces:**
- Consumes existing `confirmReceiptBatch`, `listReceipts`, mutation source verification, and mock-auth scope.
- Produces lifecycle/status helpers, Hold/shortage operations, sender read-only monitoring, and receipt history APIs.

- [ ] Audit and verify current working tree, backup manifest, and 95-test regression.
- [ ] Add RED tests for lifecycle, partial batch, Hold reasons/resolution, shortage resolution, history, sender monitoring, and status persistence.
- [ ] Implement minimal repository/domain contracts with fail-closed unresolved excess/allocation behavior.
- [ ] Connect receiving UI to actual balances, batch confirmation, Hold/shortage actions, and history.
- [ ] Run full regression, CSS/Go/diff checks, create exact manifest, commit, push, and verify remote.

### Task 2: Pricing repository and queues

**Files:** `web/static/js/core/pricing-storage.mjs`, `web/static/js/core/pricing-domain.mjs`, pricing pages/templates, pricing tests.

**Interfaces:**
- Consumes approved receipt quantities from Task 1.
- Produces outlet-scoped pricing queue, price records/history, correction contract, and available priced quantity for POS.

- [ ] Add RED tests for approved-only eligibility, partial pricing, kg condition groups, unit identity, outlet separation, corrections, reasons, duplicate allocation, and storage failure.
- [ ] Implement repository/domain and connect MK2/MK5 pricing pages without re-enabling deprecated tabs.
- [ ] Verify and checkpoint.

### Task 3: POS catalog and atomic sales

**Files:** `web/static/js/core/sales-storage.mjs`, `web/static/js/core/sales-domain.mjs`, POS pages/templates, POS tests.

**Interfaces:**
- Consumes priced available quantities from Task 2.
- Produces immutable sales snapshots, availability reduction, receipt FIFO allocation, payment verification, notes, and history records.

- [ ] Add RED tests for catalog scope, cart totals, payment permission, revalidation, overselling, duplicate transaction, FIFO, asset identity, persistence, and print model.
- [ ] Implement atomic development-preview sale persistence and connect POS UI.
- [ ] Verify and checkpoint.

### Task 4: Reports, history, activity, and dashboard

**Files:** existing report/history/activity/dashboard page modules/templates plus reporting repository helpers and tests.

**Interfaces:**
- Consumes persisted mutation, receipt, pricing, sales, and activity records from earlier tasks.
- Produces scoped summaries, filters, details, empty/error states, and approved print models.

- [ ] Add RED tests for actual-record summaries, date/status/outlet filters, unresolved/resolved discrepancies, immutable snapshots, and activity provenance.
- [ ] Implement page integrations and dashboard visibility by role.
- [ ] Verify and checkpoint.

### Task 5: Integrated role/navigation verification and final checkpoint

**Files:** route/permission tests, documentation, all changed modules as needed.

- [ ] Add RED tests for every role, direct URL, button visibility, outlet scope, logout, and multi-role union.
- [ ] Run complete automated verification, syntax, CSS, Go, HTTP smoke, and diff checks.
- [ ] Perform final self-review against this plan and record deferred limitations.
- [ ] Push final development checkpoint and verify local/remote identity.
- [ ] Produce consolidated PC-office UAT checklist; do not claim production readiness.
