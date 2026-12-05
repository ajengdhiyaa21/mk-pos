# MK POS Route Access Mapping

Status values are deliberately separate:

- **Proposed policy:** intended resource/action and scope based on the current
  permission catalog.
- **Actual enforcement:** whether Batch 2 middleware is attached today.

No existing page route is modified in Batch 2. All business pages below are
`UNPROTECTED / PENDING INTEGRATION` until Batch 3A coordinates login, trusted
session handling, and route guards.

| Method | Route | Purpose | Classification | Proposed permission | Proposed scope | Unresolved decision | Actual enforcement |
|---|---|---|---|---|---|---|---|
| GET/HEAD | `/static/*` | Static assets | Public/static | None | Public | None | Existing static handler |
| GET | `/` | Dashboard | Protected page | Dashboard permission TBD | Reporting breadth TBD | Dashboard page permission | UNPROTECTED / PENDING INTEGRATION |
| GET | `/mutasi-keluar` | Outgoing mutation list | Protected business page | `mutation.create` | Assigned outlet | Final page-view policy | UNPROTECTED / PENDING INTEGRATION |
| GET | `/mutasi/baru` | Create mutation form | Protected business page | `mutation.create` | Assigned outlet | Final page-view policy | UNPROTECTED / PENDING INTEGRATION |
| GET | `/mutasi-masuk` | Receiving page | Protected business page | `receiving.approve` | Assigned outlet | Final page-view policy | UNPROTECTED / PENDING INTEGRATION |
| GET | `/laporan-selisih` | Discrepancy report | Protected report | Report permission TBD | Reporting scope TBD | Report permission and breadth | UNPROTECTED / PENDING INTEGRATION |
| GET | `/persediaan` | Inventory view | Protected inventory page | Permission TBD | Scope TBD | Inventory page permission | UNPROTECTED / PENDING INTEGRATION |
| GET | `/pos` | Cashier sales page | Protected transaction page | `sale.create` | Assigned outlet; MK2/MK5 only | None for sale authority | UNPROTECTED / PENDING INTEGRATION |
| GET | `/pengaturan-harga` | Price management | Protected management page | `price.manage` | Reporting/management scope TBD | Management reporting breadth | UNPROTECTED / PENDING INTEGRATION |
| GET | `/riwayat-penjualan` | Sales history | Protected report | `report.view` | Reporting scope TBD | Reporting breadth | UNPROTECTED / PENDING INTEGRATION |
| GET | `/laporan-penjualan` | Sales report | Protected report | `report.view` | Reporting scope TBD | Reporting breadth | UNPROTECTED / PENDING INTEGRATION |
| GET | `/kontribusi-outlet` | Outlet contribution report | Protected report | `report.view` | Reporting scope TBD | Reporting breadth | UNPROTECTED / PENDING INTEGRATION |
| GET | `/log-aktivitas` | Activity audit log | Protected audit page | `audit.view` | Reporting scope TBD | Reporting breadth | UNPROTECTED / PENDING INTEGRATION |

The proposed policies are not new grants and do not authorize roles that do
not already receive the permission. Unresolved mappings remain default-deny
requirements for Batch 3A design, not active protection in the current app.

## Batch 3A actual status

| Method | Route | Purpose | Proposed policy | Proposed scope | Unresolved decision | Actual enforcement |
|---|---|---|---|---|---|---|
| GET | `/login` | Login form | Public | Public | None | Public; CSRF token issued |
| POST | `/login` | Development authentication | Valid server-side credentials | Public request; creates opaque session | Production authentication TBD | Public endpoint with CSRF and bcrypt boundary |
| POST | `/logout` | Session invalidation | Authenticated session + CSRF | Current session | Production session store TBD | CSRF-protected session deletion |
| GET | `/akses-terbatas` | Authenticated no-permission landing | Authenticated only | Assigned identity | None | Protected by session resolver |

The existing page routes are now registered behind the session resolver and
active-account middleware in the application router. Routes with a mapped
permission use the existing authorization evaluator; dashboard, discrepancy,
and inventory remain default-deny because their page permissions are still
unresolved. This is development-only enforcement and requires explicit local
authentication configuration. It is not a production security claim.
