# MK POS Prototype V2 — Development Handover

Tanggal: 8 Desember 2026
Project: `D:\\xampp\\htdocs\\mk-pos-main`
Branch: `prototype/frontend-v2`
Baseline sebelum finalisasi dokumentasi: `12fbafa850148386b94ad30c5b75e7169973747a` (`wip: hand over prototype v2 through p3.1`). Finalisasi dokumentasi belum dibuat sebagai commit.

## Status dan scope

Prototype frontend untuk pencatatan mutasi barang dan transaksi penjualan barang bekas/kurang layak jual. Aplikasi bukan sistem persediaan. Tidak ada database, authentication backend, stock management, FIFO, katalog produk, master harga, atau hubungan item POS dengan mutasi.

- P0 — completed and approved.
- P1 — completed and approved.
- P2 — completed and accepted.
- P2.1 — completed and accepted; manual retest pengguna 21 PASS, 0 FAIL.
- P3 — **COMPLETED — ACCEPTED**; manual acceptance pengguna 41 PASS, 0 FAIL.
- P3.1 — **COMPLETED — ACCEPTED**; targeted retest pengguna 7 PASS, 0 FAIL.
- P4A-C1 — **COMPLETED — ACCEPTED** pada 2026-12-08; remediation findings 7/7 resolved. P4A-C2 **READY AFTER C1 COMMIT AND PUSH**; C3/C4 dan P4B belum dimulai.
- P4B sampai P7 — belum dimulai.

Manual browser acceptance dilakukan oleh pengguna melalui browser PC kantor pada 8 Desember 2026. P4A-C1 telah diterima pengguna; browser acceptance untuk UI C1 **NOT TESTED** dan deferred ke UI checkpoints. Mock authentication hanya simulasi frontend dan bukan production security.

## Approved business requirements

- Kategori: Barang Dagangan, Aset / Barkas, Residu / Ex Property, Dus / Duplek.
- Nama barang, kondisi, dan satuan Lainnya free text; harga POS manual numerik.
- Nomor aset wajib untuk Aset / Barkas dan opsional untuk Residu / Ex Property.
- Mutasi dan penjualan independen; POS tidak mengambil data mutasi, katalog, atau persediaan.
- Hanya MK2 dan MK5 yang dapat menjual; nama pembeli wajib.
- Satuan: pcs, kg, unit, ikat, dan Lainnya.

## Approved permission matrix

| Permission | Superadmin | Admin | Management | Pengirim | Penerima | Kasir |
|---|---:|---:|---:|---:|---:|---:|
| dashboard | Yes | Yes | Yes | Yes | Yes | Yes |
| mutation-out | No | No | No | Yes | No | No |
| mutation-new | No | No | No | Yes | No | No |
| mutation-in | No | No | No | No | Yes | No |
| discrepancy | No | No | Yes | Yes | Yes | No |
| pos | No | No | No | No | No | Yes |
| sales-history | No | No | Yes | No | No | Yes |
| sales-report | No | No | Yes | No | No | No |
| mutation-report | No | No | Yes | No | No | No |
| activity-log | Yes | Yes | No | No | No | No |

Multiple role menggunakan union permission eksplisit dan default-deny. POS untuk role Kasir dibatasi MK2/MK5; `sales-history` dari role Management tetap berlaku lintas outlet pada akun multiple-role.

## Technology and repository

- Go `go1.26.0 windows/amd64`.
- Node.js `v24.22.1`; npm `11.19.1`.
- Tailwind CSS dan `@tailwindcss/cli` `4.3.5`.
- Gin, Go `html/template`, vanilla JavaScript ES modules, Inter.
- Remote: `origin https://github.com/ajengdhiyaa21/mk-pos.git`.
- Worktree prototype: `D:/xampp/htdocs/mk-pos-main` → `prototype/frontend-v2`.
- Other worktree: `D:/xampp/htdocs/mk-pos` → `develop/frontend-readiness`; jangan disentuh.
- `package-lock.json` tersedia dan harus disertakan. `node_modules/` tidak perlu dipindahkan.
- Working tree pada baseline handover `12fbafa` bersih sebelum finalisasi dokumentasi.

