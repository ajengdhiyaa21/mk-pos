# MK POS Development Progress

Baseline: `main` at `58d6871`.

## Preparation status

- New branch: `prototype/main-preserved`.
- New worktree: `C:\xampp\htdocs\mk-pos\mk-pos-main-preserved`.
- Source code implementation: **NOT STARTED**.
- Strict visual baseline policy: **DOCUMENTED**.
- Requirements and roadmap preparation: **COMPLETED**.

- P0 accepted by user and preparation documentation verified.
- P0 documentation is ready to commit; source code and CSS remain unchanged.

## Next batch

P1 — remove inventory and pricing scope while preserving the original main visual design.

P1 accepted by user after manual acceptance: 14/14 checks passed.

Removed in P1: inventory and pricing routes, sidebar entries, and the dashboard shortcut targeting inventory.
Preserved temporary legacy dependencies: `internal/data/products.go` and `web/static/js/pages/pos.js`, still used by the existing catalog-based POS until P5 manual POS.
Removed unused page templates `inventory.html` and `pricing.html` after verifying that the dynamic page loader only parses the template selected by an active route; no shared registration depends on them.
Automated verification: focused route tests cover removed-route redirects and existing-route rendering; `go test -count=1 ./...`, `go vet ./...`, `go build ./...`, JavaScript syntax checks, and `git diff --check` passed. Browser automation was not run because Python/Playwright is unavailable in the environment; manual acceptance was completed by the user at 14/14 PASS. P2 has not started.

P1 accepted and committed as `ebe9bec` after user manual acceptance 14/14 PASS.

P2 implementation is complete for user review; P2 is not accepted and P3 has not started.
P2 replaces `Kontribusi Outlet` with `Laporan Mutasi Antar Outlet` at `/laporan-mutasi`, removes the old route/link, updates the dashboard shortcut, and preserves the existing report layout language with mock mutation monitoring data.
P2 automated verification is recorded in the final report. Browser automation is unavailable because Python/Playwright is not installed; manual responsive acceptance remains pending.

P4A-C2 work remains exclusively on `prototype/frontend-v2`.

P2 accepted by user after manual acceptance: 35/35 checks passed and committed as `f1f3681`.

P3 implementation is complete for user review; P3 is not accepted and P4A has not started.
P3 adds public `/login` and `/akses-ditolak`, browser-only `sessionStorage` mock authentication, trusted fixtures (`superadmin`, `admin`, `management`, `pengirim`, `penerima`, `kasir-mk2`, `kasir-mk5`, `multi-role`), centralized route permissions, role-union evaluation, MK2/MK5 Kasir outlet restrictions, protected client-side navigation, dynamic identity hooks, permission-aware menu filtering, and logout.
P3 intentionally does not implement production authentication, database/API authorization, action-level permission, or transaction-level data filtering. Browser automation remains pending because Python/Playwright availability must be confirmed in the environment.
Manual P3 checklist pending: all eight accounts, invalid login, landing paths, sidebar/header identity, assigned outlet, direct URLs, refresh, logout/back navigation, multi-role behavior, visual preservation, and 1440/1024/768/390/360 viewport checks.

P3 logout audit status: manual smoke testing was 7/10 PASS. P3-BUG-001 (login submit) was not reproduced after hard-refresh/retest; its root cause remains unconfirmed. P3-BUG-002 was confirmed: the only header logout hook was inside a hidden block, while the visible profile section had no logout action. P3-BUG-003 (browser Back after logout) was blocked by P3-BUG-002 and was not independently reproduced.

Minimal targeted fix: the existing header profile section now exposes an accessible profile toggle and dropdown with `Keluar`; Escape and outside-click close the menu. Logout continues to remove only the authentication session namespace and redirect to `/login`; existing `pageshow` session revalidation remains in place.

Focused regression coverage now includes rendered header logout hooks and accessible menu attributes. Automated verification after the fix: router tests, full Go tests, `go vet`, `go build`, JavaScript syntax checks, Node authentication tests, and `git diff --check` passed. Browser integration was not run because Python/Playwright automation is unavailable; focused manual retest is pending. P3 remains not accepted and uncommitted.

P3 focused manual retest completed by user: 18/18 PASS. P3-BUG-001 is closed as not reproduced after retest with root cause unconfirmed; P3-BUG-002 is resolved and manually verified; P3-BUG-003 browser Back protection is verified PASS with no independent defect confirmed.

