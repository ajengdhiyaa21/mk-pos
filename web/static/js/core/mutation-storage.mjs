import { getIdentity } from './mock-auth.mjs';
import { isDocumentShape, MUTATION_SCHEMA_VERSION, normalizeDocument, validatePersistedCollection } from './mutation-schema.mjs';
import { createDraft as makeDraft, sendDraft as makeSent, validateDraft, validateForSend } from './mutation-domain.mjs';
import { resolveReference, recordProposalSource, createPendingOperation, proposalSourceKey } from './master-items.mjs';

export const MUTATION_STORAGE_KEY = 'mk-pos.main-preserved.mutations';
const NUMBER_PATTERN = /^MUT-[A-Z0-9]+-\d{6}-\d{3}$/;

function envelope(documents, initialized = true, usedNumbers = []) { return { schemaVersion: MUTATION_SCHEMA_VERSION, initialized, numbering: { usedNumbers }, documents }; }
function trusted(identity) {
  const resolved = getIdentity({ identityId: identity?.id });
  return resolved && identity?.outlet === resolved.outlet && identity?.permissions?.includes('mutation-out') && resolved.permissions.includes('mutation-out') ? resolved : null;
}
function parse(storage) {
  let raw;
  try { raw = storage?.getItem(MUTATION_STORAGE_KEY); } catch { return { ok: false, reason: 'storage-unavailable', error: 'Storage browser tidak tersedia.' }; }
  if (raw === null || raw === undefined) return { ok: true, data: envelope([], false) };
  try {
    const data = JSON.parse(raw); const used = data.numbering?.usedNumbers;
    if (data.schemaVersion !== MUTATION_SCHEMA_VERSION || typeof data.initialized !== 'boolean' || !Array.isArray(used) || new Set(used).size !== used.length || used.some((number) => typeof number !== 'string' || !NUMBER_PATTERN.test(number)) || !validatePersistedCollection(data.documents)) return { ok: false, reason: 'malformed-storage', error: 'Data mutasi prototype tidak valid.' };
    return { ok: true, data };
  } catch { return { ok: false, reason: 'malformed-storage', error: 'Data mutasi prototype rusak dan tidak ditimpa otomatis.' }; }
}
function persist(storage, data) { try { storage.setItem(MUTATION_STORAGE_KEY, JSON.stringify(data)); return { ok: true }; } catch { return { ok: false, reason: 'write-failed', error: 'Data mutasi tidak dapat disimpan di browser ini.' }; } }
function persistData(storage, data) { return persist(storage, envelope(data.documents, true, data.numbering.usedNumbers)); }
function scoped(data, identity) { const actor = trusted(identity); return actor ? data.documents.filter((document) => document.ownerOutlet === actor.outlet) : []; }
function actorAllowed(identity) { return Boolean(trusted(identity)); }
function owned(data, identity, documentId) { const actor = trusted(identity); return actor ? data.documents.find((document) => document.id === documentId && document.ownerOutlet === actor.outlet) : null; }
function fail(reason, error) { return { ok: false, reason, error }; }
function retryFingerprint(document) {
  return JSON.stringify({
    originOutlet: document.originOutlet,
    destinationOutlet: document.destinationOutlet,
    shippingNotes: document.shippingNotes,
    nominal: document.nominal,
    shipmentAt: document.shipmentAt,
    senderName: document.senderName,
    items: document.items.map((item) => ({ id: item.id, masterItemId: item.masterItemId, category: item.category, name: item.name, condition: item.condition, quantity: item.quantity, unit: item.unit, customUnit: item.customUnit, assetNumber: item.assetNumber, bundleInfo: item.bundleInfo })),
  });
}

