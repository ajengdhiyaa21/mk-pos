# Development Handover — Laptop to Office PC

Date: 2026-12-26
Branch: `production/mvp`
Latest commit: `dd08cffa5db968b03dd1b9ad054ff48f232a896f`

## Git state

- `HEAD` and `origin/production/mvp` are synchronized: ahead/behind `0/0`.
- Tracked working tree is clean.
- Untracked, intentionally preserved: `.pricing-recovery-20261225-230103/` and `.superpowers/`.
- These untracked files contain recovery/SDD history, not credentials or production data. They were not staged.

## Completed

- R03A/R03B receipt foundation, persisted source verification, and receiving slices.
- Pricing foundation and POS visual/category restoration.
- POS FIFO source allocations, availability reduction, immutable sales snapshots, retry rollback coverage, and nota preview/print.
- MK2/MK5 development actors and idempotent Dus Bekas demo seeding.
- Phase D.1 Riwayat Penjualan wiring to persisted sales snapshots, outlet scope, search, empty/error state, and reprint.

## Partial / pending

- Full interrupted multi-namespace recovery matrix.
- Transfer verification workflow and official nota formatting.
- Complete demo products across all categories/outlets.
- Receiving follow-up work from Phase A.
- D.2 Laporan Penjualan, D.3 Laporan Mutasi, D.4 Laporan Selisih, D.5 Log Aktivitas, and Dashboard persisted-data integration.
- Browser interaction and manual UAT.

Known business decisions still deferred: excess resolution, post-shortage subsequent receiving policy, correction after Pricing/sales allocation, and rejected-goods disposition.

## Latest verification

- Frontend: `122/122 PASS`.
- JavaScript syntax: PASS.
- CSS build: PASS.
- Go preview/router/render/handler tests: PASS.
- `git diff --check`: PASS.
- Browser automation: NOT VERIFIED; Playwright/Puppeteer/browser executable unavailable on laptop.

## Environment and commands

- Go `1.26.0`, Node `v24.22.1`, npm `11.19.1`.
- Install: `npm ci`, `go mod verify`.
- CSS: `npm.cmd run build:css`.
- Frontend tests: `node --test web/static/js/tests/*.test.mjs`.
- Syntax: `node --check <changed-file.js>`.
- Go: `go test ./cmd/frontend-preview ./internal/router ./internal/render ./internal/handler`.
- Git: `git -c safe.directory=C:/xampp/htdocs/mk-pos-main-preserved diff --check`.
- Preview: `go run ./cmd/frontend-preview` (expected `http://127.0.0.1:18081`, if configured by the office workspace).

Mock accounts use password `admin123`: `kasir-mk2`, `kasir-mk5`, `penerima`, `penerima-mk5`, `pengirim`, `pengirim-mkm6`, `admin`, `admin-mk5`, `management`, `superadmin`, and `multi-role`.

Demo action is available in POS development preview and uses repository APIs. It is idempotent and does not reset localStorage. Current supported demo scenario is Dus Bekas for MK2 and MK5.

## Office PC synchronization safety

Office path: `C:\xampp\htdocs\mk-pos\mk-pos-main-preserved`.

Before any pull or merge, inspect local state:

```powershell
Set-Location C:\xampp\htdocs\mk-pos\mk-pos-main-preserved
git status --short --branch
git log -1 --oneline
git fetch origin
git rev-list --left-right --count HEAD...origin/production/mvp
git ls-files --others --exclude-standard
```

If local backend work or other changes exist, back them up and review their ownership before synchronization. Do not reset, clean, discard, or overwrite them automatically. Only after the office working tree is understood should the owner choose a non-destructive merge/rebase/pull strategy.

## Manual UAT checklist for office PC

1. Login as `kasir-mk2`; open POS; load demo; select categories; add kg and unit items; edit cart; complete cash checkout; verify availability and nota.
2. Login as `kasir-mk5`; verify outlet isolation and MK5 demo; repeat cart/checkout checks.
3. Search `/riwayat-penjualan`; verify saved transaction, outlet, buyer, payment, total, detail, and reprint without duplicate sale.
4. Login as `penerima` and `penerima-mk5`; verify destination-scoped Mutasi Masuk and receiving restrictions.
5. Verify unauthorized direct URLs redirect to access denied.
6. Test refresh after each persisted operation and confirm no duplicate records.
7. Record browser console errors and screenshots for any discrepancy.

## Exact next task

Implement D.2 Laporan Penjualan from `mk-pos.main-preserved.sales`, reusing the existing persisted snapshot contract and authorized outlet scope. Then continue D.3, D.4, D.5, and Dashboard. Do not begin by resetting office local changes.

## Final Phase G handover

- Latest pushed frontend checkpoint before this update: `e33aa4dcde3ab829e7e459c693136c17727b9ab1`.
- Frontend regression: `166/166 PASS`; F.5 integration: `3/3 PASS`.
- Manual UAT checklist: `docs/production/frontend-manual-uat.md`.
- Preview startup:
  ```powershell
  $env:APP_ENV="development"
  $env:PORT="18081"
  go run ./cmd/frontend-preview
  ```
- Mock accounts use password `admin123`; use only configured identities listed above.
- Browser localStorage/sessionStorage is local to each laptop and is not synchronized by GitHub.
- Protected office files remain excluded and must not be copied automatically: `cmd/server/main.go`, `internal/config/config.go`, `docs/production/database.md`, `docs/production/open-decisions.md`.
- `web/static/css/app.css` is generated from tracked `web/static/css/input.css`; isolated output matches the current working-tree CSS hash and is included in the handover checkpoint.
- Browser E2E, physical printing, production authorization, database persistence, and owner UAT remain outstanding.
- Laptop setup:
  ```powershell
  git clone https://github.com/ajengdhiyaa21/mk-pos.git
  Set-Location .\mk-pos
  git switch production/mvp
  git fetch origin
  git status --short --branch
  git rev-parse origin/production/mvp
  npm ci
  go mod verify
  ```
  If an existing repository has uncommitted changes or divergence, stop and back it up before synchronizing. Do not use `git clean`, `git reset`, or destructive restore commands.

Status: READY FOR MANUAL UAT WITH DOCUMENTED LIMITATIONS.
