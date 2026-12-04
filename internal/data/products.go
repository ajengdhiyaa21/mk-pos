// Package data berisi data contoh. Ganti dengan repository/database saat backend siap.
package data

// Product adalah satu baris stok Available yang dijual di POS Kasir.
type Product struct {
	Name     string `json:"name"`
	Category string `json:"category"`
	Stock    int    `json:"stock"`
	Unit     string `json:"unit"`
	Price    int    `json:"price"`
	Origin   string `json:"origin"`
}

// POSProducts mengembalikan katalog contoh (urutan dipakai sebagai ID di keranjang).
func POSProducts() []Product {
	return []Product{
		{"Kaos Polos Cotton Combed 30s", "Barang Dagangan", 148, "pcs", 35000, "MK1, MK3 (FIFO)"},
		{"Kardus Bekas Kemasan Karton", "Dus / Duplek", 320, "kg", 4500, "MK1, MK3 (FIFO)"},
		{"Showcase Chiller 2 Pintu Sharp", "Aset / Barkas", 1, "unit", 1850000, "MK1"},
		{"Rak Display Besi Ex. Renovasi", "Residu / Ex. Property", 12, "unit", 275000, "MKM4, Internal MK2"},
		{"Sepatu Sneakers Canvas (Minor Defect)", "Barang Dagangan", 18, "pcs", 95000, "MKM6"},
	}
}
