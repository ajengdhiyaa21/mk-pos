# P4A Mutasi Keluar Design Specification

Status: DESIGN SPECIFICATION — DRAFT FOR USER REVIEW
Workspace: `C:\xampp\htdocs\mk-pos\mk-pos-main-preserved`
Branch: `prototype/main-preserved`
Baseline: `51307e19f2888167ada8f86fad1c66d2539c9eb9`
Visual baseline: `58d6871cb25e50f644ef288e8f89e5d4a9f917c0`

## Intent

Implement the P4A outgoing mutation workflow as a browser-only prototype. A Pengirim can create a scoped mutation document, save an incomplete draft, review it, and send it into the `Dalam Pengiriman` state. The list, form, detail, and mutation note must be driven by persisted document data while preserving the existing main-preserved visual language.

The implementation will selectively reuse the verified mutation foundation from the read-only `prototype/frontend-v2` workspace. It will not copy templates, merge branches, or treat the previous uncommitted C2 work as accepted.

## Goals

- Make `/mutasi-keluar` a LocalStorage-backed, assigned-outlet-scoped document list.
- Make `/mutasi/baru` a functional manual mutation form using one canonical document state.
- Support Draft and `Dalam Pengiriman` lifecycle states.
- Support direct send, draft save/edit/delete, detail, review confirmation, and mutation note preview/print.
- Preserve P3 authentication, permission names, session behavior, role union, and assigned outlet scope.
- Preserve main visual structure, tables, cards, buttons, icons, typography, spacing, responsive behavior, header, sidebar, login, and profile dropdown.
- Provide automated tests for schema, routing, numbering, storage, domain rules, lifecycle, scope, form state, and regression behavior.

## Non-goals and anti-goals

- No backend, API, database, or production authentication.
- No inventory, stock balance, FIFO, reservation, stock decrement, product master, price master, or POS linkage.
- No receiving, discrepancy resolution, follow-up receipt, approval workflow, cancellation of sent documents, or final receiving status; those belong to P4B or later approved decisions.
- No changes to P3 permission matrix or authentication business logic.
- No role switcher, outlet switcher, or freely editable origin outlet.
- No redesign or modernization of shared workspace pages.
- No wholesale reuse of previous prototype templates or CSS.

## Approaches considered

### A. Selective modular reuse — approved

Reuse the previous verified C1 modules for schema, routing, numbering, storage, domain validation, and tests. Reuse C2 form-state logic only after compatibility review, then adapt all identity/session calls to the active P3 fixtures and integrate with current main-preserved templates.

This minimizes duplicated business logic and preserves the existing UI. The tradeoff is that every reused interface must be checked against the active P3 identity shape and current route/permission names.

### B. Reimplement the mutation foundation in the active workspace

Recreate the same contracts locally using the previous source only as a reference. This would isolate the active branch from prototype history but duplicates already verified logic and increases the chance of rule drift.

### C. Server-backed mutation handlers

Add Go providers or APIs for mutation persistence. This does not fit the approved browser-only prototype boundary and would introduce backend scope prematurely.

**Decision:** Use A. The user approved selective reuse modular. Previous C1 is treated as verified logic; previous C2 is treated as unaccepted reference material requiring adaptation and fresh tests.

## Current implementation findings

### Active workspace

- `internal/router/pages.go` exposes `/mutasi-keluar` and `/mutasi/baru` with keys `mutation-out` and `mutation-new`.
- `web/templates/pages/mutation-out.html` is a static list with summary cards, search/filter controls, table rows, and `/mutasi/baru` action.
- `web/templates/pages/mutation-new.html` is a static main-style form with shipment information and item table, but hardcoded values and no persistence.
- `web/static/js/pages/mutation-form.js` currently contains a small legacy initializer and is not a P4A repository-backed implementation.
- `web/static/js/core/actions.js`, `overlay.js`, and `toast.js` provide shared declarative actions and print/modal/toast behavior that must remain compatible.
- `web/static/js/core/mock-auth.mjs` is the active P3 authentication source of truth; mutations must consume its trusted identity returned by `readSession()`/`getIdentity()` and the `mutation-out` permission.