function canonicalItems(storage, actor, items, strict = true) {
  const warnings = [];
  const result = items.map((item) => {
    if (!item.masterItemId) return { ...item, masterItemId: null };
    const reference = resolveReference(storage, actor, item.masterItemId);
    if (!reference.ok) { if (strict) return reference; warnings.push(reference.reason); return { ...item }; }
    return { ...item, masterItemId: reference.item.id, name: reference.item.name, category: reference.item.category };
  });
  const failed = result.find((value) => value?.ok === false);
  return failed || { ok: true, items: result, warnings };
}
function proposalForPersisted(storage, document) {
  const recovery = [];
  for (const item of document.items) {
    if (item.masterItemId) continue;
    const source = { sourceDocumentId: document.id, sourceItemId: item.id, sourceOutlet: document.originOutlet, originalName: item.name, categoryId: ({ 'Barang Dagangan': 'cat-dagang', 'Dus / Duplek': 'cat-dus', 'Aset / Barkas': 'cat-aset', 'Residu / Ex Property': 'cat-residu' })[item.category], quantity: item.quantity, unit: item.unit };
    const saved = recordProposalSource(storage, source);
    if (!saved.ok) { const pending = createPendingOperation(storage, { operationId: `proposal:${proposalSourceKey(source)}`, operation: 'proposal.create', sourceKey: proposalSourceKey(source) }); recovery.push({ sourceKey: proposalSourceKey(source), reason: saved.reason, pending: pending.ok }); }
  }
  return recovery.length ? { state: 'recovery-required', sources: recovery } : { state: 'complete' };
}
export function reconcileSentManualProposals(storage, identity, documentId) {
  if (!actorAllowed(identity)) return fail('unauthorized', 'Aktor tidak memiliki akses mutasi keluar.');
  if (!String(documentId || '').trim()) return fail('invalid-input', 'Dokumen rekonsiliasi wajib ditentukan.');
  const result = readDocumentById(storage, identity, documentId); if (!result.ok) return result;
  if (result.document.status !== 'Dalam Pengiriman') return { ok: true, state: 'not-eligible', document: result.document };
  return { ok: true, state: proposalForPersisted(storage, result.document).state, document: result.document };
}

export function initializeSeed(storage, seedDocuments) {
  const parsed = parse(storage); if (!parsed.ok) return parsed;
  if (parsed.data.initialized) return { ok: true, initialized: false };
  if (!validatePersistedCollection(seedDocuments)) return fail('invalid-input', 'Seed data mutasi prototype tidak valid.');
  const numbers = seedDocuments.map((document) => document.number);
  if (new Set(numbers).size !== numbers.length) return fail('invalid-input', 'Seed numbering collision.');
  const result = persist(storage, envelope(seedDocuments, true, numbers)); return { ...result, initialized: result.ok };
}

