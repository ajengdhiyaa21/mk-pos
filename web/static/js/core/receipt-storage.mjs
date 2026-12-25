import { getIdentity } from './mock-auth.mjs';
import { approvedReceiptQuantity, applyReceiptEvent, createReceiptState, validateReceiptState } from './receipt-domain.mjs';
import { readPersistedDocumentById } from './mutation-storage.mjs';

export const RECEIPT_STORAGE_KEY = 'mk-pos.main-preserved.receipts';
const VERSION = 1;
const fail = (reason, error = reason) => ({ ok: false, reason, error });
function allowed(identity, permission = 'receiving.confirm') { const actor = getIdentity({ identityId: identity?.id }); return actor && (actor.roles.some((role) => ['Penerima', 'Admin', 'Superadmin'].includes(role)) || actor.permissions.includes(permission)) ? actor : null; }
function parse(storage) { try { const raw = storage?.getItem(RECEIPT_STORAGE_KEY); if (!raw) return { ok: true, data: { schemaVersion: VERSION, receipts: [] } }; const data = JSON.parse(raw); if (data.schemaVersion !== VERSION || !Array.isArray(data.receipts) || data.receipts.some((value) => !validateReceiptState(value))) return fail('malformed-storage', 'Data penerimaan tidak valid dan tidak ditimpa.'); return { ok: true, data }; } catch { return fail('malformed-storage', 'Data penerimaan rusak dan tidak ditimpa.'); } }
function write(storage, data) { try { storage.setItem(RECEIPT_STORAGE_KEY, JSON.stringify(data)); return { ok: true }; } catch { return fail('write-failed', 'Data penerimaan tidak dapat disimpan.'); } }
function saveEvent(storage, data, index, event) { const applied = applyReceiptEvent(data.receipts[index], event); if (!applied.ok) return applied; const next = { ...data, receipts: data.receipts.map((v, i) => i === index ? applied.state : v) }; const saved = write(storage, next); return saved.ok ? { ok: true, receipt: applied.state, idempotent: applied.idempotent } : saved; }
export function initializeReceiptStore(storage) { const parsed = parse(storage); if (!parsed.ok) return parsed; return write(storage, parsed.data); }
export function listReceipts(storage, identity) { if (!allowed(identity)) return fail('unauthorized', 'Akses penerimaan ditolak.'); const parsed = parse(storage); return parsed.ok ? { ok: true, receipts: parsed.data.receipts.filter((v) => v.destinationOutlet === allowed(identity).outlet) } : { ...parsed, receipts: [] }; }
export function readReceipt(storage, identity, receiptId) { const result = listReceipts(storage, identity); if (!result.ok) return result; const receipt = result.receipts.find((v) => v.receiptId === receiptId); return receipt ? { ok: true, receipt } : fail('not-found', 'Receipt tidak ditemukan.'); }
export function confirmInitialReceipt(storage, identity, input) {
  const actor = allowed(identity); if (!actor) return fail('unauthorized', 'Akses penerimaan ditolak.');
  if (!input?.sourceDocumentId || !input?.sourceItemId || input.destinationOutlet !== actor.outlet) return fail('invalid-source', 'Sumber mutasi atau outlet penerimaan tidak valid.');
  const source = readPersistedDocumentById(storage, input.sourceDocumentId);
  if (!source.ok) return fail(source.reason === 'malformed-storage' ? 'malformed-source' : source.reason === 'storage-unavailable' ? 'storage-unavailable' : 'not-found', 'Dokumen mutasi sumber tidak dapat diverifikasi.');
  const document = source.document; if (document.status !== 'Dalam Pengiriman') return fail('source-ineligible', 'Dokumen mutasi belum memenuhi syarat penerimaan.');
  const item = document.items.find((value) => value.id === input.sourceItemId); if (!item) return fail('not-found', 'Baris barang sumber tidak ditemukan.');
  if (document.destinationOutlet !== actor.outlet || input.destinationOutlet !== document.destinationOutlet) return fail('outlet-mismatch', 'Outlet tujuan tidak sesuai dokumen sumber.');
  if (input.shippedQuantity !== undefined && input.shippedQuantity !== item.quantity) return fail('source-mismatch', 'Jumlah sumber tidak sesuai dokumen mutasi.');
  if (input.unit !== undefined && input.unit !== item.unit) return fail('source-mismatch', 'Satuan sumber tidak sesuai dokumen mutasi.');
  const parsed = parse(storage); if (!parsed.ok) return parsed; if (parsed.data.receipts.some((v) => v.sourceDocumentId === document.id && v.sourceItemId === item.id)) return fail('duplicate', 'Penerimaan untuk baris mutasi tersebut sudah tersedia.');
  const receipt = createReceiptState({ ...input, sourceDocumentId: document.id, sourceItemId: item.id, shippedQuantity: item.quantity, unit: item.unit, originOutlet: document.originOutlet, destinationOutlet: document.destinationOutlet, itemName: item.name, category: item.category });
  const applied = applyReceiptEvent(receipt, { id: input.eventId, type: 'initial.confirmed', actualQuantity: input.actualQuantity, approvedQuantity: input.approvedQuantity || 0, holdQuantity: input.holdQuantity || 0, rejectedQuantity: input.rejectedQuantity || 0, actorId: actor.id, at: input.at || new Date().toISOString() }); if (!applied.ok) return applied;
  const saved = write(storage, { ...parsed.data, receipts: [...parsed.data.receipts, applied.state] }); return saved.ok ? { ok: true, receipt: applied.state } : saved;
}
export function confirmReceiptBatch(storage, identity, sourceDocumentId, items, batchId) {
  const actor = allowed(identity); if (!actor) return fail('unauthorized', 'Akses penerimaan ditolak.');
  if (!sourceDocumentId || !Array.isArray(items) || !items.length || typeof batchId !== 'string' || !batchId) return fail('invalid-batch', 'Batch penerimaan tidak valid.');
  const source = readPersistedDocumentById(storage, sourceDocumentId); if (!source.ok) return fail(source.reason, 'Dokumen mutasi sumber tidak dapat diverifikasi.');
  const document = source.document; if (document.status !== 'Dalam Pengiriman' || document.destinationOutlet !== actor.outlet) return fail('source-ineligible', 'Dokumen mutasi belum memenuhi syarat penerimaan.');
  const parsed = parse(storage); if (!parsed.ok) return parsed;
  const nextReceipts = [...parsed.data.receipts]; const created = [];
  for (const input of items) {
    const item = document.items.find((value) => value.id === input?.sourceItemId); if (!item) return fail('not-found', 'Baris barang sumber tidak ditemukan.');
    if (nextReceipts.some((value) => value.sourceDocumentId === document.id && value.sourceItemId === item.id)) return fail('duplicate', 'Penerimaan untuk baris mutasi tersebut sudah tersedia.');
    const receipt = createReceiptState({ receiptId: input.receiptId || `${batchId}-${item.id}`, sourceDocumentId: document.id, sourceItemId: item.id, shippedQuantity: item.quantity, unit: item.unit, originOutlet: document.originOutlet, destinationOutlet: document.destinationOutlet, itemName: item.name, category: item.category });
    const applied = applyReceiptEvent(receipt, { id: input.eventId || `${batchId}-${item.id}`, type: 'initial.confirmed', actualQuantity: input.actualQuantity, approvedQuantity: input.approvedQuantity || 0, holdQuantity: input.holdQuantity || 0, rejectedQuantity: input.rejectedQuantity || 0, actorId: actor.id, at: input.at || new Date().toISOString() });
    if (!applied.ok) return applied; created.push(applied.state); nextReceipts.push(applied.state);
  }
  const saved = write(storage, { ...parsed.data, receipts: nextReceipts }); return saved.ok ? { ok: true, receipts: created } : saved;
}
export function resolveHold(storage, identity, receiptId, quantity, eventId) { return mutateHold(storage, identity, receiptId, { id: eventId, type: 'hold.approved', quantity, actorId: identity?.id, at: new Date().toISOString() }); }
export function rejectHold(storage, identity, receiptId, quantity, reason, eventId) { if (!String(reason || '').trim()) return fail('reason-required', 'Alasan wajib diisi.'); return mutateHold(storage, identity, receiptId, { id: eventId, type: 'hold.rejected', quantity, reason, actorId: identity?.id, at: new Date().toISOString() }); }
function mutateHold(storage, identity, receiptId, event) { if (!allowed(identity)) return fail('unauthorized', 'Akses penerimaan ditolak.'); const parsed = parse(storage); if (!parsed.ok) return parsed; const index = parsed.data.receipts.findIndex((v) => v.receiptId === receiptId && v.destinationOutlet === allowed(identity).outlet); return index < 0 ? fail('not-found', 'Receipt tidak ditemukan.') : saveEvent(storage, parsed.data, index, event); }
export function receiveSubsequent(storage, identity, receiptId, quantity, approvedQuantity, holdQuantity, eventId) { const current = readReceipt(storage, identity, receiptId); if (!current.ok) return current; const shortagePart = Math.min(quantity, current.receipt.openShortageQuantity); return mutateHold(storage, identity, receiptId, { id: eventId, type: 'subsequent.received', quantity, approvedQuantity, holdQuantity, rejectedQuantity: shortagePart - approvedQuantity - holdQuantity, actorId: identity?.id, at: new Date().toISOString() }); }
export function confirmExcess(storage, identity, receiptId, quantity, eventId) { return mutateHold(storage, identity, receiptId, { id: eventId, type: 'excess.approved', quantity, actorId: identity?.id, at: new Date().toISOString() }); }
export function resolveShortage(storage, identity, receiptId, quantity, reason, eventId) { return mutateHold(storage, identity, receiptId, { id: eventId, type: 'shortage.resolved', quantity, reason, actorId: identity?.id, at: new Date().toISOString() }); }
export function correctReceipt(storage, identity, receiptId, patch, allocationState) {
  if (allocationState === undefined || allocationState === null) return fail('allocation-unknown', 'Koreksi ditolak karena status alokasi Pricing tidak diketahui.');
  if (allocationState.status !== 'none' || allocationState.quantity !== 0) return fail('allocation-protected', 'Koreksi ditolak karena receipt telah dialokasikan.');
  if (!allowed(identity, 'receiving.correct')) return fail('unauthorized', 'Permission koreksi penerimaan diperlukan.');
  const parsed = parse(storage); if (!parsed.ok) return parsed; const index = parsed.data.receipts.findIndex((v) => v.receiptId === receiptId && v.destinationOutlet === allowed(identity).outlet); if (index < 0) return fail('not-found', 'Receipt tidak ditemukan.');
  const current = parsed.data.receipts[index]; const quantities = ['actualQuantity', 'approvedQuantity', 'holdQuantity', 'rejectedQuantity']; if (Object.keys(patch || {}).some((key) => !quantities.includes(key))) return fail('invalid-correction', 'Koreksi hanya boleh mengubah quantity buckets.');
  const candidate = { ...current, ...patch, openShortageQuantity: Math.max(0, current.shippedQuantity - (patch.actualQuantity ?? current.actualQuantity)), resolvedShortageQuantity: 0, events: [...current.events, { id: `correction-${Date.now()}`, type: 'correction.applied', actorId: identity.id, at: new Date().toISOString(), patch: { ...patch } }] };
  if (!validateReceiptState(candidate) || candidate.actualQuantity < 0 || candidate.approvedQuantity + candidate.holdQuantity + candidate.rejectedQuantity !== candidate.actualQuantity) return fail('invalid-correction', 'Koreksi melanggar quantity contract.');
  const saved = write(storage, { ...parsed.data, receipts: parsed.data.receipts.map((value, i) => i === index ? candidate : value) }); return saved.ok ? { ok: true, receipt: candidate } : saved;
}
export function approvedReceiptSources(storage, identity) { const result = listReceipts(storage, identity); return result.ok ? { ok: true, sources: result.receipts.filter((v) => approvedReceiptQuantity(v) > 0).map((v) => ({ receiptId: v.receiptId, sourceDocumentId: v.sourceDocumentId, sourceItemId: v.sourceItemId, originOutlet: v.originOutlet, destinationOutlet: v.destinationOutlet, itemName: v.itemName, category: v.category, unit: v.unit, approvedQuantity: v.approvedQuantity, receivedAt: v.events.at(-1)?.at || null })) } : result; }
export function getReceiptEligibility(storage, identity, receiptId) { const result = readReceipt(storage, identity, receiptId); if (!result.ok) return result; const receipt = result.receipt; return { ok: true, receiptId, sourceDocumentId: receipt.sourceDocumentId, sourceItemId: receipt.sourceItemId, approvedQuantity: receipt.approvedQuantity, holdQuantity: receipt.holdQuantity, rejectedQuantity: receipt.rejectedQuantity, unconfirmedExcessQuantity: receipt.unconfirmedExcessQuantity, eligible: receipt.approvedQuantity > 0 && receipt.holdQuantity === 0 && receipt.rejectedQuantity === 0 && receipt.unconfirmedExcessQuantity === 0 }; }
