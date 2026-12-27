// Fictional teaching curves only. Times and values are not clinical predictions.
const actions = {
  primary: ['Check airway, breathing and circulation', 15],
  lungs: ['Listen to both lungs', 15],
  radial: ['Count a radial pulse', 15],
  monitor: ['Measure SpO₂ and pulse', 15],
  bp: ['Take a manual blood pressure', 60],
  capno: ['Apply waveform capnography', 20],
  glucose: ['Measure blood glucose', 30],
  bodytemp: ['Measure forehead temperature', 10],
  history: ['Talk to patient or friend', 10],
  oxygen: ['Start controlled oxygen', 10],
  als: ['Request ALS support', 5],
  bronchodilator: ['Start authorized albuterol', 20],
  transport: ['Begin urgent transport', 10],
  reassess: ['Repeat primary survey', 30],
  wait: ['Observe for 1 minute', 60]
};

// Durations are simulation pacing. Partner work overlaps learner actions.
const partnerTasks = {
  monitor: ['Obtain vital signs',35],
  lungs: ['Listen to both lungs',20],
  oxygen: ['Start controlled oxygen',15],
  als: ['Request ALS support',10]
};

// A confirmed list is sequential: there is only one partner, and only the
// currently active task can complete. No task is credited when merely queued.
function delegatedKey(call,key){
  return call.pending?.key===key||(call.partnerQueue||[]).some(task=>task.key===key);
}
function startNextPartnerTask(call){
  const task=(call.partnerQueue||[]).shift();
  if(!task)return null;
  task.began=call.time;task.due=call.time+partnerTasks[task.key][1];
  call.pending=task;
  return task;
}
function delegateTasks(call,orders){
  if(call.bvm||call.stopped||call.finished||call.pending||!orders.length||
    new Set(orders.map(order=>order.key)).size!==orders.length||
    orders.some(order=>!Object.hasOwn(partnerTasks,order.key)||Object.hasOwn(call.started,order.key)))return;
  let due=call.time;
  const tasks=orders.map(order=>{
    due+=partnerTasks[order.key][1];
    const task={key:order.key,assigned:call.time,due};
    if(order.plan)task.plan=order.plan;
    return task;
  });
  call.assignments.push(...tasks);
  call.partnerQueue=tasks.slice();
  startNextPartnerTask(call);
  return tasks;
}
function delegate(call,key) {
  return delegateTasks(call,[{key}])?.[0];
}
function cancelTask(call) {
  if (!call.pending || call.finished) return;
  call.pending.canceled = call.time;
  for(const task of call.partnerQueue||[])task.canceled=call.time;
  call.partnerQueue=[];
  call.pending = null;
}

function advance(call,until) {
  if (call.bvm || call.stopped || call.finished) return false;
  const stop = arrestTime(call,until);
  until = Math.min(until,stop);
  while (call.pending && call.pending.due <= until && call.pending.due < stop) {
    const task=call.pending;
    call.time = task.due;
    call.pending = null;
    if (task.key === 'als' || task.key === 'oxygen') call.started[task.key] = call.time;
    task.result = {key:task.key,time:call.time,partner:true,...condition(call)};
    if (task.plan) task.result.plan = task.plan;
    call.events.push(task.result);
    startNextPartnerTask(call);
  }
  call.time = until;
  if (until === stop) {
    call.stopped = true;
    const event = {time:until,sceneLabel:'Respiratory arrest',...condition(call)};
    call.events.push(event);
    call.onStop?.(event);
    return false;
  }
  return true;
}

function newCall(reactiveVariant) {
  return { time: 0, events: [], assignments: [], pending: null, partnerQueue: [], started: {}, finished: false, reactiveVariant:typeof reactiveCases!=='undefined'&&Object.hasOwn(reactiveCases,reactiveVariant)?reactiveVariant:null };
}

// Accelerated scenario pacing, in simulated seconds. These are authored
// branch points for this case only, not treatment windows or predictions.
const course = {fatigue:240, exhaustion:330, failure:420, arrest:540, lag:60};
function arrestTime(call,until) {
  if(call.reactiveVariant)return reactiveArrestTime(call,until);
  const start = call.started.bronchodilator ?? Infinity;
  return start + course.lag >= course.failure ? course.arrest : Infinity;
}

