import test from 'node:test';
import assert from 'node:assert/strict';
import { IDENTITIES, ROUTE_PERMISSIONS, canAccessPath, getLandingPath, getPricingLandingPath, hasPermission, isSessionValid, login, readSession, logout, saveSession, AUTH_SESSION_KEY } from '../core/mock-auth.mjs';

const storage = () => ({ data: new Map(), getItem(k) { return this.data.get(k) ?? null; }, setItem(k, v) { this.data.set(k, v); }, removeItem(k) { this.data.delete(k); } });

test('valid login stores only trusted identity reference', () => {
  const result = login('kasir-mk2', 'admin123');
  assert.equal(result.ok, true);
  assert.deepEqual(result.session, { identityId: 'kasir-mk2' });
});

test('all approved active accounts accept the prototype password', () => {
  assert.deepEqual(Object.keys(IDENTITIES).sort(), ['admin', 'admin-mk5', 'kasir-mk2', 'kasir-mk5', 'management', 'multi-role', 'penerima', 'penerima-mk5', 'pengirim', 'pengirim-mkm6', 'superadmin']);
  for (const identity of Object.values(IDENTITIES).filter((item) => item.active)) {
    assert.equal(login(identity.username, 'admin123').ok, true, identity.id);
  }
});

test('invalid, empty, and inactive credentials are rejected', () => {
  assert.equal(login('', '').ok, false);
  assert.equal(login('kasir-mk2', 'wrong').ok, false);
  assert.equal(login('inactive-test', 'admin123').ok, false);
  assert.equal(login('unknown', 'admin123').ok, false);
});

test('session is restored from storage and malformed data is cleared', () => {
  const store = storage();
  store.setItem(AUTH_SESSION_KEY, JSON.stringify({ identityId: 'management', permissions: ['pos'] }));
  assert.deepEqual(readSession(store), { identityId: 'management' });
  store.setItem(AUTH_SESSION_KEY, '{bad');
  assert.equal(readSession(store), null);
  assert.equal(store.getItem(AUTH_SESSION_KEY), null);
});

test('permissions are default deny with explicit multi-role union and outlet scope', () => {
  assert.equal(hasPermission({ identityId: 'multi-role' }, 'sales-report'), true);
  assert.equal(hasPermission({ identityId: 'multi-role' }, 'pos'), true);
  assert.equal(hasPermission({ identityId: 'multi-role-mk3' }, 'sales-history'), false);
  assert.equal(hasPermission({ identityId: 'multi-role-mk3' }, 'pos'), false);
  assert.equal(hasPermission({ identityId: 'management' }, 'pos'), false);
  assert.equal(hasPermission({ identityId: 'kasir-mk3' }, 'pos'), false);
  assert.equal(hasPermission({ identityId: 'kasir-mk2' }, 'payment.verify'), false);
});

test('landing and direct route access are fixed by policy', () => {
  assert.equal(getLandingPath({ identityId: 'pengirim' }), '/mutasi-keluar');
  assert.equal(getLandingPath({ identityId: 'penerima' }), '/mutasi-masuk');
  assert.equal(getLandingPath({ identityId: 'kasir-mk5' }), '/pos');
  assert.equal(canAccessPath({ identityId: 'pengirim' }, '/pos'), false);
  assert.equal(canAccessPath({ identityId: 'management' }, '/laporan-mutasi'), true);
  assert.equal(canAccessPath({ identityId: 'management' }, '/does-not-exist'), false);
  assert.equal(isSessionValid({ identityId: 'unknown' }), false);
});

test('default landing follows the approved destination for every mock account', () => {
  const expected = {
    superadmin: '/', admin: '/', 'admin-mk5': '/', management: '/',
    pengirim: '/mutasi-keluar', 'pengirim-mkm6': '/mutasi-keluar',
    penerima: '/mutasi-masuk', 'penerima-mk5': '/mutasi-masuk',
    'kasir-mk2': '/pos', 'kasir-mk5': '/pos', 'multi-role': '/pos',
  };
  for (const [identityId, destination] of Object.entries(expected)) {
    assert.equal(getLandingPath({ identityId }), destination, identityId);
  }
});

