# MK POS Development Handover

## Baseline

- Visual and source baseline: `main` at `58d6871cb25e50f644ef288e8f89e5d4a9f917c0`.
- Development branch: `prototype/main-preserved`.
- Worktree: `C:\xampp\htdocs\mk-pos\mk-pos-main-preserved`.
- Existing `prototype/frontend-v2` work, including uncommitted P4A-C2 changes, is preserved separately.

## Approved strategy

Use `main` as a strict visual baseline. Change functionality only where required by approved requirements. Do not wholesale-copy prototype UI changes or restore removed business logic.

Reusable logic and tests from `prototype/frontend-v2` may be adopted selectively after compatibility review. C1 mutation domain/storage modules are not copied automatically because this worktree starts from `main` and the visual baseline is independent from prior UI implementation.

## Permission and outlet scope

Use mock authentication only for the frontend prototype. Permissions are role-based and outlet assignments constrain outlet-scoped operations. Production security, database persistence, and API authorization are outside this preparation scope.

## Preparation boundary

This handover records requirements, scope, open decisions, and implementation order only. No source code, CSS, dependency, browser storage, or business behavior has been changed.
