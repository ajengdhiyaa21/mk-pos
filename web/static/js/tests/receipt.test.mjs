import test from 'node:test';
import assert from 'node:assert/strict';
import { createReceiptState, applyReceiptEvent, approvedReceiptQuantity, validateReceiptState } from '../core/receipt-domain.mjs';
import { confirmInitialReceipt, initializeReceiptStore, listReceipts, approvedReceiptSources, resolveHold, rejectHold, receiveSubsequent, confirmExcess, resolveShortage, correctReceipt, getReceiptEligibility, deriveReceivingStatus } from '../core/receipt-storage.mjs';
import { initializeSeed, readPersistedDocumentById, updateReceivingStatus } from '../core/mutation-storage.mjs';
import { normalizeDocument } from '../core/mutation-schema.mjs';
const storage = () => ({ data: new Map(), getItem(k) { return this.data.has(k) ? this.data.get(k) : null; }, setItem(k, v) { this.data.set(k, String(v)); }, removeItem(k) { this.data.delete(k); } });
const seedReceiptSource = (store, id = 'doc-1', itemId = 'item-1', quantity = 10, status = 'Dalam Pengiriman') => { const doc = sourceDocument({ id, status, items: [mutationItem({ id: itemId, quantity })], sentAt: status === 'Draft' ? null : '2026-12-25T01:00:00.000Z' }); initializeSeed(store, [doc]); };

const base = () => createReceiptState({ receiptId: 'rc-1', sourceDocumentId: 'doc-1', sourceItemId: 'item-1', shippedQuantity: 10, unit: 'pcs', destinationOutlet: 'MK2', itemName: 'Kursi', category: 'Aset / Barkas' });
const mutationItem = (overrides = {}) => ({ id: 'item-1', category: 'Aset / Barkas', name: 'Kursi', condition: 'Baik', quantity: 10, unit: 'pcs', customUnit: null, assetNumber: 'A-1', bundleInfo: null, ...overrides });
const sourceDocument = (overrides = {}) => normalizeDocument({ schemaVersion: 1, id: 'doc-1', number: 'MUT-MK3-261225-001', status: 'Dalam Pengiriman', originOutlet: 'MK3', destinationOutlet: 'MK2', ownerOutlet: 'MK3', creator: { id: 'pengirim', roles: ['Pengirim'], outlet: 'MK3', permissions: ['mutation-out'] }, createdAt: '2026-12-25T01:00:00.000Z', updatedAt: '2026-12-25T01:00:00.000Z', sentAt: '2026-12-25T01:00:00.000Z', shipmentAt: '2026-12-25T01:00:00.000Z', senderName: 'Pengirim', items: [mutationItem()], ...overrides });

test('initial receipt keeps quantities in exclusive buckets', () => {
  const result = applyReceiptEvent(base(), { id: 'ev-1', type: 'initial.confirmed', actualQuantity: 8, approvedQuantity: 5, holdQuantity: 2, rejectedQuantity: 1 });
  assert.equal(result.ok, true); assert.equal(result.state.actualQuantity, 8); assert.equal(result.state.approvedQuantity, 5); assert.equal(result.state.holdQuantity, 2); assert.equal(result.state.rejectedQuantity, 1); assert.equal(approvedReceiptQuantity(result.state), 5);
});

test('invalid unit quantity and over-allocation fail closed', () => {
  assert.equal(applyReceiptEvent(base(), { id: 'ev-1', type: 'initial.confirmed', actualQuantity: 1.5, approvedQuantity: 1.5 }).ok, false);
  assert.equal(applyReceiptEvent(base(), { id: 'ev-1', type: 'initial.confirmed', actualQuantity: 8, approvedQuantity: 9 }).ok, false);
});

test('hold resolution is idempotent and cannot exceed remaining hold', () => {
  let result = applyReceiptEvent(base(), { id: 'ev-1', type: 'initial.confirmed', actualQuantity: 6, approvedQuantity: 2, holdQuantity: 4 });
  result = applyReceiptEvent(result.state, { id: 'ev-2', type: 'hold.approved', quantity: 2 });
  assert.equal(result.state.approvedQuantity, 4);
  assert.equal(applyReceiptEvent(result.state, { id: 'ev-2', type: 'hold.approved', quantity: 2 }).state.approvedQuantity, 4);
  assert.equal(applyReceiptEvent(result.state, { id: 'ev-3', type: 'hold.approved', quantity: 3 }).ok, false);
  assert.equal(applyReceiptEvent(result.state, { id: 'ev-1', type: 'initial.confirmed', actualQuantity: 5, approvedQuantity: 2, holdQuantity: 3 }).reason, 'event-conflict');
});