## P2/P2.1 and P3/P3.1 context

P2 removed Persediaan, Pengaturan Harga, and the old outlet contribution page. `/laporan-mutasi` is the replacement. P2.1 added static mutation-report data and fixed drawer, backdrop, Escape, body scroll lock, and responsive overflow.

P3 adds `/login`, centralized identities, sessionStorage mock session, fixed landing paths, default-deny route permissions, role-filtered navigation, `/akses-ditolak`, dynamic identity, logout, and `pageshow` recheck.

P3.1 adds `multi-role-mk3`, correct Management reporting access versus Kasir outlet restriction, initial hidden protected workspace, noscript fallback, stable `data-auth-*`/`data-permission`/`data-sidebar-section` hooks, and monitoring-only Laporan Selisih. Discrepancy workflow controls remain deferred to P4B.

## Dummy accounts

Password active fixtures: `admin123`.

| Username | Role | Outlet | Landing |
|---|---|---|---|
| `superadmin` | Superadmin | MK2 | `/` |
| `admin` | Admin | MK2 | `/` |
| `management` | Management | MK2 | `/` |
| `pengirim` | Pengirim | MK3 | `/mutasi-keluar` |
| `penerima` | Penerima | MK2 | `/mutasi-masuk` |
| `kasir-mk2` | Kasir | MK2 | `/pos` |
| `kasir-mk5` | Kasir | MK5 | `/pos` |
| `multi-role` | Management + Kasir | MK2 | `/pos` |

Negative-test-only fixtures: `inactive-test`, `kasir-mk3`, `multi-role-mk3`.

## Latest verification

Latest checks passed: `go test ./...`, `go vet ./...`, `go build ./...`, Node mock-auth tests (8 passed, 0 failed), `node --check` on changed JavaScript, `npm run build:css` with Tailwind 4.3.5, and `git diff --check`.

Browser testing tersebut dilakukan oleh pengguna, bukan oleh Codex. P3/P3.1 manual acceptance telah diterima.

P3-UI-001 Mobile Table Horizontal Scrolling ditutup sebagai **CLOSED — NOT REPRODUCIBLE**. Runtime diagnosis dan targeted retest pengguna menunjukkan seluruh tujuh halaman tabel PASS; tidak ada perubahan source code atau CSS.

## Manual acceptance checklist

- Login valid/invalid, required fields, show/hide, loading, and refresh session.
- Correct landing for every approved identity.
- Malformed, inactive, unknown, and manipulated sessions rejected.
- Management history allowed but POS denied.
- Kasir MK2/MK5 POS/history allowed; Kasir MK3 denied.
- Multiple-role Management + Kasir MK3 keeps Management reporting but cannot sell.
- Protected workspace does not flash before validation.
- Sidebar permissions, empty sections, identity, logout, direct URL denial, and back navigation.
- Laporan Selisih monitoring-only.
- P2.1 drawer and responsive behavior retained.

## Limitations and open decisions

Mock auth is manipulable and not production security. There is no server session/API/database. Action-level authorization and actual outlet data filtering are deferred. P4A/P4B/P5/P6/P7 are not implemented. Browser automation is not performed by Codex.

Open business decisions remain: SOP kehilangan permanen; fungsi nominal mutasi; petugas verifikasi transfer; outlet resmi selain MK2/MK5; format final nota; tipe file bukti transfer; filter status laporan mutasi.

Permission matrix, default landing, and Native execution P3 are approved and are not open decisions.

## Setup pada PC kantor

Clone and checkout `prototype/frontend-v2`, then run `npm ci`. Do not copy `node_modules`; it is ignored by Git. `package-lock.json` must be included for reproducibility.

```powershell
npm ci
npm run build:css
go test ./...
go vet ./...
go build ./...
```

Run development server (default port `8080`):

```powershell
$env:APP_ENV = "development"
$env:PORT = "8080"
go run ./cmd/server
```

