import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDiscrepancyReport, buildDiscrepancyDetail, filterDiscrepancyRows } from '../pages/discrepancy-report.js';

const document = (overrides = {}) => ({ id: 'd1', number: 'MUT-MK3-261226-001', status: 'Dalam Penerimaan', originOutlet: 'MK3', destinationOutlet: 'MK2', shipmentAt: '2026-12-26T01:00:00Z', items: [{ id: 'i1', name: 'Dus', category: 'Dus / Duplek', quantity: 10, unit: 'kg' }], ...overrides });
const receipt = (overrides = {}) => ({ receiptId: 'r1', sourceDocumentId: 'd1', sourceItemId: 'i1', shippedQuantity: 10, actualQuantity: 8, approvedQuantity: 5, holdQuantity: 2, rejectedQuantity: 1, openShortageQuantity: 2, resolvedShortageQuantity: 0, unconfirmedExcessQuantity: 0, unit: 'kg', itemName: 'Dus', category: 'Dus / Duplek', events: [{ id: 'e1', type: 'initial.confirmed', at: '2026-12-26T02:00:00Z', actorId: 'penerima' }], ...overrides });

test('builds outstanding discrepancy rows from persisted receipt buckets', () => {
  const report = buildDiscrepancyReport([document()], [receipt()]);
  assert.equal(report.ok, true);
  assert.equal(report.rows.length, 1);
  assert.deepEqual(report.rows[0].quantities, { shipped: 10, actual: 8, approved: 5, hold: 2, rejected: 1, shortage: 2, excess: 0, resolvedShortage: 0 });
  assert.equal(report.summary.outstandingDocuments, 1);
  assert.deepEqual(report.summary.shortageQuantity, { kg: 2 });
  assert.deepEqual(report.summary.holdQuantity, { kg: 2 });
});

test('does not classify an unexamined item as confirmed shortage', () => {
  const report = buildDiscrepancyReport([document()], []);
  assert.equal(report.rows.length, 0);
  assert.equal(report.summary.unexaminedItems, 1);
  assert.equal(report.summary.outstandingItems, 0);
});

test('keeps resolved shortage history separate from outstanding quantities', () => {
  const report = buildDiscrepancyReport([document()], [receipt({ holdQuantity: 0, rejectedQuantity: 0, openShortageQuantity: 0, resolvedShortageQuantity: 2 })]);
  assert.equal(report.rows.length, 1);
  assert.equal(report.rows[0].status, 'resolved');
  assert.equal(report.summary.resolvedItems, 1);
  assert.deepEqual(report.summary.shortageQuantity, {});
});

test('filters discrepancy type, state, search, and preserves unit separation', () => {
  const rows = buildDiscrepancyReport([document(), document({ id: 'd2', number: 'MUT-MK1-261226-002', items: [{ id: 'i2', name: 'Kursi', category: 'Aset / Barkas', quantity: 2, unit: 'pcs' }] })], [receipt(), receipt({ receiptId: 'r2', sourceDocumentId: 'd2', sourceItemId: 'i2', shippedQuantity: 2, actualQuantity: 2, approvedQuantity: 2, holdQuantity: 0, rejectedQuantity: 0, openShortageQuantity: 0, resolvedShortageQuantity: 0, unconfirmedExcessQuantity: 0, unit: 'pcs', itemName: 'Kursi', category: 'Aset / Barkas' })]);
  assert.deepEqual(filterDiscrepancyRows(rows.rows, { type: 'shortage', state: 'outstanding', search: 'dus' }).map((row) => row.itemName), ['Dus']);
  assert.deepEqual(rows.summary.shortageQuantity, { kg: 2 });
});

test('returns a fail-closed state for unavailable mutation data', () => {
  assert.deepEqual(buildDiscrepancyReport(null, []), { ok: false, error: 'Data mutasi tidak tersedia.' });
});

test('builds read-only discrepancy detail with ordered resolution history', () => {
  const result = buildDiscrepancyDetail(document({ items: [{ id: 'i1', name: 'Dus', category: 'Dus / Duplek', quantity: 10, unit: 'kg', condition: 'Baik' }] }), [receipt({ events: [
    { id: 'e2', type: 'shortage.resolved', at: '2026-12-26T04:00:00Z', actorId: 'admin', quantity: 1, reason: 'Diterima susulan' },
    { id: 'e1', type: 'initial.confirmed', at: '2026-12-26T02:00:00Z', actorId: 'penerima', actualQuantity: 8 },
  ] })]);
  assert.equal(result.ok, true);
  assert.equal(result.item.name, 'Dus');
  assert.equal(result.item.remainingShortage, 2);
  assert.deepEqual(result.events.map((event) => event.id), ['e1', 'e2']);
  assert.equal(result.events[1].reason, 'Diterima susulan');
});
