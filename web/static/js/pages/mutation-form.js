// Form Buat Mutasi: tambah/hapus baris dan ringkasan kuantitas.
export function init() {
  const tbody = document.querySelector('table tbody');
  const summary = [...document.querySelectorAll('p')].find((p) => p.textContent.includes('Ringkasan:'));
  const addBtn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Tambah Baris'));

  const refresh = () => {
    const rows = [...tbody.rows];
    rows.forEach((tr, i) => (tr.cells[0].textContent = i + 1));
    const qty = rows.reduce((s, tr) => s + (Number(tr.querySelector('input[type=number]')?.value) || 0), 0);
    summary.innerHTML = `<b>Ringkasan:</b> ${rows.length} baris • ${qty} total kuantitas`;
  };

  addBtn.addEventListener('click', () => {
    const row = tbody.rows[tbody.rows.length - 1].cloneNode(true);
    row.querySelector('select').selectedIndex = 0;
    const [name, asset, qty, unit] = row.querySelectorAll('input');
    name.value = ''; asset.value = ''; qty.value = 1; unit.value = 'pcs';
    tbody.append(row);
    refresh();
  });
  tbody.addEventListener('click', (e) => {
    if (e.target.closest('[aria-label="Hapus baris"]')) { e.target.closest('tr').remove(); refresh(); }
  });
  tbody.addEventListener('input', refresh);
}

import { createFormState, addItem, removeItem, updateDocument, updateItem, toDraftInput, validateFormState, validateSubmissionFormState, canSubmitFormState, validationMessages, formatQuantitySummary, quantitySummary, countSummaryRows, conditionalField } from '../core/mutation-form-state.mjs';
import { getIdentity, readSession } from '../core/mock-auth.mjs';
import { resolveDestinations } from '../core/mutation-routing.mjs';
import { createDraft, directSend, readDocumentById, updateDraft, reconcileSentManualProposals } from '../core/mutation-storage.mjs';
import { listReferenceItems } from '../core/master-items.mjs';

const FORM_CATEGORIES = ['Barang Dagangan', 'Aset / Barkas', 'Residu / Ex Property', 'Dus / Duplek'];
const FORM_UNITS = ['pcs', 'kg', 'unit', 'ikat', 'Lainnya'];
const html = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const optionList = (values, selected) => values.map((value) => `<option ${value === selected ? 'selected' : ''}>${html(value)}</option>`).join('');

export function renderConditionalFieldCell(item, index) {
  const fieldState = conditionalField(item); const conditional = fieldState.value; const field = fieldState.name; const unavailable = fieldState.disabled; const required = fieldState.required;
  if (unavailable) return '<td class="p-2"></td>';
  const label = field === 'bundleInfo' ? 'Keterangan Ikat' : 'Nomor Aset';
  return `<td class="p-2"><div class="conditional-field-group"><label class="mb-1 block text-[10px] font-medium text-slate-500" for="conditional-${html(item.id)}">${label}${required ? ' <span class="text-red-600" aria-hidden="true">*</span>' : ''}</label><input id="conditional-${html(item.id)}" aria-label="${label} baris ${index + 1}" ${required ? 'aria-required="true"' : ''} data-field="${field}" autocomplete="off" class="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs" value="${html(conditional)}"></div></td>`;
}