P3.1 UI refinement is authorized only for the login page and profile logout dropdown. Login markup was refined for centered symmetry, consistent card width/padding, form rhythm, input/button heights, and inline error presentation. The profile dropdown was refined with a right-aligned identity summary, dynamic initials/name/role/outlet, divider, restrained logout action, and mobile-safe width. Authentication logic, selectors, session schema, permissions, and route protection were preserved. P3.1 remains pending visual acceptance and uncommitted.

P3.1.1 visual correction status: user screenshot findings were treated as actual browser evidence. CSS audit confirmed the generated stylesheet served by the app was stale relative to P3.1 markup: `top-11`, `w-64`, and `max-w-[calc(...)]` were absent from `app.css`, while `input.css` correctly scans templates. The existing `npm run build:css` command could not run because the local Tailwind CLI/node_modules is unavailable; no dependency was installed. A scoped runtime CSS correction was added only to login and profile dropdown markup. Login card sizing/padding, mobile outer spacing, dropdown `top: calc(100% + 8px)`, 260px width, viewport cap, and internal padding are now explicit. Mojibake literals were corrected to ASCII separators in title/footer/profile strings. Dashboard screenshot findings (empty chart, nominal mutation cards, static management view) remain read-only baseline/P6-scope findings and were not changed.

P3.1 login design direction was subsequently approved for a split-panel composition based on the user's visual reference. The login now uses an orange MK POS branding panel with original lightweight SVG operations illustration and a white authentication panel. Desktop uses a responsive two-column container; mobile collapses to a scrollable single-column branding-then-form layout. Existing auth IDs, validation, password toggle, session behavior, and route protection remain unchanged. Automated verification after the split-panel implementation passed; browser visual acceptance remains pending because Playwright/Python is unavailable.

P3.1.3 refinement status: the login split panel was enlarged toward the approved reference direction: white page background, 90% desktop width, max-width 1200px, minimum height 660px, 42/58 panel ratio, larger branding hierarchy, deeper original SVG retail-operations illustration, and wider centered form. The profile dropdown root cause was confirmed: its scoped style had been placed outside the `header` named template after `{{end}}`, so it was not rendered. The style is now inside the named template and explicitly sets the shared wrapper, `top: calc(100% + 8px)`, right alignment, width, viewport cap, box sizing, and logout styling. Authentication behavior remains unchanged. Automated verification passed; browser visual acceptance remains pending.

P3.1.4 profile dropdown polish: positioning is preserved. Identity summary now uses the white dropdown surface without a nested background, a 36px circular orange avatar, compact dynamic identity typography, and consistent spacing. Logout is now a transparent menu item with red icon/text and a light red hover state. Chevron styling removes permanent outline, retains themed keyboard focus, and rotates on open. Login and workspace pages were not changed.

P3 finalization documentation: P3.1.4 visual acceptance was accepted by the user at 9/9 PASS. The approved login visual baseline and approved profile dropdown visual baseline are now documented. The previous focused manual retest was 18/18 PASS and occurred before the final visual refinements. P3-BUG-002 is resolved; P3-BUG-003 browser Back behavior is manually verified PASS; P3-BUG-001 was not reproduced after retest and its root cause remains unconfirmed. Final functional and responsive P3 acceptance remains pending; P3 is not marked completed.

P3 final acceptance: completed and accepted by the user after P3.2 CSS rebuild. Final results were 73/73 PASS with 0 failures and 0 not-tested items: visual regression 9/9, login/validation 8/8, all roles 8/8, permission/direct URL 16/16, session/logout/outlet scope 10/10, responsive 12/12, and existing page regression 10/10. This total is separate from the earlier focused manual retest 18/18, which occurred before the final visual refinement.

P3 limitations: authentication is a frontend prototype simulation using `sessionStorage`; dummy credentials are not production credentials; client-side permission checks are not server-side authorization; HTTP 200 does not prove backend authorization; there is no database-backed identity, production session management, or backend API authorization; transaction-level outlet filtering and action-level business authorization remain deferred to the relevant batches. No production security readiness is claimed.

Bug closure: P3-BUG-001 is closed as not reproducible after refresh/retest with root cause unconfirmed and final login acceptance PASS. P3-BUG-002 is resolved after the confirmed missing visible logout action was implemented in the profile dropdown. P3-BUG-003 is verified after focused and final Browser Back acceptance PASS.

