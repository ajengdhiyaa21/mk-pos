# MK POS Prototype V2 — Roadmap P0–P7

Setiap batch membutuhkan persetujuan pengguna sebelum batch berikutnya. Tidak ada backend, database, atau authentication production.

| Batch | Tujuan | Deliverables | Dependency |
|---|---|---|---|
| P0 | Audit baseline | Audit read-only dan keputusan | Baseline 58d6871 |
| P1 | Finalisasi requirement | Dokumen proyek dan roadmap | P0 |
| P2 | Struktur/navigasi | Menu aktif, label halaman, context role/outlet | P1 |
| P3 | Mock login | Login dummy, role/outlet context, logout | P2 |
| P4A | Mutasi manual | Mutasi keluar, form manual, nota dinamis | P3 |
| P4B | Penerimaan | Mutasi masuk, selisih, susulan, status dokumen | P4A |
| P5A | POS manual | Item manual, conditional asset, unit custom, cart CRUD | P3 |
| P5B | Pembayaran/nota | Tunai, transfer preview/status, nota | P5A |
| P6 | Monitoring | Dashboard, riwayat, laporan, log | P4B + P5B |
| P7 | Final QA | End-to-end, responsive/accessibility, reset state | P6 |

## Acceptance criteria
- P0 selesai: audit source dan delapan keputusan disetujui.
- P1 selesai: requirement menjadi sumber kebenaran, roadmap memiliki acceptance criteria/testing/dependency, dan source tidak berubah.
- P2: sidebar hanya halaman aktif; Kontribusi Outlet menjadi Laporan Mutasi Antar Outlet; context role/outlet tersedia.
- P3: semua akun dummy login dengan admin123; error inline, show/hide, redirect, role menu, akses simulasi, logout; session hanya sessionStorage.
- P4A/P4B: input manual, conditional asset, unit custom, nota aktual, penerimaan/selisih/susulan mengubah state dokumen tanpa stok.
- P5A/P5B: kasir MK2/MK5 membuat transaksi tanpa katalog/mutasi; nama pembeli wajib; item CRUD; tunai menghitung kembalian; transfer menunggu/verifikasi; nota lengkap.
- P6: riwayat/laporan mengambil transaksi simulasi; dashboard tanpa stok/FIFO; penjualan berdasarkan outlet transaksi; mutasi antar outlet menjaga satuan terpisah.
- P7: login sampai nota berjalan; keyboard focus, label form, state kosong/loading/error, reduced motion, responsive, dan reset diuji.

## Metode pengujian
go test ./...; git diff --check; browser/manual happy path, invalid form, role restriction, refresh/session, logout, reset; keyboard-only, mobile, focus, reduced motion, long free text, empty state.

## Batasan
State browser bukan persistence production. Tidak ada API bisnis, DB, hashing password, payment gateway, server upload, atau security boundary nyata.

