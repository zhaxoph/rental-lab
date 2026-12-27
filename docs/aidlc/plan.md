# Implementation and verification plan

1. **Baseline.** Preserve the working rental desk, the seven-row quote matrix, 27 Playwright tests and the two deliberate regressions in a standalone commit.
2. **AC1–AC4.** Write independent assertions for a USD 108.00 receipt. Exercise failures for a wrong total, duplicate message and a mismatched quote. Add two bounded k6 profiles. Require complete journeys in addition to latency thresholds.
3. **AC5.** Start a fresh HTTP service for each profile on a free loopback port. Keep the public demo isolated from traffic generation. Test the static preview under a repository subpath.
4. **AC6.** Run checks on disposable GitHub runners. Provide a Codespaces configuration. Require a deliberate action to deploy the static preview.
5. **Review.** Inspect the staged files, rerun the suite from an exported checkout and record actual evidence in the [review](../../REVIEW.md). Keep unverified outcomes visible.
6. **Follow-up.** Collect comparable smoke summaries. If an endpoint repeatedly exceeds its budget, open a new intent describing the evidence, reproduce the issue and review any budget change separately.
7. **AC7.** Verify one Playcast attachment per UI test and none for API tests. Keep traces on failure. Run the three examples from the HTTP proof through the browser in English and Spanish using a pinned Playcast package. Compare all 15 results independently of translated labels and timings. Compare the rendered quote, confirmation responses and inbox. Require the exact two price differences and one extra receipt. Save only portable evidence from synthetic runs and keep it separate from the Pages artifact.
