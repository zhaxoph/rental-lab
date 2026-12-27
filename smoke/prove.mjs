// Run the same HTTP test against two isolated, deliberately broken copies.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const original = readFileSync(new URL('../app/rentals.mjs', import.meta.url), 'utf8');
const temp = mkdtempSync(join(tmpdir(), 'field-kit-'));

function smoke(source) {
  writeFileSync(join(temp, 'app/rentals.mjs'), source);
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', 'confirmation.test.mjs'], {
    cwd: join(temp, 'smoke'), encoding: 'utf8', timeout: 15_000,
  });
  if (result.error) throw result.error;
  assert.match(result.stdout, /# tests 1\b/, result.stderr || result.stdout);
  return result;
}

function prove(change, replacement, expectedFailure) {
  assert.equal(original.split(change).length, 2, 'Expected one source match for ' + change);
  const result = smoke(original.replace(change, replacement));
  assert.equal(result.status, 1, 'Test missed the change to ' + change);
  assert.match(result.stdout, /ERR_ASSERTION/);
  assert.ok(result.stdout.includes(expectedFailure), result.stdout);
  console.log('Caught  ' + expectedFailure);
}

try {
  mkdirSync(join(temp, 'app'));
  mkdirSync(join(temp, 'smoke'));
  copyFileSync(new URL('../app/server.mjs', import.meta.url), join(temp, 'app/server.mjs'));
  copyFileSync(new URL('./confirmation.test.mjs', import.meta.url), join(temp, 'smoke/confirmation.test.mjs'));
  prove('days >= 3', 'days > 3', 'The third rental day qualifies for a 10% discount');
  prove("if (quote.status === 'confirmed') return quote;", '', 'A retry must not send another receipt');
  const control = smoke(original);
  assert.equal(control.status, 0, control.stdout);
  assert.match(control.stdout, /# pass 1\b/);
  console.log('Passed  Original code produces one $108.00 receipt.');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
