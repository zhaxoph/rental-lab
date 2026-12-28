# Rental Lab · Two clicks, one receipt

[![Rental desk checks](https://github.com/zhaxoph/rental-lab/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/zhaxoph/rental-lab/actions/workflows/test.yml)

Two cameras cost $20 each per day. A three-day rental qualifies for a 10% discount. The agent confirms the quote twice after a slow response. **The customer should receive one receipt for $108.00.**

Both confirmation requests can return HTTP 200 even if an extra receipt goes out. Playwright and k6 verify the saved quote and count the messages in a simulated inbox. The equipment rental desk, API and fictional records are all included.

[Open in GitHub Codespaces](https://github.com/codespaces/new/zhaxoph/rental-lab) · [Inspect CI runs](https://github.com/zhaxoph/rental-lab/actions/workflows/test.yml) · [Read the release review](REVIEW.md) · [AI use and attribution](#ai-use-and-attribution)

## Watch your own test run

In a Codespace, run `npm test` followed by `npm run report`. Open the link for port 4175. For a local checkout, [install the dependencies first](#run-the-28-playwright-tests). The Playcast 3.1 reporter writes **`playcast-report/index.html`** every time Playwright runs with the project configuration. You can also open the HTML directly in Chrome without starting a server.

Open the C3 browser test and select the discount check to seek the recording. Three views in the same report show how the price reached the customer.

| View | What to inspect in C3 |
| --- | --- |
| DOM | Find the `discount` element in a snapshot after the quote is saved. It displays $12.00. |
| Console | Find the message `Quote saved. Discount $12.00. Total $108.00.` emitted by the [rental desk](public/app.js). |
| Network | Open `POST /api/quotes` and compare the response fields `discountCents` and `totalCents` with the displayed amounts. |

The [Playwright config](playwright.config.ts) records traces and enables DOM and console inspection for this synthetic lab. The 19 API tests include HTTP evidence and run without a browser. The nine browser tests use Playwright video and [ordinary assertions](tests/desk-value.ts). Playcast adds captions after the run. **Guided** places labels next to the recorded controls and holds each step for at least 1.2 seconds at 1×. Use its download button for an annotated video. **Guided · DOM** reconstructs each available action from its trace snapshot after the run and measures the control in that image. It adds no waits to the tests. **Original** plays the unmodified WebM. Verify values in the recorded DOM, console and HTTP response.

The lab uses fictional records. By default it includes source files, JSON bodies and the original trace ZIP on failure. A trace can contain headers, cookies and page snapshots. Keep the report private in Codespaces. `npm run report:playwright` still serves the standard Playwright report.

For a smaller synthetic demo, run `PLAYCAST_SHARE_DEMO=1 npm run demo:failure` in Codespaces. The resulting Playcast HTML omits the full source files and raw trace ZIP. Playwright still writes its local trace. Review the remaining video, screenshots, DOM text, console, HTTP data, error details and example code snippets before sharing. Run the standard checks with this variable unset.

| Setting | Choices | Default |
| --- | --- | --- |
| `PLAYCAST_LANG` | `en` or `es` | `en` |
| `PLAYCAST_MODE` | `on`, `retain-on-failure` or `off` | `on` |

In Codespaces, run `PLAYCAST_LANG=es npm run test:ui` for Spanish. In PowerShell, set `$env:PLAYCAST_LANG = 'es'` and run `npm run test:ui`. Run `npm run report` to view the latest results.

**En español** · Cada prueba de interfaz genera su propio video. Para conservar solo los fallos, elegí `retain-on-failure`. El idioma cambia las anotaciones y el resultado. La interfaz de Rental Desk sigue en inglés.

## Debug a real failing test

[Watch C3 in 16 seconds](https://raw.githubusercontent.com/zhaxoph/rental-lab/main/docs/evidence/c3-discount.mp4) · Guided replay exported with [Playcast 3.1.2](https://github.com/zhaxoph/playcast) by Arturo Martinez. The captions and highlights come from the trace after the test finishes.

Run `npm run demo:failure` after setup. **Expect one failed test and exit code 1.** The [demo](scripts/demo-failure.mjs) runs only C3 from the [same UI suite](tests/desk.ui.spec.ts). It changes the discount boundary in a disposable copy of the pricing service. The original source, expected CSV amounts and normal report stay intact.

Open `playcast-report/failure.html` directly or run `npm run report -- failure`. In **Guided · DOM**, start playback from **Read the quote ID** to see the amber check turn red. Select **Discount** to jump straight to the mismatch. Follow the evidence in order.

1. C3 rents two cameras for three days. The test expects a $12.00 discount on $120.00. The browser displays $0.00.
2. Check the `discount` and `total` nodes under **DOM**. In **Console**, find `Quote saved. Discount $0.00. Total $120.00.`
3. Inspect `POST /api/quotes` in **Network**. HTTP 201 confirms creation, but `discountCents` is 0 and `totalCents` is 12000. The browser shows exactly what the service returned.
4. Look at the attached diagnostic. The [known mutation](smoke/faults.mjs) changed `days >= 3` to `days > 3` in the temporary service. Only this exercise supplies the before and after lines.
5. To compare the dashboard with the original trace, open the ZIP locally with `npx playwright show-trace <path-to-trace.zip>`. The dedicated failure files remain under `test-results/playwright-failure/`.
6. Run `npx playwright test desk.ui.spec.ts --project=ui --grep C3` to check the original pricing service. The expected total is $108.00. Run `npm test` again to restore the full 28-test dashboard.

To step through the broken case in the Playwright Inspector, use `npm run demo:failure -- --debug` on a desktop with a graphical display. The failure command sets its switch only for the child process. A direct Playwright rerun uses the original service.

## Watch the retry reach the inbox

[![Two successful HTTP confirmations still produce two receipts in the deliberately broken copy. Playcast marks the count in red.](docs/evidence/03-duplicado.png)](https://raw.githubusercontent.com/zhaxoph/rental-lab/main/docs/evidence/00-recorrido-completo.mp4)

[Watch in English (MP4)](https://raw.githubusercontent.com/zhaxoph/rental-lab/main/docs/evidence/00-recorrido-completo.mp4) · [Ver en español (MP4)](https://raw.githubusercontent.com/zhaxoph/rental-lab/main/docs/evidence/es/00-recorrido-completo.mp4)

| Scenario | English | Español |
| --- | --- | --- |
| Control | [One receipt](docs/evidence/01-confirmacion.png) | [Un recibo](docs/evidence/es/01-confirmacion.png) |
| Pricing defect | [Missing discount](docs/evidence/02-descuento.png) | [Descuento omitido](docs/evidence/es/02-descuento.png) |
| Delivery defect | [Duplicate receipt](docs/evidence/03-duplicado.png) | [Recibo duplicado](docs/evidence/es/03-duplicado.png) |

I built [Playcast](https://github.com/zhaxoph/playcast) to show what the browser displayed when each check ran. Select a timestamp in the report to see the check. English is the default for Rental Lab. The captions, scene titles and report follow the selected language. The app, HTTP responses and observed values stay exactly as recorded.

The optional gallery below adds two deliberately broken copies of the app for comparison. In [Codespaces](https://github.com/codespaces/new/zhaxoph/rental-lab), wait for setup, run the commands below and open forwarded port **4174**. For a [local checkout](#run-the-28-playwright-tests), install the dependencies and Chromium first.

```sh
npm run evidence
npm run evidence:open
```

For Spanish, run `npm run evidence:es`. Use `npm run evidence:both` to record both languages and verify all 15 results agree. Open `test-results/evidence/Playcast-EN-ES.html` or follow the EN / ES link printed by `npm run evidence:open`. Switch languages at the same point in a scene. The single HTML file works offline.

**En español** · Ejecutá `npm run evidence:es` y después `npm run evidence:open`. Para cambiar de idioma durante la reproducción, grabá con `npm run evidence:both` y abrí `Playcast-EN-ES.html`. Las anotaciones y el informe se traducen. Rental Desk conserva su interfaz en inglés.

Each run starts fresh local services for the three [browser scenarios](evidence/scenarios.mjs). It writes three WebM clips, three screenshots, a combined walkthrough, a JSON summary and an offline report under `test-results/evidence/en/` or `es/`. The root `index.html` opens the latest run. Recording one language replaces its own report and clears the combined player. Run `npm run evidence:check` with both reports to rebuild it. An explicit `--lang` flag (e.g. `npm run evidence -- --lang en`) overrides `PLAYCAST_LANG`.

Playwright supplies the recording tools. By default, Playcast joins the three scenes into `00-recorrido-completo.webm` without re-encoding them or installing a separate FFmpeg package. The MP4 samples above are prerecorded. To generate an MP4 yourself, set `PLAYCAST_FFMPEG_PATH` to the absolute path of a trusted FFmpeg executable with H.264 encoding support before running `npm run evidence`. The gallery links to the format stored in `summary.json`.

The [pinned Playcast distribution](vendor/zhaxoph-playcast-3.1.2.tgz) installs with `npm ci`. You do not need a token or an account with a package registry. The [Playcast Attribution License](vendor/PLAYCAST-LICENSE) applies to that package. Credit for these recordings goes to [Arturo Martinez (@zhaxoph)](https://github.com/zhaxoph).

## See the HTTP tests catch two bugs

In a Codespace terminal or in a checkout with Node.js 22 or later, run either command. Both work offline before installing packages.

```sh
npm run smoke
npm run prove
```

The [smoke test](smoke/confirmation.test.mjs) creates a quote through HTTP and sends two confirmation requests concurrently. The [second command](smoke/prove.mjs) runs the same test against temporary copies of the app, then verifies the original.

| Change | What the test catches |
| --- | --- |
| Start the discount on day four | The three-day rental costs $120 instead of $108. |
| Remove the guard against repeat confirmations | Two receipts reach the inbox for the same quote. |

The command fails if either defect goes undetected or the original code fails. It leaves your working files untouched.

The browser recording shows a user retrying after a response. The HTTP tests send the two requests concurrently. The two paths exercise different timing and verify the same receipt rule.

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

Download `playcast-report` for the interactive run, `playwright-report` for the native report, `k6-smoke` or `k6-load` for the performance JSON, `http-evidence` for concurrent requests and `playcast-evidence` for the separate gallery. Run `npm run test:contracts` without k6 to check the business assertions and rejection of incomplete reports.

To include a separate k6 result, point `PLAYCAST_K6_SUMMARY` at the chosen profile's `summary.json` when starting Playwright. For example, in a Codespace use `PLAYCAST_K6_SUMMARY=performance-results/summary.json npm test` after a completed performance run. The report only imports an explicitly selected summary. Playwright does not run k6 or assume the two runs used the same revision.

## Try it by hand

Run `npm start`, open [the local desk](http://127.0.0.1:4173) and keep the default values. Click **Create quote**, **Confirm rental**, **Retry confirmation**, then **Check inbox**. Change the duration to two days and create another quote. The new total should be $80 and its inbox should be empty.

In Codespaces, open forwarded port 4173. For an optional static demo, a maintainer can enable GitHub Actions as the Pages source and manually run the workflow on main with **Publish the tested browser demo** selected. Only after all three jobs pass can the five [preview files](cloud/build.mjs) deploy. A reload resets that demo. Performance tests always use the separate HTTP service.

## How I used AI-DLC

I started with a [release question](docs/aidlc/intent.md), wrote [acceptance criteria](docs/aidlc/spec.md) and split the [implementation plan](docs/aidlc/plan.md) into verifiable changes. The [contributor instructions](AGENTS.md) keep expected prices independent from the code. The [review](REVIEW.md) records what was tested and what would justify changing a budget.

## What the results establish

Each Playwright test uses an isolated server on a free loopback port. The [desk fixture](tests/fixtures.ts) gives each scenario a fresh service. Playwright assertions wait for the UI. Only the guided player adds time for reading captions. Failed tests are not automatically rerun. The [mailbox](app/rentals.mjs) appends each delivery and waits for queued work before reporting its contents. Storing only the latest receipt would conceal a second delivery.

The role header simulates a product permission. State lives in one process and disappears on restart. These tests cover overlapping requests within that process. Production authentication, delivery through a real email provider and recovery after a crash are outside this exercise.

## AI use and attribution

You can clone Rental Lab, run its tests and investigate failures privately for personal study, technical review or hiring. The [Rental Lab Evaluation License](LICENSE) covers this version. [Earlier MIT versions](https://github.com/zhaxoph/rental-lab/blob/aa8451a85a4e97551ffbb9cefd4771c3484b06dd847fc0c459d7dc90c94e465c/LICENSE) retain their original terms.

- **AI review.** You may ask how the inbox check catches duplicate receipts. Keep AI output to explanations and findings in prose. Do not ask for copies of code, tests or fixtures. Choose a tool that excludes the material from training and reuse beyond the review.
- **Reuse.** [Ask me first](https://www.linkedin.com/in/arturo-martinez-qa) for written permission to copy the implementation into another project, redistribute it, publish a hosted copy, build a reusable dataset or retrieval index, or train, fine-tune or evaluate AI models with it.
- **Credit.** Keep the license and copyright notice with source copies. Include the following credit in shared reviews and summaries, including AI-assisted ones. Credit alone does not authorize reuse.

> [Rental Lab](https://github.com/zhaxoph/rental-lab) by Arturo Martinez (@zhaxoph)
