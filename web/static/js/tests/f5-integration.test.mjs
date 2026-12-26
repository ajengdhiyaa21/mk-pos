import test from 'node:test';
import assert from 'node:assert/strict';
import { directSend, initializeSeed, readPersistedDocumentById } from '../core/mutation-storage.mjs';
import { initializeReceiptStore, confirmInitialReceipt, listReceipts, resolveHold, receiveSubsequent, getReceiptEligibility } from '../core/receipt-storage.mjs';
import { listPricingQueue, setPrice } from '../core/pricing-storage.mjs';
import { saveSale, listSellablePricing } from '../core/pos-sales.mjs';
import { buildSalesReport } from '../pages/reports.js';
import { buildMutationReport } from '../pages/mutation-report.js';

const storage = () => ({ data: new Map(), getItem(k) { return this.data.get(k) ?? null; }, setItem(k, v) { this.data.set(k, v); }, removeItem(k) { this.data.delete(k); } });
const sender = (id, outlet) => ({ id, outlet, roles: ['Pengirim'], permissions: ['mutation-out'] });
const receiver = (id, outlet) => ({ id, outlet, roles: ['Penerima'], permissions: ['mutation-in'] });
const pricingAdmin = (outlet) => ({ id: outlet === 'MK5' ? 'admin-mk5' : 'admin', outlet });

function workflow(store, { senderId, origin, destination, receiverId, itemId, documentId, receiptId, priceId, saleId }) {
  const sent = directSend(store, { documentId, destinationOutlet: destination, shipmentAt: '2026-12-26T08:00:00.000Z', senderName: senderId, items: [{ id: itemId, category: 'Dus / Duplek', name: 'Dus Bekas', condition: 'Kering', quantity: 5, unit: 'kg' }] }, sender(senderId, origin));
  assert.equal(sent.ok, true);
  assert.equal(readPersistedDocumentById(store, documentId).document.status, 'Dalam Pengiriman');
  initializeReceiptStore(store);
  assert.equal(confirmInitialReceipt(store, receiver(receiverId, destination), { receiptId, eventId: `${receiptId}-event`, sourceDocumentId: documentId, sourceItemId: itemId, actualQuantity: 5, approvedQuantity: 5, holdQuantity: 0, rejectedQuantity: 0, destinationOutlet: destination }).ok, true);
  const queue = listPricingQueue(store, pricingAdmin(destination));
  assert.equal(queue.ok, true);
  assert.equal(queue.items[0].unpricedQuantity, 5);
  assert.equal(setPrice(store, pricingAdmin(destination), receiptId, 1000, 5, { id: priceId }).ok, true);
  assert.equal(listSellablePricing(store, destination).find((item) => item.id === priceId).availableQuantity, 5);
  const sale = saveSale(store, { id: saleId, outlet: destination, cashierId: `kasir-${destination}`, total: 2000, lines: [{ itemId: priceId, priceId, name: 'Dus Bekas', category: 'Dus / Duplek', condition: 'Kering', quantity: 2, unit: 'kg', unitPrice: 1000 }] });
  assert.equal(sale.ok, true);
  assert.equal(listSellablePricing(store, destination).find((item) => item.id === priceId).availableQuantity, 3);
  const receipts = listReceipts(store, receiver(receiverId, destination)).receipts;
  return { document: readPersistedDocumentById(store, documentId).document, receipts, sale: sale.sale };
}

test('MK3 to MK2 completes mutation, receipt, pricing, FIFO sale, and snapshot reporting', () => {
  const store = storage();
  const result = workflow(store, { senderId: 'pengirim', origin: 'MK3', destination: 'MK2', receiverId: 'penerima', itemId: 'mk2-item', documentId: 'mk2-doc', receiptId: 'mk2-receipt', priceId: 'mk2-price', saleId: 'mk2-sale' });
  assert.equal(result.sale.outlet, 'MK2');
  assert.equal(buildSalesReport([result.sale], {}).summary.recordedValue, 2000);
  assert.equal(buildMutationReport([result.document], result.receipts).summary.total, 1);
});

test('MKM6 to MK5 remains outlet-isolated through sale persistence', () => {
  const store = storage();
  const result = workflow(store, { senderId: 'pengirim-mkm6', origin: 'MKM6', destination: 'MK5', receiverId: 'penerima-mk5', itemId: 'mk5-item', documentId: 'mk5-doc', receiptId: 'mk5-receipt', priceId: 'mk5-price', saleId: 'mk5-sale' });
  assert.equal(result.sale.outlet, 'MK5');
  assert.equal(listSellablePricing(store, 'MK2').length, 0);
  assert.equal(buildSalesReport([result.sale], { outlet: 'MK2' }).summary.transactions, 0);
});

test('partial and subsequent receiving preserve history and only unlock approved final quantity', () => {
  const store = storage();
  const sent = directSend(store, { documentId: 'partial-doc', destinationOutlet: 'MK2', shipmentAt: '2026-12-26T08:00:00.000Z', senderName: 'pengirim', items: [{ id: 'partial-item', category: 'Dus / Duplek', name: 'Dus Bekas', quantity: 5, unit: 'kg' }] }, sender('pengirim', 'MK3'));
  assert.equal(sent.ok, true);
  initializeReceiptStore(store);
  const receiverIdentity = receiver('penerima', 'MK2');
  assert.equal(confirmInitialReceipt(store, receiverIdentity, { receiptId: 'partial-receipt', eventId: 'partial-initial', sourceDocumentId: 'partial-doc', sourceItemId: 'partial-item', actualQuantity: 3, approvedQuantity: 2, holdQuantity: 1, rejectedQuantity: 0, destinationOutlet: 'MK2' }).ok, true);
  assert.equal(getReceiptEligibility(store, receiverIdentity, 'partial-receipt').eligible, false);
  assert.equal(resolveHold(store, receiverIdentity, 'partial-receipt', 1, 'partial-hold-approved').ok, true);
  assert.equal(receiveSubsequent(store, receiverIdentity, 'partial-receipt', 2, 2, 0, 'partial-subsequent').ok, true);
  const receipt = listReceipts(store, receiverIdentity).receipts[0];
  assert.equal(receipt.actualQuantity, 5);
  assert.equal(receipt.approvedQuantity, 5);
  assert.equal(receipt.events.length, 3);
  assert.equal(getReceiptEligibility(store, receiverIdentity, 'partial-receipt').eligible, true);
});
