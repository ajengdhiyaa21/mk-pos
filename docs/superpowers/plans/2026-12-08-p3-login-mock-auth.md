# P3 Login UI and Mock Authentication Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a responsive `/login` experience and browser-only mock authentication with sessionStorage, role-aware navigation, protected-page simulation, identity-aware header, and logout without production authentication.

**Architecture:** Add a dedicated login template/layout and a central JavaScript mock-auth module containing the dummy identity fixture, session validation, permission map, and safe landing-page rules. Keep Gin as a rendering/router layer; the authenticated shell remains the existing layout, while `app.js` performs client-side session gating, navigation filtering, header hydration, access-denied rendering, and logout. Go tests cover route/template contracts; Node syntax checks and source-level JavaScript tests use only the existing toolchain.

**Tech Stack:** Go, Gin, Go html/template, Tailwind CSS v4, vanilla JavaScript, sessionStorage, httptest, Node built-ins only.

**Spec:** User-provided P3 request; business source of truth: `docs/prototype/requirements.md`; roadmap: `docs/prototype/roadmap.md`.

## Global Constraints

- Mock authentication uses JavaScript and `sessionStorage` only.
- Do not use database, bcrypt, JWT, CSRF authentication, server-side session, credential file, authentication API, or real employee data.
- Do not take authentication changes from `develop/frontend-readiness`.
- Do not implement P4, P5, P6, or P7 business behavior.
- Preserve P2/P2.1 navigation, responsive drawer, visual identity, and legacy business pages.
- Do not add inventory, pricing, product, customer, FIFO, stock, or outlet-switcher menus.
- Do not add dependencies or change framework/lockfiles.
- Permission checks are a prototype UI simulation and are not a production security boundary.
- Do not commit, push, merge, or rebase.

## Final acceptance closure

Status: **P3 COMPLETED — ACCEPTED; P3.1 COMPLETED — ACCEPTED**.

Manual acceptance pengguna melalui browser PC kantor pada 8 Desember 2026: 41/41 PASS, 0 FAIL, 0 NOT TESTED. Targeted retest P3-UI-001: 7/7 PASS. Temuan Mobile Table Horizontal Scrolling ditutup sebagai **CLOSED — NOT REPRODUCIBLE**; root cause awal tidak terkonfirmasi dan tidak ada perubahan source code atau CSS.

Tidak diperlukan P3.2. P4A — Mutasi Keluar adalah batch berikutnya dan belum dimulai. Mock authentication tetap bukan production security boundary; backend authentication, database/API, action-level authorization, actual data filtering, negative fixture manual coverage, dan compiled CSS reproducibility tetap menjadi batasan terdokumentasi.

## Review Focus

- Empty, malformed, expired-by-shape, or unknown session must be removed and redirected without a loop. Test in Task 3.
- Invalid, inactive, and unauthorized users must receive actionable inline feedback or an access-denied page. Test in Tasks 2 and 4.
- Multi-role users must receive the union of explicitly assigned permissions without implicit wildcard access. Test in Task 3.
- Mobile login and existing drawer must retain keyboard focus, visible focus states, labels, and responsive layout. Review in Task 2 and Task 5.
- Direct URL access must not rely on arbitrary user-controlled redirect targets. Test in Task 4.

## Approved prototype access mapping

Permission approval: APPROVED. Native execution: APPROVED. The matrix below is the sole active P3 mapping.

| Permission | Superadmin | Admin | Management | Pengirim | Penerima | Kasir |
|---|---|---|---|---|---|---|
| dashboard | Yes | Yes | Yes | Yes | Yes | Yes |
| mutation-out | No | No | No | Yes | No | No |
| mutation-new | No | No | No | Yes | No | No |
| mutation-in | No | No | No | No | Yes | No |
| discrepancy | No | No | Yes | Yes | Yes | No |
| pos | No | No | No | No | No | Yes |
| sales-history | No | No | Yes | No | No | Yes |
| sales-report | No | No | Yes | No | No | No |
| mutation-report | No | No | Yes | No | No | No |
| activity-log | Yes | Yes | No | No | No | No |

Approved landing pages: `superadmin`, `admin`, and `management` use `/`; `pengirim` uses `/mutasi-keluar`; `penerima` uses `/mutasi-masuk`; `kasir-mk2`, `kasir-mk5`, and `multi-role` use `/pos`. The `multi-role` fixture uses the explicit union of Management and Kasir permissions. POS and Kasir sales history additionally require role `Kasir` and outlet `MK2` or `MK5`.

## Design direction

**Token system:**