Open `http://localhost:8080/login`. For an embedded build use `npm run build:css`, `go build -o bin/mk-pos.exe ./cmd/server`, set `APP_ENV=production`, then run the binary.

Verify Codex skills are available on the office PC before agent-assisted work continues.

## Continue after transfer

Handover laptop ke PC kantor selesai. P3/P3.1 acceptance telah dicatat di `docs/prototype/progress.md`. Tidak diperlukan P3.2. Batch berikutnya yang dapat direncanakan setelah persetujuan pengguna adalah P4A — Mutasi Keluar.

P4A final user approval tercatat pada 8 Desember 2026: business rules 10/10 approved, technical approvals 5/5 approved, design specification dan implementation plan approved, Native Execution dengan checkpoint C1–C4, additional revision none. P4A-C1 telah diimplementasikan dan diremediasi setelah planning baseline commit; P4A-C2/C3/C4 dan P4B belum dimulai. Temporary prototype routing tetap berbeda dari routing resmi perusahaan yang masih open decision.

P4A-C1 remediation tercatat setelah targeted code review: scope-preserving repository operations, strict persisted schema validation, single-envelope initialized/numbering/documents persistence, seed collision validation, creator/outlet consistency, dan safe storage error handling telah diimplementasikan. Verification aktual: **18/18 mutation tests dan 26/26 seluruh Node tests PASS**, JavaScript syntax checks PASS, Go test/vet/build PASS. Explicit user acceptance **5/5 APPROVED** pada 2026-12-08. C1 berstatus **COMPLETED — ACCEPTED**. Reset mempertahankan `numbering.usedNumbers` dan `initialized: true`, sehingga nomor lama tidak digunakan ulang dan seed tidak muncul kembali setelah refresh. Reset authority melalui UI tetap deferred.

### C1 repository contract for C2/C3

`listDocuments(storage, identity)` dan `readDocumentById(storage, identity, documentId)` mengembalikan dokumen yang telah di-scope atau error storage. `createDraft(storage, input, identity, clock)`, `updateDraft(storage, documentId, patch, identity, clock)`, `deleteDraft(storage, documentId, identity)`, `directSend(storage, input, identity, clock)`, dan `sendDraft(storage, documentId, identity, clock)` mengembalikan `{ ok, document?, error?, errors? }`. Semua operation memvalidasi permission/outlet/lifecycle dan membaca envelope terbaru.

UI C2/C3 wajib menggunakan operation scoped tersebut. UI tidak boleh memanggil `writeDocuments()` secara langsung; fungsi tersebut adalah low-level storage seam untuk internal persistence/testing. UI juga tidak boleh menduplikasi business validation domain. Tidak ada permission baru dan reset tetap internal maintenance operation.

## Recommended WIP handover staging

Stage these paths in an authorized WIP commit: `docs/prototype/development-handover.md`, `docs/prototype/open-decisions.md`, `docs/prototype/progress.md`, `docs/prototype/requirements.md`, both P2/P3 plan files, `internal/handler/pages.go`, `internal/render/render.go`, `internal/router/pages.go`, `internal/router/router.go`, `internal/router/router_test.go`, `package-lock.json`, `web/static/css/app.css`, `web/static/js/app.js`, `web/static/js/core/mock-auth.mjs`, `web/static/js/tests/mock-auth.test.mjs`, the login/access-denied/base layouts, and the header/sidebar templates.

Recommended message: `wip: hand over prototype v2 through p3.1`.

Do not stage `node_modules/`, caches, temporary files, `.env`, credentials, private keys, tokens, database files, or real employee data. Current scans found no actual credential or private-key value; matches were documentation/source words only.

## Codex skills used

`superpowers:using-superpowers`, `superpowers:brainstorming`, `superpowers:writing-plans`, `superpowers:executing-plans`, `superpowers:test-driven-development`, `superpowers:systematic-debugging`, `superpowers:verification-before-completion`, `frontend-design`, and `web-design-guidelines`.

Verify skill availability on the destination PC before continuing.
