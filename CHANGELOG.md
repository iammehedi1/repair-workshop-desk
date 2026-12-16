# Changelog

## 1.1.1 - 2026-12-17

- `ui.table` escapes every cell instead of inserting row values as raw HTML.
- `ui.whole` and `ui.cents` reject non-numeric coercion such as hex, binary, exponent, booleans and arrays; `ui.requiredText` counts length in Unicode characters.
- `ui.select` treats `0` as a selected value instead of selecting the disabled placeholder as well.
- History timestamps are normalized to UTC before display, including offset and `Date` inputs; the final charge field advertises a $0.01 minimum.
- Startup validates saved browser state and falls back to the seed data with an error notice when the saved shape is malformed.
- CI sample check also fails on untracked files in `docs/`; Pages assembly excludes `prng.mjs`.
- Tests: 17 node:test tests including a 300-run seeded property test; `npm run sample` writes a reproducible session to `docs/`.

## 1.1.0 - 2026-12-16

- Marking a device ready records a final charge, which defaults to the approved estimate and may exceed it by at most 10%; the ticket and customer CSV show it.
- Customer CSV adds the problem and final charge columns.
- Errors show next to the form that caused them; a footer button resets the demo data.
- 44px touch targets, focus rings on inputs, and a synthetic-data note on the page.
- Tests: 14 node:test tests including a 300-run seeded property test; `npm run sample` writes a reproducible session to `docs/`.
- CI runs coverage and the sample diff, then deploys GitHub Pages from Actions.

## Before 1.1.0

- First public version: repair queue, ticket lifecycle, inspection checklist and customer summary.
