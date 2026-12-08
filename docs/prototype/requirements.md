# MK POS Prototype — Active Requirements

Source baseline: `main` at `58d6871`. This document records the approved functional direction; `main` remains the strict visual baseline.

## Functional priorities

1. Remove Persediaan and Pengaturan Harga pages, menus, routes, and dependencies.
2. Replace Kontribusi Outlet with Laporan Mutasi Antar Outlet.
3. Convert POS Kasir to standalone manual transaction input.
4. Add mock login, role-based permission, and assigned outlet scope.
5. Adjust mutation, dashboard, and reports to approved business requirements.

## POS boundaries

POS uses manually entered category, item name, condition, asset number when relevant, quantity, unit, custom unit, buyer name, price/nominal, payment method, and notes. POS must not depend on product master, catalog, SKU/barcode lookup, stock, FIFO, pricing master, mutation documents, or receiving documents.

## Design policy

Preserve the original `main` markup, component placement, Tailwind classes, typography, icons, colors, spacing, cards, tables, inputs, buttons, header, and sidebar wherever possible. Functional additions may make only the minimum necessary visual changes.
