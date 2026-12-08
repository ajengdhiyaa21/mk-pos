# P4A Mutasi Keluar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement browser-persisted P4A outgoing mutations with validated manual items, draft/sent lifecycle, scoped routing, responsive form representations, and data-driven notes.

**Architecture:** Keep Go/Gin static page rendering and the existing shared layout. Add focused vanilla JavaScript domain modules for routing, schema validation, localStorage repository, numbering, lifecycle transitions, and rendering; use one canonical document state for list, form, review, detail, and note. Keep mock auth in `sessionStorage` unchanged.

**Tech Stack:** Go, Gin, Go `html/template`, Tailwind CSS v4, vanilla JavaScript ES modules, browser `localStorage`/`sessionStorage`, Node built-in test runner, existing print overlay.

**Spec:** `docs/superpowers/specs/2026-12-08-p4a-mutation-out-design.md`; active business requirements in `docs/prototype/requirements.md`.

**Approval:** Approved by user on 8 Desember 2026; technical approvals 5/5; additional revision none. Execution method: Native Execution with internal checkpoints P4A-C1 through P4A-C4. P4A-C1 **COMPLETED — ACCEPTED** pada 2026-12-08 setelah remediation 7/7 findings. C2 **READY AFTER C1 COMMIT AND PUSH**; C3–C4 belum dimulai.

## Global Constraints

- Work only on `prototype/frontend-v2`.
- Do not add dependencies or change framework/lockfiles.
- Do not implement backend, API, database, or production authentication.
- Keep P3 mock authentication and permission matrix unchanged.
- Do not add inventory, FIFO, stock validation, reserved/hold stock, master product/price, or POS linkage.
- Do not implement P4B receiving, discrepancy, follow-up receipt, approval, or final receiving status.
- Use `localStorage` for mutation documents and `sessionStorage` only for mock auth.
- Do not claim prototype numbering or localStorage uniqueness is production-safe.
- Do not commit, push, merge, rebase, or switch branch unless explicitly requested.

## Review Focus

- A malformed or unavailable localStorage must fail safely and preserve an actionable UI state; tests belong to Task 2.
- A draft from another outlet or identity must not be editable or visible; tests belong to Task 3.
- Conditional category/unit changes must clear irrelevant values and never leak asset/bundle data; tests belong to Task 4.
- Duplicate submit and invalid lifecycle transitions must not create duplicate documents; tests belong to Task 5.
- Desktop and mobile renderers must consume the same state and preserve every value across viewport changes; tests and manual checks belong to Task 6.
- Drafts may be empty or incomplete, but must retain valid identity, outlet scope, routing, metadata, and schema structure; tests belong to Task 3.
- A document is visible/editable by permission plus assigned outlet scope, not creator identity alone; tests belong to Task 3 and Task 5.
- Seed initialization must be idempotent and reset must be explicit, namespace-scoped, and produce empty state; tests belong to Task 2.
- A send operation must revalidate the latest stored draft and leave the UI in Draft state on write failure; tests belong to Task 5.

## File Map

