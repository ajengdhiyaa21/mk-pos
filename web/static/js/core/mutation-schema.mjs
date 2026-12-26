export const MUTATION_SCHEMA_VERSION = 1;
export const MUTATION_STATUSES = Object.freeze(['Draft', 'Dalam Pengiriman']);
export const CATEGORIES = Object.freeze(['Barang Dagangan', 'Aset / Barkas', 'Residu / Ex Property', 'Dus / Duplek']);
export const UNITS = Object.freeze(['pcs', 'kg', 'unit', 'ikat', 'Lainnya']);

const id = (prefix) => `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;

export function createEmptyDocument(identity, originOutlet, destinationOutlet, clock = () => new Date().toISOString()) {
  const now = clock();
  return {
    schemaVersion: MUTATION_SCHEMA_VERSION, id: id('doc'), number: null, status: 'Draft',
    originOutlet, destinationOutlet,
    creator: identity ? { id: identity.id, roles: [...(identity.roles || [])], outlet: identity.outlet, permissions: [...(identity.permissions || [])] } : null,
    ownerOutlet: originOutlet, createdAt: now, updatedAt: now, sentAt: null,
    shipmentAt: null, senderName: '', shippingNotes: '', nominal: null, items: [],
  };
}

function normalizeItem(item = {}) {
  const category = CATEGORIES.includes(item.category) ? item.category : null;
  const unit = UNITS.includes(item.unit) ? item.unit : null;
  return {
    id: item.id || id('item'), masterItemId: typeof item.masterItemId === 'string' && item.masterItemId.trim() ? item.masterItemId.trim() : null, category, name: item.name ?? '', condition: item.condition ?? '',
    quantity: item.quantity ?? null, unit, customUnit: unit === 'Lainnya' ? (item.customUnit || null) : null,
    assetNumber: category === 'Aset / Barkas' || category === 'Residu / Ex Property' ? (item.assetNumber || null) : null,
    bundleInfo: category === 'Dus / Duplek' ? (item.bundleInfo || null) : null,
  };
}

export function normalizeDocument(document = {}) {
  return {
    schemaVersion: MUTATION_SCHEMA_VERSION, id: document.id || id('doc'), number: document.number || null,
    status: MUTATION_STATUSES.includes(document.status) ? document.status : 'Draft',
    originOutlet: document.originOutlet || null, destinationOutlet: document.destinationOutlet || null,
    creator: document.creator ? { id: document.creator.id || null, roles: [...(document.creator.roles || [])], outlet: document.creator.outlet || null, permissions: [...(document.creator.permissions || [])] } : null,
    ownerOutlet: document.ownerOutlet === undefined ? (document.originOutlet || null) : (document.ownerOutlet || null),
    createdAt: document.createdAt || null, updatedAt: document.updatedAt || null, sentAt: document.sentAt || null,
    shipmentAt: document.shipmentAt ?? null, senderName: document.senderName ?? '', shippingNotes: document.shippingNotes ?? '', nominal: document.nominal === '' || document.nominal === undefined ? null : (document.nominal ?? null),
    items: Array.isArray(document.items) ? document.items.map(normalizeItem) : [],
  };
}

function validDate(value) { return typeof value === 'string' && !Number.isNaN(Date.parse(value)); }

export function isDocumentShape(document) {
  if (!document || document.schemaVersion !== MUTATION_SCHEMA_VERSION || typeof document.id !== 'string' || !document.id.trim() || !MUTATION_STATUSES.includes(document.status)) return false;
  if (!/^MUT-[A-Z0-9]+-\d{6}-\d{3}$/.test(document.number || '') || !document.originOutlet || !document.destinationOutlet || !document.ownerOutlet) return false;
  if (!document.creator || typeof document.creator.id !== 'string' || document.creator.outlet !== document.ownerOutlet || !Array.isArray(document.creator.roles) || !Array.isArray(document.creator.permissions)) return false;
  if (!validDate(document.createdAt) || !validDate(document.updatedAt) || (document.sentAt !== null && !validDate(document.sentAt))) return false;
  if ((document.status === 'Draft' && document.sentAt !== null) || (document.status === 'Dalam Pengiriman' && !document.sentAt)) return false;
  if (document.nominal !== null && (!Number.isSafeInteger(document.nominal) || document.nominal < 0)) return false;
  if (document.shipmentAt !== undefined && document.shipmentAt !== null && !validDate(document.shipmentAt)) return false;
  if (document.senderName !== undefined && typeof document.senderName !== 'string') return false;
  if (!Array.isArray(document.items)) return false;
  const ids = new Set();
  const validItems = document.items.every((item) => {
    if (!item || typeof item.id !== 'string' || !item.id.trim() || ids.has(item.id)) return false;
    if (item.masterItemId !== undefined && item.masterItemId !== null && (typeof item.masterItemId !== 'string' || !item.masterItemId.trim())) return false;
    if (item.category !== null && !CATEGORIES.includes(item.category)) return false;
    if (typeof item.name !== 'string' || (item.unit !== null && !UNITS.includes(item.unit))) return false;
    if (document.status === 'Dalam Pengiriman' && (!CATEGORIES.includes(item.category) || !item.name.trim() || !UNITS.includes(item.unit))) return false;
    if (item.quantity !== null && (typeof item.quantity !== 'number' || !Number.isFinite(item.quantity) || item.quantity <= 0 || Math.abs(item.quantity) > Number.MAX_SAFE_INTEGER)) return false;
    if (item.quantity !== null && !item.unit) return false;
    if (item.quantity !== null && ['pcs', 'unit', 'ikat'].includes(item.unit) && !Number.isSafeInteger(item.quantity)) return false;
    if (item.unit === 'Lainnya' && (typeof item.customUnit !== 'string' || !item.customUnit.trim())) return false;
    if (item.unit !== 'Lainnya' && item.customUnit !== null) return false;
    if (item.category === 'Aset / Barkas' && (typeof item.assetNumber !== 'string' || !item.assetNumber.trim())) return false;
    if (!['Aset / Barkas', 'Residu / Ex Property'].includes(item.category) && item.assetNumber !== null) return false;
    if (item.category === 'Dus / Duplek' && item.bundleInfo !== null && typeof item.bundleInfo !== 'string') return false;
    if (item.category !== 'Dus / Duplek' && item.bundleInfo !== null) return false;
    ids.add(item.id);
    return true;
  });
  if (!validItems) return false;
  const totals = new Map();
  for (const item of document.items) {
    if (item.quantity === null) continue;
    const label = item.unit === 'Lainnya' ? String(item.customUnit || '').trim() : item.unit;
    const key = item.unit === 'Lainnya' ? `custom:${label.toLowerCase()}` : item.unit;
    const total = (totals.get(key) || 0) + item.quantity;
    if (!Number.isFinite(total) || Math.abs(total) > Number.MAX_SAFE_INTEGER) return false;
    totals.set(key, total);
  }
  return true;
}

export function validatePersistedCollection(documents) {
  if (!Array.isArray(documents)) return false;
  const ids = new Set(); const numbers = new Set();
  return documents.every((document) => {
    if (!isDocumentShape(document) || ids.has(document.id) || numbers.has(document.number)) return false;
    ids.add(document.id); numbers.add(document.number); return true;
  });
}
