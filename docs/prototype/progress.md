# MK POS Prototype V2 — Progress

Status: P3/P3.1 — COMPLETED — ACCEPTED. Baseline before documentation finalization: 12fbafa850148386b94ad30c5b75e7169973747a.
Branch: prototype/frontend-v2
Baseline: 58d6871
P0: selesai dan disetujui.
P1: selesai dan disetujui.

## Hasil P2

- Route dan template Persediaan serta Pengaturan Harga dihapus.
- Kontribusi Outlet diganti menjadi Laporan Mutasi Antar Outlet pada /laporan-mutasi.
- Sidebar disusun menjadi Utama, Mutasi Barang, Penjualan, Laporan, Administrasi.
- Dashboard, activity log, README, dan regression test disesuaikan.
- Typo shared sidebar yang menyebabkan template parsing error diperbaiki.

Manual acceptance P2 sebelumnya: 19 pengujian, 16 PASS dan 3 FAIL. Fail yang direproduksi adalah laporan mutasi yang masih placeholder, drawer/responsive sidebar yang belum menangani seluruh state, dan risiko horizontal overflow pada viewport kecil.

## P2.1 — Manual acceptance remediation

Root cause yang terbukti: laporan memang hanya memiliki satu kartu placeholder; sidebar hanya memiliki click listener tanpa Escape/body-scroll handling dan baseline tidak menyediakan desktop collapse toggle; layout body belum membatasi overflow horizontal ketika drawer fixed ditransformasi. Perubahan P2.1:

- Laporan Mutasi Antar Outlet sekarang memiliki ringkasan 7 dokumen, 4 selesai, 3 belum selesai, aktivitas per outlet pengirim, dan tabel detail simulasi.
- Tabel memakai horizontal scrolling pada container tabel dan tidak menjumlahkan kuantitas lintas satuan atau menghubungkan POS dengan mutasi.
- Drawer menutup melalui link/backdrop, Escape, dan mengunci scroll body saat terbuka; body layout memakai overflow-x-hidden.
- Regression test ditambah untuk isi laporan dan hook drawer/sidebar.

Penegasan P5A: POS tetap belum diubah pada P2.1. Nama barang dan nominal penjualan nantinya free text/manual numerik; penjualan berdiri sendiri dan tidak memerlukan data mutasi, katalog, persediaan, FIFO, atau validasi stok.

## File berubah atau dihapus

Berubah: internal/router/pages.go, web/templates/partials/sidebar.html, web/templates/pages/dashboard.html, web/templates/pages/activity-log.html, README.md, dan dokumen progress ini.
Dihapus: web/templates/pages/inventory.html, web/templates/pages/pricing.html, web/templates/pages/outlet-contribution.html.
Ditambah: web/templates/pages/mutation-report.html, internal/router/router_test.go, dan plan P2.
P2.1 mengubah web/templates/pages/mutation-report.html, web/static/js/core/sidebar.js, web/templates/layouts/base.html, docs/prototype/requirements.md, dan dokumen progress ini.

## Legacy references yang ditunda

internal/data/products.go, Product.Stock, Product.Price, Product.Origin, POSProducts(), serta copy legacy pada POS/mutasi/discrepancy tetap dipertahankan agar halaman existing tetap berjalan. Target revisi: P4/P5/P6. P2 tidak mengklaim seluruh inventory logic telah dihapus.

## Pengujian

Focused P2.1 regression test: lulus setelah fase RED. Full verification: go test ./..., go vet ./..., go build ./..., gofmt check, dan git diff --check.

Manual retest dilakukan langsung oleh pengguna melalui browser: 21 pengujian, 21 PASS, 0 FAIL, acceptance rate 100%, tanpa catatan pengguna. Cakupan retest meliputi laporan mutasi, mobile drawer, responsive layout pada viewport 360/390/768/1024/1440, horizontal table scrolling, active navigation, dashboard, POS existing, dan shared layout. Hasil browser ini adalah acceptance pengguna, bukan pengujian browser oleh Codex.

## Manual acceptance checklist