- Create: `web/static/js/core/mutation-schema.mjs` — constants, schema version, normalize/parse helpers, safe document shape.
- Create: `web/static/js/core/mutation-routing.mjs` — temporary routing map and destination resolver.
- Create: `web/static/js/core/mutation-numbering.mjs` — internal ID and display number generation with per-origin/date sequence.
- Create: `web/static/js/core/mutation-storage.mjs` — localStorage adapter, namespace, read/write/reset, scope filtering, malformed/write failure handling.
- Create: `web/static/js/core/mutation-domain.mjs` — validation, lifecycle transitions, quantity grouping, draft/send operations.
- Create: `web/static/js/tests/mutation-domain.test.mjs` — Node built-in unit tests for pure logic and storage seams.
- Create: `web/static/js/pages/mutation-list.js` — list rendering, search/filter, actions, empty/error states.
- Modify: `web/static/js/pages/mutation-form.js` — canonical form state, dynamic item fields, responsive rendering, draft/edit/review flow.
- Modify: `web/static/js/app.js` — initialize `mutation-out` and existing `mutation-new` page modules without changing auth behavior.
- Modify: `web/static/js/core/actions.js` only if existing declarative actions conflict with mutation actions.
- Modify: `web/templates/pages/mutation-out.html` — stable list hooks, empty/error containers, action hooks, no hardcoded transaction rows.
- Modify: `web/templates/pages/mutation-new.html` — stable form shell/hooks, conditional field containers, review dialog, no hardcoded transaction values.
- Modify: `web/templates/layouts/base.html` only if dialog or status accessibility hooks require a shared addition.
- Modify: `web/templates/pages/mutation-out.html`/`mutation-new.html` print templates or extract a focused note renderer if the existing static templates cannot consume actual data.
- Test: `internal/router/router_test.go` only for unchanged route/template contracts if rendered hooks need regression coverage.
- Documentation after implementation: `docs/prototype/progress.md` and relevant handover notes.

## Interfaces

The following names are proposed contracts for implementation and must remain consistent across tasks:

```js
const MUTATION_STORAGE_KEY = 'mk-pos.prototype-v2.mutations';
const MUTATION_SCHEMA_VERSION = 1;

resolveDestinations(originOutlet) -> string[];
validateDraft(document) -> { ok: boolean, errors: Record<string, string[]> };
validateForSend(document) -> { ok: boolean, errors: Record<string, string[]> };
groupQuantities(items) -> Array<{ unit: string, label: string, quantity: number }>;
transition(document, nextStatus) -> document | throws MutationTransitionError;
createDraft(input, identity, clock) -> MutationDocument;
sendDraft(document, identity, clock) -> MutationDocument;
readDocuments(storage, identity) -> { ok: boolean, documents: MutationDocument[], error?: string };
writeDocuments(storage, documents) -> { ok: boolean, error?: string };
initializeSeed(storage, seedDocuments) -> { ok: boolean, initialized: boolean, error?: string };
resetDocuments(storage, confirm) -> { ok: boolean, reset: boolean, error?: string };
```

`MutationDocument` must contain an internal ID, display number, status, origin/destination, creator identity snapshot, owner outlet scope, created/updated timestamps, optional sent timestamp, notes, nullable nominal, and item array with stable item IDs. It must not contain stock, FIFO, selling price, or POS references.

## Task 1: Establish pure schema, routing, and numbering contracts

**Files:**

- Create: `web/static/js/core/mutation-schema.mjs`
- Create: `web/static/js/core/mutation-routing.mjs`
- Create: `web/static/js/core/mutation-numbering.mjs`
- Test: `web/static/js/tests/mutation-domain.test.mjs`

**Interfaces:**

- `resolveDestinations('MK3')` returns `['MK2']`.
- Unknown/unmapped origin returns `[]`.
- `createDraft` creates a stable internal ID and `MUT-OUTLET-YYMMDD-SEQ` display number.
- Normalization preserves nullable nominal and removes irrelevant conditional fields.

- [ ] **Step 1: Write failing Node tests** for all seven routing mappings, unknown origin, format `MUT-MK3-261208-001`, per-origin/date sequence, and distinct internal/display IDs.
- [ ] **Step 2: Run `node --test web/static/js/tests/mutation-domain.test.mjs`; verify the new contracts fail before implementation.**
- [ ] **Step 3: Implement schema/routing/numbering modules with no DOM or storage dependency.**
- [ ] **Step 4: Run the focused Node tests and verify PASS.**

## Task 2: Implement safe localStorage repository

**Files:**

- Create: `web/static/js/core/mutation-storage.mjs`
- Modify: `web/static/js/tests/mutation-domain.test.mjs`

**Interfaces:**

