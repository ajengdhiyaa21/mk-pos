import { isDocumentShape, MUTATION_SCHEMA_VERSION, normalizeDocument, validatePersistedCollection } from './mutation-schema.mjs';
import { createDraft as makeDraft, sendDraft as makeSent, validateDraft, validateForSend } from './mutation-domain.mjs';

export const MUTATION_STORAGE_KEY = 'mk-pos.prototype-v2.mutations';

function envelope(documents, initialized = true, usedNumbers = []) {
  return { schemaVersion: MUTATION_SCHEMA_VERSION, initialized, numbering: { usedNumbers }, documents };
}

function parse(storage) {
  let raw;
  try { raw = storage?.getItem(MUTATION_STORAGE_KEY); } catch { return { ok: false, error: 'Storage browser tidak tersedia.' }; }
  if (raw === null || raw === undefined) return { ok: true, data: envelope([], false) };
  try {
    const data = JSON.parse(raw);
    const usedNumbers = data.numbering?.usedNumbers;
    if (data.schemaVersion !== MUTATION_SCHEMA_VERSION || typeof data.initialized !== 'boolean' || !Array.isArray(usedNumbers) || new Set(usedNumbers).size !== usedNumbers.length || usedNumbers.some((number) => typeof number !== 'string' || !/^MUT-[A-Z0-9]+-\d{6}-\d{3}$/.test(number)) || !validatePersistedCollection(data.documents)) return { ok: false, error: 'Data mutasi prototype tidak valid.' };
    return { ok: true, data };
  } catch { return { ok: false, error: 'Data mutasi prototype rusak dan tidak ditimpa otomatis.' }; }
}

function persist(storage, data) {
  try { storage.setItem(MUTATION_STORAGE_KEY, JSON.stringify(data)); return { ok: true }; }
  catch { return { ok: false, error: 'Data mutasi tidak dapat disimpan di browser ini.' }; }
}

function scoped(documents, identity) {
  if (!identity?.id || !identity.outlet || !identity.permissions?.includes('mutation-out')) return [];
  return documents.filter((document) => document.ownerOutlet === identity.outlet);
}

function actorAllowed(identity) { return Boolean(identity?.id && identity.outlet && identity.permissions?.includes('mutation-out')); }
function readAll(storage) { return parse(storage); }
function persistData(storage, data) { return persist(storage, envelope(data.documents, true, data.numbering.usedNumbers)); }
function replaceDocument(data, document) { return { ...data, documents: data.documents.map((item) => item.id === document.id ? document : item) }; }
function findOwned(data, identity, id) { return actorAllowed(identity) ? data.documents.find((document) => document.id === id && document.ownerOutlet === identity.outlet) : null; }

export function initializeSeed(storage, seedDocuments) {
  const parsed = parse(storage);
  if (!parsed.ok) return parsed;
  if (parsed.data.initialized) return { ok: true, initialized: false };
  if (!validatePersistedCollection(seedDocuments)) return { ok: false, initialized: false, error: 'Seed data mutasi prototype tidak valid.' };
  const usedNumbers = seedDocuments.map((document) => document.number);
  const result = persist(storage, envelope(seedDocuments, true, usedNumbers));
  return { ...result, initialized: result.ok };
}

export function readDocuments(storage, identity) {
  const parsed = parse(storage);
  if (!parsed.ok) return { ...parsed, documents: [] };
  return { ok: true, documents: scoped(parsed.data.documents.map(normalizeDocument), identity) };
}

export function writeDocuments(storage, documents) {
  const parsed = parse(storage);
  if (!parsed.ok) return parsed;
  if (!validatePersistedCollection(documents)) return { ok: false, error: 'Data mutasi prototype tidak valid.' };
  return persistData(storage, { ...parsed.data, documents });
}

export function resetDocuments(storage, confirm) {
  if (!confirm) return { ok: true, reset: false };
  const parsed = parse(storage);
  if (!parsed.ok) return { ...parsed, reset: false };
  const result = persist(storage, envelope([], true, parsed.data.numbering.usedNumbers));
  return { ...result, reset: result.ok };
}

export function readDocumentById(storage, identity, documentId) {
  return readDocuments(storage, identity).documents.find((document) => document.id === documentId) || null;
}

export function listDocuments(storage, identity) { return readDocuments(storage, identity); }

