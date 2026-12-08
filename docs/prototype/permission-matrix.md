# MK POS Permission Matrix

This matrix is a preparation baseline for the frontend prototype. It is not a production security boundary.

| Capability | Management | Pengirim | Kasir |
|---|---:|---:|---:|
| Dashboard | Yes | Yes | Yes |
| Mutasi Keluar | Yes | Yes | No |
| Mutasi Masuk | Yes | No | No |
| Laporan Selisih | Yes | No | No |
| POS Kasir | No | No | Yes |
| Riwayat Penjualan | Yes | No | Yes, assigned outlet |
| Laporan Penjualan | Yes | No | No |
| Laporan Mutasi Antar Outlet | Yes | No | No |
| Log Aktivitas | Yes | No | No |

Permission checks must default deny. Assigned outlet scope applies in addition to role permission. This document does not authorize new production capabilities or alter the existing main branch.
