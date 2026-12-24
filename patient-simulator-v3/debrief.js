'use strict';

// Each objective counts once, including completed partner work. Never send
// typed text, names, recorded audio, or raw events to the review endpoint.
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
      hint:'Review the bag-mask station and the recorded chest rise with your instructor.'});
  }
  const credit = objectives.filter(o=>o.event).length;
  const score = Math.round(100*credit/objectives.length);
  byId('grade').textContent = score+'%';
  byId('gradeCount').textContent = credit+' of '+objectives.length+' objectives recorded';
  byId('scoreBar').value = score;
  const groups = [['Assessment',0,4],['Care and escalation',4,8],['Reassessment',8,9],['Communication and arrival',9,12],['Ventilation',12,13]];
  for (const [label,start,end] of groups) {
    const group = objectives.slice(start,end);
    if (!group.length) continue;
    const row = item(byId('breakdown'),'div','');
    item(row,'span',label);
    item(row,'strong',group.filter(o=>o.event).length+' / '+group.length);
  }
  for (const {label,event,hint} of objectives.slice(checks.length)) {
    item(byId('feedback'),'li',event ? stamp(event.time)+' • '+label : 'Review • '+label+'. '+hint);
  }
  const missing = objectives.filter(o=>!o.event);
  byId('practiceTip').textContent = missing.length
    ? 'Practice next • '+(objectives[12] && !objectives[12].event ? objectives[12] : missing[0]).hint
    : 'All objectives recorded. Review the sequence and timing of your actions with your instructor.';
  const evidence = {
    elapsed:call.time,
    times:objectives.map(o=>o.event ? o.event.time : null),
    partner:objectives.flatMap((o,i)=>o.event?.partner ? [i] : []),
    changes:['strained','tired','slumped','easing','calmer'].map(pose=>call.events.find(e=>e.pose===pose)?.time ?? null),
    attempts:call.bvm?.attempts || 0,
    effective:call.bvm?.effective || 0
  };
  const status = byId('coachStatus');
  // Give useful local feedback immediately and retain it if the AI service
  // is unavailable. Recorded objectives reflect completion, not correctness.
  const localDone=objectives.filter(o=>o.event).sort((a,b)=>a.event.time-b.event.time);
  const localMissing=objectives.filter(o=>!o.event);
  item(byId('coachText'),'strong','Recorded strength');
  item(byId('coachText'),'p',localDone.length?localDone[0].label+' recorded at '+stamp(localDone[0].event.time)+'. Review how it informed later decisions.':'No objectives were recorded yet; practice the initial assessment.');
  item(byId('coachText'),'strong','Local improvement to discuss');
  item(byId('coachText'),'p',localMissing.length?localMissing[0].hint:'Compare the timing of recorded care and reassessment with your instructor.');
  const retry = byId('retryCoach');
  async function requestCoach(){
    retry.hidden = true;
    status.textContent = 'Reviewing your simulated call…';
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),20000);
    try {
      const response = await fetch('/.netlify/functions/field-call-review',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(evidence),signal:controller.signal
      });
      if (!response.ok) throw Error();
      const result = await response.json();
      const rows = [['Your decisions',result.review],...(typeof result.strength==='string'?[['What went well',result.strength]]:[]),...(typeof result.improvement==='string'?[['Priority improvement',result.improvement]]:[]),['Next attempt',result.practice],['Discuss with your instructor',result.question]];
      byId('coachText').replaceChildren();
      if (!rows.every(([,line])=>typeof line==='string' && line.trim() && line.length<=450)) throw Error();
      for (const [title,line] of rows){
        item(byId('coachText'),'strong',title);
        item(byId('coachText'),'p',line);
      }
      status.textContent = 'AI feedback can be wrong. Check it against the timeline with your instructor.';
    } catch {
      status.textContent = 'AI review unavailable. Local feedback, your grade and recorded actions are still available.';
      retry.hidden = false;
    } finally { clearTimeout(timer); }
  }
  retry.onclick = requestCoach;
  requestCoach();
}

