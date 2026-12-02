'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

const engines = ['event-timeline','patient-state-engine','video-state-controller','assessment-engine','treatment-engine','conversation-engine','grading-engine','pcr-engine','debrief-engine','session'];
const api = vm.createContext({});
for (const name of engines) vm.runInContext(read(`patient-simulator-v2/js/engines/${name}.js`), api);
vm.runInContext(read('patient-simulator-v2/scenarios/adult-asthma.js'), api);
const definition = api.PSV2.Scenarios.adultAsthma;
assert.match(definition.dispatch.text, new RegExp(`${definition.scenarioMetadata.patientAge}-year-old`));
assert.equal(definition.scenarioMetadata.patientAge, definition.patientProfile.age);

const first = api.PSV2.Session.startNewSession('adult-asthma');
first.markPatientContact();
first.advanceTime(75);
first.enableMonitor('spo2');
first.performAssessment(Object.keys(definition.assessmentFindings)[0]);
first.talkToPatient('What is your name?');
first.pcr.update({narrative:'Fictional scenario draft'});
first.pause();
const progress = JSON.parse(JSON.stringify(first.exportProgress()));
const second = api.PSV2.Session.startNewSession('adult-asthma');
assert.equal(second.restoreProgress(progress), true);
const resumed = JSON.parse(JSON.stringify(second.getSnapshot()));
for (const key of ['stage','paused','elapsed','vitals','monitorChannels','timelineRaw','revealedAssessments','conversation','pcr']) {
  assert.deepEqual(resumed[key], progress[key], key);
}
second.resume();
second.advanceTime(1);
assert.equal(second.getSnapshot().elapsed, progress.elapsed + 1);
second.enableMonitor('rr');
assert.notEqual(second.getSnapshot().timelineRaw.at(-1).id, progress.timelineRaw.at(-1).id);
assert.equal(second.restoreProgress({...progress, ended:true}), false);

function launcher(saved, requested = 'asthma', horse = null) {
  const els = new Map();
  const el = () => ({ dataset:{}, hidden:false, children:[], events:{}, heading:{},
    setAttribute(key, value) { this[key] = value; }, focus() {},
    addEventListener(key, fn) { this.events[key] = fn; },
    appendChild(child) { this.children.push(child); },
    querySelector() { return this.heading; },
    set innerHTML(inner) { this.inner = inner; this.children = []; },
    get innerHTML() { return this.inner; }
  });
  const byId = id => els.get(id) || (els.set(id, el()), els.get(id));
  const storage = new Map(saved ? [['psv2.adult-asthma.progress.v1', JSON.stringify(saved)]] : []);
  const modes = ['learning','assessment'].map(value => Object.assign(el(), {value}));
  const location = {search:`?select=${requested}&open=1`, href:''};
  let changes = 0;
  const window = {PSV2:api.PSV2, EMSCodeSimPatientRecord: {
    active: () => horse, clear: () => { changes++; horse = null; }, create: () => { changes++; }
  }, setTimeout(fn) { fn(); }, addEventListener(){}, confirm: () => true};
  const doc = {getElementById:byId, createElement:el, querySelector:()=>modes[0], querySelectorAll:()=>modes, addEventListener(){}, body:{classList:{add(){},remove(){}}}};
  vm.runInNewContext(read('vitals/scenario-launcher.js'), {window, document:doc, location, localStorage:{getItem:key=>storage.get(key),removeItem:key=>storage.delete(key)}, URLSearchParams});
  return {byId, modes, location, changes:()=>changes, storage};
}
const saved = {version:1, mode:'assessment', role:'lead_emt', progress};
const journey = launcher(saved);
assert.match(journey.byId('caseDialogMeta').textContent, /28-year-old/);
assert.equal(journey.byId('continueSavedScenario').textContent, 'Resume');
assert.equal(journey.storage.size, 1, 'preselected link must not clear progress');
journey.byId('continueSavedScenario').events.click();
assert.equal(journey.location.href, '/patient-simulator-v2/?training=assessment&scenario=adult-asthma&resume=1');
journey.byId('resetSavedScenario').events.click();
assert.equal(journey.storage.size, 0, 'explicit confirmed Start over clears the selected case');
assert.equal(journey.byId('modeSelectionPanel').hidden, false);
journey.modes[0].events.click();
assert.equal(journey.location.href, '/patient-simulator-v2/?training=learning&scenario=adult-asthma&autostart=1');
assert.equal(journey.changes(), 0, 'V2 must not create stale legacy progress records');
const horseJourney = launcher(saved, 'horse_crush', {scenarioId:'horse_crush',title:'Horse-Crush Hip Injury',documentation:{trainingMode:'assessment'}});
horseJourney.byId('continueSavedScenario').events.click();
assert.equal(horseJourney.location.href, '/vitals/visual-patient.html?case=horse_crush&training=assessment');
assert.equal(horseJourney.storage.size, 1, 'horse entry must not clear asthma progress');
assert.doesNotMatch(read('vitals/scenario-launcher.html'), /for rollback|Scenario UI 1\.44/);
console.log('Asthma metadata, launcher choice, assessment/learning routing, horse isolation, and session resume contracts passed.');
