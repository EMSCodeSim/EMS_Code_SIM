'use strict';
// The Home screen is a concise view of the shared chart and completed
// treatment/delegation state. It never reads hidden physiological snapshots
// or writes a second chart, starts a timer, or automatically performs care.
const homeCoreVitals=[
 {key:'rr',label:'RESP',tool:'respirations',name:'Count respirations',units:'/min',pattern:/^\s*(\d+)\s*\/min/},
 {key:'pulse',label:'PULSE',tool:'radial',name:'Count radial pulse',units:'/min',pattern:/^\s*(\d+)\s*\/min/},
 {key:'spo2',label:'SpO₂',tool:'monitor',name:'Apply pulse oximeter',units:'%',pattern:/^\s*(\d+)\s*%/},
 {key:'bp',label:'BP',tool:'bp',name:'Measure manual blood pressure',units:'',pattern:/^\s*(\d+\s*\/\s*\d+)/}
];
function compactHomeReading(row,spec){
 if(!row)return '—';
 const match=row.value.match(spec.pattern);
 return match?match[1].replace(/\s/g,'')+spec.units:row.value;
}
function renderHomeVitals(rows=observedFindings(call.events)){
 const grid=byId('homeVitals');grid.replaceChildren();
 for(const spec of homeCoreVitals){
  // The canonical chart records and timestamps values already obtained;
  // the most recent observation (not a predicted current value) is shown.
  const series=rows.filter(row=>row.key===spec.key),last=series.at(-1),previous=series.at(-2);
  const card=item(grid,'button','');card.type='button';card.className='home-vital';card.dataset.homeVital=spec.key;card.dataset.homeTool=spec.tool;
  card.setAttribute('aria-haspopup','dialog');card.title=spec.name;card.setAttribute('aria-label',spec.name+' · '+(last?compactHomeReading(last,spec)+' at +'+stamp(last.time)+' · '+last.source:'Not recorded'));
  card.onclick=()=>openHomeMeasurement(spec.tool);
  item(card,'small',spec.label).className='home-vital-label';
  const value=item(card,'strong',compactHomeReading(last,spec));if(last)value.title=last.value;
  item(card,'small',last?'+'+stamp(last.time)+' · '+last.source:'Not recorded').className='home-vital-time';
  if(previous){const trend=item(card,'small','Prev '+compactHomeReading(previous,spec));trend.title='Previous recorded value: '+previous.value+' at +'+stamp(previous.time)+' ('+previous.source+')';trend.className='home-vital-previous';}
 }
 const extra=byId('homeOtherVitals');extra.replaceChildren();
 for(const [key,label] of [['glucose','Glucose'],['bodytemp','Temp'],['capno','Capnography']]){
   const r=rows.filter(row=>row.key===key).at(-1);
   if(!r)continue;
   const cell=item(extra,'div','');cell.className='home-extra-vital';item(cell,'strong',label);item(cell,'span',r.value);item(cell,'small','+'+stamp(r.time)+' · '+r.source);
 }
 extra.hidden=!extra.childElementCount;
}
function syncHomeAlerts(){
 const btn=byId('homeMessages'),count=Number(byId('talkBadge').textContent.match(/^\d+/)?.[0]||0);
 btn.hidden=byId('talkBadge').hidden||count===0;
 btn.textContent=count===1?'1 new message · Talk →':count+' new messages · Talk →';
 // It is a shortcut to existing communication only.
 btn.disabled=call.finished||call.stopped||Boolean(call.bvm);
}
function homeCareLocked(){return Boolean(call.finished||call.stopped||call.bvm||byId('careView').hidden||byId('scene').hidden);}
function openHomeMeasurement(key){
 if(homeCareLocked()||byId('action-'+key)?.disabled)return;
 stopViewing();
 if(key==='respirations'){
  // The same manual count and chart are used from the portrait, body map,
  // and Assess. Opening a tool is not a measurement.
  if(!openPhysicalExam())return;
  byId('anatomy').querySelector('[data-zone=chest]').click();
  byId('examButtons').querySelector('[data-exam=respirations]').click();
 }else openMeasurement(key);
}
function syncHomeAssessment(locked){
 for(const button of document.querySelectorAll('[data-home-check]')){
  const key=button.dataset.homeCheck;
  const last=call.events.filter(e=>key==='mental'?e.focusMentalKey&&e.focusInterpretation:fieldObservationRecorded(e,key)).at(-1);
  const draft=key!=='mental'&&fieldPending.has(key);
  button.disabled=locked;button.dataset.recorded=String(Boolean(last));
  const caption=draft?'Resume draft':last?'Recorded +'+stamp(last.documentedAt??last.time):key==='mental'?'Responsiveness':key==='airway'?'Observe +5s':'Inspect +5s';
  button.dataset.draft=String(Boolean(draft));
  button.title=caption;button.setAttribute('aria-label',button.textContent.trim()+' · '+caption);
 }
 for(const button of document.querySelectorAll('[data-home-tool]')){
  const busy=Boolean(byId('action-'+button.dataset.homeTool)?.disabled);
  button.disabled=locked||busy;
  button.title=busy?'Partner working — wait or cancel':homeCoreVitals.find(v=>v.tool===button.dataset.homeTool).name;
 }
}
for(const button of document.querySelectorAll('[data-home-check]'))button.onclick=()=>{
 if(homeCareLocked())return;
 const key=button.dataset.homeCheck;
 if(key==='mental'){
  byId('openFocusedAssessment').click();byId('showMentalExam').click();
  byId('focusMentalPanel').scrollIntoView({block:'start'});
 }else{
  openFieldAssessment();
  byId('fieldAssessment').querySelector('[data-field-part='+key+']')?.click();
 }
};
function syncHomeActions(){
 const locked=homeCareLocked();
 syncHomeAssessment(locked);
 const als=byId('homeALS'),canonical=byId('action-als');
 const requested=Object.hasOwn(call.started,'als'),pending=delegatedKey(call,'als'),active=call.pending?.key==='als';
 als.disabled=locked||canonical.disabled||requested||pending;
 als.textContent=requested?'ALS requested':pending?(active?'ALS • Partner working':'ALS • Partner queued'):'Request ALS';
 als.title=requested?'ALS request recorded at +'+stamp(call.started.als):pending?(active?'Partner is requesting ALS':'Partner will request ALS after the active task'):'Request ALS • +'+actions.als[1]+'s';
 const treated=call.events.some(e=>e.plan);
 byId('homeResponse').hidden=byId('dockResponse').hidden;
 byId('homeEquipment').hidden=!treated;
 byId('homeResponse').disabled=locked||byId('dockResponse').disabled;
 byId('homeEquipment').disabled=locked;
 byId('homeTreatmentEmpty').hidden=treated;
 byId('homeCareActions').hidden=!treated;
 syncHomeAlerts();
}
byId('homeALS').onclick=()=>{if(!byId('homeALS').disabled)byId('action-als').click();};
byId('homeMessages').onclick=()=>{if(!byId('homeMessages').disabled)byId('openTalk').click();};
byId('homeResponse').onclick=()=>{if(!byId('homeResponse').disabled)byId('dockResponse').click();};
byId('homeEquipment').onclick=()=>{if(!byId('homeEquipment').disabled)byId('treatmentCheck').click();};
const homeObserver=new MutationObserver(syncHomeActions);
for(const id of ['talkBadge','dockResponse','action-als','action-monitor','action-radial','action-bp','careView','scene'])homeObserver.observe(byId(id),{attributes:true,attributeFilter:['hidden','disabled'],childList:id==='talkBadge',subtree:id==='talkBadge'});
byId('fieldAssessment').addEventListener('close',()=>syncHomeAssessment(homeCareLocked()));
byId('focusAssessment').addEventListener('close',()=>syncHomeAssessment(homeCareLocked()));
renderHomeVitals();syncHomeActions();
