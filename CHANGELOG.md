# Changelog

## 1.1.0 - 2026-12-16

- Marking a device ready records a final charge, which defaults to the approved estimate and may exceed it by at most 10%; the ticket and customer CSV show it.
- Customer CSV adds the problem and final charge columns.
- Errors show next to the form that caused them; a footer button resets the demo data.
- 44px touch targets, focus rings on inputs, and a synthetic-data note on the page.
- Tests: 14 node:test tests including a 300-run seeded property test; `npm run sample` writes a reproducible session to `docs/`.
- CI runs coverage and the sample diff, then deploys GitHub Pages from Actions.

## Before 1.1.0

- First public version: repair queue, ticket lifecycle, inspection checklist and customer summary.
