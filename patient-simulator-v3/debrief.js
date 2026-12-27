'use strict';

// Each objective counts once, including completed partner work. Never send
// typed text, names, recorded audio, or raw events to the review endpoint.
// Evaluation-only snapshots; never imply a measured value from the model.
const reportVitals=[['rr','Respiratory rate'],['pulse','Pulse'],['spo2','SpO₂'],['bp','Blood pressure']];
function recordedTrend(){
  const rows=observedFindings(call.events);
  return reportVitals.map(([key,label])=>{const found=rows.filter(r=>r.key===key);return {label,first:found[0],last:found.length>1?found.at(-1):null};});
}
function renderCallOutcome(){
  const arrived=Boolean(call.trip && call.time>=call.trip.due);
  const disposition=call.handoffComplete?'Transferred to ED':arrived?'Arrived • transfer incomplete':call.trip?'Ended before arrival':'Ended before transport';
  const status=byId('outcomeStatus');status.replaceChildren();
  item(status,'span',disposition);item(status,'span','+'+stamp(call.time)+' elapsed');
  const stages=byId('outcomeStages');stages.replaceChildren();
  const add=(label,snapshot)=>{const card=item(stages,'article','');item(card,'h3',label);if(!snapshot){item(card,'p','Not reached');return;}item(card,'strong',snapshot.stage);item(card,'p','+'+stamp(snapshot.time)+' • simulated reference, not measured');item(card,'p',snapshot.appearance);};
  add('Patient contact',call.reportContact);
  add(arrived&&call.reportArrival?'First arrival update':arrived?'Attempt ended at ED':'Attempt ended',arrived&&call.reportArrival?call.reportArrival:{time:call.time,...condition(call)});
  const zone=byId('measuredTrend');zone.replaceChildren();
  for(const row of recordedTrend()){
    const card=item(zone,'div','');card.className='eval-vital';item(card,'h4',row.label);
    if(!row.first){item(card,'p','Not recorded');continue;}
    const line=item(card,'p','First • '+row.first.value);item(line,'small','  +'+stamp(row.first.time)+' · '+row.first.source).className='recorded-trend';
    if(row.last){const last=item(card,'p','Last • '+row.last.value);item(last,'small','  +'+stamp(row.last.time)+' · '+row.last.source).className='recorded-trend';}
    else item(card,'small','No repeat reading recorded.').className='recorded-trend';
  }
}
function renderDecisionQuality(checks){
  const result=buildDecisionQuality({events:call.events,readings:observedFindings(call.events),assignments:call.assignments,contact:call.reportContact,ended:call.time,trip:call.trip,transferred:call.handoffComplete,checks,reportReviews:recordedReportReview()});
  const root=byId('decisionQualityRows');root.replaceChildren();
  byId('decisionQualitySummary').textContent=result.gaps?result.gaps+' evidence gap'+(result.gaps===1?'':'s')+' to review. Objective completion is a separate measure.':'No missing evidence flagged by these checks. Review timing, observations and decisions before judging performance.';
  const coverage=result.coverage,recorded=coverage.filter(r=>r.time!==null).length;
  const overview=byId('decisionSummaryCards');overview.replaceChildren();
  for(const [value,label] of [[recorded+' / '+coverage.length,'Assessment coverage'],[stamp(result.equipmentSeconds),'Setup attempt time'],[stamp(result.waitSeconds),'Explicit wait time']]){
    const card=item(overview,'article','');item(card,'strong',value);item(card,'small',label);
  }
  byId('decisionAssessmentCount').textContent=' • '+(coverage.length-recorded)+' not recorded';
  const coverageList=byId('decisionAssessmentList');coverageList.replaceChildren();
  for(const check of coverage){const card=item(coverageList,'div','');card.className='decision-assessment';card.dataset.recorded=String(check.time!==null);item(card,'strong',check.label);item(card,'small',check.time===null?'Not recorded • review relevance':stamp(check.time)+' • Recorded');}
  const timeList=byId('decisionTimeList');timeList.replaceChildren();
  const moments=[...result.equipmentAttempts.map(e=>({...e,type:'setup'})),...result.deliberateWaits.map(e=>({...e,type:'wait'})),...result.transitMonitoring.map(e=>({...e,type:'monitor'}))].sort((a,b)=>a.time-b.time);
  if(result.transitMonitoring.length)item(timeList,'p','Transit monitoring time: '+stamp(result.transitMonitorSeconds)+' (separate from explicit waits).');
  if(!moments.length)item(timeList,'p','No setup attempts, explicit waits or transit monitoring intervals recorded.');
  for(const e of moments){
    const card=item(timeList,'article','');
    item(card,'strong',e.type==='setup'?e.name:e.label);
    item(card,'p',stamp(e.start)+' → '+stamp(e.time)+' • '+e.elapsed+'s').className='decision-time-label';
    if(e.type==='setup'){
      item(card,'p','Reason: '+e.reason+'. '+(e.completed?'Setup attempt recorded.':'Interrupted setup attempt.')+' No equipment or medication administered.');
      item(card,'p',e.known.length?'Documented information available at setup: '+e.known.map(r=>r.label+': '+r.value+' ('+documentedFindingTime(r)+')').join(' • ')+'.':'No documented findings available at setup.');
      if(e.contextNote)item(card,'p',e.contextNote);
      if(e.priorStage&&e.afterStage)item(card,'p','Simulated condition across the interval: '+e.priorStage+' → '+e.afterStage+'. This is a model snapshot, not a measured finding or a claimed treatment effect.');
    }else if(e.type==='monitor')item(card,'p','Transit monitoring • '+(e.reason||'interval ended')+'. Normal travel and observation time; no wait penalty.');
    else item(card,'p','Review whether this wait was warranted; waiting is not automatically an error.');
  }
  byId('decisionTimeReview').open=result.equipmentAttempts.length>0;
  for(const row of result.rows){
    const card=item(root,'article','');card.dataset.quality=row.status;card.dataset.domain=row.key;
    const head=item(card,'div','');head.className='decision-quality-heading';item(head,'h3',row.title);
    item(head,'span',({gap:'Evidence gap',review:'Review decision',recorded:'Evidence recorded',unobserved:'Not evaluated'})[row.status]).className='quality-status';
    item(card,'p',row.evidence).className='quality-evidence';
    item(card,'p',row.feedback);
  }
  return result;
}
function renderCoachSummary(strengths,improvements,question,review,practice){
  const target=byId('coachText');target.replaceChildren();
  const grid=item(target,'div','');grid.className='eval-coach-grid';
  const card=(title,lines,empty)=>{const box=item(grid,'article','');item(box,'h3',title);if(lines.length){const ul=item(box,'ul','');for(const line of lines)item(ul,'li',line);}else item(box,'p',empty);};
  card('What went well • recorded actions',strengths,'No scored objectives recorded yet. Start with the opening assessment.');
  card('Priority improvements',improvements,'Review the recorded decision sequence.');
  if(review){item(target,'h3','Decision to reconsider');item(target,'p',review);}
  if(practice){item(target,'h3','Next practice task');item(target,'p',practice);}
  item(target,'h3','Reflection question');item(target,'p',question);
}
function renderPrintSummary(objectives,score,credit,quality){
  const box=byId('printSummary');box.replaceChildren();
  item(box,'h1','Medic 2 | Field training evaluation');
  item(box,'p','Fictional adult breathing difficulty • '+(call.reactiveVariant?'Instructor lab '+call.reactiveVariant+' (experimental)':'Standard scenario')+' • '+stamp(call.time)+' simulated elapsed');
  item(box,'p',(call.handoffComplete?'Care transferred at ED':call.trip&&call.time>=call.trip.due?'Arrived, transfer incomplete':call.trip?'Ended before arrival':'Ended before transport')+' • Objective completion: '+score+'% ('+credit+'/'+objectives.length+')');
  item(box,'small','Completion only, not a clinical competency or certification score. No real patient information or original report text included.');
  item(box,'h2','Recorded vital trends');
  const table=item(box,'table',''),head=item(item(table,'thead',''),'tr','');
  for(const col of ['Finding','First recorded','Last recorded'])item(head,'th',col);
  const body=item(table,'tbody','');
  const value=r=>r.value+' (+'+stamp(r.time)+' · '+r.source+')';
  for(const r of recordedTrend()){const tr=item(body,'tr','');for(const v of [r.label,r.first?value(r.first):'Not recorded',r.last?value(r.last):r.first?'Not repeated':'Not recorded'])item(tr,'td',v);}
  const cols=item(box,'div','');cols.className='print-columns';
  const left=item(cols,'div',''),right=item(cols,'div','');
  item(left,'h2','Recorded objectives');const done=item(left,'ul','');for(const o of objectives.filter(o=>o.event))item(done,'li',stamp(o.event.time)+' · '+o.label+(o.event.partner?' (partner)':''));
  if(!done.children.length)item(done,'li','None recorded.');
  item(right,'h2','Objectives not recorded');const missing=item(right,'ul','');for(const o of objectives.filter(o=>!o.event))item(missing,'li',o.label);
  if(!missing.children.length)item(missing,'li','All completion objectives recorded.');
  item(box,'h2','Communication & next practice');
  item(box,'p','Radio reports: '+(call.trip?.reports.length||0)+' • Bedside transfer: '+(call.handoffComplete?'Recorded':'Not completed')+(quality.mismatchCount?' • '+quality.mismatchCount+' report statement'+(quality.mismatchCount===1?'':'s')+' to verify against evidence':' • Report accuracy requires review'));
  if(quality.equipmentAttempts.length||quality.deliberateWaits.length||quality.transitMonitoring.length){item(box,'p','Recorded intended setup time: '+stamp(quality.equipmentSeconds)+' • Explicit wait time: '+stamp(quality.waitSeconds)+' • Transit monitoring time: '+stamp(quality.transitMonitorSeconds)+'. No unmodeled patient treatment credited.');}
  const priority=quality.priorities[0];
  item(box,'p',credit===objectives.length&&priority?'Decision to review: '+priority.title+' — '+priority.feedback.slice(0,190):byId('practiceTip').textContent);
  const ai=item(box,'p','');ai.id='printAiPriority';ai.hidden=true;
  item(box,'h2','Practice notes');item(box,'p','Name / date: _________________________');
  item(box,'div','').className='print-notes';
  item(box,'small','Training simulation • not for patient care or certification.');
}
function gradeAttempt(checks) {
  const trip = call.trip;
  const arrived = trip && call.time >= trip.due;
  const objectives = checks.map(([label,event,hint])=>({label,event,hint}));
  objectives.push(
    {label:'Radio report',event:trip?.reports[0],hint:'Practice a radio report during transport.'},
    {label:'Hospital arrival',event:arrived && {time:trip.due},hint:'Continue the simulation through arrival.'},
    {label:'Bedside report entered',event:arrived && call.handoffComplete && {time:call.time},
      hint:'Enter a bedside report and transfer care at the ED.'}
  );
  if (condition(call).failing || call.bvm) {
    objectives.push({label:'Completed assisted breath with chest rise',
      event:call.events.find(e=>e.bvmOxygen !== undefined && e.supported),
      hint:'Review the bag-mask station and recorded chest rise.'});
  }
  const credit = objectives.filter(o=>o.event).length;
  const score = Math.round(100*credit/objectives.length);
  byId('grade').textContent = score+'%';
  byId('gradeCount').textContent = credit+' of '+objectives.length+' objectives recorded';
  byId('scoreBar').value = score;
  const groups = [['Assessment & history',[0,1,2,3]],['Clinical decisions & escalation',[5]],['Treatment',[4,6]],['Reassessment',[8]],['Communication',[9,11]],['Transport',[7,10]],['Ventilation',[12]]];
  for (const [label,indices] of groups) {
    const group = indices.map(i=>objectives[i]).filter(Boolean);
    if (!group.length) continue;
    const row = item(byId('breakdown'),'div','');
    item(row,'span',label);
    item(row,'strong',group.filter(o=>o.event).length+' / '+group.length);
  }
  for (const {label,event,hint} of objectives.slice(checks.length)) {
    item(byId('feedback'),'li',event ? stamp(event.time)+' • '+label : 'Review • '+label+'. '+hint);
  }
  const missing = objectives.filter(o=>!o.event);
  const quality=renderDecisionQuality(checks);
  const quick=byId('quickDebriefRows');quick.replaceChildren();
  byId('quickDebriefNote').textContent='Your objective count is separate from decision quality. Review the evidence before interpreting the score.';
  // Lead with actual student actions, including a specific change or recheck when available.
  const leading=[...quality.priorities];
  const communication=quality.mismatchCount?quality.rows.find(row=>row.key==='communication'):null;
  if(communication&&!leading.includes(communication)){const gapCount=leading.filter(row=>row.status==='gap').length;if(gapCount<3)leading.splice(gapCount,0,communication);}
  const lung=quality.rows.find(row=>row.key==='lung-evidence');
  if(lung&&!leading.includes(lung)){const gapCount=leading.filter(row=>row.status==='gap').length;if(gapCount<3)leading.splice(Math.min(2,Math.max(gapCount,1)),0,lung);}
  const oneStep={priority:'Review the order and timing of your initial assessment and care.',response:'Compare your repeat breathing findings and respiratory vital signs; record your impression.',change:'Revisit the patient observations around this change.', 'lung-evidence':'Compare the learner finding with the simulated air-entry and wheeze reference.',communication:quality.mismatchCount?'Open Communication to verify the flagged statements against their sources.':'Practice communicating the findings, interventions and response you actually documented.',verification:'Review unresolved settings and authorization with your instructor.',equipment:'Review whether this setup choice was useful and justified the time.',waiting:'Review why you waited and what was happening during each interval.',measurement:'Compare your measurement with the simulated reference.',crew:'Review concurrent crew work and decision timing.'};
  for(const row of leading.slice(0,3)){const card=item(quick,'article','');card.dataset.reviewGap=String(row.status==='gap');item(card,'h3',row.title);item(card,'small',row.evidence.length>180?row.evidence.slice(0,177)+'…':row.evidence);item(card,'p',oneStep[row.key]||row.feedback);}
  if(!quick.children.length){const card=item(quick,'article','');item(card,'h3','Review your documented call');item(card,'p','Compare your actual actions to the case findings, and discuss your decisions with an instructor.');}
  // Keep the long detail available without loading it all into a phone-sized overview.
  byId('decisionFullEvidence').open=innerWidth>=740;
  for(const section of document.querySelectorAll('.deep-review'))section.open=innerWidth>=740;

  byId('practiceTip').textContent = missing.length
    ? 'Practice next • '+(objectives[12] && !objectives[12].event ? objectives[12] : missing[0]).hint
    : 'All objectives recorded. Review the sequence and timing of your actions.';
  const evidence = {
    elapsed:call.time,
    times:objectives.map(o=>o.event ? o.event.time : null),
    partner:objectives.flatMap((o,i)=>o.event?.partner ? [i] : []),
    changes:['strained','tired','slumped','easing','calmer'].map(pose=>call.events.find(e=>e.pose===pose)?.time ?? null),
    attempts:call.bvm?.attempts || 0,
    effective:call.bvm?.effective || 0
  };
  const status = byId('coachStatus');
  // The scorecard is always available, even before an optional AI request.
  const localDone=objectives.filter(o=>o.event).sort((a,b)=>a.event.time-b.event.time);
  const localMissing=objectives.filter(o=>!o.event);
  const strengths=localDone.slice(0,3).map(o=>stamp(o.event.time)+' • '+o.label+(o.event.partner?' (partner)':'')+' recorded.');
  const improvements=localMissing.slice(0,3).map(o=>o===objectives[1]?o.label+' — combined objective not completed. '+o.hint:o.label+' not recorded. '+o.hint);
  for(const row of quality.priorities){if(improvements.length>=3)break;improvements.push(row.title+' — '+row.feedback);}
  if(!improvements.length)improvements.push('Review the sequence and timing; completion does not establish correctness.');
  renderCoachSummary(strengths,improvements,'Choose one decision in the replay. What did you know then, and what would you check on a repeat attempt?',quality.priorities[0]?.evidence,quality.priorities[0]?.feedback);
  renderPrintSummary(objectives,score,credit,quality);
  byId('decisionQualityTitle').addEventListener('click',()=>{byId('decisionFullEvidence').open=true;});
  for(const link of document.querySelectorAll('.eval-nav a'))link.addEventListener('click',()=>{if(link.hash==='#decisionQuality')byId('decisionFullEvidence').open=true;});
  const retry=byId('retryCoach');
  status.textContent='Local evaluation ready. No AI request has been sent.';
  retry.hidden=false;retry.textContent='Request AI coaching';
  async function requestCoach(){
    if(retry.disabled)return;
    retry.disabled=true;status.textContent='Reviewing your simulated call…';
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
    try{
      const response=await fetch('/.netlify/functions/field-call-review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(evidence),signal:controller.signal});
      if(!response.ok)throw Error();
      const result=await response.json();
      const valid=v=>typeof v==='string'&&v.trim()&&v.length<=450;
      const strong=Array.isArray(result.strengths)?result.strengths:(valid(result.strength)?[result.strength]:[]);
      const improve=Array.isArray(result.improvements)?result.improvements:(valid(result.improvement)?[result.improvement]:[]);
      if(strong.length>3||improve.length>3||![result.review,result.practice,result.question,...strong,...improve].every(valid))throw Error();
      renderCoachSummary(strong.length?strong:strengths,improve.length?improve:improvements,result.question,result.review,result.practice);
      const printAI=byId('printAiPriority');printAI.hidden=false;printAI.textContent='AI-prioritized discussion: '+(improve[0]||result.practice).slice(0,210);
      status.textContent='AI coaching can be wrong; verify against the timeline. Your objective completion score is unchanged.';
      retry.textContent='Review again';
    }catch{
      status.textContent='AI review unavailable. Local feedback, your score and recorded actions are still available.';
      retry.textContent='Retry AI review';
    }finally{clearTimeout(timer);retry.disabled=false;}
  }
  retry.onclick=requestCoach;
}

// Evidence-led instructor review. No algorithm declares clinical competence;
// the existing completion score and privacy-preserving AI endpoint are intact.
function decisionReview(checks){
  const events=call.events;
  const time=e=>e?stamp(e.time):'Not recorded';
  const objective=i=>checks[i]?.[1];
  const firstCare=events.find(e=>['oxygen','bronchodilator','als','transport'].includes(e.key));
  const firstSurvey=objective(0);
  const treatmentAt=Math.max(call.started.oxygen??-1,call.started.bronchodilator??-1);
  const evidence=treatmentAt>=0?responseEvidence(events,treatmentAt):null;
  const after=evidence?[...new Set([...evidence.breathing,...evidence.vitals].map(r=>r.time))]:[];
  if(evidence?.full&&!after.includes(evidence.full.time))after.push(evidence.full.time);for(const event of events.filter(e=>e.bvmRecheck))if(!after.includes(event.time))after.push(event.time);
  const readings=observedFindings(events);
  const studentMeasures=events.filter(e=>e.measurement||e.examId==='respirations'||(e.key==='radial'&&Number.isFinite(e.estimate)));
  const rows=[
    ['Assessment & history', 'First contact '+stamp(contactTime??0)+' • ABC '+time(objective(0))+' • '+baselineVitalDescription(readings,Math.min(call.started.oxygen??Infinity,call.started.bronchodilator??Infinity))+' • Lung assessment '+time(objective(2))+' • History and prior inhaler use '+time(objective(3)), 'Did the learner identify immediate threats and gather information without delaying care?'],
    ['Care decisions & timing','First recorded care or escalation '+time(firstCare)+' • Oxygen '+time(objective(4))+' • ALS '+time(objective(5))+' • Medication '+time(objective(6)), 'Review appropriateness, sequencing and local authorization with the instructor.'],
    ['Reassessment & patient change',after.length?'Repeat checks: '+after.sort((a,b)=>a-b).map(stamp).join(', ')+' • Reassessment after latest treatment: '+time(objective(8)):'No repeat assessment recorded.', 'Did the learner recognize changes in breathing effort and recorded findings?'],
    ['Measurement technique',studentMeasures.length?studentMeasures.length+' student measurements recorded; '+readings.length+' observed chart findings. Compare your entries with the simulated findings below.':'No student measurement recorded.', 'Review the student-entered readings against the simulated examples and the observation technique.'],
    ['Transport & communication', 'Transport '+time(objective(7))+' • Radio reports '+(call.trip?.reports.length||0)+' • Bedside transfer '+(call.handoffComplete?'Recorded at '+stamp(call.time):'Not completed'), 'Did the learner communicate severity, trend, care and response?']
  ];
  if(call.bvm||condition(call).failing) rows.push(['Ventilation',call.bvm?call.bvm.effective+' effective breaths of '+call.bvm.attempts+' attempts; '+call.bvm.checks+' reassessments.':'Respiratory failure occurred; no completed assisted breath recorded.','Review recognition, setup and technique in the skills lab.']);
  for(const [title,evidence,prompt] of rows){
    const card=item(byId('decisionEvidence'),'article','');item(card,'h3',title);item(card,'p',evidence);item(card,'p',prompt);
    const label=item(card,'label','Instructor judgment (optional, local only)');
    const select=item(label,'select','');for(const option of ['Not reviewed','Meets objective','Needs coaching','Not observed'])item(select,'option',option);
    const note=item(card,'p','Instructor judgment: Not reviewed');note.className='muted';
    select.onchange=()=>note.textContent='Instructor judgment: '+select.value;
  }
}

// Replay evidence from the event prefix only; no hidden readings are exposed
// until the learner has explicitly finished the attempt.
function renderDecisionReplay(){
  const events=call.events,readings=observedFindings(events);
  const container=byId('replayMoments');
  container.replaceChildren();
  const targets=new Map();
  const add=(index,label)=>{if(index>=0&&!targets.has(index))targets.set(index,label);};
  add(events.findIndex(e=>e.key==='primary'||e.fieldPart&&e.examId),'First assessment');
  add(events.findIndex(e=>['oxygen','bronchodilator','als'].includes(e.key)),'First recorded intervention or escalation');
  add(events.findIndex((e,i)=>i>0&&e.stage!==events[i-1].stage&&(e.critical||e.exhausted||e.failing||e.stage==='Improving'||e.stage==='Increasing distress')),'Patient condition changed');
  const treatmentAt=events.filter(e=>e.key==='oxygen'||e.key==='bronchodilator').at(-1)?.time??Infinity;
  add(events.findIndex(e=>e.key==='reassess'||e.bvmRecheck||e.fieldPart&&e.examId&&e.time>treatmentAt),'Repeat assessment');
  add(events.findIndex(e=>e.key==='transport'),'Transport began');
  add(events.findIndex(e=>e.equipmentAttempt),'Unmodeled equipment setup decision');
  add(events.findIndex(e=>e.timeDecision&&!e.observeRide),'Deliberate waiting decision');
  add(events.findIndex(e=>e.timeDecision&&e.observeRide),'Transit monitoring interval');
  if(!targets.size&&events.length)add(0,'First recorded action');
  if(!targets.size){item(container,'p','No actions recorded. Run the opening assessment before reviewing decision points.');return;}
  for(const [index,label] of [...targets.entries()].sort((a,b)=>a[0]-b[0])){
    const event=events[index],card=item(container,'article','');
    const decision=event.equipmentAttempt||event.timeDecision;
    item(card,'h3',(decision?stamp(decision.start)+' → ':'')+stamp(event.time)+' • '+label);
    const action=event.sceneLabel||actions[event.key]?.[0]||'Recorded update';
    item(card,'p','Recorded action: '+action+(event.partner?' • Partner':''));
    // Equipment setup is a decision at the *start* of its elapsed interval.
    // A learner's late interpretation of an earlier observation cannot appear
    // in the facts available at that start (or in an earlier event prefix).
    const cutoff={count:decision?.startCount??index,sequence:decision?.startSequence??Infinity,time:decision?.start??event.time};
    const before=findingsThrough(readings,cutoff),latest=new Map();
    for(const row of before)latest.set(row.key,row);
    item(card,'strong','Information recorded before this decision');
    const earlier=[...latest.values()].sort((a,b)=>b.time-a.time).slice(0,6);
    if(!earlier.length)item(card,'p','No recorded findings were available before this action.');
    else{const list=item(card,'ul','');for(const row of earlier)item(list,'li',documentedFindingTime(row)+' • '+row.label+': '+row.value);}
    const at=readings.filter(row=>row.eventIndex===index&&!row.documentedSequence);
    if(at.length){item(card,'strong','Information obtained at this action');const list=item(card,'ul','');for(const row of at)item(list,'li',row.label+': '+row.value);}
    else item(card,'p','No new recorded reading at this action.');
    const later=readings.filter(row=>!before.includes(row)&&!at.includes(row)).sort(documentationOrder).slice(0,4);
    item(card,'strong','What was documented next');
    if(later.length){const list=item(card,'ul','');for(const row of later)item(list,'li',documentedFindingTime(row)+' • '+row.label+': '+row.value);}
    else item(card,'p','No subsequent findings recorded; consider why.');
    const reference=item(card,'details','');item(reference,'summary','Reveal simulated reference at this time (may include unmeasured values)');
    item(reference,'p',event.stage+' • RR '+event.rr+'/min • Pulse '+event.pulse+'/min • SpO₂ '+event.sat+'%. '+event.appearance+' '+event.sounds+' (model snapshot at action completion).');
    const countReference=manualCountReference(event);
    if(countReference!==null)item(reference,'p',(event.examId==='respirations'?'Respiratory rate':'Pulse')+' count reference: '+countReference+'/min. Student-entered count: '+event.estimate+'/min. The count reference is what the simulation presented during the observation, not the completion snapshot.');
    item(card,'p','Reflect: What did you know at this moment? What would you check or change on a repeat attempt?');
  }
}
function renderModelReview(){
  const active=Boolean(call.reactiveVariant);
  byId('modelReview').hidden=!active;
  byId('instructorRubric').hidden=!active;
  if(!active)return;
  byId('reviewVariant').textContent=call.reactiveVariant;
  const target=byId('modelCourse');target.replaceChildren();
  const table=item(target,'table',''),header=item(item(table,'thead',''),'tr','');
  for(const title of ['Time','Simulated stage','Obstruction index','Fatigue index','Ventilation index','Mental-status index'])item(header,'th',title);
  const body=item(table,'tbody','');
  let last;
  for(const e of [{time:0,...condition(newCall(call.reactiveVariant))},...call.events]){
    if(!e.latent||e.stage===last)continue;last=e.stage;
    const row=item(body,'tr','');for(const v of [stamp(e.time),e.stage,e.latent.obstruction,e.latent.fatigue,e.latent.ventilation,e.latent.mental])item(row,'td',String(v));
  }
  item(target,'p','All indices are dimensionless teaching values (0–100), not clinical thresholds. Review qualitative transitions with your medical director or instructor.');
  // Proposed rubric: the educator, not the model or AI, enters every judgment.
  // Exclude N/A only by human choice; a missing or unreviewed domain is never
  // treated as demonstrated, and no pass threshold is set.
  const domains=[['Assessment & recognition',25],['Care & escalation',25],['Reassessment & deterioration',25],['Crew & transport',15],['Radio & bedside communication',10]];
  const fields=byId('rubricFields');fields.replaceChildren();
  const controls=[];
  for(const [label,weight] of domains){
    const wrapper=item(fields,'label',label+' • '+weight+'%');
    const select=item(wrapper,'select','');select.className='rubric-select';
    for(const [value,text] of [['','Not reviewed'],['1','Demonstrated'],['.5','Needs coaching'],['0','Not observed'],['na','Not applicable (instructor choice)']])item(select,'option',text).value=value;
    controls.push({select,weight});
    select.onchange=updateScore;
  }
  function updateScore(){
    if(controls.some(c=>!c.select.value)){byId('rubricScore').textContent='Not finalized • every domain needs instructor review.';return;}
    const applicable=controls.filter(c=>c.select.value!=='na');
    const possible=applicable.reduce((sum,c)=>sum+c.weight,0);
    if(!possible){byId('rubricScore').textContent='Not scored • no applicable domains.';return;}
    const earned=applicable.reduce((sum,c)=>sum+Number(c.select.value)*c.weight,0);
    byId('rubricScore').textContent='Instructor-assigned practice score: '+Math.round(100*earned/possible)+'% ('+earned+' / '+possible+' applicable points). No pass threshold.';
  }
  updateScore();
}
