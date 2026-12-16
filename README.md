# repair-workshop-desk

Service Bench: a browser-only repair ticket desk. Log a device at intake, set an estimate, get it approved, run the repair and test checklist, cap the final charge against the approved estimate, and hand the device back with a customer summary. All data is synthetic.

[![CI](https://github.com/iammehedi1/repair-workshop-desk/actions/workflows/ci.yml/badge.svg)](https://github.com/iammehedi1/repair-workshop-desk/actions/workflows/ci.yml) [![Release](https://img.shields.io/github/v/release/iammehedi1/repair-workshop-desk)](https://github.com/iammehedi1/repair-workshop-desk/releases) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**Live demo:** https://iammehedi1.github.io/repair-workshop-desk/

![Repair queue beside an open repair ticket with its lifecycle rail, estimate, current step and bench history](docs/screenshot.webp)

## Why it exists

Repair shops lose money and trust in the same few places: work starts before the customer approves a price, a device goes back untested, or the bill comes in far above the estimate. This demo keeps those rules in one tested module that the page runs unchanged.

## Quick start

```sh
git clone https://github.com/iammehedi1/repair-workshop-desk.git
cd repair-workshop-desk
npm test          # 17 tests, no dependencies to install
npm start         # serves on http://127.0.0.1:11708
```

Node 22+ for the tests, Python 3 for the static server.

## Example output

`npm run sample` replays a fixed ticket through `project.mjs` and writes [`docs/sample-session.txt`](docs/sample-session.txt) and [`docs/sample-JOB-003-summary.csv`](docs/sample-JOB-003-summary.csv). CI regenerates both and fails on any difference.

```text
error start     {}                       Complete the previous repair step first.
ok    estimate  {"amount":"89.00"}       JOB-003: Estimate set to $89.00.
ok    approve   {}                       JOB-003: Estimate approved.
error estimate  {"amount":"120.00"}      Only an unapproved estimate can be changed.
error ready     {"repaired":"on"}        Confirm both the repair and the test before marking ready.
error ready     {...,"final":"104.00"}   Final charge is more than 10% over the approved $89.00 estimate (limit $97.90).
ok    ready     {...,"final":"97.90"}    JOB-003: Passed repair and test checks; final charge $97.90.
```

## How it works

```mermaid
stateDiagram-v2
  [*] --> Intake
  Intake --> Estimate: set estimate
  Estimate --> Estimate: revise estimate
  Estimate --> Approved: customer approves
  Approved --> Repair: start repair
  Repair --> Ready: repair + test checked, final charge within 110% of estimate
  Ready --> Collected: customer collects
  Collected --> [*]
```

- `project.mjs` holds the rules; the page (`app.mjs`), the tests and `scripts/sample.mjs` import it.
- **Integer cents.** Estimate and final charge are stored in cents. The overrun limit is `floor(estimate x 110 / 100)`, rounded down so it never favours the shop.
- **Approved price is locked.** Once approved, the estimate cannot be edited; a larger job needs a new approval outside this demo.
- **Customer copy.** The CSV summary has ticket, device, problem, estimate, final charge and status. Bench notes and the customer alias are left out. Cells that start with `=`, `+`, `-` or `@` are escaped against spreadsheet formula injection.

## Business rules

| Rule | Behaviour | Test |
|---|---|---|
| Lifecycle order | Each step needs the previous one; no skipping | `device needs approval and both checks...` |
| Checklist | Ready needs both repair and test confirmed | same |
| Overrun cap | Final charge at most 10% over the approved estimate; defaults to the estimate | `final charge defaults to the estimate...` |
| Amounts | Positive cents with up to two decimals | `a lower final charge is allowed...` |
| Customer export | No bench notes or alias | `customer export has estimate and final charge...` |
| Property | 300 seeded random action sequences: status moves at most one step forward, failed actions change nothing, final charge never exceeds the cap | `property: random actions...` |

## Tests and compatibility

| Check | Where | Version |
|---|---|---|
| `npm run coverage` (node:test, 17 tests incl. shared `ui.mjs` parser and CSV tests, plus startup state fallback) | local and CI | Node 22 (CI), Node 24 (local) |
| `npm run sample` + `git diff --exit-code docs/` + untracked docs check | CI | Node 22 |
| Browser: 1440x900 and 390x844, tab order, focus ring, 44px targets, contrast, estimate-to-ready flow | local and published Pages URL | Playwright Chromium |
| `impeccable detect` design lint | local and published Pages URL | |

## Compared with real tools

Repair shop software (RepairDesk, RepairShopr, CellSmart) handles parts inventory, payments, SMS updates, warranties and multi-location work. This demo has none of that. It shows the ticket lifecycle and estimate rules in one readable, tested file.

## Limits

- One estimate per ticket; no parts list, labour lines, tax or deposits.
- No re-approval flow: a charge over the cap is refused, not escalated.
- One browser, `localStorage`; nothing is billed and no customer is contacted.

## Related demos

- [returns-credit-console](https://github.com/iammehedi1/returns-credit-console): what happens when a product comes back instead of being fixed.
- [quote-to-invoice-desk](https://github.com/iammehedi1/quote-to-invoice-desk): turning an approved quote into an invoice.
- [dispatch-handoff-board](https://github.com/iammehedi1/dispatch-handoff-board): another lifecycle with a frozen record at the end.

## License

MIT. Fonts are under the SIL Open Font License; see `fonts/`.
