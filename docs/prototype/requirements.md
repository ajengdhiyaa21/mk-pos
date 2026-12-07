# MK POS Prototype V2 — Final Requirements

## Tujuan
Prototype frontend interaktif untuk dua proses independen: pencatatan mutasi barang dan pencatatan transaksi penjualan barang bekas/kurang layak jual. Prototype bukan sistem persediaan.

## Item dan kategori
Kategori: Barang Dagangan, Aset / Barkas, Residu / Ex Property, Dus / Duplek.
- Nama barang, keterangan kondisi, dan satuan Lainnya menggunakan free text.
- Harga jual numerik manual; jumlah numerik.
- Nomor aset wajib untuk Aset / Barkas, opsional untuk Residu / Ex Property, dan tidak tampil untuk kategori lain.
- Satuan: pcs, kg, unit, ikat, Lainnya. Lainnya menampilkan input nama satuan.
- Dus / Duplek mempertahankan informasi tambahan ikat/kg.

## Mutasi
Mutasi keluar, mutasi masuk, dan Laporan Selisih dipertahankan. Nama, kondisi, jumlah dikirim/diterima, selisih, catatan, dan penerimaan susulan diinput manual. Nominal rupiah pada nota mutasi opsional dan bukan pendapatan penjualan. Status terkait dokumen/penerimaan, bukan persediaan. Nota mutasi mengambil data transaksi simulasi aktual. Tidak ada stok, hold, reserved, pemblokiran POS, penambahan, atau pengurangan stok.

## POS dan pembayaran
Hanya MK2 dan MK5 dapat menjual. Nama pembeli wajib pada transaksi dan merupakan informasi transaksi, bukan item. Kasir menginput kategori, nama, nomor aset kondisional, jumlah, satuan, harga, dan kondisi secara manual. Item dapat tambah/edit/hapus; subtotal dan total dihitung; tidak ada katalog, persediaan, FIFO, validasi stok, atau hubungan mutasi.

Penegasan untuk P5A: nama barang POS selalu free text, harga/nominal penjualan diinput manual numerik, dan data penjualan berdiri sendiri. Barang yang dijual tidak harus pernah tercatat dalam mutasi; mutasi dapat hanya berisi kardus sementara penjualan dapat berisi barang dagangan rusak, aset bekas, atau barang lain. Tidak ada pemilihan item dari mutasi, katalog, atau persediaan.
- Tunai: uang diterima, validasi kecukupan, kembalian.
- Transfer: pilih file, preview bukti, status simulasi, dan verifikasi petugas berwenang; tidak ada upload server.
- Nota: nama pembeli, transaksi, outlet, kasir, item, nominal, metode pembayaran, preview, simulasi cetak.

## Role dan mock login
Role: Superadmin, Admin, Management, Pengirim, Penerima, Kasir. Satu akun dapat memiliki beberapa role tetapi satu outlet; outlet ditentukan Admin dan tidak dapat diganti bebas. Management melihat lintas outlet tanpa pengaturan harga. Kasir hanya menjual di MK2/MK5. Verifikasi transfer membutuhkan kewenangan khusus. Pemeriksa dan approver boleh sama. Shift belum wajib.
Akun dummy: superadmin, admin, management, pengirim, penerima, kasir-mk2, kasir-mk5. Password: admin123. Auth hanya JavaScript + sessionStorage, dengan login berhasil/gagal, show/hide password, redirect, context header, navigasi role, akses terbatas, dan logout.

P3 permission matrix yang disetujui: seluruh role memiliki Dashboard; Superadmin dan Admin hanya Dashboard serta Log Aktivitas; Management memiliki Dashboard, monitoring Laporan Selisih dan Riwayat Penjualan, Laporan Penjualan, serta Laporan Mutasi Antar Outlet; Pengirim memiliki Mutasi Keluar, Buat Mutasi, dan Laporan Selisih; Penerima memiliki Mutasi Masuk dan Laporan Selisih; Kasir memiliki POS dan Riwayat Penjualan. POS dan Riwayat Penjualan untuk role Kasir hanya tersedia pada outlet MK2/MK5. Multiple role menggunakan union permission eksplisit, default-deny, tanpa wildcard atau outlet switcher. Action-level permission dan filtering transaksi tetap ditunda ke batch bisnis terkait.

Selama P3/P3.1, Laporan Selisih untuk Management, Pengirim, dan Penerima ditampilkan sebagai monitoring-only. Input penerimaan susulan, penyimpanan pemeriksaan, approval, dan penyelesaian workflow tidak dianggap tersedia sampai P4B; tampilan legacy yang bertentangan tidak ditampilkan pada runtime prototype.

## Halaman dan laporan
Aktif: Dashboard, Mutasi Keluar, Buat Mutasi, Mutasi Masuk, Laporan Selisih, POS Kasir, Riwayat Penjualan, Laporan Penjualan, Laporan Mutasi Antar Outlet, Log Aktivitas. Kontribusi Outlet berubah menjadi Laporan Mutasi Antar Outlet. Laporan Penjualan berdasarkan outlet transaksi MK2/MK5. Jangan menghitung kontribusi rupiah berdasarkan outlet asal atau menjumlahkan kuantitas lintas satuan.

## Arsitektur prototype
Pertahankan shared layout/framework. Gunakan mock data konsisten, pisahkan auth state dari transaction state, dan rencanakan state browser sederhana agar transaksi muncul di riwayat/laporan serta tersedia reset data. Mekanisme itu belum diimplementasikan pada P1.

