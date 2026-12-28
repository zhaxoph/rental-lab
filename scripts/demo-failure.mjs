import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Do not overwrite evidence from the normal run or let a stale report stand in for a new one.
const debug = process.argv[2] === '--debug';
if (process.argv.length > (debug ? 3 : 2)) throw new Error('Usage: npm run demo:failure [-- --debug]');
rmSync('playcast-report/failure.html', { force: true });
console.log('Failure demo: isolated day-four discount regression. Expect one failing C3 test and exit code 1.');
const result = spawnSync(process.execPath, [
  fileURLToPath(import.meta.resolve('@playwright/test/cli')),
  'test', 'desk.ui.spec.ts', '--project=ui', '--grep', 'C3 \\|', '--workers=1',
  ...(debug ? ['--debug'] : []),
], {
  stdio: 'inherit',
  env: { ...process.env, RENTAL_LAB_FAULT: 'discount', PLAYCAST_MODE: 'on', PLAYCAST_LANG: 'en' },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