### Previous prototype

- Previous HEAD is `e2a49a7e7a9c04e1424b7f83c190657994d56116`.
- C1 mutation modules are committed in that reference and include schema, routing, numbering, storage, domain, and tests.
- Previous working tree contains uncommitted C2 changes to mutation schema, form state, mutation form, mutation template, tests, and documentation. These are not accepted implementation and will only be mined selectively.
- Previous design and plan documents are approved references, but actual source and test behavior are the authority for reuse compatibility.

## Selective reuse matrix

| Previous source | Responsibility | Status | P3 compatibility | Required adaptation | Tests | Action |
|---|---|---|---|---|---|---|
| `web/static/js/core/mutation-schema.mjs` | Schema version, categories, units, normalization, persisted shape | C1 committed/verified | Identity snapshot must be derived from active P3 identity | Preserve schema, confirm creator snapshot does not become an auth source; reject malformed persisted data | C1 mutation tests | REUSE WITH ADAPTATION |
| `web/static/js/core/mutation-routing.mjs` | Temporary origin-to-destination map | C1 committed/verified | Independent of roles; origin comes from assigned outlet | Keep seven approved mappings and unknown-route deny behavior | Routing tests | REUSE AS-IS |
| `web/static/js/core/mutation-numbering.mjs` | Stable display number and sequence allocation | C1 committed/verified | Independent of auth | Preserve `MUT-OUTLET-YYMMDD-SEQ`, stable number, no reuse of deleted numbers | Numbering tests | REUSE AS-IS |
| `web/static/js/core/mutation-storage.mjs` | Versioned LocalStorage envelope, scope, repository operations, failure handling | C1 committed/verified | Replace any prototype identity assumptions with active P3 identity contract; enforce `mutation-out` and assigned outlet | Keep scoped list/read/create/update/delete/direct-send/send-draft API and no false success | Storage/scope/lifecycle tests | REUSE WITH ADAPTATION |
| `web/static/js/core/mutation-domain.mjs` | Draft/send validation, lifecycle, quantity grouping | C1 committed/verified | Permission and outlet checks must match P3 `mutation-out` and assigned outlet | Preserve business rules; use active identity snapshot and default-deny behavior | Domain tests | REUSE WITH ADAPTATION |
| `web/static/js/core/mutation-form-state.mjs` | Canonical form state and conditional field normalization | Previous C2 uncommitted | Must use active P3 identity and current template hooks | Treat as reference; port only tested logic and add current tests for field clearing and state continuity | Form-state tests | REUSE WITH ADAPTATION |
| `web/static/js/pages/mutation-form.js` | DOM rendering, item rows/cards, draft loading | Previous C2 uncommitted | Current active page and P3 shell differ from previous prototype | Do not copy wholesale; integrate focused render/controller behavior into active main template | Render/source contract and manual tests | REIMPLEMENT selectively |
| `web/static/js/tests/mutation-domain.test.mjs` | Unit/regression coverage | C1 committed plus C2 uncommitted additions | Must assert active P3 identity and eight-account fixtures | Port tests selectively; remove assumptions about previous prototype identities | Node built-in test runner | REUSE WITH ADAPTATION |
| Previous mutation templates/CSS | Visual presentation | Previous prototype and/or uncommitted | Not compatible with strict main-preserved visual source of truth | Do not copy; use active templates and existing classes/icons | Rendered route tests/manual review | DO NOT REUSE |

## Active authentication and permission contract

