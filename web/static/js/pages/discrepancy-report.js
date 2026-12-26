import { MUTATION_STORAGE_KEY, listDocuments } from '../core/mutation-storage.mjs';
import { RECEIPT_STORAGE_KEY } from '../core/receipt-storage.mjs';
import { getIdentity, readSession } from '../core/mock-auth.mjs';

const dateOnly = (value) => String(value || '').slice(0, 10);
const number = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const addQuantity = (target, unit, value) => { if (value) target[unit] = (target[unit] || 0) + value; };

function readCollection(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { ok: true, data: key === MUTATION_STORAGE_KEY ? { documents: [] } : { receipts: [] } };
    const data = JSON.parse(raw);
    const valid = key === MUTATION_STORAGE_KEY ? Array.isArray(data.documents) : Array.isArray(data.receipts);
    return valid ? { ok: true, data } : { ok: false, error: 'Data penyimpanan tidak valid.' };
  } catch { return { ok: false, error: 'Data penyimpanan tidak dapat dibaca.' }; }
}

function buildRows(documents, receipts) {
  const rows = [];
  let unexaminedItems = 0;
  documents.filter((doc) => doc.status !== 'Draft').forEach((doc) => (doc.items || []).forEach((item) => {
    const receipt = receipts.find((value) => value.sourceDocumentId === doc.id && value.sourceItemId === item.id);
    if (!receipt) { unexaminedItems += 1; return; }
    const quantities = {
      shipped: number(item.quantity), actual: number(receipt.actualQuantity), approved: number(receipt.approvedQuantity),
      hold: number(receipt.holdQuantity), rejected: number(receipt.rejectedQuantity), shortage: number(receipt.openShortageQuantity),
      excess: number(receipt.unconfirmedExcessQuantity), resolvedShortage: number(receipt.resolvedShortageQuantity),
    };
    const historical = quantities.rejected || quantities.resolvedShortage;
    const outstanding = quantities.hold || quantities.shortage || quantities.excess;
    if (!historical && !outstanding) return;
    rows.push({ id: `${doc.id}:${item.id}`, documentId: doc.id, itemId: item.id, number: doc.number, shipmentAt: doc.shipmentAt || doc.createdAt, originOutlet: doc.originOutlet, destinationOutlet: doc.destinationOutlet, itemName: item.name || receipt.itemName, category: item.category || receipt.category || '', unit: item.unit || receipt.unit, quantities, receipt, status: outstanding ? 'outstanding' : 'resolved', type: quantities.shortage ? 'shortage' : quantities.excess ? 'excess' : quantities.hold ? 'hold' : 'rejected' });
  }));
  return { rows, unexaminedItems };
}

export function filterDiscrepancyRows(rows, filters = {}) {
  return (Array.isArray(rows) ? rows : []).filter((row) => {
    if (filters.from && dateOnly(row.shipmentAt) < filters.from) return false;
    if (filters.to && dateOnly(row.shipmentAt) > filters.to) return false;
    if (filters.origin && filters.origin !== 'all' && row.originOutlet !== filters.origin) return false;
    if (filters.destination && filters.destination !== 'all' && row.destinationOutlet !== filters.destination) return false;
    if (filters.category && filters.category !== 'all' && row.category !== filters.category) return false;
    if (filters.type && filters.type !== 'all' && row.type !== filters.type) return false;
    if (filters.state && filters.state !== 'all' && row.status !== filters.state) return false;
    if (filters.search && !`${row.number} ${row.itemName} ${row.category} ${row.originOutlet} ${row.destinationOutlet}`.toLowerCase().includes(String(filters.search).toLowerCase())) return false;
    return true;
  });
}

export function buildDiscrepancyReport(documents, receipts = [], filters = {}) {
  if (!Array.isArray(documents)) return { ok: false, error: 'Data mutasi tidak tersedia.' };
  const built = buildRows(documents, Array.isArray(receipts) ? receipts : []);
  const rows = filterDiscrepancyRows(built.rows, filters);
  const shortageQuantity = {}, excessQuantity = {}, holdQuantity = {}, rejectedQuantity = {};
  rows.forEach((row) => { addQuantity(shortageQuantity, row.unit, row.quantities.shortage); addQuantity(excessQuantity, row.unit, row.quantities.excess); addQuantity(holdQuantity, row.unit, row.quantities.hold); addQuantity(rejectedQuantity, row.unit, row.quantities.rejected); });
  return { ok: true, rows, summary: { outstandingDocuments: new Set(rows.filter((row) => row.status === 'outstanding').map((row) => row.documentId)).size, outstandingItems: rows.filter((row) => row.status === 'outstanding').length, resolvedItems: rows.filter((row) => row.status === 'resolved').length, unexaminedItems: built.unexaminedItems, shortageQuantity, excessQuantity, holdQuantity, rejectedQuantity } };
}