test('malformed receipt state is rejected', () => { assert.equal(validateReceiptState({ receiptId: 'x', shippedQuantity: -1 }), false); });

test('receipt repository persists approved source quantities and rejects duplicate source items', () => {
  const store = storage(); seedReceiptSource(store); initializeReceiptStore(store);
  const input = { receiptId: 'rc-1', eventId: 'ev-1', sourceDocumentId: 'doc-1', sourceItemId: 'item-1', shippedQuantity: 10, actualQuantity: 8, approvedQuantity: 5, holdQuantity: 2, rejectedQuantity: 1, unit: 'pcs', destinationOutlet: 'MK2', originOutlet: 'MK1', itemName: 'Kursi', category: 'Aset / Barkas' };
  assert.equal(confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, input).ok, true);
  assert.equal(confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, input).reason, 'duplicate');
  assert.equal(approvedReceiptSources(store, { id: 'penerima', outlet: 'MK2' }).sources[0].approvedQuantity, 5);
  assert.equal(listReceipts(store, { id: 'pengirim', outlet: 'MK3' }).ok, false);
});

test('receipt source is verified from persisted mutation and ignores forged source payload', () => {
  const store = storage(); seedReceiptSource(store); initializeReceiptStore(store);
  const result = confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, { receiptId: 'rc-source', eventId: 'ev-source', sourceDocumentId: 'doc-1', sourceItemId: 'item-1', shippedQuantity: 999, actualQuantity: 10, approvedQuantity: 10, unit: 'kg', destinationOutlet: 'MK2', originOutlet: 'MK2', itemName: 'Palsu' });
  assert.equal(result.ok, false); assert.equal(result.reason, 'source-mismatch');
});

test('receipt rejects missing, malformed, ineligible, unknown-item, and mismatched sources', () => {
  const cases = [
    { name: 'missing', mutation: null, input: { sourceDocumentId: 'none', sourceItemId: 'item-1' }, reason: 'not-found' },
    { name: 'unknown-item', mutation: sourceDocument(), input: { sourceDocumentId: 'doc-1', sourceItemId: 'none' }, reason: 'not-found' },
    { name: 'ineligible', mutation: sourceDocument({ status: 'Draft', sentAt: null }), input: { sourceDocumentId: 'doc-1', sourceItemId: 'item-1' }, reason: 'source-ineligible' },
  ];
  for (const value of cases) { const store = storage(); if (value.mutation) initializeSeed(store, [value.mutation]); initializeReceiptStore(store); const result = confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, { receiptId: `rc-${value.name}`, eventId: `ev-${value.name}`, ...value.input, shippedQuantity: 10, actualQuantity: 1, approvedQuantity: 1, unit: 'pcs', destinationOutlet: 'MK2' }); assert.equal(result.reason, value.reason); }
  const store = storage(); seedReceiptSource(store); initializeReceiptStore(store); assert.equal(confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, { receiptId: 'rc-mismatch', eventId: 'ev-mismatch', sourceDocumentId: 'doc-1', sourceItemId: 'item-1', shippedQuantity: 9, actualQuantity: 1, approvedQuantity: 1, unit: 'pcs', destinationOutlet: 'MK2' }).reason, 'source-mismatch');
});

test('correction changes only valid unallocated quantities and rejects unknown or allocated state', () => {
  const store = storage(); seedReceiptSource(store); initializeReceiptStore(store); confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, { receiptId: 'rc-correct', eventId: 'ev-correct', sourceDocumentId: 'doc-1', sourceItemId: 'item-1', shippedQuantity: 10, actualQuantity: 8, approvedQuantity: 8, unit: 'pcs', destinationOutlet: 'MK2' });
  assert.equal(correctReceipt(store, { id: 'admin', outlet: 'MK2' }, 'rc-correct', { actualQuantity: 7 }, undefined).reason, 'allocation-unknown');
  assert.equal(correctReceipt(store, { id: 'admin', outlet: 'MK2' }, 'rc-correct', { actualQuantity: 7 }, { status: 'allocated', quantity: 1 }).reason, 'allocation-protected');
  const result = correctReceipt(store, { id: 'admin', outlet: 'MK2' }, 'rc-correct', { actualQuantity: 7, approvedQuantity: 7 }, { status: 'none', quantity: 0 }); assert.equal(result.ok, true); assert.equal(result.receipt.actualQuantity, 7);
});

