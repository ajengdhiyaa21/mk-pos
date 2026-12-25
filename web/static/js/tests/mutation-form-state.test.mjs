import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createFormState, addItem, removeItem, updateItem, updateDocument, toDraftInput, validateFormState, validateSubmissionFormState, canSubmitFormState, formatQuantitySummary, countSummaryRows, conditionalField, validationMessages } from '../core/mutation-form-state.mjs';
import { renderConditionalFieldCell, saveDraft, hydrateDraftFields } from '../pages/mutation-form.js';

test('Draft save button exposes stable semantic binding hooks', () => {
  const templatePath = fileURLToPath(new URL('../../../templates/pages/mutation-new.html', import.meta.url));
  const runtimePath = fileURLToPath(new URL('../pages/mutation-form.js', import.meta.url));
  const template = readFileSync(templatePath, 'utf8');
  const runtime = readFileSync(runtimePath, 'utf8');
  const saveLabelIndex = template.indexOf('Simpan');
  const buttonStart = template.lastIndexOf('<button', saveLabelIndex);
  const buttonEnd = template.indexOf('</button>', saveLabelIndex);
  const saveButtonMarkup = template.slice(buttonStart, buttonEnd);

  assert.match(saveButtonMarkup, /type="button"/);
  assert.match(saveButtonMarkup, /data-save-draft/);
  assert.match(runtime, /querySelector\('\[data-save-draft\]'\)/);
});

function createMemoryStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: (key) => values.delete(key) };
}

test('canonical form state creates stable document and item identifiers', () => {
  const state = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2' });
  assert.match(state.documentId, /^doc-/);
  assert.equal(state.items.length, 1);
  assert.notEqual(state.items[0].id, undefined);
  const next = addItem(state);
  assert.equal(next.items.length, 2);
  assert.equal(next.items[0].id, state.items[0].id);
  assert.notEqual(next.items[1].id, next.items[0].id);
});

test('item and document updates preserve one canonical state', () => {
  const state = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2' });
  const itemId = state.items[0].id;
  const updated = updateItem(state, itemId, { category: 'Aset / Barkas', name: 'Rak', assetNumber: 'AST-1', quantity: '2', unit: 'unit' });
  assert.equal(updated.items[0].assetNumber, 'AST-1');
  const notes = updateDocument(updated, { shippingNotes: 'Rutin', nominal: '0' });
  assert.equal(notes.shippingNotes, 'Rutin');
  assert.equal(notes.nominal, '0');
  assert.equal(removeItem(notes, itemId).items.length, 1);
});

test('Keterangan maps to the persisted C1 condition field', () => {
  const state = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2' });
  const updated = updateItem(state, state.items[0].id, { condition: 'Kemasan baik' });
  assert.equal(toDraftInput(updated).items[0].condition, 'Kemasan baik');
});

test('conditional fields clear when category or custom unit changes', () => {
  const state = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2' });
  const itemId = state.items[0].id;
  const asset = updateItem(state, itemId, { category: 'Aset / Barkas', assetNumber: 'AST-1' });
  const goods = updateItem(asset, itemId, { category: 'Barang Dagangan' });
  assert.equal(goods.items[0].assetNumber, null);
  const custom = updateItem(goods, itemId, { unit: 'Lainnya', customUnit: 'ikat' });
  assert.equal(updateItem(custom, itemId, { unit: 'pcs' }).items[0].customUnit, null);
});

test('form validation separates raw invalid input from valid draft persistence', () => {
  const state = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2' });
  const invalid = updateItem(state, state.items[0].id, { quantity: '1.5', unit: 'pcs' });
  assert.equal(validateFormState(invalid).ok, false);
  const valid = updateItem(state, state.items[0].id, { quantity: '1.5', unit: 'kg' });
  assert.equal(validateFormState(valid).ok, true);
  assert.equal(toDraftInput(valid).items[0].quantity, 1.5);
});

