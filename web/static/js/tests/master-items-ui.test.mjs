import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../pages/master-items.js', import.meta.url), 'utf8');
const template = readFileSync(new URL('../../../../web/templates/pages/master-items.html', import.meta.url), 'utf8');

test('Master Barang deactivation uses application reason modal', () => {
  assert.equal(source.includes('window.prompt'), false);
  assert.equal(source.includes('requestReason'), true);
  assert.equal(template.includes('id="reason-editor"'), true);
});

test('Master Barang primary actions have tab-specific targets', () => {
  assert.equal(source.includes("$('#master-item-add').classList.toggle('hidden',categories)"), true);
  assert.equal(source.includes("$('#category-add').classList.toggle('hidden',!categories)"), true);
});