test('receipt repository resolves hold without changing actual quantity', () => {
  const store = storage(); seedReceiptSource(store, 'doc-2', 'item-2'); const input = { receiptId: 'rc-2', eventId: 'ev-1', sourceDocumentId: 'doc-2', sourceItemId: 'item-2', shippedQuantity: 10, actualQuantity: 6, approvedQuantity: 2, holdQuantity: 4, unit: 'pcs', destinationOutlet: 'MK2' };
  confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, input); const result = resolveHold(store, { id: 'penerima', outlet: 'MK2' }, 'rc-2', 2, 'ev-2'); assert.equal(result.ok, true); assert.equal(result.receipt.actualQuantity, 6); assert.equal(result.receipt.approvedQuantity, 4);
});

test('subsequent receipt increases actual and approved quantity without reopening closed shortage', () => {
  const store = storage(); seedReceiptSource(store, 'doc-3', 'item-3'); const input = { receiptId: 'rc-3', eventId: 'ev-1', sourceDocumentId: 'doc-3', sourceItemId: 'item-3', shippedQuantity: 10, actualQuantity: 10, approvedQuantity: 10, unit: 'pcs', destinationOutlet: 'MK2' }; confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, input);
  const result = receiveSubsequent(store, { id: 'penerima', outlet: 'MK2' }, 'rc-3', 1, 1, 0, 'ev-2'); assert.equal(result.ok, false);
  assert.equal(receiveSubsequent(store, { id: 'penerima', outlet: 'MK2' }, 'rc-3', 0, 0, 0, 'ev-3').reason, 'invalid-subsequent');
});

test('correction fails closed when allocation state is unknown', () => { const store = storage(); assert.equal(correctReceipt(store, { id: 'penerima', outlet: 'MK2' }, 'rc-unknown', {}, undefined).reason, 'allocation-unknown'); });

test('source corruption, unavailable storage, unauthorized actor, and write failure fail closed', () => {
  const malformed = storage(); malformed.setItem('mk-pos.main-preserved.mutations', '{broken'); initializeReceiptStore(malformed); assert.equal(confirmInitialReceipt(malformed, { id: 'penerima', outlet: 'MK2' }, { sourceDocumentId: 'doc-1', sourceItemId: 'item-1', destinationOutlet: 'MK2' }).reason, 'malformed-source');
  const unavailable = { getItem() { throw new Error('unavailable'); } }; assert.equal(confirmInitialReceipt(unavailable, { id: 'penerima', outlet: 'MK2' }, { sourceDocumentId: 'doc-1', sourceItemId: 'item-1', destinationOutlet: 'MK2' }).reason, 'storage-unavailable');
  const unauthorized = storage(); seedReceiptSource(unauthorized); initializeReceiptStore(unauthorized); assert.equal(confirmInitialReceipt(unauthorized, { id: 'kasir-mk2', outlet: 'MK2' }, { sourceDocumentId: 'doc-1', sourceItemId: 'item-1', destinationOutlet: 'MK2' }).reason, 'unauthorized');
  const failedWrite = storage(); seedReceiptSource(failedWrite); initializeReceiptStore(failedWrite); failedWrite.setItem = () => { throw new Error('quota'); }; const result = confirmInitialReceipt(failedWrite, { id: 'penerima', outlet: 'MK2' }, { receiptId: 'rc-write', eventId: 'ev-write', sourceDocumentId: 'doc-1', sourceItemId: 'item-1', actualQuantity: 1, approvedQuantity: 1, destinationOutlet: 'MK2' }); assert.equal(result.reason, 'write-failed');
});

test('hold rejection requires a reason and subsequent excess remains unconfirmed', () => {
  const initial = base(); const result = applyReceiptEvent(initial, { id: 'ev-1', type: 'initial.confirmed', actualQuantity: 8, approvedQuantity: 2, holdQuantity: 6 });
  assert.equal(applyReceiptEvent(result.state, { id: 'ev-2', type: 'hold.rejected', quantity: 1 }).ok, false);
  const excess = applyReceiptEvent(result.state, { id: 'ev-3', type: 'subsequent.received', quantity: 5, approvedQuantity: 1, holdQuantity: 1, rejectedQuantity: 0 });
  assert.equal(excess.ok, true); assert.equal(excess.state.unconfirmedExcessQuantity, 3); assert.equal(excess.state.approvedQuantity, 3);
});

