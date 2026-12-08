# P4A Mutasi Keluar — UI/UX Design Specification

Status: **DESIGN SPECIFICATION — APPROVED**
Approval date: 8 Desember 2026. Additional revision: NONE.
Implementation: **NOT STARTED**
Baseline: `5ee270c3df435a98e7fb35a970b8a2b15c84cb3b`

## Intent

Membuat alur mutasi keluar manual yang benar-benar menyimpan draft dan dokumen terkirim pada browser prototype, tanpa mengubah backend, authentication P3, atau menambahkan inventory. Pengguna utama adalah Pengirim yang perlu memasukkan beberapa barang secara cepat, memeriksa detailnya, lalu mengirim dokumen dengan status `Dalam Pengiriman`.

## Goals

- Menjadikan `/mutasi-keluar` daftar dokumen berbasis state browser.
- Menjadikan `/mutasi/baru` form manual dengan validasi bisnis P4A.
- Menjaga outlet asal dari assignment akun dan membatasi outlet tujuan berdasarkan routing sementara.
- Mendukung draft, edit draft, hapus draft, kirim, detail read-only, dan nota dari data aktual.
- Mempertahankan shared layout, warna MK POS, mock auth, dan independensi mutasi dari POS.
- Menyediakan satu canonical document state untuk desktop, tablet, dan mobile.

## Non-goals dan anti-goals

- Tidak membuat backend, API, database, atau authentication production.
- Tidak menambahkan inventory, FIFO, stock validation, reserved/hold stock, master produk, master harga, atau POS linkage.
- Tidak mengimplementasikan penerimaan, selisih, susulan, approval, pembatalan dokumen terkirim, atau status akhir penerimaan; semua berada di P4B atau keputusan berikutnya.
- Tidak mengubah permission matrix P3.
- Tidak membuat format nota resmi perusahaan; nota tetap bertanda simulasi prototype.

## Approved business rules

- Routing sementara terpusat: MK1→MK2, MK3→MK2, MKM4→MK2, MKM6→MK5, MK7→MK5, MKM1→MK5, MKM2→MK5.
- Asal berasal dari assignment akun aktif dan readonly; tidak ada outlet switcher.
- Status P4A hanya `Draft` dan `Dalam Pengiriman`; transisi hanya `Draft → Dalam Pengiriman`.
- Dokumen dapat langsung dikirim tanpa menyimpan draft terlebih dahulu.
- Nomor: `MUT-OUTLET-YYMMDD-SEQ`, sequence per outlet asal dan tanggal; internal ID terpisah.
- Nominal satu field opsional per dokumen, tampil pada nota jika diisi, bukan pendapatan.
- Dokumen prototype disimpan di `localStorage`; auth tetap di `sessionStorage`.
- Draft dapat dilihat, diedit, dihapus dengan konfirmasi, dikirim, dan dipreview sebagai Draft.
- Dokumen terkirim hanya dapat dilihat dan dipreview/cetak.
- Empat kategori, field kondisional, satuan standar/custom, dan aturan kuantitas mengikuti keputusan pengguna.
- Ringkasan kuantitas dikelompokkan berdasarkan satuan; satuan berbeda tidak dijumlahkan.
- Desktop memakai tabel; mobile memakai card vertikal; keduanya memakai state yang sama.

## Approaches considered

### A. Perluasan template statis dengan state terpusat — direkomendasikan

Pertahankan Go route/page rendering, template existing, `mutation-form.js`, `actions.js`, `overlay.js`, dan shared layout. Tambahkan modul domain/storage/validation kecil yang mengontrol DOM dan memakai satu document state.

Kelebihan: perubahan kecil, sesuai arsitektur existing, mudah direview, tidak menambah dependency. Kekurangan: HTML template existing cukup padat dan membutuhkan hooks yang stabil.

### B. Render seluruh mutasi melalui satu renderer JavaScript

Template hanya menyediakan shell; daftar, form, detail, dan nota dirender penuh dari JavaScript.

Kelebihan: canonical state lebih mudah diterapkan. Kekurangan: perubahan besar, risiko regressi shared layout dan accessibility lebih tinggi, serta bertentangan dengan pola Go template existing.

### C. Menambah handler/provider Go untuk mutasi

Go menyediakan endpoint atau data provider khusus.

Kelebihan: struktur data server lebih eksplisit. Kekurangan: melanggar batasan P4A prototype tanpa backend/API dan tidak diperlukan untuk persistence browser.

**Pilihan:** A. P4A cukup dilayani oleh state browser modular di atas existing static page rendering.

## Information architecture

### Mutasi Keluar

1. Heading `Daftar Mutasi Keluar` dan primary action `Buat Mutasi`.
2. Ringkasan hanya `Draft`, `Dalam Pengiriman`, dan total dokumen; tidak menampilkan status penerimaan sebagai workflow aktif.
3. Search, filter bulan, filter status, dan reset.
4. Tabel desktop dengan kolom nomor, tanggal, asal, tujuan, jumlah baris, petugas, status, aksi.
5. Empty state, no-result state, dan storage error state.

Draft actions: Detail, Edit, Hapus, Kirim, Preview Draft.
Dalam Pengiriman actions: Detail, Preview/Cetak. Tidak ada Edit, Hapus, atau kirim ulang.

### Buat Mutasi

```text
[Buat Mutasi Barang]                         [Kembali ke Daftar]

[Informasi Pengiriman]
  Nomor | Asal readonly | Tujuan terbatas | Tanggal | Petugas
  Catatan pengiriman | Nominal mutasi (opsional)

[Detail Barang]                              [Tambah Barang]
  desktop: tabel input dengan kolom kondisional
  mobile: card per barang dengan urutan field yang sama

[Ringkasan kuantitas per satuan]
[Simpan Draft]                    [Review & Kirim]
```

