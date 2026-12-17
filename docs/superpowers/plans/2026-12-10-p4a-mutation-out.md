# P4A Mutasi Keluar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement browser-persisted outgoing mutation documents with scoped routing, validated manual items, Draft/`Dalam Pengiriman` lifecycle, dynamic list/detail/note behavior, and preserved main visual structure.

**Architecture:** Selectively reuse verified previous C1 schema, routing, numbering, storage, domain, and tests; adapt identity and scope to active P3. Treat previous uncommitted C2 as reference only, then build current form/list controllers against active main-preserved templates with one canonical document state.

**Tech Stack:** Go/Gin/html/template, Tailwind CSS 4.3.5, vanilla JavaScript ES modules, browser `localStorage` for mutations, `sessionStorage` for P3 auth, Node built-in test runner, existing overlay/print utilities.

**Spec:** `docs/superpowers/specs/2026-12-10-p4a-mutation-out-design.md`

## Global Constraints

- Work only on `prototype/main-preserved` from `51307e19f2888167ada8f86fad1c66d2539c9eb9`.
- Preserve original main visual language and approved P3 login/profile baselines.
- Reuse previous logic selectively; no wholesale copy, merge, or cherry-pick.
- Use active P3 authentication, permission names, session contract, and assigned outlet scope.
- Use `localStorage` for mutation documents and `sessionStorage` only for mock authentication.
- No dependencies, backend/API/database, production authentication, inventory, stock, FIFO, price master, POS linkage, receiving, discrepancy, approval, or cancellation.
- No role switcher, outlet switcher, unrestricted origin choice, global CSS changes, or unapproved redesign.

## Review Focus

- Malformed/unavailable LocalStorage preserves actionable UI state and never reports false success; Task 1 tests.
- Documents from another outlet are never visible, editable, deletable, or sendable; Tasks 1–2 tests.
- Category/unit changes clear irrelevant fields; Task 2 tests.
- Duplicate submits and invalid transitions do not create duplicates; Task 3 tests.
- Desktop/mobile representations consume one canonical state without value loss; Task 2 tests/manual checks.
- Notes use persisted numbers/data and blank receiver signatures; Task 3 tests.

---

## File Map and Interfaces

Create or modify only these active-workspace files:

- Create: `web/static/js/core/mutation-schema.mjs`, `mutation-routing.mjs`, `mutation-numbering.mjs`, `mutation-storage.mjs`, `mutation-domain.mjs`.
- Create/modify: `web/static/js/core/mutation-form-state.mjs`.
- Create: `web/static/js/pages/mutation-list.js`.
- Modify: `web/static/js/pages/mutation-form.js`, `web/static/js/app.js`, `web/templates/pages/mutation-new.html`, `web/templates/pages/mutation-out.html`.
- Modify `web/static/js/core/overlay.js` only if existing print integration cannot safely render escaped note data.
- Test: `web/static/js/tests/mutation-domain.test.mjs` and focused source contracts where needed.
- Documentation after acceptance: `docs/prototype/progress.md`.

Stable contracts:

```js
resolveDestinations(originOutlet) -> string[];
validateDraft(document) -> { ok, errors };
validateForSend(document) -> { ok, errors };
groupQuantities(items) -> Array<{ unit, label, quantity }>;
readDocuments(storage, identity) -> { ok, documents, error? };
readDocumentById(storage, identity, documentId) -> document | null;
listDocuments(storage, identity) -> { ok, documents, error? };
createDraft(storage, input, identity, clock) -> result;
updateDraft(storage, documentId, patch, identity, clock) -> result;
deleteDraft(storage, documentId, identity) -> result;
directSend(storage, input, identity, clock) -> result;
sendDraft(storage, documentId, identity, clock) -> result;
```

The document contains a separate internal ID and persisted `MUT-OUTLET-YYMMDD-SEQ` number, status, origin/destination, creator snapshot, owner outlet, timestamps, notes, nullable nominal, and stable item IDs. It contains no stock, FIFO, selling price, or POS references.

Active storage key is `mk-pos.main-preserved.mutations`; the previous prototype key is never read or migrated. `readDocuments` is a compatibility helper; page controllers use `listDocuments`. `writeDocuments` is a test seam and is not exposed to UI. Public failures distinguish not-found, unauthorized, malformed storage, unavailable storage, write failure, invalid input, invalid transition, and duplicate without exposing unauthorized document details.

## P4A-C1 — Mutation Foundation