test('admin and superadmin can access every existing application route', () => {
  const paths = Object.keys(ROUTE_PERMISSIONS);
  for (const identityId of ['admin', 'superadmin']) {
    for (const path of paths) assert.equal(canAccessPath({ identityId }, path), true, `${identityId} should access ${path}`);
    assert.equal(hasPermission({ identityId }, 'mutation-out'), true);
    assert.equal(hasPermission({ identityId }, 'mutation-new'), true);
    assert.equal(hasPermission({ identityId }, 'pos'), true);
    assert.equal(hasPermission({ identityId }, 'activity-log'), true);
    assert.equal(hasPermission({ identityId }, 'master-items.read'), true);
    assert.equal(hasPermission({ identityId }, 'master-items.manage'), true);
  }
  assert.equal(canAccessPath({ identityId: 'management' }, '/master-barang'), true);
  assert.equal(hasPermission({ identityId: 'management' }, 'master-items.manage'), true);
  assert.equal(canAccessPath({ identityId: 'kasir-mk2' }, '/master-barang'), false);
});

test('operational role permissions remain unchanged', () => {
  assert.equal(canAccessPath({ identityId: 'pengirim' }, '/mutasi-keluar'), true);
  assert.equal(canAccessPath({ identityId: 'pengirim' }, '/mutasi-masuk'), false);
  assert.equal(canAccessPath({ identityId: 'penerima' }, '/mutasi-masuk'), true);
  assert.equal(canAccessPath({ identityId: 'penerima' }, '/mutasi-keluar'), false);
  assert.equal(canAccessPath({ identityId: 'kasir-mk2' }, '/pos'), true);
  assert.equal(canAccessPath({ identityId: 'kasir-mk2' }, '/mutasi-keluar'), false);
});

test('pricing permissions are isolated by outlet and action', () => {
  assert.equal(canAccessPath({ identityId: 'admin' }, '/pricing/mk2'), true);
  assert.equal(canAccessPath({ identityId: 'admin' }, '/pricing/mk5'), true);
  assert.equal(hasPermission({ identityId: 'admin' }, 'pricing.mk2.set'), true);
  assert.equal(hasPermission({ identityId: 'admin' }, 'pricing.mk5.history'), true);
  assert.equal(hasPermission({ identityId: 'kasir-mk2' }, 'pricing.mk2.read'), false);
  assert.equal(canAccessPath({ identityId: 'kasir-mk2' }, '/pricing/mk2'), false);
  assert.equal(canAccessPath({ identityId: 'management' }, '/pricing/mk5'), true);
  assert.equal(ROUTE_PERMISSIONS['/pricing/mk2/atur-harga-jual'], 'pricing.mk2.set');
  assert.equal(ROUTE_PERMISSIONS['/pricing/mk2/koreksi-harga-jual'], 'pricing.mk2.correct');
  assert.equal(ROUTE_PERMISSIONS['/pricing/mk5/atur-harga-jual'], 'pricing.mk5.set');
  assert.equal(ROUTE_PERMISSIONS['/pricing/mk5/koreksi-harga-jual'], 'pricing.mk5.correct');
});

test('pricing landing selects one outlet and preserves both-outlet selection', () => {
  assert.equal(getPricingLandingPath({ identityId: 'admin' }), null);
  assert.equal(getPricingLandingPath({ identityId: 'management' }), null);
  assert.equal(getPricingLandingPath({ identityId: 'pengirim' }), '/akses-ditolak');
});

test('saveSession rejects unknown or inactive identity references', () => {
  const store = storage();
  assert.equal(saveSession({ identityId: 'unknown' }, store), false);
  assert.equal(saveSession({ identityId: 'inactive-test' }, store), false);
  assert.equal(store.getItem(AUTH_SESSION_KEY), null);
  assert.equal(saveSession({ identityId: 'admin' }, store), true);
});

test('logout removes only authentication namespace', () => {
  const store = storage();
  store.setItem(AUTH_SESSION_KEY, JSON.stringify({ identityId: 'admin' }));
  store.setItem('other', 'keep');
  logout(store);
  assert.equal(store.getItem(AUTH_SESSION_KEY), null);
  assert.equal(store.getItem('other'), 'keep');
});
