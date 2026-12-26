import { SALES_STORAGE_KEY } from '../core/pos-sales.mjs';
import { getIdentity, readSession } from '../core/mock-auth.mjs';

const VERIFIED = new Set(['paid', 'settled', 'verified', 'completed']);
const money = (value) => `Rp ${new Intl.NumberFormat('id-ID').format(value || 0)}`;
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const dateOnly = (value) => String(value || '').slice(0, 10);

export function filterSales(sales, filters = {}) {
  return (Array.isArray(sales) ? sales : []).filter((sale) => {
    const status = String(sale.paymentStatus || sale.status || 'paid').toLowerCase();
    if (!VERIFIED.has(status)) return false;
    if (filters.from && dateOnly(sale.createdAt) < filters.from) return false;
    if (filters.to && dateOnly(sale.createdAt) > filters.to) return false;
    if (filters.outlet && filters.outlet !== 'all' && sale.outlet !== filters.outlet) return false;
    if (filters.status === 'verified' && !VERIFIED.has(status)) return false;
    if (filters.status && filters.status !== 'all' && filters.status !== 'verified' && status !== filters.status) return false;
    const lines = Array.isArray(sale.lines) ? sale.lines : [];
    if (filters.category && filters.category !== 'all' && !lines.some((line) => line.category === filters.category)) return false;
    if (filters.search) { const text = `${sale.id} ${sale.customer || ''} ${sale.cashierId || ''} ${lines.map((line) => `${line.name} ${line.category}`).join(' ')}`.toLowerCase(); if (!text.includes(String(filters.search).toLowerCase())) return false; }
    return true;
  });
}

function filterRecordedSales(sales, filters = {}) {
  const rows = Array.isArray(sales) ? sales : [];
  return rows.filter((sale) => {
    const status = String(sale.paymentStatus || sale.status || 'paid').toLowerCase();
    if (filters.from && dateOnly(sale.createdAt) < filters.from) return false;
    if (filters.to && dateOnly(sale.createdAt) > filters.to) return false;
    if (filters.outlet && filters.outlet !== 'all' && sale.outlet !== filters.outlet) return false;
    if (filters.status === 'verified' && !VERIFIED.has(status)) return false;
    if (filters.status && filters.status !== 'all' && filters.status !== 'verified' && status !== filters.status) return false;
    const lines = Array.isArray(sale.lines) ? sale.lines : [];
    if (filters.category && filters.category !== 'all' && !lines.some((line) => line.category === filters.category)) return false;
    if (filters.search) {
      const text = `${sale.id} ${sale.customer || ''} ${sale.cashierId || ''} ${lines.map((line) => `${line.name} ${line.category}`).join(' ')}`.toLowerCase();
      if (!text.includes(String(filters.search).toLowerCase())) return false;
    }
    return true;
  });
}

export function buildSalesReport(sales, filters = {}) {
  if (!Array.isArray(sales)) return { ok: false, error: 'Data penjualan tidak tersedia.' };
  const filtered = filterRecordedSales(sales, filters);
  const lines = filtered.flatMap((sale) => (Array.isArray(sale.lines) ? sale.lines : []).map((line) => ({ saleId: sale.id, outlet: sale.outlet, name: line.name || 'Barang', category: line.category || 'Tanpa kategori', condition: line.condition || '', quantity: Number(line.quantity) || 0, unit: line.unit || 'unit', value: Number(line.subtotal ?? ((Number(line.quantity) || 0) * (Number(line.unitPrice) || 0))) || 0 })));
  const totalValue = filtered.reduce((sum, sale) => sum + (Number(sale.total) || 0), 0);
  const quantities = {}; lines.forEach((line) => { quantities[line.unit] = (quantities[line.unit] || 0) + line.quantity; });
  const outlets = Object.fromEntries(['MK2', 'MK5'].map((outlet) => { const rows = filtered.filter((sale) => sale.outlet === outlet); return [outlet, { transactions: rows.length, totalValue: rows.reduce((sum, sale) => sum + (Number(sale.total) || 0), 0), quantities: {} }]; }));
  lines.forEach((line) => { outlets[line.outlet].quantities[line.unit] = (outlets[line.outlet].quantities[line.unit] || 0) + line.quantity; });
  const classified = filtered.reduce((result, sale) => { const status = String(sale.paymentStatus || sale.status || 'paid').toLowerCase(); const target = VERIFIED.has(status) ? 'verified' : ['pending', 'awaiting', 'unverified'].includes(status) ? 'pending' : 'unknown'; result[target].push(sale); return result; }, { verified: [], pending: [], unknown: [] });
  const sum = (rows) => rows.reduce((total, sale) => total + (Number(sale.total) || 0), 0);
  const recordedValue = sum(filtered); const verifiedValue = sum(classified.verified); const pendingValue = sum(classified.pending); const unknownValue = sum(classified.unknown);
  return { ok: true, sales: filtered, lines, summary: { totalValue: recordedValue, recordedValue, verifiedValue, pendingValue, unknownValue, transactions: filtered.length, verifiedTransactions: classified.verified.length, pendingTransactions: classified.pending.length, averageValue: filtered.length ? Math.round(recordedValue / filtered.length) : 0, quantities }, outlets };
}

