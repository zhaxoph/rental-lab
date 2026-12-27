import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from '../app/server.mjs';

test('Two cameras, three days, one $108.00 receipt even if confirmation is retried', async t => {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const created = await fetch(base + '/api/quotes', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ equipment: 'camera', quantity: 2, days: 3 }),
  });
  assert.equal(created.status, 201);
  const quote = await created.json();
  assert.equal(quote.totalCents, 10800, 'The third rental day qualifies for a 10% discount');

  const confirm = () => fetch(base + '/api/quotes/' + quote.id + '/confirm', {
    method: 'POST',
    headers: { 'x-role': 'agent', 'Idempotency-Key': 'desk-retry' },
  });
  for (const response of await Promise.all([confirm(), confirm()])) {
    assert.equal(response.status, 200);
    assert.equal((await response.json()).status, 'confirmed');
  }
  const inbox = await fetch(base + '/api/inbox?quoteId=' + quote.id);
  assert.equal(inbox.status, 200);
  const { messages } = await inbox.json();
  assert.equal(messages.length, 1, 'A retry must not send another receipt');
  assert.equal(messages[0].quoteId, quote.id);
  assert.match(messages[0].body, /\$108\.00 USD/);
});