test('nominal preserves empty versus zero and rejects fractional or unsafe raw input', () => {
  const state = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2' });
  assert.equal(validateFormState(updateDocument(state, { nominal: '' })).ok, true);
  assert.equal(toDraftInput(updateDocument(state, { nominal: '0' })).nominal, 0);
  assert.equal(validateFormState(updateDocument(state, { nominal: '1.5' })).ok, false);
  assert.equal(validateFormState(updateDocument(state, { nominal: String(Number.MAX_SAFE_INTEGER) + '0' })).ok, false);
});

test('new form state carries editable shipment time and empty operational sender', () => {
  const state = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2' });
  assert.equal(state.senderName, '');
  assert.equal(typeof state.shipmentAt, 'string');
  assert.ok(!Number.isNaN(Date.parse(state.shipmentAt)));
});

test('draft input preserves shipment time and operational sender separately from creator', () => {
  const state = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2', creator: { id: 'u1' }, shipmentAt: '2026-12-11T04:00:00.000Z', senderName: '  Sari  ' });
  const input = toDraftInput(state);
  assert.equal(input.shipmentAt, '2026-12-11T04:00:00.000Z');
  assert.equal(input.senderName, 'Sari');
  assert.equal(input.creator, undefined);
});

test('submission form validation requires valid shipment time and nonblank operational sender', () => {
  const state = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2', shipmentAt: 'not-a-date', senderName: '   ' });
  const result = validateSubmissionFormState(state);
  assert.equal(result.ok, false);
  assert.equal(result.errors.shipmentAt, 'Tanggal dan waktu pengiriman wajib valid.');
  assert.equal(result.errors.senderName, 'Petugas pengirim wajib diisi.');
});

test('owner R03B.1 multi-category payload enables submission with optional fields empty', () => {
  const state = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2', shipmentAt: '2026-12-25T14:09:00.000Z', senderName: 'TEST R03B.1', shippingNotes: '', nominal: '', items: [
    { category: 'Dus / Duplek', name: 'Dus Bekas', condition: 'dus', quantity: '50', unit: 'kg', bundleInfo: '' },
    { category: 'Aset / Barkas', name: 'Kursi Kantor', condition: 'aset', quantity: '3', unit: 'unit', assetNumber: 'TEST-01' },
    { category: 'Residu / Ex Property', name: 'Botol Plastik', condition: 'residu', quantity: '20', unit: 'kg' },
  ] });
  assert.equal(validateSubmissionFormState(state).ok, true);
  assert.equal(canSubmitFormState(state), true);
});

test('quantity summary groups compatible units and excludes untouched rows', () => {
  const state = createFormState({ items: [
    { name: 'A', quantity: '12', unit: 'pcs' },
    { name: 'B', quantity: '11', unit: 'unit' },
    { name: 'C', quantity: '1', unit: 'ikat' },
    {},
  ] });
  assert.equal(formatQuantitySummary(state.items), '12 pcs · 11 unit · 1 ikat');
});

test('all directed category transitions resolve the correct conditional field', () => {
  const categories = ['Barang Dagangan', 'Aset / Barkas', 'Residu / Ex Property', 'Dus / Duplek'];
  for (const from of categories) {
    for (const to of categories) {
      if (from === to) continue;
      const state = createFormState({ items: [{ category: from, name: 'Barang', condition: 'Baik', quantity: '2', unit: 'pcs', assetNumber: 'AST-1', bundleInfo: '1 kg = 3 ikat' }] });
      const next = updateItem(state, state.items[0].id, { category: to });
      const field = conditionalField(next.items[0]);
      assert.equal(field.name, to === 'Dus / Duplek' ? 'bundleInfo' : 'assetNumber');
      assert.equal(field.disabled, to === 'Barang Dagangan');
      assert.equal(field.required, to === 'Aset / Barkas');
      assert.equal(next.items[0].name, 'Barang');
      assert.equal(next.items[0].condition, 'Baik');
      assert.equal(next.items[0].quantity, '2');
      assert.equal(next.items[0].unit, 'pcs');
    }
  }
});

