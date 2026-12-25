import test from 'node:test';
import assert from 'node:assert/strict';
import { icon } from '../core/icons.js';

test('POS category icons resolve to visible inline SVG markup', () => {
  for (const name of ['tag', 'store', 'package-check', 'box']) {
    const svg = icon(name, 'size-5 text-orange-600');
    assert.match(svg, /^<svg\b/);
    assert.match(svg, /<path\b/);
    assert.match(svg, /class="size-5 text-orange-600"/);
  }
});
