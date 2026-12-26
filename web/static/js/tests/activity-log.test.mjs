import test from 'node:test';
import assert from 'node:assert/strict';
import { buildActivityLog, buildActivityView, filterActivities, paginateActivities } from '../pages/activity-log.js';

const sources = () => ({
  master: { activity: [{ id: 'a1', type: 'item.created', actor: 'Admin', at: '2026-12-26T08:00:00Z', after: { id: 'item-1', name: 'Dus', categoryId: 'cat-1' } }] },
  pricing: [{ type: 'price.corrected', priceId: 'p1', receiptId: 'r1', outlet: 'MK2', previousAmount: 2000, amount: 2500, reason: 'Kondisi berubah', actorId: 'admin', at: '2026-12-26T09:00:00Z' }],
  receipts: [{ receiptId: 'r1', sourceDocumentId: 'd1', destinationOutlet: 'MK2', originOutlet: 'MK3', itemName: 'Dus', events: [{ id: 'e1', type: 'initial.confirmed', actorId: 'penerima', at: '2026-12-26T08:30:00Z' }, { id: 'e2', type: 'shortage.resolved', actorId: 'penerima', at: '2026-12-26T10:00:00Z', reason: 'Selisih permanen' }] }],
  sales: [{ id: 'sale-1', outlet: 'MK2', cashierId: 'kasir-mk2', createdAt: '2026-12-26T11:00:00Z', total: 50000, method: 'tunai', lines: [{ name: 'Dus', quantity: 2 }] }],
  mutation: [{ id: 'd1', number: 'MUT-MK3-261226-001', originOutlet: 'MK3', destinationOutlet: 'MK2', createdAt: '2026-12-26T07:00:00Z', sentAt: '2026-12-26T07:30:00Z', creator: 'pengirim' }],
});

test('adapts persisted sources into stable, timestamp-descending activities', () => {
  const result = buildActivityLog(sources());
  assert.equal(result.ok, true);
  assert.deepEqual(result.activities.map((item) => item.id), ['sale:sale-1', 'receipt:r1:e2', 'pricing:p1', 'receipt:r1:e1', 'master:a1', 'mutation:d1:sent']);
  assert.equal(result.activities[1].reason, 'Selisih permanen');
  assert.equal(result.activities[2].before, 2000);
  assert.equal(result.activities[2].after, 2500);
});

test('deduplicates stable source events and excludes sensitive sale fields', () => {
  const data = sources(); data.receipts[0].events.push({ id: 'e2', type: 'shortage.resolved', actorId: 'penerima', at: '2026-12-26T10:00:00Z', reason: 'duplicate' });
  const result = buildActivityLog(data); const sale = result.activities.find((item) => item.id === 'sale:sale-1');
  assert.equal(result.activities.filter((item) => item.id === 'receipt:r1:e2').length, 1);
  assert.equal('password' in sale, false); assert.equal('lines' in sale, false);
});

test('filters activities and summary consistently', () => {
  const result = buildActivityLog(sources());
  const filtered = filterActivities(result.activities, { module: 'Penerimaan', outlet: 'MK2', search: 'selisih' });
  assert.deepEqual(filtered.map((item) => item.id), ['receipt:r1:e2']);
});

test('marks missing history fields as unavailable without inferring them', () => {
  const result = buildActivityLog({ master: { activity: [{ id: 'a2', type: 'item.created', at: '2026-12-26T08:00:00Z' }] } });
  assert.equal(result.activities[0].actor, 'Tidak tersedia');
  assert.equal(result.activities[0].actorRole, 'Tidak tersedia');
});

test('fails closed for malformed source collections', () => {
  assert.deepEqual(buildActivityLog({ master: null, pricing: null }), { ok: false, error: 'Sumber aktivitas tidak tersedia.' });
});

test('activity pagination keeps older matching events accessible', () => {
  const activities = Array.from({ length: 125 }, (_, index) => ({ id: String(index), timestamp: `2026-12-26T00:00:00Z` }));
  const page = paginateActivities(activities, 5, 25);
  assert.equal(page.total, 125);
  assert.equal(page.page, 5);
  assert.equal(page.rows[0].id, '100');
  assert.equal(page.rows.at(-1).id, '124');
});

test('builds paginated view from the complete filtered activity dataset', () => {
  const activities = Array.from({ length: 125 }, (_, index) => ({ id: String(index), timestamp: `2026-12-26T00:00:00Z`, module: index % 2 ? 'POS' : 'Penerimaan', actor: 'Aktor', entity: `Item ${index}`, reference: String(index), actionLabel: 'Aktivitas', action: 'sale.completed', outlet: 'MK2' }));
  const view = buildActivityView(activities, { search: 'Item 124' }, 1, 25);
  assert.equal(view.pagination.total, 1);
  assert.equal(view.rows[0].id, '124');
});
