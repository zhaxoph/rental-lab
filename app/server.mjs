import { readFile } from 'node:fs/promises';
import { createServer as httpServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { createRentals, RentalError } from './rentals.mjs';

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/styles.css', ['styles.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/transport.js', ['transport.js', 'text/javascript']],
]);

function json(res, status, value) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(value));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 8192) {
      req.resume();
      throw new RentalError(413, 'Request body exceeds 8 KiB.');
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function parseJson(body) {
  try {
    return JSON.parse(body);
  } catch {
    throw new RentalError(400, 'Invalid JSON.');
  }
}

export function createServer() {
  const rentals = createRentals();
  return httpServer(async (req, res) => {
    try {
      const { pathname, searchParams } = new URL(req.url, 'http://127.0.0.1');
      if (req.method === 'GET') {
        if (assets.has(pathname)) {
          const [file, type] = assets.get(pathname);
          const data = await readFile(new URL(`../public/${file}`, import.meta.url));
          res.writeHead(200, { 'Content-Type': `${type}; charset=utf-8` });
          return res.end(data);
        }
        if (pathname === '/healthz') return json(res, 200, { ok: true });
        if (pathname === '/api/inbox') {
          return json(res, 200, await rentals.getInbox(searchParams.get('quoteId')?.trim()));
        }
        const match = pathname.match(/^\/api\/quotes\/([^/]+)$/);
        if (match) return json(res, 200, rentals.getQuote(match[1]));
      }

      if (req.method === 'POST') {
        if (pathname === '/api/quotes') {
          const input = parseJson(await readBody(req));
          return json(res, 201, rentals.createQuote(input));
        }
        const match = pathname.match(/^\/api\/quotes\/([^/]+)\/confirm$/);
        if (match) {
          // This header simulates a role for local tests. It provides no authentication.
          if (req.headers['x-role'] !== 'agent') {
            throw new RentalError(403, 'Only an agent can confirm a quote.');
          }
          if (await readBody(req)) {
            throw new RentalError(400, 'Confirmation requires an empty body.');
          }
          const key = req.headers['idempotency-key']?.trim();
          return json(res, 200, rentals.confirm(match[1], key));
        }
      }
      return json(res, 404, { error: 'Route not found.' });
    } catch (err) {
      if (err instanceof RentalError) return json(res, err.status, { error: err.message });
      return json(res, 500, { error: 'Internal error.' });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createServer();
  server.listen(Number(process.env.PORT || 4173), '127.0.0.1', () => {
    console.log(`Rental Lab · http://127.0.0.1:${server.address().port}`);
  });
}
