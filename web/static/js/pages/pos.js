// POS Kasir: katalog per kategori, keranjang, pembayaran tunai/transfer, nota.
// State disimpan di memori; saat backend siap, ganti `completePayment` dengan POST /api/pos/transactions.
import { icon } from '../core/icons.js';
import { toast } from '../core/toast.js';
import { openPrint } from '../core/overlay.js';

const money = (v) => `Rp ${new Intl.NumberFormat('id-ID').format(v)}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BTN = 'inline-flex h-9 items-center justify-center gap-2 rounded-lg border px-3.5 text-xs font-medium transition-all duration-200 hover:-translate-y-px disabled:pointer-events-none disabled:opacity-45';
const BTN_PRIMARY = `${BTN} bg-[#ff5a00] text-white border-[#ff5a00] hover:bg-[#e94f00]`;
const TINTS = ['bg-orange-50', 'bg-amber-50', 'bg-blue-50', 'bg-emerald-50'];

const products = JSON.parse(document.getElementById('pos-data').textContent);
const state = {
  query: '', category: '', method: 'Tunai', cash: 150000, customer: '', proof: false, sheet: false,
  cart: { 0: 2, 1: 10 }, // id produk -> qty (sama dengan keranjang awal di versi React)
};
const $ = (s) => document.querySelector(s);
let categoriesHTML;

const items = () => products.map((p, id) => ({ ...p, id })).filter((p) => state.cart[p.id] > 0);
const totals = () => {
  const list = items();
  const itemCount = list.reduce((s, p) => s + state.cart[p.id], 0);
  const total = list.reduce((s, p) => s + p.price * state.cart[p.id], 0);
  return { list, itemCount, total, change: Math.max(0, state.cash - total) };
};
const canPay = ({ total }) => total > 0 && !(state.method === 'Tunai' && state.cash < total) && !(state.method === 'Transfer' && !state.proof);

function cartRow(p) {
  const q = state.cart[p.id];
  return `<div class="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0"><p class="truncate text-xs font-medium">${esc(p.name)}</p>
        <p class="mt-1 text-[10px] text-slate-500">${money(p.price)} / ${esc(p.unit)}</p></div>
      <button aria-label="Hapus ${esc(p.name)}" data-pos="set" data-id="${p.id}" data-qty="0" class="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600">${icon('trash-2', 'size-3.5')}</button>
    </div>
    <div class="mt-3 flex items-center justify-between">
      <div class="flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
        <button aria-label="Kurangi" data-pos="adjust" data-id="${p.id}" data-delta="-1" class="grid size-7 place-items-center rounded-md hover:bg-slate-100">${icon('minus', 'size-3')}</button>
        <span class="w-9 text-center text-xs font-semibold">${q}</span>
        <button aria-label="Tambah" data-pos="adjust" data-id="${p.id}" data-delta="1" class="grid size-7 place-items-center rounded-md hover:bg-slate-100">${icon('plus', 'size-3')}</button>
      </div>
      <b class="text-xs">${money(p.price * q)}</b>
    </div></div>`;
}

function paymentBlock(t) {
  if (state.method === 'Tunai') {
    return `<div>
      <label class="text-[10px] font-medium text-slate-500">Uang diterima</label>
      <input data-pos-cash type="number" value="${state.cash}" class="mt-2 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-right text-xs font-semibold text-slate-800 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100">
      <div class="mt-2 grid grid-cols-3 gap-1.5">${[100000, 200000, 500000].map((a) =>
        `<button data-pos="cash" data-amount="${a}" class="rounded-md border border-slate-200 py-2 text-[10px] hover:border-orange-300 hover:bg-orange-50">${a / 1000} rb</button>`).join('')}</div>
      <div class="mt-3 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2">
        <span class="text-[10px] text-emerald-700">Kembalian</span><b data-pos-change class="text-sm text-emerald-800">${money(t.change)}</b></div></div>`;
  }
  const done = state.proof;
  return `<button data-pos="proof" class="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-xs transition ${done ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-orange-300 bg-orange-50 text-orange-800'}">
    ${icon(done ? 'circle-check' : 'upload')}${done ? 'Bukti transfer terlampir' : 'Unggah bukti transfer'}</button>`;
}

function checkoutHTML() {
  const t = totals();
  const empty = `<div class="grid h-full min-h-[200px] place-items-center text-center"><div>
    <div class="mx-auto grid size-12 place-items-center rounded-full bg-slate-100">${icon('shopping-cart', 'size-5 text-slate-400')}</div>
    <p class="mt-3 text-xs font-medium">Belum ada barang</p>
    <p class="mt-1 text-[10px] text-slate-500">Pilih produk dari katalog untuk memulai.</p></div></div>`;
  const method = (m, ic) => `<button data-pos="method" data-method="${m}" class="flex h-10 items-center justify-center gap-2 rounded-lg border text-xs font-medium transition ${state.method === m ? 'border-orange-500 bg-orange-50 text-orange-800 ring-2 ring-orange-100' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}">${icon(ic)}${m}</button>`;
  return `<div class="flex h-full flex-col">
    <div class="flex items-center justify-between border-b border-slate-200 p-4">
      <div><h2 class="text-sm font-semibold">Pesanan Saat Ini</h2><p class="mt-1 text-[10px] text-slate-500">POS-MK2-261202-049 • ${t.itemCount} item</p></div>
      <button data-pos="clear" class="text-[10px] font-medium text-red-600 disabled:opacity-40" ${t.list.length ? '' : 'disabled'}>Kosongkan</button>
    </div>
    <div class="border-b border-slate-100 p-4">
      <label class="text-[10px] font-medium uppercase tracking-wide text-slate-500">Pelanggan (opsional)</label>
      <div class="relative mt-2">${icon('user-round', 'absolute left-3 top-2.5 size-4 text-slate-400')}
        <input data-pos-customer placeholder="Nama pelanggan" value="${esc(state.customer)}" class="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-800 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"></div>
    </div>
    <div class="min-h-[190px] flex-1 space-y-3 overflow-y-auto p-4">${t.list.length ? t.list.map(cartRow).join('') : empty}</div>
    <div class="border-t border-slate-200 bg-white p-4">
      <div class="space-y-2 text-xs">
        <div class="flex justify-between text-slate-500"><span>Subtotal</span><span>${money(t.total)}</span></div>
        <div class="flex items-end justify-between border-t border-dashed border-slate-200 pt-3"><span class="font-medium">Total Pembayaran</span><b class="text-xl tracking-tight">${money(t.total)}</b></div>
      </div>
      <div class="my-4 grid grid-cols-2 gap-2">${method('Tunai', 'wallet-cards')}${method('Transfer', 'credit-card')}</div>
      ${paymentBlock(t)}
      <button data-pos="pay" ${canPay(t) ? '' : 'disabled'} class="${BTN_PRIMARY} mt-4 h-11 w-full text-sm shadow-lg shadow-orange-200">${icon('printer')}Bayar ${money(t.total)}</button>
    </div></div>`;
}

function productCard(p) {
  const q = state.cart[p.id] || 0;
  return `<button data-pos="adjust" data-id="${p.id}" data-delta="1" class="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition duration-200 hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-lg hover:shadow-orange-100/60">
    <div class="relative flex h-24 items-center justify-center ${TINTS[p.id % 4]}">${icon('package-check', 'size-9 text-orange-300')}
      <span class="absolute right-2 top-2 rounded-md bg-white/80 px-2 py-1 text-[9px] font-medium text-slate-600 backdrop-blur">${p.stock} ${esc(p.unit)}</span>
      ${q > 0 ? `<span class="absolute left-2 top-2 grid size-6 place-items-center rounded-full bg-orange-500 text-[10px] font-bold text-white">${q}</span>` : ''}</div>
    <div class="p-3">
      <p class="line-clamp-2 min-h-9 text-xs font-semibold leading-relaxed text-slate-800">${esc(p.name)}</p>
      <p class="mt-1 truncate text-[9px] text-slate-400">FIFO • ${esc(p.origin)}</p>
      <div class="mt-3 flex items-end justify-between">
        <div><p class="text-sm font-semibold text-orange-700">${money(p.price)}</p><p class="text-[9px] text-slate-400">per ${esc(p.unit)}</p></div>
        <span class="grid size-8 place-items-center rounded-lg bg-orange-50 text-orange-700 transition group-hover:bg-orange-500 group-hover:text-white">${icon('plus')}</span>
      </div></div></button>`;
}

const filtered = () => products.map((p, id) => ({ ...p, id })).filter((p) =>
  p.category === state.category && `${p.name} ${p.category} ${p.origin}`.toLowerCase().includes(state.query.toLowerCase()));

function renderProducts() {
  const list = filtered();
  $('#pos-grid').innerHTML = list.length
    ? list.map(productCard).join('')
    : '<section class="rounded-xl border border-slate-200 bg-white"><div class="p-10 text-center text-xs text-slate-500">Tidak ada produk yang sesuai dengan pencarian.</div></section>';
  $('#pos-grid').className = list.length ? 'grid gap-3 sm:grid-cols-2 2xl:grid-cols-3' : '';
  $('#pos-count').textContent = `${list.length} produk • Hanya stok Available yang ditampilkan`;
}

function renderCatalog() {
  const box = $('#pos-catalog');
  if (!state.category) { box.innerHTML = categoriesHTML; return; }
  box.innerHTML = `
    <section class="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,.025)]">
      <div class="flex flex-col gap-3 lg:flex-row">
        <button data-pos="back" class="flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-medium hover:bg-slate-50">${icon('chevron-right', 'size-4 rotate-180')}Semua Kategori</button>
        <div class="relative flex-1">${icon('search', 'absolute left-3 top-3 size-4 text-slate-400')}
          <input id="pos-search" autofocus placeholder="Cari barang dalam ${esc(state.category)}..." class="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100">
          <span class="absolute right-3 top-3 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] text-slate-400">F2</span></div>
      </div></section>
    <div class="mb-3 flex items-end justify-between"><div>
      <p class="text-[10px] font-medium uppercase tracking-[0.12em] text-orange-600">Kategori aktif</p>
      <h2 class="mt-1 text-lg font-semibold tracking-tight">${esc(state.category)}</h2>
      <p id="pos-count" class="mt-1 text-[10px] text-slate-500"></p></div>
      <button data-toast='["Urutan diubah","Produk diurutkan dari stok terbanyak."]' class="flex items-center gap-1 text-[10px] text-slate-500">Stok terbanyak ${icon('chevron-down', 'size-3')}</button></div>
    <div id="pos-grid"></div>`;
  renderProducts();
  $('#pos-search').focus();
}

function renderCheckout() {
  const t = totals();
  $('#pos-checkout').innerHTML = checkoutHTML();
  const root = $('#pos-mobile-root');
  root.innerHTML = `<button data-pos="sheet-open" class="fixed bottom-4 left-4 right-4 z-30 flex h-14 items-center justify-between rounded-xl bg-slate-900 px-5 text-white shadow-2xl xl:hidden">
      <span class="flex items-center gap-3 text-xs"><span class="grid size-8 place-items-center rounded-lg bg-orange-500 font-semibold">${t.itemCount}</span>Lihat pesanan</span><b>${money(t.total)}</b></button>` +
    (state.sheet ? `<div class="fixed inset-0 z-50 bg-slate-950/40 xl:hidden"><div class="absolute inset-x-0 bottom-0 max-h-[92vh] overflow-y-auto rounded-t-2xl bg-white">
      <button aria-label="Tutup checkout" data-pos="sheet-close" class="absolute right-3 top-3 z-10 rounded-lg bg-slate-100 p-2">${icon('x')}</button>${checkoutHTML()}</div></div>` : '');
}
const render = () => { renderCheckout(); if (state.category) renderProducts(); };

function completePayment() {
  const t = totals();
  const tpl = $('#tpl-receipt-base').content.cloneNode(true);
  const q = (k) => tpl.querySelectorAll(`[data-r="${k}"]`);
  q('number').forEach((n) => (n.textContent = 'POS-MK2-261202-049'));
  q('method')[0].textContent = state.method;
  q('total')[0].textContent = money(t.total);
  q('received')[0].textContent = money(state.method === 'Tunai' ? state.cash : t.total);
  q('change')[0].textContent = money(state.method === 'Tunai' ? t.change : 0);
  const box = q('lines')[0], proto = box.firstElementChild.cloneNode(true);
  box.replaceChildren(...t.list.map((p) => {
    const row = proto.cloneNode(true), qty = state.cart[p.id];
    row.querySelector('span').textContent = p.name;
    row.querySelector('b').textContent = money(p.price * qty);
    row.querySelector('p').textContent = `${p.category} • ${qty} ${p.unit} × ${money(p.price)}`;
    return row;
  }));
  openPrint(tpl);
  toast('Pembayaran berhasil', `Transaksi ${state.method} sebesar ${money(t.total)} selesai dan nota siap dicetak.`);
  Object.assign(state, { cart: {}, sheet: false, customer: '' });
  render();
}

export function init() {
  categoriesHTML = $('#pos-catalog').innerHTML;
  render();

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-pos], [data-category]');
    if (!el) return;
    if (el.dataset.category) { state.category = el.dataset.category; state.query = ''; renderCatalog(); return; }
    const { pos, id, delta, qty, method, amount } = el.dataset;
    if (pos === 'adjust') state.cart[id] = Math.max(0, (state.cart[id] || 0) + Number(delta));
    else if (pos === 'set') state.cart[id] = Number(qty);
    else if (pos === 'clear') state.cart = {};
    else if (pos === 'method') state.method = method;
    else if (pos === 'cash') state.cash = Number(amount);
    else if (pos === 'proof') { state.proof = true; toast('Bukti transfer ditambahkan', 'Bukti siap diverifikasi setelah pembayaran.'); }
    else if (pos === 'back') { state.category = ''; state.query = ''; renderCatalog(); }
    else if (pos === 'sheet-open') state.sheet = true;
    else if (pos === 'sheet-close') state.sheet = false;
    else if (pos === 'pay') return completePayment();
    render();
  });

  // Input teks tidak me-render ulang seluruh panel agar fokus ketikan tidak hilang.
  document.addEventListener('input', (e) => {
    if (e.target.matches('#pos-search')) { state.query = e.target.value; renderProducts(); }
    else if (e.target.matches('[data-pos-customer]')) state.customer = e.target.value;
    else if (e.target.matches('[data-pos-cash]')) {
      state.cash = Number(e.target.value);
      const t = totals();
      document.querySelectorAll('[data-pos-change]').forEach((n) => (n.textContent = money(t.change)));
      document.querySelectorAll('[data-pos="pay"]').forEach((b) => (b.disabled = !canPay(t)));
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F2') { e.preventDefault(); $('#pos-search')?.focus(); }
  });
}
