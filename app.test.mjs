import assert from 'node:assert/strict';
import { test } from 'node:test';

test('app falls back to seed data when saved state is malformed', async () => {
  const previous = {
    document: globalThis.document,
    location: globalThis.location,
    localStorage: globalThis.localStorage,
  };
  const main = { innerHTML: '', addEventListener() {}, querySelectorAll() { return []; }, contains() { return true; } };
  const feedback = { textContent: '', dataset: {}, focus() {} };
  const nodes = {
    '[data-repo]': { dataset: {}, href: '', textContent: '' },
    '#workspace': main,
    '#feedback': feedback,
  };
  globalThis.document = { querySelector: selector => nodes[selector] ?? null };
  globalThis.location = { hostname: 'localhost' };
  globalThis.localStorage = {
    getItem: () => JSON.stringify({ version: 1, data: { selected: 'JOB-001', next: 3, jobs: [] } }),
    setItem() {},
    removeItem() {},
  };
  try {
    await import('./app.mjs');
    assert.match(main.innerHTML, /Aster tablet/);
    assert.match(feedback.textContent, /could not be read/);
    assert.equal(feedback.dataset.tone, 'error');
  } finally {
    for (const key of ['document', 'location', 'localStorage']) {
      if (previous[key] === undefined) delete globalThis[key];
      else globalThis[key] = previous[key];
    }
  }
});