P3.2 final readiness: Node.js `v24.18.1`, npm `11.16.0`, Tailwind CSS `4.3.5`, and Tailwind CLI `4.3.5` are installed from the controlled bootstrap. `package-lock.json` is available, `npm ci` and `npm run build:css` succeeded, and the candidate CSS hash matched the applied CSS. Normalized generated diff: 24 additions and 14 removals. Active CSS is 39,742 bytes with SHA-256 `9D96E9617390033B568713B4393CFB0D2BF726295758C60994B0415F017F4829`. `npm audit --omit=optional` reported 0 vulnerabilities. The `@parcel/watcher` lifecycle script remains pending approval but did not block installation or build; no blanket approval was given. Browser automation is unavailable; final browser acceptance was performed manually by the user.

P3 is completed and accepted. Approved visual baselines for login and profile dropdown are preserved. P4A — Mutasi Keluar is the next batch and remains NOT STARTED. Development progress after this commit: 4 of 8 batches completed (50%).

Tailwind CSS readiness audit: Node.js `v24.18.1` and npm `11.16.0` are available. `package.json` declares `tailwindcss` and `@tailwindcss/cli` at `^4.0.0`, with `build:css` and `watch:css` scripts. However, `package-lock.json`, `node_modules`, and `node_modules/.bin` are absent. `npm ls --depth=0` reports both Tailwind packages as unmet dependencies, and `npm exec --no -- tailwindcss --version` cannot resolve an executable. The previous CLI error is therefore caused by missing local dependency installation, not a malformed script. Since no lockfile exists, deterministic `npm ci` is not currently available; `npm install` would be needed to create one, subject to user approval.

CSS pipeline audit: `web/static/css/input.css` scans `../../templates` and `../js`; generated `web/static/css/app.css` is tracked and currently serves the approved baseline. Login and profile dropdown scoped CSS remains embedded in their named templates and was not moved or refactored. No install or CSS rebuild was performed. A future rebuild may produce a broad generated diff because dependency versions are unlocked and the repository has no lockfile; review the generated diff and run visual/regression verification before accepting it. Preserve the current `app.css` as rollback artifact and revert only the generated CSS file if a rebuild regresses the approved baseline. Recommended next action: approve a controlled dependency bootstrap that creates and reviews `package-lock.json`, then run the existing CSS build in an isolated verification step; do not start remediation automatically.

P3.2 controlled Tailwind bootstrap: the previous prototype was inspected read-only and verified to use `@tailwindcss/cli@4.3.5` and `tailwindcss@4.3.5`. Its compatible lockfile was used as the dependency reference because `package.json` is identical; the previous workspace was not modified. `npm ci` completed in the active workspace, installing 28 packages and auditing 35 packages. The local CLI is available and `npm ls --depth=0` resolves both direct Tailwind packages to `4.3.5`; `npm audit --omit=optional` reported 0 vulnerabilities. npm reported the `@parcel/watcher` lifecycle script as pending approval; no blanket script approval was given.

Before the CSS build, `web/static/css/app.css` was snapshotted outside the repository at `C:\Users\ajeng\AppData\Local\Temp\mk-pos-p3.2-css\app.css.prebuild`: 38,865 bytes, SHA-256 `9E49637E5C3A0A31AC0C291C746BD5FCAE84484137D36EB442B2F7EC85F78916`. The isolated Tailwind candidate built successfully at `app.css.candidate`: 39,742 bytes, SHA-256 `9D96E9617390033B568713B4393CFB0D2BF726295758C60994B0415F017F4829`. The candidate contained current utilities such as `top-11`, `right-0`, `w-64`, viewport-cap widths, `shrink-0`, transform, and focus-visible outline utilities. The generated comparison reported 24 added and 14 removed normalized rules; removed rules were stale unused utilities, and no scoped login/profile CSS was changed because it remains template-embedded.

The existing `npm run build:css` was then run with the local CLI. Active `app.css` exactly matches the isolated candidate by SHA-256 (`9D96...F4829`). HTTP verification from the active server on port 18084 returned `/login` 200 with 7,490 bytes and the expected login shell marker; the served stylesheet returned 200 with 39,742 bytes. No source/template/authentication logic was changed in P3.2. Browser visual regression remains pending because Playwright/Python automation is unavailable; P3 remains not completed and final functional/responsive acceptance is still pending.

