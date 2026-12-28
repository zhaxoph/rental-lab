import { lstat, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { copy, getLanguage } from './language.mjs';

const dir = new URL('../test-results/evidence/', import.meta.url);
const language = getLanguage(null);
const latest = 'index.html';
const entry = language ? language + '/index.html' : latest;
const allowed = /^(?:Playcast-EN-ES\.html|index\.html|(?:en|es)\/(?:index\.html|summary\.json|00-recorrido-completo\.(?:webm|mp4)|(?:01-confirmacion|02-descuento|03-duplicado)\.(?:png|webm)))$/;
const types = { html: 'text/html', png: 'image/png', webm: 'video/webm', mp4: 'video/mp4', json: 'application/json' };

async function fileFor(name) {
  if (!allowed.test(name) || !(await lstat(dir)).isDirectory()) throw new Error();
  if (name.includes('/') && !(await lstat(new URL(name.slice(0, 2), dir))).isDirectory()) throw new Error();
  const file = new URL(name, dir);
  if (!(await lstat(file)).isFile()) throw new Error();
  return file;
}

let t;
try {
  const home = await fileFor(entry);
  const last = language ?? (await readFile(home, 'utf8')).match(/<html lang="(en|es)">/)?.[1];
  t = copy[last ?? 'en'];
} catch {
  console.error(copy[language ?? 'en'].unavailable + ' · npm run evidence' + (language ? ' -- --lang ' + language : ''));
  process.exit(1);
}

// Only serve generated report assets. A single byte range supports video seeking.
createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(404).end();
  if (path === '/' && language) return res.writeHead(302, { Location: '/' + entry, 'Cache-Control': 'no-store' }).end();
  if (/^\/(?:en|es)$/.test(path)) return res.writeHead(302, { Location: path + '/' }).end();
  const name = path.slice(1) + (path.endsWith('/') ? latest : '');
  try {
    const data = await readFile(await fileFor(name));
    const size = data.length;
    const headers = {
      'Content-Type': types[name.split('.').pop()], 'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    };
    const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
    if (match && (match[1] || match[2])) {
      const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
      const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
      if (start > end) return res.writeHead(416, { 'Content-Range': 'bytes */' + size }).end();
      headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + size;
      return res.writeHead(206, { ...headers, 'Content-Length': end - start + 1 }).end(data.subarray(start, end + 1));
    }
    res.writeHead(200, { ...headers, 'Content-Length': size }).end(data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4174, '127.0.0.1', () => {
  console.log(t.serve + ' · http://127.0.0.1:4174/');
  fileFor('Playcast-EN-ES.html').then(() => {
    console.log('EN / ES · http://127.0.0.1:4174/Playcast-EN-ES.html');
  }).catch(() => {});
  console.log(t.instructions);
});