function condition(call) {
  if(call.reactiveVariant)return reactiveCondition(call);
  // Supported cycles slow this fictional decline without restoring spontaneous
  // breaths. Keep the call clock and the underlying disease course separate.
  const {started,bvm} = call;
  const time = call.time - (bvm?.supportedSeconds || 0);
  const supported = Boolean(bvm?.rise);
  const gain = Math.min(1,(bvm?.effective || 0)/8);
  const start = started.bronchodilator ?? Infinity;
  const unit = n => Math.max(0,Math.min(1,n));
  // Work continues during the initial response. Accumulated fatigue clears
  // gradually. The failure branch needs support beyond this scenario.
  const peak = start + course.lag;
  const reversible = peak < course.failure;
  const load = reversible ? Math.min(time,peak) - 2*Math.max(0,time-peak) : time;
  const fatigue = unit((load-course.fatigue)/(course.failure-course.fatigue));
  const failure = unit((load-course.failure)/(course.arrest-course.failure));
  const relief = reversible ? unit((time-start)/180) : 0;
  const strain = unit(Math.min(time,start)/300);
  const distress = (1-relief)*(1+strain);
  // A partner can finish oxygen setup during a measurement.
  const oxygenStart = started.oxygen ?? (call.pending?.key === 'oxygen' ? call.pending.due : Infinity);
  const oxygen = unit((time-oxygenStart)/60);
  const arrest = time >= arrestTime(call);
  const failing = load >= course.failure;
  const exhausted = load >= course.exhaustion;
  const critical = load >= course.fatigue;
  const improved = !critical && distress < .6;
  const stage = supported ? 'Assisted ventilation' : arrest ? 'Respiratory arrest' : failing ? 'Respiratory failure' :
    exhausted ? 'Exhaustion' : critical ? 'Fatigue' : improved ? 'Improving' :
    distress >= 1.4 ? 'Increasing distress' : relief > 0 ? 'Partial response' : 'Respiratory distress';
  const appearance = supported ? (arrest ? 'No spontaneous breathing. Chest rises with assistance.' : 'Spontaneous effort remains inadequate. Chest rises with assistance.') :
    arrest ? 'Unresponsive. No chest rise or spontaneous breaths. A pulse is present.' :
    failing ? 'Barely responds to voice. Very shallow, irregular breaths. Unable to speak.' :
    exhausted ? 'Drowsy. Chest rise is smaller and breaths are slowing. No verbal response.' :
    critical ? 'Struggling for each breath. Increasingly tired, one word at a time.' :
    distress >= 1.4 ? (started.transport ? 'Visibly anxious on the stretcher. Only a few words at a time.' : 'Leaning forward, visibly anxious. Only a few words at a time.') :
    improved ? 'Speaking in longer sentences. Less effort, still short of breath.' :
    (started.transport ? 'Reclined on the stretcher, using accessory muscles. Speaking in short phrases.' :
      'Upright, using accessory muscles. Speaking in short phrases.');
  const rate = (22+10*distress)*(1-fatigue) + 10*fatigue;
  const baselineSat = 92-3*distress+oxygen*(3+2*distress)-8*fatigue-17*failure;
  return {
    // A calmer pose represents the end of the scripted response, not a cure.
    pose: failing ? 'slumped' : exhausted ? 'tired' : critical || distress >= 1.4 ? 'strained' :
      improved ? (relief === 1 ? 'calmer' : 'easing') : 'initial',
    supported, stage, appearance, critical, exhausted, failing, arrest,
    sys: 120 + 2*Math.round(8*distress-10*fatigue-9*failure),
    dia: 76 + 2*Math.round(4*distress-6*fatigue-5*failure),
    co2: arrest ? null : Math.round(37-7*Math.min(1,distress)+19*Math.max(0,distress-1)+16*fatigue+6*failure),
    obstructed: !improved,
    rr: arrest ? 0 : Math.max(2,Math.round(rate*(1-failure))),
    pulse: Math.round(102+18*distress-8*fatigue-48*failure),
    sat: Math.round(baselineSat + gain*(89-baselineSat) + 5*unit((bvm?.oxygenBreaths || 0)/8)),
    sounds: supported ? 'Air entry with bagging. Expiration remains prolonged.' : arrest ? 'No spontaneous breath sounds.' :
      exhausted ? 'Almost no air entry on either side. Wheezing is barely audible.' :
      critical ? 'Markedly reduced air entry on both sides, faint wheezing.' :
      improved ? 'Air movement improved, residual bilateral wheezes.' :
      'Bilateral expiratory wheezes with prolonged expiration.',
    clip: critical || distress >= 1.4 ? 'worsening' : improved ? 'improved' : 'arrival'
  };
}

