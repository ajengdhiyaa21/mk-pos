import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSalesReport, filterSales } from '../pages/reports.js';

const sales = [
  { id: 's1', outlet: 'MK2', createdAt: '2026-12-01T10:00:00Z', total: 3000, method: 'cash', status: 'paid', customer: 'A', lines: [{ name: 'Dus', category: 'Dus / Duplek', condition: 'Kering', quantity: 2, unit: 'kg', unitPrice: 1500, subtotal: 3000 }] },
  { id: 's2', outlet: 'MK5', createdAt: '2026-12-02T10:00:00Z', total: 10000, method: 'transfer', status: 'pending', customer: 'B', lines: [{ name: 'Kursi', category: 'Aset / Barkas', condition: 'Baik', quantity: 1, unit: 'unit', unitPrice: 10000, subtotal: 10000 }] },
];

test('filters report rows by date, outlet, category, search, and verified payment status', () => {
  const result = filterSales(sales, { from: '2026-12-01', to: '2026-12-01', outlet: 'MK2', category: 'Dus / Duplek', search: 'dus', status: 'paid' });
  assert.deepEqual(result.map((sale) => sale.id), ['s1']);
  assert.deepEqual(filterSales(sales, { status: 'verified' }).map((sale) => sale.id), ['s1']);
});

test('builds immutable totals, outlet comparison, and compatible unit summaries', () => {
  const report = buildSalesReport(sales, {});
  assert.equal(report.summary.totalValue, 13000);
  assert.equal(report.summary.transactions, 2);
  assert.equal(report.summary.averageValue, 6500);
  assert.deepEqual(report.summary.quantities, { kg: 2, unit: 1 });
  assert.equal(report.outlets.MK2.totalValue, 3000);
  assert.equal(report.outlets.MK5.transactions, 1);
  assert.equal(report.lines[0].unit, 'kg');
  assert.equal(report.summary.recordedValue, 13000);
  assert.equal(report.summary.verifiedValue, 3000);
  assert.equal(report.summary.pendingValue, 10000);
});

test('unknown payment status is recorded but never verified', () => {
  const report = buildSalesReport([{ ...sales[0], id: 'unknown', status: 'mystery' }], {});
  assert.equal(report.summary.recordedValue, 3000);
  assert.equal(report.summary.verifiedValue, 0);
  assert.equal(report.summary.unknownValue, 3000);
});

test('rejects malformed sales storage without inventing report data', () => {
  assert.deepEqual(buildSalesReport(null, {}), { ok: false, error: 'Data penjualan tidak tersedia.' });
});
