import test from 'node:test';
import assert from 'node:assert/strict';
import { ROUTING, resolveDestinations } from '../core/mutation-routing.mjs';
import { CATEGORIES, MUTATION_SCHEMA_VERSION, UNITS, createEmptyDocument, isDocumentShape, normalizeDocument, validatePersistedCollection } from '../core/mutation-schema.mjs';
import { createNumberAllocator, formatDocumentNumber } from '../core/mutation-numbering.mjs';
import { MUTATION_STORAGE_KEY, createDraft as repoCreateDraft, deleteDraft, directSend, initializeSeed, listDocuments, readDocumentById, resetDocuments, sendDraft, updateDraft } from '../core/mutation-storage.mjs';
import { createDraft, groupQuantities, sendDraft as domainSendDraft, transition, validateDraft, validateForSend } from '../core/mutation-domain.mjs';

const identity = { id: 'pengirim', roles: ['Pengirim'], outlet: 'MK3', permissions: ['dashboard', 'mutation-out', 'mutation-new'] };
const clock = () => '2026-12-11T09:00:00.000Z';
function storage(initial = null) {
  const values = new Map([[MUTATION_STORAGE_KEY, initial]]);
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key), value: () => values.get(MUTATION_STORAGE_KEY) };
}
function item(overrides = {}) { return { id: 'item-1', category: 'Barang Dagangan', name: 'Kardus', condition: '', quantity: 3, unit: 'pcs', customUnit: null, assetNumber: null, bundleInfo: null, ...overrides }; }
function document(overrides = {}) { return normalizeDocument({ schemaVersion: 1, id: 'doc-1', number: 'MUT-MK3-261211-001', status: 'Draft', originOutlet: 'MK3', destinationOutlet: 'MK2', creator: identity, ownerOutlet: 'MK3', createdAt: clock(), updatedAt: clock(), sentAt: null, shipmentAt: clock(), senderName: 'Sari', shippingNotes: '', nominal: null, items: [item()], ...overrides }); }

test('routing is centralized and denies unsupported origins', () => {
  assert.deepEqual(ROUTING, { MK1: ['MK2'], MK3: ['MK2'], MKM4: ['MK2'], MKM6: ['MK5'], MK7: ['MK5'], MKM1: ['MK5'], MKM2: ['MK5'] });
  assert.deepEqual(resolveDestinations('MK3'), ['MK2']);
  assert.deepEqual(resolveDestinations('MK2'), []);
  assert.deepEqual(resolveDestinations('UNKNOWN'), []);
});

test('schema separates stable ID and number and preserves empty nominal', () => {
  const value = createEmptyDocument(identity, 'MK3', 'MK2', clock);
  assert.equal(value.schemaVersion, MUTATION_SCHEMA_VERSION);
  assert.match(value.id, /^doc-/);
  assert.equal(value.number, null);
  assert.equal(value.nominal, null);
  assert.deepEqual(value.items, []);
  assert.deepEqual(CATEGORIES.length, 4);
  assert.deepEqual(UNITS, ['pcs', 'kg', 'unit', 'ikat', 'Lainnya']);
  assert.equal(formatDocumentNumber('MK3', '2026-12-11', 1), 'MUT-MK3-261211-001');
});

test('nominal accepts null, zero, safe positive integer and rejects unsafe or fractional values', () => {
  for (const value of [null, 0, 1, Number.MAX_SAFE_INTEGER]) assert.equal(validateForSend(document({ nominal: value })).ok, true, String(value));
  for (const value of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, NaN, Infinity, '1000']) assert.equal(validateForSend(document({ nominal: value })).ok, false, String(value));
  assert.equal(normalizeDocument(document({ nominal: '' })).nominal, null);
  assert.equal(normalizeDocument(document({ nominal: 1001 })).nominal, 1001);
});

