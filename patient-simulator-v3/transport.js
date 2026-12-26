'use strict';

// One fictional route. Reading, planning and typing do not advance the case.
// Action completion and ventilation cycles use the original call clock.
const tripSeconds = 240;
const cotPhoto = byId('tripThumb');
cotPhoto.onload = () => { cotPhoto.hidden = byId('bvm').hidden; };
cotPhoto.onerror = () => { cotPhoto.hidden = true; };

function planMove() {
  if (call.trip || call.finished || call.stopped || call.bvm) return;
  byId('transferForm').reset();
  byId('routeInfo').textContent = discoveries.has('clear')
    ? 'The stretcher path is clear.'
    : 'The crew will clear the path during loading (+10s).';
  updateLoadingTime();
  byId('transfer').showModal();
}
function updateLoadingTime() {
  const extra = byId('transferForm').elements.move.value === 'extra';
  const seconds = actions.transport[1]+(extra ? 30 : 0)+(discoveries.has('clear') ? 0 : 10);
  byId('depart').textContent = 'Depart • +'+seconds+'s';
  return seconds;
}
byId('transferForm').onchange = updateLoadingTime;
byId('cancelMove').onclick = ()=>byId('transfer').close();
byId('transferForm').onsubmit = event=>{
  event.preventDefault();
  if (call.trip || !byId('transfer').open) return;
  const extra = event.currentTarget.elements.move.value === 'extra';
  const duration = updateLoadingTime();
  byId('transfer').close();
  // Advance in one step so a partner can finish mid-transfer, but an
  // interrupted transfer never gets transport credit.
  if (!advance(call,call.time+duration)) return;
  depart(extra ? 'Stretcher with lifting assistance' : 'Stretcher from bench',duration);
};

function depart(method,loading) {
  if (call.trip || call.finished) return;
  const start = call.time;
  call.started.transport = start;
  call.trip = {start,due:start+tripSeconds,method,loading,reports:[]};
  const event = {key:'transport',time:start,sceneLabel:method+' • Departed',...condition(call)};
  call.events.push(event);
  if(call.reactiveVariant==='B'&&call.started.oxygen!==undefined&&!call.bvm){
    call.reactiveOxygenGaps=[{start}];
    item(byId('notes'),'li',stamp(start)+' • Lab equipment cue: oxygen tubing connection disturbed during transfer.');
    byId('equipmentWarning').hidden=false;
    appendTalk('Partner','The oxygen tubing connection appears disturbed after loading. Please verify it.',start,'unprompted');
  }
  stopViewing();
  byId('scene').classList.add('travel');
  byId('returnPark').hidden = true;
  byId('action-transport').disabled = true;
  byId('action-transport').querySelector('small').textContent = '✓ '+stamp(start);
  byId('patientTitle').textContent = 'On the stretcher';
  byId('prompt').textContent = 'Select a region or open the physical exam. Use your findings to assess change.';
  byId('anatomy').querySelector('svg').replaceWith(byId('cotMap').content.cloneNode(true));
  byId('anatomy').classList.remove('fallback');
  byId('examPatient').alt = 'Patient reclined on the ambulance stretcher with her legs extended. Select a numbered exam region below.';

  byId('trip').hidden = false;
  byId('action-history').querySelector('span').textContent = 'Talk to patient';
  if (!call.bvm) selectArea('contact');
  show(event,method+' • '+findings.transport());
  requestAnimationFrame(()=>byId('locationLabel').scrollIntoView({block:'start'}));
}

// A separate crew handles loading while the original team continues BVM.
// No breath is automated, and the clock never jumps during assistance.
byId('bvmMove').onclick = ()=>{
  if (!call.bvm || call.bvm.inhale || call.trip || call.moveRequested!=null) return;
  call.moveRequested = call.time;
  bvmNote('Transport crew requested. Continue ventilation during loading.');
  updateTrip();
};