export function listDocuments(storage, identity) { const parsed = parse(storage); if (!parsed.ok) return { ...parsed, documents: [] }; if (!trusted(identity)) return fail('unauthorized', 'Akses mutasi keluar tidak diizinkan.'); return { ok: true, documents: scoped(parsed.data, identity) }; }
export function readDocuments(storage, identity) { return listDocuments(storage, identity); }
export function readDocumentById(storage, identity, documentId) { const result = listDocuments(storage, identity); if (!result.ok) return result; const document = result.documents.find((value) => value.id === documentId); return document ? { ok: true, document } : fail('not-found', 'Dokumen mutasi tidak ditemukan.'); }
export function readPersistedDocumentById(storage, documentId) { const parsed = parse(storage); if (!parsed.ok) return parsed; const document = parsed.data.documents.find((value) => value.id === documentId); return document ? { ok: true, document } : fail('not-found', 'Dokumen mutasi tidak ditemukan.'); }
function incomingActor(identity) { const actor = getIdentity({ identityId: identity?.id }); return actor && actor.outlet === identity?.outlet && actor.active && (actor.permissions.includes('mutation-in') || actor.roles.some((role) => ['Admin', 'Superadmin'].includes(role))) ? actor : null; }
export function listIncomingDocuments(storage, identity) { const actor = incomingActor(identity); if (!actor) return fail('unauthorized', 'Akses mutasi masuk tidak diizinkan.'); const parsed = parse(storage); if (!parsed.ok) return { ...parsed, documents: [] }; return { ok: true, documents: parsed.data.documents.filter((document) => ['Dalam Pengiriman', 'Dalam Penerimaan'].includes(document.status) && document.destinationOutlet === actor.outlet) }; }
export function readIncomingDocumentById(storage, identity, documentId) { const result = listIncomingDocuments(storage, identity); if (!result.ok) return result; const document = result.documents.find((value) => value.id === documentId); return document ? { ok: true, document } : fail('not-found', 'Dokumen mutasi masuk tidak ditemukan.'); }
export function updateReceivingStatus(storage, identity, documentId, status) { const actor = incomingActor(identity); if (!actor) return fail('unauthorized', 'Akses mutasi masuk tidak diizinkan.'); if (!['Dalam Pengiriman', 'Dalam Penerimaan', 'Selesai'].includes(status)) return fail('invalid-status', 'Status penerimaan tidak valid.'); const parsed = parse(storage); if (!parsed.ok) return parsed; const index = parsed.data.documents.findIndex((document) => document.id === documentId && document.destinationOutlet === actor.outlet); if (index < 0) return fail('not-found', 'Dokumen mutasi masuk tidak ditemukan.'); const current = parsed.data.documents[index]; if (current.status === status) return { ok: true, document: current, idempotent: true }; if (!((current.status === 'Dalam Pengiriman' && status === 'Dalam Penerimaan') || (current.status === 'Dalam Penerimaan' && status === 'Selesai'))) return fail('invalid-transition', 'Perubahan status penerimaan tidak diizinkan.'); const document = { ...current, status, updatedAt: new Date().toISOString() }; const saved = persistData(storage, { ...parsed.data, documents: parsed.data.documents.map((value, i) => i === index ? document : value) }); return saved.ok ? { ok: true, document } : saved; }
export function writeDocuments(storage, documents) { const parsed = parse(storage); if (!parsed.ok) return parsed; if (!validatePersistedCollection(documents)) return fail('invalid-input', 'Data mutasi prototype tidak valid.'); return persistData(storage, { ...parsed.data, documents }); }
export function resetDocuments(storage, confirm) { if (!confirm) return { ok: true, reset: false }; const parsed = parse(storage); if (!parsed.ok) return { ...parsed, reset: false }; const result = persist(storage, envelope([], true, parsed.data.numbering.usedNumbers)); return { ...result, reset: result.ok }; }

export function createDraft(storage, input, identity, clock) {
  if (!actorAllowed(identity)) return fail('unauthorized', 'Aktor tidak memiliki akses mutasi keluar.');
  const parsed = parse(storage); if (!parsed.ok) return parsed;
  try {
    const refs = canonicalItems(storage, trusted(identity), input?.items || [], false); const document = normalizeDocument({ ...makeDraft(input, trusted(identity), clock, [...parsed.data.documents, ...parsed.data.numbering.usedNumbers.map((number) => ({ number }))]), items: refs.ok ? refs.items : input?.items || [], shipmentAt: input?.shipmentAt ?? null, senderName: input?.senderName ?? '', shippingNotes: input?.shippingNotes ?? '', nominal: input?.nominal ?? null });
    const validation = validateDraft(document); if (!validation.ok) return { ...fail('invalid-input', 'Draft tidak valid.'), errors: validation.errors };
    const result = persistData(storage, { ...parsed.data, documents: [...parsed.data.documents, document], numbering: { usedNumbers: [...new Set([...parsed.data.numbering.usedNumbers, document.number])] } });
    return result.ok ? { ok: true, document } : result;
  } catch (error) { return fail('invalid-input', error.message); }
}

export function updateDraft(storage, documentId, patch, identity, clock = () => new Date().toISOString()) {
  if (!actorAllowed(identity)) return fail('unauthorized', 'Aktor tidak memiliki akses mutasi keluar.'); const parsed = parse(storage); if (!parsed.ok) return parsed;
  const current = owned(parsed.data, identity, documentId); if (!current) return fail('not-found', 'Draft mutasi tidak ditemukan.'); if (current.status !== 'Draft') return fail('invalid-transition', 'Dokumen tidak dapat diubah.');
  const refs = canonicalItems(storage, trusted(identity), patch.items || current.items, false); const candidate = normalizeDocument({ ...current, ...patch, items: refs.ok ? refs.items : patch.items || current.items, id: current.id, number: current.number, originOutlet: current.originOutlet, ownerOutlet: current.ownerOutlet, creator: current.creator, createdAt: current.createdAt, updatedAt: clock(), status: 'Draft' }); const validation = validateDraft(candidate); if (!validation.ok) return { ...fail('invalid-input', 'Draft tidak valid.'), errors: validation.errors };
  const result = persistData(storage, { ...parsed.data, documents: parsed.data.documents.map((value) => value.id === documentId ? candidate : value) }); return result.ok ? { ok: true, document: candidate } : result;
}