test('draft validation permits incomplete items but preserves valid scope and routing', () => {
  assert.equal(validateDraft(document({ items: [] })).ok, true);
  assert.equal(validateDraft(document({ ownerOutlet: 'MK1' })).ok, false);
  assert.equal(validateDraft(document({ destinationOutlet: 'MK5' })).ok, false);
  assert.equal(validateDraft(document({ creator: { ...identity, outlet: 'MK1' } })).ok, false);
});

test('submission validation preserves quantity rules separately from nominal', () => {
  assert.equal(validateForSend(document({ items: [item({ unit: 'kg', quantity: 1.25 })], nominal: 0 })).ok, true);
  assert.equal(validateForSend(document({ items: [item({ unit: 'pcs', quantity: 1.5 })] })).ok, false);
  assert.equal(validateForSend(document({ items: [item({ quantity: 0 })] })).ok, false);
  assert.equal(validateForSend(document({ items: [item({ category: 'Aset / Barkas', assetNumber: null })] })).ok, false);
  assert.equal(validateForSend(document({ items: [item({ unit: 'Lainnya', customUnit: null })] })).ok, false);
});

test('submission validation rejects unsafe quantities while preserving decimal units', () => {
  assert.equal(validateForSend(document({ items: [item({ quantity: Number.MAX_SAFE_INTEGER })] })).ok, true);
  assert.equal(validateForSend(document({ items: [item({ quantity: Number.MAX_SAFE_INTEGER + 1 })] })).ok, false);
  assert.equal(validateForSend(document({ items: [item({ unit: 'kg', quantity: Number.MAX_SAFE_INTEGER + 1 })] })).ok, false);
  assert.equal(validateForSend(document({ items: [item({ unit: 'kg', quantity: 1.5 })] })).ok, true);
});

test('draft validation rejects supplied invalid quantities but permits missing quantity', () => {
  assert.equal(validateDraft(document({ items: [item({ quantity: null })] })).ok, true);
  assert.equal(validateDraft(document({ items: [item({ quantity: 0 })] })).ok, false);
  assert.equal(validateDraft(document({ items: [item({ quantity: -1 })] })).ok, false);
  assert.equal(validateDraft(document({ items: [item({ quantity: Number.MAX_SAFE_INTEGER + 1 })] })).ok, false);
  assert.equal(validateDraft(document({ items: [item({ unit: 'kg', quantity: 1.5 })] })).ok, true);
});

test('persisted schema rejects unsafe quantity and aggregate overflow', () => {
  assert.equal(isDocumentShape(document({ items: [item({ quantity: Number.MAX_SAFE_INTEGER + 1 })] })), false);
  assert.equal(validatePersistedCollection([document({ items: [item({ quantity: Number.MAX_SAFE_INTEGER }), item({ id: 'item-2', quantity: 1 })] })]), false);
  assert.equal(isDocumentShape(document({ items: [item({ quantity: null })] })), true);
});

test('draft repository rejects unsafe and aggregate quantities without persistence', () => {
  const store = storage();
  const seeded = initializeSeed(store, []);
  assert.equal(seeded.ok, true);
  const unsafe = repoCreateDraft(store, { destinationOutlet: 'MK2', items: [item({ quantity: Number.MAX_SAFE_INTEGER + 1 })] }, identity, clock);
  assert.equal(unsafe.ok, false);
  const overflow = repoCreateDraft(store, { destinationOutlet: 'MK2', items: [item({ quantity: Number.MAX_SAFE_INTEGER }), item({ id: 'item-2', quantity: 1 })] }, identity, clock);
  assert.equal(overflow.ok, false);
  assert.equal(listDocuments(store, identity).documents.length, 0);
});

test('normalization clears irrelevant conditional fields without repairing persisted schema', () => {
  const value = normalizeDocument(document({ items: [item({ assetNumber: 'AST-1', bundleInfo: '1 kg = 3 ikat' })] }));
  assert.equal(value.items[0].assetNumber, null);
  assert.equal(value.items[0].bundleInfo, null);
  assert.equal(normalizeDocument(document({ status: 'Tampered' })).status, 'Draft');
});

