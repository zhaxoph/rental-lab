import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from '../app/server.mjs';

const input = { equipment: 'camera', quantity: 2, days: 3 };
const expected = { totalCents: 10800, receiptCount: 1 };
const usd = cents => '$' + (cents / 100).toFixed(2);

test('Two cameras, three days, one $108.00 receipt even if confirmation is retried', async t => {
  const observed = {};
  const result = { input, expected, observed, passed: false };
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    server.closeAllConnections();
    const directory = new URL('../test-results/rental-proof/', import.meta.url);
    mkdirSync(directory, { recursive: true });
    writeFileSync(new URL('smoke.json', directory), JSON.stringify(result, null, 2) + '\n');
    console.log('HTTP evidence saved to test-results/rental-proof/smoke.json');
    console.log('Run npm run evidence for browser screenshots and the visual report.');
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const created = await fetch(base + '/api/quotes', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });
  observed.quoteHttp = created.status;
  assert.equal(created.status, 201);
  const quote = await created.json();
  observed.totalCents = quote.totalCents;
  console.log(`1. Quote for ${input.quantity} cameras over ${input.days} days (HTTP ${created.status}). ` +
    `Expected ${usd(expected.totalCents)}, observed ${usd(quote.totalCents)}.`);
  assert.equal(quote.totalCents, expected.totalCents, 'The third rental day qualifies for a 10% discount');

  const confirm = () => fetch(base + '/api/quotes/' + quote.id + '/confirm', {
    method: 'POST',
    headers: { 'x-role': 'agent', 'Idempotency-Key': 'desk-retry' },
  });
  observed.confirmations = [];
  const ids = new Set([quote.id]);
  for (const response of await Promise.all([confirm(), confirm()])) {
    const confirmation = { http: response.status };
    observed.confirmations.push(confirmation);
    assert.equal(response.status, 200);
    const saved = await response.json();
    confirmation.status = saved.status;
    ids.add(saved.id);
    assert.equal(saved.id, quote.id);
    assert.equal(saved.status, 'confirmed');
  }
  observed.quoteCount = ids.size;
  console.log(`2. Concurrent confirmations for ${ids.size} quote. ` +
    observed.confirmations.map(c => `HTTP ${c.http} (${c.status})`).join(' and ') + '.');
  const inbox = await fetch(base + '/api/inbox?quoteId=' + quote.id);
  observed.inboxHttp = inbox.status;
  assert.equal(inbox.status, 200);
  const { messages } = await inbox.json();
  observed.receiptCount = messages.length;
  observed.receiptTotalsCents = messages.map(message => message.totalCents);
  console.log(`3. Inbox (HTTP ${inbox.status}). Receipts expected ${expected.receiptCount}, ` +
    `observed ${messages.length} (${observed.receiptTotalsCents.map(usd).join(', ')}).`);
  assert.equal(messages.length, expected.receiptCount, 'A retry must not send another receipt');
  assert.equal(messages[0].quoteId, quote.id);
  assert.equal(messages[0].totalCents, expected.totalCents);
  assert.match(messages[0].body, /\$108\.00 USD/);
  result.passed = true;
});