function renderFormRow(item, index, messages = {}) {
  const fieldCell = renderConditionalFieldCell(item, index);
  return `<tr data-item-id="${html(item.id)}" class="border-b border-slate-100"><td class="px-3 text-xs">${index + 1}</td><td class="p-2"><select aria-label="Kategori barang baris ${index + 1}" data-field="category" class="h-9 rounded-lg border border-slate-200 px-2 text-xs">${optionList(FORM_CATEGORIES, item.category)}</select></td><td class="p-2"><input aria-label="Nama barang baris ${index + 1}" data-field="name" autocomplete="off" class="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs" value="${html(item.name)}"></td><td class="p-2"><input aria-label="Keterangan barang baris ${index + 1}" data-field="condition" autocomplete="off" class="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs" value="${html(item.condition)}"></td>${fieldCell}<td class="p-2"><input aria-label="Jumlah baris ${index + 1}" data-field="quantity" inputmode="decimal" autocomplete="off" class="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs" value="${html(item.quantity)}"><p data-quantity-error class="mt-1 text-[10px] text-red-600" aria-live="polite">${html(messages.quantity || '')}</p></td><td class="p-2"><select aria-label="Satuan baris ${index + 1}" data-field="unit" class="h-9 rounded-lg border border-slate-200 px-2 text-xs">${optionList(FORM_UNITS, item.unit)}</select></td><td class="p-2"><button type="button" data-remove-item aria-label="Hapus baris ${index + 1}" class="p-2 text-slate-400 hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500"><svg aria-hidden="true" class="size-4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24"><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M19 6v14a2 2 0 0 1-2 2V6"></path><path d="M3 6h18"></path><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button></td></tr>`;
}

export function referenceRowState(item) {
  return { linked: Boolean(item?.masterItemId), masterItemId: item?.masterItemId || null, name: item?.name || '', category: item?.category || null };
}

export function shouldSyncMutationField(field) { return Boolean(field) && field !== 'name'; }

function decorateReferenceRows(tbody, state) {
  [...tbody.querySelectorAll('tr')].forEach((row) => {
    const item = state.items.find((value) => value.id === row.dataset.itemId); if (!item) return;
    const name = row.querySelector('[data-field="name"]'); const category = row.querySelector('[data-field="category"]');
    if (item.masterItemId) {
      if (name) { name.readOnly = true; name.dataset.masterItemId = item.masterItemId; }
      if (category) category.disabled = true;
      if (!row.querySelector('[data-master-reference-release]')) { const release = document.createElement('button'); release.type = 'button'; release.dataset.masterReferenceRelease = '1'; release.className = 'block text-[10px] text-orange-600'; release.textContent = 'Lepaskan referensi'; name?.parentElement?.append(release); }
    } else if (name) { name.readOnly = false; category.disabled = false; }
  });
}

export function saveDraft(storage, state, identity) {
  const validation = validateFormState(state);
  if (!validation.ok) return { ok: false, reason: 'invalid-input', errors: validation.errors, error: Object.values(validation.errors)[0] };
  const input = toDraftInput(state);
  return state.number ? updateDraft(storage, state.documentId, input, identity) : createDraft(storage, input, identity);
}

export function hydrateDraftFields(state, { notesInput, nominalInput }) {
  if (notesInput) notesInput.value = state.shippingNotes ?? '';
  if (nominalInput) nominalInput.value = state.nominal === null || state.nominal === undefined ? '' : String(state.nominal);
}

