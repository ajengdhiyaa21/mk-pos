# Frontend Architecture

## Boundary

Keep Go, Gin, server-rendered HTML, Tailwind CSS v4, and vanilla ES modules.
This phase prepares frontend integration; it does not implement a production
backend or database.

## Recommended layers

```text
Template/page → page state → service interface → mock service / API adapter
                                         ↓
                              domain validation and authorization
```

- `internal/domain/`: Go domain models and status/value types.
- `internal/service/`: service interfaces and mock implementations.
- `internal/validation/`: master-data and domain input validation.
- `internal/authorization/`: default-deny permission and scope evaluation.
- `internal/validation/`: domain input validation.
- `web/static/js/services/`: browser service adapters.
- `web/static/js/pages/`: UI interaction and rendering only.

Important business rules must not exist only in JavaScript. Do not use
localStorage as the source of truth for roles, permissions, outlet assignment,
or transactions.

## Mock service recommendation

Use Go as the source of domain simulation and service contracts. JavaScript may
hold transient interaction state and render loading/error/success states. This
reduces duplication and makes a future API adapter replaceable.

Batch 1B adds a read-only `MasterDataService` for outlet, category, unit, and
product lookup. Its mock implementation is not an HTTP endpoint, production
authorization boundary, or database replacement yet. Free-text item references
remain reference values and do not create product records; operational-item
category and unit validation remains deferred to later transaction batches.