- Origin outlet is `getIdentity(readSession()).outlet`; users cannot edit it.
- Mutation access requires the active P3 identity to have `mutation-out`.
- P3 route protection remains authoritative for `/mutasi-keluar` and `/mutasi/baru`.
- The repository must apply outlet scope to every read and write: only documents with `ownerOutlet === identity.outlet` are visible or mutable.
- Stored creator metadata is an audit snapshot, not a trusted permission source.
- Management is permitted by the approved P3 matrix to monitor reports but does not receive `mutation-out` automatically unless the active matrix explicitly says so; no new permission is added by P4A.
- No authentication or session schema changes are allowed.

## Approved business rules

### Routing

- `MK1`, `MK3`, and `MKM4` route to `MK2`.
- `MKM6`, `MK7`, `MKM1`, and `MKM2` route to `MK5`.
- Unknown routing denies creation; there is no silent fallback.
- A single destination is auto-selected and readonly; multiple destinations render a dropdown.
- MK2/MK5 do not create outgoing mutations for their own goods under the temporary mapping.

### Lifecycle

- States are `Draft` and `Dalam Pengiriman`.
- Direct send is allowed without saving Draft first.
- Drafts may be edited or deleted with confirmation.
- Sent documents are readonly.
- No sent-document cancellation.

### Numbering

- Display format: `MUT-OUTLET-YYMMDD-SEQ`.
- Sequence is scoped by origin outlet and date.
- Number is generated on first successful save or direct send.
- Number remains stable after edit.
- Internal document ID is separate.
- Deleted numbers are never reused.
- This is prototype-local numbering, not production-global uniqueness.

### Items and quantities

- Categories: Barang Dagangan, Aset/Barkas, Residu/Ex Property, Dus/Duplek.
- Fields: category, free-text name, Keterangan, conditional asset/bundle information, quantity, unit, and custom unit.
- Asset number is required for Aset/Barkas and optional for Residu/Ex Property.
- Dus/Duplek supports free-text bundle information.
- Positive numeric quantities only; `pcs`, `unit`, and `ikat` require integers; `kg` and custom units allow positive decimals.
- `Lainnya` requires a custom unit.
- Conditional values are cleared when the category/unit changes.
- Quantity summaries group compatible units and never combine incompatible units.

### Nominal and storage

- Optional document-level nominal preserves empty versus zero.
- Nominal is not sales revenue and is not automatically priced or valued.
- Documents use versioned LocalStorage; authentication remains in SessionStorage.
- Storage errors, malformed data, and write failures remain actionable and must not produce false success.
- Storage reset, if exposed, is explicit and namespace-scoped; it must not clear authentication or other application data.

### Review and note

- Review shows origin, destination, item count, grouped quantities, optional nominal, and relevant document data.
- Sending warns that sent documents cannot be edited.
- Success appears only after persistence succeeds.
- Mutation note/print displays actual saved data, status, and prototype simulation label; empty nominal is not shown ambiguously as zero.

## Checkpoints

### P4A-C1 — Mutation Foundation

**Objective:** Establish active-compatible schema, routing, numbering, LocalStorage repository, lifecycle, scope, and domain validation without changing UI.

**Scope:** Selectively port C1 modules and tests; adapt identity and permission contracts to P3.

**Proposed files:**

- Create: `web/static/js/core/mutation-schema.mjs`
- Create: `web/static/js/core/mutation-routing.mjs`
- Create: `web/static/js/core/mutation-numbering.mjs`
- Create: `web/static/js/core/mutation-storage.mjs`
- Create: `web/static/js/core/mutation-domain.mjs`
- Create/modify: `web/static/js/tests/mutation-domain.test.mjs`

**Acceptance:** all routing, schema, numbering, storage failure, scope, lifecycle, quantity grouping, seed/reset, and validation tests pass; no templates or CSS change.

**Risks/limitations:** LocalStorage is not transactional and cannot guarantee cross-tab atomicity or production uniqueness.

**Stop condition:** any schema, storage, permission, outlet-scope, or domain test fails; do not proceed to form integration.

### P4A-C2 — Mutation Form and Draft Management

