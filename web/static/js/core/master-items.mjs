import { getIdentity } from './mock-auth.mjs';

export const MASTER_ITEMS_STORAGE_KEY = 'mk-pos.main-preserved.master-items';
export const BUILT_IN_CATEGORIES = ['Barang Dagangan', 'Dus / Duplek', 'Aset / Barkas', 'Residu / Ex. Property'];
const UNITS = ['pcs', 'unit', 'kg', 'ikat', 'Lainnya'];

const id = (prefix) => `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;
const envelope = () => ({ schemaVersion: 1, categories: BUILT_IN_CATEGORIES.map((name, index) => ({ id: ['cat-dagang', 'cat-dus', 'cat-aset', 'cat-residu'][index], name, builtIn: true, active: true })), items: [], activity: [] });
const allowed = (actor, permission = 'master-items.read') => { const identity = getIdentity({ identityId: actor?.id }); return Boolean(identity?.id && identity.id === actor?.id && identity.permissions?.includes(permission)); };
function read(storage) {
  try {
    const raw = storage?.getItem(MASTER_ITEMS_STORAGE_KEY);
    if (!raw) {
      const data = envelope();
      const saved = write(storage, data);
      return saved.ok ? { ok: true, data } : saved;
    }
    const data = JSON.parse(raw);
    if (data?.schemaVersion !== 1 || !Array.isArray(data.categories) || !Array.isArray(data.items) || !Array.isArray(data.activity)) return { ok: false, reason: 'malformed-storage', error: 'Data Master Barang tidak valid dan tidak ditimpa otomatis.' };
    return { ok: true, data };
  } catch { return { ok: false, reason: 'storage-unavailable', error: 'Penyimpanan browser tidak tersedia.' }; }
}
function write(storage, data) { try { storage.setItem(MASTER_ITEMS_STORAGE_KEY, JSON.stringify(data)); return { ok: true }; } catch { return { ok: false, reason: 'write-failed', error: 'Data Master Barang tidak dapat disimpan.' }; } }
function fail(reason, error) { return { ok: false, reason, error }; }
function actorName(actor) { return actor?.displayName || actor?.username || actor?.id || 'unknown'; }

export function listItems(storage, actor) { const result = read(storage); if (!result.ok) return { ...result, categories: [], items: [] }; if (actor && !allowed(actor)) return fail('unauthorized', 'Akses Master Barang tidak diizinkan.'); return { ok: true, categories: result.data.categories, items: result.data.items }; }
export function createItem(storage, actor, input) {
  if (!allowed(actor, 'master-items.manage')) return fail('unauthorized', 'Akses pengelolaan Master Barang tidak diizinkan.');
  const result = read(storage); if (!result.ok) return result; const name = String(input?.name || '').trim(); const categoryId = String(input?.categoryId || ''); const unit = String(input?.unit || '');
  if (!name || !categoryId || !UNITS.includes(unit)) return fail('invalid-input', 'Nama, kategori, dan satuan wajib diisi.');
  const category = result.data.categories.find((value) => value.id === categoryId && value.active); if (!category) return fail('invalid-input', 'Kategori aktif tidak ditemukan.');
  const item = { id: id('item'), name, categoryId, unit, active: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  const next = { ...result.data, items: [...result.data.items, item], activity: [...result.data.activity, { id: id('activity'), type: 'item.created', actor: actorName(actor), at: item.createdAt, after: item }] }; const saved = write(storage, next); return saved.ok ? { ok: true, item } : saved;
}
export function updateItem(storage, actor, itemId, input) {
  if (!allowed(actor, 'master-items.manage')) return fail('unauthorized', 'Akses pengelolaan Master Barang tidak diizinkan.');
  const result = read(storage); if (!result.ok) return result;
  const name = String(input?.name || '').trim(); const categoryId = String(input?.categoryId || ''); const unit = String(input?.unit || '');
  if (!name || !categoryId || !UNITS.includes(unit)) return fail('invalid-input', 'Nama, kategori, dan satuan wajib diisi.');
  if (!result.data.categories.some((value) => value.id === categoryId && value.active)) return fail('invalid-input', 'Kategori aktif tidak ditemukan.');
  const current = result.data.items.find((value) => value.id === itemId); if (!current) return fail('not-found', 'Barang tidak ditemukan.');
  const updated = { ...current, name, categoryId, unit, updatedAt: new Date().toISOString() };
  const next = { ...result.data, items: result.data.items.map((value) => value.id === itemId ? updated : value), activity: [...result.data.activity, { id: id('activity'), type: 'item.updated', actor: actorName(actor), at: updated.updatedAt, before: current, after: updated }] };
  const saved = write(storage, next); return saved.ok ? { ok: true, item: updated } : saved;
}
export function createCategory(storage, actor, name) {
  if (!allowed(actor, 'master-items.manage')) return fail('unauthorized', 'Akses pengelolaan kategori tidak diizinkan.');
  const result = read(storage); if (!result.ok) return result; const clean = String(name || '').trim();
  if (!clean) return fail('invalid-input', 'Nama kategori wajib diisi.');
  if (result.data.categories.some((value) => value.name.toLowerCase() === clean.toLowerCase())) return fail('duplicate', 'Nama kategori sudah digunakan.');
  const category = { id: id('category'), name: clean, builtIn: false, active: true, createdAt: new Date().toISOString() };
  const next = { ...result.data, categories: [...result.data.categories, category], activity: [...result.data.activity, { id: id('activity'), type: 'category.created', actor: actorName(actor), at: category.createdAt, after: category }] };
  const saved = write(storage, next); return saved.ok ? { ok: true, category } : saved;
}
export function updateCategory(storage, actor, categoryId, name) {
  if (!allowed(actor, 'master-items.manage')) return fail('unauthorized', 'Akses pengelolaan kategori tidak diizinkan.');
  const result = read(storage); if (!result.ok) return result; const current = result.data.categories.find((value) => value.id === categoryId);
  if (!current) return fail('not-found', 'Kategori tidak ditemukan.'); if (current.builtIn) return fail('protected', 'Kategori bawaan tidak dapat diubah.');
  const clean = String(name || '').trim(); if (!clean) return fail('invalid-input', 'Nama kategori wajib diisi.');
  if (result.data.categories.some((value) => value.id !== categoryId && value.name.toLowerCase() === clean.toLowerCase())) return fail('duplicate', 'Nama kategori sudah digunakan.');
  const updated = { ...current, name: clean, updatedAt: new Date().toISOString() }; const next = { ...result.data, categories: result.data.categories.map((value) => value.id === categoryId ? updated : value), activity: [...result.data.activity, { id: id('activity'), type: 'category.updated', actor: actorName(actor), at: updated.updatedAt, before: current, after: updated }] };
  const saved = write(storage, next); return saved.ok ? { ok: true, category: updated } : saved;
}
export function setCategoryActive(storage, actor, categoryId, active, reason) {
  if (!allowed(actor, 'master-items.manage')) return fail('unauthorized', 'Akses pengelolaan kategori tidak diizinkan.');
  const result = read(storage); if (!result.ok) return result; const current = result.data.categories.find((value) => value.id === categoryId);
  if (!current) return fail('not-found', 'Kategori tidak ditemukan.'); if (current.builtIn) return fail('protected', 'Kategori bawaan tidak dapat dinonaktifkan.'); if (!active && !String(reason || '').trim()) return fail('reason-required', 'Alasan penonaktifan wajib diisi.');
  const updated = { ...current, active: Boolean(active), updatedAt: new Date().toISOString() }; const next = { ...result.data, categories: result.data.categories.map((value) => value.id === categoryId ? updated : value), activity: [...result.data.activity, { id: id('activity'), type: active ? 'category.activated' : 'category.deactivated', actor: actorName(actor), at: updated.updatedAt, reason: String(reason || '').trim(), before: current, after: updated }] };
  const saved = write(storage, next); return saved.ok ? { ok: true, category: updated } : saved;
}
export function setItemActive(storage, actor, itemId, active, reason) {
  if (!allowed(actor, 'master-items.manage')) return fail('unauthorized', 'Akses pengelolaan Master Barang tidak diizinkan.');
  const result = read(storage); if (!result.ok) return result; if (!active && !String(reason || '').trim()) return fail('reason-required', 'Alasan penonaktifan wajib diisi.'); const current = result.data.items.find((value) => value.id === itemId); if (!current) return fail('not-found', 'Barang tidak ditemukan.');
  const updated = { ...current, active: Boolean(active), updatedAt: new Date().toISOString() }; const next = { ...result.data, items: result.data.items.map((value) => value.id === itemId ? updated : value), activity: [...result.data.activity, { id: id('activity'), type: active ? 'item.activated' : 'item.deactivated', actor: actorName(actor), at: updated.updatedAt, reason: String(reason || '').trim(), before: current, after: updated }] }; const saved = write(storage, next); return saved.ok ? { ok: true, item: updated } : saved;
}
