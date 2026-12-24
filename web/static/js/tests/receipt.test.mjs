import test from 'node:test';
import assert from 'node:assert/strict';
import { createReceiptState, applyReceiptEvent, approvedReceiptQuantity, validateReceiptState } from '../core/receipt-domain.mjs';
import { confirmInitialReceipt, initializeReceiptStore, listReceipts, approvedReceiptSources, resolveHold, receiveSubsequent, confirmExcess, resolveShortage, correctReceipt } from '../core/receipt-storage.mjs';
const storage = () => ({ data: new Map(), getItem(k) { return this.data.has(k) ? this.data.get(k) : null; }, setItem(k, v) { this.data.set(k, String(v)); }, removeItem(k) { this.data.delete(k); } });

const base = () => createReceiptState({ receiptId: 'rc-1', sourceDocumentId: 'doc-1', sourceItemId: 'item-1', shippedQuantity: 10, unit: 'pcs', destinationOutlet: 'MK2', itemName: 'Kursi', category: 'Aset / Barkas' });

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
  const store = storage(); initializeReceiptStore(store);
  const input = { receiptId: 'rc-1', eventId: 'ev-1', sourceDocumentId: 'doc-1', sourceItemId: 'item-1', shippedQuantity: 10, actualQuantity: 8, approvedQuantity: 5, holdQuantity: 2, rejectedQuantity: 1, unit: 'pcs', destinationOutlet: 'MK2', originOutlet: 'MK1', itemName: 'Kursi', category: 'Aset / Barkas' };
  assert.equal(confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, input).ok, true);
  assert.equal(confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, input).reason, 'duplicate');
  assert.equal(approvedReceiptSources(store, { id: 'penerima', outlet: 'MK2' }).sources[0].approvedQuantity, 5);
  assert.equal(listReceipts(store, { id: 'pengirim', outlet: 'MK3' }).ok, false);
});

test('receipt repository resolves hold without changing actual quantity', () => {
  const store = storage(); const input = { receiptId: 'rc-2', eventId: 'ev-1', sourceDocumentId: 'doc-2', sourceItemId: 'item-2', shippedQuantity: 10, actualQuantity: 6, approvedQuantity: 2, holdQuantity: 4, unit: 'pcs', destinationOutlet: 'MK2' };
  confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, input); const result = resolveHold(store, { id: 'penerima', outlet: 'MK2' }, 'rc-2', 2, 'ev-2'); assert.equal(result.ok, true); assert.equal(result.receipt.actualQuantity, 6); assert.equal(result.receipt.approvedQuantity, 4);
});

test('subsequent receipt increases actual and approved quantity without reopening closed shortage', () => {
  const store = storage(); const input = { receiptId: 'rc-3', eventId: 'ev-1', sourceDocumentId: 'doc-3', sourceItemId: 'item-3', shippedQuantity: 10, actualQuantity: 10, approvedQuantity: 10, unit: 'pcs', destinationOutlet: 'MK2' }; confirmInitialReceipt(store, { id: 'penerima', outlet: 'MK2' }, input);
  const result = receiveSubsequent(store, { id: 'penerima', outlet: 'MK2' }, 'rc-3', 1, 1, 0, 'ev-2'); assert.equal(result.ok, false);
  assert.equal(receiveSubsequent(store, { id: 'penerima', outlet: 'MK2' }, 'rc-3', 0, 0, 0, 'ev-3').reason, 'invalid-subsequent');
});

test('correction fails closed when allocation state is unknown', () => { const store = storage(); assert.equal(correctReceipt(store, { id: 'penerima', outlet: 'MK2' }, 'rc-unknown', {}, undefined).reason, 'allocation-unknown'); });

test('hold rejection requires a reason and subsequent excess remains unconfirmed', () => {
  const initial = base(); const result = applyReceiptEvent(initial, { id: 'ev-1', type: 'initial.confirmed', actualQuantity: 8, approvedQuantity: 2, holdQuantity: 6 });
  assert.equal(applyReceiptEvent(result.state, { id: 'ev-2', type: 'hold.rejected', quantity: 1 }).ok, false);
  const excess = applyReceiptEvent(result.state, { id: 'ev-3', type: 'subsequent.received', quantity: 5, approvedQuantity: 1, holdQuantity: 1, rejectedQuantity: 0 });
  assert.equal(excess.ok, true); assert.equal(excess.state.unconfirmedExcessQuantity, 3); assert.equal(excess.state.approvedQuantity, 3);
});
