import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.js';
import { money, quotes } from './quotes.js';

async function openQuote(page: Page, input: typeof quotes[number]['input']) {
  await page.goto('/');
  await page.getByLabel('Equipment').selectOption(input.equipment);
  await page.getByLabel('Quantity').fill(String(input.quantity));
  await page.getByLabel('Rental days').fill(String(input.days));
  await page.getByRole('button', { name: 'Create quote' }).click();
  await expect(page.getByRole('button', { name: 'Confirm rental' })).toBeEnabled();
  return page.getByTestId('quote-id').innerText();
}

for (const { id, input, expected } of quotes) {
  test(`${id} | displayed discount and total match the saved quote`, async ({ page, request }) => {
    const quoteId = await openQuote(page, input);
    await expect(page.getByTestId('discount')).toHaveText(money(expected.discountCents));
    await expect(page.getByTestId('total')).toHaveText(money(expected.totalCents));
    const saved = await request.get('/api/quotes/' + quoteId);
    expect(saved.status()).toBe(200);
    expect(await saved.json()).toMatchObject({ ...input, ...expected, id: quoteId, status: 'draft' });
  });
}

test('confirm, retry and read the single receipt for this exact quote', async ({ page }) => {
  const id = await openQuote(page, { equipment: 'camera', quantity: 2, days: 3 });
  await page.getByRole('button', { name: 'Confirm rental' }).click();
  await page.getByRole('button', { name: 'Retry confirmation' }).click();
  await page.getByRole('button', { name: 'Check inbox' }).click();
  await expect(page.getByTestId('message-count')).toHaveText('1');
  const inbox = page.getByTestId('inbox');
  await expect(inbox.getByRole('article')).toHaveCount(1);
  await expect(inbox).toContainText(id);
  await expect(inbox).toContainText('$108.00 USD');

  await page.getByLabel('Rental days').fill('2');
  await expect(page.getByTestId('message-count')).toHaveText('0');
  await expect(inbox).toBeEmpty();
  await expect(page.getByRole('button', { name: 'Confirm rental' })).toBeDisabled();
});
