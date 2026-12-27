import type { APIRequestContext } from '@playwright/test';
import { expect, test } from './fixtures.js';

async function draft(request: APIRequestContext) {
  const response = await request.post('/api/quotes', {
    data: { equipment: 'light', quantity: 1, days: 3 },
  });
  expect(response.status()).toBe(201);
  const { id } = await response.json();
  expect(id).toEqual(expect.any(String));
  return id as string;
}

const confirm = (request: APIRequestContext, id: string, key: string, role = 'agent') =>
  request.post(`/api/quotes/${id}/confirm`, {
    headers: { 'x-role': role, 'Idempotency-Key': key },
  });

async function readState(request: APIRequestContext, id: string) {
  const saved = await request.get('/api/quotes/' + id);
  const inbox = await request.get('/api/inbox', { params: { quoteId: id } });
  expect(saved.status()).toBe(200);
  expect(inbox.status()).toBe(200);
  const quote = await saved.json();
  expect(quote).toMatchObject({ id, totalCents: 3375 });
  return { status: quote.status, messages: (await inbox.json()).messages };
}

test('a viewer cannot confirm or reserve the retry key', async ({ request }) => {
  const id = await draft(request);
  const denied = await confirm(request, id, 'attempt-1', 'viewer');
  expect(denied.status()).toBe(403);
  expect(await readState(request, id)).toEqual({ status: 'draft', messages: [] });
  const other = await draft(request);
  expect((await confirm(request, other, 'attempt-1')).status()).toBe(200);
  expect(await readState(request, id)).toEqual({ status: 'draft', messages: [] });
});

test('a missing retry key leaves a draft and sends nothing', async ({ request }) => {
  const id = await draft(request);
  const response = await request.post(`/api/quotes/${id}/confirm`, { headers: { 'x-role': 'agent' } });
  expect(response.status()).toBe(400);
  expect(await readState(request, id)).toEqual({ status: 'draft', messages: [] });
});

test('overlapping attempts and a later retry produce exactly one receipt', async ({ request }) => {
  const id = await draft(request);
  const attempts = await Promise.all(Array.from({ length: 5 }, () => confirm(request, id, 'attempt-1')));
  attempts.push(await confirm(request, id, 'attempt-2'));
  for (const response of attempts) {
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ id, status: 'confirmed', totalCents: 3375 });
  }
  expect(await readState(request, id)).toEqual({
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
  expect(attempts.map(item => item.status).sort()).toEqual([200, 409]);
  for (const attempt of attempts) {
    const state = await readState(request, attempt.id);
    if (attempt.status === 409) {
      expect(state).toEqual({ status: 'draft', messages: [] });
    } else {
      expect(state.status).toBe('confirmed');
      expect(state.messages).toHaveLength(1);
      expect(state.messages[0].quoteId).toBe(attempt.id);
    }
  }
});