- Base: `#F7F8FA` page background and white surfaces.
- Primary: `#FF5A00` for the main action and brand mark.
- Deep: `#EA580C` for emphasis and active states.
- Soft: `#FFF1E8` for the brand accent field.
- Ink: slate 900/700 for high-contrast operational copy.

**Type:** Keep Inter. Use a compact, left-aligned login hierarchy: one clear `h1`, short operational explanation, then the form. Avoid marketing claims and decorative eyebrow labels.

**Layout concept:** On desktop, a quiet two-column frame pairs a restrained brand/orientation panel with a narrow form column; on mobile the orientation panel becomes a compact top band and the form remains single-column with comfortable touch targets.

```text
desktop:  [ MK POS / prototype context ] | [ Masuk              ]
                                           [ username            ]
                                           [ password  show      ]
                                           [ Masuk               ]
mobile:   [ MK POS  ·  Prototype ]
          [ Masuk                         ]
          [ form                          ]
```

**Principles:** Make the form the only memorable element, use orange as a deliberate action cue rather than a full-page wash, keep operational copy specific, expose error/loading state in the form, and use semantic labels/focus rings throughout.

## File map

- Create `web/templates/layouts/login.html`: unauthenticated shell with no internal header/sidebar.
- Create `web/templates/pages/login.html`: login form, error region, prototype notice, and show/hide control.
- Create `web/templates/pages/access-denied.html`: shared-denial content for authenticated users without a permission.
- Modify `internal/router/pages.go`: register `/login` and `/akses-ditolak` page metadata only.
- Modify `internal/router/router.go`: render the two public simulation pages with the existing renderer; do not add auth endpoints.
- Create `web/static/js/core/mock-auth.mjs`: fixture, session key/schema, permission checks, session validation, landing-page map, and logout helpers.
- Modify `web/static/js/app.js`: invoke public-page login behavior, session gate, role navigation, header identity, access-denied handling, and logout hookup.
- Modify `web/templates/partials/sidebar.html`: add stable permission keys/data attributes while retaining P2 groups, anchors, active state, and drawer hooks.
- Modify `web/templates/partials/header.html`: replace static identity with session placeholders and add an accessible logout button.
- Modify `web/templates/layouts/base.html`: add stable identity/logout hooks and a skip link if not already present.
- Create `web/static/js/tests/mock-auth.test.mjs` only if Node built-ins can run the module without dependency changes; otherwise cover contracts in Go/source inspection and document the limitation.
- Modify `internal/router/router_test.go`: route rendering and template contract regressions.
- Modify `docs/prototype/progress.md`: P3 scope, mapping, verification, manual checklist, risks, and pending acceptance.
- Modify `docs/superpowers/plans/2026-12-08-p2-structure-navigation.md`: remove only trailing blank-line noise; preserve substance.

---

### Task 1: Establish route and identity contracts

**Files:**
- Modify: `internal/router/pages.go`
- Modify: `internal/router/router.go`
- Test: `internal/router/router_test.go`

**Interfaces:**
- Produces public `GET /login` and `GET /akses-ditolak` render routes.
- Keeps all existing business route registrations and NoRoute behavior unchanged.

- [ ] **Step 1: Create minimal route-only templates with the required route contracts, then write failing Go tests** asserting `/login` returns 200, contains login copy, has no `id="sidebar"`, and `/akses-ditolak` returns 200 with denial copy.
- [ ] **Step 2: Run `go test ./internal/router -run 'TestP3Login|TestP3AccessDenied' -v` and verify failure because routes are absent.**
- [ ] **Step 3: Register the two page metadata entries and render them through existing page handlers without adding POST/auth endpoints.**
- [ ] **Step 4: Run the focused tests and verify they pass while retained-page tests remain green.**

### Task 2: Build the login UI and dedicated layout

**Files:**
- Create: `web/templates/layouts/login.html`
- Create: `web/templates/pages/login.html`
- Create: `web/templates/pages/access-denied.html`
- Test: `internal/router/router_test.go`

**Interfaces:**
- Login form uses `id="login-form"`, named controls `username` and `password`, `autocomplete="username"` and `autocomplete="current-password"`, `data-auth-*` hooks, and an `aria-live="polite"` error region.
- Password visibility control is a button with an accessible label and does not change the submitted value.

- [ ] **Step 1: Add failing rendered-HTML assertions for labels, autocomplete, show/hide hook, error region, prototype notice, focus classes, and absence of internal sidebar/header.**
- [ ] **Step 2: Run the focused test and verify it fails for the missing contract.**
- [ ] **Step 3: Implement the dedicated layout and responsive login/access-denied templates using the approved palette, Inter, semantic headings, visible focus states, and no marketing decoration.**
- [ ] **Step 4: Run route/template tests and inspect the layout against the Web Interface Guidelines: labels, keyboard controls, inline errors, loading text ending in `…`, and mobile-safe sizing.**

