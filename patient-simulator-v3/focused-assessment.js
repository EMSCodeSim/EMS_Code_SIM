'use strict';
// These training aids document evidence already obtained, without changing the
// underlying patient progression or the existing completion grade.
const focusedHistory={
  sample:{title:'SAMPLE history',fields:[
    ['S • Signs and symptoms','complaint','Patient','What symptoms are you having?'],
    ['A • Allergies','allergies','Patient','Do you have any allergies?'],
    ['M • Medications','meds','Patient','What medications do you take?'],
    ['P • Pertinent history','medical','Patient','Do you have any medical conditions?'],
    ['L • Last oral intake','food','Patient','When did you last eat or drink?'],
    ['E • Events leading up to the call','trigger','Patient','What were you doing before this started?']
  ]},
  opqrst:{title:'OPQRST symptom history',fields:[
    ['O • Onset','onset','Patient','When did the difficulty begin?'],
    ['P • Provocation','trigger','Patient','What were you doing when this started?'],
    ['P • Palliation','rescue','Patient','What have you tried to help your breathing?'],
    ['Q • Quality / description','breathing','Patient','Describe what your breathing feels like.'],
    ['R • Region / radiation','pain','Patient','Are you having any chest discomfort?','Related chest discomfort only; radiation is not separately modeled in this case.'],
    ['S • Severity','breathing','Patient','How difficult is it to breathe right now?','Descriptive severity only; do not invent a numeric rating.'],
    ['T • Time / course','onset','Patient','How long has this been happening?']
  ]},
  stroke:{title:'Stroke history • symptom timing',fields:[
    ['Symptom onset','onset','Patient','When did your symptoms start?','This is the reported symptom onset, not a confirmed neurologic last-known-well time.'],
    ['Prior baseline / last-known-well inquiry','baseline','Friend','When was she last known to be normal?','Friend can report prior baseline; an exact neurologic last-known-well time is not authored.']
  ]}
};
let focusedHistoryMode='all';
function evidenceFor(topic,role){
  return call.events.filter(e=>e.key==='history'&&e.topic===topic&&e.speaker===role&&typeof e.reply==='string');
}
function setFocusedHistory(mode){
  focusedHistoryMode=Object.hasOwn(focusedHistory,mode)?mode:'all';
  renderFocusedHistory();
}
function renderFocusedHistory(){
  const zone=byId('focusHistoryGuide');
  if(!zone)return;
  byId('openFocusedAssessment').disabled=Boolean(call.finished||call.bvm||call.stopped);
  for(const button of byId('focusHistoryTabs').querySelectorAll('[data-history-mode]'))button.setAttribute('aria-pressed',String(button.dataset.historyMode===focusedHistoryMode));
  const mode=focusedHistory[focusedHistoryMode];
  zone.hidden=!mode;byId('suggestions').parentElement.hidden=Boolean(mode)||Boolean(call.stopped||call.bvm||call.finished);byId('suggestions').hidden=Boolean(mode)||Boolean(call.stopped||call.bvm||call.finished);
  if(!mode)return;
  zone.replaceChildren();
  item(zone,'h3',mode.title);
  item(zone,'p','Ask one question at a time. Replies appear in the conversation and advance the call clock as usual. Related replies below are evidence, not a completed checklist.');
  const locked=Boolean(call.stopped||call.bvm||call.finished);
  for(const [label,topic,role,question,note] of mode.fields){
    const card=item(zone,'div','');card.className='focus-history-row';
    item(card,'strong',label);
    const rows=evidenceFor(topic,role),last=rows.at(-1);
    item(card,'small',last?stamp(last.time)+' • '+role+' replied: '+last.reply:'No matching recorded reply yet.').className='focus-evidence';
    if(note)item(card,'small',note).className='muted';
    const button=item(card,'button','Ask '+role.toLowerCase()+': '+question);
    button.type='button';button.dataset.focusTopic=topic;button.disabled=locked||(role==='Friend'&&Boolean(call.trip));
    button.onclick=async()=>{
      if(aiPending||call.stopped||call.bvm||call.finished||(role==='Friend'&&call.trip))return;
      chooseSpeaker(role);
      await ask(question,topic);
      renderFocusedHistory();
    };
  }
}
function openFocusedHistory(mode){
  if(call.stopped||call.bvm||call.finished)return;
  if(byId('focusAssessment').open)byId('focusAssessment').close();
  if(byId('physical').open)byId('physical').close();
  openInterview();setFocusedHistory(mode);
}
// A narrow, authored face/arms/speech skills practice. New fictional findings
// require instructor review. Difficulty participating is NOT a negative screen.
const focusStrokeTests=[
  {key:'face',title:'Face • ask patient to smile',options:['Symmetric smile','Asymmetric smile','Unable to assess'],cue:e=>e.critical||e.exhausted||e.failing||e.supported||e.arrest?'The patient cannot reliably follow the request while struggling to breathe.':'The patient briefly follows the request. Both corners of the mouth move equally.'},
  {key:'arms',title:'Arms • ask patient to hold both arms out',options:['No one-sided drift observed','One-sided drift observed','Unable to assess'],cue:e=>e.critical||e.exhausted||e.failing||e.supported||e.arrest?'The patient cannot sustain the arm position. A reliable comparison is not available.':'The patient raises both arms briefly; neither arm drifts more than the other.'},
  {key:'speech',title:'Speech • ask patient to repeat a short phrase',options:['Words understandable','Abnormal words / articulation','Unable to assess'],cue:e=>e.critical||e.exhausted||e.failing||e.supported||e.arrest?'The patient cannot reliably repeat a phrase with the current breathing effort.':'The words are understandable, but the patient pauses for breath and cannot speak in long sentences.'}
];
const focusPending=new Map();
function renderStrokeScreen(){
  const zone=byId('focusStrokeChecks');zone.replaceChildren();
  for(const def of focusStrokeTests){
    const card=item(zone,'article','');card.className='focus-stroke-row';
    item(card,'h3',def.title);
    const last=call.events.filter(e=>e.focusStrokeKey===def.key&&e.examId).at(-1);
    if(last)item(card,'p',stamp(last.time)+' • Your recorded finding: '+last.focusInterpretation).className='focus-evidence';
    const pending=focusPending.get(def.key);
    if(pending){
      item(card,'p',stamp(pending.time)+' • Observation: '+pending.focusCue);
      const label=item(card,'label','Record what you observed');
      const select=item(label,'select','');select.setAttribute('aria-label',def.title+' interpretation');
      item(select,'option','Choose observation').value='';
      for(const option of def.options)item(select,'option',option).value=option;
      const save=item(card,'button','Record observation');save.disabled=true;save.type='button';
      select.onchange=()=>save.disabled=!select.value;
      save.onclick=()=>{
        if(!select.value||call.finished||call.stopped||call.bvm||focusPending.get(def.key)!==pending)return;
        pending.examId='stroke-'+def.key;pending.examText=select.value;pending.focusInterpretation=select.value;
        focusPending.delete(def.key);updateFieldChart();
        item(byId('notes'),'li',stamp(pending.time)+' • '+def.title+' — recorded: '+select.value);
        renderStrokeScreen();
      };
    }else{
      const perform=item(card,'button',(last?'Repeat check':'Perform check')+' • +5s');perform.type='button';
      perform.disabled=Boolean(call.finished||call.stopped||call.bvm);
      perform.onclick=()=>{
        if(call.finished||call.stopped||call.bvm||focusPending.has(def.key))return;
        if(!advance(call,call.time+5))return;
        const e={time:call.time,sceneLabel:def.title,focusStrokeKey:def.key,...condition(call)};
        e.focusCue=def.cue(e);call.events.push(e);focusPending.set(def.key,e);
        show(e,def.title+' • '+e.focusCue);renderStrokeScreen();
      };
    }
  }
  const count=focusStrokeTests.filter(def=>call.events.some(e=>e.focusStrokeKey===def.key&&e.examId)).length;
  byId('strokeRecordCount').textContent=count+' of 3 checks interpreted. No stroke score or diagnosis is assigned.';
}
function renderFocusedAssessmentReview(){
  const section=byId('focusAssessmentReview'),zone=byId('focusReviewRows');zone.replaceChildren();
  for(const [key,mode] of Object.entries(focusedHistory)){
    const details=item(zone,'details','');item(details,'summary',mode.title+' • recorded conversation evidence');
    for(const [label,topic,role,,note] of mode.fields){
      const last=evidenceFor(topic,role).at(-1);
      item(details,'p',label+': '+(last?stamp(last.time)+' • '+role+' • '+last.reply:'No related reply recorded.')+(note?' '+note:''));
    }
  }
  const checks=call.events.filter(e=>e.focusStrokeKey);
  const stroke=item(zone,'details','');item(stroke,'summary','Stroke screening • observed vs recorded');
  if(!checks.length)item(stroke,'p','No stroke screen performed.');
  for(const e of checks)item(stroke,'p',stamp(e.time)+' • '+e.sceneLabel+' — observation: '+e.focusCue+' Your interpretation: '+(e.focusInterpretation||'Not recorded')+'.');
  item(stroke,'p','This limited screen is not a stroke diagnosis or exclusion. Breathing distress may limit participation. Review with your instructor.');
  section.hidden=false;
}
// Initialize only after the existing Talk, chart, and physical exam scripts.
byId('openFocusedAssessment').onclick=()=>{
  if(call.finished||call.stopped||call.bvm)return;
  stopViewing();renderStrokeScreen();byId('focusAssessment').showModal();
};
byId('closeFocusedAssessment').onclick=()=>byId('focusAssessment').close();
for(const button of document.querySelectorAll('[data-open-history]'))button.onclick=()=>openFocusedHistory(button.dataset.openHistory);
for(const button of byId('focusHistoryTabs').querySelectorAll('[data-history-mode]'))button.onclick=()=>{if(!aiPending)setFocusedHistory(button.dataset.historyMode);};
byId('interview').querySelector('.people').addEventListener('click',()=>renderFocusedHistory());
byId('interview').addEventListener('close',()=>setFocusedHistory('all'));