// Evidence-led instructor review. No algorithm declares clinical competence;
// the existing completion score and privacy-preserving AI endpoint are intact.
function decisionReview(checks){
  const events=call.events;
  const time=e=>e?stamp(e.time):'Not recorded';
  const objective=i=>checks[i]?.[1];
  const firstCare=events.find(e=>['oxygen','bronchodilator','als','transport'].includes(e.key));
  const after=events.filter(e=>e.key==='reassess'||e.bvmRecheck);
  const readings=observedFindings(events);
  const studentMeasures=events.filter(e=>e.measurement||e.examId==='respirations'||(e.key==='radial'&&Number.isFinite(e.estimate)));
  const rows=[
    ['Assessment & history', 'First contact '+stamp(contactTime??0)+' • ABC '+time(objective(0))+' • Baseline monitoring '+time(objective(1))+' • Lung assessment '+time(objective(2))+' • History and prior inhaler use '+time(objective(3)), 'Did the learner identify immediate threats and gather information without delaying care?'],
    ['Care decisions & timing','First recorded care or escalation '+time(firstCare)+' • Oxygen '+time(objective(4))+' • ALS '+time(objective(5))+' • Medication '+time(objective(6)), 'Review appropriateness, sequencing and local authorization with the instructor.'],
    ['Reassessment & patient change',after.length?'Repeat checks: '+after.map(e=>stamp(e.time)).join(', ')+' • Reassessment after latest treatment: '+time(objective(8)):'No repeat assessment recorded.', 'Did the learner recognize changes in breathing effort and recorded findings?'],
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
  const events=call.events;
  const container=byId('replayMoments');
  container.replaceChildren();
  const targets=new Map();
  const add=(index,label)=>{if(index>=0&&!targets.has(index))targets.set(index,label);};
  add(events.findIndex(e=>e.key==='primary'),'First primary assessment');
  add(events.findIndex(e=>['oxygen','bronchodilator','als'].includes(e.key)),'First recorded intervention or escalation');
  add(events.findIndex((e,i)=>i>0&&e.stage!==events[i-1].stage&&(e.critical||e.exhausted||e.failing||e.stage==='Improving'||e.stage==='Increasing distress')),'Patient condition changed');
  add(events.findIndex(e=>e.key==='reassess'||e.bvmRecheck),'Repeat assessment');
  add(events.findIndex(e=>e.key==='transport'),'Transport began');
  if(!targets.size&&events.length)add(0,'First recorded action');
  if(!targets.size){item(container,'p','No actions recorded. Run the opening assessment before reviewing decision points.');return;}
  for(const [index,label] of [...targets.entries()].sort((a,b)=>a[0]-b[0])){
    const event=events[index],card=item(container,'article','');
    item(card,'h3',stamp(event.time)+' • '+label);
    const action=event.sceneLabel||actions[event.key]?.[0]||'Recorded update';
    item(card,'p','Recorded action: '+action+(event.partner?' • Partner':''));
    const before=observedFindings(events.slice(0,index)),latest=new Map();
    for(const row of before)latest.set(row.key,row);
    item(card,'strong','Information recorded before this decision');
    const earlier=[...latest.values()].sort((a,b)=>b.time-a.time).slice(0,6);
    if(!earlier.length)item(card,'p','No recorded findings were available before this action.');
    else{const list=item(card,'ul','');for(const row of earlier)item(list,'li',stamp(row.time)+' • '+row.label+': '+row.value);}
    const at=observedFindings([event]);
    if(at.length){item(card,'strong','Information obtained at this action');const list=item(card,'ul','');for(const row of at)item(list,'li',row.label+': '+row.value);}
    else item(card,'p','No new recorded reading at this action.');
    const later=observedFindings(events.slice(index+1)).slice(0,4);
    item(card,'strong','What was documented next');
    if(later.length){const list=item(card,'ul','');for(const row of later)item(list,'li',stamp(row.time)+' • '+row.label+': '+row.value);}
    else item(card,'p','No subsequent findings recorded; review why with your instructor.');
    const reference=item(card,'details','');item(reference,'summary','Reveal simulated reference at this time (may include unmeasured values)');
    item(reference,'p',event.stage+' • RR '+event.rr+'/min • Pulse '+event.pulse+'/min • SpO₂ '+event.sat+'%. '+event.appearance+' '+event.sounds);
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
