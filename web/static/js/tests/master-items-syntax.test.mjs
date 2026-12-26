import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('Master Barang page script parses with the installed Node runtime', () => {
  const source = fileURLToPath(new URL('../pages/master-items.js', import.meta.url));
  const result = spawnSync(process.execPath, ['--check', source], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});
