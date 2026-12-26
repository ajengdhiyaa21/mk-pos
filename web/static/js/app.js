// Global shell behavior and browser-only mock authentication.
import { initSidebar } from './core/sidebar.js';
import { initActions } from './core/actions.js';
import { initTableSearch } from './core/table-search.js';
import { ROUTE_PERMISSIONS, canAccessPath, getIdentity, getLandingPath, hasPermission, isSessionValid, login, logout, readSession, saveSession } from './core/mock-auth.mjs';

const PAGE_MODULES = { dashboard: './pages/dashboard.js', pos: './pages/pos-protected.js', 'mutation-out': './pages/mutation-outgoing.js', 'mutation-new': './pages/mutation-form.js', 'mutation-in': './pages/receiving.js', discrepancy: './pages/discrepancy-report.js', 'mutation-report': './pages/mutation-report.js', 'sales-report': './pages/reports.js', 'activity-log': './pages/activity-log.js', 'master-items': './pages/master-items.js', pricing: './pages/pricing-landing.js', 'pricing-mk2': './pages/pricing-landing.js', 'pricing-mk5': './pages/pricing-landing.js', 'pricing-set': './pages/pricing.js', 'pricing-correct': './pages/pricing.js', 'pricing-mk2-set': './pages/pricing.js', 'pricing-mk2-correct': './pages/pricing.js', 'pricing-mk5-set': './pages/pricing.js', 'pricing-mk5-correct': './pages/pricing.js' };
PAGE_MODULES['sales-history'] = './pages/sales-history.js';
initSidebar(); initActions(); initTableSearch();
const page = document.body.dataset.page;
function normalizeCompanyBranding() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) { const parent = walker.currentNode.parentElement; if (parent && !['SCRIPT', 'STYLE'].includes(parent.tagName)) nodes.push(walker.currentNode); }
  nodes.forEach((node) => { node.nodeValue = node.nodeValue.replace(/PT\.\s*MK\s*NAYAN/gi, 'MANNA KAMPUS').replace(/PT\.\s*MK\s*Nayan/gi, 'MANNA KAMPUS'); });
}
normalizeCompanyBranding();
function sessionOrNull() { const session = readSession(); return session && isSessionValid(session) ? session : null; }
function setupLogin() {
  document.title = document.title.replace('Barkas Aset Property', 'MK POS Barkas Aset Property');
  const form = document.getElementById('login-form'); if (!form) return;
  document.querySelector('.login-brand-name')?.replaceChildren(document.createTextNode('MK POS'));
  document.querySelector('[data-login-subtitle]')?.replaceChildren(document.createTextNode('Gunakan akun perusahaan untuk mengakses MK POS Barkas Aset Property.'));
  const existing = sessionOrNull(); if (existing) { window.location.replace(getLandingPath(existing)); return; }
  const password = document.getElementById('password'); const toggle = document.getElementById('password-toggle'); const error = document.getElementById('login-error'); const submit = document.getElementById('login-submit');
  toggle?.addEventListener('click', () => { const visible = password.type === 'text'; password.type = visible ? 'password' : 'text'; toggle.textContent = visible ? 'Tampilkan' : 'Sembunyikan'; toggle.setAttribute('aria-label', visible ? 'Tampilkan kata sandi' : 'Sembunyikan kata sandi'); toggle.setAttribute('aria-pressed', String(!visible)); });
  form.addEventListener('submit', (event) => { event.preventDefault(); error.classList.add('hidden'); const result = login(form.elements.username.value, form.elements.password.value); if (!result.ok) { error.textContent = result.message; error.classList.remove('hidden'); return; } submit.disabled = true; submit.textContent = 'Memeriksa…'; if (!saveSession(result.session)) { error.textContent = 'Sesi tidak dapat disimpan di browser ini.'; error.classList.remove('hidden'); submit.disabled = false; submit.textContent = 'Masuk'; return; } window.location.replace(getLandingPath(result.session)); });
}
function setupProtectedShell() {
  const session = sessionOrNull(); if (!session) { window.location.replace('/login'); return false; }
  if (!canAccessPath(session, window.location.pathname)) { window.location.replace('/akses-ditolak'); return false; }
  const identity = getIdentity(session); const workspace = document.querySelector('[data-auth-workspace]');
  const menuProfile = document.querySelector('[data-auth-menu]'); menuProfile?.querySelector('[data-auth-menu-name]')?.replaceChildren(document.createTextNode(identity.displayName)); menuProfile?.querySelector('[data-auth-menu-role]')?.replaceChildren(document.createTextNode(identity.roles.join(' + ') + ' / ' + identity.outlet)); menuProfile?.querySelector('[data-auth-menu-initials]')?.replaceChildren(document.createTextNode(identity.displayName.split(' ').map((part) => part[0]).join('').slice(0, 2)));
  document.querySelectorAll('#sidebar a[href], [data-href]').forEach((link) => { const path = link.getAttribute('href') || link.dataset.href; const permission = ROUTE_PERMISSIONS[path]; if (permission) link.dataset.permission = permission; if (permission && !hasPermission(session, permission)) link.remove(); });
  const nav = document.querySelector('[data-sidebar-section]'); if (nav && !nav.querySelector('a[href]')) nav.hidden = true;
  const profile = document.querySelector('[data-auth-profile]'); profile?.querySelector('[data-auth-name]')?.replaceChildren(document.createTextNode(identity.displayName)); profile?.querySelector('[data-auth-role]')?.replaceChildren(document.createTextNode(identity.roles.join(' + '))); profile?.querySelector('[data-auth-outlet]')?.replaceChildren(document.createTextNode(identity.outlet)); profile?.querySelector('[data-auth-initials]')?.replaceChildren(document.createTextNode(identity.displayName.split(' ').map((part) => part[0]).join('').slice(0, 2))); document.querySelector('header svg.text-orange-600')?.parentElement?.lastChild?.replaceWith(document.createTextNode(`${identity.outlet} — Outlet`));
  const visibleProfile = document.querySelector('header .ml-1'); visibleProfile?.querySelector('p.text-xs')?.replaceChildren(document.createTextNode(identity.displayName)); visibleProfile?.querySelector('p.text-\\[10px\\]')?.replaceChildren(document.createTextNode(identity.roles.join(' + ') + ' • ' + identity.outlet));
  const profileToggle = document.querySelector('[data-auth-profile-toggle]'); const profileMenu = document.querySelector('[data-auth-menu]'); const profileContainer = document.querySelector('[data-auth-profile]');
  const closeProfileMenu = () => { profileMenu?.classList.add('hidden'); profileToggle?.setAttribute('aria-expanded', 'false'); };
  profileToggle?.addEventListener('click', () => { const open = profileMenu?.classList.toggle('hidden') === false; profileToggle.setAttribute('aria-expanded', String(open)); });
  document.addEventListener('click', (event) => { if (profileContainer && !profileContainer.contains(event.target)) closeProfileMenu(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeProfileMenu(); });
  document.querySelectorAll('[data-auth-logout]').forEach((button) => button.addEventListener('click', () => { logout(); window.location.replace('/login'); }));
  if (workspace) workspace.hidden = false; window.addEventListener('pageshow', () => { if (!sessionOrNull()) window.location.replace('/login'); }); return true;
}
if (page === 'login') setupLogin(); else if (page === 'access-denied') { document.querySelector('[data-auth-logout]')?.addEventListener('click', () => { logout(); window.location.replace('/login'); }); } else setupProtectedShell();
if (PAGE_MODULES[page]) import(PAGE_MODULES[page]).then((m) => page === 'mutation-new' ? m.initC2?.() : m.init?.());
