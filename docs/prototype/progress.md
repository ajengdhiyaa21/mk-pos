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

P4A-C2 work remains exclusively on `prototype/frontend-v2`.