export function deleteDraft(storage, documentId, identity) {
  if (!actorAllowed(identity)) return fail('unauthorized', 'Aktor tidak memiliki akses mutasi keluar.'); const parsed = parse(storage); if (!parsed.ok) return parsed; const current = owned(parsed.data, identity, documentId); if (!current) return fail('not-found', 'Dokumen mutasi tidak ditemukan.'); if (current.status !== 'Draft') return fail('invalid-transition', 'Dokumen tidak dapat dihapus.');
  const result = persistData(storage, { ...parsed.data, documents: parsed.data.documents.filter((value) => value.id !== documentId) }); return result.ok ? { ok: true } : result;
}

export function sendDraft(storage, documentId, identity, clock = () => new Date().toISOString()) {
  if (!actorAllowed(identity)) return fail('unauthorized', 'Aktor tidak memiliki akses mutasi keluar.'); const parsed = parse(storage); if (!parsed.ok) return parsed; const current = owned(parsed.data, identity, documentId); if (!current) return fail('not-found', 'Dokumen mutasi tidak ditemukan.'); if (current.status !== 'Draft') return fail('invalid-transition', 'Dokumen sudah terkirim.'); const validation = validateForSend(current); if (!validation.ok) return { ...fail('invalid-input', 'Dokumen belum memenuhi validasi pengiriman.'), errors: validation.errors };
  const refs = canonicalItems(storage, trusted(identity), current.items, true); if (!refs.ok) return refs; const sent = makeSent({ ...current, items: refs.items }, trusted(identity), clock); const result = persistData(storage, { ...parsed.data, documents: parsed.data.documents.map((value) => value.id === documentId ? sent : value) }); return result.ok ? { ok: true, document: sent, proposalRecovery: proposalForPersisted(storage, sent) } : result;
}

export function directSend(storage, input, identity, clock = () => new Date().toISOString()) {
  if (!actorAllowed(identity)) return fail('unauthorized', 'Aktor tidak memiliki akses mutasi keluar.'); const parsed = parse(storage); if (!parsed.ok) return parsed;
  try {
  const draft = makeDraft(input, trusted(identity), clock, [...parsed.data.documents, ...parsed.data.numbering.usedNumbers.map((number) => ({ number }))]); const refs = canonicalItems(storage, trusted(identity), input?.items || [], true); if (!refs.ok) return refs; const candidate = normalizeDocument({ ...draft, id: input?.documentId || draft.id, items: refs.items, shipmentAt: input?.shipmentAt ?? null, senderName: input?.senderName ?? '', shippingNotes: input?.shippingNotes ?? '', nominal: input?.nominal ?? null }); const validation = validateForSend(candidate); if (!validation.ok) return { ...fail('invalid-input', 'Dokumen belum memenuhi validasi pengiriman.'), errors: validation.errors };
    if (input?.documentId) { const existing = owned(parsed.data, identity, input.documentId); if (existing?.status === 'Dalam Pengiriman') return retryFingerprint(existing) === retryFingerprint(candidate) ? { ok: true, document: existing, idempotent: true } : fail('duplicate', 'Identitas dokumen sudah digunakan dengan data berbeda.'); if (existing) return fail('duplicate', 'Identitas dokumen sudah digunakan.'); }
    const sent = makeSent(candidate, trusted(identity), clock); const result = persistData(storage, { ...parsed.data, documents: [...parsed.data.documents, sent], numbering: { usedNumbers: [...new Set([...parsed.data.numbering.usedNumbers, sent.number])] } }); return result.ok ? { ok: true, document: sent, proposalRecovery: proposalForPersisted(storage, sent) } : result;
  } catch (error) { return fail('invalid-input', error.message); }
}
