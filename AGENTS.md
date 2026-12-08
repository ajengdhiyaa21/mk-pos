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

## Working rules

- Do not start the next functional batch before user acceptance of the current batch.
- Preserve existing behavior outside the approved scope.
- Do not add dependencies without approval.
- Verify changes with relevant tests and `git diff --check`.
- Do not commit, push, merge, or rebase unless explicitly requested.
