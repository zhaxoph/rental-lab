import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

export async function expectDeskValue(page: Page, field: 'discount' | 'total' | 'receipts', expected: string) {
  const loc = page.getByTestId(field === 'receipts' ? 'message-count' : field);
  await expect(loc).toHaveText(expected);
}
