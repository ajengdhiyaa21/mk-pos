import { CATEGORIES, MUTATION_STATUSES, UNITS, createEmptyDocument, normalizeDocument } from './mutation-schema.mjs';
import { isValidRoute } from './mutation-routing.mjs';
import { createNumberAllocator } from './mutation-numbering.mjs';

const error = (errors, path, message) => { (errors[path] ||= []).push(message); };

export function validateDraft(document) {
  const value = normalizeDocument(document);
  const errors = {};
  if (!value.creator?.id || !value.creator.outlet || !value.ownerOutlet) error(errors, 'creator', 'Identitas dan outlet pengirim wajib tersedia.');
  if (value.creator?.outlet !== value.ownerOutlet || value.creator?.outlet !== value.originOutlet) error(errors, 'creator.outlet', 'Outlet identitas tidak sesuai outlet asal dokumen.');
  if (value.originOutlet !== value.ownerOutlet) error(errors, 'originOutlet', 'Outlet asal tidak sesuai scope dokumen.');
  if (!isValidRoute(value.originOutlet, value.destinationOutlet)) error(errors, 'destinationOutlet', 'Routing outlet tidak tersedia.');
  if (!value.createdAt || !value.updatedAt) error(errors, 'metadata', 'Metadata dokumen tidak lengkap.');
  return { ok: Object.keys(errors).length === 0, errors };
}

function positiveNumber(value) { return typeof value === 'number' && Number.isFinite(value) && value > 0; }

function validateItem(item, errors, index) {
  const path = `items.${index}`;
  if (!CATEGORIES.includes(item.category)) error(errors, `${path}.category`, 'Kategori wajib dipilih.');
  if (!String(item.name || '').trim()) error(errors, `${path}.name`, 'Nama barang wajib diisi.');
  if (!UNITS.includes(item.unit)) error(errors, `${path}.unit`, 'Satuan wajib dipilih.');
  if (!positiveNumber(item.quantity)) error(errors, `${path}.quantity`, 'Jumlah harus berupa angka positif.');
  if (['pcs', 'unit', 'ikat'].includes(item.unit) && !Number.isInteger(item.quantity)) error(errors, `${path}.quantity`, 'Satuan ini harus menggunakan bilangan bulat.');
  if (item.unit === 'Lainnya' && !String(item.customUnit || '').trim()) error(errors, `${path}.customUnit`, 'Nama satuan custom wajib diisi.');
  if (item.category === 'Aset / Barkas' && !String(item.assetNumber || '').trim()) error(errors, `${path}.assetNumber`, 'Nomor aset wajib diisi.');
}

export function validateForSend(document) {
  const base = validateDraft(document);
  const value = normalizeDocument(document);
  const errors = { ...base.errors };
  if (value.items.length === 0) error(errors, 'items', 'Tambahkan minimal satu barang.');
  value.items.forEach((item, index) => validateItem(item, errors, index));
  if (value.nominal !== null && value.nominal !== undefined && (typeof value.nominal !== 'number' || !Number.isFinite(value.nominal) || value.nominal < 0)) error(errors, 'nominal', 'Nominal mutasi tidak valid.');
  return { ok: Object.keys(errors).length === 0, errors };
}

export function transition(document, nextStatus, clock = () => new Date().toISOString()) {
  const value = normalizeDocument(document);
  if (value.status !== 'Draft' || nextStatus !== 'Dalam Pengiriman' || !MUTATION_STATUSES.includes(nextStatus)) throw new Error('Invalid mutation transition');
  const now = clock();
  return { ...value, status: nextStatus, sentAt: now, updatedAt: now };
}

export function createDraft(input, identity, clock = () => new Date().toISOString(), existingDocuments = []) {
  if (!identity?.id || !identity.outlet || !identity.permissions?.includes('mutation-out')) throw new Error('Invalid mutation identity or permission');
  if (!input?.destinationOutlet || !isValidRoute(identity.outlet, input.destinationOutlet)) throw new Error('Invalid mutation routing');
  const draft = createEmptyDocument(identity, identity.outlet, input.destinationOutlet, clock);
  draft.number = createNumberAllocator(existingDocuments).next(identity.outlet, draft.createdAt.slice(0, 10));
  return draft;
}

export function sendDraft(document, identity, clock = () => new Date().toISOString()) {
  const value = normalizeDocument(document);
  if (!identity?.id || identity.outlet !== value.ownerOutlet || !identity.permissions?.includes('mutation-out')) throw new Error('Mutation document is outside the assigned outlet scope');
  if (!validateForSend(value).ok) throw new Error('Mutation document is not valid for sending');
  return transition(value, 'Dalam Pengiriman', clock);
}

export function groupQuantities(items = []) {
  const groups = new Map();
  items.forEach((item) => {
    if (!positiveNumber(item.quantity)) return;
    const label = item.unit === 'Lainnya' ? String(item.customUnit || '').trim() : item.unit;
    if (!label) return;
    const unit = item.unit === 'Lainnya' ? `custom:${label.toLowerCase()}` : item.unit;
    const current = groups.get(unit) || { unit, label, quantity: 0 };
    current.quantity = Number((current.quantity + item.quantity).toFixed(6));
    groups.set(unit, current);
  });
  return [...groups.values()];
}
