# MK POS Production-First Roadmap

## Owner-approved direction

- Database: MySQL / MariaDB.
- Real authentication and server-side authorization.
- Preserve the main-preserved visual system.
- Prototype acceptance remains historical and is not a prerequisite for production work.

## Roadmap

1. MVP-0 — Audit and transition.
2. MVP-1 — Database and backend foundation.
3. MVP-2 — Authentication, roles, permissions, and outlet scope.
4. MVP-3 — Mutasi Keluar.
5. MVP-4 — Mutasi Masuk and discrepancy.
6. MVP-5 — POS and sales.
7. MVP-6 — Dashboard and reporting.
8. MVP-7 — UAT, security, backup/restore, and deployment.

MVP-1 is the next implementation checkpoint. It must not create the full transaction schema prematurely; it establishes database infrastructure and identity/outlet foundations.

## MVP-1B — Identity & Outlet Foundation

MVP-1B adds additive outlet, user, role, permission, user-role, and role-permission schema plus scoped repositories and default-deny domain evaluation. It does not implement login, sessions, password authentication, transaction modules, or frontend changes.

## MVP-2 — Authentication and authorization

- MVP-2A: Authentication & Session foundation.
- MVP-2B: Authorization & frontend integration.
- MVP-2C: Combined verification and acceptance; independent review must complete before MVP-3.
