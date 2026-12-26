import test from 'node:test';
import assert from 'node:assert/strict';
import { filterSalesHistory, paginateSalesHistory, sortSalesHistory } from '../pages/sales-history.js';
const sales = Array.from({ length: 27 }, (_, index) => ({ id: `s-${index}`, createdAt: `2026-12-${String(index % 3 + 1).padStart(2, '0')}T08:00:00Z`, outlet: index % 2 ? 'MK2' : 'MK5', method: index % 2 ? 'Tunai' : 'Transfer', paymentStatus: index % 2 ? 'verified' : 'pending', total: index }));
test('sales history filters complete persisted dataset before pagination', () => { const filtered = filterSalesHistory(sales, { method: 'transfer', status: 'pending', outlet: 'MK5' }); assert.equal(filtered.length, 14); assert.equal(paginateSalesHistory(filtered, 2, 10).rows.length, 4); assert.equal(paginateSalesHistory(filtered, 99, 10).page, 2); });
test('sales history supports date and search filters', () => { assert.equal(filterSalesHistory(sales, { from: '2026-12-02', to: '2026-12-02', search: 's-1' }).length, 5); });
test('sales history sorts newest snapshots before pagination', () => { const sorted = sortSalesHistory([{ id: 'old', createdAt: '2026-12-01T08:00:00Z' }, { id: 'new', createdAt: '2026-12-03T08:00:00Z' }]); assert.deepEqual(sorted.map((sale) => sale.id), ['new', 'old']); });
