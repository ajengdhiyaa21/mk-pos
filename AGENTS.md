# MK POS — Development Rules

## Repository baseline

- Develop on `prototype/main-preserved` from `main` baseline `58d6871`.
- Keep `main`, `prototype/frontend-v2`, and `develop/frontend-readiness` unchanged unless explicitly approved.
- Use Go, Gin, Go html/template, Tailwind CSS, and vanilla JavaScript already present in the repository.

## Strict visual preservation

Branch `main` is the strict visual baseline for MK POS. Preserve existing visual appearance, layout, typography, spacing, component styling, icons, colors, borders, cards, tables, inputs, buttons, header, sidebar, and design language. Implement approved functional changes with the minimum necessary visual modifications.

Do not redesign, modernize, or reinterpret existing UI without explicit user approval. Frontend design skills must comply with this preservation policy.

For new pages, reuse the existing components, colors, typography, spacing, and interaction language from `main`.

## Functional scope

- Remove inventory and pricing functionality as approved.
- Replace outlet contribution reporting with inter-outlet mutation reporting.
- Keep POS independent from product catalog, stock, FIFO, pricing master, and mutation documents.
- Use manual transaction input, mock authentication, role permissions, and assigned outlet scope.
- Do not implement production authentication, database, or API without separate approval.

## Production-first transition

- The current production development branch is `production/mvp`.
- Use MySQL/MariaDB for approved production persistence; do not use the POP One database or production credentials during development.
- Production authentication, server-side authorization, outlet scope, migrations, and transaction boundaries are required for production work.
- Preserve prototype documentation and `prototype/main-preserved` as historical references; P4A-C2 remains preserved but not accepted.
- Keep the main-preserved visual design as the frontend source of truth; backend work must not trigger unrelated UI redesign.

## Working rules

- Do not start the next functional batch before user acceptance of the current batch.
- Preserve existing behavior outside the approved scope.
- Do not add dependencies without approval.
- Verify changes with relevant tests and `git diff --check`.
- Do not commit, push, merge, or rebase unless explicitly requested.

## Production milestone policy

- Development proceeds by feature and milestone, with proportional risk-based testing.
- Critical/High findings and Medium findings affecting security, data integrity, or foundations must be resolved before the next milestone.
- Low findings may be scheduled by impact.
- Consolidate full regression and independent review at milestone boundaries; do not repeat unchanged integration audits without a technical reason.
- Frontend layout is adaptable when the documented data contract remains stable; domain rules must remain in backend/domain/database layers, not only in JavaScript or HTML.
- Preserve modular boundaries, documented contracts, and explicit compatibility notes for breaking changes.
