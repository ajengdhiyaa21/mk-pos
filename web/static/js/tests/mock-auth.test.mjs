import test from 'node:test';
import assert from 'node:assert/strict';
import { IDENTITIES, canAccessPath, getLandingPath, hasPermission, isSessionValid, login, readSession, logout, saveSession, AUTH_SESSION_KEY } from '../core/mock-auth.mjs';

const storage = () => ({ data: new Map(), getItem(k) { return this.data.get(k) ?? null; }, setItem(k, v) { this.data.set(k, v); }, removeItem(k) { this.data.delete(k); } });

test('valid login stores only trusted identity reference', () => {
  const result = login('kasir-mk2', 'admin123');
  assert.equal(result.ok, true);
  assert.deepEqual(result.session, { identityId: 'kasir-mk2' });
});

test('all approved active accounts accept the prototype password', () => {
  assert.deepEqual(Object.keys(IDENTITIES).sort(), ['admin', 'kasir-mk2', 'kasir-mk5', 'management', 'multi-role', 'penerima', 'pengirim', 'superadmin']);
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
  assert.equal(canAccessPath({ identityId: 'management' }, '/does-not-exist'), true);
  assert.equal(isSessionValid({ identityId: 'unknown' }), false);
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
