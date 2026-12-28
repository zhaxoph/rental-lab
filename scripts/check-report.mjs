import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Check the report that reviewers open, independently of Playwright's exit code and loose files.
const failure = process.argv[2] === 'failure';
const name = failure ? 'failure' : 'index';
const html = readFileSync('playcast-report/' + name + '.html', 'utf8');
const payload = html.match(/<script\b[^>]*\bid\s*=\s*["']?data["']?(?=\s|>)[^>]*>([\s\S]*?)<\/script>/i);
assert.ok(payload, 'Missing Playcast data');
const { run, media } = JSON.parse(payload[1]);
const tests = run.tests.filter(t => t.final);
const ui = tests.filter(t => t.type === 'ui');
const api = tests.filter(t => t.type === 'api');
assert.equal(tests.length, failure ? 1 : 28);
assert.equal(ui.length, failure ? 1 : 9);
assert.equal(api.length, failure ? 0 : 19);
assert.equal(new Set(ui.map(t => t.video)).size, ui.length, 'One video per UI test');
for (const t of ui) {
  assert.ok(t.video && media[t.video]?.length > 1024, 'Missing video for ' + t.title);
  assert.ok(t.steps.length && t.videoDurationMs > 0, 'Missing timeline for ' + t.title);
}
for (const t of api) {
  assert.ok(!t.video, 'An API test should not launch a browser');
  assert.ok(t.network.length, 'Missing recorded HTTP exchange for ' + t.title);
}
if (failure) {
  const [t] = ui;
  assert.match(t.title, /C3 \|/);
  assert.equal(t.status, 'failed');
  const failed = t.steps[t.failureIndex];
  assert.equal(failed?.status, 'failed');
  assert.equal(failed.expected, '$12.00');
  assert.equal(failed.observed, '$0.00');
  assert.ok(failed.cueMs >= 0 && failed.cueMs < t.videoDurationMs, 'Invalid failure cue');
  assert.equal(t.diagnostic?.file, 'app/rentals.mjs');
  assert.match(t.diagnostic.before, /days > 3/);
  assert.match(t.diagnostic.after, /days >= 3/);
  assert.ok(t.network.some(r => r.method === 'POST' && r.status === 201 &&
    r.response?.discountCents === 0 && r.response?.totalCents === 12000), 'Missing broken quote');
  assert.ok(media[t.trace] && media[t.screenshot], 'Missing trace or screenshot');
  console.log('Verified the failed C3 assertion against the API response and failure evidence.');
} else {
  assert.ok(tests.every(t => t.status === 'passed'));
  console.log('Verified the Playcast report for 28 passing tests, nine recordings and 19 API tests.');
}
