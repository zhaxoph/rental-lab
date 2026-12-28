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
  assert.ok(t.guided, 'Missing automatic trace captions for ' + t.title);
  for(const step of t.steps.filter(s=>/^(Select option|Fill|Click|Navigate)\b/.test(s.title)||s.kind==='check')){
    assert.ok(step.picture==='dom' && media[step.frame], 'Missing per-action DOM image for '+step.title);
    const phase=step.title.startsWith('Click')?'action':'after';
    assert.equal(step.tracePhase,phase);
    const frame=t.snapshots.find(f=>f.callId===step.traceCall&&f.phase===phase);
    assert.ok(frame && frame.testAtMs===step.frameTestAtMs,'Wrong snapshot for '+step.title);
    if(!step.title.startsWith('Navigate'))assert.ok(step.box?.width>0 && step.box.height>0,'No visible target for '+step.title);
  }
  assert.ok(t.video && media[t.video]?.length > 1024, 'Missing video for ' + t.title);
  assert.ok(t.steps.length && t.videoDurationMs > 0, 'Missing timeline for ' + t.title);
  for (const [i,s] of t.steps.entries()) {
    assert.ok(s.caption || s.kind === 'check' || !/^(?:Expect "|Fill$|Click$|Navigate$|Select option$|Evaluate$)/.test(s.title), 'Missing step description for ' + t.title + ' step ' + (i+1));
    assert.ok(s.atMs <= s.cueMs && s.cueMs < t.videoDurationMs, 'Cue outside recording');
    if(t.steps[i+1]) assert.ok(s.cueMs <= t.steps[i+1].atMs, 'Cue crosses into a different step');
  }
}
for (const t of api) {
  assert.ok(!t.video, 'An API test should not launch a browser');
  assert.ok(t.network.length, 'Missing recorded HTTP exchange for ' + t.title);
  for (const request of t.steps.filter(s => s.kind === 'request')) {
    assert.ok(t.network[request.networkIndex]?.method, 'A request lost its HTTP exchange');
  }
  assert.equal(t.snapshots?.length ?? 0, 0, 'API-only tests have no DOM');
  assert.equal(t.console?.length ?? 0, 0, 'API-only tests have no browser console');
}

// Check the recorded price fields themselves. The on-screen annotation can show
// the expected value even when the desk displays the wrong one.
function fieldText(node, id) {
  if (!Array.isArray(node)) return;
  const [tag, attrs, ...children] = node;
  if (tag === 'dd' && attrs?.['data-testid'] === id) {
    return children.filter(child => typeof child === 'string').join('').trim();
  }
  for (const child of children) {
    const result = fieldText(child, id);
    if (result !== undefined) return result;
  }
}

function logged(test, text) {
  return test?.console?.some(entry => entry.level === 'info' && entry.text === text &&
    entry.atMs >= 0 && entry.atMs < test.videoDurationMs);
}

const c3 = ui.find(t => t.title.startsWith('C3 |'));
assert.ok(c3, 'Missing C3 browser test');
const discount = failure ? '$0.00' : '$12.00';
const total = failure ? '$120.00' : '$108.00';
assert.ok(c3.snapshots?.some(snapshot => {
  const root = snapshot.root ?? c3.snapshots[snapshot.rootIndex]?.root;
  return snapshot.atMs >= 0 && snapshot.atMs < c3.videoDurationMs &&
    fieldText(root, 'discount') === discount && fieldText(root, 'total') === total;
}), 'Missing C3 DOM snapshot with the observed discount and total');
assert.ok(logged(c3, `Quote saved. Discount ${discount}. Total ${total}.`), 'Missing C3 browser console message');
assert.ok(c3.network.some(row => row.method === 'POST' && row.url === '/api/quotes' && row.status === 201 &&
  row.response?.discountCents === (failure ? 0 : 1200) && row.response?.totalCents === (failure ? 12000 : 10800)),
  'The C3 POST response must contain the observed price');
console.log('Verified C3 pricing in the recorded DOM, console and HTTP response.');

if (failure) {
  const [t] = ui;
  assert.match(t.title, /C3 \|/);
  assert.equal(t.status, 'failed');
  const failed = t.steps[t.failureIndex];
  assert.equal(failed?.status, 'failed');
  assert.equal(failed.expected, '$12.00');
  assert.equal(failed.observed, '$0.00');
  assert.ok(media[failed.waitFrame]&&failed.waitBox,'Missing C3 waiting phase');
  const form=t.steps.filter(s=>/^(Select option|Fill|Click)\b/.test(s.title));
  assert.equal(new Set(form.map(s=>s.traceCall)).size,4,'C3 must map each edit and click to a separate trace call');
  assert.equal(failed.waitObserved,'$0.00','Use the value recorded before the failed check');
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
  const max = ui.find(t=>t.title.startsWith('MAX |'));
  assert.ok(max);
  const create = max.steps.find(s=>s.caption==='Click Create quote');
  assert.ok(create?.box?.width > 0 && create.box.x+create.box.width<=1, 'Missing create button outline');
  for (const caption of ['Equipment = Camera', 'Quantity = 10', 'Rental days = 30', 'Click Create quote', 'Read the quote ID']) {
    assert.equal(max.steps.filter(s=>s.caption===caption).length,1,caption);
  }
  assert.ok(max.steps.some(s=>s.kind==='check' && s.observed==='$600.00'));
  for (const field of ['Discount', 'Total']) {
    const step=max.steps.find(s=>s.kind==='check' && s.caption?.startsWith(field+' = '));
    assert.ok(step?.box?.width>0&&step.box.height>0, 'Missing target geometry for '+field);
  }
  const viewer=api.find(t=>t.title.startsWith('a viewer'));
  assert.equal(viewer.network[viewer.steps[11].networkIndex].response.discountCents,375);
  assert.equal(viewer.network[viewer.steps[3].networkIndex].status,403);
  const retry = ui.find(t => t.title.startsWith('confirm, retry and read'));
  assert.ok(logged(retry, 'Confirmation retry accepted.'), 'Missing retry in the browser console');
  console.log('Verified the Playcast report for 28 passing tests, nine recordings and 19 API tests.');
}
