import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILT_IN_CATEGORIES, createCategory, createItem, listItems, setCategoryActive, updateCategory, updateItem, setItemActive } from '../core/master-items.mjs';

function storage() {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}

const admin = { id: 'admin', permissions: ['master-items.manage'] };

test('seeds four built-in categories and protects them from mutation', () => {
  const result = listItems(storage());
  assert.deepEqual(result.categories.map((category) => category.name), BUILT_IN_CATEGORIES);
  assert.equal(result.categories.every((category) => category.builtIn), true);
});

test('creates an item with stable identity and persists it', () => {
  const store = storage();
  const created = createItem(store, admin, { name: 'Kursi kantor', categoryId: 'cat-aset', unit: 'unit' });
  assert.equal(created.ok, true);
  assert.match(created.item.id, /^item-/);
  assert.equal(listItems(store).items[0].id, created.item.id);
});

test('requires a reason when deactivating an item', () => {
  const store = storage();
  const created = createItem(store, admin, { name: 'Kardus', categoryId: 'cat-dagang', unit: 'kg' });
  assert.equal(setItemActive(store, admin, created.item.id, false, '' ).ok, false);
  assert.equal(setItemActive(store, admin, created.item.id, false, 'Tidak digunakan').ok, true);
});

test('fails closed when storage cannot be initialized', () => {
  const unavailable = { getItem: () => null, setItem: () => { throw new Error('blocked'); } };
  const result = listItems(unavailable);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'write-failed');
});

test('edits an item without changing its stable identity', () => {
  const store = storage();
  const created = createItem(store, admin, { name: 'Kursi', categoryId: 'cat-aset', unit: 'unit' });
  const updated = updateItem(store, admin, created.item.id, { name: 'Kursi lipat', categoryId: 'cat-aset', unit: 'pcs' });
  assert.equal(updated.ok, true);
  assert.equal(updated.item.id, created.item.id);
  assert.equal(listItems(store).items[0].name, 'Kursi lipat');
});

test('creates and edits an additional category', () => {
  const store = storage();
  const created = createCategory(store, admin, 'Elektronik');
  assert.equal(created.ok, true);
  const updated = updateCategory(store, admin, created.category.id, 'Elektronik Bekas');
  assert.equal(updated.ok, true);
  assert.equal(listItems(store).categories.at(-1).name, 'Elektronik Bekas');
});

test('rejects mutation of built-in categories', () => {
  const store = storage();
  assert.equal(updateCategory(store, admin, 'cat-aset', 'Aset Baru').ok, false);
  assert.equal(setCategoryActive(store, admin, 'cat-aset', false, 'Tidak dipakai').ok, false);
});

test('rejects a forged actor object at the domain boundary', () => {
  const result = createItem(storage(), { id: 'forged', permissions: ['master-items.manage'] }, { name: 'Palsu', categoryId: 'cat-aset', unit: 'unit' });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'unauthorized');
});
