// Fictional teaching curves only. Times and values are not clinical predictions.
const actions = {
  primary: ['Check airway, breathing and circulation', 15],
  lungs: ['Listen to both lungs', 15],
  radial: ['Count a radial pulse', 15],
  monitor: ['Measure SpO₂ and pulse', 15],
  bp: ['Take a manual blood pressure', 60],
  capno: ['Apply waveform capnography', 20],
  history: ['Talk to patient or friend', 10],
  oxygen: ['Start controlled oxygen', 10],
  als: ['Request ALS support', 5],
  bronchodilator: ['Start authorized albuterol', 20],
  transport: ['Begin urgent transport', 10],
  reassess: ['Repeat ABCs, lungs and vital signs', 30],
  wait: ['Observe for 1 minute', 60]
};

// Durations are simulation pacing. Partner work overlaps learner actions.
const partnerTasks = {
  monitor: ['Obtain vital signs',35],
  lungs: ['Listen to both lungs',20],
  oxygen: ['Start controlled oxygen',15],
  als: ['Request ALS support',10]
};

function delegate(call,key) {
  if (call.finished || call.pending || !Object.hasOwn(partnerTasks,key) || Object.hasOwn(call.started,key)) return;
  const task = {key,assigned:call.time,due:call.time+partnerTasks[key][1]};
  call.assignments.push(task);
  call.pending = task;
  return task;
}

function cancelTask(call) {
  if (!call.pending || call.finished) return;
  call.pending.canceled = call.time;
  call.pending = null;
}

function advance(call,until) {
  const task = call.pending;
  if (task && task.due <= until) {
    call.time = task.due;
    call.pending = null;
    if (task.key === 'als' || task.key === 'oxygen') call.started[task.key] = call.time;
    task.result = {key:task.key,time:call.time,partner:true,...condition(call)};
    call.events.push(task.result);
  }
  call.time = until;
}

function newCall() {
  return { time: 0, events: [], assignments: [], pending: null, started: {}, finished: false };
}

function condition(call) {
  const {time, started} = call;
  const elapsed = key => Math.max(0, time - (started[key] ?? time));
  const relief = Math.min(1, elapsed('bronchodilator') / 180);
  // Instruments preview the end of their action before the learner records it.
  const oxygenStart = started.oxygen ?? (call.pending?.key === 'oxygen' ? call.pending.due : Infinity);
  const oxygen = Math.min(1, Math.max(0,time-oxygenStart) / 60);
  const strain = Math.min(1, (started.bronchodilator ?? time) / 300);
  const distress = (1 - relief) * (1 + strain);
  const critical = distress >= 1.8;
  return {
    sys: 120 + 2*Math.round(8*distress),
    dia: 76 + 2*Math.round(4*distress),
    co2: Math.round(37 - 7*Math.min(1,distress) + 19*Math.max(0,distress-1)),
    obstructed: distress >= 0.6,
    critical,
    rr: Math.round(22 + 10 * distress),
    pulse: Math.round(102 + 18 * distress),
    sat: Math.round(92 - 3 * distress + oxygen * (3 + 2 * distress)),
    appearance: critical ? 'Struggling for each breath. Increasingly tired, one word at a time.'
      : distress >= 1.4 ? 'Leaning forward, visibly anxious. Only a few words at a time.'
      : distress >= 0.6 ? 'Upright, using accessory muscles. Speaking in short phrases.'
      : 'Speaking in longer sentences. Less effort, still short of breath.',
    sounds: critical ? 'Markedly reduced air entry on both sides, faint wheezing.'
      : distress >= 0.6 ? 'Bilateral expiratory wheezes with prolonged expiration.'
      : 'Air movement improved, residual bilateral wheezes.',
    clip: distress >= 1.4 ? 'worsening' : distress < 0.6 ? 'improved' : 'arrival'
  };
}

function act(call, key) {
  if (call.finished || !Object.hasOwn(actions,key) || Object.hasOwn(call.started,key)) return;
  if (call.pending?.key === key) return;
  advance(call,call.time + actions[key][1]);
  if (['als','oxygen','bronchodilator','transport'].includes(key)) call.started[key] = call.time;
  const event = {key, time:call.time, ...condition(call)};
  call.events.push(event);
  return event;
}

function review(call) {
  const after = Math.max(call.started.oxygen ?? -1, call.started.bronchodilator ?? -1);
  const first = key => call.events.find(e => e.key === key);
  const repeat = call.events.find(e => e.key === 'reassess' && after >= 0 && e.time > after);
  const topics = new Set();
  const history = call.events.find(event => {
    if (event.topic) topics.add(event.topic);
    return topics.has('medical') && topics.has('rescue');
  });
  return [
    ['Initial ABC check',first('primary'),'Review immediate threats and describe respiratory effort.'],
    ['Baseline pulse and oxygen saturation',call.events.find(e => ['monitor','reassess'].includes(e.key) &&
      e.time < Math.min(call.started.oxygen ?? Infinity,call.started.bronchodilator ?? Infinity)),
      'Discuss what baseline information was available without delaying urgent care.'],
    ['Lung assessment',first('lungs') || first('reassess'),'Compare air entry on both sides.'],
    ['History and prior inhaler use',history,'Review prior attempts and response with the crew.'],
    ['Oxygen support',first('oxygen'),'Discuss hypoxemia and oxygen targets under local protocol.'],
    ['ALS request',first('als'),'Discuss early escalation for severe distress.'],
    ['Authorized bronchodilator',first('bronchodilator'),'Review eligibility and scope with your instructor.'],
    ['Urgent transport',first('transport'),'Discuss when to initiate transfer and continue care en route.'],
    ['Repeat assessment after latest treatment',repeat,'Recheck effort and air entry alongside SpO₂ after interventions.']
  ];
}
