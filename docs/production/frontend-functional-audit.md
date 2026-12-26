# Frontend Functional Audit — Phase F.1

Tanggal audit: 2026-12-26
Baseline: `06f29ea49efb4217e387a69b8886d848d53ff948`
Status: audit-only; tidak ada perubahan fitur.

## Kesimpulan

Audit source-level dan regression menemukan fondasi frontend berjalan, tetapi belum siap ditutup sebagai acceptance penuh. Klasifikasi keseluruhan: **READY WITH LIMITATIONS**. Gap utama berada pada rendering Dashboard berbasis permission, keterhubungan beberapa sumber Dashboard, batas tampilan Log Aktivitas, dan verifikasi browser yang belum tersedia.

## Bukti repository dan verifikasi

- Branch: `production/mvp`; HEAD sesuai baseline.
- Empat perubahan lokal terlindungi tetap tidak disentuh dan tidak masuk scope audit.
- Route terdaftar: 23 (termasuk login/access-denied dan compatibility Pricing routes).
- Test file frontend: 17; baseline fresh sebelumnya 142/142 PASS.
- Browser automation: **NOT VERIFIED**. `python` dan `py` tidak tersedia; tidak ada browser runner project yang dapat dijalankan tanpa instalasi baru.
- Smoke HTTP tidak menggantikan verifikasi interaksi browser.

## Page coverage matrix

| Route | Template/module | Klasifikasi | Evidence / gap |
|---|---|---|---|
| `/`, `/login`, `/akses-ditolak` | `dashboard.html`, `login.html`, `access-denied.html` | PARTIAL | Render dan route tersedia; Dashboard belum merender seluruh section permission. |
| `/master-barang` | `master-items.html`, `master-items.js`, `master-items.mjs` | FUNCTIONAL | CRUD referensi, kategori, validation, permission dan persistence memiliki test coverage; browser belum diverifikasi pada audit ini. |
| `/mutasi-keluar`, `/mutasi/baru` | `mutation-out.html`, `mutation-new.html`, `mutation-outgoing.js`, `mutation-form.js` | PARTIAL | Source mutation dan nota terhubung; audit lanjutan diperlukan untuk interrupted-write dan complete browser workflow. |
| `/mutasi-masuk` | `mutation-in.html`, `receiving.js`, `receipt-domain.mjs` | PARTIAL | Initial receipt, hold, shortage, subsequent receipt tersedia; beberapa operasi UI masih memakai prompt dan belum seluruh histori ditampilkan. |
| `/laporan-selisih` | `discrepancy.html`, `discrepancy-report.js` | FUNCTIONAL | Canonical receipt/discrepancy calculations, filters, detail, print tersedia; browser belum diverifikasi. |
| `/pos` | `pos.html`, `pos-protected.js`, `pos.js`, `pos-sales.mjs` | PARTIAL | Cart/payment/snapshot tersedia; audit wajib melanjutkan proof untuk revalidation, idempotency dan outlet isolation end-to-end. |
| `/riwayat-penjualan` | `sales-history.html`, `sales-history.js` | FUNCTIONAL | Reads persisted sales snapshots and prints nota; pagination/detail historical depth belum tersedia. |
| `/laporan-penjualan` | `sales-report.html`, `reports.js` | FUNCTIONAL | Persisted sales report, filters, outlet scope dan print tersedia menurut source/test evidence. |
| `/laporan-mutasi` | `laporan-mutasi.html`, `mutation-report.js` | PARTIAL | List/detail/filter/print tersedia; historical drill-down batch/resolution masih terbatas. |
| `/log-aktivitas` | `activity-log.html`, `activity-log.js` | PARTIAL | Activity adapter, scope, filter, detail tersedia; render dibatasi 100 item dan sebagian event mutation diturunkan dari document timestamps. |
| `/pricing`, `/pricing/mk2`, `/pricing/mk5` | pricing landing modules/templates | FUNCTIONAL | Outlet navigation dan permission route tersedia; receipt-based queue remains dependent on approved integration scope. |
| Pricing set/correct routes | `pricing*.html`, `pricing.js` | PARTIAL | Queue/correction logic ada; full receipt allocation and browser workflow require F.2 evidence. |
| Compatibility Pricing routes | `pricing.html`, `pricing-set.html`, `pricing-correct.html` | NOT VERIFIED | Registered aliases require direct permission and redirect regression coverage. |

## Findings

