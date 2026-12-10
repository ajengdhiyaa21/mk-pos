# P3 Mock Authentication and Permissions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add browser-only mock login, session validation, role permissions, assigned-outlet restrictions, protected navigation, dynamic identity, and logout while preserving the main-preserved visual shell.

**Architecture:** Keep Gin as a static renderer with public `/login` and `/akses-ditolak` pages. Centralize fixtures and policy in `web/static/js/core/mock-auth.mjs`; `app.js` performs client-side gating, menu filtering, identity hydration, and logout. Reuse only compatible logic from the previous prototype.

**Tech Stack:** Go, Gin, Go html/template, vanilla JavaScript ES modules, sessionStorage, Node built-in test runner, httptest.

**Spec:** User-provided P3 request; `docs/prototype/requirements.md`, `permission-matrix.md`, `outlet-scope.md`, and `docs/prototype/roadmap.md`.

## Global Constraints

- Mock authentication uses JavaScript and `sessionStorage` only.
- Do not use database, production API, bcrypt, JWT, server-side credentials, or real employee data.
- Preserve existing header, sidebar, icons, typography, colors, spacing, responsive drawer, and page layouts.
- Do not reintroduce inventory or pricing navigation.
- Do not implement P4A, P4B, P5, or P6 behavior.
- Permission checks are prototype UI simulation, not a production security boundary.
- Do not add dependencies or modify the previous prototype workspace.
- Do not commit P3 before user acceptance.

## Review Focus

- Malformed, unknown, inactive, or forged session data must be rejected and cleared without redirect loops.
- Multiple roles must union only explicit permissions; no wildcard access.
- Kasir access must be denied outside MK2/MK5 even with Management + Kasir roles.
- Direct URLs must use a fixed route permission map and never trust arbitrary redirect input.
- Login, header, sidebar, and drawer controls must remain keyboard-accessible and visually consistent.

### Task 1: Public routes and templates

**Files:** `internal/router/pages.go`, `internal/router/pages_test.go`, `web/templates/layouts/login.html`, `web/templates/pages/login.html`, `web/templates/pages/access-denied.html`.

- [x] Add failing Go route/template tests for public 200 responses, login form hooks, no sidebar on login, and access-denied copy.
- [x] Run `go test ./internal/router -run 'P3|Login|AccessDenied'` and observe failure.
- [x] Add route metadata and dedicated templates using existing palette, focus styles, inputs, buttons, and responsive sizing.
- [x] Run focused tests and confirm PASS.

### Task 2: Identity, permissions, and session module

**Files:** `web/static/js/core/mock-auth.mjs`, `web/static/js/tests/mock-auth.test.mjs`.

- [x] Write failing Node tests for all eight active accounts, valid/invalid login, inactive/unknown users, malformed session, session restoration, logout, default deny, permission matrix, role union, landing paths, and MK2/MK5 POS scope.
- [x] Run the Node tests and observe failure because the module is absent.
- [x] Implement exports `AUTH_SESSION_KEY`, `ROUTE_PERMISSIONS`, `IDENTITIES`, `login`, `readSession`, `saveSession`, `logout`, `getIdentity`, `isSessionValid`, `hasPermission`, `canAccessPath`, and `getLandingPath`.
- [x] Store only `{ identityId }` in sessionStorage and rehydrate trusted fixture data; never persist passwords or client-supplied permissions.
- [x] Run the Node tests and confirm PASS.

### Task 3: Protected shell integration

**Files:** `web/static/js/app.js`, `web/templates/layouts/base.html`, `web/templates/partials/header.html`, `web/templates/partials/sidebar.html`, `internal/router/pages_test.go`.

- [x] Add failing source-contract tests for auth hooks, permission attributes, dynamic identity hooks, logout hook, protected workspace hidden state, and no inventory/pricing links.
- [x] Run focused tests and observe failure.
- [x] Add minimal hooks to existing markup; preserve all existing classes, icons, groups, drawer controls, and responsive behavior.
- [x] Wire public login handling, required-field and credential errors, show/hide password, fixed landing redirects, session gating, direct URL denial, permission menu filtering, empty-group hiding, header identity, logout, and `pageshow` recheck.
- [x] Run Go and Node tests and confirm PASS.

### Task 4: Dashboard and access-denied behavior

**Files:** `web/templates/pages/dashboard.html`, `web/templates/pages/access-denied.html`, `web/static/js/app.js`.

- [x] Add a focused contract test that unauthorized dashboard shortcuts are not exposed by permission filtering and access-denied offers safe navigation.
- [x] Implement permission-aware dashboard shortcut filtering without changing the dashboard visual layout or static business data.
- [x] Verify invalid `from` paths cannot become arbitrary redirects.

### Task 5: Accessibility, documentation, and verification

**Files:** auth templates/hooks and `docs/prototype/progress.md`.

- [x] Review changed UI against the pinned Web Interface Guidelines; verify labels, focus-visible states, keyboard controls, aria-live errors, semantic buttons/links, and mobile-safe sizing.
- [x] Run Node tests, JavaScript syntax checks, `go test -count=1 ./...`, `go vet ./...`, `go build ./...`, and `git diff --check`.
- [x] Try `python C:\Users\ajeng\.agents\skills\webapp-testing\scripts\with_server.py --help`; browser automation was unavailable; manual acceptance was completed by the user.
- [x] Update progress with P2 acceptance 35/35, P3 implementation status, actual matrix, fixtures, limitations, and P4A not started.
- [x] P3 acceptance and commit completed after user acceptance and final verification.
