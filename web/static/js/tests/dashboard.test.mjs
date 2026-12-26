import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDashboard, visibleDashboardSections } from '../pages/dashboard.js';

const sources = () => ({
  sales: [{ id: 's1', outlet: 'MK2', createdAt: '2026-12-26T10:00:00Z', total: 100000, method: 'tunai', paymentStatus: 'verified', lines: [{ name: 'Dus', category: 'Dus / Duplek', quantity: 2, unit: 'kg', subtotal: 100000 }] }, { id: 's2', outlet: 'MK5', createdAt: '2026-12-26T11:00:00Z', total: 50000, method: 'transfer', paymentStatus: 'pending', lines: [{ name: 'Kursi', category: 'Aset / Barkas', quantity: 1, unit: 'pcs', subtotal: 50000 }] }],
  mutations: [{ id: 'd1', status: 'Dalam Pengiriman', originOutlet: 'MK3', destinationOutlet: 'MK2', items: [{ id: 'i1', quantity: 2, unit: 'kg' }] }, { id: 'd2', status: 'Draft', originOutlet: 'MK3', destinationOutlet: 'MK2', items: [] }],
  receipts: [{ sourceDocumentId: 'd1', sourceItemId: 'i1', holdQuantity: 1, openShortageQuantity: 1, unconfirmedExcessQuantity: 0, rejectedQuantity: 0, actualQuantity: 1, approvedQuantity: 0 }],
  pricing: [{ receiptId: 'r1', outlet: 'MK2', approvedQuantity: 10, quantity: 4, availableQuantity: 6, active: true }],
  activities: [{ id: 'a1', timestamp: '2026-12-26T12:00:00Z', outlet: 'MK2', module: 'POS', actionLabel: 'Transaksi' }],
});

test('calculates persisted sales, payment status, mutation lifecycle, and current receiving work', () => {
  const report = buildDashboard(sources(), { id: 'admin', roles: ['Admin'], outlet: 'MK2', permissions: ['dashboard', 'sales-report', 'mutation-report', 'discrepancy', 'pricing.mk2.read', 'activity-log'] }, { from: '2026-12-26', to: '2026-12-26' });
  assert.equal(report.ok, true);
  assert.equal(report.sales.verifiedTotal, 100000);
  assert.equal(report.sales.pendingTotal, 50000);
  assert.equal(report.sales.transactionCount, 2);
  assert.equal(report.mutations.operational, 1);
  assert.equal(report.mutations.drafts, 1);
  assert.equal(report.receiving.holdQuantity, 1);
  assert.equal(report.receiving.shortageQuantity, 1);
});

test('keeps outlet and unit summaries isolated and pricing excludes allocated quantity', () => {
  const report = buildDashboard(sources(), { id: 'management', roles: ['Management'], outlet: 'MK2', permissions: ['dashboard', 'sales-report', 'mutation-report', 'discrepancy', 'pricing.mk2.read'] });
  assert.deepEqual(report.sales.byOutlet, { MK2: { transactions: 1, verifiedTotal: 100000 }, MK5: { transactions: 1, verifiedTotal: 0 } });
  assert.deepEqual(report.sales.quantityByUnit, { kg: 2, pcs: 1 });
  assert.equal(report.pricing.awaitingPricing, 6);
});

test('composes dashboard sections strictly from permissions', () => {
  assert.deepEqual(visibleDashboardSections({ permissions: ['dashboard', 'pos'] }), ['sales']);
  assert.deepEqual(visibleDashboardSections({ permissions: ['dashboard', 'mutation-in', 'discrepancy'] }), ['mutations', 'receiving', 'discrepancies']);
  assert.deepEqual(visibleDashboardSections({ permissions: ['dashboard'] }), []);
});

test('fails closed for malformed sources instead of displaying zero metrics', () => {
  assert.deepEqual(buildDashboard({ sales: null }, { permissions: ['dashboard'] }), { ok: false, error: 'Sumber Dashboard tidak tersedia.' });
});

test('scopes operational records before aggregation and exposes authorized recent activity', () => {
  const data = sources();
  data.mutations.push({ id: 'd3', status: 'Dalam Pengiriman', originOutlet: 'MK5', destinationOutlet: 'MK5', items: [] });
  data.activities = [{ id: 'activity-1', timestamp: '2026-12-26T12:00:00Z', outlet: 'MK2', module: 'POS', actionLabel: 'Transaksi' }];
  const report = buildDashboard(data, { id: 'penerima', roles: ['Penerima'], outlet: 'MK2', permissions: ['dashboard', 'mutation-in', 'activity-log'] });
  assert.equal(report.mutations.operational, 1);
  assert.deepEqual(report.activities.map((item) => item.id), ['activity-1']);
});
