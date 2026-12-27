# Can a reviewer reproduce a release decision from a browser?

The rental desk already checks single transactions. A second click can arrive while a first request is still in flight. A fast response alone tells us little about the price the customer paid or the number of receipts delivered.

We want a reviewer to open this project without setting up a workstation, run the tests in the cloud and see a failed check when a retry sends a second receipt. We also want enough evidence to distinguish a slow build from an incorrect one.

## Scope

- Run a bounded performance check against an isolated instance of the demo on a GitHub runner.
- Give a reviewer a browser workspace, a small interactive preview and direct links to the code behind each decision.
- Keep the full HTTP workflow reproducible locally. Use fictional quotes and an in-memory inbox throughout.

## Decisions that stay with the maintainer

Review the performance budgets after comparable hosted runs. Decide whether to publish the optional preview. A passing run alone never grants permission to publish.

This change excludes external load targets, persistent customer records, real email delivery, production capacity estimates and paid infrastructure provisioning.
