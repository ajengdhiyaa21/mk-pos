import test from 'node:test';
import assert from 'node:assert/strict';
import { AUTH_SESSION_KEY, IDENTITIES, canAccessPath, getLandingPath, hasPermission, isSessionValid, login, readSession } from '../core/mock-auth.mjs';

test('approved identities use fixed landing paths', () => {
  assert.equal(getLandingPath({ identityId: 'superadmin' }), '/');
  assert.equal(getLandingPath({ identityId: 'pengirim' }), '/mutasi-keluar');
  assert.equal(getLandingPath({ identityId: 'kasir-mk5' }), '/pos');
});

test('login returns minimum session data without password or permissions', () => {
  const result = login('kasir-mk2', 'admin123');
  assert.equal(result.ok, true);
  assert.deepEqual(result.session, { identityId: 'kasir-mk2' });
  assert.equal(JSON.stringify(result.session).includes('admin123'), false);
  assert.equal('permissions' in result.session, false);
});

test('invalid and inactive identities are rejected', () => {
  assert.equal(login('kasir-mk2', 'wrong').ok, false);
  assert.equal(login('', '').ok, false);
  assert.equal(login('inactive-test', 'admin123').ok, false);
});

test('session authority is rehydrated from identity fixture', () => {
  assert.equal(isSessionValid({ identityId: 'management', permissions: ['pos'] }), true);
  assert.equal(hasPermission({ identityId: 'management', permissions: ['pos'] }, 'sales-report'), true);
  assert.equal(hasPermission({ identityId: 'kasir-mk3' }, 'pos'), false);
  assert.equal(IDENTITIES['multi-role'].permissions.includes('pos'), true);
});

test('kasir outlet restriction applies to POS and sales history', () => {
  assert.equal(hasPermission({ identityId: 'kasir-mk2' }, 'pos'), true);
  assert.equal(hasPermission({ identityId: 'kasir-mk5' }, 'sales-history'), true);
  assert.equal(hasPermission({ identityId: 'kasir-mk3' }, 'pos'), false);
  assert.equal(hasPermission({ identityId: 'kasir-mk3' }, 'sales-history'), false);
});

test('management permission survives on an unauthorized cashier outlet', () => {
  assert.equal(hasPermission({ identityId: 'multi-role-mk3' }, 'sales-history'), true);
  assert.equal(hasPermission({ identityId: 'multi-role-mk3' }, 'pos'), false);
});

test('direct URL access uses default-deny permissions', () => {
  assert.equal(canAccessPath({ identityId: 'kasir-mk2' }, '/pos'), true);
  assert.equal(canAccessPath({ identityId: 'kasir-mk2' }, '/laporan-penjualan'), false);
  assert.equal(canAccessPath({ identityId: 'unknown' }, '/'), false);
});

test('malformed or manipulated storage is rejected and rehydrated', () => {
  const storage = { getItem: () => '{not-json' };
  assert.equal(readSession(storage), null);
  const manipulated = { getItem: () => JSON.stringify({ identityId: 'management', permissions: ['pos'], roles: ['Superadmin'] }) };
  const session = readSession(manipulated);
  assert.deepEqual(session, { identityId: 'management' });
  assert.equal(AUTH_SESSION_KEY, 'mk-pos.mock-auth');
});
