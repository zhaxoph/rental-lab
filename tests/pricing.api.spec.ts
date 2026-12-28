import { test, expect } from './fixtures.js';
import { money, quotes } from './quotes.js';

for (const { id, input, expected } of quotes) {
  test(`${id} | quote and stored price match the worksheet`, async ({ request }) => {
    const response = await request.post('/api/quotes', { data: input });
    expect(response.status(), 'Create the quote with 201 Created').toBe(201);
    const quote = await response.json();
    expect(quote, `The draft matches the worksheet with ${money(expected.discountCents)} off and a ${money(expected.totalCents)} total`).toEqual({ id: expect.any(String), ...input, ...expected, status: 'draft' });
    const saved = await request.get('/api/quotes/' + quote.id);
    expect(saved.status(), 'Read the saved quote with 200 OK').toBe(200);
    expect(await saved.json(), 'The saved quote matches the original response').toEqual(quote);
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
    expect(response.status(), `Reject invalid ${Object.keys(override)[0]} with HTTP 422`).toBe(422);
    expect(await response.json(), 'The response contains only a validation error message').toEqual({ error: expect.any(String) });
  });
}
