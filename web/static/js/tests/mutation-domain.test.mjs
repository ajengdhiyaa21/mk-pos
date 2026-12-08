import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ROUTING,
  resolveDestinations,
} from '../core/mutation-routing.mjs';
import {
  MUTATION_SCHEMA_VERSION,
  createEmptyDocument,
  normalizeDocument,
} from '../core/mutation-schema.mjs';
import {
  createNumberAllocator,
  formatDocumentNumber,
} from '../core/mutation-numbering.mjs';
import {
  createDraft as createDraftRepository,
  deleteDraft,
  directSend,
  initializeSeed,
  listDocuments,
  readDocuments,
  sendDraft as sendDraftRepository,
  resetDocuments,
  updateDraft,
  writeDocuments,
} from '../core/mutation-storage.mjs';
import {
  createDraft,
  groupQuantities,
  sendDraft,
  transition,
  validateDraft,
  validateForSend,
} from '../core/mutation-domain.mjs';

const identity = { id: 'pengirim', roles: ['Pengirim'], outlet: 'MK3', permissions: ['mutation-out', 'mutation-new'] };
const clock = () => '2026-12-08T09:00:00.000Z';

function storage(initial) {
  const values = new Map([['mk-pos.prototype-v2.mutations', initial ?? null]]);
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, next) => { values.set(key, next); },
    removeItem: (key) => { values.delete(key); },
    value: () => values.get('mk-pos.prototype-v2.mutations'),
  };
}

function validItem(overrides = {}) {
  return {
    id: 'item-1', category: 'Barang Dagangan', name: 'Kardus', condition: '',
    quantity: 3, unit: 'pcs', customUnit: null, assetNumber: null, bundleInfo: null,
    ...overrides,
  };
}

function validDocument(overrides = {}) {
  return normalizeDocument({
    schemaVersion: MUTATION_SCHEMA_VERSION, id: 'doc-1', number: 'MUT-MK3-261208-001',
    status: 'Draft', originOutlet: 'MK3', destinationOutlet: 'MK2',
    creator: identity, ownerOutlet: 'MK3', createdAt: clock(), updatedAt: clock(), sentAt: null,
    shippingNotes: '', nominal: null, items: [validItem()], ...overrides,
  });
}

test('temporary routing accepts approved origins and rejects unsupported origins', () => {
  assert.deepEqual(ROUTING, { MK1: ['MK2'], MK3: ['MK2'], MKM4: ['MK2'], MKM6: ['MK5'], MK7: ['MK5'], MKM1: ['MK5'], MKM2: ['MK5'] });
  assert.deepEqual(resolveDestinations('MK3'), ['MK2']);
  assert.deepEqual(resolveDestinations('MK2'), []);
  assert.deepEqual(resolveDestinations('UNKNOWN'), []);
});

test('document schema separates stable internal ID and display number', () => {
  const doc = createEmptyDocument(identity, 'MK2', 'MK3', clock);
  assert.equal(doc.schemaVersion, 1);
  assert.match(doc.id, /^doc-/);
  assert.equal(doc.number, null);
  assert.equal(doc.status, 'Draft');
  assert.equal(doc.nominal, null);
  assert.deepEqual(doc.items, []);
  assert.equal(formatDocumentNumber('MK3', '2026-12-08', 1), 'MUT-MK3-261208-001');
});

test('draft creation allocates a stable number and send enforces scope and submission rules', () => {
  const draft = createDraft({ destinationOutlet: 'MK2' }, identity, clock, []);
  assert.match(draft.number, /^MUT-MK3-261208-001$/);
  assert.notEqual(draft.id, draft.number);
  draft.items = [validItem()];
  const sent = sendDraft(draft, identity, clock);
  assert.equal(sent.status, 'Dalam Pengiriman');
  assert.throws(() => sendDraft(draft, { ...identity, outlet: 'MK1' }, clock), /scope/);
});

