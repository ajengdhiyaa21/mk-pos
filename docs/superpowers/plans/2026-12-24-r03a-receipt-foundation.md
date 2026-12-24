# R03A Receipt Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a browser-local receipt domain that records actual receiving, preserves mutation history, enforces quantity invariants and permissions, and exposes approved receipt quantities for future Pricing integration.

**Architecture:** Create one receipt domain/storage module beside the existing mutation modules. It reads source mutation documents from the existing mutation namespace, stores receipt state and immutable receipt events in a separate versioned namespace, and rejects unsafe or unauthorized operations fail-closed. No UI, Pricing allocation, POS activation, or backend changes are included.

**Tech Stack:** Vanilla JavaScript ES modules, Node test runner, browser `localStorage`, existing mock-auth and mutation-domain conventions.

**Spec:** R03A — Receipt Foundation (owner prompt, 2026-12-24)

## Global Constraints

- Preserve existing mutation storage and records; do not reset or overwrite localStorage.
- Use browser-local persistence only; no database, migration, production auth, Pricing workflow, or POS activation.
- Receipt eligibility requires approved quantity; Hold, rejected, unconfirmed, and unresolved states are not eligible.
- Keep original shipped quantity immutable and preserve event history.
- Enforce authorization in domain operations, not only UI.

## Review Focus

- Duplicate event IDs must be idempotent and never double-count quantity — Task 2 tests duplicate application.
- Unit mismatch and non-integer unit/pcs quantities must fail closed — Task 1 tests quantity validation.
- Storage corruption/write failure must not be repaired or reported as success — Task 2 tests malformed and failed persistence.
- Receipt correction with unknown Pricing allocation must reject safely — Task 3 tests unknown/protected allocation.
- Subsequent receipt after closed shortage must not reopen it silently — Task 3 tests closed shortage behavior.

---

### Task 1: Receipt domain model and invariants

**Files:**
- Create: `web/static/js/core/receipt-domain.mjs`
- Test: `web/static/js/tests/receipt.test.mjs`

**Interfaces:**
- Produces pure helpers `createReceiptState(input)`, `validateReceiptState(state)`, `applyReceiptEvent(state, event)`, and `approvedReceiptQuantity(state)`.
- State preserves `receiptId`, `sourceDocumentId`, `sourceItemId`, shipped/actual/approved/hold/rejected/excess/shortage quantities, unit, snapshots, and event history.

- [ ] **Step 1: Write failing tests** for exact, partial, hold, excess, shortage, unit validation, hold resolution, rejection, and duplicate event behavior.
- [ ] **Step 2: Run `node --test web/static/js/tests/receipt.test.mjs` and verify failure because the receipt module is absent.
- [ ] **Step 3: Implement the pure domain with non-negative quantity checks, unit-aware integer/decimal rules, mutually exclusive buckets, immutable shipped quantity, and idempotent event IDs.
- [ ] **Step 4: Run the focused test and verify all domain assertions pass.

### Task 2: Browser-local receipt repository and authorization

**Files:**
- Create: `web/static/js/core/receipt-storage.mjs`
- Modify: `web/static/js/tests/receipt.test.mjs`

**Interfaces:**
- Produces `RECEIPT_STORAGE_KEY`, `initializeReceiptStore(storage)`, `readReceipt(storage, identity, receiptId)`, `listReceipts(storage, identity)`, `confirmInitialReceipt(storage, identity, input)`, `resolveHold(storage, identity, receiptId, quantity, eventId)`, `rejectHold(storage, identity, receiptId, quantity, reason, eventId)`, and `approvedReceiptSources(storage, identity)`.
- Permission uses `receiving.confirm` for receiving operations and `receiving.correct` for correction operations; existing Penerima identity is the default receiving actor, while Admin/Superadmin retain operational access through existing application permission policy.

- [ ] **Step 1: Write failing repository tests** for persistence, source mutation validation, permission rejection, malformed storage, write failure, stable identity, and existing mutation preservation.
- [ ] **Step 2: Run the focused test and verify expected missing-module failures.
- [ ] **Step 3: Implement versioned envelope storage in a separate namespace, source lookup through `mutation-storage`, fail-closed parsing/writes, and event persistence only after domain validation.
- [ ] **Step 4: Run focused receipt tests and verify persistence/authorization behavior.

### Task 3: Subsequent receipt, shortage/excess, correction, and integration contract

**Files:**
- Modify: `web/static/js/core/receipt-domain.mjs`
- Modify: `web/static/js/core/receipt-storage.mjs`
- Modify: `web/static/js/tests/receipt.test.mjs`

**Interfaces:**
- Adds `receiveSubsequent`, `confirmExcess`, `resolveShortage`, `correctReceipt`, and `approvedReceiptSources` with source document/item identity and destination outlet in every result.
- `correctReceipt` accepts an explicit allocation state; unknown allocation state returns a safe failure.

- [ ] **Step 1: Add failing tests** for multiple subsequent events, partial Hold, excess confirmation, permanent shortage resolution, permanent rejection, correction authorization, protected allocation, unknown allocation, and approved-source contract.
- [ ] **Step 2: Run focused tests and verify each new scenario fails before implementation.
- [ ] **Step 3: Implement event-only updates that preserve history, prevent shortage reopening, protect approved quantity, and return read-only approved source records.
- [ ] **Step 4: Run focused tests and full frontend regression.

### Task 4: Documentation and integrated verification

**Files:**
- Create: `docs/production/receipt-foundation.md`
- Modify: `docs/production/progress.md`
- Modify: `docs/production/roadmap.md`

- [ ] **Step 1: Document approved R03 rules, model, invariants, operations, storage limits, integration contract, and unresolved decisions.
- [ ] **Step 2: Run full Node suite, syntax checks, CSS build, preview/router tests, and `git diff --check`.
- [ ] **Step 3: Review current diff, preserve incomplete backend files, create a separate SHA-256 backup, and report exact proposed checkpoint scope without staging/commit/push.

## Self-review

- All R03A requirements map to domain, storage, contract, tests, or documentation tasks.
- Pricing allocation, POS, receipt UI, and database work are explicitly excluded.
- Existing mutation storage is read-only source input; receipt storage is the only new persistence namespace.
- Unknown allocation and unresolved business cases fail closed rather than inventing policy.