function readSales() { try { const raw = localStorage.getItem(SALES_STORAGE_KEY); if (!raw) return { ok: true, sales: [] }; const data = JSON.parse(raw); return data?.version === 1 && Array.isArray(data.sales) ? { ok: true, sales: data.sales } : { ok: false, error: 'Data penjualan tidak valid.' }; } catch { return { ok: false, error: 'Data penjualan tidak dapat dibaca.' }; } }

export function init() {
  const root = document.querySelector('[data-sales-report]'); if (!root) return;
  const identity = getIdentity(readSession()); const canCompare = identity?.roles?.some((role) => ['Admin', 'Superadmin', 'Management'].includes(role));
  const field = (name) => root.querySelector(`[data-report-${name}], [data-${name}]`); const render = () => { const stored = readSales(); const state = field('state'); if (!stored.ok) { state.textContent = stored.error; return; } const report = buildSalesReport(stored.sales, { search: field('search').value, outlet: field('outlet').value, category: field('category').value, status: field('status').value, from: field('from').value, to: field('to').value }); field('total-value').textContent = money(report.summary.totalValue); field('total-transactions').textContent = report.summary.transactions; field('average-value').textContent = money(report.summary.averageValue); field('quantities').textContent = Object.entries(report.summary.quantities).map(([unit, quantity]) => `${quantity} ${unit}`).join(' · ') || '—'; field('outlet-summary').innerHTML = `${canCompare ? ['MK2', 'MK5'].map((key) => `<div class="flex items-center justify-between text-xs"><span class="font-medium">${key}</span><span>${report.outlets[key].transactions} transaksi</span><b>${money(report.outlets[key].totalValue)}</b></div>`).join('') : '<p class="text-xs text-slate-500">Perbandingan outlet tidak tersedia untuk akun ini.</p>'}<div class="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600"><p>Terverifikasi: <b>${money(report.summary.verifiedValue)}</b></p><p>Pending: <b>${money(report.summary.pendingValue)}</b></p>${report.summary.unknownValue ? `<p>Status tidak dikenal: <b>${money(report.summary.unknownValue)}</b></p>` : ''}</div>`; field('rows').innerHTML = report.lines.length ? report.lines.map((line) => `<tr class="border-b border-slate-100"><td class="px-4 py-3 text-xs font-medium">${esc(line.name)}</td><td class="px-4 py-3 text-xs">${esc(line.category)}</td><td class="px-4 py-3 text-xs">${esc(line.condition || '—')}</td><td class="px-4 py-3 text-xs">${line.quantity}</td><td class="px-4 py-3 text-xs">${esc(line.unit)}</td><td class="px-4 py-3 text-xs font-semibold">${money(line.value)}</td><td class="px-4 py-3 text-xs">${esc(line.outlet)}</td></tr>`).join('') : '<tr><td colspan="7" class="p-10 text-center text-xs text-slate-500">Tidak ada transaksi terverifikasi pada filter ini.</td></tr>'; state.textContent = report.sales.length ? '' : 'Tidak ada transaksi terverifikasi pada filter ini.'; };
  root.querySelectorAll('[data-report-filter]').forEach((element) => element.addEventListener('input', render)); render();
  root.querySelector('[data-report-print]')?.addEventListener('click', () => window.print());
}
