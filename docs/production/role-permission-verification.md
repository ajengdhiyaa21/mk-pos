# F.4 Role, Permission, and Outlet Verification

Status: source-level verification checkpoint; browser interaction and production authorization are not verified.

## Identity and route matrix

| Identity | Assigned outlet | Verified route scope | Expected result | Evidence |
|---|---|---|---|---|
| `superadmin` | MK2 | All registered application routes | PASS | `mock-auth.test.mjs`: admin/superadmin route coverage |
| `admin` | MK2 | All registered application routes | PASS | `mock-auth.test.mjs`: admin/superadmin route coverage |
| `management` | MK2 | Dashboard, reports, discrepancy, master read/manage; no POS | PASS | `mock-auth.test.mjs` |
| `pengirim` | MK3 | Mutasi Keluar/Buat Mutasi; no Mutasi Masuk/POS | PASS | `mock-auth.test.mjs` |
| `pengirim-mkm6` | MKM6 | Configured sender identity and outlet | NOT VERIFIED | Identity configuration inspected; no dedicated route test |
| `penerima` | MK2 | Mutasi Masuk; no Mutasi Keluar/POS | PASS | `mock-auth.test.mjs` |
| `penerima-mk5` | MK5 | Configured receiving identity and outlet | NOT VERIFIED | Identity configuration inspected; no dedicated route test |
| `kasir-mk2` | MK2 | POS and sales history; no mutation/Pricing | PASS | `mock-auth.test.mjs` |
| `kasir-mk5` | MK5 | POS and sales history; no mutation/Pricing | PASS | `mock-auth.test.mjs` |
| `multi-role` | MK2 | Management plus cashier permission union, one outlet | PASS | `mock-auth.test.mjs` |

Direct route access is deny-by-default for registered routes and now rejects unknown paths in `canAccessPath`. Sidebar filtering remains a presentation aid; page guard and repository guards are independently tested where available.

## Action and outlet-scope evidence

- Mutation storage tests cover sender permission, assigned-origin scope, draft mutation protection, and unauthorized state preservation.
- Receiving tests cover destination-outlet scope, receipt permission, Hold/shortage operations, and unauthorized writes.
- Pricing tests cover outlet-specific queue scope, approved receipt eligibility, allocation limits, and correction protection.
- Master Barang tests cover identity resolution, management permission, deactivation reason validation, and forged identity rejection.
- POS/sales tests cover selling-outlet scope and persisted transaction protections.
- Report and Activity Log tests cover authorized filtering and historical read-only behavior.

## Result classification

| Category | Result |
|---|---|
| Automated evaluator and repository tests | PASS when listed above |
| Browser interaction tests | NOT VERIFIED |
| Production server-side authorization | NOT VERIFIED / out of scope |
| Database-backed authorization | NOT VERIFIED / database access prohibited |
| Unsupported or unknown identity data | FAIL CLOSED |
| Unknown route path | FAIL CLOSED |

## Known limitations

The mock authentication model is frontend development infrastructure and is not production authorization. The broad Admin, Superadmin, and Management monitoring permissions remain unchanged because they are part of the approved development matrix. Browser-based direct-route and action interaction evidence remains outstanding. Payment verification remains an independent permission and no new payment-verification workflow was introduced by F.4.
