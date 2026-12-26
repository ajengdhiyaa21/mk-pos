import { MUTATION_STORAGE_KEY, listDocuments } from '../core/mutation-storage.mjs';
import { RECEIPT_STORAGE_KEY, deriveReceivingStatus } from '../core/receipt-storage.mjs';
import { getIdentity, readSession } from '../core/mock-auth.mjs';

const dateOnly = (value) => String(value || '').slice(0, 10);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

export function filterMutationDocuments(documents, filters = {}) {
  return (Array.isArray(documents) ? documents : []).filter((document) => {
    if (document.status === 'Draft') return false;
    if (filters.from && dateOnly(document.shipmentAt || document.createdAt) < filters.from) return false;
    if (filters.to && dateOnly(document.shipmentAt || document.createdAt) > filters.to) return false;
    if (filters.origin && filters.origin !== 'all' && document.originOutlet !== filters.origin) return false;
    if (filters.destination && filters.destination !== 'all' && document.destinationOutlet !== filters.destination) return false;
    if (filters.status && filters.status !== 'all' && document.reportStatus !== filters.status) return false;
    if (filters.search) { const text = `${document.number} ${document.originOutlet} ${document.destinationOutlet} ${document.senderName} ${(document.items || []).map((item) => item.name).join(' ')}`.toLowerCase(); if (!text.includes(String(filters.search).toLowerCase())) return false; }
    return true;
  });
}

function summarize(document, receipts) {
  const relevant = receipts.filter((receipt) => receipt.sourceDocumentId === document.id);
  const lifecycle = deriveReceivingStatus(document, relevant).status;
  const items = (document.items || []).map((item) => { const receipt = relevant.find((value) => value.sourceItemId === item.id); return { ...item, actual: Number(receipt?.actualQuantity || 0), approved: Number(receipt?.approvedQuantity || 0), hold: Number(receipt?.holdQuantity || 0), rejected: Number(receipt?.rejectedQuantity || 0), shortage: Number(receipt?.openShortageQuantity || 0), excess: Number(receipt?.unconfirmedExcessQuantity || 0), examined: Boolean(receipt) }; });
  return { ...document, reportStatus: lifecycle, items, receiptProgress: { actual: items.reduce((sum, item) => sum + item.actual, 0), approved: items.reduce((sum, item) => sum + item.approved, 0), hold: items.reduce((sum, item) => sum + item.hold, 0), shortage: items.reduce((sum, item) => sum + item.shortage, 0), excess: items.reduce((sum, item) => sum + item.excess, 0), examined: items.every((item) => item.examined) }, discrepancy: items.some((item) => item.hold || item.rejected || item.shortage || item.excess) };
}

export function buildMutationReport(documents, receipts = [], filters = {}) {
  if (!Array.isArray(documents)) return { ok: false, error: 'Data mutasi tidak tersedia.' };
  const rows = filterMutationDocuments((documents || []).map((document) => summarize(document, Array.isArray(receipts) ? receipts : [])), filters);
  const summary = { total: rows.length, inTransit: rows.filter((row) => row.reportStatus === 'Dalam Pengiriman').length, receiving: rows.filter((row) => row.reportStatus === 'Dalam Penerimaan').length, completed: rows.filter((row) => row.reportStatus === 'Selesai').length, discrepancies: rows.filter((row) => row.discrepancy).length };
  const quantitySummary = {}; rows.forEach((row) => row.items.forEach((item) => { quantitySummary[item.unit] ||= { shipped: 0, actual: 0, approved: 0 }; quantitySummary[item.unit].shipped += Number(item.quantity) || 0; quantitySummary[item.unit].actual += item.actual; quantitySummary[item.unit].approved += item.approved; }));
  return { ok: true, rows, summary, quantitySummary };
}

function readCollection(key) { try { const raw = localStorage.getItem(key); if (!raw) return { ok: true, data: key === MUTATION_STORAGE_KEY ? { version: 1, documents: [] } : { schemaVersion: 1, receipts: [] } }; const data = JSON.parse(raw); const valid = key === MUTATION_STORAGE_KEY ? Array.isArray(data.documents) : Array.isArray(data.receipts); return valid ? { ok: true, data } : { ok: false, error: 'Data penyimpanan tidak valid.' }; } catch { return { ok: false, error: 'Data penyimpanan tidak dapat dibaca.' }; } }

