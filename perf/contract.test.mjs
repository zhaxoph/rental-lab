import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from '../app/server.mjs';
import { isQuote, loopback, oneReceipt, order, profileFor } from './contract.js';
import { evaluate } from './evaluate.js';

test('AC1/AC2 | the k6 business checks accept a real loopback journey and reject corrupt results', async t => {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close(); server.closeAllConnections(); });
  const origin = loopback(server.address().port);
  const url = origin + '/api/quotes';
  const draft = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(order),
  });
  assert.equal(draft.status, 201);
  const quote = await draft.json();
  const { id } = quote;
  assert.equal(isQuote(quote, id, 'draft'), true);
  assert.equal(isQuote({ ...quote, totalCents: 12000 }, id, 'draft'), false);
  const confirm = () => fetch(url + '/' + id + '/confirm', {
    method: 'POST', headers: { 'x-role': 'agent', 'Idempotency-Key': 'quote-' + id },
  });
  const pair = await Promise.all([confirm(), confirm()]);
  const saved = await fetch(url + '/' + id);
  for (const response of [...pair, saved]) {
    assert.equal(response.status, 200);
    assert.equal(isQuote(await response.json(), id, 'confirmed'), true);
  }
  const inbox = await fetch(origin + '/api/inbox?quoteId=' + id);
  assert.equal(inbox.status, 200);
  const data = await inbox.json();
  assert.equal(oneReceipt(data, id), true);
  assert.equal(oneReceipt(data, 'another-quote'), false);
  assert.equal(oneReceipt({ messages: [] }, id), false);
  assert.equal(oneReceipt({ messages: [...data.messages, ...data.messages] }, id), false);
  assert.equal(oneReceipt({ messages: [{ ...data.messages[0], body: '$120' }] }, id), false);
});

test('AC3 | both performance profiles require all five calls and one receipt per journey', () => {
  for (const [profile, n] of [['smoke', 20], ['load', 200]]) {
    const cfg = profileFor(profile);
    assert.equal(cfg.vus * cfg.iterations, n);
    const complete = {
      profile, iterations: n, requests: 5 * n, verified: n, checkCount: 4 * n, checkRate: 1, failureRate: 0,
      samples: { create: n, confirm: 2 * n, read: n, inbox: n },
      p95: { create: 1, confirm: 1, read: 1, inbox: 1 },
    };
    assert.deepEqual(evaluate(complete, profile), []);
    for (const field of ['verified', 'iterations', 'requests', 'checkCount', 'checkRate', 'failureRate', 'profile']) {
      assert.ok(evaluate({ ...complete, [field]: undefined }, profile).length > 0, field);
    }
    assert.ok(evaluate({ ...complete, verified: n - 1 }, profile).length > 0);
    assert.deepEqual(evaluate({ ...complete, checkCount: 4 * n - 1 }, profile), ['check count']);
    const partial = { ...complete.samples, confirm: 2 * n - 1 };
    assert.deepEqual(evaluate({ ...complete, samples: partial }, profile), ['confirm samples']);
    assert.ok(evaluate({ ...complete, failureRate: 0.001 }, profile).length > 0);
  }
});

test('AC4 | missing, invalid and at-limit p95 results block acceptance', () => {
  const base = {
    profile: 'smoke', iterations: 20, requests: 100, verified: 20, checkCount: 80, checkRate: 1, failureRate: 0,
    samples: { create: 20, confirm: 40, read: 20, inbox: 20 },
  };
  const passing = { create: 249, confirm: 399, read: 249, inbox: 249 };
  assert.deepEqual(evaluate({ ...base, p95: passing }, 'smoke'), []);
  for (const step of Object.keys(passing)) {
    for (const ms of [undefined, null, NaN, -1, '12', passing[step] + 1]) {
      const result = evaluate({ ...base, p95: { ...passing, [step]: ms } }, 'smoke');
      assert.deepEqual(result, [step + ' p95']);
    }
  }
});

test('AC5 | accept only a numeric loopback port and one of the two bounded workloads', () => {
  assert.equal(loopback(4173), 'http://127.0.0.1:4173');
  for (const port of ['0', '65536', '80/path', '80@external.invalid', '1e3', 'https://external.invalid']) {
    assert.throws(() => loopback(port));
  }
  assert.throws(() => profileFor('anything'));
});
