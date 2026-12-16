# Release notes

## v1.1.1 - 2026-12-17

Audit hardening changes are uncommitted in the working tree; the checks below were run against that tree.

### Checks run locally (macOS, Node 24.24.0)

- `npm test`: 17 tests pass.
- `npm run coverage`: 17 tests pass; line coverage project.mjs 97.27%, ui.mjs 97.59%.
- `npm run sample`: regenerates the files under `docs/sample-*` with no diff.

### Not covered

- GitHub Actions run and Pages deployment for this tree. The sample check's untracked-file guard was simulated in a temporary git repository, and the Pages assembly command was simulated in a temporary directory.
- Browser, Playwright and `impeccable detect` checks were not rerun for this uncommitted tree.

## v1.1.0 - 2026-12-16

- Tested commit: `f3700e2`. The commit that adds this file changes only this file; CI runs on it as well and the release tag points at it.
- CI run: https://github.com/iammehedi1/repair-workshop-desk/actions/runs/49845987819 (test: success, pages: success)
- Pages: https://iammehedi1.github.io/repair-workshop-desk/ (deployed from GitHub Actions; previously the legacy branch build)

### Checks run locally (macOS, Node 23)

- `npm run coverage`: 14 tests pass; line coverage project.mjs 97.22%, ui.mjs 95.00%.
- `npm run sample`: regenerates the files under `docs/sample-*`.
- Playwright Chromium against `npm start` (127.0.0.1:11708) at 1440x900 and 390x844: no console errors, no horizontal scroll, no interactive target under 44px, no text under WCAG AA contrast (computed per element), visible focus on every tab stop, and a scripted flow: set an estimate, approve, start, refuse a final charge over the 10% cap inline, mark ready at the cap, reload, download the customer CSV, reset.
- `impeccable detect` on the local page: clean.

### Checks run in CI (ubuntu-latest, Node 22)

- `npm run coverage`
- `npm run sample && git diff --exit-code docs/`
- Pages artifact contains only the app files (tests, scripts and docs are not published; `project.test.mjs` returns 404).

### Published URL verification

- `curl` 200 for the page, CSS, modules and fonts.
- The same Playwright checks and scripted flow against the published URL: all passed.
- `impeccable detect https://iammehedi1.github.io/repair-workshop-desk/`: clean.

### Not covered

- Browsers other than Chromium; no screen reader run (names and roles checked through the DOM only).