- Namespace uses `mk-pos.prototype-v2.mutations`.
- `readDocuments` validates schema and returns only documents scoped to the active identity/outlet.
- `writeDocuments` reports unavailable storage and write failure without throwing into the UI.
- `resetDocuments` requires an explicit caller confirmation and clears only the prototype namespace.

- [ ] **Step 1: Add failing tests** for empty storage, malformed JSON, wrong schema version, storage unavailable, write failure, scope filtering, persistence across reads, idempotent seed initialization, seed numbering collision avoidance, explicit reset confirmation, empty state after reset, and reset isolation.
- [ ] **Step 2: Run the focused Node tests and verify the repository cases fail.**
- [ ] **Step 3: Implement the adapter using injected storage objects so tests do not require a browser.**
- [ ] **Step 4: Run tests and verify malformed data is rejected safely and valid documents round-trip.**

## Task 3: Add domain validation, scope, lifecycle, and quantity grouping

**Files:**

- Create: `web/static/js/core/mutation-domain.mjs`
- Modify: `web/static/js/tests/mutation-domain.test.mjs`

**Interfaces:**

- `validateDraft` accepts incomplete item fields but rejects malformed document structure and invalid owner scope.
- `validateForSend` enforces all P4A field rules.
- `transition` permits only `Draft -> Dalam Pengiriman`.
- `groupQuantities` never combines different units.

- [ ] **Step 1: Add failing tests** for empty/incomplete drafts with valid metadata, invalid structure rejection, all categories, asset requirements, free-text condition, custom units, decimal/integer quantity rules, zero/negative/NaN/Infinity, nominal empty versus zero, irrelevant conditional field clearing, outlet-scope ownership, creator metadata retention, valid/invalid transitions, and grouping `pcs`, `kg`, `unit`, and custom units separately.
- [ ] **Step 2: Run focused tests and verify failure.**
- [ ] **Step 3: Implement pure validation/domain functions using explicit error paths suitable for inline UI messages.**
- [ ] **Step 4: Run tests and verify all domain cases pass.**

## Task 4: Build canonical mutation form state and responsive rendering

**Files:**

- Modify: `web/templates/pages/mutation-new.html`
- Modify: `web/static/js/pages/mutation-form.js`
- Modify: `web/static/js/app.js`
- Test: `web/static/js/tests/mutation-domain.test.mjs` plus rendered source contracts if needed

**Interfaces:**

- Form state is an array of normalized items; desktop table and mobile cards bind to the same item IDs.
- `initMutationForm({ documentId?, identity, repository, clock })` loads a scoped draft or creates a new draft.
- `renderItemFields(item)` exposes category, name, condition, asset/custom bundle fields, quantity, unit/custom unit, and remove action.

- [ ] **Step 1: Add source/contract tests** for stable field names/IDs, all four categories, unit options, `aria-live` validation region, review trigger, and absence of inventory/price/stock fields.
- [ ] **Step 2: Implement canonical state initialization and item add/edit/remove using the existing module entry point.**
- [ ] **Step 3: Implement category/unit transitions that clear irrelevant values and show only applicable fields.**
- [ ] **Step 4: Implement desktop table and mobile card representations without duplicate state.**
- [ ] **Step 5: Add draft save, scoped edit loading, refresh rehydration, and unsaved-change handling.**
- [ ] **Step 6: Run Node tests, Go route tests, and JavaScript syntax checks.**

## Task 5: Implement review, send, list actions, and actual note rendering

**Files:**

- Create: `web/static/js/pages/mutation-list.js`
- Modify: `web/templates/pages/mutation-out.html`
- Modify: `web/templates/pages/mutation-new.html`
- Modify: `web/static/js/pages/mutation-form.js`
- Modify: `web/static/js/app.js`
- Modify: existing print overlay integration only as needed

**Interfaces:**

- `initMutationList({ identity, repository })` renders scoped documents and filters.
- Draft actions: view, edit, delete-confirm, send, preview.
- Sent actions: view and preview/print only.
- Submit lock prevents duplicate send and displays success only after storage succeeds.

