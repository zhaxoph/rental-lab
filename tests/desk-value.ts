import type { Page } from '@playwright/test';
import { expect } from '@zhaxoph/playcast/test';
import { copy } from '../evidence/language.mjs';

// Only mark the three synthetic fields. Never serialize the page or an assertion error.
export async function expectDeskValue(page: Page, field: 'discount' | 'total' | 'receipts', expected: string) {
  const loc = page.getByTestId(field === 'receipts' ? 'message-count' : field);
  const pc = page.playcast;
  const annotate = async (ok: boolean) => {
    if (!pc) return;
    const text = await loc.textContent({ timeout: 500 }).catch(() => null);
    const observed = text?.trim() ?? (pc.language === 'es' ? 'No disponible' : 'Unavailable');
    await pc.verificar(text === null ? null : loc, copy[pc.language].fields[field], {
      esperado: expected, encontrado: observed, ok: ok && observed === expected, pausa: 900,
    });
  };
  try {
    // Keep Playwright's retries and diagnostics as the source of the verdict.
    await expect(loc).toHaveText(expected);
  } catch (error) {
    await annotate(false).catch(() => {});
    throw error;
  }
  await annotate(true);
}
