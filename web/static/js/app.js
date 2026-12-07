// Entry point. Memuat perilaku global lalu modul khusus halaman (data-page pada <body>).
import { initSidebar } from './core/sidebar.js';
import { initActions } from './core/actions.js';
import { initTableSearch } from './core/table-search.js';
import { ROUTE_PERMISSIONS, canAccessPath, getIdentity, getLandingPath, hasPermission, isSessionValid, login, logout, readSession, saveSession } from './core/mock-auth.mjs';

const PAGE_MODULES = {
  pos: './pages/pos.js',
  'mutation-new': './pages/mutation-form.js',
  'mutation-in': './pages/receiving.js',
  discrepancy: './pages/discrepancy.js',
  'sales-report': './pages/reports.js',
};

initSidebar();
initActions();
initTableSearch();

const page = document.body.dataset.page;
function sessionOrNull() {
  const session = readSession();
  return session && isSessionValid(session) ? session : null;
}

function setupLogin() {
  const form = document.getElementById('login-form');
  if (!form) return;
  const existing = sessionOrNull();
  if (existing) { window.location.replace(getLandingPath(existing)); return; }
  const password = document.getElementById('password');
  const toggle = document.getElementById('password-toggle');
  const error = document.getElementById('login-error');
  const submit = document.getElementById('login-submit');
  toggle?.addEventListener('click', () => {
    const visible = password.type === 'text';
    password.type = visible ? 'password' : 'text';
    toggle.textContent = visible ? 'Tampilkan' : 'Sembunyikan';
    toggle.setAttribute('aria-label', visible ? 'Tampilkan password' : 'Sembunyikan password');
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    error.classList.add('hidden');
    const result = login(form.elements.username.value, form.elements.password.value);
    if (!result.ok) { error.textContent = result.message; error.classList.remove('hidden'); return; }
    submit.disabled = true; submit.textContent = 'Memeriksa…';
    if (!saveSession(result.session)) { error.textContent = 'Sesi tidak dapat disimpan di browser ini.'; error.classList.remove('hidden'); submit.disabled = false; submit.textContent = 'Masuk'; return; }
    window.location.replace(getLandingPath(result.session));
  });
}

function setupProtectedShell() {
  const session = sessionOrNull();
  if (!session) { window.location.replace('/login'); return false; }
  if (!canAccessPath(session, window.location.pathname)) { window.location.replace('/akses-ditolak'); return false; }
  const identity = getIdentity(session);
  const workspace = document.querySelector('[data-auth-workspace]');
  if (window.location.pathname === '/') {
    const main = document.getElementById('app-main');
    if (main) {
      const links = [
        ['mutation-out', '/mutasi-keluar', 'Mutasi Keluar'],
        ['mutation-in', '/mutasi-masuk', 'Mutasi Masuk'],
        ['pos', '/pos', 'POS Kasir'],
        ['sales-report', '/laporan-penjualan', 'Laporan Penjualan'],
        ['mutation-report', '/laporan-mutasi', 'Laporan Mutasi Antar Outlet'],
        ['activity-log', '/log-aktivitas', 'Log Aktivitas'],
      ].filter(([permission]) => hasPermission(session, permission));
      main.innerHTML = `<section class="rounded-xl border border-slate-200 bg-white p-6"><p class="text-xs font-medium text-[#ea580c]">Ruang kerja simulasi</p><h1 class="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Halo, ${identity.displayName}</h1><p class="mt-2 max-w-xl text-sm leading-6 text-slate-500">Dashboard ini menampilkan orientasi sesuai kewenangan simulasi Anda. Analytics dan data lintas transaksi dikembangkan pada P6.</p><div class="mt-6 grid gap-2 sm:grid-cols-2">${links.map(([, href, label]) => `<a href="${href}" class="rounded-lg border border-slate-200 px-3 py-3 text-sm font-medium text-slate-700 hover:border-orange-200 hover:bg-[#fff1e8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ea580c]">${label}</a>`).join('')}</div></section>`;
    }
  }
  document.querySelectorAll('#sidebar a[data-permission][href]').forEach((link) => {
    const permission = ROUTE_PERMISSIONS[link.getAttribute('href')];
    if (!permission || !hasPermission(session, permission)) link.remove();
  });
  document.querySelectorAll('[data-sidebar-section]').forEach((section) => {
    if (!section.querySelector('a[data-permission][href]')) section.hidden = true;
  });
  const profile = document.querySelector('[data-auth-profile]');
  profile?.querySelector('[data-auth-name]')?.replaceChildren(document.createTextNode(identity.displayName));
  profile?.querySelector('[data-auth-role]')?.replaceChildren(document.createTextNode(identity.roles.join(' + ')));
  profile?.querySelector('[data-auth-outlet]')?.replaceChildren(document.createTextNode(identity.outlet));
  profile?.querySelector('[data-auth-initials]')?.replaceChildren(document.createTextNode(identity.displayName.split(' ').map((part) => part[0]).join('').slice(0, 2)));
  document.querySelectorAll('[data-auth-logout]').forEach((button) => button.addEventListener('click', () => { logout(); window.location.replace('/login'); }));
  if (window.location.pathname === '/laporan-selisih') renderDiscrepancyMonitoring();
  if (workspace) workspace.hidden = false;
  window.addEventListener('pageshow', () => { if (!sessionOrNull()) window.location.replace('/login'); });
  return true;
}

function renderDiscrepancyMonitoring() {
  const main = document.querySelector('[data-dashboard-content]');
  if (!main) return;
  main.innerHTML = '<section data-discrepancy-monitoring class="rounded-xl border border-slate-200 bg-white p-6"><h1 class="text-2xl font-semibold tracking-tight text-slate-900">Laporan Selisih</h1><p class="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Monitoring dokumen selisih dan penerimaan. Pencatatan susulan dan penyelesaian workflow dikembangkan pada P4B.</p><div class="mt-6 grid gap-3 sm:grid-cols-3"><div class="rounded-lg bg-slate-50 p-4"><p class="text-xs text-slate-500">Dokumen dipantau</p><p class="mt-1 text-xl font-semibold text-slate-900">2</p></div><div class="rounded-lg bg-slate-50 p-4"><p class="text-xs text-slate-500">Menunggu penerimaan</p><p class="mt-1 text-xl font-semibold text-slate-900">2</p></div><div class="rounded-lg bg-[#fff1e8] p-4"><p class="text-xs text-[#9a3412]">Mode akses</p><p class="mt-1 text-sm font-semibold text-[#9a3412]">Monitoring saja</p></div></div></section>';
}

if (page === 'login') setupLogin();
else setupProtectedShell();

if (PAGE_MODULES[page]) {
  import(PAGE_MODULES[page]).then((m) => m.init && m.init());
}
