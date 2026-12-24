# R03A Development Handover

Repository: `https://github.com/ajengdhiyaa21/mk-pos.git`
Branch: `production/mvp`
Checkpoint: `feat: add receipt foundation development checkpoint`

## Status

R03A is **PARTIAL — IMPLEMENTED WITH LIMITATIONS**. Receipt domain/storage and focused tests are included. This is not production-safe or final acceptance.

## Completed

- Browser-local receipt state with stable receipt/source IDs.
- Initial receipt, Hold approval/rejection, subsequent receipt, excess tracking, and approved-source read contract.
- Quantity invariants, duplicate event protection, malformed-storage/write-failure handling, and receiving authorization.
- POS and Pricing remain unavailable; no receipt UI or database integration was added.

## Remaining R03A work

- Verify source document/item IDs against persisted Mutasi records.
- Complete safe receipt correction and allocation integration contract.
- Add remaining domain coverage and owner review.

## Approved rules and authorization

Actual accepted quantity is eligible for future Pricing only after approval. Hold, rejected, unconfirmed excess, and unresolved shortage are not eligible. Hold may be resolved without increasing actual receipt quantity. Subsequent receipts preserve the original mutation number and history. Penerima may confirm/hold/resolve/reject receiving events; correction requires separate permission.

## Environment and setup

Windows PowerShell, Go, Node.js, npm, and the existing Tailwind CLI are required. Preview command: `$env:APP_ENV='development'; $env:PORT='18081'; go run .\cmd\frontend-preview`. It binds to `127.0.0.1` and does not require a database.

## Mock accounts

Existing development accounts use prototype password `admin123`: `admin`, `superadmin`, `management`, `penerima`, `pengirim`, `kasir-mk2`, and `kasir-mk5`. These are mock identities only.

## Verification commands

`node --test web/static/js/tests/*.test.mjs`
`npm.cmd run build:css`
`go test ./cmd/frontend-preview ./internal/router ./internal/render ./internal/handler`
`git diff --check`

## Known limitations

GitHub does not synchronize browser localStorage, local databases, ignored dependencies, or excluded working-tree changes. Browser verification is not automated. Production authentication/session/audit, database, migrations, Pricing queue, POS catalog, FIFO, and stock deduction remain deferred.

## Excluded working-tree changes

- `cmd/server/main.go`
- `internal/config/config.go`
- `docs/production/database.md`
- `docs/production/open-decisions.md`

These files must be reviewed selectively and must not be overwritten automatically.

## Recommended next step

R03A.1 — Persisted Mutation Source Verification & Receipt Foundation Closure. Do not start R03B until source verification and remaining domain coverage are reviewed.

## Laptop handover

New laptop: clone the `production/mvp` branch, then run `git status --short` and `git branch --show-current` before any changes.

Existing repository: run `git status --short --untracked-files=all`, `git branch --show-current`, `git fetch origin`, and `git rev-list --left-right --count origin/production/mvp...production/mvp`. If local changes, divergence, or unexpected files exist, stop and review; do not blindly pull, reset, clean, or overwrite files.
