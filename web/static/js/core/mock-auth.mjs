export const AUTH_SESSION_KEY = 'mk-pos.mock-auth';
export const ROUTE_PERMISSIONS = Object.freeze({
  '/': 'dashboard', '/mutasi-keluar': 'mutation-out', '/mutasi/baru': 'mutation-new',
  '/mutasi-masuk': 'mutation-in', '/laporan-selisih': 'discrepancy', '/pos': 'pos',
  '/riwayat-penjualan': 'sales-history', '/laporan-penjualan': 'sales-report',
  '/laporan-mutasi': 'mutation-report', '/log-aktivitas': 'activity-log', '/master-barang': 'master-items.read', '/pricing': 'pricing.read', '/pricing/mk2': 'pricing.mk2.read', '/pricing/mk2/atur-harga-jual': 'pricing.mk2.set', '/pricing/mk2/koreksi-harga-jual': 'pricing.mk2.correct', '/pricing/mk5': 'pricing.mk5.read', '/pricing/mk5/atur-harga-jual': 'pricing.mk5.set', '/pricing/mk5/koreksi-harga-jual': 'pricing.mk5.correct', '/atur-harga': 'pricing.read', '/pricing/atur-harga-jual': 'pricing.read', '/pricing/koreksi-harga-jual': 'pricing.read',
});
const MANAGEMENT = ['dashboard', 'discrepancy', 'sales-history', 'sales-report', 'mutation-report'];
const CASHIER = ['dashboard', 'pos', 'sales-history'];
const MASTER_ITEMS = ['master-items.read', 'master-items.manage'];
const PRICING = ['pricing.read', 'pricing.manage', 'special-pricing.manage', 'pricing-history.read', ...['mk2', 'mk5'].flatMap((outlet) => ['read', 'set', 'correct', 'deactivate', 'history'].map((action) => `pricing.${outlet}.${action}`))];
const ALL_APPLICATION = Object.freeze([...new Set(Object.values(ROUTE_PERMISSIONS))]);
export const IDENTITIES = Object.freeze({
  superadmin: { id: 'superadmin', username: 'superadmin', displayName: 'Superadmin Simulasi', roles: ['Superadmin'], outlet: 'MK2', active: true, permissions: [...ALL_APPLICATION, ...MASTER_ITEMS, ...PRICING, 'master-proposals.review', 'master-standardization.alias'] },
  admin: { id: 'admin', username: 'admin', displayName: 'Admin Simulasi', roles: ['Admin'], outlet: 'MK2', active: true, permissions: [...ALL_APPLICATION, ...MASTER_ITEMS, ...PRICING, 'master-proposals.review', 'master-standardization.alias'] },
  'admin-mk5': { id: 'admin-mk5', username: 'admin-mk5', displayName: 'Admin MK5 Simulasi', roles: ['Admin'], outlet: 'MK5', active: true, permissions: ['dashboard', 'mutation-in', 'pricing.read', 'pricing.mk5.read', 'pricing.mk5.set', 'pricing.mk5.correct', 'pricing.mk5.history'] },
  management: { id: 'management', username: 'management', displayName: 'Management Simulasi', roles: ['Management'], outlet: 'MK2', active: true, permissions: [...MANAGEMENT, ...MASTER_ITEMS, ...PRICING] },
  pengirim: { id: 'pengirim', username: 'pengirim', displayName: 'Pengirim Simulasi', roles: ['Pengirim'], outlet: 'MK3', active: true, permissions: ['dashboard', 'mutation-out', 'mutation-new', 'discrepancy', 'master-reference.search'] },
  'pengirim-mkm6': { id: 'pengirim-mkm6', username: 'pengirim-mkm6', displayName: 'Pengirim MKM6 Simulasi', roles: ['Pengirim'], outlet: 'MKM6', active: true, permissions: ['dashboard', 'mutation-out', 'mutation-new', 'discrepancy', 'master-reference.search'] },
  penerima: { id: 'penerima', username: 'penerima', displayName: 'Penerima Simulasi', roles: ['Penerima'], outlet: 'MK2', active: true, permissions: ['dashboard', 'mutation-in', 'discrepancy'] },
  'penerima-mk5': { id: 'penerima-mk5', username: 'penerima-mk5', displayName: 'Penerima MK5 Simulasi', roles: ['Penerima'], outlet: 'MK5', active: true, permissions: ['dashboard', 'mutation-in', 'discrepancy'] },
  'kasir-mk2': { id: 'kasir-mk2', username: 'kasir-mk2', displayName: 'Kasir MK2 Simulasi', roles: ['Kasir'], outlet: 'MK2', active: true, permissions: CASHIER },
  'kasir-mk5': { id: 'kasir-mk5', username: 'kasir-mk5', displayName: 'Kasir MK5 Simulasi', roles: ['Kasir'], outlet: 'MK5', active: true, permissions: CASHIER },
  'multi-role': { id: 'multi-role', username: 'multi-role', displayName: 'Management & Kasir Simulasi', roles: ['Management', 'Kasir'], outlet: 'MK2', active: true, permissions: [...new Set([...MANAGEMENT, ...CASHIER])] },
});
function identityFromSession(session) {
  if (!session || typeof session !== 'object' || typeof session.identityId !== 'string') return null;
  const identity = IDENTITIES[session.identityId];
  return identity?.active ? identity : null;
}
export function isSessionValid(session) { return Boolean(identityFromSession(session)); }
export function getIdentity(session) { return identityFromSession(session); }
export function hasPermission(session, permission) {
  const identity = identityFromSession(session);
  if (!identity || !identity.permissions.includes(permission)) return false;
  if (permission === 'pos' && identity.roles.includes('Kasir')) return ['MK2', 'MK5'].includes(identity.outlet);
  if (permission === 'sales-history' && identity.roles.includes('Kasir') && !identity.roles.includes('Management')) return ['MK2', 'MK5'].includes(identity.outlet);
  return true;
}
export function canAccessPath(session, pathname) {
  const permission = ROUTE_PERMISSIONS[pathname];
  return Boolean(permission && hasPermission(session, permission));
}
export function getLandingPath(session) {
  const identity = identityFromSession(session);
  if (!identity) return '/login';
  if (hasPermission(session, 'pos') && identity.roles.includes('Kasir')) return '/pos';
  if (identity.roles.some((role) => ['Superadmin', 'Admin', 'Management'].includes(role))) return '/';
  if (hasPermission(session, 'mutation-out')) return '/mutasi-keluar';
  if (hasPermission(session, 'mutation-in')) return '/mutasi-masuk';
  return '/';
}
export function getPricingLandingPath(session) {
  const mk2 = hasPermission(session, 'pricing.mk2.read');
  const mk5 = hasPermission(session, 'pricing.mk5.read');
  if (mk2 && mk5) return null;
  if (mk2) return '/pricing/mk2';
  if (mk5) return '/pricing/mk5';
  return '/akses-ditolak';
}
export function login(username, password) {
  const identity = Object.values(IDENTITIES).find((item) => item.username === String(username || '').trim());
  if (!username || !password) return { ok: false, message: 'Username dan password wajib diisi.' };
  if (!identity || password !== 'admin123') return { ok: false, message: 'Username atau password tidak sesuai.' };
  if (!identity.active) return { ok: false, message: 'Akun simulasi ini tidak aktif.' };
  return { ok: true, session: { identityId: identity.id } };
}
export function readSession(storage = globalThis.sessionStorage) {
  try {
    const raw = storage?.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (!isSessionValid(session)) { storage.removeItem(AUTH_SESSION_KEY); return null; }
    return { identityId: session.identityId };
  } catch { try { storage?.removeItem(AUTH_SESSION_KEY); } catch {} return null; }
}
export function saveSession(session, storage = globalThis.sessionStorage) {
  try {
    if (!isSessionValid(session)) return false;
    storage.setItem(AUTH_SESSION_KEY, JSON.stringify({ identityId: session.identityId }));
    return true;
  } catch { return false; }
}
export function logout(storage = globalThis.sessionStorage) {
  try { storage.removeItem(AUTH_SESSION_KEY); } catch {}
}
