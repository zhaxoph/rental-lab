import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { test as base } from '@zhaxoph/playcast/test';
import { createServer } from '../app/server.mjs';
import { withDesk } from '../evidence/desk.mjs';
import { instrument } from '../smoke/faults.mjs';

// Give each test an empty desk. Concurrent tests never need a shared reset endpoint.
export const test = base.extend({
  baseURL: async ({}, use, testInfo) => {
    // Exercise the real HTTP route and the original UI assertion against a disposable copy.
    if (process.env.RENTAL_LAB_FAULT === 'discount' && testInfo.project.name === 'ui' &&
        testInfo.title.startsWith('C3 | ') && testInfo.file.endsWith('desk.ui.spec.ts')) {
      // Show the known mutation for this training exercise, never infer a fix from an assertion.
      const file = 'app/rentals.mjs';
      const source = await readFile(file, 'utf8');
      const original = source.split(/\r?\n/);
      const mutated = instrument(source, 'discount').split(/\r?\n/);
      const index = original.findIndex((line, i) => line !== mutated[i]);
      if (index < 0) throw new Error('Pricing mutation did not change the service');
      await testInfo.attach('playcast-diagnostic', {
        contentType: 'application/json',
        body: Buffer.from(JSON.stringify({
          title: 'Injected pricing regression',
          detail: 'The API now applies the discount only after day three. A three-day quote costs $120 instead of $108. Restore the inclusive boundary in the pricing service. The demo changes a temporary copy only.',
          file, line: index + 1, before: mutated[index], after: original[index],
          replayCommand: 'npm run demo:failure',
          debugCommand: 'npm run demo:failure -- --debug',
        })),
      });
      await withDesk('discount', use);
      return;
    }
    const server = createServer();
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
      const address = server.address();
      if (!address || typeof address === 'string') throw new Error('Missing local port');
      await use(`http://127.0.0.1:${address.port}`);
    } finally {
      const closed = once(server, 'close');
      server.close();
      server.closeAllConnections();
      await closed;
    }
  },
});

export { expect } from '@zhaxoph/playcast/test';