- [ ] **Step 1: Add failing tests** for draft creation, edit without renumbering, confirmed deletion, direct send, latest-status revalidation, sent read-only behavior, invalid transition, duplicate submit/double-click, write failure preserving Draft/input, false-success prevention, malformed storage handling, search/filter, empty state, storage error, and actual note values.
- [ ] **Step 2: Run tests and verify failures.**
- [ ] **Step 3: Implement review dialog with focus management, summary by unit, optional nominal, and explicit read-only warning.**
- [ ] **Step 4: Implement repository-backed list rendering and actions.**
- [ ] **Step 5: Replace static print values with escaped document data and Draft/Simulation labels.**
- [ ] **Step 6: Run tests and source checks.**

## Task 6: Accessibility, responsive QA, and regression verification

**Files:**

- Modify only relevant mutation templates/modules discovered in Tasks 4–5.
- Test: `web/static/js/tests/mutation-domain.test.mjs`
- Verify: `internal/router/router_test.go`, existing P3 tests, and manual browser checklist.

- [ ] **Step 1: Review mutation files against the pinned Web Interface Guidelines.**
- [ ] **Step 2: Verify labels, names, focus-visible states, `aria-live`, dialog Escape/focus, button semantics, long free-text wrapping, reduced motion, and no body horizontal overflow.**
- [ ] **Step 3: Run all automated verification:**

```powershell
go test -count=1 ./...
go vet ./...
go build ./...
node --test web/static/js/tests/mock-auth.test.mjs
node --test web/static/js/tests/mutation-domain.test.mjs
node --check web/static/js/app.js
node --check web/static/js/core/mutation-schema.mjs
node --check web/static/js/core/mutation-routing.mjs
node --check web/static/js/core/mutation-numbering.mjs
node --check web/static/js/core/mutation-storage.mjs
node --check web/static/js/core/mutation-domain.mjs
node --check web/static/js/pages/mutation-form.js
node --check web/static/js/pages/mutation-list.js
git diff --check
```

- [ ] **Step 4: Perform manual acceptance at 1440px, 1024px, 768px, 390px, and 360px.**
- [ ] **Step 5: Verify P3 login, permission, sidebar, and existing P2.1 table/drawer behavior are unchanged.**

## Task 7: Documentation and handoff

**Files:**

- Modify: `docs/prototype/progress.md`
- Modify: `docs/prototype/development-handover.md` only if implementation results require a handover update

- [ ] **Step 1: Record P4A implementation scope, tests, manual acceptance, storage limitations, and deferred P4B behavior.**
- [ ] **Step 2: Confirm no P4B or production backend behavior was added.**
- [ ] **Step 3: Run `git diff --check`, `git diff --stat`, and `git status --short --branch`.**

## Execution Checkpoints

Checkpoints are internal gates within P4A and do not create additional roadmap batches. Recommended method: Native Execution, with a user review after each checkpoint. Do not begin the next checkpoint until the user accepts the current checkpoint evidence.

### P4A-C1 — Core Mutation Foundation (Tasks 1–3)

- **Scope:** schema, routing, numbering, storage repository, seed/reset, validation, lifecycle, outlet scope, and quantity grouping.
- **Dependencies:** approved P4A decisions; existing mock-auth identity shape.
- **Expected files:** `mutation-schema.mjs`, `mutation-routing.mjs`, `mutation-numbering.mjs`, `mutation-storage.mjs`, `mutation-domain.mjs`, `mutation-domain.test.mjs`.
- **Automated verification:** focused Node tests, including malformed/unavailable storage and scope/lifecycle cases.
- **Acceptance criteria:** all seven mappings work; IDs/numbers are stable; empty/incomplete drafts are representable; invalid send data is rejected; seed is idempotent; reset is explicit and yields empty state.
- **Stop condition:** any schema, scope, numbering, storage, or domain test fails; do not touch UI tasks.
- **Handoff report:** test command/output, exported interfaces, storage namespace/schema, known localStorage concurrency limitation, and changed-file list.