**Objective:** Turn the existing main-style `/mutasi/baru` structure into a canonical, responsive, draft-capable form.

**Scope:** Add Keterangan and approved conditional fields; preserve existing card/table/button structure; support create, save, edit, restore, delete confirmation boundary, and unsaved-change protection.

**Proposed files:**

- Modify: `web/templates/pages/mutation-new.html`
- Create/modify: `web/static/js/core/mutation-form-state.mjs`
- Modify: `web/static/js/pages/mutation-form.js`
- Modify: `web/static/js/app.js` only for page initialization
- Modify: `web/static/js/tests/mutation-domain.test.mjs` or add focused form-state test

**Required adaptations:** use active `getIdentity(readSession())`; use current route and permission names; preserve current main template classes/icons; use one state for desktop table and mobile cards; do not copy previous C2 markup.

**Acceptance:** Pengirim can create a valid scoped draft, save incomplete drafts, reload/edit without renumbering, change category/unit without stale conditional values, and retain values across viewport representation changes.

**Stop condition:** any scope bypass, state divergence, value loss, or unintended visual/global CSS change.

### P4A-C3 — Submission, Dynamic List, Detail and Mutation Note

**Objective:** Replace static list/form actions with repository-backed list, review, send, detail, and actual mutation note behavior.

**Scope:** Dynamic `/mutasi-keluar`, direct send, send draft, draft edit/delete, search/filter, empty/error states, read-only sent detail, review confirmation, and print/preview from actual data.

**Proposed files:**

- Create: `web/static/js/pages/mutation-list.js`
- Modify: `web/templates/pages/mutation-out.html`
- Modify: `web/templates/pages/mutation-new.html`
- Modify: `web/static/js/pages/mutation-form.js`
- Modify: `web/static/js/app.js`
- Modify: `web/static/js/core/overlay.js` only if existing print integration cannot consume escaped actual data
- Modify/add: focused Node tests

**Required adaptations:** list and actions must use repository scope; sent documents cannot be edited/deleted/resubmitted; latest stored status is revalidated before send; print content must be escaped and data-driven; no static transaction values remain as authoritative state.

**Acceptance:** direct send and draft send persist exactly once, failed writes preserve draft/input, duplicate submit is blocked, filters/search work, sent detail is readonly, and note values match saved document data.

**Stop condition:** false success, duplicate document, scope leak, invalid lifecycle transition, or static note data remains.

### P4A-C4 — Verification, Acceptance and Finalization

**Objective:** Verify P4A without regression to P3/P2 or approved visual baseline.

**Scope:** Automated tests, syntax/build checks, manual acceptance, responsive checks, visual comparison, documentation, and final user acceptance.

**Proposed files:**

- Modify: `docs/prototype/progress.md`
- Modify: relevant P4A plan/handover documentation only after implementation evidence exists
- No production source changes unless a verification failure identifies an in-scope defect

**Acceptance:** all automated tests pass; manual functional acceptance passes at 1440, 1024, 768, 390, and 360 px; P3 login/session/permissions and existing pages remain functional; user accepts P4A.

**Stop condition:** any regression, visual drift outside approved functional additions, or unverified browser claim.

## Technical blockers and limitations

- No technical blocker is currently known for C1 planning; previous C1 source and tests are available read-only.
- Browser automation is unavailable in the known environment, so browser acceptance must be manual unless the environment changes.
- Active branch uses Tailwind 4.3.5 and generated CSS is available, but no CSS rebuild is planned unless required by verified missing utilities.
- Previous prototype C2 is uncommitted and cannot be treated as accepted.
- Temporary routing is not official company routing.
- Mutation note format and cancellation policy remain open business decisions.
- LocalStorage corruption, quota limits, and cross-tab concurrency remain prototype limitations.

## Open decisions retained

These remain open and must not be invented during implementation:

