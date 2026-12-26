import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MASTER_ITEMS_STORAGE_KEY,
  normalizeReferenceName, createItem, listItems, listReferenceItems, addAlias,
  proposalGroupingKey, proposalSourceKey, recordProposalSource, setProposalStatus,
  createPendingOperation, listPendingOperations, completePendingOperation,
} from '../core/master-items.mjs';

const MASTER_PROPOSALS_STORAGE_KEY = 'mk-pos.main-preserved.master-proposals';

const storage = () => { const data = new Map(); return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), removeItem: (key) => data.delete(key), data }; };
const admin = { id: 'admin', permissions: ['master-items.manage', 'master-reference.search', 'master-standardization.alias', 'master-proposals.review'] };
const sender = { id: 'pengirim', permissions: ['mutation-out', 'master-reference.search'], outlet: 'MK3' };

test('normalizes case and repeated whitespace for deterministic matching', () => {
  assert.equal(normalizeReferenceName('  Dus   BEKAS  '), 'dus bekas');
});

test('existing CRUD remains compatible and stable IDs remain unchanged', () => {
  const store = storage(); const created = createItem(store, admin, { name: 'Dus Bekas', categoryId: 'cat-dus', unit: 'kg' });
  assert.equal(created.ok, true); const before = created.item.id; const listed = listItems(store, admin); assert.equal(listed.items[0].id, before);
});

test('reference search returns active minimal records and searches aliases', () => {
  const store = storage(); const created = createItem(store, admin, { name: 'Dus Bekas', categoryId: 'cat-dus', unit: 'kg' });
  assert.equal(addAlias(store, admin, created.item.id, 'Kardus Bekas').ok, true);
  const result = listReferenceItems(store, sender, 'kardus'); assert.equal(result.ok, true); assert.equal(result.items[0].id, created.item.id); assert.deepEqual(Object.keys(result.items[0]).sort(), ['aliases', 'categoryId', 'id', 'name', 'status'].sort());
});

test('inactive records are excluded while their names remain protected', () => {
  const store = storage(); const created = createItem(store, admin, { name: 'Nonaktif', categoryId: 'cat-dus', unit: 'kg' });
  const raw = JSON.parse(store.getItem(MASTER_ITEMS_STORAGE_KEY)); raw.items[0].active = false; store.setItem(MASTER_ITEMS_STORAGE_KEY, JSON.stringify(raw));
  assert.equal(listReferenceItems(store, sender, 'nonaktif').items.length, 0);
  assert.equal(createItem(store, admin, { name: 'Nonaktif', categoryId: 'cat-dus', unit: 'kg' }).reason, 'conflict');
});

test('unauthorized and forged reference searches fail closed', () => {
  const store = storage(); createItem(store, admin, { name: 'Dus', categoryId: 'cat-dus', unit: 'kg' });
  assert.equal(listReferenceItems(store, { id: 'management', outlet: 'MK2' }).reason, 'unauthorized');
  assert.equal(listReferenceItems(store, { id: 'forged', outlet: 'MK3', permissions: ['master-reference.search'] }).reason, 'unauthorized');
});

test('proposal groups normalize name and category but never merge stock', () => {
  const store = storage(); const first = recordProposalSource(store, { sourceDocumentId: 'd1', sourceItemId: 'i1', sourceOutlet: 'MK3', originalName: ' Dus  Bekas ', categoryId: 'cat-dus', quantity: 5, unit: 'kg' });
  const second = recordProposalSource(store, { sourceDocumentId: 'd2', sourceItemId: 'i2', sourceOutlet: 'MK5', originalName: 'dus bekas', categoryId: 'cat-dus', quantity: 7, unit: 'kg' });
  assert.equal(first.ok && second.ok, true); assert.equal(first.source.proposalGroupId, second.source.proposalGroupId); assert.equal(second.group.sourceQuantity, undefined);
  assert.equal(JSON.parse(store.getItem(MASTER_PROPOSALS_STORAGE_KEY)).sources.length, 2);
});