export function initC2() {
  const form = document.querySelector('[data-page="mutation-new"]')?.querySelector('main') || document.querySelector('[data-mutation-form]');
  if (!form) return;
  const session = readSession(); const identity = getIdentity(session); if (!identity?.permissions.includes('mutation-out')) return;
  const tbody = form.querySelector('table tbody'); const addButton = [...form.querySelectorAll('button')].find((button) => button.textContent.includes('Tambah Baris')); const saveButton = form.querySelector('[data-save-draft]'); const submitButton = [...form.querySelectorAll('button')].find((button) => button.textContent.includes('Kirim Mutasi'));
  if (saveButton) { saveButton.type = 'button'; saveButton.removeAttribute('data-toast'); }
  if (submitButton) { submitButton.disabled = true; submitButton.setAttribute('aria-disabled', 'true'); submitButton.removeAttribute('data-toast'); submitButton.removeAttribute('data-print'); submitButton.textContent = 'Kirim Mutasi & Buat Nota'; }
  const summary = [...form.querySelectorAll('p')].find((paragraph) => paragraph.textContent.includes('Ringkasan:')); const destination = resolveDestinations(identity.outlet)[0] || '';
  const infoGrid = form.querySelector('section:first-of-type .grid'); const infoInputs = infoGrid ? [...infoGrid.querySelectorAll('input')] : [];
  const labelRequired = (label, required) => { if (!label || !required || label.querySelector('[data-required-mark]')) return; const mark = document.createElement('span'); mark.dataset.requiredMark = '1'; mark.className = 'ml-0.5 text-red-600'; mark.textContent = '*'; label.querySelector('span')?.append(mark); };
  const currentLocalDateTime = () => { const date = new Date(); const pad = (value) => String(value).padStart(2, '0'); return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`; };
  const toLocalDateTime = (value) => { const date = new Date(value); if (Number.isNaN(date.getTime())) return ''; const pad = (number) => String(number).padStart(2, '0'); return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`; };
  const toStoredDateTime = (value) => { const date = new Date(value); return Number.isNaN(date.getTime()) ? value : date.toISOString(); };
  let state = createFormState({ originOutlet: identity.outlet, destinationOutlet: destination, creator: identity, shipmentAt: new Date().toISOString(), senderName: '' }); let saving = false; let dirty = false;
  const draftId = new URLSearchParams(window.location.search).get('draft');
  if (draftId) { const loaded = readDocumentById(localStorage, identity, draftId); if (loaded.ok && loaded.document.status === 'Draft') { const doc = loaded.document; state = createFormState({ documentId: doc.id, number: doc.number, originOutlet: doc.originOutlet, destinationOutlet: doc.destinationOutlet, creator: doc.creator, shipmentAt: doc.shipmentAt || '', senderName: doc.senderName || '', shippingNotes: doc.shippingNotes, nominal: doc.nominal === null ? '' : String(doc.nominal), items: doc.items }); } }
  if (draftId) reconcileSentManualProposals(localStorage, identity, draftId);
  if (infoInputs.length >= 4) { infoInputs[0].value = `${state.originOutlet} — Outlet`; infoInputs[0].readOnly = true; infoInputs[1].value = `${state.destinationOutlet} — Outlet Tujuan`; infoInputs[1].readOnly = true; infoInputs[2].type = 'datetime-local'; infoInputs[2].readOnly = false; infoInputs[2].value = toLocalDateTime(state.shipmentAt); infoInputs[3].value = state.senderName; infoInputs[3].readOnly = false; infoInputs[3].placeholder = 'Masukkan nama petugas pengirim'; infoInputs[3].classList.remove('bg-slate-50'); }
  const infoLabels = infoGrid ? [...infoGrid.querySelectorAll('label')] : []; infoLabels.forEach((label, index) => labelRequired(label, index < 4));
  const status = document.createElement('p'); status.className = 'px-4 pb-4 text-xs'; status.setAttribute('aria-live', 'polite'); saveButton?.parentElement?.parentElement?.append(status);
  const summaryError = document.createElement('p'); summaryError.className = 'text-[10px] text-red-600'; summaryError.setAttribute('aria-live', 'polite'); summary?.parentElement?.append(summaryError);
  const refreshSummary = () => { if (summary) { const result = quantitySummary(state.items); summary.innerHTML = `<b>Ringkasan:</b> ${countSummaryRows(state.items)} baris | ${result.text || 'belum ada kuantitas'}`; summaryError.textContent = result.error; } };
  const render = () => { const head = form.querySelector('table thead tr'); if (head) head.innerHTML = ['#', 'Kategori Barang *', 'Nama Barang *', 'Keterangan', 'No. Aset / Ket. Ikat', 'Jumlah *', 'Satuan *', 'Aksi'].map((title) => `<th class="px-3 py-3 text-left">${title.endsWith(' *') ? `${title.slice(0, -2)} <span class="text-red-600" aria-hidden="true">*</span>` : title}</th>`).join(''); tbody.innerHTML = state.items.map(renderFormRow).join(''); const number = [...form.querySelectorAll('span')].find((span) => span.textContent.includes('MUT-')); if (number) number.textContent = state.number || 'Belum dibuat'; if (infoInputs.length >= 4) { infoInputs[0].value = `${state.originOutlet} — Outlet`; infoInputs[1].value = `${state.destinationOutlet} — Outlet Tujuan`; infoInputs[2].value = toLocalDateTime(state.shipmentAt); infoInputs[3].value = state.senderName; } refreshSummary(); };
  const setMessage = (message, error = false) => { status.textContent = message; status.className = `px-4 pb-4 text-xs ${error ? 'text-red-600' : 'text-emerald-600'}`; };
  const syncRow = (target, structural = false) => { const row = target.closest('tr'); state = updateItem(state, row.dataset.itemId, { [target.dataset.field]: target.value }); dirty = true; if (structural) { render(); decorateReferenceRows(tbody, state); refineConditionalHeader(); refreshValidationFeedback(); } else { refreshSummary(); refreshValidationFeedback(); } };
  const notes = [...form.querySelectorAll('input')].find((input) => input.value.includes('Pengiriman rutin') || input.placeholder?.includes('Pengiriman')); const nominalLabel = document.createElement('label'); nominalLabel.className = 'mt-3 block text-xs font-medium'; nominalLabel.textContent = 'Nominal Mutasi (Opsional)'; const nominal = document.createElement('input'); nominal.type = 'text'; nominal.name = 'nominal'; nominal.inputMode = 'numeric'; nominal.autocomplete = 'off'; nominal.placeholder = 'Masukkan Rupiah bulat…'; nominal.className = 'mt-2 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs'; nominalLabel.append(nominal); notes?.parentElement?.parentElement?.append(nominalLabel);
  const refineConditionalHeader = () => { const header = form.querySelector('table thead tr'); if (header?.children[4]) header.children[4].textContent = 'INFORMASI TAMBAHAN'; };
  const stableNotesInput = form.querySelector('[data-shipping-notes]');
  const nominalError = document.createElement('p'); nominalError.className = 'mt-1 text-[10px] text-red-600'; nominalError.setAttribute('aria-live', 'polite'); nominalLabel.append(nominalError);
  const refreshValidationFeedback = () => { const messages = validationMessages(state); nominalError.textContent = messages.nominal; nominal.setAttribute('aria-invalid', messages.nominal ? 'true' : 'false'); [...tbody.querySelectorAll('tr')].forEach((row, index) => { const error = row.querySelector('[data-quantity-error]'); if (error) error.textContent = messages.items[index]?.quantity || ''; const input = row.querySelector('[data-field="quantity"]'); if (input) input.setAttribute('aria-invalid', messages.items[index]?.quantity ? 'true' : 'false'); }); if (submitButton) { const valid = canSubmitFormState({ ...state, nominal: nominal.value }); submitButton.disabled = !valid || saving; submitButton.setAttribute('aria-disabled', String(!valid || saving)); submitButton.title = valid ? '' : 'Lengkapi outlet, waktu kirim, petugas, dan seluruh barang wajib.'; } };
  hydrateDraftFields(state, { notesInput: stableNotesInput || notes, nominalInput: nominal });
  render(); decorateReferenceRows(tbody, state); refineConditionalHeader(); refreshValidationFeedback();
  addButton?.addEventListener('click', () => { state = addItem(state); dirty = true; render(); decorateReferenceRows(tbody, state); refineConditionalHeader(); refreshValidationFeedback(); });
  tbody?.addEventListener('input', (event) => { if (shouldSyncMutationField(event.target.dataset.field)) syncRow(event.target); }); tbody?.addEventListener('change', (event) => { if (event.target.dataset.field) syncRow(event.target, ['category', 'unit'].includes(event.target.dataset.field)); });
  tbody?.addEventListener('click', (event) => { const button = event.target.closest('[data-remove-item]'); if (button) { state = removeItem(state, button.closest('tr').dataset.itemId); dirty = true; render(); decorateReferenceRows(tbody, state); refineConditionalHeader(); refreshValidationFeedback(); } const release = event.target.closest('[data-master-reference-release]'); if (release) { state = updateItem(state, release.closest('tr').dataset.itemId, { masterItemId: null }); dirty = true; render(); decorateReferenceRows(tbody, state); refineConditionalHeader(); refreshValidationFeedback(); } });
  tbody?.addEventListener('input', (event) => { const input = event.target.closest('[data-field="name"]'); if (!input) return; const row = input.closest('tr'); let results = row.querySelector('[data-master-reference-results]'); if (!results) { results = document.createElement('div'); results.dataset.masterReferenceResults = '1'; results.className = 'absolute z-20 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow-lg'; input.parentElement.classList.add('relative'); input.parentElement.append(results); } const found = listReferenceItems(localStorage, identity, input.value.trim()); const items = found.ok ? found.items : []; results.innerHTML = items.map((item) => `<button type="button" data-master-reference-option="${html(item.id)}" class="block w-full px-3 py-2 text-left text-xs hover:bg-orange-50">${html(item.name)} <span class="text-slate-400">(${html(item.categoryId)})</span></button>`).join(''); results.classList.toggle('hidden', !items.length); });
  tbody?.addEventListener('click', (event) => { const option = event.target.closest('[data-master-reference-option]'); if (!option) return; const row = option.closest('tr'); const found = listReferenceItems(localStorage, identity, '').items?.find((item) => item.id === option.dataset.masterReferenceOption); if (!found) return; const category = ({ 'cat-dagang': 'Barang Dagangan', 'cat-dus': 'Dus / Duplek', 'cat-aset': 'Aset / Barkas', 'cat-residu': 'Residu / Ex Property' })[found.categoryId]; state = updateItem(state, row.dataset.itemId, { masterItemId: found.id, name: found.name, category }); dirty = true; render(); decorateReferenceRows(tbody, state); refineConditionalHeader(); refreshValidationFeedback(); });
  notes?.addEventListener('input', (event) => { state = updateDocument(state, { shippingNotes: event.target.value }); dirty = true; }); nominal.addEventListener('input', (event) => { state = updateDocument(state, { nominal: event.target.value }); dirty = true; refreshValidationFeedback(); });
  infoInputs[2]?.addEventListener('input', (event) => { state = updateDocument(state, { shipmentAt: toStoredDateTime(event.target.value) }); dirty = true; refreshValidationFeedback(); }); infoInputs[3]?.addEventListener('input', (event) => { state = updateDocument(state, { senderName: event.target.value }); dirty = true; refreshValidationFeedback(); });
  saveButton?.addEventListener('click', (event) => { event.preventDefault(); if (saving) return; saving = true; refreshValidationFeedback(); saveButton.disabled = true; const result = saveDraft(localStorage, { ...state, nominal: nominal.value }, identity); saving = false; saveButton.disabled = false; if (!result.ok) { setMessage(result.error || 'Draft tidak dapat disimpan.', true); return; } state = { ...state, documentId: result.document.id, number: result.document.number, shipmentAt: result.document.shipmentAt || state.shipmentAt, senderName: result.document.senderName || state.senderName, items: result.document.items }; dirty = false; history.replaceState({}, '', `/mutasi/baru?draft=${encodeURIComponent(state.documentId)}`); setMessage(`Draft tersimpan: ${state.number}.`); render(); decorateReferenceRows(tbody, state); refineConditionalHeader(); refreshValidationFeedback(); });
  submitButton?.addEventListener('click', (event) => { event.preventDefault(); if (saving) return; const candidate = { ...state, nominal: nominal.value }; const validation = validateSubmissionFormState(candidate); if (!validation.ok) { setMessage('Lengkapi field wajib sebelum mengirim mutasi.', true); refreshValidationFeedback(); return; } saving = true; refreshValidationFeedback(); const result = directSend(localStorage, toDraftInput(candidate), identity); saving = false; if (!result.ok) { setMessage(result.error || 'Mutasi tidak dapat dikirim.', true); refreshValidationFeedback(); return; } state = { ...state, documentId: result.document.id, number: result.document.number }; dirty = false; submitButton.disabled = true; submitButton.textContent = 'Mutasi Terkirim'; setMessage(`Mutasi ${state.number} tersimpan dan siap diterima outlet tujuan.`); });
  window.addEventListener('beforeunload', (event) => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
}
