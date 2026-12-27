import { test, expect } from './fixtures.js';
import { quotes } from './quotes.js';

for (const { id, input, expected } of quotes) {
  test(`${id} | quote and stored price match the worksheet`, async ({ request }) => {
    const response = await request.post('/api/quotes', { data: input });
    expect(response.status()).toBe(201);
    const quote = await response.json();
    expect(quote).toEqual({ id: expect.any(String), ...input, ...expected, status: 'draft' });
    const saved = await request.get('/api/quotes/' + quote.id);
    expect(saved.status()).toBe(200);
    expect(await saved.json()).toEqual(quote);
  });
}

const valid = { equipment: 'camera', quantity: 1, days: 2 };
const invalid = [
  { quantity: 0 }, { quantity: 11 }, { days: 0 }, { days: 31 }, { days: 2.5 },
  { equipment: 'tent' }, { totalCents: 1 }, { quantity: '2' },
];
for (const override of invalid) {
  test('reject ' + JSON.stringify(override), async ({ request }) => {
    const response = await request.post('/api/quotes', { data: { ...valid, ...override } });
    expect(response.status()).toBe(422);
    expect(await response.json()).toEqual({ error: expect.any(String) });
  });
}
