# Acceptance criteria for cloud verification

These budgets are starting hypotheses for a small, single-process demo. Each requires evidence from the exact revision being reviewed.

| ID | Observable behavior | Failure condition |
| --- | --- | --- |
| AC1 | Two cameras for three days cost USD 108.00. The HTTP service stores the same amount and confirms the quote. | Wrong ID, amount, status code or saved state. |
| AC2 | Two concurrent confirmations for the same quote result in one receipt with that quote ID and total. | Either confirmation fails or a receipt is missing, duplicated or mismatched. |
| AC3 | Smoke completes 20 journeys with two virtual users. A separately selected load profile completes 200 journeys with eight. Each journey makes five requests. | Incomplete journeys, missing checks, unexpected HTTP errors or a failed business assertion. |
| AC4 | The 95th percentile stays below 250 ms for quote creation, saved-state reads and inbox reads, and below 400 ms for confirmation. | A limit is met or exceeded, or a required measurement is absent. |
| AC5 | The load generator can only address the disposable loopback service. The browser preview keeps state within the tab. | An external HTTP target is accepted, a redirect is followed or a preview requires a backend or credentials. |
| AC6 | A checkout supports an offline proof with Node.js. Cloud CI runs the proof, type checks, API tests, browser tests and k6, retaining reports. | A check is silently skipped, a performance failure is swallowed, or unrelated files appear in the public preview. |
| AC7 | A clean installation records one correct receipt and the two injected defects without private credentials. A standard run attaches nine Playcast videos to the nine browser tests. API tests record none. The optional portable player links 15 checks to three scenes in each language. English and Spanish must agree on the observed values and verdicts. The gallery links to a combined WebM by default or an MP4 when explicitly requested. | A missing clip, screenshot or combined video, an incorrect container or link, an unexpected failure, a missed defect, or a mismatch between UI and service fails the run. |

## Evidence rules

A local verification of the requests does not measure k6 latency. Only a completed k6 run supplies performance evidence. A cloud result must identify a GitHub run and revision. Missing runs stay pending.
