import test from 'node:test';
import assert from 'node:assert/strict';
import { createItem } from '../core/master-items.mjs';
import { directSend, MUTATION_STORAGE_KEY } from '../core/mutation-storage.mjs';
import { reconcileSentManualProposals } from '../core/mutation-storage.mjs';
import { referenceRowState, shouldSyncMutationField } from '../pages/mutation-form.js';

const sender = { id: 'pengirim', roles: ['Pengirim'], outlet: 'MK3', permissions: ['mutation-out', 'master-reference.search'] };
const admin = { id: 'admin', permissions: ['master-items.manage'] };
const store = () => { const data = new Map(); return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), data }; };
const item = (extra = {}) => ({ id: 'source-item', category: 'Dus / Duplek', name: 'Dus Manual', condition: '', quantity: 5, unit: 'kg', customUnit: null, assetNumber: null, bundleInfo: null, ...extra });
const input = (extra = {}) => ({ documentId: 'doc-reference-1', destinationOutlet: 'MK2', shipmentAt: '2026-12-27T01:00:00.000Z', senderName: 'Pengirim', items: [item(extra)] });

test('direct send canonicalizes selected reference and preserves stable masterItemId', () => {
  const storage = store(); const master = createItem(storage, admin, { name: 'Dus Resmi', categoryId: 'cat-dus', unit: 'kg' });
  const result = directSend(storage, input({ masterItemId: master.item.id, name: 'Palsu', category: 'Barang Dagangan' }), sender, () => '2026-12-27T01:00:00.000Z');
  assert.equal(result.ok, true); assert.equal(result.document.items[0].masterItemId, master.item.id); assert.equal(result.document.items[0].name, 'Dus Resmi'); assert.equal(result.document.items[0].category, 'Dus / Duplek');
});

test('manual direct send creates an idempotent proposal source from persisted document', () => {
  const storage = store(); const result = directSend(storage, input(), sender, () => '2026-12-27T01:00:00.000Z');
  assert.equal(result.ok, true); assert.equal(result.proposalRecovery.state, 'complete');
  const proposals = JSON.parse(storage.getItem('mk-pos.main-preserved.master-proposals')); assert.equal(proposals.sources.length, 1); assert.equal(proposals.sources[0].sourceDocumentId, result.document.id);
  const retry = directSend(storage, input(), sender, () => '2026-12-27T01:00:00.000Z'); assert.equal(retry.idempotent, true); assert.equal(JSON.parse(storage.getItem('mk-pos.main-preserved.master-proposals')).sources.length, 1);
});

test('invalid reference is fail-closed and does not persist a sent document', () => {
  const storage = store(); const result = directSend(storage, input({ masterItemId: 'missing-master' }), sender);
  assert.equal(result.ok, false); assert.equal(result.reason, 'broken-reference'); assert.equal(storage.getItem(MUTATION_STORAGE_KEY), null);
});

test('reference row state keeps independent link identity and preserves manual fields', () => {
  const first = referenceRowState({ id: 'i1', masterItemId: 'm1', name: 'Dus', category: 'Dus / Duplek', unit: 'kg', quantity: 5, bundleInfo: 'ikat' });
  const second = referenceRowState({ id: 'i2', masterItemId: null, name: 'Manual', category: 'Barang Dagangan' });
  assert.equal(first.linked, true); assert.equal(first.masterItemId, 'm1'); assert.equal(second.linked, false); assert.equal(first.name, 'Dus');
});

test('name input is reserved for autocomplete and is not rerendered by generic input sync', () => {
  assert.equal(shouldSyncMutationField('name'), false);
  assert.equal(shouldSyncMutationField('quantity'), true);
});

test('reconciliation is explicit per sent document and idempotent after reload', () => {
  const storage = store(); const sent = directSend(storage, input(), sender, () => '2026-12-27T01:00:00.000Z');
  const first = reconcileSentManualProposals(storage, sender, sent.document.id); const second = reconcileSentManualProposals(storage, sender, sent.document.id);
  assert.equal(first.ok, true); assert.equal(second.ok, true); assert.equal(JSON.parse(storage.getItem('mk-pos.main-preserved.master-proposals')).sources.length, 1);
  assert.equal(reconcileSentManualProposals(storage, sender, '').reason, 'invalid-input');
});
