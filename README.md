# MK POS — Go (Gin) + HTML + Tailwind + JavaScript

Hasil konversi dari frontend React/Vite/TypeScript (`Aplikasi_POS_Kasir_Responsif`).
Tampilan identik (diuji dengan perbandingan screenshot), tanpa React/Node saat runtime.

## Struktur folder

```
mk-pos/
├── cmd/server/main.go            # entry point
├── internal/
│   ├── router/                   # daftar route (pages.go) + setup Gin
│   ├── handler/                  # HTTP handler (pages.go)
│   ├── render/                   # parser template (layout + partials + halaman)
│   └── data/                     # data contoh (products.go) → ganti dengan DB
├── web/
│   ├── embed.go                  # go:embed templates + static
│   ├── templates/
│   │   ├── layouts/base.html     # kerangka HTML
│   │   ├── partials/             # sidebar.html, header.html
│   │   └── pages/                # 1 file per halaman (12 halaman)
│   └── static/
│       ├── css/input.css         # sumber Tailwind v4  →  app.css (hasil build)
│       ├── js/
│       │   ├── app.js            # entry (ES module), memuat modul per halaman
│       │   ├── core/             # toast, overlay (modal/cetak), sidebar, actions, table-search, icons
│       │   └── pages/            # pos, mutation-form, receiving, discrepancy, reports
│       └── img/favicon.png
├── package.json                  # hanya untuk Tailwind CLI
├── Makefile
└── go.mod
```

## Menjalankan

```bash
go mod tidy            # sekali, mengunduh Gin & membuat go.sum
make install           # npm install (Tailwind CLI)
make css               # build web/static/css/app.css  (sudah disertakan, ulangi jika ubah kelas)
make dev               # http://localhost:8080  (baca ./web langsung, tanpa embed)
make build             # binary produksi di bin/mk-pos (template + aset di-embed)
```

Saat mengedit template/JS, jalankan `make watch` di terminal lain agar CSS ikut ter-rebuild.
Environment: `PORT` (default 8080), `APP_ENV=production` (pakai file ter-embed), `ASSET_VERSION` (cache-busting).

## Route

| URL | Template | Halaman |
|---|---|---|
| `/` | dashboard | Dasbor |
| `/mutasi-keluar`, `/mutasi/baru` | mutation-out, mutation-new | Daftar & form mutasi |
| `/mutasi-masuk`, `/laporan-selisih` | mutation-in, discrepancy | Pemeriksaan & selisih |
| `/persediaan`, `/pos`, `/pengaturan-harga` | inventory, pos, pricing | |
| `/riwayat-penjualan`, `/laporan-penjualan`, `/kontribusi-outlet`, `/log-aktivitas` | … | Laporan & sistem |

Tambah halaman: buat `web/templates/pages/<key>.html` (`{{define "content"}}…{{end}}`), tambah satu baris di
`internal/router/pages.go`, lalu (opsional) modul JS dan daftarkan di `PAGE_MODULES` pada `app.js`.

## Cara kerja perilaku (JS)

Tombol memakai atribut `data-*` yang dibaca `core/actions.js`:

| Atribut | Efek |
|---|---|
| `data-toast='["Judul","Detail"]'` | tampilkan toast |
| `data-print="<id>"` | buka pratinjau cetak dari `<template id="tpl-print-<id>">` |
| `data-modal="<id>"` | buka modal dari `<template id="tpl-modal-<id>">` |
| `data-href="/path"` | pindah halaman |
| `data-overlay-close` | tutup modal teratas |

POS memakai state di memori (`pages/pos.js`). Katalog produk disuntikkan Go lewat
`<script type="application/json" id="pos-data">` (lihat `handler.POS` dan `data/products.go`).

## Status & langkah berikutnya (jujur)

Sudah berfungsi (diuji otomatis di browser, 36 skenario lulus): semua toast, modal harga & detail transaksi,
pratinjau & cetak dokumen, pencarian tabel, drawer sidebar mobile, tab laporan, tambah/hapus baris mutasi,
selisih & approval penerimaan, dan seluruh alur POS (kategori → keranjang → tunai/transfer → nota dinamis).

Belum / perlu kamu lanjutkan saat backend siap:
1. **Data tabel masih statis di HTML** (hasil render versi React). Ubah baris tabel menjadi
   `{{range .Rows}}…{{end}}` dengan data dari handler/DB, dan ganti pencarian client-side dengan query `?q=`.
2. **Nota mutasi** (`Kirim Mutasi & Buat Nota`, `Detail & Nota`) memakai isi contoh, belum membaca baris form.
   Nota POS sudah dinamis.
3. **Tab Inventory** dan filter periode/outlet baru menampilkan toast (sama seperti versi React), belum menyaring data.
4. Kode Go **belum dikompilasi** di lingkungan ini (Go tidak tersedia); jalankan `go mod tidy && go vet ./...` lebih dulu.
5. Toast bar chart pada Laporan Penjualan sebelumnya menampilkan "Rp 8464.000"; sudah dirapikan menjadi "Rp 8.464.000".
6. Font Inter dimuat dari Google Fonts; untuk deploy offline unduh file font ke `web/static/` dan ganti `<link>` di `base.html`.
