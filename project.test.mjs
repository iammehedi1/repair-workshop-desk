import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prng } from './prng.mjs';
import { apply, exportRows, finalCap, seed, view } from './project.mjs';

const t = '2026-10-16T10:00:00Z';
const toRepair = (state, id, amount = '55.00') => {
  apply(state, 'estimate', { id, amount }, t); apply(state, 'approve', { id }, t); apply(state, 'start', { id }, t);
};

test('device needs approval and both checks before collection', () => {
  const state = seed(), id = 'JOB-001';
  assert.throws(() => apply(state, 'start', { id }), /previous/);
  apply(state, 'estimate', { id, amount: '55.00' }, t);
  apply(state, 'approve', { id }, t);
  assert.throws(() => apply(state, 'estimate', { id, amount: '12' }), /unapproved/);
  apply(state, 'start', { id }, t);
  assert.throws(() => apply(state, 'ready', { id, repaired: 'on' }), /both/);
  apply(state, 'ready', { id, repaired: 'on', tested: 'on' }, t);
  apply(state, 'collect', { id }, t);
  assert.equal(state.jobs.find(j => j.id === id).history.length, 6);
  assert.throws(() => apply(state, 'collect', { id }), /previous/);
});

test('final charge defaults to the estimate and may overrun it by at most 10%', () => {
  const state = seed(), id = 'JOB-001';
  toRepair(state, id, '55.00');
  assert.equal(finalCap(5500), 6050);
  assert.throws(() => apply(state, 'ready', { id, repaired: 'on', tested: 'on', final: '60.51' }), /more than 10% over.*\$60\.50/);
  assert.equal(state.jobs[0].status, 'Repair');
  apply(state, 'ready', { id, repaired: 'on', tested: 'on', final: '60.50' }, t);
  assert.equal(state.jobs[0].final, 6050);
  const other = seed(); toRepair(other, id, '19.99');
  apply(other, 'ready', { id, repaired: 'on', tested: 'on', final: '' }, t);
  assert.equal(other.jobs[0].final, 1999);
  assert.equal(finalCap(1999), 2198); // rounds the cap down, never in the shop's favour
});

test('a lower final charge is allowed and invalid amounts are refused', () => {
  const state = seed(), id = 'JOB-001';
  toRepair(state, id, '80.00');
  assert.throws(() => apply(state, 'ready', { id, repaired: 'on', tested: 'on', final: '-1' }), /final charge/i);
  assert.throws(() => apply(state, 'ready', { id, repaired: 'on', tested: 'on', final: '1.234' }), /final charge/i);
  apply(state, 'ready', { id, repaired: 'on', tested: 'on', final: '45.00' }, t);
  assert.equal(state.jobs[0].final, 4500);
});

test('intake validates required fields and opens the new ticket', () => {
  const state = seed();
  assert.throws(() => apply(state, 'intake', { device: ' ', alias: 'Guest 1', problem: 'Cracked' }), /device/i);
  apply(state, 'intake', { device: 'Lumen phone', alias: 'Guest 201', problem: 'Cracked screen' }, t);
  assert.equal(state.selected, 'JOB-003');
  assert.equal(state.jobs[0].status, 'Intake');
  assert.throws(() => apply(state, 'select', { id: 'JOB-999' }), /ticket/);
});

test('customer export has estimate and final charge but no bench notes or alias', () => {
  const state = seed(), id = 'JOB-001';
  apply(state, 'note', { id, note: 'Internal access only' }, t);
  const result = exportRows(state, { id });
  assert.doesNotMatch(JSON.stringify(result), /Internal access|Guest 014/);
  assert.deepEqual(exportRows(state, { id: 'JOB-002' }).rows[1], ['JOB-002', 'Maple headset', 'Intermittent audio', '39.00', '39.00', 'Ready']);
});

test('view escapes customer text and shows the final charge limit', () => {
  const state = seed(), id = 'JOB-001';
  apply(state, 'intake', { device: '<img src=x>', alias: 'Guest', problem: 'x' }, t);
  assert.doesNotMatch(view(state), /<img src=x>/);
  state.selected = id; toRepair(state, id, '55.00');
  const html = view(state);
  assert.match(html, /Final charge \(up to \$60\.50\)/);
  assert.match(html, /name="final"[^>]*min="0\.01"/);
});

test('history timestamps are normalized to UTC before display', () => {
  const state = seed();
  apply(state, 'note', { id: 'JOB-001', note: 'Checked' }, '2026-10-16T12:00:00+02:00');
  assert.equal(state.jobs[0].history.at(-1).time, '2026-10-16T10:00:00.000Z');
  assert.match(view(state), /2026-10-16 10:00 UTC/);
  apply(state, 'note', { id: 'JOB-001', note: 'Checked' }, new Date('2026-10-16T10:00:00Z'));
  assert.equal(state.jobs[0].history.at(-1).time, '2026-10-16T10:00:00.000Z');
});

test('property: random actions only move a ticket forward one step and never break the overrun cap', () => {
  const stages = ['Intake', 'Estimate', 'Approved', 'Repair', 'Ready', 'Collected'];
  const actions = ['estimate', 'approve', 'start', 'ready', 'collect', 'note'];
  for (let run = 0; run < 300; run++) {
    const rand = prng(run + 1), state = seed(), id = 'JOB-001';
    for (let step = 0; step < 25; step++) {
      const before = state.jobs[0].status, action = actions[Math.floor(rand() * actions.length)];
      const input = { id, amount: (1 + rand() * 200).toFixed(2), final: (rand() * 250).toFixed(2), note: 'n',
        repaired: rand() < .8 ? 'on' : undefined, tested: rand() < .8 ? 'on' : undefined };
      try { apply(state, action, input, t); } catch { assert.equal(state.jobs[0].status, before, `run ${run}: failed action changed status`); }
      const after = state.jobs[0].status, delta = stages.indexOf(after) - stages.indexOf(before);
      assert.ok(delta === 0 || delta === 1, `run ${run}: ${before} -> ${after}`);
      const job = state.jobs[0];
      if (job.final !== undefined) assert.ok(job.final <= finalCap(job.estimate), `run ${run}: final over cap`);
    }
  }
});