- [x] Sidebar memiliki lima grup dan tidak memiliki Persediaan/Pengaturan Harga.
- [x] Laporan Mutasi Antar Outlet aktif pada /laporan-mutasi.
- [x] Active state, drawer mobile, backdrop, Escape, dan overflow pada viewport 360/390/768/1024/1440.
- [x] Laporan menampilkan ringkasan dan tabel data simulasi tanpa kontribusi rupiah asal barang.
- [x] Dashboard/activity log tidak menampilkan kontribusi asal, master harga, atau stok.
- [x] POS dan seluruh halaman retained dapat dibuka tanpa error.
- [x] Tidak ada broken link.

## Blocker dan limitation

P2 dan P2.1 telah diterima pengguna. Browser automation oleh Codex tidak dijalankan dan tidak diklaim. Role-based navigation, login, state transaksi lintas halaman, dan laporan dinamis tetap bukan scope P2/P2.1.

## Next action

P2 dan P2.1 tetap COMPLETED — ACCEPTED. P3 sudah diimplementasikan dan menunggu manual acceptance; deferred requirements dan open decisions tetap dipertahankan.

## P3 — Login UI dan mock authentication — COMPLETED — ACCEPTED

P3 diimplementasikan dengan layout login khusus, dataset identitas terpusat, mock session `sessionStorage`, role-based navigation, direct URL access simulation, identity-aware header, logout, dan halaman akses ditolak. Permission matrix dan default landing page telah disetujui pengguna. P3 tetap merupakan simulasi frontend yang dapat dimanipulasi dan bukan security boundary production.

### Akun dummy dan landing

`superadmin`, `admin`, dan `management` → `/`; `pengirim` → `/mutasi-keluar`; `penerima` → `/mutasi-masuk`; `kasir-mk2`, `kasir-mk5`, dan `multi-role` → `/pos`. Password semua akun aktif: `admin123`. Fixture `inactive-test` dan `kasir-mk3` hanya untuk pengujian negatif.

### Verification P3

Automated Go route/render tests, Node built-in mock-auth tests, JavaScript syntax checks, and retained-route regression checks passed during implementation. CSS build script was checked but could not run because `node_modules`/Tailwind CLI is unavailable; no dependency was installed and no lockfile was changed. Browser testing was not performed by Codex; manual acceptance remains required.

### Manual acceptance checklist — pengguna, 8 Desember 2026

Manual acceptance pengguna melalui browser PC kantor: 41/41 PASS, 0 FAIL, 0 NOT TESTED.

| Kategori | PASS | FAIL |
|---|---:|---:|
| A. Login & Validation | 6 | 0 |
| B. Role, Landing Page & Sidebar | 8 | 0 |
| C. Direct URL & Permission | 7 | 0 |
| D. Session & Logout | 6 | 0 |
| E. Dashboard & Monitoring | 7 | 0 |
| F. Responsive & UI/UX | 7 | 0 |

### Next action

Manual acceptance P3 selesai dan diterima. Tidak diperlukan P3.2. P4A belum dimulai; batch berikutnya adalah P4A — Mutasi Keluar.

## P3.1 — Mock authentication & UI access remediation — COMPLETED — ACCEPTED

Remediation dilakukan setelah audit pre-acceptance:

- Menambahkan fixture `multi-role-mk3` dan memperbaiki evaluator agar `sales-history` dari role Management tetap valid meskipun outlet Kasir pada akun multiple-role tidak eligible; permission `pos` tetap ditolak untuk outlet MK3.
- Protected workspace kini memiliki initial hidden state, noscript fallback, dan baru dibuka setelah session validation, route permission, sidebar filtering, identity hydration, serta visibility handling selesai.
- Header dan sidebar memakai stable DOM hooks: `data-auth-workspace`, `data-auth-profile`, `data-auth-name`, `data-auth-role`, `data-auth-outlet`, `data-auth-logout`, `data-permission`, dan `data-sidebar-section`.
- Laporan Selisih menggunakan tampilan monitoring-only sementara. Kontrol penerimaan susulan, approval, input operasional, dan copy Stok Hold tidak ditampilkan setelah runtime auth selesai; workflow lengkap tetap deferred ke P4B.
- CSS build Tailwind v4.3.5 berhasil; `package-lock.json` dipertahankan untuk reproducibility.
- Native execution telah disetujui dan dicatat pada implementation plan P3.

Action-level permission dan filtering data transaksi aktual belum diimplementasikan; keduanya tetap deferred ke batch bisnis P4B/P5/P6.

