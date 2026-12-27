import { strict as assert } from 'node:assert';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';

// Run after the complete suite on CI. One recording for every UI test and none for API-only tests.
const root = 'test-results/playwright';
const language = process.env.PLAYCAST_LANG ?? 'en';
const files = readdirSync(root, { recursive: true }).filter(name => name.endsWith('.webm'));
assert.equal(files.length, 9, 'Expected nine Playcast recordings');
assert.equal(new Set(files.map(file => dirname(file))).size, 9, 'Each UI test must have its own clip');
for (const file of files) {
  const [test, dir, name] = file.split(sep);
  assert.ok(/^(desk|preview)\.ui-.+-ui$/.test(test), file);
  assert.equal(dir, 'attachments');
  assert.ok(name.startsWith('Playcast-' + language + '-'), file);
  const data = readFileSync(join(root, file));
  assert.ok(data.length > 1024 && data.subarray(0, 4).toString('hex') === '1a45dfa3', file);
}
console.log('Verified nine annotated ' + language + ' videos in nine UI test results.');