Review/confirmation dialog menampilkan informasi pengiriman, seluruh item, ringkasan per satuan, nominal jika ada, dan peringatan bahwa dokumen terkirim tidak dapat diedit pada P4A.

### Nota

Gunakan existing print overlay bila sesuai. Data harus berasal dari dokumen aktual, menampilkan status Draft atau Dalam Pengiriman, dan memiliki penanda `Simulasi Prototype`. Nominal kosong tidak boleh ditampilkan sebagai Rp 0 secara ambigu.

## Canonical state and responsive behavior

Satu `MutationDocument` menjadi sumber data untuk tabel desktop, card mobile, ringkasan, detail, dan nota. Perubahan viewport hanya mengubah representasi DOM; tidak mengonversi atau menyalin state.

- Desktop: tabel input dengan min-width yang cukup.
- Tablet: tabel tetap dipakai jika ruang mencukupi; kontrol header membungkus.
- Mobile: card vertikal per item, tanpa kewajiban horizontal scroll untuk mengisi form.
- Daftar Mutasi Keluar tetap memakai horizontal scrolling yang sudah diterima.
- Semua field memiliki `name`, label yang terhubung, stable ID, dan focus-visible state.
- Dialog memakai `aria-modal`, focus masuk ke heading/aksi utama, Escape menutup tanpa menyimpan.

## Validation and feedback

Draft boleh belum memiliki item dan boleh memiliki item yang belum lengkap. Draft tetap harus memiliki internal ID, owner outlet scope, assigned creator identity snapshot, routing valid, metadata dokumen, dan struktur schema yang dapat dibaca. Field kosong disimpan sebagai empty/null sesuai schema. Nilai numerik yang sudah diisi tetapi invalid tidak boleh dinormalisasi menjadi nilai domain valid; error-nya dipertahankan untuk diperbaiki sebelum pengiriman.

Akses dokumen ditentukan oleh permission P3 dan outlet scope dokumen, bukan hanya creator identity. Pengirim dengan permission yang sama pada outlet asal yang sama dapat melihat dan mengelola draft. Akun dari outlet berbeda tidak dapat mengaksesnya. Creator identity tetap disimpan sebagai audit metadata. Edit, hapus, dan kirim draft wajib memeriksa scope serta status; dokumen `Dalam Pengiriman` read-only.

Pengiriman membutuhkan:

- tujuan routing valid,
- minimal satu item valid,
- kategori, nama, satuan, dan jumlah valid,
- nomor aset sesuai kategori,
- custom unit jika memilih Lainnya,
- kuantitas sesuai tipe satuan,
- tidak sedang dalam proses submit.

Error ditampilkan inline, dirangkum pada area review, dan tidak hanya berupa toast. Feedback sukses diberikan setelah localStorage berhasil ditulis.

## Seed and reset policy — PROPOSED

Seed data memakai schema, routing, scope, status, ID, dan numbering yang sama dengan dokumen user-created. Inisialisasi idempotent: hanya berjalan saat namespace belum memiliki marker initialization, tidak melakukan reseed setiap refresh, dan tidak menimpa dokumen pengguna. Seed numbers memakai range/sequence yang tidak bertabrakan dengan generator dokumen baru.

Reset prototype meminta konfirmasi dan menghapus seluruh dokumen mutation namespace beserta seed marker, lalu menghasilkan **empty state** pada pembacaan berikutnya. Reset tidak menyentuh auth session atau data aplikasi lain. Pilihan empty state ini adalah proposal implementasi prototype, bukan keputusan bisnis production.

## Storage failure and submission policy

Sebelum pengiriman, domain melakukan revalidation terhadap form dan scope, repository membaca versi terbaru dokumen, lalu memastikan status masih `Draft`. Tombol submit dikunci selama operasi. UI baru berubah menjadi `Dalam Pengiriman` dan menampilkan sukses setelah write berhasil. Jika write gagal, input/review tetap tersedia, dokumen tetap `Draft`, dan hanya error actionable yang ditampilkan.

Malformed storage tidak ditimpa otomatis. Repository menampilkan storage error dan menyediakan reset eksplisit; dokumen malformed tidak boleh diam-diam hilang. Concurrency lintas tab/browser/perangkat tetap merupakan keterbatasan localStorage prototype dan bukan jaminan uniqueness production.

## Accessibility and visual direction

- Pertahankan Inter dan token `#FF5A00`, `#F97316`, `#EA580C`, `#FFF1E8`, `#E94F00`.
- Gunakan copy Indonesia yang singkat dan berbasis aksi: `Simpan Draft`, `Review & Kirim`, `Hapus Draft`.
- Gunakan semantic labels, button untuk aksi, anchor untuk navigasi, `aria-live="polite"` untuk status/error, dan `aria-label` pada icon-only controls.
- Hindari `outline-none` tanpa focus replacement, `transition: all`, dan interaksi toast-only.
- Angka kuantitas memakai format konsisten dan ringkasan tidak menjumlahkan satuan berbeda.
- Tabel/card memiliki empty, error, dan loading state yang jelas.

## Open decisions retained

Keputusan bisnis berikut tetap terbuka dan tidak diubah oleh design ini: SOP kehilangan permanen, otoritas verifikasi transfer, format nota resmi perusahaan, fungsi nominal dalam laporan, dan pembatalan dokumen terkirim. Routing P4A adalah mapping sementara prototype, bukan routing resmi perusahaan.

## Definition of design acceptance

Design ini telah disetujui pengguna pada 8 Desember 2026. Implementasi belum dimulai; P4A-C1 siap dimulai setelah planning baseline dicatat.
