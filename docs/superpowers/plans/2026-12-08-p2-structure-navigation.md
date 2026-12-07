# P2 Frontend Structure and Navigation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Remove obsolete inventory/pricing navigation, replace outlet contribution with a temporary inter-outlet mutation report, and preserve all remaining frontend routes and shared layout.

**Architecture:** Keep the Gin route registry and Go template renderer. Remove only inventory/pricing page registrations and files, add a simple `laporan-mutasi` page using the existing page metadata pattern, and update shared sidebar/dashboard/activity copy without changing POS legacy dependencies. Add httptest regression coverage at the router boundary.

**Tech Stack:** Go, Gin, Go html/template, httptest, existing Tailwind CSS v4, vanilla JavaScript.

**Spec:** User-provided P2 request; supporting requirements in `docs/prototype/requirements.md` and roadmap in `docs/prototype/roadmap.md`.

## Global Constraints

- Do not implement P3 authentication, role navigation, login, session, or role evaluator.
- Do not implement P4/P5 mutation or POS redesign.
- Do not implement dynamic reports or business calculations.
- Preserve `internal/data/products.go`, `Product.Stock`, `Product.Price`, `Product.Origin`, and `POSProducts()` because POS still depends on them.
- Do not change framework, dependencies, lockfiles, or the unrelated `D:\xampp\htdocs\mk-pos` directory.
- Do not commit, push, merge, or rebase.
- Maintain existing colors, Inter font, shared layout, responsive drawer, active state, and icon treatment.
- Use anchor elements for navigation where possible.

## Review Focus

- Removed routes must fall through to the existing NoRoute behavior without redirect loops.
- The new report route must render with the correct title, breadcrumb, and active sidebar state.
- Every retained route must still parse and render, including POS with its legacy data dependency.
- Dashboard and activity log must not link to deleted pages or present obsolete contribution/pricing events.
- Sidebar links must use valid anchors, accessible names, and visible focus styles.

---

### Task 1: Route regression tests

**Files:**
- Create: `internal/router/router_test.go`

**Interfaces:**
- Consumes: `router.New(dev bool)`.
- Produces: HTTP-level regression coverage for deleted, renamed, retained, and static routes.

- [ ] **Step 1: Write failing tests** for:
  - `GET /persediaan` does not return the inventory page.
  - `GET /pengaturan-harga` does not return the pricing page.
  - `GET /laporan-mutasi` returns 200 and contains `Laporan Mutasi Antar Outlet`.
  - `GET /kontribusi-outlet` does not return the old contribution page.
  - `GET /pos` returns 200 and contains `POS Kasir`.
  - `GET /static/css/app.css` returns 200.

- [ ] **Step 2: Run the focused test** with `go test ./internal/router -run TestP2 -v`; expected failure because old routes/pages still exist and the new route is absent.

- [ ] **Step 3: Keep assertions at rendered HTTP behavior**, not implementation details.

### Task 2: Route and template structure

**Files:**
- Modify: `internal/router/pages.go`
- Delete: `web/templates/pages/inventory.html`
- Delete: `web/templates/pages/pricing.html`
- Delete: `web/templates/pages/outlet-contribution.html`
- Create: `web/templates/pages/mutation-report.html`

**Interfaces:**
- Consumes: existing `Page` metadata and renderer page-key convention.
- Produces: `/laporan-mutasi` with page key `mutation-report`, title `Laporan Mutasi Antar Outlet`, and active key `mutation-report`.

- [ ] **Step 1: Remove inventory, pricing, and old contribution registrations; add the new report registration.**
- [ ] **Step 2: Create a minimal temporary report page using existing layout classes, with clear copy that it is a mutation movement view and no sales contribution calculation.**
- [ ] **Step 3: Delete only the three obsolete page templates; retain shared layout, partials, core JS, and POS data.**
- [ ] **Step 4: Run the focused router tests and confirm the new/deleted route behavior.**

### Task 3: Sidebar and shared navigation

**Files:**
- Modify: `web/templates/partials/sidebar.html`
- Modify: `web/templates/partials/header.html` only if a deleted-page reference is found
- Modify: `web/static/js/core/actions.js` only if required to preserve existing navigation behavior

**Interfaces:**
- Consumes: `.Active` page metadata and existing responsive sidebar controls.
- Produces: navigation groups UTAMA, MUTASI BARANG, PENJUALAN, LAPORAN, ADMINISTRASI with valid anchor links.

- [ ] **Step 1: Replace sidebar groups and remove Persediaan/Pengaturan Harga.**
- [ ] **Step 2: Replace Kontribusi Outlet link with `/laporan-mutasi`, label it Laporan Mutasi Antar Outlet, and use active key `mutation-report`.**
- [ ] **Step 3: Preserve logo, spacing, icons, responsive drawer, close controls, and active state.**
- [ ] **Step 4: Ensure navigational links are anchors and retain visible hover/focus behavior.**
- [ ] **Step 5: Run router rendering tests and grep for deleted navigation targets.**

### Task 4: Dashboard and activity-log cleanup

**Files:**
- Modify: `web/templates/pages/dashboard.html`
- Modify: `web/templates/pages/activity-log.html`

**Interfaces:**
- Consumes: existing static mock markup.
- Produces: minimum copy/link cleanup only; no dynamic report implementation.

- [ ] **Step 1: Remove dashboard shortcuts and labels referring to inventory or sales contribution by source outlet; link any mutation detail to `/laporan-mutasi` where appropriate.**
- [ ] **Step 2: Remove activity examples for price-master changes and inventory/master-price summaries; retain general mutation, sales, login, and document activity examples.**
- [ ] **Step 3: Preserve existing layout and visual tokens.**
- [ ] **Step 4: Run source reference checks for deleted routes and obsolete visible labels.**

### Task 5: README and progress handoff

**Files:**
- Modify: `README.md`
- Modify: `docs/prototype/progress.md`

**Interfaces:**
- Consumes: final P1 requirements and actual P2 file changes/test evidence.
- Produces: accurate prototype status and P2 handoff.

- [ ] **Step 1: Update README route/description sections to describe frontend prototype/mock data and the new report route; remove claims that imply completed authentication/database/business backend.**
- [ ] **Step 2: Record P2 scope, changed/deleted files, test results, deliberately retained POS legacy references, manual checklist, limitations, and next action in progress.md.**
- [ ] **Step 3: Keep P2 status pending manual acceptance, not fully completed.**

### Task 6: Verification

**Files:**
- Verify all modified/deleted files and `internal/router/router_test.go`.

- [ ] **Step 1: Run `gofmt -w internal/router/router_test.go` and verify no Go formatting diff remains.**
- [ ] **Step 2: Run `go test ./...`.**
- [ ] **Step 3: Run `go vet ./...`.**
- [ ] **Step 4: Run `go build ./...`.**
- [ ] **Step 5: Run `git diff --check`.**
- [ ] **Step 6: Verify all retained routes render via the test suite and inspect `git status --short --branch`.**
- [ ] **Step 7: Perform the manual acceptance checklist: sidebar grouping, active states, mobile drawer, anchors, no deleted menu items, new report page, and no visual redesign outside scope.**

