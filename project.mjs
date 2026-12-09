import { badge, button, cell, cents, field, form, get, money, requiredText, requireThat, serial, summary, table } from './ui.mjs';

export const slug = 'repair-workshop-desk';
const firstDate = '2026-10-15T09:00:00Z';

export function seed() {
  return { selected: 'JOB-001', next: 3, jobs: [
    { id: 'JOB-001', device: 'Aster tablet', alias: 'Guest 014', problem: 'Does not charge', estimate: null,
      status: 'Intake', internal: 'Inspect the connector first.', history: [{ time: firstDate, event: 'Device received' }] },
    { id: 'JOB-002', device: 'Maple headset', alias: 'Guest 096', problem: 'Intermittent audio', estimate: 3900,
      status: 'Ready', internal: 'Work bench drawer 4', history: [
        { time: firstDate, event: 'Device received' }, { time: '2026-10-15T11:10:00Z', event: 'Passed repair and test checks' },
      ] },
  ] };
}

function event(job, time, message) {
  job.history.push({ time, event: message });
  return `${job.id}: ${message}.`;
}

export function apply(state, action, input, now = new Date().toISOString()) {
  if (action === 'intake') {
    const device = requiredText(input.device, 'Device');
    const alias = requiredText(input.alias, 'Customer alias', 60);
    const problem = requiredText(input.problem, 'Intake problem', 120);
    const id = serial('JOB', state.next++);
    const job = { id, device, alias, problem, estimate: null, status: 'Intake', internal: '', history: [] };
    state.jobs.unshift(job);
    state.selected = id;
    return event(job, now, 'Device received');
  }
  const job = get(state.jobs, input.id, 'ticket');
  if (action === 'select') {
    state.selected = job.id;
    return `Opened ${job.id}.`;
  }
  if (action === 'note') {
    const note = requiredText(input.note, 'Bench note');
    job.internal = note;
    return event(job, now, 'Bench note updated');
  }
  if (action === 'estimate') {
    requireThat(['Intake', 'Estimate'].includes(job.status), 'Only an unapproved estimate can be changed.');
    job.estimate = cents(input.amount, 'Estimate amount');
    job.status = 'Estimate';
    return event(job, now, `Estimate set to ${money(job.estimate)}`);
  }
  const transitions = { approve: ['Estimate', 'Approved', 'Estimate approved'], start: ['Approved', 'Repair', 'Repair started'],
    ready: ['Repair', 'Ready', 'Passed repair and test checks'], collect: ['Ready', 'Collected', 'Device collected'] };
  const change = transitions[action];
  requireThat(change && change[0] === job.status, 'Complete the previous repair step first.');
  if (action === 'ready') requireThat(input.repaired === 'on' && input.tested === 'on', 'Confirm both the repair and the test before marking ready.');
  job.status = change[1];
  return event(job, now, change[2]);
}

export function view(state) {
  const job = get(state.jobs, state.selected);
  const estimate = job.estimate === null ? 'Pending' : money(job.estimate);
  const next = {
    Intake: '', Estimate: button('approve', 'Approve estimate', job.id, 'primary'),
    Approved: button('start', 'Start repair', job.id, 'primary'),
    Repair: form('ready', [
      '<label class="check"><input type="checkbox" name="repaired"> Repair completed</label>',
      '<label class="check"><input type="checkbox" name="tested"> Device tested</label>',
    ], 'Mark ready', job.id),
    Ready: button('collect', 'Record collection', job.id, 'primary'), Collected: '',
  }[job.status];
  return { facts: [['Open jobs', state.jobs.filter(j => j.status !== 'Collected').length],
    ['Ready to collect', state.jobs.filter(j => j.status === 'Ready').length], ['Active ticket', job.id]],
    panels: [
      { title: 'Workshop queue', content: table(['Device', 'Status', 'Ticket'], state.jobs.map(j => [
        `${cell(j.device)}<small>${cell(j.alias)} · ${cell(j.id)}</small>`, badge(j.status), button('select', 'Open', j.id),
      ])) + form('intake', [field('device', 'Device'), field('alias', 'Customer alias'), field('problem', 'Intake problem')], 'Log intake') },
      { title: `${job.id} · ${job.device}`, hint: job.problem,
        content: summary([['Status', job.status], ['Estimate', estimate]]) +
          (['Intake', 'Estimate'].includes(job.status) ? form('estimate', [
            field('amount', 'Estimate amount', { type:'number', min:.01, step:.01, value: job.estimate === null ? '' : (job.estimate / 100).toFixed(2) }),
          ], 'Save estimate', job.id) : '') + `<div class="toolbar">${next}${button('export', 'Customer summary', job.id)}</div>` },
      { title: 'Bench notes and history', wide: true, content: `<div class="bench-record"><div>
          ${form('note', [field('note', 'Bench note', { value: job.internal })], 'Save bench note', job.id)}
          <p>Bench notes are internal to this demo and excluded from customer summaries.</p></div>
          <ol class="history">${job.history.map(h => `<li>${cell(h.event)}<small> · ${cell(h.time.slice(0, 16).replace('T', ' '))} UTC</small></li>`).join('')}</ol></div>` },
    ],
  };
}

export function exportRows(state, input) {
  const job = get(state.jobs, input.id);
  return { name: job.id + '-summary', rows: [['Ticket', 'Device', 'Estimate (USD)', 'Status'],
    [job.id, job.device, job.estimate === null ? 'Pending' : (job.estimate / 100).toFixed(2), job.status]] };
}