test('source-level retry is idempotent and does not duplicate proposal source', () => {
  const store = storage(); const input = { sourceDocumentId: 'd1', sourceItemId: 'i1', sourceOutlet: 'MK3', originalName: 'Dus', categoryId: 'cat-dus', quantity: 5, unit: 'kg' };
  const first = recordProposalSource(store, input); const retry = recordProposalSource(store, input); assert.equal(first.ok, true); assert.equal(retry.idempotent, true); assert.equal(JSON.parse(store.getItem(MASTER_PROPOSALS_STORAGE_KEY)).sources.length, 1);
});

test('rejected proposal remains rejected while a later source is accepted', () => {
  const store = storage(); const input = { sourceDocumentId: 'd1', sourceItemId: 'i1', sourceOutlet: 'MK3', originalName: 'Dus', categoryId: 'cat-dus', quantity: 5, unit: 'kg' };
  const first = recordProposalSource(store, input); assert.equal(setProposalStatus(store, admin, first.group.id, 'Ditolak', 'Tidak sesuai').ok, true);
  const later = recordProposalSource(store, { ...input, sourceDocumentId: 'd2', sourceItemId: 'i2' }); const data = JSON.parse(store.getItem(MASTER_PROPOSALS_STORAGE_KEY)); assert.equal(later.ok, true); assert.equal(data.groups.find((g) => g.id === first.group.id).status, 'Ditolak'); assert.equal(data.sources.length, 2);
});

test('pending operation has distinct operation and source idempotency keys', () => {
  const store = storage(); const created = createPendingOperation(store, { operationId: 'op-1', operation: 'proposal.create', sourceKey: 'd1:i1' }); const retry = createPendingOperation(store, { operationId: 'op-1', operation: 'proposal.create', sourceKey: 'd1:i1' });
  assert.equal(created.ok, true); assert.equal(retry.idempotent, true); assert.equal(listPendingOperations(store).operations.length, 1); assert.equal(completePendingOperation(store, 'op-1').ok, true); assert.equal(listPendingOperations(store).operations[0].state, 'completed');
});

test('malformed foundation storage fails closed without overwriting it', () => {
  const store = storage(); store.setItem(MASTER_PROPOSALS_STORAGE_KEY, '{broken'); assert.equal(recordProposalSource(store, { sourceDocumentId: 'd', sourceItemId: 'i', sourceOutlet: 'MK3', originalName: 'x', categoryId: 'cat-dus', quantity: 1, unit: 'kg' }).reason, 'malformed-storage'); assert.equal(store.getItem(MASTER_PROPOSALS_STORAGE_KEY), '{broken');
});

test('standard name collisions are limited to the same category', () => {
  const store = storage(); createItem(store, admin, { name: 'Dus Bekas', categoryId: 'cat-dus', unit: 'kg' });
  assert.equal(createItem(store, admin, { name: ' dus   bekas ', categoryId: 'cat-dus', unit: 'kg' }).reason, 'conflict');
  assert.equal(createItem(store, admin, { name: 'Dus Bekas', categoryId: 'cat-aset', unit: 'kg' }).ok, true);
});

test('alias collisions are rejected without changing unrelated items', () => {
  const store = storage(); const first = createItem(store, admin, { name: 'Dus', categoryId: 'cat-dus', unit: 'kg' }); const second = createItem(store, admin, { name: 'Kardus', categoryId: 'cat-dus', unit: 'kg' });
  assert.equal(addAlias(store, admin, first.item.id, 'Kardus').reason, 'conflict'); assert.equal(listItems(store, admin).items.find((item) => item.id === second.item.id).name, 'Kardus');
});

test('pending operation failure is retained for retry and does not alter unrelated operation', () => {
  const store = storage(); createPendingOperation(store, { operationId: 'op-1', operation: 'proposal.create', sourceKey: 'd1:i1' }); createPendingOperation(store, { operationId: 'op-2', operation: 'proposal.create', sourceKey: 'd2:i2' });
  assert.equal(completePendingOperation(store, 'op-1', 'quota').operation.state, 'failed'); const operations = listPendingOperations(store).operations; assert.equal(operations.find((item) => item.operationId === 'op-1').lastError, 'quota'); assert.equal(operations.find((item) => item.operationId === 'op-2').state, 'pending');
});