test('receipt eligibility exposes only approved quantity and fails closed for unresolved excess', () => { const store = storage(); seedReceiptSource(store, 'doc-el', 'item-el'); initializeReceiptStore(store); const receipt = confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, { receiptId: 'rc-el', eventId: 'ev-el', sourceDocumentId: 'doc-el', sourceItemId: 'item-el', actualQuantity: 10, approvedQuantity: 10, holdQuantity: 0, rejectedQuantity: 0, destinationOutlet: 'MK2' }); assert.equal(receipt.ok, true); assert.equal(receiveSubsequent(store, { id: 'penerima', outlet: 'MK2' }, 'rc-el', 2, 0, 0, 'ev-el-2').ok, true); const result = getReceiptEligibility(store, { id: 'penerima', outlet: 'MK2' }, 'rc-el'); assert.equal(result.ok, true); assert.equal(result.approvedQuantity, 10); assert.equal(result.unconfirmedExcessQuantity, 2); assert.equal(result.eligible, false); });

test('hold resolution and shortage resolution preserve actual quantity and history', () => { const store = storage(); seedReceiptSource(store, 'doc-res', 'item-res'); initializeReceiptStore(store); confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, { receiptId: 'rc-res', eventId: 'ev-res', sourceDocumentId: 'doc-res', sourceItemId: 'item-res', actualQuantity: 6, approvedQuantity: 2, holdQuantity: 4, rejectedQuantity: 0, destinationOutlet: 'MK2' }); const hold = resolveHold(store, { id: 'penerima', outlet: 'MK2' }, 'rc-res', 2, 'hold-1'); assert.equal(hold.ok, true); const shortage = resolveShortage(store, { id: 'penerima', outlet: 'MK2' }, 'rc-res', 2, 'short-1', 'Alasan kurang'); assert.equal(shortage.ok, true); const receipt = listReceipts(store, { id: 'penerima', outlet: 'MK2' }).receipts[0]; assert.equal(receipt.actualQuantity, 6); assert.equal(receipt.approvedQuantity, 4); assert.equal(receipt.openShortageQuantity, 2); assert.equal(receipt.events.length, 3); });

test('receiving status transition persists without changing source shipment fields', () => { const store = storage(); seedReceiptSource(store, 'doc-status', 'item-status'); const before = readPersistedDocumentById(store, 'doc-status').document; const moved = updateReceivingStatus(store, { id: 'penerima', outlet: 'MK2' }, 'doc-status', 'Dalam Penerimaan'); assert.equal(moved.ok, true); assert.equal(moved.document.status, 'Dalam Penerimaan'); assert.equal(moved.document.number, before.number); assert.equal(moved.document.items[0].quantity, before.items[0].quantity); assert.equal(updateReceivingStatus(store, { id: 'kasir-mk2', outlet: 'MK2' }, 'doc-status', 'Selesai').reason, 'unauthorized'); });

test('derived receiving status stays in progress until every item is examined and follow-up is resolved', () => { const store = storage(); seedReceiptSource(store, 'doc-derive', 'item-derive'); initializeReceiptStore(store); assert.equal(deriveReceivingStatus(readPersistedDocumentById(store, 'doc-derive').document, []).status, 'Dalam Pengiriman'); const receipt = confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, { receiptId: 'rc-derive', eventId: 'ev-derive', sourceDocumentId: 'doc-derive', sourceItemId: 'item-derive', actualQuantity: 10, approvedQuantity: 10, holdQuantity: 0, rejectedQuantity: 0, destinationOutlet: 'MK2' }); assert.equal(receipt.ok, true); assert.equal(deriveReceivingStatus(readPersistedDocumentById(store, 'doc-derive').document, listReceipts(store, { id: 'penerima', outlet: 'MK2' }).receipts).status, 'Selesai'); });

test('partial persisted receipt transitions document to Dalam Penerimaan', () => { const store = storage(); seedReceiptSource(store, 'doc-partial', 'item-partial'); const doc = readPersistedDocumentById(store, 'doc-partial').document; doc.items.push({ ...doc.items[0], id: 'item-partial-2', name: 'Barang kedua' }); const partial = { receiptId: 'rc-partial', sourceDocumentId: doc.id, sourceItemId: doc.items[0].id, actualQuantity: 10, approvedQuantity: 10, holdQuantity: 0, rejectedQuantity: 0, openShortageQuantity: 0, unconfirmedExcessQuantity: 0 }; assert.equal(deriveReceivingStatus(doc, [partial]).status, 'Dalam Penerimaan'); });
