import { once } from 'node:events';
import { test as base } from '@zhaxoph/playcast/test';
import { createServer } from '../app/server.mjs';

// Give each test an empty desk. Concurrent tests never need a shared reset endpoint.
export const test = base.extend({
  baseURL: async ({}, use) => {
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
