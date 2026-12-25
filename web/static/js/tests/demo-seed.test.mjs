import test from 'node:test';
import assert from 'node:assert/strict';
import { seedDusBekasDemo } from '../core/demo-seed.mjs';
const storage = () => ({ data: new Map(), getItem(k) { return this.data.get(k) ?? null; }, setItem(k, v) { this.data.set(k, String(v)); }, removeItem(k) { this.data.delete(k); } });
test('demo seed creates one persisted Dus Bekas scenario and is idempotent', () => {
  const store = storage();
  const first = seedDusBekasDemo(store);
  assert.equal(first.ok, true);
  assert.equal(first.created, true);
  assert.equal(first.prices.length, 2);
  assert.deepEqual(first.prices.map((value) => [value.condition, value.quantity, value.amount]), [['Kering', 40, 2000], ['Basah', 10, 800]]);
  const second = seedDusBekasDemo(store);
  assert.equal(second.ok, true);
  assert.equal(second.created, false);
  assert.equal(JSON.parse(store.getItem('mk-pos.main-preserved.pricing')).prices.length, 2);
});
test('demo seed supports MK5 with a single-outlet receiver and remains idempotent', () => {
  const store = storage();
  const first = seedDusBekasDemo(store, 'MK5');
  assert.equal(first.ok, true);
  assert.equal(first.prices.every((value) => value.outlet === 'MK5'), true);
  assert.equal(seedDusBekasDemo(store, 'MK5').created, false);
});
