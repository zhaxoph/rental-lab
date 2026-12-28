import { createServer } from 'node:http';
import { lstat, readFile } from 'node:fs/promises';

// The HTML contains its own media. Serve only generated reports on the Codespace loopback port.
const reports = new URL('../playcast-report/', import.meta.url);
const entry = process.argv[2] === 'failure' ? 'failure.html' : 'index.html';
async function readReport(name) {
  if (!['index.html', 'failure.html'].includes(name)) throw new Error('Unknown report');
  const file = new URL(name, reports);
  if (!(await lstat(reports)).isDirectory() || !(await lstat(file)).isFile()) throw new Error('No report');
  return readFile(file);
}
try {
  await readReport(entry);
} catch {
  console.error('Generate the report first with ' + (entry === 'failure.html' ? 'npm run demo:failure' : 'npm test'));
  process.exit(1);
}
createServer(async (req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
  try {
    const path = req.url.split('?')[0];
    const data = await readReport(path === '/' ? entry : path.slice(1));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff', 'Content-Length': data.length });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4175, '127.0.0.1', () => {
  console.log('Open http://127.0.0.1:4175/' + entry + ' in your browser. Press Ctrl+C to stop.');
});