export function buildDiscrepancyDetail(document, receipts = [], itemId = null) {
  if (!document?.id) return { ok: false, error: 'Dokumen mutasi tidak tersedia.' };
  const receipt = (Array.isArray(receipts) ? receipts : []).find((value) => value.sourceDocumentId === document.id && (!itemId || value.sourceItemId === itemId));
  const item = (document.items || []).find((value) => value.id === (itemId || receipt?.sourceItemId));
  if (!receipt || !item) return { ok: false, error: 'Detail selisih tidak tersedia.' };
  const itemState = { ...item, actual: number(receipt.actualQuantity), approved: number(receipt.approvedQuantity), hold: number(receipt.holdQuantity), rejected: number(receipt.rejectedQuantity), shortage: number(receipt.openShortageQuantity), excess: number(receipt.unconfirmedExcessQuantity), resolvedShortage: number(receipt.resolvedShortageQuantity), remainingShortage: number(receipt.openShortageQuantity) };
  const events = (Array.isArray(receipt.events) ? receipt.events : []).map((event) => ({ id: event.id, type: event.type || 'Tidak tersedia', at: event.at || null, actor: event.actorId || 'Tidak tersedia', quantity: event.quantity ?? event.actualQuantity ?? null, unit: event.unit || receipt.unit || item.unit || 'Tidak tersedia', reason: event.reason || null })).filter((event) => event.id && event.at).sort((a, b) => String(a.at).localeCompare(String(b.at)) || String(a.id).localeCompare(String(b.id)));
  return { ok: true, document, item: itemState, receipt, events };
}

function formatQuantities(values) { return Object.entries(values || {}).map(([unit, value]) => `${value} ${unit}`).join(' · ') || '0'; }
function detailMarkup(row) { const events = Array.isArray(row.receipt.events) ? row.receipt.events : []; return `<h2 class="text-sm font-semibold text-slate-900">${esc(row.number)} · ${esc(row.itemName)}</h2><p class="mt-1 text-xs text-slate-500">${esc(row.originOutlet)} → ${esc(row.destinationOutlet)} · ${esc(row.category)} · ${esc(row.unit)}</p><div class="mt-4 grid gap-3 sm:grid-cols-4">${[['Dikirim', row.quantities.shipped], ['Aktual', row.quantities.actual], ['Disetujui', row.quantities.approved], ['Hold', row.quantities.hold], ['Ditolak', row.quantities.rejected], ['Selisih', row.quantities.shortage], ['Lebih kirim', row.quantities.excess], ['Selisih selesai', row.quantities.resolvedShortage]].map(([label, value]) => `<div class="rounded-lg border border-slate-200 bg-slate-50 p-3"><p class="text-[10px] text-slate-500">${label}</p><p class="mt-1 text-sm font-semibold text-slate-900">${value} ${esc(row.unit)}</p></div>`).join('')}</div><h3 class="mt-5 text-xs font-semibold text-slate-800">Riwayat penerimaan</h3>${events.length ? `<ul class="mt-2 space-y-2">${events.map((event) => `<li class="rounded-lg border border-slate-100 px-3 py-2 text-xs"><span class="font-medium text-slate-800">${esc(event.type)}</span><span class="ml-2 text-slate-500">${esc(event.at || '')} · ${esc(event.actorId || '—')}</span>${event.reason ? `<p class="mt-1 text-slate-600">${esc(event.reason)}</p>` : ''}</li>`).join('')}</ul>` : '<p class="mt-2 text-xs text-slate-500">Belum ada detail event yang tersimpan.</p>'}`; }
function detailMarkupV2(row) { const detail = buildDiscrepancyDetail(row.document, [row.receipt], row.itemId); if (!detail.ok) return `<p class="text-xs text-slate-500">${esc(detail.error)}</p>`; const item = detail.item; const events = detail.events; return `<h2 class="text-sm font-semibold text-slate-900">${esc(row.number)} · ${esc(item.name)}</h2><p class="mt-1 text-xs text-slate-500">${esc(row.originOutlet)} → ${esc(row.destinationOutlet)} · ${esc(item.category || row.category)} · ${esc(item.unit)}</p><div class="mt-4 grid gap-3 sm:grid-cols-4">${[['Dikirim', item.quantity], ['Aktual', item.actual], ['Disetujui', item.approved], ['Hold', item.hold], ['Ditolak', item.rejected], ['Shortage tersisa', item.remainingShortage], ['Excess', item.excess], ['Shortage selesai', item.resolvedShortage]].map(([label, value]) => `<div class="rounded-lg border border-slate-200 bg-slate-50 p-3"><p class="text-[10px] text-slate-500">${label}</p><p class="mt-1 text-sm font-semibold text-slate-900">${value} ${esc(item.unit)}</p></div>`).join('')}</div><h3 class="mt-5 text-xs font-semibold text-slate-800">Riwayat penerimaan dan penyelesaian</h3>${events.length ? `<ul class="mt-2 space-y-2">${events.map((event) => `<li class="rounded-lg border border-slate-100 px-3 py-2 text-xs"><span class="font-medium text-slate-800">${esc(event.type)}</span><span class="ml-2 text-slate-500">${esc(event.at)} · ${esc(event.actor)}</span>${event.quantity == null ? '' : `<span class="ml-2 text-slate-500">${event.quantity} ${esc(event.unit)}</span>`}${event.reason ? `<p class="mt-1 text-slate-600">${esc(event.reason)}</p>` : ''}</li>`).join('')}</ul>` : '<p class="mt-2 text-xs text-slate-500">Belum ada detail event yang tersimpan.</p>'}`; }

