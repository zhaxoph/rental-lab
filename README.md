# Rental Lab · Two clicks, one receipt

[![Rental desk checks](https://github.com/zhaxoph/rental-lab/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/zhaxoph/rental-lab/actions/workflows/test.yml)

_Proyecto principal con Playwright, TypeScript, y k6_

Two cameras cost $20 each per day. A three-day rental qualifies for a 10% discount. The agent confirms the quote twice after a slow response. **The customer should receive one receipt for $108.00.**

Both confirmation requests can return HTTP 200 even if an extra receipt goes out. Playwright and k6 verify the saved quote and count the messages in a simulated inbox. The equipment rental desk, API and fictional records are all included.

[Open in GitHub Codespaces](https://github.com/codespaces/new/zhaxoph/rental-lab) · [Inspect CI runs](https://github.com/zhaxoph/rental-lab/actions/workflows/test.yml) · [Read the release review](REVIEW.md) · [AI use and attribution](#ai-use-and-attribution)

## See the tests catch two bugs

In a Codespace terminal or in a checkout with Node.js 22 or later, run either command. Both work offline before installing packages.

```sh
npm run smoke
npm run prove
```

The [smoke test](smoke/confirmation.test.mjs) creates a quote through HTTP and sends two confirmation requests concurrently. The [second command](smoke/prove.mjs) runs the same test against temporary copies of the app, then verifies the original.

| Change | What the test catches |
| --- | --- |
| Start the discount on day four | The third day costs $120 instead of $108. |
| Remove the guard against repeat confirmations | Two receipts reach the inbox for the same quote. |

The command fails if either defect goes undetected or the original code fails. It leaves your working files untouched.

![A confirmed quote and its single local receipt](docs/desk.png)

## Run the 28 Playwright tests

The [Codespaces setup](.devcontainer/devcontainer.json) installs the dependencies, Chromium and k6. In that environment, skip straight to `npm test`. For a fresh local checkout, run all three commands.

```sh
npm ci
npx playwright install chromium
npm test
```

Run `npm run report` to open the HTML report. Failed browser checks retain a screenshot and trace. `npm run test:api` works without a browser installation after `npm ci`. Use `npm run test:ui` for the browser tests alone.

| Tests | What to inspect |
| --- | --- |
| [15 API pricing tests](tests/pricing.api.spec.ts) | Seven quotes checked against the stored record plus eight invalid requests. The API rejects a caller-supplied price. |
| [4 API confirmation tests](tests/confirmation.api.spec.ts) | A viewer tries to confirm, a key is missing, multiple attempts overlap, and two quotes compete for the same key. The tests check the saved state and the inbox after each outcome. |
| [8 browser tests](tests/desk.ui.spec.ts) | Seven quotes go through the form and are read back through the API. The last test confirms, retries, checks the receipt and edits the form to ensure the old receipt clears. |
| [1 static preview test](tests/preview.ui.spec.ts) | The demo runs under a repository subpath, makes no API calls and clears its inbox on reload. |

The [CSV worksheet](tests/data/quotes.csv) supplies the same inputs and expected prices to the API and UI suites. Expected amounts are written in cents independently of the application calculation. Compare rows C2 and C3 to see the discount boundary.

## Test the same risk under load

The [GitHub Actions workflow](.github/workflows/test.yml) runs smoke on pull requests and both profiles on pushes to main. To repeat one profile, open **Actions → Rental desk checks → Run workflow** and select **smoke** or **load**. The [runner](perf/run.mjs) starts a new service on a free loopback port and stops it after the run. It accepts no external target.

| Profile | Virtual users | Rentals | HTTP requests | Checks | Command with k6 1.8.2 |
| --- | ---: | ---: | ---: | ---: | --- |
| Smoke | 2 | 20 | 100 | 80 | `npm run perf:smoke` |
| Load | 8 | 200 | 1,000 | 800 | `npm run perf:load` |

Each [journey](perf/rental.k6.js) creates a quote, sends two confirmations together, reads the saved quote and checks the inbox. The initial p95 limits are **250 ms** for creation and each read, and **400 ms** for confirmation. Every check must pass. The [validator](perf/evaluate.js) also rejects incomplete measurements. These are proposed budgets for the demo.

The run summary shows request counts, receipts and latency by step. Download `k6-smoke` or `k6-load` for the JSON and `playwright-report` for browser evidence. Run `npm run test:contracts` without k6 to check the business assertions and rejection of incomplete reports.

## Try it by hand

Run `npm start`, open [the local desk](http://127.0.0.1:4173) and keep the default values. Click **Create quote**, **Confirm rental**, **Retry confirmation**, then **Check inbox**. Change the duration to two days and create another quote. The new total should be $80 and its inbox should be empty.

In Codespaces, open forwarded port 4173. For an optional static demo, a maintainer can enable GitHub Actions as the Pages source and manually run the workflow on main with **Publish the tested browser demo** selected. Only after all three jobs pass can the five [preview files](cloud/build.mjs) deploy. A reload resets that demo. Performance tests always use the separate HTTP service.

## How I used AI-DLC

I started with a [release question](docs/aidlc/intent.md), wrote [six acceptance criteria](docs/aidlc/spec.md) and split the [implementation plan](docs/aidlc/plan.md) into verifiable changes. The [contributor instructions](AGENTS.md) keep expected prices independent from the code. The [review](REVIEW.md) records what was tested and what would justify changing a budget.

## What the results establish

Each Playwright test starts an [isolated server](tests/fixtures.ts) on a free loopback port. There are no shared accounts, fixed delays or retries. The [mailbox](app/rentals.mjs) appends each delivery and waits for queued work before reporting its contents. Storing only the latest receipt would conceal a second delivery.

The role header simulates a product permission. State lives in one process and disappears on restart. These tests cover overlapping requests within that process. Production authentication, delivery through a real email provider and recovery after a crash are outside this exercise.

## AI use and attribution

You can clone Rental Lab, run its tests and investigate failures privately for personal study, technical review or hiring. The [Rental Lab Evaluation License](LICENSE) covers this version. [Earlier MIT versions](https://github.com/zhaxoph/rental-lab/blob/aa8451a85a4e97551ffbb9cefd4771c3484b06dd847fc0c459d7dc90c94e465c/LICENSE) retain their original terms.

- **AI review.** You may ask how the inbox check catches duplicate receipts. Keep AI output to explanations and findings in prose. Do not ask for copies of code, tests or fixtures. Choose a tool that excludes the material from training and reuse beyond the review.
- **Reuse.** [Ask me first](https://www.linkedin.com/in/arturo-martinez-qa) for written permission to copy the implementation into another project, redistribute it, publish a hosted copy, build a reusable dataset or retrieval index, or train, fine-tune or evaluate AI models with it.
- **Credit.** Keep the license and copyright notice with source copies. Include the following credit in shared reviews and summaries, including AI-assisted ones. Credit alone does not authorize reuse.

> [Rental Lab](https://github.com/zhaxoph/rental-lab) by Arturo Martinez (@zhaxoph)
