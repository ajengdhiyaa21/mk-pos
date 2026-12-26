import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const template = readFileSync(new URL('../../../templates/pages/mutation-in.html', import.meta.url), 'utf8');
const page = readFileSync(new URL('../pages/receiving.js', import.meta.url), 'utf8');

test('Mutasi Masuk defines seven aligned report columns', () => {
  const header = template.match(/<thead[^>]*>[\s\S]*?<tr[^>]*>([\s\S]*?)<\/tr>[\s\S]*?<\/thead>/)?.[1] || '';
  assert.equal((header.match(/<th\b/g) || []).length, 7);
  assert.deepEqual([...header.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim()), ['Nomor Mutasi', 'Tgl Kirim (WIB)', 'Outlet Asal', 'Jumlah Baris', 'Pengirim', 'Status', 'Aksi']);
});

test('Mutasi Masuk renderer maps document fields to the same seven cells', () => {
  assert.match(page, /doc\.number/);
  assert.match(page, /doc\.sentAt/);
  assert.match(page, /doc\.originOutlet/);
  assert.match(page, /doc\.items\?\.length/);
  assert.match(page, /doc\.senderName/);
  assert.match(page, /doc\.status/);
  assert.match(page, /doc\.sentAt/);
  assert.match(page, /doc\.senderName \|\| doc\.senderId/);
  assert.match(page, /doc\.items\?\.length/);
  assert.match(page, /data-incoming-detail/);
});
