# Production Architecture Direction

## Target shape

Go/Gin remains the HTTP application boundary. Production data moves from browser storage to a MySQL/MariaDB-backed repository accessed by server-side handlers and domain services.

The browser remains responsible for presentation and interaction only. Authentication, authorization, outlet scope, validation, transaction boundaries, numbering, and audit events are server responsibilities.

## MVP-1 boundaries

MVP-1 establishes:

- Database configuration and connection lifecycle.
- Connection pooling and startup failure behavior.
- Migration infrastructure.
- Outlet, user, role, and permission foundation.
- Single outlet assignment and multi-role relations.
- Repository interfaces and transaction boundary conventions.
- Health/readiness checks.

MVP-1 does not implement complete mutation, receiving, discrepancy, POS, payment, inventory, FIFO, or pricing workflows.

## Database recommendation

Use a dedicated MySQL/MariaDB development database and a dedicated least-privilege application account. Confirm the actual engine/version before deployment. Prefer `utf8mb4` and an explicit application timezone policy; do not rely on server-local timezone defaults.

MVP-1A now provides the SQL driver, validated configuration, connection lifecycle, explicit migration runner, transaction helper, and liveness/readiness endpoints. Identity/outlet schema remains Batch 1B; transaction tables remain out of scope.