| ID | Priority | Module / evidence | Expected vs actual | Minimal fix / tests | Owner approval |
|---|---|---|---|---|---|
| F-001 | P1 | Dashboard: `web/static/js/pages/dashboard.js`, `buildDashboard()` and `init()` | `visibleDashboardSections()` calculates sales, mutations, receiving, discrepancies, pricing, activity, but `dashboard.html` only renders sales and mutation areas. Authorized receiving/pricing/discrepancy/activity users do not see their section. | Add permission-driven section renderers using canonical report helpers; test every role and multi-role composition. | No, existing approved rules. |
| F-002 | P1 | Dashboard `init()` | `buildDashboard()` receives `activities: []`; its activity calculation therefore can never show actual recent activity. | Read activity sources through the existing adapter and apply outlet scope; test recent activity and no-fabrication behavior. | No. |
| F-003 | P1 | Dashboard `buildDashboard()` | Mutation report is built from raw `sources.mutations` without the same actor-scoped repository query used by report pages. Current DOM hides some sections, but the calculation boundary is not consistently authorization-first. | Scope mutation/receipt sources before calculation or expose a scoped repository API; test unauthorized outlet exclusion. | No. |
| F-004 | P2 | Dashboard template/module | Pending payment total, average value, outlet comparison, quantity-by-unit, receiving discrepancy metrics and pricing readiness are calculated or supported by domain but not displayed. | Add only authorized supported metrics with explicit unavailable states; regression tests for cash, pending transfer, mixed units. | No, unless metric policy changes. |
| F-005 | P2 | `activity-log.js` | Rendering uses `activities.slice(0, 100)` with no pagination or older-event access. | Add pagination/load-more or document bounded history as an explicit limitation; test >100 events. | No for pagination; policy decision if hard limit is intentional. |
| F-006 | P2 | `activity-log.js` / `buildActivityLog()` | Mutation activity includes inferred document timestamps rather than a complete event history. This can under-report or mislabel historical actions. | Use persisted activity/event records where available and label inferred fields; test event completeness. | Possibly, if historical contract is expanded. |
| F-007 | P2 | `receiving.js` | Hold, shortage and subsequent actions use `window.prompt`; no consistent inline validation/focus/error UX and the full event history is not presented in the page. | Replace with existing dialog pattern and render event history; test invalid quantity, reason and refresh persistence. | No for UX; business policy remains unchanged. |
| F-008 | P2 | `mutation-report.js` | Report detail renders a summary table, but subsequent receipt/resolution event history is not fully exposed in the drill-down. | Reuse receipt history contract in detail panel; test multiple batches, partial resolution and no double count. | No. |
| F-009 | P2 | POS and reports | Source-level evidence is strong, but browser end-to-end verification is unavailable. | Run isolated browser UAT with Playwright or supported browser tooling; test MK2/MK5, payment, snapshot, nota and reports. | No, tooling decision only. |
| F-010 | P3 | Compatibility Pricing routes | Legacy aliases remain registered and require explicit redirect/authorization regression evidence to ensure they cannot expose stale UI. | Add route matrix tests for aliases and unauthorized identities. | No. |

## Interactive audit notes

- CRUD, search, filter, tab, detail, print, pricing correction, receiving actions and POS controls have actual bindings in page modules; no broad unbound-control pattern was found in the audited modules.
- `discrepancy-report.js`, `mutation-report.js`, `sales-history.js`, and `reports.js` bind their detail/filter/print actions.
- `master-items.js` performs domain operations and re-renders after successful persistence; mutation permissions are enforced by domain helpers.
- `pos.js` contains a demo-load control. It must remain development-only and must not be treated as production operational data.
- Browser-level focus, keyboard, responsive overflow and console behavior remain NOT VERIFIED in this audit.

## Workflow assessment

The source graph contains the intended chain from mutation documents to receipt domain/storage, pricing storage, POS sales snapshots, sales history and reports. The receipt-to-Pricing and Pricing-to-POS contracts are not yet proven as a single browser workflow. Receipt UI exists but does not expose every domain event/history path. Pricing and POS therefore remain PARTIAL for end-to-end acceptance, even though their isolated tests pass.

## Recommended manual UAT

1. Admin/Superadmin: open every route, inspect all Dashboard sections, compare MK2/MK5 totals, and verify unauthorized direct URLs.
2. Management: verify read-only Dashboard/report access and absence of operational mutation controls.
3. Pengirim: verify only origin/outgoing monitoring and no receiving mutation.
4. Penerima: verify incoming receipt, hold, shortage and discrepancy scope.
5. Kasir MK2/MK5: verify selling-outlet isolation, payment rules, revalidation, nota and history.
6. Multi-role: verify union without duplicate sections or cross-outlet leakage.
7. Mobile/desktop: verify dialogs, tables, filters, print preview, keyboard focus and console/network errors.

## Audit conclusion

No P0 data-loss or confirmed authorization bypass was established by this source audit. P1 gaps F-001–F-003 prevent final frontend closure because the Dashboard does not yet honor its own computed role sections consistently. F.2 should begin with Dashboard section completion and scoped calculation boundaries, followed by receiving UI history and end-to-end workflow verification.