### P3-UI-001 — Mobile Table Horizontal Scrolling

Status: **CLOSED — NOT REPRODUCIBLE**.

Source-level audit mengonfirmasi wrapper `overflow-x-auto`, minimum width tabel, utility CSS terkait, dan tidak ada perubahan markup tabel operasional sejak P2.1. Runtime diagnosis pada Riwayat Penjualan di viewport 386px menghasilkan wrapper `clientWidth` 352px, `scrollWidth` 752px, table width 752px, `overflow-x: auto`, body tanpa horizontal overflow, programmatic `scrollLeft` 0 → 200, dan native gesture horizontal PASS.

Targeted retest pengguna pada tujuh halaman tabel: 7/7 PASS. Root cause awal tidak terkonfirmasi. Tidak ada perubahan source code atau CSS yang diperlukan. Total acceptance dan targeted retest: **48 PASS, 0 FAIL**.

Migrasi development dari laptop ke PC kantor selesai. Skill utama tersedia berdasarkan pemeriksaan handover. Batasan mock authentication, backend/API/database, action-level authorization, actual data filtering, negative fixture manual coverage, dan reproducibility compiled CSS tetap berlaku. P4A-C1 telah diimplementasikan; C2–C4 belum dimulai.

## P4A — Mutasi Keluar

Status: **P4A-C1 IMPLEMENTED — REMEDIATED AND VERIFIED, PENDING USER ACCEPTANCE**.

Final user approval: 8 Desember 2026. Business rules: **10/10 APPROVED**. Final technical approvals: **5/5 APPROVED**. Design specification dan implementation plan: **APPROVED**. Execution method: **Native Execution** dengan checkpoint internal C1–C4. Additional revision: **NONE**.

Dokumen desain: `docs/superpowers/specs/2026-12-08-p4a-mutation-out-design.md`.
Implementation plan: `docs/superpowers/plans/2026-12-08-p4a-mutation-out.md`.

P4A mempertahankan mock authentication P3, menggunakan `localStorage` untuk dokumen mutasi prototype, dan tidak mengimplementasikan P4B, backend, inventory, FIFO, master data, atau POS linkage. Seed hanya pada inisialisasi pertama; reset terkonfirmasi menghasilkan empty state dan mempertahankan initialized state agar seed tidak muncul kembali. Ownership menggunakan permission P3 + assigned outlet scope, dengan creator identity sebagai metadata. Open decisions bisnis yang belum diselesaikan tetap dipertahankan.

P4A-C1: **COMPLETED — ACCEPTED** pada 2026-12-08. Tujuh remediation findings: **7/7 RESOLVED**. Repository-level scope/lifecycle dan single storage envelope: **IMPLEMENTED AND VERIFIED**. P4A-C2: **READY AFTER C1 COMMIT AND PUSH**. P4A-C3/C4 dan P4B: **NOT STARTED**. Overall P4A: **IN PROGRESS**. Overall roadmap progress tetap **40%**, berdasarkan jumlah batch yang selesai dan diterima.

### P4A-C1 — Core Mutation Foundation

Implementasi Native Execution pada enam file JavaScript baru mencakup schema/routing/numbering, versioned localStorage envelope `mk-pos.prototype-v2.mutations`, seed/reset maintenance operation, strict persisted-data validation, repository-level create/update/delete/direct-send/submit operations, outlet scope, lifecycle, dan quantity grouping. Remediation C1 memperbaiki scope-preserving writes, invalid persisted schema handling, storage failure contract, seed numbering metadata, dan creator/outlet consistency.

Regression verification aktual: mutation tests **18/18 PASS** dan seluruh Node tests **26/26 PASS**, JavaScript syntax checks **PASS**, `go test -count=1 ./...`, `go vet ./...`, dan `go build ./...` **PASS**. Explicit user acceptance: **5/5 APPROVED** pada 2026-12-08. Tidak ada UI, template, CSS, dependency, authentication, atau permission matrix yang diubah. Browser acceptance **NOT TESTED**, deferred ke UI checkpoints.

Numbering setelah reset: `numbering.usedNumbers` dipertahankan dalam envelope; nomor lama tidak dapat digunakan ulang. `initialized: true` juga dipertahankan, sehingga seed tidak muncul kembali setelah refresh. Reset tetap internal prototype maintenance operation tanpa UI.