### Task 3: Implement centralized mock identity and session behavior

**Files:**
- Create: `web/static/js/core/mock-auth.js`
- Test: `web/static/js/tests/mock-auth.test.mjs` or a documented source-contract test if Node module testing is unavailable

**Interfaces:**
- Export `AUTH_SESSION_KEY`, `IDENTITIES`, `getSession()`, `login(username, password)`, `logout()`, `hasPermission(session, permission)`, `getLandingPath(session)`, and `isSessionValid(session)`.
- Store only the session identity snapshot; never store the password.

- [ ] **Step 1: Write failing tests for valid login, wrong password, empty credentials, inactive identity, malformed session, refresh-readable session, multi-role union, and unknown role denial.**
- [ ] **Step 2: Run the Node test command available in the repository and verify the tests fail because the module does not exist.**
- [ ] **Step 3: Implement the central fixture with stable IDs, usernames, display names, roles, one outlet, active status, and explicit permission arrays. Include inactive and Kasir-MK3 negative fixtures. Use `sessionStorage` with only identity ID and metadata minimum; rehydrate roles, permissions, outlet, and status from the fixture.**
- [ ] **Step 4: Run the module tests and verify all cases pass without any password in the stored session.**

### Task 4: Wire login, session gate, protected access, navigation, identity, and logout

**Files:**
- Modify: `web/static/js/app.js`
- Modify: `web/templates/partials/sidebar.html`
- Modify: `web/templates/partials/header.html`
- Modify: `web/templates/layouts/base.html`
- Test: `internal/router/router_test.go` and JavaScript tests/source contracts

**Interfaces:**
- `/login` is public and redirects an already-valid session to its fixed landing path.
- Protected paths with no valid session redirect to `/login`.
- Valid sessions lacking permission redirect to `/akses-ditolak?from=<fixed internal route>` only when the path comes from the static route map; never accept an arbitrary redirect URL from form input.
- Header renders session display name, roles, outlet, and logout hook.

- [ ] **Step 1: Write failing source-contract/route tests for login hooks, protected-session hook, permission data attributes, dynamic header identity, logout hook, and absence of inventory/pricing links.**
- [ ] **Step 2: Run focused tests and verify failure for missing mock-auth wiring.**
- [ ] **Step 3: Add deterministic login submit handling with required-field validation, credential error, short real loading state, redirect by fixed landing map, and show/hide password behavior.**
- [ ] **Step 4: Add session gating, permission-based menu filtering, hidden empty sections, access-denied render path, logout cleanup, and back-navigation mitigation using `pageshow`/session recheck where appropriate. Enforce POS and Kasir sales-history access only for active Kasir accounts assigned to MK2 or MK5.**
- [ ] **Step 5: Run focused tests and verify login, logout, session, direct URL, role menu, and retained-route contracts pass.**

### Task 5: Accessibility and visual review

**Files:**
- Review/modify only: login templates, `base.html`, `header.html`, `sidebar.html`, and related auth JS

- [ ] **Step 1: Review changed UI against the pinned Web Interface Guidelines.**
- [ ] **Step 2: Verify visible `focus-visible` states, label/control association, keyboard show/hide, `aria-live` errors, semantic links/buttons, heading hierarchy, long error copy wrapping, and reduced-motion behavior.**
- [ ] **Step 3: Verify the existing P2.1 drawer hooks and responsive classes are not removed or renamed.**
- [ ] **Step 4: If browser runtime is unavailable, record manual viewport and keyboard checks without claiming browser execution.**

### Task 6: Documentation and verification

**Files:**
- Modify: `docs/prototype/progress.md`
- Modify: `docs/superpowers/plans/2026-12-08-p2-structure-navigation.md`

- [ ] **Step 1: Record P3 architecture, fixture accounts, approved route/permission mapping, default landings, changed files, deferred requirements, limitations, and manual acceptance checklist.**
- [ ] **Step 2: Remove only trailing blank-line noise from the P2 plan.**
- [ ] **Step 3: Run `go test ./...`.**
- [ ] **Step 4: Run `go vet ./...` and `go build ./...`.**
- [ ] **Step 5: Run `gofmt -d` on changed Go files and `node --check` on changed JavaScript files.**
- [ ] **Step 6: Run `git diff --check`, `git diff --stat`, and `git status --short --branch`.**
- [ ] **Step 7: Report automated tests, source inspection, any browser testing actually performed, and manual acceptance still required. Do not mark P3 completed before user acceptance.**