function updateTrip() {
  const bagging = !byId('bvm').hidden;
  const squeeze = Boolean(call.bvm?.inhale);
  const move = byId('bvmMove');
  move.hidden = !!call.trip || !call.bvm;
  move.disabled = squeeze || call.moveRequested!=null;
  if (!call.trip && call.moveRequested!=null) {
    const loading = call.time-call.moveRequested;
    if (loading>=30 && !squeeze) return depart('Stretcher with transport crew during BVM',loading);
    move.textContent = 'Crew loading • '+(30-loading)+'s remaining';
  }
  updateCallPhase();
  const trip = call.trip;
  if (!trip) return;
  const left = Math.max(0,trip.due-call.time);
  const arrived = left===0;
  byId('tripThumb').hidden = !bagging || !cotPhoto.naturalWidth;
  byId('locationLabel').textContent = arrived ? 'Hospital bay' : 'Medic 2 • En route';
  byId('phase').textContent = arrived ? 'At destination' : 'Ambulance';
  byId('eta').textContent = arrived ? 'Arrived '+stamp(trip.due) : 'ETA '+stamp(left);
  byId('tripProgress').value = tripSeconds-left;
  const status = arrived ? 'The ED team is ready. Continue care until you transfer the patient.'
    : bagging ? 'Continue assisted ventilation. Completed cycles advance the trip.'
    : call.stopped ? 'Travel paused for airway care.' : 'Continue patient care. Monitor up to two minutes; stops early for a visible change or partner report.';
  const last = trip.reports.at(-1);
  byId('tripStatus').textContent = status + (last ? ' • Radio acknowledged '+stamp(last.time) : '');
  const monitor=byId('monitorOutcome');monitor.hidden=!trip.lastMonitor;if(trip.lastMonitor)monitor.textContent=stamp(trip.lastMonitor.time)+' • Monitoring stopped: '+trip.lastMonitor.reason+'.';
  byId('ride').hidden = arrived || bagging || call.stopped;
  byId('ride').textContent = 'Monitor • '+Math.min(30,left)+'s';
  byId('rideLong').hidden=arrived||bagging||call.stopped||left<=30;
  byId('rideLong').textContent='Monitor up to '+Math.min(120,left)+'s';
  byId('openRadio').hidden = arrived;
  byId('openRadio').disabled = squeeze;
  byId('openRadio').textContent = last ? 'Radio update' : 'Radio report';
  byId('toHandoff').hidden = !arrived;
  byId('toHandoff').disabled = squeeze;
  byId('handoffTitle').textContent = 'Bedside report to the ED team';
  if (arrived && !trip.logged) {
    trip.logged = true;
    call.reportArrival={time:call.time,...condition(call)};
    const photo = byId('handoffPhoto');
    photo.onerror = ()=>{photo.hidden = true;};
    photo.hidden = false;
    photo.src = 'handoff.webp';
    item(byId('notes'),'li',stamp(trip.due)+' • Arrived at Riverside ED.');
  }
}
function monitorRide(duration){
  if(!call.trip||call.stopped||call.bvm||!byId('bvm').hidden||call.time>=call.trip.due)return;
  const start=call.time,startCount=call.events.length,startSequence=call.documentationSequence||0;
  const end=Math.min(call.trip.due,start+duration),initial=condition(call),task=call.pending;
  const pendingView=typeof unseenPatientView!=='undefined'&&Boolean(unseenPatientView);let reason='interval ended';
  while(call.time<end){
    // The existing model still advances in ordinary 30-second checkpoints.
    const until=Math.min(end,call.time+30,task&&call.pending===task?task.due:Infinity);
    if(!advance(call,until))return;
    const current=condition(call);
    if(current.stage!==initial.stage||current.pose!==initial.pose||current.failing||current.exhausted){reason=current.pose!==initial.pose||viewKey(currentFieldVisual(current))!==viewKey(currentFieldVisual(initial))?'new patient view':'observation checkpoint';break;}
    if(task&&!call.pending){reason='partner report ready';break;}
  }
  if(call.time>=call.trip.due)reason='hospital arrival';
  const e={observeRide:true,time:call.time,sceneLabel:'Monitored patient in transit',monitorReason:reason,unreviewedViewBeforeMonitor:pendingView,timeDecision:{label:'Monitor in transit',start,startCount,startSequence,elapsed:call.time-start},...condition(call)};
  call.events.push(e);
  const notice='Monitoring stopped • '+reason+'.';call.trip.lastMonitor={reason,time:call.time};
  show(e,fieldMode()==='independent'?notice+' Examine the patient to assess any change.':notice+' '+e.appearance);
  if(e.failing)byId('assistBvm').scrollIntoView({block:'center'});
}
byId('ride').onclick=()=>monitorRide(30);
byId('rideLong').onclick=()=>monitorRide(120);
// A learner can select evidence already recorded rather than retype it.
 // No hidden model readings, unsubmitted observations, or later evidence.
 // The actual radio and transfer reports still require separate submission.
