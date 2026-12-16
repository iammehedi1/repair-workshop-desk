import { badge, button, cell, cents, field, form, get, money, requiredText, requireThat, serial, summary, table } from './ui.mjs';

export const slug = 'repair-workshop-desk';
export const stages = ['Intake', 'Estimate', 'Approved', 'Repair', 'Ready', 'Collected'];
const firstDate = '2026-10-15T09:00:00Z';
// A final charge may exceed the approved estimate by at most this percentage without a new approval.
export const overrunPercent = 10;
export const finalCap = estimate => Math.floor(estimate * (100 + overrunPercent) / 100);

export function seed() {
  return { selected: 'JOB-001', next: 3, jobs: [
    { id: 'JOB-001', device: 'Aster tablet', alias: 'Guest 014', problem: 'Does not charge', estimate: null,
      status: 'Intake', internal: 'Inspect the connector first.', history: [{ time: firstDate, event: 'Device received' }] },
    { id: 'JOB-002', device: 'Maple headset', alias: 'Guest 096', problem: 'Intermittent audio', estimate: 3900, final: 3900,
      status: 'Ready', internal: 'Work bench drawer 4', history: [
        { time: firstDate, event: 'Device received' }, { time: '2026-10-15T11:10:00Z', event: 'Passed repair and test checks' },
      ] },
  ] };
}

function event(job, time, message) {
  const date = new Date(time);
  const stamp = Number.isNaN(date.getTime()) ? String(time) : date.toISOString();
  job.history.push({ time: stamp, event: message });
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
  if (action === 'ready') {
    requireThat(input.repaired === 'on' && input.tested === 'on', 'Confirm both the repair and the test before marking ready.');
    const final = input.final === undefined || String(input.final).trim() === '' ? job.estimate : cents(input.final, 'Final charge');
    requireThat(final <= finalCap(job.estimate), `Final charge is more than ${overrunPercent}% over the approved ${money(job.estimate)} estimate (limit ${money(finalCap(job.estimate))}). Ask the customer to approve a new estimate first.`);
    job.final = final;
    job.status = change[1];
    return event(job, now, `${change[2]}; final charge ${money(final)}`);
  }
  job.status = change[1];
  return event(job, now, change[2]);
}

export function view(state) {
  const job=get(state.jobs,state.selected);
  const estimate=job.estimate===null?'Pending':money(job.estimate);
  const next={
    Intake:'',
    Estimate:button('approve','Approve estimate',job.id,'primary'),
    Approved:button('start','Start repair',job.id,'primary'),
    Repair:form('ready',[
      '<label class="check"><input type="checkbox" name="repaired"> Repair completed</label>',
      '<label class="check"><input type="checkbox" name="tested"> Device tested</label>',
      field('final',`Final charge (up to ${money(finalCap(job.estimate))})`,{type:'number',min:.01,step:.01,value:(job.estimate/100).toFixed(2)}),
    ],'Mark ready',job.id),
    Ready:button('collect','Record collection',job.id,'primary'),
    Collected:'<p>This device has been returned to the customer.</p>',
  }[job.status];
  return `<div class="bench"><aside class="bench-list"><h1>Repair queue</h1>
    <ul>${state.jobs.map(item=>`<li class="${item.id===job.id?'current':''}">
      <div><b>${cell(item.device)}</b><small>${cell(item.id)} · ${cell(item.alias)}</small></div>
      ${badge(item.status)}${button('select','Open',item.id)}
    </li>`).join('')}</ul>
    <details id="new-intake" open><summary>Log a new intake</summary>
    ${form('intake',[field('device','Device'),field('alias','Customer alias'),field('problem','Intake problem')],'Log intake')}</details>
    </aside><article class="job-tag"><header class="tag-header"><div><small>Repair ticket</small><h2>${cell(job.device)}</h2><p>${cell(job.problem)}</p></div><div><b>${cell(job.id)}</b>${badge(job.status)}</div></header>
    <ol class="repair-rail" aria-label="Repair lifecycle">${stages.map((stage,index)=>`<li class="${index<=stages.indexOf(job.status)?'completed':''}"${stage===job.status?' aria-current="step"':''}>${stage}</li>`).join('')}</ol>
    <div class="estimate-slip"><span>Estimate</span><strong>${estimate}</strong>${job.final===undefined?'':`<span>Final charge</span><strong>${money(job.final)}</strong>`}</div>
    <section class="next-step" aria-labelledby="action-title"><h3 id="action-title">${job.status==='Repair'?'Inspection checklist':'Current step'}</h3>
    ${['Intake','Estimate'].includes(job.status)?form('estimate',[field('amount','Estimate amount',{type:'number',min:.01,step:.01,
      value:job.estimate===null?'':(job.estimate/100).toFixed(2)})],'Save estimate',job.id):''}
    ${next}</section><section class="tag-history"><h3>Bench notes and history</h3>
    ${form('note',[field('note','Bench note',{value:job.internal})],'Save bench note',job.id)}
    <ol aria-label="Ticket history">${job.history.map(item=>`<li><time datetime="${cell(item.time)}">${cell(item.time.slice(0,16).replace('T',' '))} UTC</time>
      <span>${cell(item.event)}</span></li>`).join('')}</ol></section>
    <div class="tag-footer">${button('export','Customer summary',job.id)}<small>Bench notes are excluded from the customer copy.</small></div></article></div>`;
}

export function exportRows(state, input) {
  const job = get(state.jobs, input.id);
  return { name: job.id + '-summary', rows: [['Ticket', 'Device', 'Problem', 'Estimate (USD)', 'Final charge (USD)', 'Status'],
    [job.id, job.device, job.problem, job.estimate === null ? 'Pending' : (job.estimate / 100).toFixed(2), job.final === undefined ? 'Pending' : (job.final / 100).toFixed(2), job.status]] };
}
