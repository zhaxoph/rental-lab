import { once } from 'node:events';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { instrument } from '../smoke/faults.mjs';

// Run the actual HTTP service with the same deliberate changes as npm run prove.
// Each scene gets clean service state and a fresh loopback origin.
export async function withDesk(id, use) {
  const dir = await mkdtemp(join(tmpdir(), 'rental-evidence-'));
  let server;
  try {
    await mkdir(join(dir, 'app'));
    await cp('public', join(dir, 'public'), { recursive: true });
    await cp('app/server.mjs', join(dir, 'app/server.mjs'));
    const original = await readFile('app/rentals.mjs', 'utf8');
    await writeFile(join(dir, 'app/rentals.mjs'), instrument(original, id));
    const { createServer } = await import(pathToFileURL(join(dir, 'app/server.mjs')).href);
    server = createServer().listen(0, '127.0.0.1');
    await once(server, 'listening');
    await use('http://127.0.0.1:' + server.address().port);
  } finally {
    if (server?.listening) {
      const closed = once(server, 'close');
      server.close();
      server.closeAllConnections();
      await closed;
    }
    await rm(dir, { recursive: true, force: true });
  }
}
