# Release review · rental confirmation under load

**Decision for [84d8233](https://github.com/zhaxoph/rental-lab/commit/84d823349c5b840988fc7d4d18ad7c02fe39a331d424a3444c68156cadb31a8b) · 27 December 2026.** The demo met the [acceptance criteria](docs/aidlc/spec.md) in [GitHub Actions run 2](https://github.com/zhaxoph/rental-lab/actions/runs/52059845303). All 28 Playwright tests passed. The load test sent 400 confirmations for 200 rentals. Each quote had exactly one matching receipt for $108.00.

## What k6 measured

Each profile ran against a fresh service on its own GitHub-hosted runner. Times are p95 HTTP durations in milliseconds. Both jobs reported zero failed requests and a 100% check pass rate.

| Profile | Verified rentals | Requests | Checks | Create | Confirm | Read | Inbox |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Smoke · 2 VUs](https://github.com/zhaxoph/rental-lab/actions/runs/52059845303/job/160970139579) | 20/20 | 100 | 80 | 4.36 | 27.24 | 0.55 | 0.73 |
| [Load · 8 VUs](https://github.com/zhaxoph/rental-lab/actions/runs/52059845303/job/160970139674) | 200/200 | 1,000 | 800 | 3.80 | 3.51 | 2.39 | 3.79 |

The smaller run recorded a higher confirmation p95. With only 40 confirmation samples in smoke, a few slow requests can move that percentile substantially. The jobs also used separate runners. Keep the original budgets until repeated runs with the same profile establish a baseline.

## What would block a release

| ID | Evidence | Result for this revision |
| --- | --- | --- |
| AC1 | [Pricing matrix](tests/data/quotes.csv) and [saved-state checks](tests/pricing.api.spec.ts). | Moving the discount boundary to day four caused the expected failure. |
| AC2 | [Confirmation tests](tests/confirmation.api.spec.ts) and [regression proof](smoke/prove.mjs). | The HTTP test caught the extra receipt after the retry guard was removed. The original code passed. |
| AC3 | [Contract tests](perf/contract.test.mjs) reject an absent check, missing receipt, wrong profile or partial sample set. | Both jobs recorded all five calls and four checks per rental. |
| AC4 | [Evidence checks](perf/evaluate.js) reject missing measurements and p95 values at or above each budget. | Confirmation stayed below 400 ms. Creation and both reads stayed below 250 ms. |
| AC5 | [Port restrictions](perf/contract.js) and [browser preview](tests/preview.ui.spec.ts). | The preview loaded five static files, made no API calls and cleared the inbox on reload. |
| AC6 | The [workflow](.github/workflows/test.yml) runs the offline proof before any npm installation in its job. | CI uploaded the Playwright report and both k6 reports. The optional Pages job was skipped. |

## Recording the browser evidence

The normal `npm test` run uses a [Playwright fixture](tests/fixtures.ts). In a local run all 28 tests passed and the HTML report contained nine Playcast videos. The [CI check](scripts/check-recordings.mjs) verifies the attachments separately from the optional gallery. Failed browser tests keep the trace for debugging.

The original performance measurements above apply only to the linked revision. The Playcast recording runs a separate, sequential browser retry. It uses the same two controlled mutations as the concurrent HTTP proof.

| Criterion | How to check | Local result |
| --- | --- | --- |
| AC7 | Run `npm run evidence:both` after setup and open `test-results/evidence/Playcast-EN-ES.html`. Switch languages and inspect the timestamps. | All 15 checks agreed across both languages in the local run. The control produced one $108 receipt. The injected faults produced a $0 discount, a $120 total and two receipts respectively. |

The [recording job](.github/workflows/test.yml) saves a separate `playcast-evidence` artifact for each tested revision. Shared screenshots and video contain only fictional data. Timings in the video include pauses for reading annotations and cannot be used to estimate latency.

## Playcast 3 reporter verification

The [reporting configuration](playwright.config.ts) writes a portable report independently of the gallery. [The report check](scripts/check-report.mjs) looks for 28 passing tests, nine distinct browser videos and HTTP evidence for all 19 API tests. The [failure exercise](scripts/demo-failure.mjs) reruns the real C3 test against the day-four pricing mutation. Check for a failed discount assertion, a 201 response with the wrong price, a screenshot and a trace. The diagnosis attached to this example comes from the controlled source change.

A local comparison of the isolated HTTP services returned 201 for both C3 requests. The original service returned a $12.00 discount and $108.00 total. The changed copy returned a $0.00 discount and $120.00 total. The local Playwright demo failed at `tests/desk-value.ts:19` on the discount field. The generated report included the failed check, the broken quote response, the actual mutation at `app/rentals.mjs:30`, a screenshot, a video and a trace.

The local 3.0.0 verification passed all 28 tests. The reporter produced nine annotated videos and recorded 111 HTTP exchanges across the run. The [workflow](.github/workflows/test.yml) checks the normal report before running the isolated failure exercise. It requires exit code 1 and verifies the specific C3 mismatch, response, video cue, trace and screenshot. The exercise writes to a separate directory.

The GitHub Actions and k6 measurements above describe their linked revision only. Validate the new report artifact in CI before making claims about this revision in Codespaces or on a hosted runner.

## Verifying the WebM walkthrough

The [gallery check](evidence/check.mjs) inspects the combined video header and the format shown in each language. Run `npm run evidence:both` with `PLAYCAST_FFMPEG_PATH` unset to verify the default WebM path. Open each language report, follow the walkthrough link and seek to the duplicate receipt in the final scene. A separately supplied encoder is only needed to repeat this check with MP4. The historical Actions and k6 results do not verify this change.

## Reviewing a later change

1. Record the commit, Actions link and profile. Compare the request count, verified receipts and samples per step in the k6 artifact with [the criteria](docs/aidlc/spec.md).
2. If an assertion fails, reproduce it with a single quote before investigating throughput. For an isolated high p95, collect comparable runs using the same workload and runner class. Keep the original failure visible.
3. Review the smoke and load profiles separately. Any proposed change to a budget needs an explanation and measured examples. A maintainer can then decide whether to enable the public demo.

The in-memory service cannot establish behavior across independent workers, real mail delivery or production capacity. This review covers GitHub Actions. The browser test served the static build on loopback. Codespaces and a live Pages deployment remain outside this verification.
