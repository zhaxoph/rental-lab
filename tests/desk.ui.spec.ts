import type { Page } from '@playwright/test';
import { clickDeskButton, confirmAndRetry, readQuoteId } from './desk-actions.js';
import { expectDeskValue } from './desk-value.js';
import { expect, test } from './fixtures.js';
import { money, quotes } from './quotes.js';

async function openQuote(page: Page, input: typeof quotes[number]['input']) {
  await page.goto('/');
  const equipment = page.getByLabel('Equipment');
  const quantity = page.getByLabel('Quantity');
  const days = page.getByLabel('Rental days');
  const confirm = page.getByRole('button', { name: 'Confirm rental' });
  await equipment.selectOption(input.equipment);
  await quantity.fill(String(input.quantity));
  await days.fill(String(input.days));
  await clickDeskButton(page, 'Create quote');
  await expect(confirm).toBeEnabled();
  return readQuoteId(page);
}

for (const { id, input, expected } of quotes) {
  test(`${id} | displayed discount and total match the saved quote`, async ({ page, request }) => {
    const quoteId = await openQuote(page, input);
    await expectDeskValue(page, 'discount', money(expected.discountCents));
    await expectDeskValue(page, 'total', money(expected.totalCents));

    const saved = await request.get('/api/quotes/' + quoteId);
    expect(saved.status(), 'The quote API returns 200 OK').toBe(200);
    expect(await saved.json(), 'The saved draft matches the rental details and total').toMatchObject({ ...input, ...expected, id: quoteId, status: 'draft' });
  });
}

test('confirm, retry and read the single receipt for this exact quote', async ({ page }) => {
  const id = await openQuote(page, { equipment: 'camera', quantity: 2, days: 3 });
  await confirmAndRetry(page);
  await expectDeskValue(page, 'receipts', '1');
  const inbox = page.getByTestId('inbox');
  await expect(inbox.getByRole('article')).toHaveCount(1);
  await expect(inbox).toContainText(id);
  await expect(inbox).toContainText('$108.00 USD');

  const days = page.getByLabel('Rental days');
  await days.fill('2');
  await expectDeskValue(page, 'receipts', '0');
  await expect(inbox).toBeEmpty();
  const confirm = page.getByRole('button', { name: 'Confirm rental' });
  await expect(confirm).toBeDisabled();
});