- Official company outlet routing.
- Permanent-loss SOP.
- Transfer verification authority.
- Official mutation note format.
- Nominal usage in reports.
- Cancellation of sent mutation documents.
- P4B receiving/discrepancy behavior.
- Production authentication, database, and API design.

## Definition of design readiness

This specification has received final design approval for P4A-C1. It authorizes only the separately scoped C1 foundation implementation; C2/C3 remain approval-gated.

## Resolved P4A C3 decisions

### Temporary mutation note format

The mutation note is an administrative prototype document for evidence of inter-outlet shipment. It is not a sales receipt, invoice, or proof of receipt.

- Identity: `PT. MK NAYAN`.
- Title: `NOTA MUTASI BARANG`.
- Document information: persisted document number, shipment/document date with an explicit label, origin, destination, sender, and status.
- Draft date handling: a draft without `sentAt` shows document/creation date labeled as such; it must not be labeled as shipment date.
- Item table: row number, category, item name, Keterangan, relevant asset number or bundle information, quantity, and actual unit/custom unit.
- Summary: item-row count, grouped quantities by unit, optional nominal, and shipping notes.
- Units are never combined when incompatible.
- The note contains no unit price, item subtotal, tax, discount, sales grand total, payment data, or sales terminology.
- Signature area contains blank physical signature spaces for Petugas Pengirim and Petugas Penerima. Receiver identity and signature are never auto-filled; the area does not indicate receipt or approval.
- Preview/print uses an A4 portrait, print-friendly, ink-conscious prototype layout with a readable repeated table header.
- The note number and data always come from the persisted transaction; preview/print never generates a new number.

This is a temporary prototype format and is not the official company mutation-note format. Official format remains an open decision.

### Nominal placement

Nominal is shown only in document detail, review, and the temporary mutation note when provided. It is not included in list totals, summary-card aggregation, search, or filters. It remains distinct from sales revenue and is not used for pricing, valuation, or reporting aggregation.

## Review remediation addendum

### F01 — Nominal input contract

Nominal is an optional document-level input in the create form, draft edit, pre-submission review, document detail, and note preview/print. The C1 domain contract must preserve:

- empty input as `null`;
- numeric zero as valid `0`;
- positive finite numbers as valid;
- negative, `NaN`, `Infinity`, non-numeric, and malformed persisted values as invalid;
- entered numeric value without silent rounding or normalization.

Final approved P4A-C1 prototype policy: nominal is IDR whole Rupiah represented as `number | null`. Empty is `null`; zero and positive safe integers through `Number.MAX_SAFE_INTEGER` are valid. Fractional, negative, NaN, Infinity, non-numeric, and unsafe integer values are rejected with `Number.isSafeInteger(value) && value >= 0`. No silent rounding, truncation, or invalid-to-zero conversion is permitted. This is a prototype technical rule, not official company monetary policy; quantity validation remains separate.

### F02 — Active repository contracts

The verified reference exposes `listDocuments` as the UI-facing list operation and `readDocumentById`, `createDraft`, `updateDraft`, `deleteDraft`, `directSend`, and `sendDraft` as repository operations. `readDocuments` is the underlying read helper/compatibility alias and must not be exposed as an unrestricted UI write surface. `writeDocuments` is a test/storage seam only and is not called by page controllers.

Active public result contracts must distinguish safe UI outcomes without exposing unauthorized document details:

- list: `{ ok, documents, error? }`;
- read by ID: `{ ok, document?, reason?: 'not-found'|'unauthorized'|'storage' }`;
- mutations: `{ ok, document?, error?, reason?: 'unauthorized'|'not-found'|'malformed-storage'|'storage-unavailable'|'write-failed'|'invalid-input'|'invalid-transition'|'duplicate' }`.

All public operations revalidate active P3 `mutation-out` permission and assigned outlet scope. Creator and origin identity are preserved as metadata, but persisted creator data is never trusted as the current authorization source.

### F03 — Active namespace isolation