test('quantities group only compatible units and preserve decimals', () => {
  assert.deepEqual(groupQuantities([item(), item({ id: 'item-2', unit: 'kg', quantity: 1.5 }), item({ id: 'item-3', unit: 'Lainnya', customUnit: 'ikat', quantity: 2 })]), [
    { unit: 'pcs', label: 'pcs', quantity: 3 }, { unit: 'kg', label: 'kg', quantity: 1.5 }, { unit: 'custom:ikat', label: 'ikat', quantity: 2 },
  ]);
});

test('lifecycle allows Draft to Dalam Pengiriman only', () => {
  const sent = transition(document(), 'Dalam Pengiriman', clock);
  assert.equal(sent.status, 'Dalam Pengiriman');
  assert.equal(sent.sentAt, clock());
  assert.throws(() => transition(sent, 'Draft', clock), /Invalid mutation transition/);
});

test('numbering scopes by outlet/date and reserves used numbers', () => {
  const allocator = createNumberAllocator([{ number: 'MUT-MK3-261211-001' }, { number: 'MUT-MK1-261211-001' }]);
  assert.equal(allocator.next('MK3', '2026-12-11'), 'MUT-MK3-261211-002');
  allocator.markUsed('MUT-MK3-261211-003');
  assert.equal(allocator.next('MK3', '2026-12-11'), 'MUT-MK3-261211-004');
});

test('repository envelope seeds once and reset preserves numbering history', () => {
  const store = storage();
  const seed = document({ id: 'seed-1' });
  assert.equal(initializeSeed(store, [seed]).initialized, true);
  assert.equal(initializeSeed(store, [document({ id: 'seed-2' })]).initialized, false);
  assert.equal(resetDocuments(store, false).reset, false);
  assert.equal(resetDocuments(store, true).reset, true);
  const envelope = JSON.parse(store.value());
  assert.equal(envelope.schemaVersion, 1);
  assert.equal(envelope.initialized, true);
  assert.deepEqual(envelope.documents, []);
  assert.deepEqual(envelope.numbering.usedNumbers, [seed.number]);
  assert.equal(initializeSeed(store, [seed]).initialized, false);
});

test('repository rejects malformed storage without overwriting it', () => {
  const store = storage('{bad');
  const result = listDocuments(store, identity);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'malformed-storage');
  assert.equal(store.value(), '{bad');
});

test('repository rejects unknown persisted status without repairing storage', () => {
  const invalid = { ...document(), status: 'Unknown' };
  const raw = JSON.stringify({ schemaVersion: 1, initialized: true, numbering: { usedNumbers: [] }, documents: [invalid] });
  const store = storage(raw);
  const result = listDocuments(store, identity);
  assert.equal(result.reason, 'malformed-storage');
  assert.equal(store.value(), raw);
});

test('repository rejects invalid numbering metadata without repairing storage', () => {
  const raw = JSON.stringify({ schemaVersion: 1, initialized: true, numbering: { usedNumbers: ['not-a-number'] }, documents: [] });
  const store = storage(raw);
  const result = listDocuments(store, identity);
  assert.equal(result.reason, 'malformed-storage');
  assert.equal(store.value(), raw);
});

test('repository rejects invalid and colliding seed data without partial initialization', () => {
  const invalidStore = storage();
  const invalid = initializeSeed(invalidStore, [{ ...document(), status: 'Unknown' }]);
  assert.equal(invalid.reason, 'invalid-input');
  assert.equal(invalidStore.value(), null);
  const collisionStore = storage();
  const collision = initializeSeed(collisionStore, [document({ id: 'seed-1' }), document({ id: 'seed-2' })]);
  assert.equal(collision.reason, 'invalid-input');
  assert.equal(collisionStore.value(), null);
});