function act(call, key) {
  if (call.bvm || call.stopped || call.finished || !Object.hasOwn(actions,key) || Object.hasOwn(call.started,key)) return;
  if (delegatedKey(call,key)) return;
  if (key === 'bronchodilator' && condition(call).failing) return;
  const start=call.time,startCount=call.events.length,startSequence=call.documentationSequence||0;
  if (!advance(call,call.time + actions[key][1])) return;
  if (['als','oxygen','bronchodilator','transport'].includes(key)) call.started[key] = call.time;
  const event = {key, time:call.time, ...condition(call)};
  if(key==='wait')event.timeDecision={label:'Observe / wait',start,startCount,startSequence,elapsed:call.time-start};
  call.events.push(event);
  return event;
}

// A targeted respiratory reassessment is documented evidence, not inferred
// from disease snapshots or a click on Observe. Full ABC remains valid.
function responseEvidence(events,after=-1,before=Infinity){
  const subsequent=events.filter(e=>e.time>after&&e.time<before);
  const rows=typeof observedFindings==='function'?observedFindings(subsequent):[];
  const breathing=rows.filter(r=>['lungs','effort','survey','bvmRecheck'].includes(r.key));
  const vitals=rows.filter(r=>['rr','spo2','pulse','bp'].includes(r.key));
  const respiratoryVitals=vitals.filter(r=>['rr','spo2'].includes(r.key));
  const full=subsequent.find(e=>e.key==='reassess'||e.bvmRecheck)||(typeof completedIndependentSurvey==='function'?completedIndependentSurvey(subsequent,after):null);
  const latestTarget=breathing.length&&respiratoryVitals.length?[breathing.at(-1),respiratoryVitals.at(-1)].sort((a,b)=>a.time-b.time||a.eventIndex-b.eventIndex).at(-1):null;
  const targeted=latestTarget?subsequent[latestTarget.eventIndex]:null;
  const impression=subsequent.filter(e=>e.impression).at(-1);
  return {breathing,vitals,respiratoryVitals,full,targeted,impression,complete:full||targeted};
}
function review(call) {
  const after = Math.max(call.started.oxygen ?? -1, call.started.bronchodilator ?? -1);
  const first = key => call.events.find(e => e.key === key);
  const independent = typeof completedIndependentSurvey==='function' ? completedIndependentSurvey(call.events) : null;
  const repeat = call.events.find(e => e.bvmRecheck) || (!call.bvm && after>=0 ? responseEvidence(call.events,after).complete : null);
  const topics = new Set();
  const history = call.events.find(event => {
    if (event.topic) topics.add(event.topic);
    return topics.has('medical') && topics.has('rescue');
  });
  // Keep the original combined monitor objective and score weight; explain
  // individual baseline findings truthfully, including a manual pulse.
  const before=Math.min(call.started.oxygen??Infinity,call.started.bronchodilator??Infinity);
  const baselineEvent=call.events.find(e=>e.key==='monitor'&&e.time<before);
  const readings=typeof observedFindings==='function'?observedFindings(call.events):[];
  const baseline=typeof baselineVitalEvidence==='function'?baselineVitalEvidence(readings,before):null;
  const baselineLabel='Baseline pulse and oxygen saturation'+(!baselineEvent&&baseline&&(baseline.pulse||baseline.spo2)?' set incomplete ('+(baseline.pulse?'pulse recorded':'pulse not recorded')+'; '+(baseline.spo2?'SpO₂ recorded':'SpO₂ not recorded')+')':'');
  const baselineHint=(typeof baselineVitalDescription==='function'?baselineVitalDescription(readings,before)+' ':'')+'Discuss what baseline information was available without delaying urgent care.';
  return [
    ['Initial ABC check',first('primary') || independent,'Review immediate threats and describe respiratory effort.'],
    [baselineLabel,baselineEvent,baselineHint],
    ['Lung assessment',first('lungs'),'Compare air entry on both sides.'],
    ['History and prior inhaler use',history,'Review prior attempts and response with the crew.'],
    ['Oxygen support',first('oxygen') || call.events.find(e=>e.bvmOxygen),'Discuss hypoxemia and oxygen targets under local protocol.'],
    ['ALS request',first('als'),'Discuss early escalation for severe distress.'],
    ['Authorized bronchodilator',first('bronchodilator'),'Review eligibility and scope.'],
    ['Urgent transport',first('transport'),'Discuss when to initiate transfer and continue care en route.'],
    ['Repeat assessment after latest treatment',repeat,'Recheck effort and air entry alongside SpO₂ after interventions.']
  ];
}
