'use strict';
// Chart entries are deliberately derived from evidence the learner obtained,
// NEVER from the underlying condition snapshot unless an instrument/partner
// explicitly revealed that specific value. Manual estimates stay as entered.
// Opening a visual/focused observation and saving its interpretation are
// separate actions. Keep the observation timestamp, but use the event boundary
// and a monotonic documentation sequence for retrospective availability.
function markFindingDocumented(event){
  event.documentedAt=call.time;
  event.documentedAfter=call.events.length;
  event.documentedSequence=call.documentationSequence=(call.documentationSequence||0)+1;
}
function findingsThrough(rows,{count=Infinity,sequence=Infinity,time=Infinity}={}){
  return rows.filter(r=>r.time<=time&&(r.documentedAt??r.time)<=time&&
    (r.documentedAfter??0)<=count&&(r.documentedSequence??0)<=sequence);
}
function documentationOrder(a,b){
  return a.documentedAfter-b.documentedAfter||a.documentedSequence-b.documentedSequence||a.eventIndex-b.eventIndex;
}
function documentedFindingTime(row){
  return stamp(row.time)+(Number.isFinite(row.documentedAt)&&row.documentedAt!==row.time?' (recorded '+stamp(row.documentedAt)+')':'');
}
function observedFindings(events) {
  const rows=[];
  let eventIndex=0;
  const add=(e,key,label,value,source=e.partner?'Partner':'Student')=>{
    if (value!==undefined && value!==null && value!=='') rows.push({key,label,value:String(value),time:e.time,source,eventIndex,documentedAt:e.documentedAt??e.time,documentedAfter:e.documentedAfter??eventIndex+1,documentedSequence:e.documentedSequence??0});
  };
  for(const [index,e] of events.entries()) {
    eventIndex=index;
    if(e.key==='history'&&e.speaker==='Patient'&&['name','orientationPlace','orientationTime','orientationEvent'].includes(e.topic)){
      const label=({name:'Orientation • person',orientationPlace:'Orientation • place',orientationTime:'Orientation • time',orientationEvent:'Orientation • event'})[e.topic];
      if(e.topic==='name')add(e,'orientationPerson',label,'Patient stated a name; see Talk transcript.');
      else add(e,e.topic,label,e.reply);
    }
    if(e.key==='primary'||e.key==='reassess') add(e,'survey','Primary survey',findings[e.key](e));
    if(e.key==='monitor'&&e.partner){
      add(e,'spo2','SpO₂',e.sat+'%'); add(e,'pulse','Pulse',e.pulse+'/min');
      add(e,'rr','Respiratory rate',e.rr+'/min'); add(e,'bp','Blood pressure',e.sys+'/'+e.dia+' mmHg');
    } else if(e.key==='monitor'&&e.measurement){
      const match=e.measurement.match(/SpO₂ (\d+)% • Pulse (\d+)\/min/);
      if(match){add(e,'spo2','SpO₂',match[1]+'%');add(e,'pulse','Pulse',match[2]+'/min');}
    }
    if(e.key==='radial'&&Number.isFinite(e.estimate)) add(e,'pulse','Pulse',e.estimate+' /min (manual)'+(e.pulseRhythm?' • '+e.pulseRhythm+' rhythm':''));
    if(e.key==='bp'&&e.measurement) add(e,'bp','Blood pressure',e.measurement.replace(/^Your BP: /,''));
    if(e.key==='glucose'&&e.measurement)add(e,'glucose','Blood glucose',e.measurement.replace(/^Your blood glucose: /,''));
    if(e.key==='bodytemp'&&e.measurement)add(e,'bodytemp','Body temperature',e.measurement.replace(/^Your temperature: /,''));
    if(e.key==='lungs'&&(e.measurement||e.partner)) add(e,'lungs','Lung sounds',e.partner?e.sounds:e.measurement.replace(/^Your lung finding: /,''));
    if(e.key==='capno'&&e.measurement){add(e,'capno','Capnography',e.measurement);const match=e.measurement.match(/RR (\d+)\/min/);if(match)add(e,'rr','Respiratory rate',match[1]+'/min (capnography)');}
    if(e.examId&&e.fieldFindings){
      if(e.fieldFindings.airway)add(e,'airway','Airway',e.fieldFindings.airway);
      if(e.fieldFindings.breathing)add(e,'effort','Breathing effort & rhythm',e.fieldFindings.breathing);
    }else if(e.examId&&e.examText){
      // Manual and instrument measurements share the same canonical chart
      // key. Keep learner-entered text rather than substituting hidden values.
      const linked={'respirations':['rr','Respiratory rate'],'field-airway':['airway','Airway'],'airway':['airway','Airway'],'field-breathing':['effort','Breathing effort'],'effort':['effort','Breathing effort']};
      const [key,label]=linked[e.examId]||[e.examId,e.sceneLabel];
      add(e,key,label,e.examId==='respirations'?e.examText.replace(/^Your respiratory rate • /,''):e.examText);
    }
    if(e.impression&&e.sceneLabel==='Response impression')add(e,'response-impression','Response impression',e.impression);
    if(e.bvmResult) add(e,'bvmRecheck','Assisted-ventilation reassessment',e.bvmResult);
    if(e.bvmProbe){add(e,'spo2','SpO₂',e.sat+'% (probe)');add(e,'pulse','Pulse',e.pulse+'/min (probe)');}
    if(e.finding&&e.sceneLabel) add(e,'scene:'+e.sceneLabel,e.sceneLabel,e.finding);
  }
  return rows.sort((a,b)=>a.time-b.time);
}
function updateFieldChart(){
  if(typeof renderFocusedHistory==='function')renderFocusedHistory();
  const rows=observedFindings(call.events);
  if(typeof renderHomeVitals==='function')renderHomeVitals(rows);
  if(typeof syncHomeActions==='function')syncHomeActions();
  if(typeof renderReportEvidence==='function'&&byId('handoffEvidence').open&&call.trip&&call.time>=call.trip.due&&!call.finished)renderReportEvidence('handoff');
  byId('chartCount').textContent=rows.length+' finding'+(rows.length===1?'':'s');
  const latest=byId('chartLatest'),history=byId('chartLog');
  latest.replaceChildren();history.replaceChildren();
  if(!rows.length){item(latest,'p','No findings recorded. Examine the patient or request a partner report.');return;}
  const groups=new Map();
  for(const row of rows){
    const g=groups.get(row.key)||[];g.push(row);groups.set(row.key,g);
  }
  const pinned=['rr','pulse','spo2','bp','glucose','bodytemp','lungs','capno','survey','bvmRecheck'];
  const rank=key=>pinned.includes(key)?pinned.indexOf(key):pinned.length;
  for(const [,group] of [...groups.entries()].sort((a,b)=>rank(a[0])-rank(b[0]))){
    const next=group.at(-1),prior=group.at(-2),card=item(latest,'div','');card.className='chart-entry';card.dataset.findingKey=next.key;
    item(card,'strong',next.label);item(card,'p',next.value);
    item(card,'small',documentedFindingTime(next)+' • '+next.source);
    if(prior)item(card,'small','Previous '+documentedFindingTime(prior)+' • '+prior.value+' ('+prior.source+')');
  }
  for(const row of rows.slice().reverse()) item(history,'li',documentedFindingTime(row)+' • '+row.source+' • '+row.label+': '+row.value);
}
if(matchMedia('(max-width:1099px)').matches) byId('chartDetails').open=false;
updateFieldChart();
function updateCallPhase(){
  const arrived=Boolean(call.trip&&call.time>=call.trip.due);
  const phase=arrived?'hospital':call.trip?'transport':'contact';
  for(const step of byId('callProgress').querySelectorAll('[data-phase]')){
    if(step.dataset.phase===phase)step.setAttribute('aria-current','step');else step.removeAttribute('aria-current');
  }
  byId('handoffFields').hidden=!arrived;
  byId('finish').hidden=!arrived;
  byId('endIncomplete').hidden=false;
}
updateCallPhase();