function renderReportEvidence(kind){
  const isRadio=kind==='radio',root=byId(kind+'EvidenceRows'),status=byId(kind+'EvidenceStatus');
  const target=byId(isRadio?'observed':'handoff');
  root.replaceChildren();status.textContent='';
  if(!call.trip||call.finished)return;
  if(!isRadio&&call.trip.reports.length){
    const earlier=call.trip.reports.at(-1);
    const ref=item(root,'div','');ref.className='prior-radio';
    item(ref,'strong','Earlier radio report • +'+stamp(earlier.time));
    item(ref,'p',earlier.text);
    item(ref,'small','Reference only. Describe changes and current condition in your own bedside report.');
  }
  const groups=new Map();
  for(const row of findingsThrough(observedFindings(call.events),{count:call.events.length,sequence:call.documentationSequence||0,time:call.time})){
    const list=groups.get(row.key)||[];list.push(row);groups.set(row.key,list);
  }
  item(root,'p','Select only the findings you want to report. Each keeps its recorded time and source; prior readings are not new measurements.').className='evidence-note';
  if(!groups.size){item(root,'p','No findings recorded yet. Write what you actually know or identify unknowns.');return;}
  const grid=item(root,'div','');grid.className='evidence-grid';
  const pins=['rr','pulse','spo2','bp','lungs','airway','effort','field-circulation','capno','glucose','bodytemp'];
  const ranked=[...groups.entries()].sort((a,b)=>(pins.includes(a[0])?pins.indexOf(a[0]):pins.length)-(pins.includes(b[0])?pins.indexOf(b[0]):pins.length));
  for(const [key,list] of ranked){
    const latest=list.at(-1),prior=list.at(-2);
    for(const [r,label] of [[latest,'Latest'],...(prior?[[prior,'Earlier']]:[])]){
      const fragment=r.label+': '+r.value+' (+'+documentedFindingTime(r)+', '+r.source.toLowerCase()+')';
      const button=item(grid,'button','');button.type='button';button.dataset.reportFinding=key;button.dataset.reportRecency=label.toLowerCase();
      item(button,'strong',r.label+' · '+r.value);item(button,'small',label+' • +'+documentedFindingTime(r)+' • '+r.source+' · Add');
      button.onclick=()=>{
        if(call.finished||!call.trip||(isRadio&&!byId('radio').open)||(!isRadio&&call.time<call.trip.due))return;
        if(target.value.includes(fragment)){status.textContent='That exact finding is already in your draft.';return;}
        const next=target.value+(target.value.trim()?'; ':'')+fragment;
        if(next.length>target.maxLength){status.textContent='Report field is full. Shorten your draft before adding this finding.';return;}
        target.value=next;target.dispatchEvent(new Event('input',{bubbles:true}));status.textContent='Added '+r.label+' from +'+stamp(r.time)+'. Review and update your report.';
      };
    }
  }
}
for(const kind of ['radio','handoff'])byId(kind+'Evidence').addEventListener('toggle',()=>{if(byId(kind+'Evidence').open)renderReportEvidence(kind);});
byId('toHandoff').onclick = ()=>{
  if(byId('handoffEvidence').open)renderReportEvidence('handoff');
  const photo = byId('handoffPhoto');
  byId('handoff').focus();
  if (!photo.hidden && photo.offsetHeight + 270 <= window.innerHeight) photo.scrollIntoView({block:'start'});
};
byId('openRadio').onclick = ()=>{
  byId('radioEta').textContent = 'ETA '+stamp(call.trip.due-call.time);
  if(byId('radioEvidence').open)renderReportEvidence('radio');
  byId('radio').showModal();
};
byId('closeRadio').onclick = ()=>byId('radio').close();
byId('radioForm').onsubmit = event=>{
  event.preventDefault();
  const trip = call.trip;
  if (!trip || call.time>=trip.due || !byId('radio').open) return;
  const parts = [];
  for (const id of ['concern','observed','careGiven']) {
    const field = byId(id);
    if (!field.value.trim()) { field.value=''; field.reportValidity(); return; }
    parts.push(field.value.trim());
  }
  trip.reports.push({time:call.time,text:parts.join(' • '),eventCount:call.events.length,documentationSequence:call.documentationSequence||0});
  item(byId('notes'),'li',stamp(call.time)+' • Radio report logged for Riverside ED.');
  appendTalk('Dispatch','Riverside ED acknowledges your radio report.',call.time,'unprompted');
  byId('radio').close();
  event.currentTarget.reset();
  updateTrip();
};
byId('restoreOxygen').onclick=()=>{
  const gap=call.reactiveOxygenGaps?.at(-1);
  if(!gap||gap.end!==undefined||call.stopped||call.bvm||call.finished)return;
  if(!advance(call,call.time+10))return;
  gap.end=call.time;
  const event={time:call.time,sceneLabel:'Oxygen connection restored',finding:'Simulated tubing connection verified.',...condition(call)};
  call.events.push(event);
  byId('equipmentWarning').hidden=true;
  show(event,'Verified the simulated oxygen connection. Reassess to observe response.');
};
function reviewTrip() {
  const trip = call.trip;
  if (!trip) return;
  byId('tripReport').hidden = false;
  const summary = byId('tripSummary');
  const arrived = call.time>=trip.due;
  item(summary,'p',trip.method+' • '+trip.loading+'s loading. Departed '+stamp(trip.start)+
    (arrived ? '. Arrived '+stamp(trip.due)+(call.handoffComplete?'. Care transferred '+stamp(call.time)+'.':'. Attempt ended without transfer of care.')
      : '. Attempt ended before arrival with '+stamp(trip.due-call.time)+' remaining.'));
  const transit = call.events.filter(e=>e.time>trip.start && e.time<=trip.due);
  const repeats = transit.filter(e=>e.key==='reassess'||e.bvmRecheck||e.examId||e.measurement||e.partner&&['monitor','lungs'].includes(e.key));
  item(summary,'p',repeats.length ? (repeats.some(e=>e.key==='reassess'||e.bvmRecheck)?'Reassessed in transit • ':'Documented checks in transit • ')+repeats.map(e=>stamp(e.time)).join(', ') :
    'No documented repeat assessment or measurement in transit.');
  if (!trip.reports.length) item(summary,'p','No radio report recorded.');
  for (const report of trip.reports) item(byId('radioLog'),'li',stamp(report.time)+' • ETA '+stamp(trip.due-report.time)+' • '+report.text);
  if (arrived && !call.handoffComplete) item(summary,'p','No written bedside report recorded.');
}
