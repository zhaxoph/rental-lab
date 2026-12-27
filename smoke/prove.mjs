// Run the same HTTP test against two isolated, deliberately broken copies.
import assert from 'node:assert/strict';
import { run } from 'node:test';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { instrument } from './faults.mjs';

const original = readFileSync(new URL('../app/rentals.mjs', import.meta.url), 'utf8');
const proof = { passed: false, runs: {} };
const usd = cents => '$' + (cents / 100).toFixed(2);

async function smoke(id, expectedFailure) {
  const temp = mkdtempSync(join(tmpdir(), 'rental-lab-'));
  try {
    mkdirSync(join(temp, 'app'));
    mkdirSync(join(temp, 'smoke'));
    writeFileSync(join(temp, 'app/rentals.mjs'), instrument(original, id));
    copyFileSync(new URL('../app/server.mjs', import.meta.url), join(temp, 'app/server.mjs'));
    const file = join(temp, 'smoke/confirmation.test.mjs');
    copyFileSync(new URL('./confirmation.test.mjs', import.meta.url), file);

    // Read Node's test events directly so a crash or a skipped test cannot count as a catch.
    const tests = [];
    for await (const event of run({ files: [file], timeout: 15_000 })) {
      if (event.type === 'test:pass' || event.type === 'test:fail') tests.push(event);
    }
    assert.equal(tests.length, 1, 'Expected exactly one HTTP test for ' + id);
    const { type, data } = tests[0];
    assert.ok(!data.skip && !data.todo, 'The HTTP test must run for ' + id);
    const error = data.details.error?.cause;
    if (expectedFailure) {
      assert.equal(type, 'test:fail', 'Test missed the change to ' + id);
      assert.equal(error?.code, 'ERR_ASSERTION', data.details.error?.message);
      assert.equal(error.message.split('\n')[0], expectedFailure.message);
      assert.equal(error.expected, expectedFailure.expected);
      assert.equal(error.actual, expectedFailure.mutated);
    } else {
      assert.equal(type, 'test:pass', data.details.error?.message);
    }

    const evidence = JSON.parse(readFileSync(join(temp, 'test-results/rental-proof/smoke.json'), 'utf8'));
    proof.runs[id] = evidence;
    assert.equal(evidence.passed, !expectedFailure);
    if (expectedFailure) {
      assert.equal(evidence.expected[expectedFailure.field], error.expected);
      assert.equal(evidence.observed[expectedFailure.field], error.actual);
      evidence.caught = { message: expectedFailure.message, expected: error.expected, actual: error.actual };
    }
    return evidence.observed;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

try {
  console.log('Running the HTTP test on two deliberately broken copies and the original code.');
  const discount = await smoke('discount', {
    message: 'The third rental day qualifies for a 10% discount',
    field: 'totalCents', expected: 10800, mutated: 12000,
  });
  console.log(`1. Caught the late discount (quote HTTP ${discount.quoteHttp}). ` +
    `Expected ${usd(proof.runs.discount.expected.totalCents)}, observed ${usd(discount.totalCents)}.`);
  const duplicate = await smoke('duplicate', {
    message: 'A retry must not send another receipt',
    field: 'receiptCount', expected: 1, mutated: 2,
  });
  console.log(`2. Caught duplicate delivery for ${duplicate.quoteCount} quote. ` +
    `Confirmations returned HTTP ${duplicate.confirmations.map(c => c.http).join(' and ')}. ` +
    `Expected ${proof.runs.duplicate.expected.receiptCount} receipt, ` +
    `observed ${duplicate.receiptCount} in the inbox (HTTP ${duplicate.inboxHttp}).`);
  const control = await smoke('control');
  console.log(`3. Original passed. ${control.quoteCount} quote (HTTP ${control.quoteHttp}), ` +
    `${control.confirmations.length} confirmations (HTTP ${control.confirmations.map(c => c.http).join(' and ')}), ` +
    `${control.receiptCount} receipt for ${usd(control.receiptTotalsCents[0])} (HTTP ${control.inboxHttp}).`);
  proof.passed = true;
} finally {
  const directory = new URL('../test-results/rental-proof/', import.meta.url);
  mkdirSync(directory, { recursive: true });
  writeFileSync(new URL('prove.json', directory), JSON.stringify(proof, null, 2) + '\n');
  console.log('Regression evidence saved to test-results/rental-proof/prove.json');
  console.log('Run npm run evidence for browser screenshots and the visual report.');
}