export function init() {
  const root = document.querySelector('[data-mutation-report]'); if (!root) return;
  const identity = getIdentity(readSession()); const fields = (name) => root.querySelector(`[data-mutation-${name}]`); const render = () => { const actor = { id: identity?.id, outlet: identity?.outlet }; const documents = readCollection(MUTATION_STORAGE_KEY); const receipts = readCollection(RECEIPT_STORAGE_KEY); const listed = documents.ok ? listDocuments(localStorage, actor) : documents; const state = fields('state'); if (!documents.ok || !receipts.ok || !listed.ok) { state.textContent = 'Data laporan mutasi tidak dapat dibaca.'; return; } const report = buildMutationReport(listed.documents, receipts.data.receipts, { search: fields('search').value, origin: fields('origin').value, destination: fields('destination').value, status: fields('status').value, from: fields('from').value, to: fields('to').value }); fields('total').textContent = report.summary.total; fields('in-transit').textContent = report.summary.inTransit; fields('receiving').textContent = report.summary.receiving; fields('completed').textContent = report.summary.completed; fields('discrepancies').textContent = report.summary.discrepancies; fields('rows').innerHTML = report.rows.length ? report.rows.map((row) => `<tr class="border-b border-slate-100"><td class="px-4 py-3 text-xs font-medium">${esc(row.number)}</td><td class="px-4 py-3 text-xs">${esc(dateOnly(row.shipmentAt || row.createdAt))}</td><td class="px-4 py-3 text-xs">${esc(row.originOutlet)} → ${esc(row.destinationOutlet)}</td><td class="px-4 py-3 text-xs">${esc(row.senderName)}</td><td class="px-4 py-3 text-xs">${row.items.length}</td><td class="px-4 py-3 text-xs">${esc(row.reportStatus)}</td><td class="px-4 py-3 text-xs">${row.discrepancy ? 'Perlu tindak lanjut' : '—'}</td></tr>`).join('') : '<tr><td colspan="7" class="p-10 text-center text-xs text-slate-500">Tidak ada dokumen mutasi pada filter ini.</td></tr>'; state.textContent = report.rows.length ? '' : 'Tidak ada dokumen mutasi pada filter ini.'; };
  root.querySelectorAll('[data-mutation-filter]').forEach((element) => element.addEventListener('input', render)); root.querySelector('[data-mutation-print]')?.addEventListener('click', () => window.print()); root.addEventListener('click', (event) => { const button = event.target.closest('[data-mutation-detail]'); if (!button) return; const stored = readCollection(MUTATION_STORAGE_KEY); const receipts = readCollection(RECEIPT_STORAGE_KEY); const listed = stored.ok ? listDocuments(localStorage, { id: identity?.id, outlet: identity?.outlet }) : null; const document = listed?.documents?.find((value) => value.id === button.dataset.mutationDetail); if (!document || !receipts.ok) return; const detail = summarize(document, receipts.data.receipts); fields('detail').innerHTML = `<h2 class="text-sm font-semibold text-slate-900">${esc(detail.number)}</h2><p class="mt-1 text-xs text-slate-500">${esc(detail.originOutlet)} → ${esc(detail.destinationOutlet)} · ${esc(detail.reportStatus)}</p><div class="mt-4 overflow-x-auto"><table class="min-w-[760px] w-full text-left text-xs"><thead class="bg-slate-50"><tr><th class="px-3 py-2">Barang</th><th class="px-3 py-2">Dikirim</th><th class="px-3 py-2">Aktual</th><th class="px-3 py-2">Disetujui</th><th class="px-3 py-2">Hold</th><th class="px-3 py-2">Ditolak</th><th class="px-3 py-2">Selisih</th></tr></thead><tbody>${detail.items.map((item) => `<tr class="border-b border-slate-100"><td class="px-3 py-2">${esc(item.name)}</td><td class="px-3 py-2">${item.quantity} ${esc(item.unit)}</td><td class="px-3 py-2">${item.actual}</td><td class="px-3 py-2">${item.approved}</td><td class="px-3 py-2">${item.hold}</td><td class="px-3 py-2">${item.rejected}</td><td class="px-3 py-2">${item.shortage || item.excess || '—'}</td></tr>`).join('')}</tbody></table></div>`; fields('detail-panel').hidden = false; }); render();
}
