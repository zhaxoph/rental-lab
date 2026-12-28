import type { Page } from '@playwright/test';

export async function clickDeskButton(page: Page, name: 'Create quote' | 'Confirm rental' | 'Retry confirmation' | 'Check inbox') {
  const button = page.getByRole('button', { name });
  await button.click();
}

export async function readQuoteId(page: Page) {
  const reference = page.getByTestId('quote-id');
  return reference.innerText();
}

export async function confirmAndRetry(page: Page) {
  await clickDeskButton(page, 'Confirm rental');
  await clickDeskButton(page, 'Retry confirmation');
  await clickDeskButton(page, 'Check inbox');
}
