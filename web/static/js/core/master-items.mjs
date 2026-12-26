import { getIdentity } from './mock-auth.mjs';

export const MASTER_ITEMS_STORAGE_KEY = 'mk-pos.main-preserved.master-items';
export const MASTER_PROPOSALS_STORAGE_KEY = 'mk-pos.main-preserved.master-proposals';
export const MASTER_OPERATIONS_STORAGE_KEY = 'mk-pos.main-preserved.master-operations';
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
  if (collision(result.data, name, categoryId)) return fail('conflict', 'Nama Master Barang sudah digunakan dalam kategori ini.');
  const item = { id: id('item'), name, categoryId, unit, aliases: [], active: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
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

export function normalizeReferenceName(value) { return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
const referencePermission = 'master-reference.search';
const standardizationPermissions = new Set(['master-items.manage', 'master-standardization.alias', 'master-proposals.review']);
const categoryFor = (data, categoryId) => data.categories.find((value) => value.id === categoryId);
const normalizedAliases = (item) => Array.isArray(item.aliases) ? item.aliases.filter((value) => typeof value === 'string' && value.trim()) : [];
const collision = (data, name, categoryId, ignoredId = null) => {
  const normalized = normalizeReferenceName(name);
  return data.items.some((item) => item.id !== ignoredId && item.categoryId === categoryId && (normalizeReferenceName(item.name) === normalized || normalizedAliases(item).some((alias) => normalizeReferenceName(alias) === normalized)));
};

export function listReferenceItems(storage, actor, query = '', categoryId = null) {
  if (!allowed(actor, referencePermission)) return fail('unauthorized', 'Pencarian referensi Master Barang tidak diizinkan.');
  const result = read(storage); if (!result.ok) return result;
  const needle = normalizeReferenceName(query);
  const items = result.data.items.filter((item) => item.active && (!categoryId || item.categoryId === categoryId) && (!needle || normalizeReferenceName(item.name).includes(needle) || normalizedAliases(item).some((alias) => normalizeReferenceName(alias).includes(needle)))).map((item) => ({ id: item.id, name: item.name, categoryId: item.categoryId, aliases: normalizedAliases(item), status: 'Aktif' }));
  return { ok: true, items };
}

export function resolveReference(storage, actor, itemId) {
  if (!allowed(actor, referencePermission)) return fail('unauthorized', 'Pencarian referensi Master Barang tidak diizinkan.');
  const result = read(storage); if (!result.ok) return result;
  const item = result.data.items.find((value) => value.id === itemId);
  if (!item) return fail('broken-reference', 'Referensi Master Barang tidak ditemukan.');
  if (!item.active) return fail('inactive-reference', 'Referensi Master Barang sudah tidak aktif.');
  const category = categoryFor(result.data, item.categoryId);
  if (!category || !category.active) return fail('broken-reference', 'Kategori referensi Master Barang tidak tersedia.');
  return { ok: true, item: { id: item.id, name: item.name, categoryId: item.categoryId, category: category.name, aliases: normalizedAliases(item), status: 'Aktif' } };
}

export function addAlias(storage, actor, itemId, alias) {
  if (!standardizationPermissions.has('master-standardization.alias') || !allowed(actor, 'master-standardization.alias')) return fail('unauthorized', 'Penambahan alias tidak diizinkan.');
  const result = read(storage); if (!result.ok) return result; const current = result.data.items.find((item) => item.id === itemId); if (!current) return fail('not-found', 'Master Barang tidak ditemukan.');
  const clean = String(alias || '').trim(); if (!clean || collision(result.data, clean, current.categoryId, itemId)) return fail('conflict', 'Nama atau alias sudah digunakan dalam kategori ini.');
  const updated = { ...current, aliases: [...normalizedAliases(current), clean], updatedAt: new Date().toISOString() }; const saved = write(storage, { ...result.data, items: result.data.items.map((item) => item.id === itemId ? updated : item), activity: [...result.data.activity, { id: id('activity'), type: 'alias.added', actor: actorName(actor), at: updated.updatedAt, after: updated, reason: 'Alias ditambahkan' }] }); return saved.ok ? { ok: true, item: updated } : saved;
}

const proposalEnvelope = () => ({ schemaVersion: 1, groups: [], sources: [], history: [] });
function proposalRead(storage) { try { const raw = storage?.getItem(MASTER_PROPOSALS_STORAGE_KEY); if (!raw) return { ok: true, data: proposalEnvelope() }; const data = JSON.parse(raw); if (data?.schemaVersion !== 1 || !Array.isArray(data.groups) || !Array.isArray(data.sources) || !Array.isArray(data.history)) return fail('malformed-storage', 'Data usulan Master Barang tidak valid.'); return { ok: true, data }; } catch { return fail('malformed-storage', 'Data usulan Master Barang rusak.'); } }
function proposalWrite(storage, data) { try { storage.setItem(MASTER_PROPOSALS_STORAGE_KEY, JSON.stringify(data)); return { ok: true }; } catch { return fail('write-failed', 'Data usulan Master Barang tidak dapat disimpan.'); } }
export function proposalGroupingKey(name, categoryId) { return `${normalizeReferenceName(name)}|${String(categoryId || '')}`; }
export function proposalSourceKey(source) { return `${String(source?.sourceDocumentId || '')}:${String(source?.sourceItemId || '')}`; }
export function recordProposalSource(storage, source) {
  const required = ['sourceDocumentId', 'sourceItemId', 'sourceOutlet', 'originalName', 'categoryId', 'unit']; if (required.some((key) => !String(source?.[key] || '').trim()) || !Number.isFinite(source?.quantity) || source.quantity <= 0) return fail('invalid-input', 'Sumber usulan tidak valid.');
  const parsed = proposalRead(storage); if (!parsed.ok) return parsed; const key = proposalSourceKey(source); const existing = parsed.data.sources.find((item) => item.sourceKey === key); if (existing) return { ok: true, idempotent: true, source: existing, group: parsed.data.groups.find((group) => group.id === existing.proposalGroupId) };
  const grouping = proposalGroupingKey(source.originalName, source.categoryId); let group = parsed.data.groups.find((item) => item.groupingKey === grouping); const now = new Date().toISOString(); if (!group) { group = { id: id('proposal-group'), groupingKey: grouping, normalizedName: normalizeReferenceName(source.originalName), categoryId: source.categoryId, status: 'Usulan', createdAt: now, updatedAt: now }; }
  const nextGroup = { ...group, updatedAt: now }; const value = { id: id('proposal-source'), sourceKey: key, proposalGroupId: group.id, sourceDocumentId: source.sourceDocumentId, sourceItemId: source.sourceItemId, sourceOutlet: source.sourceOutlet, originalName: source.originalName, categoryId: source.categoryId, quantity: source.quantity, unit: source.unit, createdAt: now }; const isNew = !parsed.data.groups.some((item) => item.id === group.id); const data = { ...parsed.data, groups: isNew ? [...parsed.data.groups, nextGroup] : parsed.data.groups.map((item) => item.id === group.id ? nextGroup : item), sources: [...parsed.data.sources, value] }; const saved = proposalWrite(storage, data); return saved.ok ? { ok: true, source: value, group: nextGroup } : saved;
}
export function setProposalStatus(storage, actor, groupId, status, reason) { if (!allowed(actor, 'master-proposals.review')) return fail('unauthorized', 'Review usulan tidak diizinkan.'); if (!['Usulan', 'Ditolak', 'Ditinjau'].includes(status) || !String(reason || '').trim()) return fail('invalid-input', 'Status dan alasan wajib valid.'); const parsed = proposalRead(storage); if (!parsed.ok) return parsed; const group = parsed.data.groups.find((item) => item.id === groupId); if (!group) return fail('not-found', 'Kelompok usulan tidak ditemukan.'); const updated = { ...group, status, updatedAt: new Date().toISOString() }; const saved = proposalWrite(storage, { ...parsed.data, groups: parsed.data.groups.map((item) => item.id === groupId ? updated : item), history: [...parsed.data.history, { id: id('history'), groupId, status, reason: String(reason).trim(), actorId: actor.id, at: updated.updatedAt }] }); return saved.ok ? { ok: true, group: updated } : saved; }

const operationEnvelope = () => ({ schemaVersion: 1, operations: [] });
function operationRead(storage) { try { const raw = storage?.getItem(MASTER_OPERATIONS_STORAGE_KEY); if (!raw) return { ok: true, data: operationEnvelope() }; const data = JSON.parse(raw); if (data?.schemaVersion !== 1 || !Array.isArray(data.operations)) return fail('malformed-storage', 'Data operasi Master Barang tidak valid.'); return { ok: true, data }; } catch { return fail('malformed-storage', 'Data operasi Master Barang rusak.'); } }
function operationWrite(storage, data) { try { storage.setItem(MASTER_OPERATIONS_STORAGE_KEY, JSON.stringify(data)); return { ok: true }; } catch { return fail('write-failed', 'Data operasi Master Barang tidak dapat disimpan.'); } }
export function createPendingOperation(storage, input) { if (!String(input?.operationId || '').trim() || !String(input?.operation || '').trim() || !String(input?.sourceKey || '').trim()) return fail('invalid-input', 'Pending operation tidak valid.'); const parsed = operationRead(storage); if (!parsed.ok) return parsed; const existing = parsed.data.operations.find((item) => item.operationId === input.operationId); if (existing) return { ok: true, idempotent: true, operation: existing }; const operation = { operationId: input.operationId, operation: input.operation, sourceKey: input.sourceKey, state: 'pending', attempts: 0, lastError: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }; const saved = operationWrite(storage, { ...parsed.data, operations: [...parsed.data.operations, operation] }); return saved.ok ? { ok: true, operation } : saved; }
export function listPendingOperations(storage) { const parsed = operationRead(storage); return parsed.ok ? { ok: true, operations: parsed.data.operations.filter((item) => item.state === 'pending' || item.state === 'failed' || item.state === 'completed') } : { ...parsed, operations: [] }; }
export function completePendingOperation(storage, operationId, error = null) { const parsed = operationRead(storage); if (!parsed.ok) return parsed; const current = parsed.data.operations.find((item) => item.operationId === operationId); if (!current) return fail('not-found', 'Pending operation tidak ditemukan.'); const updated = { ...current, state: error ? 'failed' : 'completed', attempts: current.attempts + 1, lastError: error ? String(error) : null, updatedAt: new Date().toISOString() }; const saved = operationWrite(storage, { ...parsed.data, operations: parsed.data.operations.map((item) => item.operationId === operationId ? updated : item) }); return saved.ok ? { ok: true, operation: updated } : saved; }
