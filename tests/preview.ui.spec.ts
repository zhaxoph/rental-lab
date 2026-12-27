import { once } from 'node:events';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { expect, test } from '@zhaxoph/playcast/test';
import { expectDeskValue } from './desk-value.js';

test('the tab-only preview delivers one receipt under /rental-lab/ and resets on reload', async ({ page }) => {
  const dist = new URL('../dist/', import.meta.url);
  const files = ['app.js', 'index.html', 'rentals.js', 'styles.css', 'transport.js'];
  expect(readdirSync(dist).sort()).toEqual(files);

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
    await expect(page.getByText('Demo in this tab only. Reload to reset.')).toBeVisible();
    await page.getByRole('button', { name: 'Create quote' }).click();
    await expectDeskValue(page, 'total', '$108.00');
    const id = await page.getByTestId('quote-id').innerText();
    await page.getByRole('button', { name: 'Confirm rental' }).click();
    await page.getByRole('button', { name: 'Retry confirmation' }).click();
    await page.getByRole('button', { name: 'Check inbox' }).click();
    const receipt = page.getByTestId('inbox').getByRole('article');
    await expect(receipt).toHaveCount(1);
    await expect(receipt).toContainText(`Your rental ${id} is confirmed for $108.00 USD.`);

    await page.reload();
    await expectDeskValue(page, 'receipts', '0');
    await expect(page.getByTestId('inbox')).toBeEmpty();
    await expect(page.getByRole('button', { name: 'Check inbox' })).toBeDisabled();
    await expect(page.getByTestId('quote-id')).toHaveText('Create a quote to see the total.');
    // An empty form alone would not detect an inbox persisted between page loads.
    await expect(page.evaluate(async quoteId => {
      const desk = await import(new URL('./transport.js', location.href).href);
      return desk.getInbox(quoteId);
    }, id)).rejects.toThrow('Quote not found.');
    expect(requests).toEqual(new Set([...assets.keys()].map(path => 'GET ' + origin + path)));
  } finally {
    server.close();
    server.closeAllConnections();
  }
});
