# Release review · first cloud workflow

The local suite reproduced the pricing and retry behavior. The first hosted run still needs to establish the performance baseline. The table describes the initial handoff. For later changes, inspect the [run for the revision](https://github.com/zhaxoph/rental-lab/actions/workflows/test.yml) being considered.

| ID | Evidence | Decision at handoff |
| --- | --- | --- |
| AC1 | [Pricing matrix](tests/data/quotes.csv) and [saved-state checks](tests/pricing.api.spec.ts). Moving the discount boundary to day four caused the expected failure. | Verified locally. |
| AC2 | [Confirmation tests](tests/confirmation.api.spec.ts) and [regression proof](smoke/prove.mjs). Removing the repeat guard delivered two receipts and the test caught it. | Verified locally for one process. |
| AC3 | [Contract tests](perf/contract.test.mjs) reject an absent check, missing receipt, wrong profile or partial sample set. | Validator verified locally. Both k6 workloads await execution. |
| AC4 | [Evidence checks](perf/evaluate.js) reject missing measurements and p95 values at or above each budget. | Boundaries verified using test inputs. No latency measurements yet. |
| AC5 | [Port restrictions](perf/contract.js) and [browser preview](tests/preview.ui.spec.ts). The preview loaded only five static assets and a reload cleared the inbox. | Verified locally. The runner and hosted preview remain unverified. |
| AC6 | The [workflow](.github/workflows/test.yml) separates business checks, Playwright and performance. The offline proof runs without npm dependencies. | Local checks passed. Hosted reports, Codespaces and optional Pages deployment await verification. |

## Decision after the first run

1. Record the commit, Actions link and profile. Compare the request count, verified receipts and samples per step in the k6 artifact with [the criteria](docs/aidlc/spec.md).
2. If an assertion fails, reproduce it with a single quote before investigating throughput. For an isolated high p95, collect comparable runs using the same workload and runner class. Keep the original failure visible.
3. Review the smoke and load profiles separately. Any proposed change to a budget needs an explanation and measured examples. A maintainer can then decide whether to enable the public demo.

The in-memory service cannot establish behavior across independent workers, real mail delivery or production capacity.
