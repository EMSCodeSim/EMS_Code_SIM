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
    {label:'Bedside report entered',event:arrived && byId('handoff').value.trim() && {time:call.time},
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
      const rows = [['Your decisions',result.review],['Next attempt',result.practice],['Discuss with your instructor',result.question]];
      if (!rows.every(([,line])=>typeof line==='string' && line.trim() && line.length<=450)) throw Error();
      for (const [title,line] of rows){
        item(byId('coachText'),'strong',title);
        item(byId('coachText'),'p',line);
      }
      status.textContent = 'AI feedback can be wrong. Check it against the timeline with your instructor.';
    } catch {
      status.textContent = 'AI review unavailable. Your grade and recorded actions are still available.';
      retry.hidden = false;
    } finally { clearTimeout(timer); }
  }
  retry.onclick = requestCoach;
  requestCoach();
}