#### C1 remediation record

Targeted review menemukan tujuh finding: scope-preserving write, strict persisted schema, initialization write failure, seed numbering collision, creator/outlet consistency, unavailable-storage classification, dan regression coverage. Remediation menambahkan repository-level operations `listDocuments`, `readDocumentById`, `createDraft`, `updateDraft`, `deleteDraft`, `directSend`, dan `sendDraft`; memperketat persisted envelope/document/item validation; memindahkan initialized state dan numbering metadata ke satu envelope; serta mempertahankan reset empty state tanpa reseed. Low-level `writeDocuments` dipertahankan untuk storage seam dan bukan kontrak UI application-facing.

Verification aktual setelah remediation: **18/18 mutation tests dan 26/26 seluruh Node tests PASS**, syntax checks PASS, `go test -count=1 ./...`, `go vet ./...`, dan `go build ./...` PASS. Explicit user acceptance **5/5 APPROVED** pada 2026-12-08. Browser acceptance **NOT TESTED** dan UI integration tetap berada di checkpoint berikutnya. localStorage tetap bukan transactional database dan concurrent read-modify-write lintas tab/browser/perangkat belum dijamin.

#### C1 acceptance record

P4A-C1 Task 1–3: **COMPLETED — ACCEPTED**. C1 implementation baseline: `6db073124a7abd4c676c2da14916833e9d37d589`; implementation commit dan push masih **PENDING** dan tidak diklaim telah dibuat. `numbering.usedNumbers` dipertahankan saat reset bersama `initialized: true`; karena itu nomor lama tidak digunakan ulang dan seed tidak muncul kembali setelah refresh. Remaining business decisions, temporary routing distinction, mock-auth limitation, dan reset UI authority tetap dipertahankan.

Mutation test evidence (18/18): temporary routing accepts approved origins and rejects unsupported origins; document schema separates stable internal ID and display number; draft creation allocates a stable number and send enforces scope and submission rules; number allocator increments by origin and date and does not reuse deleted sequence; draft validation accepts empty items but requires identity scope and routing; submission validation enforces category, asset, unit and quantity rules; irrelevant conditional fields are removed during normalization; quantity grouping keeps units separate and normalizes custom labels; lifecycle permits draft to sent and rejects reverse transition; storage initializes seed once, persists documents, scopes reads and resets to empty; malformed storage is reported without overwrite; repository preserves unrelated outlets and enforces document scope; repository lifecycle revalidates latest status and preserves number on update; direct send persists a sent document only after submission validation; invalid persisted status is rejected instead of normalized to Draft; invalid persisted numbering metadata is rejected; invalid seed is rejected without initializing the namespace; storage failures return errors without false success.

Finding mapping: C1-F01 is covered by repository scope preservation and lifecycle tests; C1-F02 by invalid persisted status, numbering metadata, malformed storage, and invalid seed tests; C1-F03 by storage failure/no-false-success tests; C1-F04 by allocator, seed, and numbering metadata tests; C1-F05 by draft scope validation and repository scope tests; C1-F06 by malformed storage and storage failure tests; C1-F07 by the complete 18-test mutation suite and 26-test Node regression suite.

### P4A-C2 — Mutation Form & Draft (Task 4)

- **Scope:** canonical form state, desktop/mobile representations, conditional fields, draft creation/editing, refresh rehydration, and unsaved-change handling.
- **Dependencies:** C1 interfaces and active identity from P3.
- **Expected files:** `mutation-new.html`, `mutation-form.js`, `app.js`, and focused tests/contracts.
- **Automated verification:** Node domain tests, JavaScript syntax checks, Go route/template tests.
- **Acceptance criteria:** one state drives table/card views; category/unit transitions clear irrelevant values; draft can be empty/incomplete but remains structurally valid; assigned outlet and routing are readonly/scoped; no input loss at viewport changes.
- **Stop condition:** canonical state diverges between desktop/mobile, scope is bypassable, or draft reload loses values.
- **Handoff report:** form state contract, responsive behavior evidence, validation/error hooks, and known UI limitations.