test('number allocator increments by origin and date and does not reuse deleted sequence', () => {
  const allocator = createNumberAllocator([
    { number: 'MUT-MK3-261208-001', originOutlet: 'MK3', createdAt: clock() },
    { number: 'MUT-MK1-261208-001', originOutlet: 'MK1', createdAt: clock() },
  ]);
  assert.equal(allocator.next('MK3', '2026-12-08'), 'MUT-MK3-261208-002');
  allocator.markUsed('MUT-MK3-261208-003');
  assert.equal(allocator.next('MK3', '2026-12-08'), 'MUT-MK3-261208-004');
  assert.equal(allocator.next('MK1', '2026-12-08'), 'MUT-MK1-261208-002');
});

test('draft validation accepts empty items but requires identity scope and routing', () => {
  const result = validateDraft(validDocument({ items: [] }));
  assert.equal(result.ok, true);
  assert.equal(validateDraft(validDocument({ ownerOutlet: null })).ok, false);
  assert.equal(validateDraft(validDocument({ creator: { ...identity, outlet: 'MK1' } })).ok, false);
  assert.equal(validateDraft(validDocument({ destinationOutlet: 'MK5' })).ok, false);
});

test('submission validation enforces category, asset, unit and quantity rules', () => {
  assert.equal(validateForSend(validDocument()).ok, true);
  assert.equal(validateForSend(validDocument({ items: [validItem({ category: 'Aset / Barkas', assetNumber: null })] })).ok, false);
  assert.equal(validateForSend(validDocument({ items: [validItem({ quantity: 0 })] })).ok, false);
  assert.equal(validateForSend(validDocument({ items: [validItem({ unit: 'kg', quantity: 1.25 })] })).ok, true);
  assert.equal(validateForSend(validDocument({ items: [validItem({ unit: 'Lainnya', customUnit: null, quantity: 1 })] })).ok, false);
  assert.equal(validateForSend(validDocument({ items: [validItem({ unit: 'pcs', quantity: 1.5 })] })).ok, false);
});

test('irrelevant conditional fields are removed during normalization', () => {
  const item = normalizeDocument(validDocument({ items: [validItem({ assetNumber: 'AST-1', bundleInfo: '1 kg = 3 ikat' })] })).items[0];
  assert.equal(item.assetNumber, null);
  assert.equal(item.bundleInfo, null);
});

test('quantity grouping keeps units separate and normalizes custom labels', () => {
  assert.deepEqual(groupQuantities([
    validItem({ quantity: 2, unit: 'pcs' }),
    validItem({ id: 'item-2', quantity: 1.5, unit: 'kg' }),
    validItem({ id: 'item-3', quantity: 3, unit: 'Lainnya', customUnit: 'ikat' }),
  ]), [
    { unit: 'pcs', label: 'pcs', quantity: 2 },
    { unit: 'kg', label: 'kg', quantity: 1.5 },
    { unit: 'custom:ikat', label: 'ikat', quantity: 3 },
  ]);
});

test('lifecycle permits draft to sent and rejects reverse transition', () => {
  const sent = transition(validDocument(), 'Dalam Pengiriman', clock);
  assert.equal(sent.status, 'Dalam Pengiriman');
  assert.throws(() => transition(sent, 'Draft', clock), /Invalid mutation transition/);
});

test('storage initializes seed once, persists documents, scopes reads and resets to empty', () => {
  const store = storage();
  const seed = validDocument({ id: 'seed-1', number: 'MUT-MK3-261208-001' });
  assert.equal(initializeSeed(store, [seed]).initialized, true);
  assert.equal(initializeSeed(store, [validDocument({ id: 'seed-2' })]).initialized, false);
  assert.equal(readDocuments(store, identity).documents.length, 1);
  assert.equal(writeDocuments(store, [validDocument({ id: 'user-1' })]).ok, true);
  assert.equal(readDocuments(store, identity).documents.length, 1);
  assert.equal(resetDocuments(store, false).reset, false);
  assert.equal(resetDocuments(store, true).reset, true);
  assert.equal(readDocuments(store, identity).documents.length, 0);
  assert.equal(initializeSeed(store, [seed]).initialized, false);
});

