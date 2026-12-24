'use strict';

// A focused two-person station. Setup is reversible until the first squeeze.
// The learner advances each phase explicitly so reading time is never scored.
let drill;
function bvmNote(text) {
  const note = stamp(call.time) + ' • ' + text;
  drill.log.push(note);
  item(byId('notes'),'li',note);
}
function bvmSnapshot(label) {
  const e = {time:call.time,sceneLabel:label,...condition(call)};
  call.events.push(e);
  return e;
}
function openBvm() {
  if (call.finished || call.bvm || !condition(call).failing) return;
  stopViewing();
  drill = {log:[],effective:0,oxygenBreaths:0,attempts:0,supportedSeconds:0,checks:0,oxygen:false,early:0};
  byId('careView').hidden = byId('stopCue').hidden = byId('returnPark').hidden = true;
  byId('bvm').hidden = false;
  updateTrip();
  byId('bvmTitle').focus();
  byId('bvmGuide').textContent = 'Follow instructor guidance. Volume and pressure are not measured.';
  byId('bvmState').textContent = 'Check breathing and pulse before assisting.';
  byId('bvmFeedback').textContent = 'Watch for chest rise. Allow full exhalation.';
  byId('bvmTime').textContent = '+' + stamp(call.time);
  byId('squeeze').disabled = true;
  for (const button of byId('bvmSetup').querySelectorAll('button')) {
    button.disabled = false;
    button.setAttribute('aria-pressed','false');
  }
  byId('bvmAls').hidden = call.started.als !== undefined || call.pending?.key === 'als';
  for (const [id,key] of [['bvmAir','air'],['bvmSeal','seal'],['bvmOxygen','oxygen']]) {
    const button = byId(id);
    button.onclick = () => {
      drill[key] = true;
      button.setAttribute('aria-pressed','true');
      button.disabled = true;
      drill.log.push(stamp(call.time) + ' • ' + button.textContent);
    };
  }
}
byId('assistBvm').onclick = byId('rescueBvm').onclick = openBvm;
byId('bvmBack').onclick = () => {
  if (call.bvm) return;
  drill = null;
  byId('bvm').hidden = true;
  byId('stopCue').hidden = !call.stopped;
  byId('careView').hidden = call.stopped;
  byId('returnPark').hidden = call.stopped || Boolean(call.started.transport);
  updateTrip();
  byId(call.stopped ? 'rescueBvm' : 'assistBvm').focus();
};
byId('bvmAls').onclick = () => {
  call.started.als = call.time;
  bvmSnapshot('ALS requested').key = 'als';
  item(byId('notes'),'li',stamp(call.time) + ' • ALS requested during ventilation setup.');
  byId('bvmAls').hidden = true;
  byId('action-als').disabled = true;
};
function bvmStatus() {
  const e = condition(call);
  byId('bvmState').textContent = 'Pulse present • ' + (e.arrest ? 'No spontaneous breaths.' : 'Shallow, inadequate breathing.');
  byId('bvmGuide').textContent = (e.arrest ?
    'Adult with pulse and apnea • One breath every 6 seconds. Recheck pulse every 2 minutes.' :
    'Assist with the patient’s effort. Follow instructor guidance for timing.') +
    ' Each cycle advances six simulated seconds. Allow full exhalation. Volume and pressure are not measured.';
}
byId('bvmCheck').onclick = () => {
  drill.checked = call.time;
  drill.log.push(stamp(call.time) + ' • Breathing and pulse checked.');
  byId('bvmCheck').disabled = true;
  byId('bvmCheck').setAttribute('aria-pressed','true');
  byId('squeeze').disabled = false;
  bvmStatus();
};
byId('squeeze').onclick = () => {
  if (call.finished || drill.checked === undefined) return;
  if (drill.inhale) {
    drill.early++;
    byId('bvmFeedback').textContent = 'Too soon. Allow exhalation before another squeeze. No extra breath delivered.';
    return;
  }
  if (!call.bvm) {
    call.bvm = drill;
    drill.start = call.time;
    byId('bvm').classList.add('active');
    if (call.pending) {
      bvmNote('Partner interrupted ' + partnerTasks[call.pending.key][0] + ' for ventilation.');
      cancelTask(call);
      byId('bvmAls').hidden = call.started.als !== undefined;
    }
    byId('bvmBack').hidden = true;
  }
  drill.inhale = true;
  updateTrip();
  drill.attempts++;
  drill.rise = Boolean(drill.air && drill.seal);
  drill.feedback = !drill.air ? 'No chest rise. Reposition the airway.' :
    !drill.seal ? 'Air leak. No chest rise. Recheck mask seal.' : 'Visible chest rise. Release the bag.';
  byId('bvmVisual').className = drill.rise ? 'squeeze rise' : 'squeeze';
  byId('bvmFeedback').textContent = drill.feedback;
  byId('releaseBag').disabled = false;
  byId('bvmProbe').disabled = byId('bvmRecheck').disabled = byId('finish').disabled = byId('endIncomplete').disabled = byId('openTalk').disabled = true;
  byId('bvmSetup').inert = true;
  if (drill.attempts === 1) byId('bvmVisual').scrollIntoView({block:'center'});
};
byId('releaseBag').onclick = () => {
  if (!drill.inhale || call.finished) return;
  drill.inhale = false;
  if (drill.rise) {
    drill.effective++;
    if (drill.oxygen) drill.oxygenBreaths++;
    drill.supportedSeconds += 6;
  }
  call.time += 6;
  const e = bvmSnapshot(drill.rise ? 'BVM • Chest rise' : 'BVM • No rise');
  e.bvmOxygen = drill.rise && drill.oxygen;
  call.stopped = e.arrest;
  bvmNote(drill.rise ? 'Chest rise and exhalation.' : drill.feedback);
  byId('breaths').textContent = drill.effective + ' effective / ' + drill.attempts + ' attempts';
  byId('bvmTime').textContent = byId('clock').textContent = '+' + stamp(call.time);
  byId('bvmVisual').className = '';
  byId('bvmSetup').inert = false;
  byId('releaseBag').disabled = true;
  byId('finish').disabled = byId('endIncomplete').disabled = byId('openTalk').disabled = byId('bvmRecheck').disabled = false;
  byId('bvmProbe').disabled = false;
  byId('bvmResult').textContent = '';
  updateTrip();
  updateFieldChart();spontaneousTalk();
  bvmStatus();
  const due = call.time - drill.checked >= 120;
  byId('squeeze').disabled = due;
  byId('bvmFeedback').textContent = due ? 'Pulse recheck due. Reassess before continuing.' :
    drill.rise ? 'Chest returned to baseline. Continue support.' : drill.feedback;
};
byId('bvmRecheck').onclick = () => {
  const e = bvmSnapshot('BVM • Reassessment');
  e.bvmRecheck = true;
  drill.checked = call.time;
  drill.checks++;
  byId('squeeze').disabled = false;
  byId('bvmFeedback').textContent = 'Pulse present. Continue ventilation support.';
  const result = 'Pulse present. ' + e.appearance + ' ' + e.sounds;
  e.bvmResult = result;
  byId('bvmResult').textContent = result;
  bvmNote('Reassessment • ' + result);updateFieldChart();
};
byId('bvmProbe').onclick = () => {
  const event=bvmSnapshot('BVM • Pulse oximeter');event.bvmProbe=true;
  const reading = vitals(event);updateFieldChart();
  byId('bvmResult').textContent = reading;
  bvmNote(reading);
  byId('bvmProbe').disabled = true;
};
function ventilationReview() {
  const d = call.bvm;
  if (!d) return;
  byId('bvmReport').hidden = false;
  byId('bvmTotals').textContent = d.effective + ' effective breaths in ' + d.attempts + ' attempts • ' +
    'Early squeezes blocked • ' + d.early + '. Reassessments • ' + d.checks + '. ' +
    (d.checks ? '' : 'No reassessment recorded. ') +
    'Discuss continued support, air trapping, escalation and transport.';
  for (const note of d.log) item(byId('bvmLog'),'li',note);
}
