'use strict';
const byId = id => document.getElementById(id);
const scenario = PSV2.Scenarios.adultAsthma;
const profile = scenario.patientProfile;
const stamp = seconds => [Math.floor(seconds/60), seconds%60].map(n => String(n).padStart(2,'0')).join(':');
const call = newCall();
const vitals = e => 'SpO₂ ' + e.sat + '% • Pulse ' + e.pulse + '/min';
const findings = {
  primary: e => 'Airway patent. ' + e.appearance + ' RR ' + e.rr + '/min. Rapid radial pulse.',
  lungs: e => e.sounds,
  monitor: vitals,
  history: () => profile.name + ' • Symptoms began ' + profile.onset + '. History of asthma. ' +
    profile.inhalerUse + ' Allergies: ' + profile.allergies + '.',
  oxygen: () => 'Oxygen started under local protocol. Recheck oxygenation and breathing separately.',
  als: () => 'Dispatch confirms your ALS request.',
  bronchodilator: () => 'Authorized treatment started. Response may take time.',
  transport: () => 'En route. Continue assessing and treating the patient.',
  reassess: e => 'Airway patent. ' + e.appearance + ' ' + e.sounds + ' RR ' + e.rr + '/min. ' + vitals(e),
  wait: e => e.appearance
};
function item(parent, tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function show(e, text) {
  byId('clock').textContent = '+' + stamp(e.time);
  byId('appearance').textContent = e.appearance;
  if (byId('clip').dataset.state !== e.clip) {
    byId('clip').dataset.state = e.clip;
    byId('clip').src = '/vitals/assets/asthma-' + e.clip + '.mp4';
  }
  const note = stamp(e.time) + ' • ' + text;
  byId('finding').textContent = note;
  item(byId('notes'),'li',note);
}
byId('message').textContent = scenario.dispatch.text;
byId('arrive').onclick = () => {
  byId('dispatch').hidden = true;
  byId('scene').hidden = false;
  show({time:0,...condition(call)},'Scene clear. A friend is beside the patient. No other patients found.');
  window.scrollTo(0,0);
};
for (const [key,[label,seconds]] of Object.entries(actions)) {
  const button = item(byId('controls'),'button',label);
  button.id = 'action-' + key;
  const status = item(button,'small','+' + seconds + 's');
  button.onclick = () => {
    if (key === 'bronchodilator' && !confirm('For this fictional case, have you checked history, prior use, contraindications and authorization under your protocol?')) return;
    if (['bp','capno','monitor','lungs'].includes(key)) {
      byId('clip').pause();
      examine(key);
      return;
    }
    if (key === 'radial') {
      byId('pulseDialog').showModal();
      return;
    }
    const e = act(call,key);
    if (!e) return;
    if (key === 'transport') byId('locationLabel').textContent = 'En route';
    if (Object.hasOwn(call.started,key)) {
      button.disabled = true;
      status.textContent = stamp(e.time);
    }
    show(e,findings[key](e));
    if (byId('finding').getBoundingClientRect().top < 0) byId('finding').scrollIntoView({block:'center'});
  };
}
byId('finish').onclick = () => {
  if (!confirm('Finish this attempt and review your decisions?')) return;
  call.finished = true;
  byId('clip').pause();
  byId('scene').hidden = true;
  byId('report').hidden = false;
  const checks = review(call);
  byId('summary').textContent = stamp(call.time) + ' elapsed • ' + checks.filter(c => c[1]).length +
    ' of ' + checks.length + ' actions observed';
  const end = condition(call);
  const initial = condition(newCall());
  byId('response').textContent = (end.sat > initial.sat && end.rr >= initial.rr
    ? 'Saturation rose while respiratory rate stayed high. Compare effort and air movement before judging improvement.'
    : end.clip === 'worsening' ? 'Distress increased. Review escalation, transport and repeat assessments.'
    : end.clip === 'improved' ? 'Breathing effort eased in this simulation. Review residual symptoms and ongoing monitoring.'
    : 'Distress persists. Review the timing of interventions and reassessment.') +
    ' This checklist records actions only. It does not grade timing or clinical competence.';
  for (const e of call.events.filter(e => e.measurement)) {
    item(byId('accuracy'),'p',stamp(e.time) + ' • ' + e.measurement + ' — ' + e.comparison);
  }
  for (const e of call.events.filter(e => e.key === 'radial')) {
    item(byId('accuracy'),'p',stamp(e.time) + ' • Your pulse estimate: ' + e.estimate +
      ' bpm. Simulated rhythm: ' + e.sample + ' bpm. Difference: ' + Math.abs(e.sample-e.estimate) + ' bpm.');
  }
  for (const [label,event,prompt] of checks) {
    item(byId('feedback'),'li',event ? stamp(event.time) + ' • ' + label : 'Review • ' + label + '. ' + prompt);
  }
  for (const e of [{time:0,...initial}, ...call.events]) {
    const tr = item(byId('trend'),'tr','');
    for (const value of [stamp(e.time),e.key ? actions[e.key][0] : 'Arrival', e.rr, e.pulse, e.sat + '%']) item(tr,'td',value);
  }
  byId('note').textContent = byId('handoff').value.trim() || 'No handoff recorded.';
  byId('reportTitle').focus();
  window.scrollTo(0,0);
};
byId('print').onclick = () => window.print();
byId('reset').onclick = () => { if (confirm('Discard this attempt?')) location.reload(); };
byId('retry').onclick = () => location.reload();

// Sample the rhythm at the start. Commit the simulated 15 seconds only on recording.
let frame, sample;
function resetCount() {
  cancelAnimationFrame(frame);
  byId('beat').classList.remove('on');
  byId('countdown').textContent = 'Ready to count';
  byId('estimate').value = '';
  byId('estimate').disabled = byId('save').disabled = true;
  byId('count').disabled = false;
}
byId('pulseDialog').onclose = resetCount;
byId('cancel').onclick = () => byId('pulseDialog').close();
document.addEventListener('visibilitychange', () => {
  if (document.hidden && byId('pulseDialog').open) resetCount();
});
byId('count').onclick = () => {
  resetCount();
  byId('count').disabled = true;
  sample = condition(call).pulse;
  const start = performance.now();
  function tick() {
    const ms = performance.now() - start;
    if (ms < 15000) {
      byId('beat').classList.toggle('on', ms % (60000 / sample) < 145);
      const label = Math.ceil((15000-ms)/1000) + ' seconds left';
      if (byId('countdown').textContent !== label) byId('countdown').textContent = label;
      frame = requestAnimationFrame(tick);
    } else {
      byId('beat').classList.remove('on');
      byId('countdown').textContent = 'Count complete';
      byId('estimate').disabled = byId('save').disabled = byId('count').disabled = false;
      byId('estimate').focus();
    }
  }
  tick();
};
byId('pulseForm').onsubmit = event => {
  event.preventDefault();
  if (byId('save').disabled) return;
  const e = act(call,'radial');
  e.sample = sample;
  e.estimate = byId('estimate').valueAsNumber;
  byId('pulseDialog').close();
  show(e,'Your radial pulse estimate: ' + e.estimate + ' bpm.');
};
