import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const template = readFileSync(new URL('../../../templates/pages/dashboard.html', import.meta.url), 'utf8');
const page = readFileSync(new URL('../pages/dashboard.js', import.meta.url), 'utf8');

test('Dashboard keeps the four runtime metric bindings and labeled date filters', () => {
  for (const binding of ['revenue', 'transactions', 'mutation-count', 'attention']) assert.match(template, new RegExp(`data-dashboard-${binding}`));
  assert.match(template, /Dari tanggal/);
  assert.match(template, /Sampai tanggal/);
});

test('Dashboard has balanced presentation panels and persisted empty states', () => {
  assert.match(template, /grid auto-rows-fr/);
  assert.match(template, /data-dashboard-trend/);
  assert.match(template, /data-dashboard-mutations/);
  assert.match(template, /data-dashboard-rows/);
  assert.match(page, /Belum ada transaksi pada periode ini/);
  assert.match(page, /Belum ada dokumen operasional/);
});
