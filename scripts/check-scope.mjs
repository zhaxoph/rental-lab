import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize, sep } from 'node:path';
import assert from 'node:assert/strict';

const generated = new Set(['node_modules', 'playwright-report', 'playwright-report-failure', 'playcast-report', 'blob-report', 'test-results', 'performance-results', 'dist']);
function sourceFiles(dir = '.') {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (generated.has(entry.name)) return [];
    const path = join(dir, entry.name);
    return entry.isDirectory() ? sourceFiles(path) : [path.split(sep).join('/')];
  });
}

// In Git, inspect every tracked path, even if it was force-added. Support a source ZIP too.
const files = new Set(existsSync('.git')
  ? execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean)
  : sourceFiles());
const read = path => readFileSync(path, 'utf8');
for (const path of files) {
  assert(!path.split('/').some(part => generated.has(part) || part === '.auth'), 'Generated file: ' + path);
  assert(!/(^|\/)(\.env[^/]*|\.npmrc|id_rsa)$|\.(har|pem|key|pfx|p12|log|zip|bundle)$/i.test(path), 'Excluded file: ' + path);
  if (!path.endsWith('.md')) continue;
  for (const [, href] of read(path).matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|#)/.test(href)) continue;
    const target = normalize(join(dirname(path), href.split('#')[0])).split(sep).join('/');
    assert(files.has(target), 'Missing source link in ' + path + ' -> ' + target);
  }
}

const spec = read('docs/aidlc/spec.md');
const review = read('REVIEW.md');
for (const id of ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7']) {
  assert(spec.includes('| ' + id + ' |') && review.includes('| ' + id + ' |'), 'Missing review for ' + id);
}
assert.equal(read('tests/data/quotes.csv').trim().split(/\r?\n/).length, 8, 'Review the pricing matrix');
console.log('Checked source paths, local links, seven quote fixtures and seven acceptance criteria.');