test('Aset/Barkas renders a row-level mandatory indicator without making the shared header unconditional', () => {
  const state = createFormState({ items: [{ category: 'Aset / Barkas' }] });
  const html = renderConditionalFieldCell(state.items[0], 0);
  assert.match(html, /text-red-600/);
  assert.match(html, /aria-hidden="true">\*<\/span>/);
  assert.match(html, /aria-required="true"/);
  const residu = renderConditionalFieldCell({ ...state.items[0], category: 'Residu / Ex Property' }, 0);
  assert.doesNotMatch(residu, /aria-hidden="true">\*<\/span>/);
});

test('conditional UI labels and availability follow each category independently', () => {
  const base = { id: 'item-1', assetNumber: 'AST-1', bundleInfo: '1 kg = 3 ikat' };
  const asset = renderConditionalFieldCell({ ...base, category: 'Aset / Barkas' }, 0);
  const residu = renderConditionalFieldCell({ ...base, category: 'Residu / Ex Property' }, 1);
  const bundle = renderConditionalFieldCell({ ...base, category: 'Dus / Duplek' }, 2);
  const goods = renderConditionalFieldCell({ ...base, category: 'Barang Dagangan' }, 3);
  assert.match(asset, /Nomor Aset.*text-red-600/);
  assert.match(residu, /Nomor Aset/);
  assert.doesNotMatch(residu, /text-red-600/);
  assert.match(bundle, /Keterangan Ikat/);
  assert.doesNotMatch(goods, /data-field=/);
  assert.doesNotMatch(goods, /disabled/);
});

test('saveDraft persists an incomplete draft and returns its persisted identity', () => {
  const storage = createMemoryStorage();
  const identity = { id: 'pengirim', username: 'pengirim', displayName: 'Pengirim Simulasi', roles: ['Pengirim'], outlet: 'MK3', permissions: ['dashboard', 'mutation-out', 'mutation-new', 'discrepancy'], active: true };
  const state = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2', creator: identity });
  const result = saveDraft(storage, state, identity);
  assert.equal(result.ok, true);
  assert.match(result.document.number, /^MUT-MK3-/);
  assert.equal(result.document.status, 'Draft');
});

test('saveDraft surfaces storage failure without reporting success', () => {
  const storage = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
  const identity = { id: 'pengirim', username: 'pengirim', displayName: 'Pengirim Simulasi', roles: ['Pengirim'], outlet: 'MK3', permissions: ['dashboard', 'mutation-out', 'mutation-new', 'discrepancy'], active: true };
  const state = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2', creator: identity });
  const result = saveDraft(storage, state, identity);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'write-failed');
});

test('draft hydration preserves notes and distinguishes nominal null from zero', () => {
  const notesInput = { value: '' };
  const nominalInput = { value: 'stale' };
  hydrateDraftFields({ shippingNotes: 'Baris satu\nBaris dua', nominal: 0 }, { notesInput, nominalInput });
  assert.equal(notesInput.value, 'Baris satu\nBaris dua');
  assert.equal(nominalInput.value, '0');
  hydrateDraftFields({ shippingNotes: '', nominal: null }, { notesInput, nominalInput });
  assert.equal(notesInput.value, '');
  assert.equal(nominalInput.value, '');
  hydrateDraftFields({ shippingNotes: 'Aman', nominal: Number.MAX_SAFE_INTEGER }, { notesInput, nominalInput });
  assert.equal(notesInput.value, 'Aman');
  assert.equal(nominalInput.value, String(Number.MAX_SAFE_INTEGER));
});

test('validation messages distinguish nominal and quantity failures for runtime feedback', () => {
  const state = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2', nominal: '-15000', items: [{ name: 'Sabun', quantity: '1.5', unit: 'pcs' }] });
  const messages = validationMessages(state);
  assert.equal(messages.nominal, 'Nominal tidak boleh kurang dari Rp0.');
  assert.equal(messages.items[0].quantity, 'Jumlah untuk satuan ini harus berupa bilangan bulat positif.');
});

