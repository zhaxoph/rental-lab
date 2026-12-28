import type { APIRequestContext } from '@playwright/test';
import { expect, test } from './fixtures.js';

async function draft(request: APIRequestContext) {
  const response = await request.post('/api/quotes', {
    data: { equipment: 'light', quantity: 1, days: 3 },
  });
  expect(response.status(), 'Create a three-day light rental with 201 Created').toBe(201);
  const { id } = await response.json();
  expect(id, 'The draft has a text quote ID').toEqual(expect.any(String));
  return id as string;
}

const confirm = (request: APIRequestContext, id: string, key: string, role = 'agent') =>
  request.post(`/api/quotes/${id}/confirm`, {
    headers: { 'x-role': role, 'Idempotency-Key': key },
  });

async function readState(request: APIRequestContext, id: string) {
  const saved = await request.get('/api/quotes/' + id);
  const inbox = await request.get('/api/inbox', { params: { quoteId: id } });
  expect(saved.status(), 'Read the saved quote with 200 OK').toBe(200);
  expect(inbox.status(), 'Read the quote inbox with 200 OK').toBe(200);
  const quote = await saved.json();
  expect(quote, 'The saved quote has the same ID and a $33.75 total').toMatchObject({ id, totalCents: 3375 });
  return { status: quote.status, messages: (await inbox.json()).messages };
}

test('a viewer cannot confirm or reserve the retry key', async ({ request }) => {
  const id = await draft(request);
  const denied = await confirm(request, id, 'attempt-1', 'viewer');
  expect(denied.status(), 'Deny viewer confirmation with 403 Forbidden').toBe(403);
  expect(await readState(request, id), 'The denied quote stays a draft with no receipt').toEqual({ status: 'draft', messages: [] });
  const other = await draft(request);
  expect((await confirm(request, other, 'attempt-1')).status(), 'An agent can reuse the key on another quote').toBe(200);
  expect(await readState(request, id), 'The original draft still has no receipt').toEqual({ status: 'draft', messages: [] });
});

test('a missing retry key leaves a draft and sends nothing', async ({ request }) => {
  const id = await draft(request);
  const response = await request.post(`/api/quotes/${id}/confirm`, { headers: { 'x-role': 'agent' } });
  expect(response.status(), 'Reject the missing retry key with 400 Bad Request').toBe(400);
  expect(await readState(request, id), 'Without a key the quote stays a draft with no receipt').toEqual({ status: 'draft', messages: [] });
});

test('overlapping attempts and a later retry produce exactly one receipt', async ({ request }) => {
  const id = await draft(request);
  const attempts = await Promise.all(Array.from({ length: 5 }, () => confirm(request, id, 'attempt-1')));
  attempts.push(await confirm(request, id, 'attempt-2'));
  for (const response of attempts) {
    expect(response.status(), 'The confirmation attempt returns 200 OK').toBe(200);
    expect(await response.json(), 'The attempt confirms the same quote for $33.75').toMatchObject({ id, status: 'confirmed', totalCents: 3375 });
  }
  expect(await readState(request, id), 'All attempts produce one confirmed quote and one $33.75 receipt').toEqual({
    status: 'confirmed',
    messages: [{
      quoteId: id, subject: 'Rental confirmed', totalCents: 3375,
      body: `Your rental ${id} is confirmed for $33.75 USD.`,
    }],
  });
});

test('two different quotes compete for one key, only the winner gets a receipt', async ({ request }) => {
  const ids = [await draft(request), await draft(request)];
  const attempts = await Promise.all(ids.map(async id => ({
    id, status: (await confirm(request, id, 'one-key')).status(),
  })));
  expect(attempts.map(item => item.status).sort(), 'One quote succeeds and the other returns 409 Conflict').toEqual([200, 409]);
  for (const attempt of attempts) {
    const state = await readState(request, attempt.id);
    if (attempt.status === 409) {
      expect(state, 'The conflicting quote stays a draft with no receipt').toEqual({ status: 'draft', messages: [] });
    } else {
      expect(state.status, 'The winning quote is confirmed').toBe('confirmed');
      expect(state.messages, 'The winning quote has exactly one receipt').toHaveLength(1);
      expect(state.messages[0].quoteId, 'The receipt belongs to the winning quote').toBe(attempt.id);
    }
  }
});
