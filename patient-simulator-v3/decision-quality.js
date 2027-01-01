'use strict';
// A local evidence review, not a medical scoring model. Do not introduce
// treatment cutoffs, infer competence, or equate missing documentation with
// omitted care. All intervals refer to recorded simulated action times.
// Report each baseline finding independently while retaining the existing
// combined completion objective. Only documented readings captured before
// oxygen/bronchodilator treatment qualify; a later reading is not a baseline.
function baselineVitalEvidence(readings=[],before=Infinity){
  const first=key=>readings.find(r=>r.key===key&&Number.isFinite(r.time)&&r.time<before);
  return {pulse:first('pulse'),spo2:first('spo2')};
}
function baselineVitalDescription(readings=[],before=Infinity,fmt=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')){
  const baseline=baselineVitalEvidence(readings,before);
  return [['Pulse',baseline.pulse],['SpO₂',baseline.spo2]].map(([label,row])=>label+(row?' recorded '+row.value+' at '+fmt(row.time)+(row.source?' ('+row.source.toLowerCase()+')':''):' not recorded before treatment')).join(' • ')+'.';
}
function buildDecisionQuality({events=[],readings=[],assignments=[],contact=null,ended=0,trip=null,transferred=false,checks=[],reportReviews=[]}={}){
  const rows=[];
  const at=e=>Number.isFinite(e?.time)?e.time:null;
  const fmt=t=>Number.isFinite(t)?String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'):'not recorded';
  const interval=(later,earlier)=>Number.isFinite(later)&&Number.isFinite(earlier)&&later>=earlier?fmt(later-earlier):null;
  const first=key=>events.find(e=>e.key===key);
  const assessment=e=>Boolean(e.examId||e.key==='primary'||e.key==='reassess'||e.key==='lungs'||e.key==='monitor'||e.key==='bp'||e.key==='radial'||e.key==='capno'||e.key==='glucose'||e.key==='bodytemp'||e.bvmRecheck);
  const breathing=e=>Boolean(e.fieldPart==='breathing'&&e.examId||e.fieldFindings?.breathing||e.examId==='respirations'||e.examId==='effort'||e.key==='primary'||e.key==='reassess'||e.key==='lungs'||e.bvmRecheck);
  const measured=new Set(['rr','spo2']);
  const add=(key,title,status,evidence,feedback)=>rows.push({key,title,status,evidence,feedback});
  const firstABC=checks[0]?.[1], firstObserved=events.find(assessment);
  const oxygen=first('oxygen')||events.find(e=>e.bvmOxygen!==undefined&&e.supported);
  const als=first('als'),drug=first('bronchodilator');
  const care=events.find(e=>e===oxygen||e===als||e===drug);
  const firstTreatmentTime=Math.min(at(first('oxygen'))??Infinity,at(drug)??Infinity);
  const baseline=baselineVitalEvidence(readings,firstTreatmentTime);
  const firstSpO2=readings.find(r=>r.key==='spo2');
  const baselineDescription=baselineVitalDescription(readings,firstTreatmentTime,fmt);
  const brief=(label,event)=>label+' '+fmt(at(event));
  const contactAt=at(contact);
  const startEvidence=contactAt===null?'Patient contact not recorded.':[
    'Contact '+fmt(contactAt),brief('first assessment',firstObserved),brief('completed ABC',firstABC),
    brief('ALS request',als),brief('oxygen/support',oxygen),brief('authorized medication',drug)
  ].join(' • ')+'.';
  const gap=interval(at(care),contactAt);
  const startFeedback=care
    ? 'First recorded care/escalation '+(gap?gap+' after contact':'at '+fmt(at(care)))+'. '+baselineDescription+' '+(firstSpO2?'First recorded SpO₂ '+firstSpO2.value+' at '+fmt(firstSpO2.time)+(!baseline.spo2?' (at or after treatment)':'')+'. ':'No recorded SpO₂ in this attempt. ')+'Review what could be assessed or delegated concurrently, without delaying urgent care; the elapsed time is not a protocol cutoff.'
    :'No care or escalation was recorded. '+baselineDescription+' Review the findings and identify what action you would prioritize next.';
  add('priority','Initial recognition & priorities',!care||!firstABC?'gap':'review',startEvidence,startFeedback);
  const treatments=events.filter(e=>e.key==='oxygen'||e.key==='bronchodilator'||(e.bvmOxygen!==undefined&&e.supported));
  // Consolidate multiple assisted breaths into the first supported-breath event
  // when comparing interventions; subsequent ventilation is not repeat dosing.
  const intervention=treatments.filter((e,i)=>e.bvmOxygen===undefined||!treatments.slice(0,i).some(x=>x.bvmOxygen!==undefined)).at(-1);
  if(intervention){
    const t=at(intervention);
    const nextBreathing=events.find(e=>at(e)>t&&breathing(e));
    const nextMeasure=readings.find(r=>r.time>t&&measured.has(r.key));
    const otherMeasure=readings.find(r=>r.time>t&&['pulse','bp'].includes(r.key));
    const nextOxygen=readings.find(r=>r.time>t&&r.key==='spo2');
    const nextResp=readings.find(r=>r.time>t&&r.key==='rr');
    const full=checks[8]?.[1];
    const impression=events.filter(e=>at(e)>t&&e.impression).at(-1);
    const evidence=['Latest recorded intervention '+fmt(t),nextBreathing?'breathing recheck '+fmt(at(nextBreathing))+' ('+interval(at(nextBreathing),t)+' later)':'no breathing recheck recorded',
      nextMeasure?'first repeat vital '+fmt(nextMeasure.time)+' ('+interval(nextMeasure.time,t)+' later)':otherMeasure?'repeat '+otherMeasure.key+' '+otherMeasure.value+' at '+fmt(otherMeasure.time)+'; no repeat respiratory vital recorded':'no repeat vital recorded',
      nextOxygen?'SpO₂ '+nextOxygen.value+' at '+fmt(nextOxygen.time):null,
      nextResp?'RR '+nextResp.value+' at '+fmt(nextResp.time):null,full?'completed reassessment '+fmt(at(full)):null].filter(Boolean).join(' • ')+'.';
    const missing=!nextBreathing||!nextMeasure||!impression;
    const feedback=!nextBreathing||!nextMeasure?'Document both breathing findings and repeat vital measurements after care; one type of observation alone does not reveal the whole response.':!impression?'You recorded repeat observations, but no response impression. Explain whether the patient improved, worsened, or remained unclear and why.':'Your recorded response impression: '+impression.impression+'. Compare the actual intervals and both breathing and oxygenation findings; review continued symptoms, not just the saturation number.';
    add('response','Reassessment after intervention',missing?'gap':'review',evidence,feedback);
  }else add('response','Reassessment after intervention','unobserved','No recorded intervention to compare.','On the next run, document findings before and after the care that is actually performed.');
  // A state change is a simulated snapshot revealed after the attempt. It is
  // not a claimed observation or a timestamp of actual onset.
  const distress=e=>Boolean(e&&(e.critical||e.exhausted||e.failing||e.arrest||e.stage==='Increasing distress'));
  const changed=contactAt===null?null:events.find((e,i)=>at(e)>=contactAt&&distress(e)&&!distress(i?events[i-1]:contact));
  if(changed){
    const i=events.indexOf(changed),next=events.slice(i).find(assessment);
    const advanced=events.slice(i).find(e=>e.key==='als'||e.key==='transport'||e.bvmRecheck||e.bvmOxygen!==undefined&&e.supported);
    add('change','Recognition of changing condition',!next?'gap':'review',
      'First recorded simulated worsening snapshot '+fmt(at(changed))+' (not necessarily recognized then). '+(next?'Next assessment '+fmt(at(next))+' ('+interval(at(next),at(changed))+' later).':'No subsequent assessment documented.')+(advanced?' Next escalation/transport/support event '+fmt(at(advanced))+'.':' No later escalation/transport/support event recorded.'),
      'Use the replay to identify what the student could actually see or measure at that point. Review whether reassessment or escalation was needed; the model snapshot alone does not establish what was noticed.');
  }else if(contactAt!==null){
    add('change','Recognition of changing condition','recorded','No new worsening snapshot was recorded after contact in this attempt.','Review serial findings and the patient’s report. Stable or improving data do not prove every decision was correct.');
  }else add('change','Recognition of changing condition','unobserved','No patient contact recorded.','Continue to patient contact before reviewing recognition.');
  const overlooked=events.filter(e=>e.observeRide&&e.unreviewedViewBeforeMonitor);
  if(overlooked.length)add('monitor-notice','Patient-view update history','recorded',
    overlooked.length+' monitoring interval'+(overlooked.length===1?'':'s')+' began with a patient-view notification still active: '+overlooked.map(e=>fmt(e.timeDecision?.start??e.time)).join(', ')+'.',
    'This is an interface notification record, not a missed assessment or a penalty. Review the actual documented reassessments and the replay if helpful.');
  const lungEntries=events.filter(e=>e.key==='lungs'&&e.measurement&&e.comparison);
  if(lungEntries.length){
    const final=lungEntries.at(-1);
    add('lung-evidence','Compare your lung finding','review',fmt(final.time)+' • '+final.measurement+' • '+final.comparison,
      'Compare the learner finding with the simulated reference, including air entry as well as audible wheeze. Review any disagreement with your instructor.');
  }
  const settings=events.filter(e=>e.plan?.verification);
  if(settings.length)add('verification','Treatment verification record','review',settings.map(e=>fmt(e.time)+' • '+e.plan.label+': '+e.plan.verification.summary).join('; ')+'.',
    'These are recorded intentions, not validated doses or flow rates. Review any unknown settings, allergy history and actual local authorization.');
  const manual=events.map(e=>({event:e,reference:manualCountReference(e)})).filter(({reference})=>reference!==null);
  if(manual.length){
    const evidence=manual.map(({event:e,reference:ref})=>fmt(e.time)+' • '+(e.examId==='respirations'?'RR':'Pulse')+' '+e.estimate+'/min vs simulated '+ref+'/min (difference '+Math.abs(e.estimate-ref)+'); count reference'+(e.key==='radial'?' sampled at start':' sampled for this observation')+'.').join(' ');
    add('measurement','Manual measurement accuracy','review',evidence,'Compare your estimates with the reference. A 30-second respiratory count can differ by one breath/minute because of the sampling interval; discuss technique rather than assigning a pass/fail cutoff.');
  }else add('measurement','Manual measurement accuracy','unobserved','No manual respiratory or pulse count recorded.','Partner/device measurements still count as recorded findings; practice a manual count when appropriate.');
  const firstTask=assignments[0], finished=assignments.filter(t=>t.result).length;
  const assignmentGap=interval(firstTask?.assigned,contactAt);
  const depart=first('transport');
  add('crew','Crew use & transport',!depart?'gap':'review',
    (firstTask?'First task assigned '+fmt(firstTask.assigned)+(assignmentGap?' ('+assignmentGap+' after contact)':'')+'; '+finished+' of '+assignments.length+' completed.':'No partner task assigned.')+' '+brief('Departure',depart)+'.',
    firstTask?'Review whether earlier or different concurrent crew tasks would improve this specific call. '+(depart?'Continue repeat assessments during the trip.':'Transport was not recorded. Review disposition planning.'):'Consider whether delegating an appropriate task could free the lead EMT to assess and care for the patient.');
  const reports=trip?.reports||[];
  const discrepancies=reportReviews.flatMap(r=>(r.discrepancies||[]).map(d=>({title:r.report.title,label:d.label})));
  const mismatchCount=discrepancies.length;
  add('communication','Radio & bedside communication',!reports.length||!transferred?'gap':mismatchCount?'review':'recorded',
    (reports.length?'Radio '+reports.map(r=>fmt(r.time)).join(', '):'No radio report recorded')+' • '+(transferred?'Bedside transfer '+fmt(ended):'Transfer not completed')+'.'+(mismatchCount?' '+mismatchCount+' recorded-evidence discrepanc'+(mismatchCount===1?'y':'ies')+' to verify ('+[...new Set(discrepancies.map(d=>d.title+': '+d.label))].join('; ')+').':''),
    !reports.length||!transferred?'Practice the missing communication step and report only what was actually obtained.'+(mismatchCount?' Also review the flagged discrepancies.':''):mismatchCount?'Open the communication review and compare the flagged statements with their actual sources. Submitting a report earns completion credit; it does not establish report accuracy.':'Compare report timing and contents against the history and vital trends available then. Review omitted or inconsistent information in the communication section; recording a report is not proof of its quality.');
  // Evidence coverage is deliberately separate from the objective grade. Where
  // appropriate, partner and instrument data satisfy the same documentary item.
  const measuredAt=key=>readings.find(r=>r.key===key)?.time;
  const observationAt=predicate=>at(events.find(predicate));
  const coverage=[
    ['ABC assessment',at(firstABC)],
    ['Breathing effort',observationAt(breathing)],
    ['Lung sounds',measuredAt('lungs')],
    ['Respiratory rate',measuredAt('rr')],
    ['Pulse',measuredAt('pulse')],
    ['Oxygen saturation',measuredAt('spo2')],
    ['Blood pressure',measuredAt('bp')],
    ['Mental status / orientation',observationAt(e=>e.focusMentalKey&&e.examId||e.speaker==='Patient'&&['orientationPlace','orientationTime','orientationEvent'].includes(e.topic)&&typeof e.reply==='string')],
    ['History / prior inhaler use',at(checks[3]?.[1])],
    ['Repeat assessment after care',at(checks[8]?.[1])]
  ].map(([label,time])=>({label,time:Number.isFinite(time)?time:null}));
  const equipmentAttempts=events.filter(e=>e.equipmentAttempt).map(e=>{
    const latest=new Map(),attempt=e.equipmentAttempt;
    const available=readings.filter(r=>r.time<=attempt.start&&(r.documentedAt??r.time)<=attempt.start&&
      (r.documentedAfter??0)<=(attempt.startCount??Infinity)&&(r.documentedSequence??0)<=(attempt.startSequence??Infinity));
    for(const r of available)latest.set(r.key,r);
    const known=[...latest.values()].sort((a,b)=>b.time-a.time).slice(0,5);
    const noBleeding=available.find(r=>r.key==='survey'&&/no major external bleeding/i.test(r.value));
    const bleedingKit=/^(Tourniquet|Hemostatic gauze|Pressure dressing)$/.test(e.equipmentAttempt.name);
    return {time:e.time,...e.equipmentAttempt,afterStage:e.stage,known,contextNote:bleedingKit&&noBleeding?'Recorded primary survey noted no major external bleeding. Review the reason for selecting bleeding-control equipment.':''};
  });
  const deliberateWaits=events.filter(e=>e.timeDecision&&!e.observeRide).map(e=>({time:e.time,...e.timeDecision}));
  const transitMonitoring=events.filter(e=>e.timeDecision&&e.observeRide).map(e=>({time:e.time,...e.timeDecision,reason:e.monitorReason}));
  const transitMonitorSeconds=transitMonitoring.reduce((sum,e)=>sum+e.elapsed,0);
  const equipmentSeconds=equipmentAttempts.reduce((sum,e)=>sum+e.elapsed,0);
  const waitSeconds=deliberateWaits.reduce((sum,e)=>sum+e.elapsed,0);
  if(equipmentAttempts.length)add('equipment','Equipment choices to reconsider','review',
    equipmentAttempts.length+' intended setup attempt'+(equipmentAttempts.length===1?'':'s')+' took '+fmt(equipmentSeconds)+' of simulated time. No live treatment effect or objective credit was recorded.',
    'Review the stated reason for each item and what patient information was available. An unmodeled selection is not proof that real use would be inappropriate. Discuss whether the time was justified and what action you would prioritize instead.');
  if(transitMonitoring.length)add('transit-monitoring','Monitoring in transit','recorded',
    transitMonitoring.length+' monitoring interval'+(transitMonitoring.length===1?'':'s')+' took '+fmt(transitMonitorSeconds)+' while traveling.',
    'This is normal travel and observation time, not an avoidable-delay count. Specific care and repeat assessments are evaluated separately.');
  if(deliberateWaits.length)add('waiting','Deliberate waiting decisions','review',
    deliberateWaits.length+' recorded wait'+(deliberateWaits.length===1?'':'s')+' took '+fmt(waitSeconds)+' of simulated time.',
    'Distinguish necessary scene safety staging, waiting for a partner, and observation from potentially avoidable delays. No clinical deadline or automatic penalty is assigned.');
  // Missing evidence first, then review the case-specific timing and sequence.
  const rank=['priority','monitor-notice','change','response','lung-evidence','communication','verification','equipment','waiting','measurement','crew'];
  const priorityRows=rows.filter(r=>r.status==='gap'||r.status==='review');
  const priorities=priorityRows.sort((a,b)=>(a.status==='gap'?0:1)-(b.status==='gap'?0:1)||rank.indexOf(a.key)-rank.indexOf(b.key)).slice(0,3);
  return {rows,priorities,mismatchCount,gaps:rows.filter(r=>r.status==='gap').length,coverage,equipmentAttempts,deliberateWaits,equipmentSeconds,waitSeconds,transitMonitoring,transitMonitorSeconds};
}
// The count reference represents the rate the visual/sound simulation used,
// not an actual learner measurement and not the changing action-end snapshot.
function manualCountReference(event){
  if(!Number.isFinite(event?.estimate))return null;
  const value=event.examId==='respirations'?(event.measurementReference??event.rr):event.key==='radial'?event.sample:null;
  return Number.isFinite(value)?value:null;
}
function trendReference(event,key){
  const ref=manualCountReference(event);
  const relevant=event.examId==='respirations'&&key==='rr'||event.key==='radial'&&key==='pulse';
  return relevant&&ref!==null&&ref!==event[key]?ref+' (count reference; '+event[key]+' at completion)':String(event[key]);
}
if(typeof module!=='undefined'&&module.exports)module.exports={buildDecisionQuality,baselineVitalEvidence,baselineVitalDescription,manualCountReference,trendReference};
