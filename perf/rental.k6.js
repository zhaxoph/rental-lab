import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';
import { budgets, isQuote, loopback, oneReceipt, order, profileFor } from './contract.js';

const profile = __ENV.LAB_PROFILE;
const origin = loopback(__ENV.LAB_PORT);
const { vus, iterations } = profileFor(profile);
const target = vus * iterations;
const receipts = new Counter('verified_receipts');

export const options = {
  scenarios: { confirmations: { executor: 'per-vu-iterations', vus, iterations, maxDuration: '90s' } },
  maxRedirects: 0,
  systemTags: ['status', 'method', 'name', 'scenario', 'check', 'expected_response'],
  summaryTrendStats: ['count', 'med', 'p(95)', 'p(99)', 'max'],
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
    http_reqs: [`count==${target * 5}`],
    iterations: [`count==${target}`],
    verified_receipts: [`count==${target}`],
    ...Object.fromEntries(Object.entries(budgets).map(([step, ms]) =>
      [`http_req_duration{step:${step}}`, [`p(95)<${ms}`]])),
  },
};

function params(step, headers = {}) {
  return { tags: { step, name: step }, headers, timeout: '5s', redirects: 0 };
}

function json(response) {
  try { return response.json(); } catch { return null; }
}

export default function () {
  receipts.add(0);
  const created = http.post(origin + '/api/quotes', JSON.stringify(order),
    params('create', { 'Content-Type': 'application/json' }));
  const draft = json(created);
  const id = draft?.id;
  if (!check(created, { 'AC1 | correct draft': r => r.status === 201 && isQuote(draft, id, 'draft') })) return;

  const quoteUrl = origin + '/api/quotes/' + id;
  const confirm = () => ({
    method: 'POST', url: quoteUrl + '/confirm', body: '',
    params: params('confirm', { 'x-role': 'agent', 'Idempotency-Key': 'quote-' + id }),
  });
  const pair = http.batch([confirm(), confirm()]);
  const confirmed = check(pair, {
    'AC2 | both confirmations agree': rows => rows.length === 2 &&
      rows.every(r => r.status === 200 && isQuote(json(r), id, 'confirmed')),
  });
  const saved = check(http.get(quoteUrl, params('read')), {
    'AC1 | saved state and price': r => r.status === 200 && isQuote(json(r), id, 'confirmed'),
  });
  const delivered = check(http.get(origin + '/api/inbox?quoteId=' + id, params('inbox')), {
    'AC2 | exactly one matching receipt': r => r.status === 200 && oneReceipt(json(r), id),
  });
  if (confirmed && saved && delivered) receipts.add(1);
}

export function handleSummary(data) {
  const m = data.metrics;
  const byStep = key => Object.fromEntries(Object.keys(budgets).map(step =>
    [step, m[`http_req_duration{step:${step}}`]?.values[key] ?? null]));
  const summary = {
    profile, target, requests: m.http_reqs?.values.count, iterations: m.iterations?.values.count,
    verified: m.verified_receipts?.values.count, checkRate: m.checks?.values.rate,
    checkCount: m.checks?.values.passes + m.checks?.values.fails,
    failureRate: m.http_req_failed?.values.rate,
    samples: byStep('count'),
    p95: byStep('p(95)'),
  };
  return {
    stdout: JSON.stringify(summary, null, 2) + '\n',
    'performance-results/summary.json': JSON.stringify(summary, null, 2) + '\n',
    'performance-results/metrics.json': JSON.stringify(m, null, 2) + '\n',
  };
}
