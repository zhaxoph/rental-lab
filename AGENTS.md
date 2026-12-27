# Working on Rental Lab

Use [the intent](docs/aidlc/intent.md), [acceptance criteria](docs/aidlc/spec.md) and [plan](docs/aidlc/plan.md) to select a risk. First write an example that would fail if the behavior changed. Keep expected prices and receipts independent of the implementation.

- Use invented data. Do not commit user sessions, credentials, traces, third-party assets or raw performance results.
- Keep k6 on the fresh loopback server. Do not add a target URL or run load against a deployed preview.
- Preserve the receipt history. Replacing the inbox with one entry per quote could hide a duplicate delivery.
- Keep the browser demo isolated. Only the five files checked by the [preview test](tests/preview.ui.spec.ts) belong in the Pages artifact.

Run `npm run smoke`, `npm run prove`, `npm run test:contracts` and `npm run check:scope`. For a full review, run `npm test` after setup. Stage new source files before checking their links. Use GitHub Actions for k6.

Update the [review](REVIEW.md) with the evidence and what remains unknown. A maintainer decides whether to change a budget or publish the preview. Never weaken a test to obtain a passing run.
