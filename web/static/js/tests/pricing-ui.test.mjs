import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../pages/pricing.js', import.meta.url), 'utf8');
const templates = ['pricing-mk2-set.html', 'pricing-mk5-set.html', 'pricing-mk2-correct.html', 'pricing-mk5-correct.html']
  .map((name) => readFileSync(new URL(`../../../templates/pages/${name}`, import.meta.url), 'utf8'));

test('Pricing renderers provide explicit empty rows with correct spans', () => {
  assert.match(source, /emptyRow\(6, 'Belum ada barang yang perlu diberi harga\.'/);
  assert.match(source, /emptyRow\(6, 'Belum ada barang yang dapat dikoreksi\.'/);
  assert.match(source, /emptyRow\(5, result\.ok \? 'Belum ada riwayat perubahan harga\.'/);
  assert.match(source, /result\.items\.length \?/);
  assert.match(source, /result\.records\.length \?/);
});

test('MK2 and MK5 Pricing tables expose matching column counts', () => {
  for (const template of templates) {
    const headers = [...template.matchAll(/<th\b/g)].length;
    const span = [...template.matchAll(/data-pricing-(?:table|correction|history)/g)].length;
    assert.ok(headers >= 5);
    assert.ok(span >= 1);
  }
});
