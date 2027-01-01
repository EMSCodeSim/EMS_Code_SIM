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
    ['Q • Quality','breathing','Patient','Describe what your breathing feels like.','Ask about severity and change over time separately; a numeric severity rating is not authored.'],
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
// The shared conversation log is the only source of worksheet data. Authored
// topic routing selects a response, not a field completion. A single reply may
// contain evidence for one or more fields, but each field checks its own intent
// and actual evidence; broad complaint/current-status questions never infer
// severity or change over time.
const isBreathingHistory=e=>['breathing','complaint'].includes(e.topic);
const historyIntent=e=>breathingQuestionIntent(e.question||'');
const describesQuality=e=>/\b(?:tight(?:ness)?|pressure|burn(?:ing)?|sharp|dull|aching|stabbing|squeez(?:ing|ed))\b/i.test(e.reply);
const describesSeverity=e=>/\b(?:hard(?:er)? to breathe|few words|short of breath|can't.{0,12}get air|getting[. …]*tired|tired|tight(?:ness)?)\b/i.test(e.reply);
const describesCourse=e=>/\b(?:better|worse|harder|steadier|improv\w*|worsen\w*|getting[. …]*(?:tired|harder)|can talk more|same as before|no change|unchanged)\b/i.test(e.reply);
const worksheetFields={
 sample:[
  {letter:'S',label:'Signs & symptoms',groups:[{topics:['complaint','breathing','pain','fever']}]},
  {letter:'A',label:'Allergies',groups:[{topics:['allergies']}]},
  {letter:'M',label:'Medications',groups:[
    {label:'Medication name(s)',topics:['meds'],empty:'Medication name not established'},
    {label:'Recent use / reported response',topics:['rescue'],optional:true}
  ],note:status=>status==='Recorded'?'Medication name documented. Check whether there are other medications if needed.':'A report of taking an inhaler does not establish the medication name. Ask which medication and whether there are others.'},
  {letter:'P',label:'Pertinent history',groups:[{topics:['medical','hospital','tube']}]},
  {letter:'L',label:'Last oral intake',groups:[{topics:['food']}]},
  {letter:'E',label:'Events leading up to call',groups:[
    {topics:['trigger','onset']},
    {label:'Prior baseline reported by witness',topics:['baseline'],optional:true}
  ]}
 ],
 opqrst:[
  {letter:'O',label:'Onset',groups:[{topics:['onset']}]},
  {letter:'P',label:'Provocation / palliation',groups:[{label:'Provocation / context',topics:['trigger']},{label:'Palliation / attempted relief',topics:['rescue']}]},
  {letter:'Q',label:'Quality',groups:[{
    topics:['pain','complaint','breathing'],
    accept:e=>historyIntent(e)==='quality'||(isBreathingHistory(e)&&historyIntent(e)==='snapshot'),
    complete:e=>historyIntent(e)==='quality'&&describesQuality(e)
  }],note:'A current symptom description is partial evidence of quality only; ask about the character of the symptom. Do not assign a diagnostic interpretation.'},
  {letter:'R',label:'Region / radiation',groups:[{topics:['pain'],accept:e=>historyIntent(e)!=='quality'}],note:'Related discomfort only; radiation is not separately authored.',partial:true},
  {letter:'S',label:'Severity',groups:[{topics:['breathing','complaint','pain'],accept:e=>historyIntent(e)==='severity'&&describesSeverity(e)}],note:'Descriptive severity only; a numeric rating is not authored.',partial:true},
  {letter:'T',label:'Time / course',groups:[
    {label:'Onset / duration report',topics:['onset']},
    {label:'Reported changes over time',topics:['breathing','complaint'],accept:e=>historyIntent(e)==='course'&&describesCourse(e)}
  ],note:'Current-status replies alone do not establish a change over time.'}
 ]
};
let focusedHistoryMode='all',lastWorksheetReply=null;
// Asynchronous scripted-topic matching may finish after another care action.
// Sort and display by receipt/documentation, keeping the original question time.
const historyReceiptOrder=(a,b)=>(a.documentedAt??a.time)-(b.documentedAt??b.time)||(a.documentedSequence??0)-(b.documentedSequence??0)||a.time-b.time;
function historyReceiptTime(e){return stamp(e.documentedAt??e.time)+((e.documentedAt??e.time)!==e.time?' (asked '+stamp(e.time)+')':'');}
function latestHistoryReply(){return call.events.filter(e=>e.key==='history'&&typeof e.reply==='string').sort(historyReceiptOrder).at(-1);}
function evidenceFor(topic,role){
  const topics=topic==='complaint'?['complaint','breathing']: [topic];
  return call.events.filter(e=>e.key==='history'&&topics.includes(e.topic)&&e.speaker===role&&typeof e.reply==='string').sort(historyReceiptOrder);
}
function worksheetEvidence(group){
  return call.events.filter(e=>e.key==='history'&&group.topics.includes(e.topic)&&['Patient','Friend'].includes(e.speaker)&&typeof e.reply==='string'&&e.reply.trim()&&(!group.accept||group.accept(e))).sort(historyReceiptOrder);
}
function worksheetStatus(field){
  const captured=field.groups.map(group=>({group,entries:worksheetEvidence(group)}));
  if(!captured.some(({entries})=>entries.length))return 'Unknown';
  if(field.partial||captured.some(({group,entries})=>(!group.optional&&!entries.length)||(group.complete&&entries.length&&!entries.some(group.complete))))return 'Partial';
  return 'Recorded';
}
function worksheetCounts(mode){
  const states=(worksheetFields[mode]||[]).map(worksheetStatus);
  return {recorded:states.filter(state=>state==='Recorded').length,partial:states.filter(state=>state==='Partial').length,total:states.length};
}
function worksheetCount(mode){return worksheetCounts(mode).recorded;}
function worksheetCountLabel(mode){
  const {recorded,partial,total}=worksheetCounts(mode);
  return recorded+'/'+total+' recorded'+(partial?' · '+partial+' partial':'');
}
function renderWorksheetCounts(){
  for(const element of document.querySelectorAll('[data-worksheet-count]')){
    element.textContent=worksheetCountLabel(element.dataset.worksheetCount);
  }
}
function worksheetNote(field){
  if(typeof field.note==='function')return field.note(worksheetStatus(field));
  return field.note;
}
function renderWorksheetGroup(card,group){
  const body=item(card,'div','');body.className='worksheet-group';
  if(group.label)item(body,'strong',group.label);
  const entries=worksheetEvidence(group);
  if(!entries.length){item(body,'p',group.empty||'Not established').className='worksheet-empty';return;}
  // Keep the most recent actual reply for each related fact/source, retaining
  // earlier different replies for inspection. No inferred severity or timing.
  const latest=new Map();
  for(const entry of entries)latest.set(entry.topic+'|'+entry.speaker,entry);
  const current=[...latest.values()].sort(historyReceiptOrder);
  // Keep repeats in the original conversation transcript but do not duplicate
  // the same evidence in the worksheet or its earlier-reply drawer. Distinct
  // sources are kept independently, and later actual changes are preserved.
  const replyKey=e=>e.speaker+'|'+e.reply.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const byReply=new Map();
  for(const entry of current)byReply.set(replyKey(entry),entry);
  for(const entry of [...byReply.values()].sort(historyReceiptOrder)){
    item(body,'p',entry.reply);
    item(body,'small',historyReceiptTime(entry)+' • '+entry.speaker).className='worksheet-source';
  }
  const earlier=new Map();
  for(const entry of entries)if(!byReply.has(replyKey(entry)))earlier.set(replyKey(entry),entry);
  const older=[...earlier.values()].sort(historyReceiptOrder);
  if(older.length){const history=item(body,'details','');item(history,'summary','Earlier replies ('+older.length+')');for(const entry of older)item(history,'p',historyReceiptTime(entry)+' • '+entry.speaker+': '+entry.reply);}
}
function renderWorksheet(zone,mode){
  item(zone,'h3',focusedHistory[mode].title);
  item(zone,'p','Ask in any order, here or in Talk. Only recorded patient or witness replies fill the worksheet.').className='worksheet-intro';
  const progress=item(zone,'div','');progress.className='worksheet-progress';
  const {recorded,partial,total}=worksheetCounts(mode);
  const unknown=total-recorded-partial;
  item(progress,'strong',recorded+' of '+total+' recorded · '+partial+' partial · '+unknown+' unknown');
  const bar=item(progress,'progress','');bar.max=total;bar.value=recorded;bar.setAttribute('aria-label','Fully recorded history fields');
  const cards=item(zone,'div','');cards.className='worksheet-cards';
  for(const field of worksheetFields[mode]){
    const status=worksheetStatus(field);
    const card=item(cards,'article','');card.className='worksheet-card';card.dataset.historyField=field.letter;card.dataset.recorded=String(status==='Recorded');card.dataset.worksheetStatus=status.toLowerCase();
    card.dataset.recent=String(field.groups.some(group=>worksheetEvidence(group).some(e=>(e.documentedAt??e.time)===call.time)));
    const heading=item(card,'header','');item(heading,'span',field.letter).className='worksheet-letter';item(heading,'h4',field.label);
    item(heading,'span',status).className='worksheet-state';
    for(const group of field.groups)renderWorksheetGroup(card,group);
    const note=worksheetNote(field);if(note)item(card,'small',note).className='worksheet-note';
  }
}
function setFocusedHistory(mode){
  if(mode!==focusedHistoryMode){const ideas=byId('focusHistoryGuide').querySelector('.history-ideas');if(ideas)ideas.open=false;}
  focusedHistoryMode=Object.hasOwn(focusedHistory,mode)?mode:'all';
  // Place dedicated forms at the top of the communication view. Other notes
  // retain their previous optional location.
  const dedicated=Object.hasOwn(worksheetFields,focusedHistoryMode),zone=byId('focusHistoryGuide');
  const container=byId(dedicated?'historyWorksheet':'focusHistoryTools');
  if(zone.parentNode!==container)container.append(zone);
  byId('historyWorksheet').hidden=!dedicated;byId('historyQuickTabs').hidden=!dedicated;byId('focusHistoryTools').hidden=dedicated||focusedHistoryMode==='all';
  byId('interview').classList.toggle('worksheet-mode',dedicated);
  byId('talkTitle').textContent=dedicated?focusedHistoryMode.toUpperCase()+' history':'Talk';
  lastWorksheetReply=latestHistoryReply()||null;
  byId('talkScroll').scrollTop=0;
  renderFocusedHistory();if(typeof syncModalDocks==='function')syncModalDocks();
}
function renderFocusedHistory(){
  const zone=byId('focusHistoryGuide');
  if(!zone)return;
  const locked=Boolean(call.stopped||call.bvm||call.finished);
  byId('openFocusedAssessment').disabled=locked;
  for(const button of document.querySelectorAll('[data-history-open]'))button.disabled=locked;
  for(const button of byId('interview').querySelectorAll('[data-history-mode]'))button.setAttribute('aria-pressed',String(button.dataset.historyMode===focusedHistoryMode));
  renderWorksheetCounts();
  const mode=focusedHistory[focusedHistoryMode],dedicated=Object.hasOwn(worksheetFields,focusedHistoryMode);
  zone.hidden=!mode;byId('suggestions').parentElement.hidden=Boolean(mode)||locked;byId('suggestions').hidden=Boolean(mode)||locked;
  const latestReply=latestHistoryReply();
  const replyBox=byId('historyLatestReply');replyBox.hidden=!(dedicated&&latestReply);
  if(dedicated&&latestReply)replyBox.textContent='Latest reply · '+historyReceiptTime(latestReply)+' • '+latestReply.speaker+': '+latestReply.reply;
  if(!mode)return;
  const wasOpen=Boolean(zone.querySelector('.history-ideas')?.open);
  zone.replaceChildren();
  if(dedicated){
    renderWorksheet(zone,focusedHistoryMode);
    if(latestReply&&latestReply!==lastWorksheetReply){
      lastWorksheetReply=latestReply;
      const activeMode=focusedHistoryMode;
      const field=worksheetFields[activeMode].find(row=>row.groups.some(group=>worksheetEvidence(group).includes(latestReply)));
      if(field&&byId('interview').open)requestAnimationFrame(()=>{
        if(focusedHistoryMode===activeMode&&byId('interview').open)zone.querySelector('[data-history-field='+field.letter+']')?.scrollIntoView({block:'nearest'});
      });
    }
  }
  else {
    item(zone,'h3',mode.title);
    const documented=mode.fields.flatMap(([label,topic,role])=>{const last=evidenceFor(topic,role).at(-1);return last?[{label,last}]:[];});
    if(!documented.length)item(zone,'p','No related replies recorded yet. Talk to the patient in your own words.').className='muted';
    for(const {label,last} of documented){const row=item(zone,'div','');row.className='focus-history-row';item(row,'strong',label);item(row,'small',historyReceiptTime(last)+' • '+last.speaker+': '+last.reply).className='focus-evidence';}
  }
  const ideas=item(zone,'details','');ideas.className='history-ideas';ideas.open=wasOpen;item(ideas,'summary','Optional question ideas');
  for(const [label,topic,role,question,note] of mode.fields){
    const card=item(ideas,'div','');card.className='focus-history-row';item(card,'strong',label);
    if(note)item(card,'small',note).className='muted';
    const previous=dedicated?worksheetEvidence({topics:topic==='complaint'?['complaint','breathing']:[topic]}).at(-1):evidenceFor(topic,role).at(-1);
    const button=item(card,'button',(previous?'Ask again':'Draft for '+role.toLowerCase())+': '+question);
    if(previous)item(card,'small','Already recorded at '+historyReceiptTime(previous)+' • '+previous.speaker+'; repeat only if you want a fresh answer.').className='muted';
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
  if(!byId('interview').open){const previous=speaker;openInterview();if(previous!=='Patient'&&!(previous==='Friend'&&call.started.transport))chooseSpeaker(previous);}
  setFocusedHistory(mode);if(!Object.hasOwn(worksheetFields,mode)){byId('talkExtras').open=true;byId('focusHistoryTools').open=true;}
  // Do not pop up the phone keyboard merely from opening a worksheet.
  if(!matchMedia('(max-width:739px)').matches)byId('question').focus({preventScroll:true});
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
    if(Object.hasOwn(worksheetFields,key)){for(const field of worksheetFields[key]){const section=item(details,'article','');section.className='focus-history-row';item(section,'h4',field.letter+' • '+field.label+' — '+worksheetStatus(field));for(const group of field.groups)renderWorksheetGroup(section,group);const note=worksheetNote(field);if(note)item(section,'small',note);}continue;}
    for(const [label,topic,role,,note] of mode.fields){
      const last=evidenceFor(topic,role).at(-1);
      item(details,'p',label+': '+(last?historyReceiptTime(last)+' • '+role+' • '+last.reply:'No related reply recorded.')+(note?' '+note:''));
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
  stopViewing();byId('focusAssessment').dataset.direct='false';byId('focusAssessment').dataset.fromPhoto='false';byId('focusTitle').textContent='Focused assessments';byId('focusStrokePanel').hidden=true;byId('focusMentalPanel').hidden=true;byId('focusAssessment').showModal();
};
byId('closeFocusedAssessment').onclick=()=>byId('focusAssessment').close();
byId('showStrokeExam').onclick=()=>{byId('focusAssessment').dataset.direct=String(fieldMode()==='independent'||byId('focusAssessment').dataset.fromPhoto==='true');byId('focusTitle').textContent='Stroke screen';byId('focusMentalPanel').hidden=true;byId('focusStrokePanel').hidden=false;renderStrokeScreen();};
byId('showMentalExam').onclick=()=>{byId('focusAssessment').dataset.direct=String(fieldMode()==='independent'||byId('focusAssessment').dataset.fromPhoto==='true');byId('focusTitle').textContent='Mental status';byId('focusStrokePanel').hidden=true;byId('focusMentalPanel').hidden=false;renderMentalScreen();};
for(const button of document.querySelectorAll('[data-open-history]'))button.onclick=()=>openFocusedHistory(button.dataset.openHistory);
for(const button of byId('interview').querySelectorAll('[data-history-mode]'))button.onclick=()=>setFocusedHistory(button.dataset.historyMode);
for(const button of document.querySelectorAll('[data-history-open]'))button.onclick=()=>openFocusedHistory(button.dataset.historyOpen);
byId('interview').querySelector('.people').addEventListener('click',()=>renderFocusedHistory());
byId('interview').addEventListener('close',()=>setFocusedHistory('all'));
