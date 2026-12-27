'use strict';

// Scene checks use the same simulated clock as patient and partner actions.
const discoveries = new Map();
let contactTime;
const followUps = {
  bench:['backpack','Inspect open backpack'],
  backpack:['inhaler_closeup','Read the inhaler label'],
  access_route:['clear','Ask the crowd to clear the path'],
  witness:['account','Ask what happened']
};

const park = document.getElementById('park');
const photo = document.getElementById('parkPhoto');
const toggleLabels = document.getElementById('toggleLabels');
toggleLabels.onclick = () => {
  const plain = park.classList.toggle('plain');
  toggleLabels.textContent = plain ? 'Show labels' : 'Hide labels';
  toggleLabels.setAttribute('aria-pressed',String(!plain));
};
function sceneFallback() {
  park.classList.add('fallback');
  toggleLabels.hidden = true;
}
photo.onerror = sceneFallback;
if (photo.complete && !photo.naturalWidth) sceneFallback();

function openSurvey() {
  if (call.finished || call.started.transport) return;
  if(contactTime!==undefined) stopViewing();
  else preparePatientClip(condition(call).clip);
  byId('dispatch').hidden = true;
  byId('scene').hidden = true;
  byId('survey').hidden = false;
  byId('surveyClock').textContent = '+' + stamp(call.time);
  byId('contactNow').textContent = contactTime === undefined ? 'Approach patient →' : 'Return to patient →';
  byId('waitSceneSafety').hidden = contactTime !== undefined;
  byId('surveyTitle').focus();
  window.scrollTo(0,0);
}

function inspectScene(key,source,label) {
  const clues = scenario.sceneExperience;
  let event = discoveries.get(key);
  if (!event) {
    const extra = {
      bench:'An open backpack, a water bottle, keys and a phone sit beside the patient.',
      witness:'One person says she was walking with the patient. Two other onlookers are nearby.',
      account:clues.contacts.bystander.facts[0].answer,
      clear:'The onlookers step onto the grass. The paved stretcher route is clear.'
    };
    const finding = extra[key] || clues.clues.find(c=>c.id===key).finding;
    if (!advance(call,call.time+5)) return;
    event = {time:call.time,sceneLabel:label,finding,...condition(call)};
    discoveries.set(key,event);
    call.events.push(event);
    updatePartner();updateFieldChart();
    item(byId('notes'),'li',stamp(event.time) + ' • ' + label + ' • ' + finding);
    if (key === 'clear') {
      park.classList.add('cleared');
      photo.alt = 'The three bystanders are now on the grass. The path to the ambulance is open.';
      photo.src = 'park-clear.webp';
    }
  }
  for (const pin of document.querySelectorAll('[data-check]')) {
    pin.setAttribute('aria-pressed',String(pin===source));
  }
  source.dataset.seen = 'true';
  byId('surveyClock').textContent = '+' + stamp(call.time);
  byId('surveyLabel').textContent = stamp(event.time) + ' • ' + event.sceneLabel;
  byId('surveyResult').textContent = key === 'access_route' && discoveries.has('clear')
    ? discoveries.get('clear').finding : event.finding;
  const next = followUps[key];
  const more = byId('followClue');
  more.hidden = !next;
  if (next) {
    const [id,title] = next;
    more.textContent = title + (discoveries.has(id) ? ' • review' : ' • +5s');
    more.onclick = () => inspectScene(id,source,title);
  } else if (document.activeElement === more) source.focus({preventScroll:true});
  if (byId('surveyInfo').getBoundingClientRect().bottom > innerHeight)
    byId('surveyInfo').scrollIntoView({block:'nearest'});
}

for (const pin of document.querySelectorAll('[data-check]')) {
  pin.setAttribute('aria-label',pin.textContent);
  pin.onclick = () => inspectScene(pin.dataset.check,pin,pin.textContent);
}

// Staging is a distinct pre-contact choice, not a mandatory step or a safety guarantee.
// This case already includes the dispatch report that the caller reported no hazards.
function waitForSceneSafety() {
  if (contactTime !== undefined || call.finished || call.stopped || discoveries.has('scene_safety_wait')) return;
  const startCount=call.events.length,startSequence=call.documentationSequence||0;
  if (!advance(call,call.time+30)) return;
  const finding = 'Dispatch: The caller reported no hazards at the south pavilion. Reassess the scene before approaching.';
  const event = {time:call.time,sceneLabel:'Wait for scene safety',finding,...condition(call),timeDecision:{label:'Scene safety staging',start:call.time-30,startCount,startSequence,elapsed:30}};
  discoveries.set('scene_safety_wait',event);
  call.events.push(event);
  updatePartner();updateFieldChart();
  item(byId('notes'),'li',stamp(event.time)+' • '+event.sceneLabel+' • '+finding);
  for (const pin of document.querySelectorAll('[data-check]')) pin.setAttribute('aria-pressed','false');
  byId('surveyClock').textContent = '+'+stamp(call.time);
  byId('surveyLabel').textContent = stamp(event.time)+' • Dispatch safety update';
  byId('surveyResult').textContent = finding;
  byId('followClue').hidden = true;
  const wait = byId('waitSceneSafety');
  wait.disabled = true;
  wait.textContent = 'Safety update received';
}
document.getElementById('waitSceneSafety').onclick = waitForSceneSafety;

function approachPatient() {
  const first = contactTime === undefined;
  if (first) {contactTime = call.time;call.reportContact={time:call.time,...condition(call)};}
  byId('survey').hidden = true;
  byId('scene').hidden = false;
  show({time:call.time,...condition(call)},first ? 'Patient contact at the park bench.' : 'Returned to patient care.');
  // Keep playback in the Approach patient tap for inline mobile video.
  if (first) {
    if(matchMedia('(max-width:739px)').matches)byId('chartDetails').open=false;
    playPatient(true);
  }
  byId('locationLabel').tabIndex = -1;
  byId('locationLabel').focus();
  window.scrollTo(0,0);
}

function surveyReview() {
  byId('approachTime').textContent = 'First patient contact at +' + stamp(contactTime) +
    '. Discuss which checks were worth the time before contact.';
  if (discoveries.has('scene_safety_wait')) byId('approachTime').textContent += ' You staged for 30 simulated seconds for a dispatch safety update; no hazards were reported. Discuss when staging is appropriate and reassess scene conditions.';
  for (const e of discoveries.values()) {
    item(byId('surveyLog'),'li',stamp(e.time) + ' • ' + e.sceneLabel + ' • ' + e.finding);
  }
  byId('routeReview').textContent = discoveries.has('clear') ? 'You cleared the stretcher route.' :
    call.trip ? 'The crew cleared the path during loading. Discuss how to prepare access before the move.' :
    discoveries.has('access_route') ? 'You checked access. The crowd remained near the stretcher route.' :
      'Stretcher access was not checked. How could the crowd affect transport?';
}
