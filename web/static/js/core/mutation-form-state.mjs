import { CATEGORIES, UNITS } from './mutation-schema.mjs';
import { groupQuantities } from './mutation-domain.mjs';

const makeId = (prefix) => `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;

export function createItem(overrides = {}) {
  return { id: overrides.id || makeId('item'), masterItemId: overrides.masterItemId ?? null, category: overrides.category || 'Barang Dagangan', name: overrides.name ?? '', condition: overrides.condition ?? overrides.description ?? '', assetNumber: overrides.assetNumber ?? null, bundleInfo: overrides.bundleInfo ?? null, quantity: overrides.quantity ?? '', unit: overrides.unit || 'pcs', customUnit: overrides.customUnit ?? null };
}

export function createFormState({ documentId = makeId('doc'), originOutlet = null, destinationOutlet = null, number = null, creator = null, shippingNotes = '', nominal = '', shipmentAt = new Date().toISOString(), senderName = '', items = [createItem()] } = {}) {
  return { documentId, number, originOutlet, destinationOutlet, creator, shippingNotes, nominal, shipmentAt, senderName, items: items.length ? items.map(createItem) : [createItem()] };
}

export function addItem(state, item = {}) { return { ...state, items: [...state.items, createItem(item)] }; }
export function removeItem(state, itemId) { const items = state.items.filter((item) => item.id !== itemId); return { ...state, items: items.length ? items : [createItem()] }; }
export function updateDocument(state, patch) { return { ...state, ...patch }; }

export function updateItem(state, itemId, patch) {
  const items = state.items.map((item) => {
    if (item.id !== itemId) return item;
    const next = { ...item, ...patch };
    if (next.category !== 'Aset / Barkas' && next.category !== 'Residu / Ex Property') next.assetNumber = null;
    if (next.category !== 'Dus / Duplek') next.bundleInfo = null;
    if (next.unit !== 'Lainnya') next.customUnit = null;
    return next;
  });
  return { ...state, items };
}

export function conditionalField(item) {
  const isBundle = item.category === 'Dus / Duplek';
  return { name: isBundle ? 'bundleInfo' : 'assetNumber', value: isBundle ? item.bundleInfo : item.assetNumber, disabled: item.category === 'Barang Dagangan', required: item.category === 'Aset / Barkas' };
}

function parseNominal(raw) {
  if (raw === '' || raw === null || raw === undefined) return { ok: true, value: null };
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return { ok: false, reason: 'non-numeric', field: 'nominal' };
    if (raw < 0) return { ok: false, reason: 'negative', field: 'nominal' };
    if (!Number.isInteger(raw)) return { ok: false, reason: 'fractional', field: 'nominal' };
    if (!Number.isSafeInteger(raw)) return { ok: false, reason: 'unsafe', field: 'nominal' };
    return { ok: true, value: raw };
  }
  if (typeof raw !== 'string') return { ok: false, reason: 'non-numeric', field: 'nominal' };
  if (raw.startsWith('-')) return { ok: false, reason: 'negative', field: 'nominal' };
  if (raw.includes('.')) return { ok: false, reason: 'fractional', field: 'nominal' };
  if (!/^\d+$/.test(raw)) return { ok: false, reason: 'non-numeric', field: 'nominal' };
  const value = Number(raw);
  return Number.isSafeInteger(value) ? { ok: true, value } : { ok: false, reason: 'unsafe', field: 'nominal' };
}

function parseQuantity(raw, unit = null) {
  if (raw === '' || raw === null || raw === undefined) return { ok: true, value: null };
  if (typeof raw !== 'number' && (typeof raw !== 'string' || !/^-?(?:\d+|\d*\.\d+)$/.test(raw))) return { ok: false, reason: 'non-numeric' };
  const value = Number(raw);
  if (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER) return { ok: false, reason: 'unsafe' };
  if (['pcs', 'unit', 'ikat'].includes(unit) && !Number.isInteger(value)) return { ok: false, reason: 'fractional' };
  if (['pcs', 'unit', 'ikat'].includes(unit) && !Number.isSafeInteger(value)) return { ok: false, reason: 'unsafe' };
  return { ok: true, value };
}

function isUntouched(item) { return !String(item.name || '').trim() && !String(item.condition || '').trim() && !item.assetNumber && !item.bundleInfo && (item.quantity === '' || item.quantity === null) && item.category === 'Barang Dagangan' && item.unit === 'pcs' && !item.customUnit; }

export function validateFormState(state) {
  const errors = {};
  if (!state.originOutlet) errors.originOutlet = 'Outlet asal tidak tersedia.';
  if (!state.destinationOutlet) errors.destinationOutlet = 'Outlet tujuan tidak tersedia.';
  const nominal = parseNominal(state.nominal); if (!nominal.ok) errors.nominal = { 'non-numeric': 'Nominal harus berupa angka.', negative: 'Nominal tidak boleh kurang dari Rp0.', fractional: 'Nominal tidak boleh mengandung angka desimal.', unsafe: 'Nominal terlalu besar.' }[nominal.reason] || 'Nominal harus berupa angka.';
  state.items.forEach((item, index) => {
    if (isUntouched(item)) return;
    const quantity = parseQuantity(item.quantity, item.unit);
    if (!quantity.ok) errors[`items.${index}.quantity`] = quantity.reason === 'unsafe' ? 'Jumlah barang terlalu besar.' : quantity.reason === 'fractional' ? 'Satuan ini harus menggunakan bilangan bulat.' : 'Jumlah harus berupa angka yang valid.';
    if (quantity.ok && quantity.value !== null && quantity.value <= 0) errors[`items.${index}.quantity`] = 'Jumlah harus lebih besar dari 0.';
    if (quantity.ok && quantity.value !== null && ['pcs', 'unit', 'ikat'].includes(item.unit) && !Number.isInteger(quantity.value)) errors[`items.${index}.quantity`] = 'Satuan ini harus menggunakan bilangan bulat.';
    if (!CATEGORIES.includes(item.category)) errors[`items.${index}.category`] = 'Kategori tidak valid.';
    if (!UNITS.includes(item.unit)) errors[`items.${index}.unit`] = 'Satuan tidak valid.';
  });
  return { ok: Object.keys(errors).length === 0, errors };
}

export function validationMessages(state) {
  const result = validateFormState(state);
  const items = state.items.map((item, index) => {
    const key = `items.${index}.quantity`;
    const message = result.errors[key];
    if (!message) return {};
    if (message === 'Jumlah barang terlalu besar.') return { quantity: message };
    if (message.includes('bilangan bulat')) return { quantity: 'Jumlah untuk satuan ini harus berupa bilangan bulat positif.' };
    if (message.includes('lebih besar')) return { quantity: 'Jumlah harus lebih besar dari 0.' };
    return { quantity: 'Jumlah harus berupa angka yang valid.' };
  });
  return { nominal: result.errors.nominal || '', items };
}

export function validateSubmissionFormState(state) {
  const result = validateFormState(state);
  if (!state.shipmentAt || Number.isNaN(Date.parse(state.shipmentAt))) result.errors.shipmentAt = 'Tanggal dan waktu pengiriman wajib valid.';
  if (!String(state.senderName || '').trim()) result.errors.senderName = 'Petugas pengirim wajib diisi.';
  return { ok: Object.keys(result.errors).length === 0, errors: result.errors };
}

export function canSubmitFormState(state) { return validateSubmissionFormState(state).ok; }

export function toDraftInput(state) {
  const nominal = parseNominal(state.nominal);
  if (!nominal.ok) throw new Error('Invalid nominal input');
  const items = state.items.filter((item) => !isUntouched(item)).map((item) => { const quantity = parseQuantity(item.quantity, item.unit); if (!quantity.ok) throw new Error('Invalid quantity input'); return { ...item, quantity: quantity.value, condition: item.condition ?? '', bundleInfo: item.bundleInfo ?? null }; });
  return { documentId: state.documentId, destinationOutlet: state.destinationOutlet, shipmentAt: state.shipmentAt, senderName: String(state.senderName || '').trim(), shippingNotes: state.shippingNotes, nominal: nominal.value, items };
}

export function countSummaryRows(items = []) {
  return items.filter((item) => !isUntouched(item)).length;
}

export function quantitySummary(items = []) {
  const normalized = items.filter((item) => !isUntouched(item)).map((item) => {
    const quantity = parseQuantity(item.quantity, item.unit);
    return { ...item, quantity: quantity.ok ? quantity.value : item.quantity };
  });
  const groups = groupQuantities(normalized);
  const totals = new Map();
  const unsafe = new Set();
  normalized.forEach((item) => {
    if (typeof item.quantity !== 'number' || !Number.isFinite(item.quantity) || item.quantity <= 0) return;
    const label = item.unit === 'Lainnya' ? String(item.customUnit || '').trim() : item.unit;
    if (!label) return;
    const key = item.unit === 'Lainnya' ? `custom:${label.toLowerCase()}` : item.unit;
    const total = (totals.get(key) || 0) + item.quantity;
    if (!Number.isFinite(total) || Math.abs(total) > Number.MAX_SAFE_INTEGER) unsafe.add(label);
    totals.set(key, total);
  });
  return { text: groups.filter((group) => !unsafe.has(group.label)).map((group) => `${group.quantity} ${group.label}`).join(` ${String.fromCharCode(183)} `), error: unsafe.size ? `Total jumlah barang untuk satuan ini terlalu besar: ${[...unsafe].join(', ')}.` : '' };
}

export function formatQuantitySummary(items = []) {
  return quantitySummary(items).text;
}
