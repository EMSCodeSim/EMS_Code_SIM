'use strict';
// UI-only field workspace; independent observations reuse existing authored
// exam findings. No new medication, dose, onset curve or clinical threshold.
const fieldModeSelector=byId('fieldMode');
const fieldModeParams=new URLSearchParams(location.search);
fieldModeSelector.value=fieldModeParams.get('mode')==='learning'||(!fieldModeParams.has('mode')&&fieldModeParams.get('training')==='learning')?'learning':'independent';
function fieldMode(){return fieldModeSelector.value;}
function applyFieldMode(change=false){
  if(typeof selectArea==='function'&&byId('action-primary'))selectArea('contact');
  document.body.classList.toggle('independent',fieldMode()==='independent');
  if(change){const url=new URL(location.href);url.searchParams.set('mode',fieldMode());history.replaceState(null,'',url);}
}
fieldModeSelector.addEventListener('change',()=>applyFieldMode(true));applyFieldMode();
byId('copyCaseLink').onclick=async()=>{
  const url=new URL(location.pathname,location.origin);url.searchParams.set('mode',fieldMode());if(call.reactiveVariant)url.searchParams.set('reactive',call.reactiveVariant);
  try{await navigator.clipboard.writeText(url.href);byId('copyCaseStatus').textContent='Assignment link copied.';}catch{byId('copyCaseStatus').textContent=url.href;}
};
byId('arrive').addEventListener('click',()=>{fieldModeSelector.disabled=true;});
const dock=byId('workspaceDock');
function updateWorkspace(){
  dock.hidden=byId('scene').hidden||call.finished;
  byId('treatmentCheck').hidden=call.started.oxygen===undefined&&call.started.bronchodilator===undefined;
  for(const b of dock.querySelectorAll('[data-workspace]'))b.disabled=Boolean(call.bvm||call.stopped||byId('careView').hidden);
  byId('openTalk').disabled=false;
}
for(const button of dock.querySelectorAll('[data-workspace]'))button.onclick=()=>{
  if(call.finished||call.bvm?.inhale)return;
  for(const b of dock.querySelectorAll('button'))b.setAttribute('aria-current',String(b===button));
  const target=button.dataset.workspace;
  if(target==='talk'){byId('openTalk').click();return;}
  if(target==='assess'&&fieldMode()==='independent'){openFieldAssessment();return;}
  if(target==='chart'){byId('chartDetails').open=true;byId('fieldChart').scrollIntoView({block:'nearest'});return;}
  if(target==='transport'){selectArea('crew');if(call.trip){byId('trip').scrollIntoView({block:'start'});}else byId('action-transport').click();return;}
  selectArea(target==='assess'?'contact':target);byId('toolbar').scrollIntoView({block:'nearest'});
};
const dockObserver=new MutationObserver(updateWorkspace);dockObserver.observe(byId('scene'),{attributes:true,attributeFilter:['hidden']});dockObserver.observe(byId('careView'),{attributes:true,attributeFilter:['hidden']});dockObserver.observe(byId('talkBadge'),{attributes:true,childList:true,subtree:true});
updateWorkspace();
// Repeatable manual primary assessment. Existing authored cues only; the
// student's own notes are stored locally and are not transmitted to AI.
const fieldParts=[['airway','Airway','head','airway'],['breathing','Breathing effort','chest','effort'],['circulation','Circulation • pulse quality','limbs','quality']];
let fieldPending=new Map();
function renderFieldObservations(){
  const zone=byId('fieldObservationRows');zone.replaceChildren();
  for(const [key,title,region,exam] of fieldParts){
    const card=item(zone,'article','');item(card,'h3',title);const latest=call.events.filter(e=>e.fieldPart===key&&e.examId).at(-1);
    if(latest)item(card,'p',stamp(latest.time)+' • Recorded: '+latest.examText);
    const pending=fieldPending.get(key);
    if(pending){item(card,'p',stamp(pending.time)+' • '+pending.fieldCue).className='evidence-cue';const label=item(card,'label','Your finding');const input=item(label,'textarea','');input.maxLength=240;input.placeholder='Describe the observation';input.setAttribute('aria-label',title+' finding');const save=item(card,'button','Record finding');save.type='button';save.disabled=true;input.oninput=()=>save.disabled=!input.value.trim()||identifyingText(input.value);
      save.onclick=()=>{if(call.finished||call.stopped||call.bvm||!input.value.trim()||identifyingText(input.value)||fieldPending.get(key)!==pending)return;pending.examId='field-'+key;pending.examText=input.value.trim();fieldPending.delete(key);updateFieldChart();updateResponse();renderFieldObservations();};
    }else{const btn=item(card,'button',(latest?'Repeat observation':'Observe')+' • +5s');btn.type='button';btn.dataset.fieldPart=key;btn.onclick=()=>{if(call.finished||call.stopped||call.bvm||!advance(call,call.time+5))return;const state=condition(call);const def=examRegions[region].find(d=>d[0]===exam);const e={...state,time:call.time,fieldPart:key,sceneLabel:title,fieldCue:key==='airway'?def[2](state).replace(/^(?:Airway patent\. |Airway protection uncertain\. )/,''):def[2](state)};call.events.push(e);fieldPending.set(key,e);show(e,title+' • '+e.fieldCue);renderFieldObservations();};}
  }
  const more=item(zone,'button','Other physical exams / manual vitals');more.onclick=()=>{byId('fieldAssessment').close();byId('openExam').click();};
  const mental=item(zone,'button','Mental status');mental.onclick=()=>{byId('fieldAssessment').close();byId('openFocusedAssessment').click();byId('showMentalExam').click();};
}
function openFieldAssessment(){if(call.finished||call.stopped||call.bvm)return;stopViewing();renderFieldObservations();byId('fieldAssessment').showModal();}
byId('closeFieldAssessment').onclick=()=>byId('fieldAssessment').close();
for(const key of ['primary','reassess']){const b=byId('action-'+key),original=b.onclick;b.onclick=()=>fieldMode()==='independent'?openFieldAssessment():original();}
// Only verify already-started equipment. The fictional model's actual
// disconnected-tubing repair remains available; no speculative repeat-dose logic.
byId('treatmentCheck').onclick=()=>{
  if(call.finished||call.stopped||call.bvm)return;
  if(!byId('equipmentWarning').hidden){byId('equipmentWarning').scrollIntoView({block:'nearest'});return;}
  const zone=byId('activeEquipment');zone.replaceChildren();
  for(const key of ['oxygen','bronchodilator']){const e=call.events.filter(e=>e.key===key&&e.plan).at(-1);if(e)item(zone,'p',stamp(e.time)+' • '+e.plan.label);}
  if(!zone.childElementCount)item(zone,'p','No device details recorded.');
  byId('verifyEquipment').checked=false;byId('equipmentReviewDialog').showModal();
};
byId('cancelEquipmentReview').onclick=()=>byId('equipmentReviewDialog').close();
byId('equipmentReviewForm').onsubmit=event=>{
  event.preventDefault();if(call.finished||call.stopped||call.bvm||!byId('verifyEquipment').checked||!byId('equipmentReviewDialog').open)return;
  byId('equipmentReviewDialog').close();if(!advance(call,call.time+5))return;
  const e={...condition(call),time:call.time,sceneLabel:'Reviewed active equipment',equipmentReview:true};call.events.push(e);
  show(e,'Equipment review recorded. Reassess the patient and verify device settings under the simulation protocol. No new treatment administered.');
};
function completedIndependentSurvey(events,after=-1){
  if(fieldMode()!=='independent')return null;
  const observations=fieldParts.map(([key])=>events.find(e=>e.fieldPart===key&&e.examId&&e.time>after));
  return observations.every(Boolean)?observations.reduce((latest,e)=>e.time>latest.time?e:latest):null;
}
function renderFieldModeReview(){
  const zone=byId('fieldModeRows');zone.replaceChildren();const ev=call.events.filter(e=>e.fieldPart||e.equipmentReview);
  byId('fieldModeReview').hidden=false;item(zone,'p','Mode: '+(fieldMode()==='independent'?'Independent field assessment':'Learning'));
  for(const [key,title] of fieldParts){if(fieldMode()!=='independent')continue;const group=ev.filter(e=>e.fieldPart===key);const card=item(zone,'article','');item(card,'h3',title);if(!group.length)item(card,'p','Not observed.');for(const e of group){item(card,'p',stamp(e.time)+' • Simulated cue: '+e.fieldCue);item(card,'p','Learner record: '+(e.examText||'Not recorded'));}}
  for(const e of ev.filter(e=>e.equipmentReview))item(zone,'p',stamp(e.time)+' • Active equipment reviewed; no additional treatment administered.');
  renderQualityRubric();
}
function renderQualityRubric(){
  const target=byId('qualityRubric');target.replaceChildren();item(target,'h3','Instructor judgment (local, optional)');item(target,'p','Review the student’s sequence, documented findings and response. No automatic threshold or certification.');
  const e=call.events, first=key=>e.find(x=>x.key===key), at=x=>x?stamp(x.time):'Not recorded';
  const firstSurvey=first('primary')||completedIndependentSurvey(e);
  const recorded=observedFindings(e),repeat=e.filter(x=>x.key==='reassess'||x.bvmRecheck||x.fieldPart&&x.examId&&x.time>(firstSurvey?.time??Infinity));
  const domains=[
    ['Recognition & assessment','First recorded ABC: '+at(firstSurvey)+' · '+recorded.length+' chart findings.','Were immediate threats recognized from observed patient findings?'],
    ['Care & escalation','Oxygen: '+at(first('oxygen'))+' · ALS: '+at(first('als'))+' · Medication: '+at(first('bronchodilator'))+'.','Was the choice and timing of care appropriate under your local protocol?'],
    ['Reassessment & response',repeat.length?'Recorded reassessment events: '+repeat.map(x=>stamp(x.time)).join(', '):'No completed reassessment event.','Did the student recognize change rather than rely on one value?'],
    ['Crew & transport',call.assignments.length+' partner assignments · Departure '+at(first('transport'))+'.','Did team use and transport planning support continued patient care?'],
    ['Communication & handoff',(call.trip?.reports.length||0)+' radio reports · '+(call.handoffComplete?'Care transferred':'Transfer not completed')+'.','Did verbal reports accurately reflect the information available at the time?']
  ];
  for(const [title,evidence,question] of domains){const card=item(target,'article','');item(card,'h4',title);item(card,'p',evidence);item(card,'p',question);const label=item(card,'label','Instructor rating');const select=item(label,'select','');for(const val of ['Not reviewed','Demonstrated','Needs coaching','Not observed','Not applicable'])item(select,'option',val);const notes=item(card,'textarea','');notes.placeholder='Optional fictional case feedback (local only)';notes.maxLength=350;notes.setAttribute('aria-label',title+' instructor feedback');const print=item(card,'p','Not reviewed');print.className='rating-print';const update=()=>print.textContent=select.value+(notes.value.trim()?' • '+notes.value.trim():'');select.onchange=update;notes.oninput=update;}
}
byId('printInstructorReview').onclick=()=>{document.body.classList.add('print-instructor');try{window.print();}finally{setTimeout(()=>document.body.classList.remove('print-instructor'),1000);}};
window.addEventListener('afterprint',()=>document.body.classList.remove('print-instructor'));
