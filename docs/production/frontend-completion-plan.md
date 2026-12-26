# Frontend Completion Plan — F.2–F.5

This plan follows the Phase F.1 audit and preserves approved business rules. It is not an acceptance claim.

## F.2 — Operational Workflow Completion

Objective: close the cross-module operational path without redesigning completed pages.

Scope: Dashboard scoped source adapter; receiving UI history and validation; mutation → receipt → approved quantity → Pricing queue contract; POS revalidation, idempotency and snapshot evidence.

Dependencies: existing mutation/receipt/pricing/POS repositories and mock permission evaluator.

Acceptance: authorized users can trace one MK2 and one MK5 flow; Hold/rejection/shortage are not sellable; no duplicate receipt or sale; historical snapshots remain immutable.

Tests: role/outlet fixtures, partial receipt, subsequent batches, mixed units, write failure, retry, stale price, unavailable record, interrupted persistence.

Owner checkpoint: approve evidence before F.3.

## F.3 — Reports & Dashboard Completion

Objective: render all authorized Dashboard sections from canonical calculations and complete historical drill-down.

Scope: findings F-001–F-008; sales pending/verified presentation; receiving/discrepancy/pricing/activity sections; mutation resolution history; activity pagination or explicit policy.

Dependencies: F.2 contracts and existing report helpers.

Acceptance: sections are composed by effective permission, no duplicate cards, current outstanding work is independent of historical date filters, mixed units remain separate, all visible metrics have source evidence.

Tests: all roles, multi-role, empty/corrupt sources, partial source failure, outlet isolation, date filters, >100 activities, print/detail.

Owner checkpoint: verify Dashboard and reports on desktop/mobile.

## F.4 — Role, Permission & UI Completion

Objective: close authorization and interaction gaps without global redesign.

Scope: compatibility route matrix, direct URL/action guards, inline receiving dialogs, keyboard focus, responsive tables, loading/error states and local-language validation.

Dependencies: F.2/F.3 route and data contracts.

Acceptance: every visible action is authorized at page and domain level; unsupported operations show explicit unavailable state; no cross-outlet leakage.

Tests: permission matrix, direct URLs, unauthorized invocation, focus/overflow checks and browser console/network checks.

Owner checkpoint: manual UAT by each supported identity.

## F.5 — End-to-End Integration & Closure

Objective: final frontend readiness review.

Scope: fresh full regression, browser UAT, route smoke, print verification, backup/checkpoint and consolidated limitations.

Acceptance: no P0/P1 findings, approved P2 backlog documented, local/remote checkpoint verified, owner accepts UAT evidence.

Tests: full Node suite, JS syntax, CSS build, preview/router/render/handler tests, browser desktop/mobile, `git diff --check`.

Owner checkpoint: final frontend acceptance; production backend/database remain outside this plan.

## Page-by-page follow-up matrix

| Area | Current | Next evidence |
|---|---|---|
| Dashboard | PARTIAL | F-001–F-004 |
| Master Barang | FUNCTIONAL / browser not verified | role and responsive UAT |
| Mutasi Keluar | PARTIAL | interrupted-write and end-to-end UAT |
| Mutasi Masuk | PARTIAL | event history and dialog validation |
| Pricing | PARTIAL end-to-end | receipt queue and outlet workflow |
| POS | PARTIAL end-to-end | revalidation/idempotency/snapshot UAT |
| Sales history/report | FUNCTIONAL with browser limitation | historical and print UAT |
| Mutation report | PARTIAL | historical drill-down |
| Discrepancy report | FUNCTIONAL with browser limitation | event/detail UAT |
| Activity log | PARTIAL | complete event source and pagination policy |

## Consolidated UAT preparation

Use isolated browser context and explicit fixtures only. Record identity, outlet, route, expected authorization, visible data source, action result, persistence after refresh, console errors and screenshots. Do not reset owner browser storage or use production credentials.
