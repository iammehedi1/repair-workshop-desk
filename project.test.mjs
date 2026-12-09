import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apply, exportRows, seed } from './project.mjs';

test('device needs approval and both checks before collection', () => {
  const state = seed(), id = 'JOB-001';
  assert.throws(() => apply(state, 'start', { id }), /previous/);
  apply(state, 'estimate', { id, amount: '55.00' });
  apply(state, 'approve', { id });
  assert.throws(() => apply(state, 'estimate', { id, amount: '12' }), /unapproved/);
  apply(state, 'start', { id });
  assert.throws(() => apply(state, 'ready', { id, repaired: 'on' }), /both/);
  apply(state, 'ready', { id, repaired: 'on', tested: 'on' });
  apply(state, 'collect', { id });
  assert.equal(state.jobs[0].history.length, 6);
});
test('customer export leaves out bench notes and alias', () => {
  const state = seed();
  const id = 'JOB-001';
  apply(state, 'note', { id, note: 'Internal access only' });
  const result = JSON.stringify(exportRows(state, { id }));
  assert.doesNotMatch(result, /Internal access|Guest 014/);
});