**Objective:** Establish active-compatible schema, routing, numbering, LocalStorage repository, scope, lifecycle, and domain validation without UI changes.

**Selective reuse/adaptation:** Reuse previous committed C1 modules and tests; adapt creator/session identity to active `mock-auth.mjs`, require `mutation-out`, preserve repository operations and default-deny outlet scope. Previous C2 is not used here.

**Files:** five core modules above plus `web/static/js/tests/mutation-domain.test.mjs`.

**Tasks:**

- [x] Write failing tests for seven routing mappings, unknown-route denial, numbering format/stability/non-reuse, schema normalization, malformed envelope, unavailable/write-failing storage, idempotent seed/reset, scope filtering, repository lifecycle, quantity grouping, and all send validation rules.
- [x] Add nominal tests: empty=`null`, zero and positive safe integers valid, `Number.MAX_SAFE_INTEGER` valid, fractional/negative/NaN/Infinity/non-numeric/unsafe values invalid, persisted invalid nominal rejected, and no rounding or truncation.
- [x] Add repository contract tests for `listDocuments`, `readDocumentById`, `createDraft`, `updateDraft`, `deleteDraft`, `directSend`, and `sendDraft`, including safe not-found/unauthorized/storage/write/invalid-input/lifecycle reasons.
- [x] Add exact-envelope tests for `{schemaVersion, initialized, numbering:{usedNumbers}, documents}`, first-init-only seed, initialized-empty no reseed, reset preserving used numbers, reset isolation, malformed no-overwrite, and failed-write no-success.
- [ ] Run `node --test web/static/js/tests/mutation-domain.test.mjs`; confirm failure before implementation.
- [ ] Implement pure schema/routing/numbering and injected-storage repository/domain contracts.
- [x] Verify LocalStorage uses only `mk-pos.main-preserved.mutations`; auth remains untouched and previous prototype data is never migrated.
- [ ] Run focused Node tests and `node --check` for all new modules.

**Business rules:** origin derives from assigned outlet; destination follows the seven temporary mappings; drafts may be incomplete; send requires valid items; nominal preserves empty versus zero; deleted numbers are not reused.

**Acceptance:** all C1 tests pass and no templates/CSS change.

**Risks/limitations:** LocalStorage is not transactional; cross-tab atomicity and production-global numbering are not guaranteed.

**Stop condition:** Any schema, storage, scope, numbering, or domain failure blocks C2.

## P4A-C2 — Mutation Form and Draft Management

**Objective:** Make current `/mutasi/baru` functional while preserving its existing card/table/button/icon/layout structure.

**Files:** `mutation-form-state.mjs`, `mutation-form.js`, `mutation-new.html`, `app.js` initialization only, and focused tests.

**Tasks:**

- [ ] Add failing tests/source contracts for canonical state, stable item IDs, Keterangan, four categories, units/custom units, conditional clearing, `aria-live` errors, review trigger, and no inventory/price/stock fields.
- [ ] Add C2 nominal tests for create, draft edit, and review state, covering null/zero/positive/invalid values and precision preservation.
- [ ] Implement one state consumed by desktop table and mobile cards; add Keterangan and approved conditional fields with existing visual classes.
- [ ] Integrate active `readSession()`/`getIdentity()` and scoped create/update draft operations; keep origin readonly and destination routing-controlled.
- [ ] Implement save/reload/edit without renumbering, explicit delete-confirmation boundary, and unsaved-change protection.
- [ ] Run Node, Go route/template, and JavaScript syntax checks.

**Acceptance:** Pengirim can save incomplete drafts, reload/edit them, change category/unit without stale data, and retain values across responsive representations.

**Risks/limitations:** Existing dense markup requires stable hooks; no global CSS or design-system changes.

**Stop condition:** Scope bypass, state divergence, value loss, stale conditional fields, or unintended visual drift.

## P4A-C3 — Submission, Dynamic List, Detail and Mutation Note

**Objective:** Replace static mutation data with persisted list/detail/review/send behavior and the approved temporary administrative note.

**Files:** `mutation-list.js`, `mutation-out.html`, `mutation-new.html`, `mutation-form.js`, `app.js`, optional `overlay.js`, focused tests.

**Tasks:**