### P4A-C3 — Submission, List & Nota (Task 5)

- **Scope:** review, confirmation, submit, dynamic list, search/filter, draft/sent actions, and actual note rendering.
- **Dependencies:** C1 repository/domain and C2 form state.
- **Expected files:** `mutation-list.js`, `mutation-out.html`, `mutation-new.html`, `mutation-form.js`, `app.js`, and print integration if needed.
- **Automated verification:** lifecycle, latest-status, duplicate-submit, write-failure, search/filter, and note-data tests.
- **Acceptance criteria:** sent state is written only after successful persistence; failed writes preserve Draft/input; sent documents are read-only; numbering remains stable; note values come from actual document; no false success toast; malformed storage is not silently overwritten.
- **Stop condition:** any persistence, lifecycle, duplicate-submit, or actual-note test fails.
- **Handoff report:** state transition matrix, storage failure behavior, list action matrix, note rendering evidence, and changed-file list.

### P4A-C4 — Integration & Acceptance (Tasks 6–7)

- **Scope:** accessibility review, responsive QA, P3/P2.1 regression verification, documentation, and manual acceptance.
- **Dependencies:** C1–C3 accepted by user.
- **Expected files:** relevant mutation templates/modules and documentation only.
- **Automated verification:** full Go/Node/syntax/diff command set in Task 6.
- **Acceptance criteria:** manual tests pass at 1440, 1024, 768, 390, and 360px; P3 auth/sidebar and P2.1 drawer/table behavior remain intact; no body horizontal overflow; all documented P4A rules pass.
- **Stop condition:** any regression, accessibility failure, storage false-success, or scope violation.
- **Handoff report:** complete test evidence, manual checklist results, limitations, rollback scope, and explicit request for P4A acceptance.

## Manual Acceptance Checklist

- [ ] Pengirim login and sees assigned origin outlet readonly.
- [ ] Routing destination is limited to the approved mapping.
- [ ] Unknown/no-route origin blocks creation with actionable error.
- [ ] New draft receives stable number and survives refresh.
- [ ] Draft can be edited without changing its number.
- [ ] Four categories and conditional fields behave correctly.
- [ ] Standard and custom units validate correctly.
- [ ] Decimal kg/custom quantities behave correctly; invalid numeric values are rejected.
- [ ] Quantity summary groups units separately.
- [ ] Draft deletion requires confirmation and does not reuse its number.
- [ ] Direct send opens review and creates `Dalam Pengiriman` only after confirmation.
- [ ] Sent documents are read-only and cannot be deleted/resubmitted.
- [ ] List search/filter and empty/error states work from actual stored documents.
- [ ] Note preview uses actual document data and distinguishes empty nominal from zero.
- [ ] Logout/login preserves prototype transaction data while enforcing outlet scope.
- [ ] Desktop/tablet/mobile representations preserve the same values.
- [ ] No stock, FIFO, hold, master data, or POS references appear.

## Definition of Done

- All approved P4A decisions are implemented exactly.
- All domain/storage tests pass.
- Existing P3/P3.1 and P2.1 tests pass.
- Manual acceptance passes at required viewport sizes.
- No backend/API/database/auth production behavior is added.
- Documentation records actual evidence and remaining limitations.
- User explicitly accepts P4A before P4B planning begins.

## Rollback Considerations

- Keep mutation storage behind one adapter so prototype data can be reset without touching auth session data.
- Preserve existing templates and print IDs until the replacement renderer passes acceptance.
- If implementation is rejected, revert only P4A files and leave P3/P3.1 auth and permission files unchanged.
