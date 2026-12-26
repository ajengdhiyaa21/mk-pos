import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../pages/pos.js', import.meta.url), 'utf8');

test('POS checkout renderer provides aligned customer and payment controls', () => {
  assert.match(source, /user-round[\s\S]*data-pos-customer/);
  assert.match(source, /data-pos="method"[\s\S]*wallet-cards/);
  assert.match(source, /data-pos="method"[\s\S]*credit-card/);
  assert.match(source, /data-pos-cash[\s\S]*border-slate-200[\s\S]*focus:border-orange-400/);
});

test('POS cart controls remain explicit and single-instance', () => {
  assert.match(source, /data-pos="remove"/);
  assert.match(source, /data-pos="quantity"/);
  assert.match(source, /trash-2/);
  assert.match(source, /calculateSubtotal/);
});