- [ ] Write failing tests for direct send, draft send/edit/delete, latest-status revalidation, duplicate submit, write failure, scope filtering, search/filter, empty/error states, and persisted note values.
- [ ] Add note tests for persisted number, Draft date label versus shipment date, item detail completeness, grouped quantities, optional nominal, shipping notes, blank receiver signature, and absence of sales/receipt fields.
- [ ] Add explicit tests for `DRAFT — BELUM DIKIRIM`, document/creation-date labeling, sent shipment-date labeling, shared preview/print representation, and no generated number during preview.
- [ ] Implement scoped list rendering, search/month/status filters, and draft/sent action matrices; nominal is not list aggregation or a filter.
- [ ] Implement review confirmation showing origin, destination, item count, grouped quantities, optional nominal, notes, and readonly warning.
- [ ] Implement A4 portrait print/preview using escaped persisted data: `PT. MK NAYAN`, `NOTA MUTASI BARANG`, number, dates, outlets, sender, status, full item details, summary, notes, and blank sender/receiver signature spaces.
- [ ] Lock submit during persistence and show success only after successful write.
- [ ] Run Node tests, route tests, syntax checks, and source contracts.

**Acceptance:** direct send and draft send persist once; failed writes preserve input; sent docs are readonly; note never regenerates numbers and contains no sales semantics.

**Risks/limitations:** note is temporary and not official; print behavior depends on existing overlay; LocalStorage remains prototype persistence.

**Stop condition:** false success, duplicate send, scope leak, editable sent document, generated note number, missing item data, or sales terminology.

## P4A-C4 — Verification, Acceptance and Finalization

**Objective:** Verify P4A and preserve P3/P2 behavior and approved visual baseline.

**Files:** relevant mutation files only during implementation; `docs/prototype/progress.md` after actual results.

**Tasks:**

- [ ] Run `node --test web/static/js/tests/mock-auth.test.mjs` and mutation tests.
- [ ] Run `node --check` for all changed JavaScript/MJS files.
- [ ] Run `go test -count=1 ./...`, `go vet ./...`, `go build ./...`, and `git diff --check`.
- [ ] Verify P3 login/session/logout/permission/outlet behavior and existing POS/report/mutation-in pages.
- [ ] Perform manual lifecycle, scope, validation, note, failure-state, and responsive acceptance at 1440, 1024, 768, 390, and 360 px.
- [ ] Compare mutation pages against main; report any visual difference beyond approved fields/states.
- [ ] Update progress only with actual results, deferred P4B scope, limitations, and user acceptance.
- [ ] Stop after the C4 report and wait for explicit user approval; passing tests never auto-start the next checkpoint.

**Acceptance:** all automated checks and manual acceptance pass; no P3/P2 regression or unapproved visual drift; user accepts P4A.

**Stop condition:** Any failed verification, unverified browser claim, regression, or unresolved scope issue prevents finalization.

## Approved, open, and blocked decisions

Approved: temporary seven-route mapping, Draft/`Dalam Pengiriman`, direct send, stable numbering, item/category/unit rules, active namespace `mk-pos.main-preserved.mutations`, scoped repository, administrative note format, A4 portrait, blank receiver signature, no sales semantics, and nominal only in detail/review/note.

Open: official routing, official note format, permanent-loss SOP, transfer verification authority, nominal reporting use, sent-document cancellation, P4B receiving/discrepancy behavior, and production auth/API/database.

Technical limitations: browser automation is unavailable; LocalStorage quota/corruption/cross-tab concurrency remain prototype limitations; previous C2 is uncommitted reference only. The final approved nominal policy is safe-integer Rupiah with no artificial business maximum. Official company monetary and note formats remain open decisions.

## Mandatory checkpoint gate

Before every checkpoint: verify workspace, branch, and tree; execute only that checkpoint; run its tests; review actual changed files and visual impact; report results and limitations; then stop and wait for explicit user approval. C1 must not modify templates, page controllers, CSS, or shared authentication. C2/C3 must preserve the approved main visual baseline. No commit, push, or merge is authorized by this plan.

P4A-C1 implementation is authorized by the user's final design approval; subsequent checkpoints remain explicitly approval-gated.
## C2 remediation amendment

Implement the approved additive `shipmentAt` and `senderName` fields through the existing C1 schema/storage/domain contracts. Preserve schema version 1 and legacy documents; do not reset or migrate storage. Update the existing main-preserved form through stable runtime hooks: trusted origin, routed destination, editable date/time, free-text sender, eight-column table, mandatory indicators, and main-style action controls. Draft saves remain incomplete-friendly; C3 submission remains disabled. Add focused tests for restoration, invalid values, sender/date validation, stable numbering, and retry conflicts.
