# MK POS Main-Preserved Implementation Plan

## Objective

Develop the approved functionality from `main` while preserving the original visual design with minimum necessary changes.

## Implementation order

1. Remove inventory and pricing routes, templates, navigation entries, and unused dependencies after dependency verification.
2. Replace outlet contribution reporting with inter-outlet mutation reporting using existing report visual components.
3. Add mock login, role permission evaluation, and assigned outlet scope using main visual language.
4. Adapt Mutasi Keluar and Buat Mutasi while preserving main table/card styling and adding only approved fields/behavior.
5. Adapt POS Kasir to manual transaction input without catalog, stock, FIFO, pricing master, or mutation linkage.
6. Align dashboard and reports with approved metrics and terminology without changing component styling.
7. Verify each batch and obtain user acceptance before proceeding.

## Reusable prototype logic

Review selectively from `prototype/frontend-v2`:

- Mock authentication fixtures and session contract.
- Permission evaluator and assigned outlet scope.
- Mutation schema, routing, numbering, storage, and domain tests where compatible.
- Quantity grouping and conditional-field normalization.

Do not copy prototype templates or styling wholesale. Reuse only logic and tests that do not introduce the prototype visual redesign or excluded business scope.

## Verification per batch

- Go tests, vet, and build.
- Node built-in tests and JavaScript syntax checks.
- `git diff --check`.
- Manual browser acceptance at relevant viewports.
- Visual comparison against `main`.

## Definition of done

- Approved functionality works.
- Original main visual language is preserved.
- Excluded inventory/pricing behavior is absent.
- No regression to approved navigation, authentication, or responsive behavior.
- User accepts the batch before the next batch starts.
