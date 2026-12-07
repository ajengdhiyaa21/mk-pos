# MK POS Prototype V2 — Progress

Status: P2 dan P2.1 — COMPLETED — ACCEPTED.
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

P3 mock login: READY TO START, tetapi belum diimplementasikan. Deferred requirements dan open decisions tetap dipertahankan. P3 baru dimulai atas instruksi pengguna berikutnya.

