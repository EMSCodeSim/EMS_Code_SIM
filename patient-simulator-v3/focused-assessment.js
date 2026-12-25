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
    ['O / T • Onset and time course','onset','Patient','When did the difficulty begin?'],
    ['P • Provocation','trigger','Patient','What were you doing when this started?'],
    ['P • Palliation','rescue','Patient','What have you tried to help your breathing?'],
    ['Q / S • Quality and descriptive severity','breathing','Patient','Describe what your breathing feels like.','Use the actual description; a numeric severity rating is not authored.'],
    ['R • Region / radiation','pain','Patient','Are you having any chest discomfort?','Related chest discomfort only; radiation is not separately modeled in this case.'],
  ]},
  mental:{title:'Orientation • conversation notes',fields:[
    ['Person','name','Patient','What is your name?'],
    ['Place','orientationPlace','Patient','Where are you right now?'],
    ['Time','orientationTime','Patient','What day or date is it today?'],
    ['Event','orientationEvent','Patient','Do you know what happened to you?']
  ]},
  stroke:{title:'Stroke history • symptom timing',fields:[
    ['Symptom onset','onset','Patient','When did your symptoms start?','This is the reported symptom onset, not a confirmed neurologic last-known-well time.'],
    ['Prior baseline / last-known-well inquiry','baseline','Friend','When was she last known to be normal?','Friend can report prior baseline; an exact neurologic last-known-well time is not authored.']
  ]}
};
let focusedHistoryMode='all';
function evidenceFor(topic,role){
  const topics=topic==='complaint'?['complaint','breathing']: [topic];
  return call.events.filter(e=>e.key==='history'&&topics.includes(e.topic)&&e.speaker===role&&typeof e.reply==='string');
}
function setFocusedHistory(mode){
  if(mode!==focusedHistoryMode){const ideas=byId('focusHistoryGuide').querySelector('details');if(ideas)ideas.open=false;}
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
  const wasOpen=Boolean(zone.querySelector('details')?.open);
  zone.replaceChildren();
  item(zone,'h3',mode.title);
  const documented=mode.fields.flatMap(([label,topic,role])=>{
    const last=evidenceFor(topic,role).at(-1);return last?[{label,last}]:[];
  });
  if(!documented.length)item(zone,'p','No related replies recorded yet. Talk to the patient in your own words.').className='muted';
  for(const {label,last} of documented){
    const row=item(zone,'div','');row.className='focus-history-row';
    item(row,'strong',label);item(row,'small',stamp(last.time)+' • '+last.speaker+': '+last.reply).className='focus-evidence';
  }
  const ideas=item(zone,'details','');ideas.open=wasOpen;item(ideas,'summary','Optional question ideas');
  const locked=Boolean(call.stopped||call.bvm||call.finished);
  for(const [label,topic,role,question,note] of mode.fields){
    const card=item(ideas,'div','');card.className='focus-history-row';item(card,'strong',label);
    if(note)item(card,'small',note).className='muted';
    const previous=evidenceFor(topic,role).at(-1);
    const button=item(card,'button',(previous?'Ask again':'Draft for '+role.toLowerCase())+': '+question);
    if(previous)item(card,'small','Already recorded at '+stamp(previous.time)+'; repeat only if you want a fresh answer.').className='muted';
    button.type='button';button.dataset.focusTopic=topic;button.disabled=locked||(role==='Friend'&&Boolean(call.trip));
    button.onclick=()=>{
      if(aiPending||call.stopped||call.bvm||call.finished||(role==='Friend'&&call.trip))return;
      chooseSpeaker(role);
      draftConversationQuestion(question,topic);
    };
  }
}
function openFocusedHistory(mode){
  if(call.stopped||call.bvm||call.finished)return;
  openInterview();setFocusedHistory(mode);byId('focusHistoryTools').open=true;byId('question').focus();
}
// A narrow, authored face/arms/speech skills practice. New fictional findings
// require instructor review. Difficulty participating is NOT a negative screen.
const focusStrokeTests=[
  {key:'face',title:'Face • ask patient to smile',options:['Symmetric smile','Asymmetric smile','Unable to assess'],cue:e=>e.critical||e.exhausted||e.failing||e.supported||e.arrest?'The patient cannot reliably follow the request while struggling to breathe.':'The patient briefly follows the request. Both corners of the mouth move equally.'},
  {key:'arms',title:'Arms • ask patient to hold both arms out',options:['No one-sided drift observed','One-sided drift observed','Unable to assess'],cue:e=>e.critical||e.exhausted||e.failing||e.supported||e.arrest?'The patient cannot sustain the arm position. A reliable comparison is not available.':'The patient raises both arms briefly; neither arm drifts more than the other.'},
  {key:'speech',title:'Speech • ask patient to repeat a short phrase',options:['Words understandable','Abnormal words / articulation','Unable to assess'],cue:e=>e.critical||e.exhausted||e.failing||e.supported||e.arrest?'The patient cannot reliably repeat a phrase with the current breathing effort.':'The words are understandable, but the patient pauses for breath and cannot speak in long sentences.'}
];
const focusMentalTests=[
  {key:'responsiveness',title:'Observe and speak to patient',options:['A • Alert','V • Responds to voice','No response to voice; P/U not established','Unable to establish'],cue:e=>e.failing?'The patient barely opens her eyes when spoken to and cannot reliably answer. Further stimulus response is not modeled.':e.exhausted?'The patient briefly opens her eyes when you speak. There is no verbal answer.':e.critical?'The patient looks toward you and answers one word at a time; severe respiratory effort limits conversation.':'The patient is awake, notices your arrival and turns toward your voice. Speech is limited by breathing difficulty.'}
];
const focusPending=new Map(),focusPickDrafts=new Map();
function renderStrokeScreen(){renderFocusChecks('stroke',focusStrokeTests);}
function renderMentalScreen(){renderFocusChecks('mental',focusMentalTests);}
function renderFocusChecks(kind,defs){
  const isStroke=kind==='stroke',zone=byId(isStroke?'focusStrokeChecks':'focusMentalChecks'),eventKey=isStroke?'focusStrokeKey':'focusMentalKey';
  zone.replaceChildren();
  for(const def of defs){
    const card=item(zone,'article','');card.className='focus-stroke-row';
    item(card,'h3',def.title);
    const last=call.events.filter(e=>e[eventKey]===def.key&&e.examId).at(-1);
    if(last)item(card,'p',documentedFindingTime(last)+' • Your recorded finding: '+last.focusInterpretation).className='focus-evidence';
    const pendingKey=kind+':'+def.key,pending=focusPending.get(pendingKey);
    if(pending){
      item(card,'p',stamp(pending.time)+' • Observation: '+pending.focusCue);
      item(card,'small','Choose what you observed');const picks=item(card,'div','');picks.className='quick-picks';picks.setAttribute('role','group');picks.setAttribute('aria-label',def.title+' interpretation');
      let selected=focusPickDrafts.get(pendingKey)||'';
      const save=item(card,'button','Record observation');save.disabled=!selected;save.type='button';save.className='primary record-quick-finding';
      for(const option of def.options){const choice=item(picks,'button',option);choice.type='button';choice.setAttribute('aria-label',option);choice.setAttribute('aria-pressed',String(selected===option));choice.onclick=()=>{if(call.finished||call.stopped||call.bvm)return;selected=selected===option?'':option;focusPickDrafts.set(pendingKey,selected);for(const b of picks.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.textContent===selected));save.disabled=!selected;};}card.insertBefore(picks,save);
      save.onclick=()=>{
        if(!selected||call.finished||call.stopped||call.bvm||focusPending.get(pendingKey)!==pending)return;
        pending.examId=kind+'-'+def.key;pending.examText=selected;pending.focusInterpretation=selected;markFindingDocumented(pending);
        focusPending.delete(pendingKey);focusPickDrafts.delete(pendingKey);updateFieldChart();
        item(byId('notes'),'li',documentedFindingTime(pending)+' • '+def.title+' — recorded: '+selected);
        renderFocusChecks(kind,defs);
      };
    }else{
      const perform=item(card,'button',(last?'Repeat check':'Perform check')+' • +5s');perform.type='button';
      perform.disabled=Boolean(call.finished||call.stopped||call.bvm);
      perform.onclick=()=>{
        if(call.finished||call.stopped||call.bvm||focusPending.has(pendingKey))return;
        if(!advance(call,call.time+5))return;
        const e={time:call.time,sceneLabel:def.title,[eventKey]:def.key,...condition(call)};
        e.focusCue=def.cue(e);call.events.push(e);focusPending.set(pendingKey,e);
        show(e,def.title+' • '+e.focusCue);renderFocusChecks(kind,defs);
      };
    }
  }
  const count=defs.filter(def=>call.events.some(e=>e[eventKey]===def.key&&e.examId)).length;
  byId(isStroke?'strokeRecordCount':'mentalRecordCount').textContent=isStroke?(count+' exam findings recorded. No stroke score or diagnosis is assigned.'):(count?'Responsiveness observation recorded. No automatic AVPU score is assigned.':'No responsiveness observation recorded.');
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
  for(const e of checks)item(stroke,'p',documentedFindingTime(e)+' • '+e.sceneLabel+' — observation: '+e.focusCue+' Your interpretation: '+(e.focusInterpretation||'Not recorded')+'.');
  item(stroke,'p','Breathing distress may limit participation; this screen does not establish or exclude stroke.');
  const mental=item(zone,'details','');item(mental,'summary','Responsiveness • observed vs recorded');
  const mentalChecks=call.events.filter(e=>e.focusMentalKey);
  if(!mentalChecks.length)item(mental,'p','No responsiveness check performed.');
  for(const e of mentalChecks)item(mental,'p',documentedFindingTime(e)+' • '+e.sceneLabel+' — observation: '+e.focusCue+' Your interpretation: '+(e.focusInterpretation||'Not recorded')+'.');
  item(mental,'p','Do not infer AVPU P or U from missing or limited responses. Orientation is documented from actual conversation only.');
  section.hidden=false;
}
// Initialize only after the existing Talk, chart, and physical exam scripts.
byId('openFocusedAssessment').onclick=()=>{
  if(call.finished||call.stopped||call.bvm)return;
  stopViewing();byId('focusStrokePanel').hidden=true;byId('focusMentalPanel').hidden=true;byId('focusAssessment').showModal();
};
byId('closeFocusedAssessment').onclick=()=>byId('focusAssessment').close();
byId('showStrokeExam').onclick=()=>{byId('focusMentalPanel').hidden=true;byId('focusStrokePanel').hidden=false;renderStrokeScreen();};
byId('showMentalExam').onclick=()=>{byId('focusStrokePanel').hidden=true;byId('focusMentalPanel').hidden=false;renderMentalScreen();};
for(const button of document.querySelectorAll('[data-open-history]'))button.onclick=()=>openFocusedHistory(button.dataset.openHistory);
for(const button of byId('focusHistoryTabs').querySelectorAll('[data-history-mode]'))button.onclick=()=>{if(!aiPending)setFocusedHistory(button.dataset.historyMode);};
byId('interview').querySelector('.people').addEventListener('click',()=>renderFocusedHistory());
byId('interview').addEventListener('close',()=>setFocusedHistory('all'));