The active workspace uses exactly `mk-pos.main-preserved.mutations`. The envelope remains schema version `1`. No operation reads, migrates, overwrites, or deletes the previous `mk-pos.prototype-v2.mutations` namespace. LocalStorage is already origin-scoped by browser origin; the dedicated key adds application-level separation between prototypes. Authentication storage remains unchanged.

### F04 — Envelope, seed, reset, and numbering

The single persisted envelope is:

```js
{
  schemaVersion: 1,
  initialized: boolean,
  numbering: { usedNumbers: string[] },
  documents: MutationDocument[]
}
```

Seed is written only when the namespace is absent/uninitialized. An initialized empty envelope never reseeds. Reset is internal prototype/test functionality only: it requires explicit confirmation, writes an initialized empty envelope, preserves `numbering.usedNumbers`, and clears neither authentication nor unrelated storage keys. Malformed storage is reported and never silently overwritten. Failed writes return failure and never success. Deleted document numbers remain reserved through the preserved `usedNumbers` metadata.

### F05 — Duplicate protection

UI submit locking is supplementary only. Repository behavior is authoritative: direct send accepts a stable retry `documentId`; if that ID already resolves to a sent document in the active scope, the operation returns the existing document idempotently; an ID collision with another draft/document is rejected. `sendDraft` rereads the latest persisted status, permits only `Draft -> Dalam Pengiriman`, and rejects sent documents for edit/delete/resend. Number allocation uses the persisted reserved-number metadata and does not allocate a second number on an idempotent retry. Cross-tab atomicity remains explicitly unsupported.

### F06 — Strict persisted validation

Input normalization is allowed only while constructing a new in-memory draft. Persisted reads validate strictly and reject unknown status, invalid IDs, timestamps, numbering metadata, quantities, nominal, creator/origin/owner consistency, conditional fields, duplicate IDs/numbers, and incomplete sent documents. Invalid persisted status is never converted to `Draft`; malformed storage is never repaired automatically.

Draft validation permits incomplete item fields but requires valid schema metadata, creator snapshot, owner/origin scope, routing, and timestamps. Submission validation additionally requires category, non-empty name, positive quantity, compatible integer/decimal unit rules, required asset number, custom unit, and all other approved send fields.

### F07 — Draft note behavior

Persisted Draft preview/print must display `DRAFT — BELUM DIKIRIM`, use the persisted document number, and label its date as document/creation date rather than shipment date. Sent documents display the persisted number and actual persisted shipment date. Preview and print consume one shared escaped document representation. Both states use the approved administrative format, complete item data, grouped quantities, optional nominal, shipping notes, blank physical sender/receiver signature spaces, and no sales/invoice/payment/receipt semantics.

### F08 — Checkpoint gates

Each checkpoint has a mandatory user gate:

1. Verify workspace, branch, and working tree.
2. Execute only the approved checkpoint scope.
3. Run the checkpoint's automated tests.
4. Review actual changed files and visual impact.
5. Report results and remaining limitations.
6. Stop and wait for explicit user approval before starting the next checkpoint.

C1 may modify only foundation modules/tests and must not modify templates, page controllers, CSS, or shared authentication. C2/C3 must preserve the main visual baseline. No commit, push, or merge is authorized by the plan.
## C2 additive contract amendment

The approved C2 remediation adds two document-level fields without changing schema version or migrating existing storage: `shipmentAt` stores the user-selected operational shipment date/time as an ISO instant derived from the browser's local `datetime-local` value, while `senderName` stores the trimmed free-text operational sender. They remain distinct from authenticated `creator` and generated `createdAt`, `updatedAt`, and `sentAt` metadata. New documents default shipmentAt to now and senderName to empty; legacy documents remain readable without fabricated historical values. Draft validation permits incomplete values, while submission validation requires a valid shipmentAt and nonblank senderName. Both fields participate in direct-send retry canonical comparison.
