import { once } from 'node:events';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { expect, test } from '@playwright/test';
import { expectDeskValue } from './desk-value.js';
import { clickDeskButton, confirmAndRetry, readQuoteId } from './desk-actions.js';

test('the tab-only preview delivers one receipt under /rental-lab/ and resets on reload', async ({ page }) => {
  const dist = new URL('../dist/', import.meta.url);
  const files = ['app.js', 'index.html', 'rentals.js', 'styles.css', 'transport.js'];
  expect(readdirSync(dist).sort(), 'The preview contains only the five public files').toEqual(files);

  // Serve only the public build, with the same subpath as a project on GitHub Pages.
  const assets = new Map(files.map(file => {
    const path = '/rental-lab/' + (file === 'index.html' ? '' : file);
    const type = file.endsWith('.js') ? 'text/javascript' : file === 'styles.css' ? 'text/css' : 'text/html';
    return [path, { type, body: readFileSync(new URL(file, dist)) }];
  }));
  const server = createServer((req, res) => {
    const asset = assets.get(req.url ?? '');
    if (!asset || req.method !== 'GET') return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': asset.type }).end(asset.body);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Missing preview port');
    const origin = `http://127.0.0.1:${address.port}`;
    const requests = new Set<string>();
    page.on('request', request => requests.add(request.method() + ' ' + request.url()));
    await page.goto(origin + '/rental-lab/');
    const notice = page.getByText('Demo in this tab only. Reload to reset.');
    await expect(notice).toBeVisible();
    await clickDeskButton(page, 'Create quote');
    await expectDeskValue(page, 'total', '$108.00');
    const id = await readQuoteId(page);
    await confirmAndRetry(page);
    const receipt = page.getByTestId('inbox').getByRole('article');
    await expect(receipt).toHaveCount(1);
    await expect(receipt).toContainText(`Your rental ${id} is confirmed for $108.00 USD.`);
    await page.reload();
    await expectDeskValue(page, 'receipts', '0');
    const inbox = page.getByTestId('inbox');
    const check = page.getByRole('button', { name: 'Check inbox' });
    const reference = page.getByTestId('quote-id');
    await expect(inbox).toBeEmpty();
    await expect(check).toBeDisabled();
    await expect(reference).toHaveText('Create a quote to see the total.');
    // An empty form alone would not detect an inbox persisted between page loads.
    await expect(page.evaluate(async quoteId => {
      const desk = await import(new URL('./transport.js', location.href).href);
      return desk.getInbox(quoteId);
    }, id), 'The missing quote returns the expected error').rejects.toThrow('Quote not found.');
    expect(requests, 'The tab requested only the five public files').toEqual(new Set([...assets.keys()].map(path => 'GET ' + origin + path)));
  } finally {
    server.close();
    server.closeAllConnections();
  }
});
