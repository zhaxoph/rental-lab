# Field Kit | Rental workflow tests

_Proyecto principal con Playwright, TypeScript, y k6_

Two cameras cost $20 each per day. A three-day rental qualifies for a 10% discount. The agent confirms the quote twice after a slow response. **The customer should receive one receipt for $108.00.**

This is a self-contained exercise in Playwright, TypeScript and Node.js. All records are fictional. The app, HTTP API and simulated mailbox run on the same machine.

## See the tests catch two bugs

With Node.js 22 or later, run these commands in the project folder. Both work offline before installing packages.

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

## Run the full suite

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

The [CSV worksheet](tests/data/quotes.csv) supplies the same inputs and expected prices to the API and UI suites. Expected amounts are written in cents independently of the application calculation. Compare rows C2 and C3 to see the discount boundary.

## Try it by hand

Run `npm start`, open [the local desk](http://127.0.0.1:4173) and keep the default values. Click **Create quote**, **Confirm rental**, **Retry confirmation**, then **Check inbox**. Change the duration to two days and create another quote. The new total should be $80 and its inbox should be empty.

## What the results establish

Each Playwright test starts an [isolated server](tests/fixtures.ts) on a free loopback port. There are no shared accounts, fixed delays or retries. The [mailbox](app/rentals.mjs) appends each delivery and waits for queued work before reporting its contents. Storing only the latest receipt would conceal a second delivery.

The role header simulates a product permission. State lives in one process and disappears on restart. These tests cover overlapping requests within that process. Production authentication, delivery through a real email provider and recovery after a crash are outside this exercise.
