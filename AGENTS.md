# MK POS — Panduan Agen

Requirement aktif berada di docs/prototype/requirements.md; dokumen tersebut mengesampingkan contoh legacy di README/source sampai batch terkait direvisi.

## Aturan kerja
- Kerjakan pada branch prototype/frontend-v2 dan pertahankan Go, Gin, Go html/template, Tailwind CSS v4, dan vanilla JavaScript.
- Jangan mengambil perubahan dari develop/frontend-readiness.
- Jangan membangun ulang project atau mengganti framework.
- Jangan mengembangkan backend production, database, atau authentication production.
- Mock authentication hanya JavaScript + sessionStorage + akun dummy; tanpa bcrypt, JWT, CSRF token, credential file, atau kredensial nyata.
- Jangan menambahkan dependency tanpa persetujuan.
- Jangan memulai batch berikutnya sebelum batch sebelumnya disetujui pengguna.
- Setiap batch wajib diverifikasi sesuai acceptance criteria dan git diff --check.

## Scope yang dikeluarkan
Persediaan, pengaturan harga, master produk/harga/pelanggan, FIFO, kartu stok, reserved/hold stock, validasi ketersediaan, pengurangan/penambahan stok, dan hubungan item penjualan dengan mutasi tidak termasuk scope.

## Design direction
Primary #FF5A00; secondary #F97316; deep #EA580C; soft #FFF1E8; hover #E94F00; font Inter. Pertahankan shared layout. Utamakan efisiensi petugas outlet, keterbacaan angka, keyboard focus, responsive layout, empty/loading/error state, dan copy Indonesia yang jelas. Hindari UI SaaS generik dan interaksi yang hanya menghasilkan toast tanpa perubahan state.

## Skill workflow
Gunakan brainstorming untuk pekerjaan kreatif/perubahan perilaku, writing-plans sebelum implementasi multi-langkah, verification-before-completion sebelum menyatakan batch selesai, dan web-design-guidelines saat review UI. Jangan commit, push, merge, atau rebase kecuali diminta.

