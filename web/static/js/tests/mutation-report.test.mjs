import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMutationReport, buildMutationDetail, filterMutationDocuments } from '../pages/mutation-report.js';

const doc = (overrides = {}) => ({ id: 'd1', number: 'MUT-MK3-261225-001', status: 'Dalam Pengiriman', originOutlet: 'MK3', destinationOutlet: 'MK2', senderName: 'Budi', shipmentAt: '2026-12-25T01:00:00Z', items: [{ id: 'i1', name: 'Dus', category: 'Dus / Duplek', quantity: 10, unit: 'kg' }], ...overrides });
const receipt = (overrides = {}) => ({ receiptId: 'r1', sourceDocumentId: 'd1', sourceItemId: 'i1', actualQuantity: 8, approvedQuantity: 6, holdQuantity: 2, rejectedQuantity: 0, openShortageQuantity: 2, unconfirmedExcessQuantity: 0, events: [], ...overrides });

test('excludes drafts and counts canonical lifecycle and discrepancies once per document', () => {
  const report = buildMutationReport([doc(), doc({ id: 'draft', status: 'Draft' }), doc({ id: 'done', status: 'Selesai' })], [receipt(), receipt({ receiptId: 'done-r', sourceDocumentId: 'done', actualQuantity: 10, approvedQuantity: 10, holdQuantity: 0, openShortageQuantity: 0 })]);
  assert.equal(report.summary.total, 2);
  assert.equal(report.summary.inTransit, 0);
  assert.equal(report.summary.receiving, 1);
  assert.equal(report.summary.completed, 1);
  assert.equal(report.summary.discrepancies, 1);
  assert.equal(report.rows.find((row) => row.id === 'd1').receiptProgress.approved, 6);
});

test('filters report documents and keeps compatible quantity units separate', () => {
  const rows = filterMutationDocuments([doc(), doc({ id: 'd2', number: 'MUT-MK1-MK5-002', destinationOutlet: 'MK5', shipmentAt: '2026-12-26T01:00:00Z', items: [{ id: 'i2', name: 'Kursi', category: 'Aset / Barkas', quantity: 2, unit: 'pcs' }] })], { destination: 'MK5', search: 'kursi' });
  assert.deepEqual(rows.map((value) => value.id), ['d2']);
  const report = buildMutationReport([doc(), doc({ id: 'd2', items: [{ id: 'i2', name: 'Kursi', category: 'Aset / Barkas', quantity: 2, unit: 'pcs' }] })], [receipt(), receipt({ receiptId: 'r2', sourceDocumentId: 'd2', sourceItemId: 'i2', actualQuantity: 2, approvedQuantity: 2, holdQuantity: 0, openShortageQuantity: 0 })]);
  assert.deepEqual(report.quantitySummary, { kg: { shipped: 10, actual: 8, approved: 6 }, pcs: { shipped: 2, actual: 2, approved: 2 } });
});

test('returns storage error state without fabricated rows', () => {
  assert.deepEqual(buildMutationReport(null, []), { ok: false, error: 'Data mutasi tidak tersedia.' });
});

test('builds read-only mutation detail with deterministic receipt history', () => {
  const detail = buildMutationDetail(doc(), [{ ...receipt(), events: [{ id: 'e2', type: 'hold.approved', at: '2026-12-26T02:00:00Z', actorId: 'r1' }, { id: 'e1', type: 'initial.confirmed', at: '2026-12-26T01:00:00Z', actorId: 'r1' }] }]);
  assert.equal(detail.document.number, 'MUT-MK3-261225-001');
  assert.deepEqual(detail.events.map((event) => event.id), ['e1', 'e2']);
  assert.equal(detail.items[0].approved, 6);
});