test('malformed storage is reported without overwrite', () => {
  const store = storage('{not-json');
  const result = readDocuments(store, identity);
  assert.equal(result.ok, false);
  assert.equal(store.value(), '{not-json');
});

test('repository preserves unrelated outlets and enforces document scope', () => {
  const store = storage();
  const other = validDocument({ id: 'mk1-doc', originOutlet: 'MK1', ownerOutlet: 'MK1', destinationOutlet: 'MK2', creator: { ...identity, id: 'mk1-user', outlet: 'MK1' } });
  writeDocuments(store, [other]);
  const created = createDraftRepository(store, { destinationOutlet: 'MK2' }, identity, clock);
  assert.equal(created.ok, true);
  assert.equal(listDocuments(store, identity).documents.length, 1);
  assert.equal(readDocuments(store, { ...identity, outlet: 'MK7' }).documents.length, 0);
  assert.equal(updateDraft(store, created.document.id, { shippingNotes: 'Catatan' }, { ...identity, outlet: 'MK7' }, clock).ok, false);
  assert.equal(readDocuments(store, { ...identity, outlet: 'MK1' }).documents.length, 1);
});

test('repository lifecycle revalidates latest status and preserves number on update', () => {
  const store = storage();
  const created = createDraftRepository(store, { destinationOutlet: 'MK2' }, identity, clock).document;
  const updated = updateDraft(store, created.id, { items: [validItem()] }, identity, clock);
  assert.equal(updated.ok, true);
  assert.equal(updated.document.number, created.number);
  assert.equal(sendDraftRepository(store, created.id, identity, clock).ok, true);
  assert.equal(sendDraftRepository(store, created.id, identity, clock).ok, false);
  assert.equal(deleteDraft(store, created.id, identity).ok, false);
});

test('direct send persists a sent document only after submission validation', () => {
  const store = storage();
  const input = { documentId: 'retry-doc', destinationOutlet: 'MK2', items: [validItem()] };
  const result = directSend(store, input, identity, clock);
  assert.equal(result.ok, true);
  assert.equal(result.document.status, 'Dalam Pengiriman');
  assert.equal(readDocuments(store, identity).documents.length, 1);
  const retry = directSend(store, input, identity, clock);
  assert.equal(retry.ok, true);
  assert.equal(readDocuments(store, identity).documents.length, 1);
  const rejected = directSend(store, { destinationOutlet: 'MK2', items: [] }, identity, clock);
  assert.equal(rejected.ok, false);
  assert.equal(readDocuments(store, identity).documents.length, 1);
});

test('invalid persisted status is rejected instead of normalized to Draft', () => {
  const malformed = JSON.stringify({ schemaVersion: 1, initialized: true, documents: [validDocument({ status: 'Tampered' })] });
  const result = readDocuments(storage(malformed), identity);
  assert.equal(result.ok, false);
});

test('invalid persisted numbering metadata is rejected', () => {
  const envelope = { schemaVersion: 1, initialized: true, numbering: { usedNumbers: [123, 'MUT-MK3-261208-001', 'MUT-MK3-261208-001'] }, documents: [] };
  assert.equal(readDocuments(storage(JSON.stringify(envelope)), identity).ok, false);
});

test('invalid seed is rejected without initializing the namespace', () => {
  const store = storage();
  const seed = { ...validDocument(), status: 'Tampered' };
  const result = initializeSeed(store, [seed]);
  assert.equal(result.ok, false);
  assert.equal(store.value(), null);
});

test('storage failures return errors without false success', () => {
  const unavailable = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  assert.equal(readDocuments(unavailable, identity).error, 'Storage browser tidak tersedia.');
  const failing = storage();
  failing.setItem = () => { throw new Error('quota'); };
  assert.equal(createDraftRepository(failing, { destinationOutlet: 'MK2' }, identity, clock).ok, false);
});
