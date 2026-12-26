# MK POS Frontend Manual UAT Checklist

Status: prepared for owner execution. Do not mark a scenario PASS without observing it in the browser and recording evidence.

## Runtime

- Branch: `production/mvp`
- Checkpoint: `4626d7f5bbee662fa980e65027bfb572855a9487`
- Preview: `http://127.0.0.1:18081`
- Start preview:
  ```powershell
  $env:APP_ENV="development"
  $env:PORT="18081"
  go run ./cmd/frontend-preview
  ```
- Configured mock accounts use password `admin123`.
- Use isolated or explicitly approved demo data. Do not clear browser storage.

For every scenario record: Actual result, PASS/FAIL/NOT TESTED, screenshot/evidence path, and bug notes.

## Critical workflows

| ID | Scenario/account | Expected result | Actual / status / evidence |
|---|---|---|---|
| UAT-01 | Login/logout for all configured identities | Correct landing, role/outlet label, and cleared session after logout | |
| UAT-02 | MK3→MK2 mutation with `pengirim`, `penerima`, `admin`, `kasir-mk2` | Draft save/reload/edit/send, receipt, Pricing, POS, sale, and history work end-to-end | |
| UAT-03 | MKM6→MK5 with `pengirim-mkm6`, `penerima-mk5`, `admin-mk5`, `kasir-mk5` | MK5 workflow works and remains isolated from MK2 | |
| UAT-04 | Partial and subsequent receipt | Unexamined items remain unexamined; history and shortage remainder persist | |
| UAT-05 | Partial Hold approval and rejection | Hold/rejected quantities are not sellable; reasons and actors remain visible | |
| UAT-06 | Partial/full shortage closure | Original quantities stay immutable; resolved and remaining quantities are distinct | |
| UAT-07 | Pricing allocation and correction | No over-allocation; available quantity and correction protections are accurate | |
| UAT-08 | POS weight-based and individual-unit sales | Unit validation, FIFO, availability reduction, and overselling rejection work | |
| UAT-09 | Cash, transfer, retry, and failure | Payment semantics persist; retry does not duplicate a sale | |
| UAT-10 | Nota preview/reprint | Original snapshot is used; reprint causes no operational write | |

## Reports and history

| ID | Module | Expected result | Actual / status / evidence |
|---|---|---|---|
| UAT-11 | Riwayat Penjualan | Search, date/payment/outlet filters, pagination, detail, and reprint use authorized snapshots | |
| UAT-12 | Laporan Penjualan | Filtered summaries, rows, outlet comparison, and print use the same dataset | |
| UAT-13 | Laporan Mutasi | Read-only detail shows lifecycle, receipt quantities, and historical events without operational actions | |
| UAT-14 | Laporan Selisih | Hold, rejected, shortage, excess, resolved, and unexamined states remain distinct by unit | |
| UAT-15 | Log Aktivitas | Search finds older events; page size, paging, and detail work across the full authorized dataset | |
| UAT-16 | Dashboard | Role sections, date filter, recent activity, and current attention are authorized and accurate | |

## Access, persistence, and responsive checks

| ID | Scenario | Expected result | Actual / status / evidence |
|---|---|---|---|
| UAT-17 | Direct route access by every configured role | Unauthorized routes and actions are denied | |
| UAT-18 | Cross-outlet detail/actions | No cross-outlet records, writes, receipt events, Pricing, or sales leak | |
| UAT-19 | Refresh and logout/login transitions | Persisted records remain available; logout clears access | |
| UAT-20 | Empty, no-match, and storage-error states | States are distinct and do not become fabricated zero values | |
| UAT-21 | Responsive review at 1366, 1024, 768, and 390px | Tables, filters, dialogs, POS cart, and long values do not overlap or clip | |

## Deferred or blocked

Browser E2E, physical printer output, production authentication/authorization, database persistence, production payment verification, unsupported excess approval/return/disposal workflows, and final owner acceptance remain unverified. Do not mark these scenarios PASS from repository tests or HTTP responses.
