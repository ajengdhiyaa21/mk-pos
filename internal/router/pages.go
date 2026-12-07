package router

// Page mendeskripsikan satu halaman: URL, template di web/templates/pages/<Key>.html,
// serta metadata untuk header dan sidebar.
type Page struct {
	Key      string // nama file template & nilai data-page pada <body>
	Path     string
	Title    string // juga dipakai sebagai breadcrumb
	Location string // outlet aktif pada header
	Active   string // item sidebar yang disorot
}

var pages = []Page{
	{Key: "login", Path: "/login", Title: "Masuk", Location: "", Active: ""},
	{Key: "access-denied", Path: "/akses-ditolak", Title: "Akses Ditolak", Location: "", Active: ""},
	{Key: "dashboard", Path: "/", Title: "Dasbor", Location: "Head Office (MK2 & MK5)", Active: "dashboard"},
	{Key: "mutation-out", Path: "/mutasi-keluar", Title: "Mutasi Keluar", Location: "MK1 — Outlet Asal", Active: "mutation-out"},
	{Key: "mutation-new", Path: "/mutasi/baru", Title: "Buat Mutasi", Location: "MK1 — Outlet Asal", Active: "mutation-out"},
	{Key: "mutation-in", Path: "/mutasi-masuk", Title: "Mutasi Masuk", Location: "MK2 — Pusat Barat", Active: "mutation-in"},
	{Key: "discrepancy", Path: "/laporan-selisih", Title: "Laporan Selisih", Location: "MK2 — Pusat Barat", Active: "discrepancy"},
	{Key: "pos", Path: "/pos", Title: "POS Kasir", Location: "MK2 — Pusat Barat", Active: "pos"},
	{Key: "sales-history", Path: "/riwayat-penjualan", Title: "Riwayat Penjualan", Location: "Head Office (MK2 & MK5)", Active: "sales-history"},
	{Key: "sales-report", Path: "/laporan-penjualan", Title: "Laporan Penjualan", Location: "Head Office (MK2 & MK5)", Active: "sales-report"},
	{Key: "mutation-report", Path: "/laporan-mutasi", Title: "Laporan Mutasi Antar Outlet", Location: "Head Office (MK2 & MK5)", Active: "mutation-report"},
	{Key: "activity-log", Path: "/log-aktivitas", Title: "Log Aktivitas", Location: "Head Office (MK2 & MK5)", Active: "activity-log"},
}
