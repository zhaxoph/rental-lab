import { strict as assert } from 'node:assert';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';

// Run after the complete suite on CI. One recording for every UI test and none for API-only tests.
const root = 'test-results/playwright';
const files = readdirSync(root, { recursive: true }).filter(name => name.endsWith('.webm'));
assert.equal(files.length, 9, 'Expected nine native Playwright recordings');
assert.equal(new Set(files.map(file => dirname(file))).size, 9, 'Each UI test must have its own clip');
for (const file of files) {
  const [test, name, ...extra] = file.split(sep);
  assert.ok(/^(desk|preview)\.ui-.+-ui$/.test(test), file);
  assert.equal(extra.length, 0, file);
  assert.equal(name, 'video.webm', file);
  const data = readFileSync(join(root, file));
  assert.ok(data.length > 1024 && data.subarray(0, 4).toString('hex') === '1a45dfa3', file);
}
console.log('Verified nine native WebM recordings in nine UI test results.');
