import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { mkdir, readFile, rm } from 'node:fs/promises';
import { createServer } from '../app/server.mjs';
import { profileFor } from './contract.js';
import { evaluate } from './evaluate.js';

const profile = process.argv[2] ?? 'smoke';
profileFor(profile);
await mkdir('performance-results', { recursive: true });
for (const file of ['summary.json', 'metrics.json']) {
  await rm('performance-results/' + file, { force: true });
}

const app = createServer().listen(0, '127.0.0.1');
await once(app, 'listening');
try {
  const port = app.address().port;
  // Keep user-level k6 settings from overriding the CI workload or its outputs.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^K6_/i.test(key)));
  const child = spawn('k6', [
    'run', '--quiet', '--no-usage-report', '-e', 'LAB_PORT=' + port,
    '-e', 'LAB_PROFILE=' + profile, 'perf/rental.k6.js',
  ], { stdio: 'inherit', timeout: 120_000, env: { ...env, NO_PROXY: '127.0.0.1' } });
  const [code] = await once(child, 'exit');
  if (code !== 0) throw new Error('k6 failed or was interrupted. Exit code ' + code);
  const summary = JSON.parse(await readFile('performance-results/summary.json', 'utf8'));
  const issues = evaluate(summary, profile);
  if (issues.length) throw new Error('Incomplete performance evidence. ' + issues.join(', '));
} finally {
  app.close();
  app.closeAllConnections();
}