P4A preparation: design specification and implementation plan were reviewed and remediated for conditional approval. Approved approach is selective modular reuse of verified previous C1 mutation logic with active P3 authentication, permission, and outlet-scope adaptation. Previous uncommitted C2 remains reference-only and is not treated as accepted implementation. P4A-C1 through C4 are planned but NOT STARTED; no source, template, CSS, dependency, or previous-workspace changes were made during preparation.

P4A C3 decisions recorded: the temporary mutation note is an administrative A4 portrait prototype document using persisted transaction data and numbering, with blank sender/receiver signature spaces and no sales, invoice, payment, or receipt semantics. Optional nominal appears only in detail, review, and the note, not list aggregation or filtering. Official note format and routing remain open company decisions.

P4A design review remediation: the active namespace is `mk-pos.main-preserved.mutations`, isolated from the previous prototype namespace `mk-pos.prototype-v2.mutations`. The verified committed C1 envelope is `{schemaVersion: 1, initialized, numbering: {usedNumbers}, documents}`; seed is first-initialization only, initialized empty state does not reseed, reset preserves reserved numbers and leaves initialized empty state, malformed data is not overwritten, and failed writes do not report success. Public repository contracts are `listDocuments`, `readDocumentById`, `createDraft`, `updateDraft`, `deleteDraft`, `directSend`, and `sendDraft`; `readDocuments`/`writeDocuments` remain internal compatibility/test seams. Checkpoint gates now require explicit user approval before each subsequent checkpoint.

Final nominal decision for P4A-C1: IDR whole Rupiah, `number | null`; empty is `null`, zero and positive safe integers are valid, and fractional, negative, NaN, Infinity, non-numeric, and unsafe integers are rejected with `Number.isSafeInteger(value) && value >= 0`. No silent rounding, truncation, or invalid-to-zero conversion is allowed. Nominal remains document-level only and is excluded from list aggregation, search, filters, revenue, valuation, and sales calculations. This is a prototype technical rule, not an official company monetary policy.

P4A-C1 mutation foundation is implemented in the working tree and is pending user acceptance. Selective reuse provenance: `mutation-schema.mjs`, `mutation-routing.mjs`, `mutation-numbering.mjs`, `mutation-storage.mjs`, `mutation-domain.mjs`, and their focused tests were reviewed against committed reference `e2a49a7e7a9c04e1424b7f83c190657994d56116`, then adapted for the active P3 identity/permission contract and namespace `mk-pos.main-preserved.mutations`. Previous uncommitted C2 work was not reused.

C1 verification: `node --test web/static/js/tests/mutation-domain.test.mjs` passed 15/15; the full Node test glob passed 23/23, including mock-auth 8/8; `node --check` passed for 20 JavaScript/MJS files; `go test -count=1 ./...`, `go vet ./...`, `go build ./...`, and `git diff --check` passed. No browser acceptance applies because C1 has no UI implementation. C2, C3, and C4 have not started; development progress remains 4/8 completed (50%).

Known C1 limitations: LocalStorage persistence is origin-based and the application namespace adds separation but no cross-origin or cross-tab atomicity; authentication remains the P3 frontend prototype contract; transaction UI, note preview/print, and dynamic lists remain deferred to C2/C3. P4A is not completed.

P4A-C1 acceptance remediation: confirmed `directSend` idempotency was previously too broad for an existing sent document ID. The focused RED suite reproduced conflicting quantity/nominal/item/notes retries being reported as idempotent; the minimal fix now validates the incoming submission first and compares a deterministic business-payload fingerprint before returning idempotent success. Conflicting same-ID payloads return `duplicate` without writing or reallocating numbers, while identical authorized retries remain idempotent. Explicit regression tests were restored for unknown persisted status, invalid numbering metadata, and invalid/colliding seed data. Mutation tests now pass 20/20; authentication tests remain 8/8. C1 remains pending final user acceptance and C2 has not started.

P4A-C1 final user acceptance: **ACCEPTED WITH KNOWN LIMITATIONS**. Final fresh verification passed: mutation 20/20, authentication 8/8, full Node suite 28/28, JavaScript syntax 20 files, Go test/vet/build, and `git diff --check`. P4A-C1-AUDIT-001 is closed. External reviewer timed out without approval; this limitation is recorded. The C1 checkpoint is authorized for one local commit only; the local execution ledger remains untracked, C2 remains NOT STARTED, and P4A remains incomplete.