export function init() {
  const root = document.querySelector('[data-discrepancy-report]'); if (!root) return;
  const identity = getIdentity(readSession()); const field = (name) => root.querySelector(`[data-discrepancy-${name}]`); const state = field('state');
  const render = () => {
    const mutations = readCollection(MUTATION_STORAGE_KEY), receipts = readCollection(RECEIPT_STORAGE_KEY); const listed = mutations.ok ? listDocuments(localStorage, { id: identity?.id, outlet: identity?.outlet }) : mutations;
    if (!mutations.ok || !receipts.ok || !listed.ok) { state.textContent = mutations.error || receipts.error || listed.error || 'Data laporan tidak dapat dibaca.'; field('rows').innerHTML = '<tr><td colspan="14" class="p-10 text-center text-xs text-slate-500">Data laporan tidak dapat dibaca.</td></tr>'; return; }
    const report = buildDiscrepancyReport(listed.documents, receipts.data.receipts, { search: field('search').value, from: field('from').value, to: field('to').value, origin: field('origin').value, destination: field('destination').value, category: field('category').value, type: field('type').value, state: field('status').value });
    field('documents').textContent = report.summary.outstandingDocuments; field('items').textContent = report.summary.outstandingItems; field('shortage').textContent = formatQuantities(report.summary.shortageQuantity); field('excess').textContent = formatQuantities(report.summary.excessQuantity); field('hold').textContent = formatQuantities(report.summary.holdQuantity); field('resolved').textContent = report.summary.resolvedItems;
    state.textContent = report.rows.length ? '' : (report.summary.unexaminedItems ? `Belum ada selisih terkonfirmasi. ${report.summary.unexaminedItems} item belum diperiksa.` : 'Tidak ada selisih pada filter ini.');
    field('rows').innerHTML = report.rows.length ? report.rows.map((row) => `<tr class="border-b border-slate-100 align-top"><td class="px-3 py-3 text-xs font-medium">${esc(row.number)}</td><td class="px-3 py-3 text-xs">${esc(row.originOutlet)} → ${esc(row.destinationOutlet)}</td><td class="px-3 py-3 text-xs">${esc(row.itemName)}<div class="mt-1 text-[10px] text-slate-500">${esc(row.category)}</div></td><td class="px-3 py-3 text-xs">${row.quantities.shipped} ${esc(row.unit)}</td><td class="px-3 py-3 text-xs">${row.quantities.actual} / ${row.quantities.approved}</td><td class="px-3 py-3 text-xs">${row.quantities.hold}</td><td class="px-3 py-3 text-xs">${row.quantities.rejected}</td><td class="px-3 py-3 text-xs">${row.quantities.shortage}</td><td class="px-3 py-3 text-xs">${row.quantities.excess}</td><td class="px-3 py-3 text-xs">${esc(row.unit)}</td><td class="px-3 py-3 text-xs"><span class="rounded-md px-2 py-1 text-[10px] ${row.status === 'outstanding' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}">${row.status === 'outstanding' ? 'Outstanding' : 'Resolved'}</span></td><td class="px-3 py-3 text-xs"><button class="font-medium text-orange-700 hover:text-orange-800 focus:outline-none focus:ring-2 focus:ring-orange-200" data-discrepancy-detail="${esc(row.id)}">Lihat detail</button></td></tr>`).join('') : '<tr><td colspan="12" class="p-10 text-center text-xs text-slate-500">Tidak ada data selisih.</td></tr>';
  };
  root.querySelectorAll('[data-discrepancy-filter]').forEach((element) => element.addEventListener('input', render)); root.querySelector('[data-discrepancy-print]')?.addEventListener('click', () => window.print()); root.addEventListener('click', (event) => { const button = event.target.closest('[data-discrepancy-detail]'); if (!button) return; const mutations = readCollection(MUTATION_STORAGE_KEY), receipts = readCollection(RECEIPT_STORAGE_KEY), listed = mutations.ok ? listDocuments(localStorage, { id: identity?.id, outlet: identity?.outlet }) : null; const report = listed?.ok && receipts.ok ? buildDiscrepancyReport(listed.documents, receipts.data.receipts) : null; const row = report?.rows.find((value) => value.id === button.dataset.discrepancyDetail); if (row) { field('detail').innerHTML = detailMarkupV2(row); field('detail-panel').hidden = false; field('detail-panel').scrollIntoView({ block: 'nearest' }); } }); render();
}