test('repository enforces permission and assigned outlet scope', () => {
  const store = storage();
  const created = repoCreateDraft(store, { destinationOutlet: 'MK2' }, identity, clock);
  assert.equal(created.ok, true);
  assert.equal(listDocuments(store, { ...identity, outlet: 'MK7' }).reason, 'unauthorized');
  assert.equal(updateDraft(store, created.document.id, { shippingNotes: 'x' }, { ...identity, outlet: 'MK7' }).ok, false);
  assert.equal(readDocumentById(store, { ...identity, outlet: 'MK7' }, created.document.id).reason, 'unauthorized');
  assert.equal(readDocumentById(store, identity, 'missing').reason, 'not-found');
  assert.equal(deleteDraft(store, created.document.id, { ...identity, permissions: [] }).ok, false);
});

test('repository lifecycle preserves number and blocks sent mutations', () => {
  const store = storage();
  const created = repoCreateDraft(store, { destinationOutlet: 'MK2' }, identity, clock).document;
  const updated = updateDraft(store, created.id, { items: [item()], shipmentAt: clock(), senderName: 'Sari' }, identity, clock);
  assert.equal(updated.ok, true);
  assert.equal(updated.document.number, created.number);
  assert.equal(sendDraft(store, created.id, identity, clock).ok, true);
  assert.equal(sendDraft(store, created.id, identity, clock).ok, false);
  assert.equal(deleteDraft(store, created.id, identity).ok, false);
  assert.equal(updateDraft(store, created.id, { shippingNotes: 'late' }, identity, clock).ok, false);
});

test('direct send is idempotent for stable retry identity and does not duplicate number', () => {
  const store = storage();
  const input = { documentId: 'retry-doc', destinationOutlet: 'MK2', shipmentAt: clock(), senderName: 'Sari', items: [item()] };
  const first = directSend(store, input, identity, clock);
  const retry = directSend(store, input, identity, clock);
  assert.equal(first.ok, true);
  assert.equal(retry.ok, true);
  assert.equal(retry.idempotent, true);
  assert.equal(listDocuments(store, identity).documents.length, 1);
  assert.equal(directSend(store, { documentId: 'retry-doc', destinationOutlet: 'MK2', items: [item()] }, { ...identity, outlet: 'MK7' }, clock).ok, false);
});

test('direct send rejects conflicting same-ID payloads without changing persisted document', () => {
  const store = storage();
  const input = { documentId: 'conflict-doc', destinationOutlet: 'MK2', shipmentAt: clock(), senderName: 'Sari', items: [item()], nominal: 100, shippingNotes: 'Initial' };
  const first = directSend(store, input, identity, clock);
  const before = store.value();
  const conflicts = [
    { ...input, items: [item({ quantity: 99 })] },
    { ...input, nominal: 999 },
    { ...input, items: [item({ name: 'Changed' })] },
    { ...input, items: [item({ condition: 'Changed' })] },
    { ...input, destinationOutlet: 'MK2', shippingNotes: 'Changed' },
    { ...input, senderName: 'Budi' },
    { ...input, shipmentAt: '2026-12-12T09:00:00.000Z' },
  ];
  assert.equal(first.ok, true);
  for (const conflict of conflicts) {
    const result = directSend(store, conflict, identity, clock);
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'duplicate');
    assert.equal(result.idempotent, undefined);
    assert.equal(store.value(), before);
  }
});

test('direct send rejects invalid and unauthorized same-ID retries before idempotency', () => {
  const store = storage();
  const input = { documentId: 'guarded-doc', destinationOutlet: 'MK2', shipmentAt: clock(), senderName: 'Sari', items: [item()] };
  assert.equal(directSend(store, input, identity, clock).ok, true);
  assert.equal(directSend(store, { ...input, items: [item({ quantity: 0 })] }, identity, clock).reason, 'invalid-input');
  assert.equal(directSend(store, input, { ...identity, permissions: [] }, clock).reason, 'unauthorized');
});

test('failed writes do not report success', () => {
  const store = storage();
  store.setItem = () => { throw new Error('quota'); };
  assert.equal(repoCreateDraft(store, { destinationOutlet: 'MK2' }, identity, clock).ok, false);
});