export function createDraft(storage, input, identity, clock) {
  if (!actorAllowed(identity)) return { ok: false, error: 'Aktor tidak memiliki akses mutasi keluar.' };
  const parsed = readAll(storage); if (!parsed.ok) return { ...parsed, ok: false };
  let document;
  try {
    const numberingHistory = [...parsed.data.documents, ...parsed.data.numbering.usedNumbers.map((number) => ({ number }))];
    document = makeDraft(input, identity, clock, numberingHistory);
  } catch (error) { return { ok: false, error: error.message }; }
  document = normalizeDocument({ ...document, items: input?.items || [], shippingNotes: input?.shippingNotes ?? '', nominal: input?.nominal ?? null });
  const candidate = { ...parsed.data, documents: [...parsed.data.documents, document], numbering: { usedNumbers: [...new Set([...parsed.data.numbering.usedNumbers, document.number])] } };
  const result = persistData(storage, candidate);
  return result.ok ? { ok: true, document } : result;
}

export function updateDraft(storage, documentId, patch, identity, clock = () => new Date().toISOString()) {
  if (!actorAllowed(identity)) return { ok: false, error: 'Aktor tidak memiliki akses mutasi keluar.' };
  const parsed = readAll(storage); if (!parsed.ok) return { ...parsed, ok: false };
  const current = findOwned(parsed.data, identity, documentId);
  if (!current || current.status !== 'Draft') return { ok: false, error: 'Draft tidak tersedia untuk diubah.' };
  const candidate = normalizeDocument({ ...current, ...patch, id: current.id, number: current.number, originOutlet: current.originOutlet, ownerOutlet: current.ownerOutlet, creator: current.creator, createdAt: current.createdAt, updatedAt: clock(), status: 'Draft' });
  const validation = validateDraft(candidate); if (!validation.ok) return { ok: false, error: 'Draft tidak valid.', errors: validation.errors };
  const result = persistData(storage, replaceDocument(parsed.data, candidate));
  return result.ok ? { ok: true, document: candidate } : result;
}

export function deleteDraft(storage, documentId, identity) {
  if (!actorAllowed(identity)) return { ok: false, error: 'Aktor tidak memiliki akses mutasi keluar.' };
  const parsed = readAll(storage); if (!parsed.ok) return { ...parsed, ok: false };
  const current = findOwned(parsed.data, identity, documentId);
  if (!current || current.status !== 'Draft') return { ok: false, error: 'Dokumen tidak dapat dihapus.' };
  const result = persistData(storage, { ...parsed.data, documents: parsed.data.documents.filter((document) => document.id !== documentId) });
  return result.ok ? { ok: true } : result;
}

export function sendDraft(storage, documentId, identity, clock = () => new Date().toISOString()) {
  if (!actorAllowed(identity)) return { ok: false, error: 'Aktor tidak memiliki akses mutasi keluar.' };
  const parsed = readAll(storage); if (!parsed.ok) return { ...parsed, ok: false };
  const current = findOwned(parsed.data, identity, documentId);
  if (!current || current.status !== 'Draft') return { ok: false, error: 'Dokumen tidak dapat dikirim.' };
  const validation = validateForSend(current); if (!validation.ok) return { ok: false, error: 'Dokumen belum memenuhi validasi pengiriman.', errors: validation.errors };
  const sent = makeSent(current, identity, clock);
  const result = persistData(storage, replaceDocument(parsed.data, sent));
  return result.ok ? { ok: true, document: sent } : result;
}

export function directSend(storage, input, identity, clock = () => new Date().toISOString()) {
  if (!actorAllowed(identity)) return { ok: false, error: 'Aktor tidak memiliki akses mutasi keluar.' };
  const parsed = readAll(storage); if (!parsed.ok) return { ...parsed, ok: false };
  if (input?.documentId) {
    const existing = findOwned(parsed.data, identity, input.documentId);
    if (existing?.status === 'Dalam Pengiriman') return { ok: true, document: existing, idempotent: true };
    if (existing) return { ok: false, error: 'Identitas dokumen sudah digunakan.' };
  }
  let draft;
  try { draft = makeDraft(input, identity, clock, [...parsed.data.documents, ...parsed.data.numbering.usedNumbers.map((number) => ({ number }))]); }
  catch (error) { return { ok: false, error: error.message }; }
  const candidate = normalizeDocument({ ...draft, id: input?.documentId || draft.id, items: input?.items || [], shippingNotes: input?.shippingNotes ?? '', nominal: input?.nominal ?? null });
  const validation = validateForSend(candidate); if (!validation.ok) return { ok: false, error: 'Dokumen belum memenuhi validasi pengiriman.', errors: validation.errors };
  const sent = makeSent(candidate, identity, clock);
  const result = persistData(storage, { ...parsed.data, documents: [...parsed.data.documents, sent], numbering: { usedNumbers: [...new Set([...parsed.data.numbering.usedNumbers, sent.number])] } });
  return result.ok ? { ok: true, document: sent } : result;
}