test('summary excludes invalid quantities while preserving valid compatible groups', () => {
  const state = createFormState({ items: [
    { name: 'Sabun', quantity: '12', unit: 'pcs' },
    { name: 'Rak', quantity: '2', unit: 'unit' },
    { name: 'Kayu', quantity: '1.5', unit: 'Lainnya', customUnit: 'karung' },
    { name: 'Dus', quantity: '12.5', unit: 'kg' },
    { name: 'Invalid', quantity: '-5', unit: 'pcs' },
  ] });
  assert.equal(formatQuantitySummary(state.items), '12 pcs · 2 unit · 1.5 karung · 12.5 kg');
});

test('quantity precision rejects unsafe integers and unsafe decimals without changing approved units', () => {
  const base = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2', items: [{ name: 'Barang' }] });
  for (const unit of ['pcs', 'unit', 'ikat']) {
    assert.equal(validateFormState(updateItem(base, base.items[0].id, { quantity: '9007199254740991', unit })).ok, true);
    assert.equal(validateFormState(updateItem(base, base.items[0].id, { quantity: '9007199254740992', unit })).ok, false);
  }
  assert.equal(validateFormState(updateItem(base, base.items[0].id, { quantity: '12.5', unit: 'kg' })).ok, true);
  assert.equal(validateFormState(updateItem(base, base.items[0].id, { quantity: '9007199254740992', unit: 'kg' })).ok, false);
  assert.equal(validateFormState(updateItem(base, base.items[0].id, { quantity: '9007199254740992', unit: 'Lainnya', customUnit: 'karung' })).ok, false);
});

test('runtime validation messages classify unsafe quantities consistently for every unit family', () => {
  const base = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2', items: [{ name: 'Barang' }] });
  for (const unit of ['pcs', 'unit', 'ikat', 'kg']) {
    const state = updateItem(base, base.items[0].id, { quantity: '9007199254740992', unit });
    assert.equal(validationMessages(state).items[0].quantity, 'Jumlah barang terlalu besar.');
  }
  const custom = updateItem(base, base.items[0].id, { quantity: '9007199254740992', unit: 'Lainnya', customUnit: 'karung' });
  assert.equal(validationMessages(custom).items[0].quantity, 'Jumlah barang terlalu besar.');
});

test('summary row count excludes invalid quantity rows consistently with grouped totals', () => {
  const items = [
    { name: 'Valid', quantity: '2', unit: 'pcs' },
    { name: 'Invalid', quantity: '9007199254740992', unit: 'pcs' },
    { category: 'Barang Dagangan', name: '', condition: '', quantity: '', unit: 'pcs', assetNumber: null, bundleInfo: null, customUnit: null },
  ];
  assert.equal(countSummaryRows(items), 2);
});

test('draft conversion fails closed for invalid non-empty numeric values', () => {
  assert.throws(() => toDraftInput(createFormState({ nominal: 'abc' })), /Invalid nominal input/);
  assert.throws(() => toDraftInput(createFormState({ items: [{ name: 'Barang', quantity: '9007199254740992', unit: 'pcs' }] })), /Invalid quantity input/);
  assert.equal(toDraftInput(createFormState({ nominal: '' })).nominal, null);
  assert.equal(toDraftInput(createFormState({ nominal: '0' })).nominal, 0);
});

test('nominal validation messages identify nonnumeric, negative, fractional, and unsafe input', () => {
  const state = createFormState({ originOutlet: 'MK3', destinationOutlet: 'MK2' });
  assert.equal(validationMessages(updateDocument(state, { nominal: 'abc' })).nominal, 'Nominal harus berupa angka.');
  assert.equal(validationMessages(updateDocument(state, { nominal: '-15000' })).nominal, 'Nominal tidak boleh kurang dari Rp0.');
  assert.equal(validationMessages(updateDocument(state, { nominal: '15000.5' })).nominal, 'Nominal tidak boleh mengandung angka desimal.');
  assert.equal(validationMessages(updateDocument(state, { nominal: '9007199254740992' })).nominal, 'Nominal terlalu besar.');
  assert.equal(validationMessages(updateDocument(state, { nominal: '' })).nominal, '');
  assert.equal(validationMessages(updateDocument(state, { nominal: '0' })).nominal, '');
});
