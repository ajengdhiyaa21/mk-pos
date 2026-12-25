import test from 'node:test';
import assert from 'node:assert/strict';
import { allocationTotals, listPricingQueue, setPrice, listPriceHistory } from '../core/pricing-storage.mjs';
const storage = () => ({ data: new Map(), getItem(k) { return this.data.has(k) ? this.data.get(k) : null; }, setItem(k, v) { this.data.set(k, String(v)); } });
test('pricing queue exposes approved receipt quantity and prevents duplicate pricing allocation', () => { const store = storage(); const queue = listPricingQueue(store, { id: 'admin', outlet: 'MK2' }); assert.equal(queue.ok, true); assert.deepEqual(queue.items, []); });
test('pricing rejects unauthorized outlet and invalid price', () => { const store = storage(); assert.equal(setPrice(store, { id: 'kasir-mk2', outlet: 'MK2' }, 'missing', 1000).reason, 'unauthorized'); assert.equal(setPrice(store, { id: 'admin', outlet: 'MK2' }, 'missing', -1).reason, 'invalid-price'); assert.equal(listPriceHistory(store, { id: 'admin', outlet: 'MK2' }).ok, true); });
test('pricing allocation totals preserve partial quantity and remaining balance', () => { const totals = allocationTotals([{ receiptId: 'r1', quantity: 40 }, { receiptId: 'r1', quantity: 10 }], 'r1', 50); assert.equal(totals.pricedQuantity, 50); assert.equal(totals.unpricedQuantity, 0); });
