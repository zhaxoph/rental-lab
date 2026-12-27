import { budgets, profileFor } from './contract.js';

// Keep the evidence check independent of k6's exit status. An empty run cannot pass.
export function evaluate(summary, profile) {
  const { vus, iterations } = profileFor(profile);
  const target = vus * iterations;
  const issues = [];
  if (summary?.profile !== profile) issues.push('wrong profile');
  if (summary?.requests !== target * 5) issues.push('request count');
  if (summary?.iterations !== target) issues.push('incomplete journeys');
  if (summary?.verified !== target) issues.push('unverified receipts');
  if (summary?.checkCount !== target * 4) issues.push('check count');
  if (summary?.checkRate !== 1 || summary?.failureRate !== 0) issues.push('functional failures');
  for (const [step, limit] of Object.entries(budgets)) {
    const expected = step === 'confirm' ? target * 2 : target;
    if (summary?.samples?.[step] !== expected) issues.push(step + ' samples');
    const ms = summary?.p95?.[step];
    if (!Number.isFinite(ms) || ms < 0 || ms >= limit) issues.push(step + ' p95');
  }
  return issues;
}
