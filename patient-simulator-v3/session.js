'use strict';
const byId = id => document.getElementById(id);
const scenario = PSV2.Scenarios.adultAsthma;
const profile = scenario.patientProfile;
const stamp = seconds => [Math.floor(seconds/60), seconds%60].map(n => String(n).padStart(2,'0')).join(':');
const requestedVariant=new URLSearchParams(location.search).get('reactive');
const call = newCall(requestedVariant);
const vitals = e => 'SpO₂ ' + e.sat + '% • Pulse ' + e.pulse + '/min';
const findings = {
  primary: e => airway(e) + e.appearance + ' No major external bleeding.',
  lungs: e => e.sounds,
  monitor: vitals,
  oxygen: () => 'Oxygen started under local protocol. Recheck oxygenation and breathing separately.',
  als: () => 'Dispatch confirms your ALS request.',
  bronchodilator: () => 'Authorized treatment started. Response may take time.',
  transport: () => 'En route. Continue assessing and treating the patient.',
  reassess: e => airway(e) + e.appearance + ' Repeat individual measurements as needed.',
  wait: e => typeof fieldMode==='function'&&fieldMode()==='independent'?'Observation time elapsed. Look at the patient and reassess.':e.appearance
};
function item(parent, tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
// Each action keeps a single button, time cost and handler across all views.
const areas = {
  contact: ['Initial and repeat assessment','primary','history','reassess'],
  face: ['Face • airway and conversation','primary','history','oxygen','capno','bodytemp'],
  chest: ['Chest • breathing','lungs','primary','bronchodilator','reassess'],
  arm: ['Upper arm • circulation','bp','radial'],
  hand: ['Hand and wrist','radial','monitor','glucose'],
  bag: ['Equipment bag','lungs','bp','monitor','capno','glucose','bodytemp','oxygen','bronchodilator'],
  crew: ['Crew and transport','als','transport','wait']
};
const tools = {
  lungs:['Stethoscope','M4 3v6a5 5 0 0010 0V3M4 3h2m8 0h-2M9 14v2a5 5 0 0010 0v-4m0-5a2.5 2.5 0 100 5 2.5 2.5 0 100-5'],
  bp:['BP cuff','M2 5h10v12H2zM6 5v12m2 0v2a5 3 0 0010 0v-5m0-8a4 4 0 100 8 4 4 0 100-8m0 4 2-2'],
  monitor:['Pulse oximeter','M5 4h14v16H5zM5 14h14M8 9h2l2-3 2 6 1-3h1m-5 8h2'],
  capno:['Capnography','M2 4h20v15H2zM4 15h3l2-4 6-4v8h5M9 22h6'],
  glucose:['Glucometer & supplies','M5 3h14v17H5zM8 6h8v6H8zM10 20v3m4-3v3'],
  bodytemp:['Thermometer','M10 4a2 2 0 0 1 4 0v10a5 5 0 1 1-4 0zM12 8v10'],
  oxygen:['Oxygen','M9 6V3h6v3M7 11h10M9 6h6l2 3v12H7V9zM11 3V1h7'],
  bronchodilator:['Albuterol','M7 3h9v4H7zM6 7h11v9h4v5H6zM6 13h11']
};

// A lightweight schematic provides countable movement even when video or
// image codecs, slow connections, or autoplay prevent moving footage.
// It depicts the authored snapshot, never generates a new finding.
function breathingPhase(elapsed,rate,irregular=false){
  if(!Number.isFinite(rate)||rate<=0)return 0;
  const nominal=60000/rate;
  let period=nominal,within=elapsed%nominal;
  if(irregular){
    const pair=elapsed%(2*nominal),first=1.22*nominal;
    period=pair<first?first:2*nominal-first;
    within=pair<first?pair:pair-first;
  }
  const active=Math.min(period,3000);
  return within>=active?0:within/active;
}
function paintBreathingDiagram(canvas,state,elapsed=0){
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const w=canvas.width,h=canvas.height;
  const period=breathingPhase(elapsed,state.rr,Boolean(state.failing));
  // Slow rise, longer expiration. For very weak breathing, movement is
  // smaller; no spontaneous chest rise in the authored arrest state.
  const inhale=.36;
  const breath=state.arrest||state.supported?0:period<inhale?Math.sin(Math.PI/2*period/inhale)**2:Math.cos(Math.PI/2*(period-inhale)/(1-inhale))**2;
  const weak=Boolean(state.exhausted||state.failing);
  const lift=breath*(weak?6:state.critical||state.obstructed?16:12);
  const widen=breath*(weak?3:11);
  ctx.save();ctx.scale(w/360,h/180);
  ctx.clearRect(0,0,360,180);
  ctx.fillStyle='#0b2332';ctx.fillRect(0,0,360,180);
  // Deliberately schematic neck, shoulders and clothed torso, not a claimed
  // patient photograph. Both sides expand during the same simulated breath.
  ctx.lineWidth=2;ctx.strokeStyle='#91afbe';ctx.fillStyle='#1f465a';
  ctx.beginPath();ctx.moveTo(162,0);ctx.lineTo(162,20-lift*.6);ctx.quadraticCurveTo(140,31-lift,87-widen,45-lift);ctx.quadraticCurveTo(66-widen,56,68-widen,103);ctx.lineTo(87,177);ctx.lineTo(273,177);ctx.lineTo(292+widen,103);ctx.quadraticCurveTo(294+widen,56,273+widen,45-lift);ctx.quadraticCurveTo(220,31-lift,198,20-lift*.6);ctx.lineTo(198,0);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.strokeStyle='#c5dce5';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(119-widen,36-lift);ctx.quadraticCurveTo(146,57-lift,180,54-lift);ctx.quadraticCurveTo(214,57-lift,241+widen,36-lift);ctx.stroke();
  ctx.strokeStyle='#5fe4ce';ctx.lineWidth=3;
  // Moving chest contour (not a numeric waveform or pace indicator).
  ctx.beginPath();ctx.moveTo(99-widen,106-lift);ctx.quadraticCurveTo(140-widen/2,71-lift,180,83-lift);ctx.quadraticCurveTo(220+widen/2,71-lift,261+widen,106-lift);ctx.stroke();
  ctx.strokeStyle='#81aac0';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(102-widen,136-lift*.55);ctx.quadraticCurveTo(180,108-lift,258+widen,136-lift*.55);ctx.stroke();
  ctx.restore();
}
function makeBreathingCue(parent,state){
  const wrap=item(parent,'div','');wrap.className='breathing-cue';wrap.setAttribute('role','group');wrap.setAttribute('aria-label','Simulated breathing movement');
  const canvas=item(wrap,'canvas','');canvas.width=360;canvas.height=180;canvas.setAttribute('aria-label','Animated chest movement — schematic');
  item(wrap,'small','Simulated chest movement');
  let snapshot={...state},start=performance.now(),frame,lastPaint=0;
  function tick(now){
    if(!wrap.isConnected)return;
    if(now-lastPaint>=40){lastPaint=now;if(!wrap.hidden&&wrap.getClientRects().length)paintBreathingDiagram(canvas,snapshot,now-start);}
    frame=requestAnimationFrame(tick);
  }
  paintBreathingDiagram(canvas,snapshot,0);frame=requestAnimationFrame(tick);
  return {node:wrap,canvas,update(next){snapshot={...next};start=performance.now();paintBreathingDiagram(canvas,snapshot,0);},stop(){cancelAnimationFrame(frame);}};
}
function treatmentVisualsAt(time){
  return call.events.filter(e=>e.time<=time&&e.plan?.device&&['oxygen','bronchodilator'].includes(e.key))
    .filter((e,i,all)=>!all.slice(i+1).some(x=>x.key===e.key))
    .map(e=>{
      const names={mask:'Non-rebreather mask',cannula:'Nasal cannula',nebulizer:'Nebulizer',spacer:'Inhaler with spacer'};
      const gap=e.key==='oxygen'&&call.reactiveOxygenGaps?.some(g=>g.start<=time&&(g.end===undefined||g.end>time));
      return {device:e.plan.device,name:names[e.plan.device]||e.plan.label,planLabel:e.plan.label,intended:e.plan.verification?.summary?.split(' • Allergy history')[0],status:gap?'Connection needs check':e.key==='oxygen'?'Setup recorded':'Treatment started',time:e.time};
    });
}
function renderTreatmentView(parent,time){
  const records=treatmentVisualsAt(time);
  if(!records.length){parent.hidden=true;return;}
  parent.hidden=false;parent.replaceChildren();parent.className='treatment-visual';parent.setAttribute('aria-label','Documented treatment setup');
  for(const record of records){
    const badge=item(parent,'div','');badge.className='treatment-visual-item';badge.dataset.device=record.device;
    // Icons are illustrations of the documented interface, not edits to
    // photographs or proof of ongoing flow, seal, mist or effectiveness.
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 56 56');svg.setAttribute('aria-hidden','true');
    const face='<path fill="#e1b99d" stroke="#ad7f66" stroke-width="1.6" d="M13 8Q36 2 42 18L45 28 39 31Q42 41 28 45L25 54H16L19 41Q7 31 13 8Z"/><circle cx="33" cy="21" r="1.6" fill="#3f342f"/>';
    const equipmentMarkup=record.device==='mask'?'<path d="M20 26L39 24 44 33 36 43 20 38Z" fill="#a3e7d9" stroke="#367d80" stroke-width="2"/><path d="M19 29L10 24M31 43V47" stroke="#367d80" stroke-width="2"/><rect x="24" y="47" width="12" height="8" rx="4" fill="#d4e9ed" stroke="#367d80"/>':record.device==='cannula'?'<path d="M8 23Q25 23 38 29L40 28V25M36 29V26M39 31Q42 45 48 54" fill="none" stroke="#6ce3ce" stroke-width="3" stroke-linecap="round"/>':record.device==='nebulizer'?'<path d="M24 30L38 26 43 34 36 42 24 37Z" fill="#a3e7d9" stroke="#367d80" stroke-width="2"/><path d="M33 40V45H42V54H29V45H33" fill="#c1e3e1" stroke="#367d80" stroke-width="1.5"/>':'<path d="M39 29H48V35H39" fill="#c1e3e1" stroke="#367d80" stroke-width="2"/><rect x="46" y="27" width="8" height="11" rx="2" fill="#83e4d0" stroke="#367d80"/>';
    svg.innerHTML=face+equipmentMarkup;badge.append(svg);
    const label=item(badge,'span','');item(label,'strong',parent.id==='bedsideTreatment'&&record.planLabel?record.planLabel:record.name);item(label,'small',record.status+' • +'+stamp(record.time));if(parent.id==='bedsideTreatment'&&record.intended)item(label,'small','Documented plan: '+record.intended).className='home-treatment-detail';
  }
  item(parent,'small','Equipment illustration · recorded setup only').className='treatment-visual-caption';
}
const visualFallbackStyle=document.createElement('style');
visualFallbackStyle.textContent=`
.breathing-cue{background:#0b2332;border:1px solid #476577;border-radius:8px;color:#e3f1f4;padding:3px;text-align:center;overflow:hidden}
.breathing-cue canvas{display:block;width:100%;height:auto;margin:0 auto}
.breathing-cue small{display:block;font-size:.67rem;line-height:1.2}
#portrait>.breathing-cue{position:absolute;right:4px;bottom:5px;width:min(42%,138px);pointer-events:none;z-index:1}
#regions{position:absolute;inset:0;z-index:2;pointer-events:none}#regions button{pointer-events:auto}
#portrait[data-video-playing=true]>.breathing-cue{display:none}
#portrait:not([data-video-playing=true]) #clip{visibility:hidden}
#fieldObservationRows .observation-media-stage{position:relative}#fieldObservationRows .observation-visual .breathing-cue{width:min(40%,142px);position:absolute;right:4px;bottom:4px;pointer-events:none}
#fieldObservationRows .observation-visual .breathing-cue[hidden]{display:none!important}
#fieldObservationRows .observation-media-stage.photo-unavailable .breathing-cue{position:static;width:100%;max-width:360px;margin:auto}
#fieldObservationRows .observation-media-stage.photo-unavailable img{display:none}
.treatment-visual[hidden]{display:none!important}.treatment-visual{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0;align-items:center}
.treatment-visual-item{display:flex;gap:4px;align-items:center;padding:3px 5px;border-radius:7px;background:#17394a;border:1px solid #426679;flex:1;min-width:120px}
.treatment-visual-item svg{width:38px;height:38px;flex:none}
.treatment-visual-item span{min-width:0;font-size:.76rem;line-height:1.2}
.treatment-visual-item strong,.treatment-visual-item small{display:block}
.treatment-visual-item small,.treatment-visual-caption{font-size:.68rem;color:#bfdce5;line-height:1.2}
.treatment-visual-caption{flex:1 1 100%}
#respVisualMode{font-size:.78rem;color:#c5dce5}
#respVideo{display:block;max-height:36dvh;object-fit:contain}#respVideo[hidden]{display:none!important}
#pulseDialog #beat{border:3px solid #689aac;transition:none;box-shadow:none;transform:scale(.88)}
#pulseDialog #beat.on{border-color:#d8fff5;box-shadow:0 0 0 5px #65ebcf66;transform:scale(1)}
#instrument #left[aria-pressed=true],#instrument #right[aria-pressed=true]{border-color:#65ebcf;color:#a3f2e1;background:#123e43}
`;
document.head.append(visualFallbackStyle);
const bedsideBreathing=makeBreathingCue(byId('portrait'),condition(call));
const bedsideTreatment=item(byId('portrait').parentElement,'div','');bedsideTreatment.id='bedsideTreatment';byId('portrait').after(bedsideTreatment);bedsideTreatment.hidden=true;
const clip = byId('clip');
const watch = byId('watch');
const examPrompt = 'Select a body region or use Assess.';
// One bounded attempt per opening, shared across patient and assessment views.
// A blocked clip stays on its animated fallback for this call until a learner
// deliberately retries. Successful compatible formats are reused across views.
const VIDEO_START_BUDGET=2500;
const clipAvailability=new Map();
function videoKey(path){return new URL(path,location.href).pathname.replace(/\.(mp4|webm)(?:\?.*)?$/,'');}
function videoSources(path,element){
  const key=videoKey(path),preferred=clipAvailability.get(key)?.format;
  const formats=['mp4','webm'];
  const supports={mp4:element.canPlayType('video/mp4; codecs="avc1.640028"'),webm:element.canPlayType('video/webm; codecs="vp8"')};
  formats.sort((a,b)=>(b===preferred)-(a===preferred)||Boolean(supports[b])-Boolean(supports[a]));
  return formats.map(format=>key+'.'+format);
}
function rememberVideoResult(path,available){
  const key=videoKey(path);
  if(available){clipAvailability.set(key,{blocked:false,format:path.includes('.webm')?'webm':'mp4'});}
  else clipAvailability.set(key,{...clipAvailability.get(key),blocked:true});
}
function videoWasBlocked(path){return clipAvailability.get(videoKey(path))?.blocked===true;}

let playbackId=0,playbackTimer,videoSession=null,videoRetryNeeded=false;
const clearVideoTimer=()=>clearTimeout(playbackTimer);
const patientClipPath=()=>'/vitals/assets/asthma-'+clip.dataset.state+'.mp4';
function preparePatientClip(state){
  if(clip.dataset.state===state)return;
  stopViewing();
  clip.dataset.state=state;
  videoRetryNeeded=videoWasBlocked(patientClipPath());
  if(videoRetryNeeded){clip.removeAttribute('src');clip.load();}
  else clip.src=videoSources(patientClipPath(),clip)[0];
  watch.disabled=false;watch.textContent=videoRetryNeeded?'↻ Retry video':'▶︎ Watch patient';
}
function stopViewing(message){
  delete byId('portrait').dataset.videoPlaying;
  playbackId++;videoSession=null;clearVideoTimer();
  clip.pause();
  if(clip.readyState>0&&!clip.error){try{clip.currentTime=0;}catch{}}
  byId('regions').hidden=false;
  watch.disabled=false;
  watch.textContent=videoRetryNeeded?'↻ Retry video':'▶︎ Watch patient';
  if(call.trip)return;
  byId('prompt').textContent=message||(videoRetryNeeded?'Video unavailable. Observe simulated chest movement or retry video.':examPrompt);
}
function videoFailed(id,reason){
  if(id!==playbackId||!videoSession)return;
  clearVideoTimer();
  if(!videoSession.revealed&&reason!=='NotAllowedError'&&reason!=='timeout'&&videoSession.index+1<videoSession.sources.length&&performance.now()+150<videoSession.deadline){
    videoSession.index++;
    attemptPlayback(true);
    return;
  }
  if(reason!=='NotAllowedError')rememberVideoResult(patientClipPath(),false);
  videoRetryNeeded=true;
  stopViewing(reason==='NotAllowedError'?'Watch simulated chest movement or tap Retry video to start footage.':'Video unavailable or interrupted. Observe simulated chest movement or retry video.');
}
function armVideoWatchdog(id){
  clearVideoTimer();
  if(!videoSession)return;
  const current=clip.currentTime,revealed=videoSession.revealed;
  playbackTimer=setTimeout(()=>{
    if(id!==playbackId||!videoSession)return;
    if(!videoSession.revealed||(!clip.ended&&(clip.paused||clip.currentTime<=current+0.05)))videoFailed(id,'timeout');
    else if(!clip.ended)armVideoWatchdog(id);
  },revealed?VIDEO_START_BUDGET:Math.max(0,videoSession.deadline-performance.now()));
}
async function attemptPlayback(reload){
  const id=++playbackId;clearVideoTimer();delete byId('portrait').dataset.videoPlaying;
  const src=videoSession.sources[videoSession.index];
  if(reload||clip.getAttribute('src')!==src){clip.src=src+(reload?'?retry='+Date.now():'');clip.load();}
  clip.muted=true;clip.playsInline=true;
  armVideoWatchdog(id);
  try{await clip.play();}
  catch(error){videoFailed(id,error?.name);}
}
function playPatient(intro=false){
  if(watch.hidden||call.finished||call.stopped||call.trip)return;
  if(intro&&videoWasBlocked(patientClipPath())){
    videoRetryNeeded=true;stopViewing();return;
  }
  const reload=videoRetryNeeded||Boolean(clip.error);
  videoSession={sources:videoSources(patientClipPath(),clip),index:0,revealed:false,deadline:performance.now()+VIDEO_START_BUDGET};
  byId('regions').hidden=true;watch.disabled=false;
  watch.textContent=intro?'Skip video':'Back to exam';
  byId('prompt').textContent='Observe simulated chest movement while video loads; the call clock is paused.';
  attemptPlayback(reload);
}
watch.onclick=()=>videoSession?stopViewing():playPatient();
clip.onended=()=>{videoRetryNeeded=false;stopViewing();};
clip.onerror=()=>{
  if(videoSession){videoFailed(playbackId,clip.error?.code===4?'NotSupportedError':'network');return;}
  // Failed preload does not block an initial user-initiated attempt.
  videoRetryNeeded=true;watch.disabled=false;watch.textContent='↻ Retry video';
};
function revealPatientFrame(id){
  if(id!==playbackId||!videoSession||clip.paused||clip.readyState<2||videoSession.revealed)return;
  videoSession.revealed=true;videoRetryNeeded=false;rememberVideoResult(clip.src,true);
  byId('portrait').dataset.videoPlaying='true';
  byId('prompt').textContent='Observe the patient. The call clock is paused.';
  armVideoWatchdog(id);
  if(typeof acknowledgePatientView==='function')acknowledgePatientView();
}
clip.onplaying=()=>{
  if(!videoSession)return;const id=playbackId;
  if(typeof clip.requestVideoFrameCallback==='function')clip.requestVideoFrameCallback(()=>revealPatientFrame(id));
};
clip.addEventListener('timeupdate',()=>{if(clip.currentTime>0)revealPatientFrame(playbackId);});
clip.onloadeddata=()=>{
  if(!videoSession){watch.disabled=false;if(!videoRetryNeeded){watch.textContent='▶︎ Watch patient';if(!call.trip&&!byId('regions').hidden)byId('prompt').textContent=examPrompt;}}
};
function selectArea(area) {
  if (byId('regions').hidden) stopViewing();
  const [title,...allKeys] = areas[area];
  const independent=typeof fieldMode==='function'&&fieldMode()==='independent';
  const keys=independent?allKeys.filter(k=>!(['history','reassess'].includes(k)||(k==='primary'&&area==='contact')||(k==='transport'&&area==='crew'))):allKeys;
  byId('areaTitle').textContent = independent&&area==='contact'?'Patient care':title;
  byId('areaTitle').parentElement.hidden=independent&&!keys.length;
  byId('controls').classList.toggle('bag',area === 'bag');
  for (const button of document.querySelectorAll('[data-area]')) {
    button.setAttribute('aria-pressed',String(button.dataset.area === area));
  }
  for (const key of Object.keys(actions)) {
    const button = byId('action-' + key);
    button.hidden = !keys.includes(key);
    if (key === 'history' && call.started.transport) {
      button.querySelector('span').textContent = 'Talk to patient';
      continue;
    }
    button.querySelector('span').textContent = typeof fieldMode==='function'&&fieldMode()==='independent'&&key==='primary'?'Inspect airway, breathing and circulation':typeof fieldMode==='function'&&fieldMode()==='independent'&&key==='reassess'?'Repeat individual observations':area === 'bag' && tools[key] ? tools[key][0] : actions[key][0];
    if(['primary','reassess'].includes(key))button.querySelector('small').textContent=typeof fieldMode==='function'&&fieldMode()==='independent'?'Choose checks':'+'+actions[key][1]+'s';
  }
  if(typeof selectDockWorkspace==='function')selectDockWorkspace(area==='bag'?'bag':area==='crew'?'home':'assess');
  if(typeof syncBagInventory==='function')syncBagInventory(area);
  if(typeof updateWorkspace==='function')updateWorkspace();
  if (byId('areaTitle').getBoundingClientRect().bottom > innerHeight - 100)
    byId('areaTitle').scrollIntoView({block:'center'});
}
function airway(e) {
  return e.exhausted ? 'Airway protection uncertain. ' : 'Airway patent. ';
}

// Stop before crediting an unfinished action. The focused BVM drill remains available.
call.onStop = e => {
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  stopViewing();
  byId('survey').hidden = true;
  byId('scene').hidden = false;
  byId('careView').hidden = byId('returnPark').hidden = true;
  byId('clock').textContent = '+' + stamp(e.time);
  item(byId('notes'),'li',stamp(e.time) + ' • ' + e.appearance);
  showPose(e,true);
  byId('stopCue').hidden = false;
  updateTrip();
  updatePartner();updateFieldChart();spontaneousTalk();if(typeof updateWorkspace==='function')updateWorkspace();
  byId('stopCue').focus();
};

function showPose(e, stopped = false) {
  const photo = byId(stopped ? 'stopPhoto' : 'patientStill');
  const location = call.trip ? 'cot' : 'park';
  const src = call.trip && e.pose === 'initial' ? 'ambulance.webp' : 'poses/'+location+'-'+e.pose+'.webp';
  byId('portrait').dataset.pose = e.pose;
  if (photo.getAttribute('src') === src) return;
  photo.hidden = true;
  photo.onload = () => { photo.hidden = false; };
  photo.onerror = () => { photo.hidden = true; };
  photo.src = src;
  if (call.trip) {
    byId('tripThumb').src = src;
    byId('examPatient').src = src;
  }
}
function show(e, text, keepPosition=false) {
  byId('assistBvm').hidden = !e.failing;
  showPose(e);bedsideBreathing.update(e);renderTreatmentView(bedsideTreatment,e.time);
  if(typeof trackPatientView==='function')trackPatientView(e);
  watch.hidden = e.exhausted || Boolean(call.trip);
  if (e.exhausted) stopViewing();
  const drug = byId('action-bronchodilator');
  if (e.failing && !call.started.bronchodilator) {
    drug.disabled = true;
    drug.querySelector('small').textContent = 'Unable to participate in this inhaled treatment';
  }
  byId('clock').textContent = '+' + stamp(e.time);
  byId('appearance').textContent = e.appearance;
  byId('patientTextAlternative').open=false;byId('patientTextCue').textContent=e.appearance;
  byId('patientTextAlternative').hidden=!(typeof fieldMode==='function'&&fieldMode()==='independent');
  if(!call.trip)preparePatientClip(e.clip);
  updatePartner();
  updateResponse();
  updateTrip();
  updateFieldChart();spontaneousTalk();if(typeof updateWorkspace==='function')updateWorkspace();
  const note = stamp(e.time) + ' • ' + text;
  byId('finding').textContent = note;
  item(byId('notes'),'li',note);
  if (!keepPosition && !e.observeRide && e.time && !document.querySelector('dialog[open]')) requestAnimationFrame(() => {
    if (byId('regions').hidden || byId('careView').hidden || call.finished || document.querySelector('dialog[open]')) return;
    const bounds = byId('finding').getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > innerHeight)
      byId('finding').scrollIntoView({block:'center'});
  });
}
byId('message').textContent = scenario.dispatch.text;
const variantSelector=byId('reactiveVariant');
variantSelector.value=call.reactiveVariant||'';
function updateVariantNotice(){
  byId('reactiveNotice').hidden=!call.reactiveVariant;
  byId('labHeader').hidden=!call.reactiveVariant;
  byId('labReviewLabel').hidden=!call.reactiveVariant;
  byId('standardReviewLabel').hidden=Boolean(call.reactiveVariant);
  byId('reactiveLab').open=Boolean(call.reactiveVariant);
}
variantSelector.onchange=()=>{
  call.reactiveVariant=Object.hasOwn(reactiveCases,variantSelector.value)?variantSelector.value:null;
  const url=new URL(location.href);
  if(call.reactiveVariant)url.searchParams.set('reactive',call.reactiveVariant);else url.searchParams.delete('reactive');
  history.replaceState(null,'',url);
  updateVariantNotice();
};
updateVariantNotice();
byId('arrive').onclick = ()=>{variantSelector.disabled=true;openSurvey();};
byId('returnPark').onclick = openSurvey;
byId('contactNow').onclick = approachPatient;
for (const [key,[label,seconds]] of Object.entries(actions)) {
  const button = item(byId('controls'),'button','');
  if (tools[key]) {
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + tools[key][1] + '"/></svg>';
  }
  item(button,'span',label);
  button.id = 'action-' + key;
  const status = item(button,'small',key === 'transport' ? 'Plan move' : key === 'history' ? '+10s each' : '+' + seconds + 's');
  button.onclick = () => {
    if (byId('regions').hidden) stopViewing();
    if (key === 'transport') return planMove();
    if (key === 'history') return openInterview();
    if (key === 'oxygen' || key === 'bronchodilator') return openTreatment(key);
    if (['bp','capno','monitor','lungs','glucose','bodytemp'].includes(key)) {
      byId('clip').pause();
      examine(key);
      return;
    }
    if (key === 'radial') {
      byId('pulseDialog').showModal();
      return;
    }
    const e = act(call,key);
    if (!e) return;

    if (Object.hasOwn(call.started,key)) {
      button.disabled = true;
      status.textContent = '✓ ' + stamp(e.time);
    }
    show(e,findings[key](e));

  };
}
for (const button of document.querySelectorAll('[data-area]')) {
  button.setAttribute('aria-label',button.dataset.workspace==='bag'?'Equipment':button.textContent.trim());
  button.onclick = () => selectArea(button.dataset.area);
}
selectArea('contact');
function returnToPatientHome(){
  if(call.finished||call.stopped||call.bvm||byId('careView').hidden)return;
  if(typeof rememberBagView==='function')rememberBagView();
  selectArea('contact');
  if(typeof selectDockWorkspace==='function')selectDockWorkspace('home');
  if(matchMedia('(max-width:739px)').matches)byId('chartDetails').open=false;
  const target=byId('patientTitle');
  target.scrollIntoView({block:'start'});
  target.focus({preventScroll:true});
}
byId('backToPatient').onclick=returnToPatientHome;
byId('openTalk').onclick=()=>{if(call.bvm?.inhale)return;if(byId('regions').hidden)stopViewing();openInterview();};
byId('finish').onclick = () => finishCall(false);
byId('endIncomplete').onclick=()=>finishCall(true);
function finishCall(incomplete) {
  if(call.finished||call.bvm?.inhale)return;
  const arrived=call.trip&&call.time>=call.trip.due;
  if(!incomplete&&(!arrived||!byId('handoff').value.trim())){
    byId('handoff').setCustomValidity('Record the bedside report before transferring care.');
    byId('handoff').reportValidity();
    return;
  }
  byId('handoff').setCustomValidity('');
  if (!confirm(incomplete?'End incomplete attempt? Any unfinished actions will remain incomplete in the debrief.':'Transfer care and review your decisions?'))return;
  finishPendingTalk();
  call.handoffComplete=Boolean(!incomplete&&arrived);
  byId('instructorRefs').hidden=false;
  call.finished = true;
  stopViewing();
  byId('scene').hidden = true;
  byId('report').hidden = false;
  reviewTrip();
  const checks = review(call);
  interviewReview();
  renderFocusedAssessmentReview();
  renderFieldModeReview();
  surveyReview();
  treatmentReview();
  ventilationReview();
  physicalReview();
  byId('teamReview').hidden = !call.assignments.length;
  for (const task of call.assignments) {
    const outcome = task.result ? stamp(task.due) + ' • ' + partnerResult(task.result)
      : task.canceled !== undefined ? 'Canceled at ' + stamp(task.canceled) : 'Unfinished at handoff';
    item(byId('partnerReport'),'li',stamp(task.assigned) + ' • ' + partnerTasks[task.key][0] + ' — ' + outcome);
  }
  byId('summary').textContent = stamp(call.time) + ' elapsed • ' + checks.filter(c => c[1]).length +
    ' of ' + checks.length + ' core actions observed';
  const end = condition(call);
  const initial = condition(newCall(call.reactiveVariant));
  let previous;
  for (const snapshot of [{time:0,...initial},...call.events]) {
    if (snapshot.stage === previous) continue;
    const row = item(byId('courseLog'),'li','');
    item(row,'strong',stamp(snapshot.time) + ' • ' + snapshot.stage);
    item(row,'span',snapshot.appearance + ' ' + snapshot.sounds);
    previous = snapshot.stage;
  }
  byId('response').textContent = (end.supported ? 'Chest rise was achieved with assisted breaths. Ventilation support is still needed. Review the response and handoff.'
    : end.arrest ? 'Spontaneous breathing stopped. Discuss when declining effort became apparent and what you would do before arrest.'
    : end.exhausted ? 'Breathing slowed as air entry and responsiveness declined. Discuss when to support ventilation and escalate care.'
    : end.sat > initial.sat && end.rr >= initial.rr
    ? 'Saturation rose while respiratory rate stayed high. Compare effort and air movement before judging improvement.'
    : end.clip === 'worsening' ? 'Distress increased. Review escalation, transport and repeat assessments.'
    : end.clip === 'improved' ? 'Breathing effort eased in this simulation. Review residual symptoms and ongoing monitoring.'
    : 'Distress persists. Review the timing of interventions and reassessment.') +
    ' This checklist records actions only. It does not grade timing or clinical competence.';
  for (const e of call.events.filter(e => e.measurement)) {
    item(byId('accuracy'),'p',stamp(e.time) + ' • ' + e.measurement + ' — ' + e.comparison);
  }
  for (const e of call.events.filter(e => e.key === 'radial'&&manualCountReference(e)!==null)) {
    const reference=manualCountReference(e);
    item(byId('accuracy'),'p',stamp(e.time) + ' • Your pulse estimate: ' + e.estimate +
      ' bpm. Simulated rate: ' + reference + ' bpm (count reference sampled at start). Difference: ' + Math.abs(reference-e.estimate) + ' bpm.' + (e.pulseRhythm?' Your rhythm finding: '+e.pulseRhythm+'. Simulated rhythm: regular.':''));
  }
  for (const [label,event,prompt] of checks) {
    item(byId('feedback'),'li',event ? stamp(event.time) + (event.partner ? ' • Partner • ' : ' • ') + label : 'Review • ' + label + '. ' + prompt);
  }
  for (const e of [{time:0,...initial}, ...call.events]) {
    const tr = item(byId('trend'),'tr','');
    for (const value of [stamp(e.time),e.sceneLabel || (e.partner ? 'Partner • ' + partnerTasks[e.key][0] : e.key ? actions[e.key][0] : 'Arrival'), trendReference(e,'rr'), trendReference(e,'pulse'), e.sat + '%']) item(tr,'td',value);
  }
  byId('note').textContent = byId('handoff').value.trim() || 'No handoff recorded.';
  renderCallOutcome();
  gradeAttempt(checks);
  decisionReview(checks);
  renderDecisionReplay();
  renderModelReview();
  renderReportCoaching();
  prepareCaseLesson(scenario.scenarioMetadata.id);
  byId('reportTitle').focus();
  window.scrollTo(0,0);
}
byId('handoff').oninput=()=>byId('handoff').setCustomValidity('');
byId('print').onclick = () => window.print();
byId('reset').onclick = () => { if (confirm('Discard this attempt?')) location.reload(); };
byId('retry').onclick = () => location.reload();

// Sample the rhythm at the start. Commit the simulated 15 seconds only on recording.
let frame, sample, pulseRhythm='', pulseObservationComplete=false;
const pulseRhythmButtons=[...byId('pulseRhythmGroup').querySelectorAll('[data-pulse-rhythm]')];
function validatePulseRecord(){
  byId('save').disabled=!(pulseObservationComplete&&byId('estimate').validity.valid&&pulseRhythm);
}
for(const button of pulseRhythmButtons)button.onclick=()=>{
  if(!pulseObservationComplete||button.disabled)return;
  pulseRhythm=pulseRhythm===button.dataset.pulseRhythm?'':button.dataset.pulseRhythm;
  for(const b of pulseRhythmButtons)b.setAttribute('aria-pressed',String(b.dataset.pulseRhythm===pulseRhythm));validatePulseRecord();
};
byId('estimate').oninput=validatePulseRecord;
function resetCount() {
  cancelAnimationFrame(frame);
  byId('beat').classList.remove('on');
  byId('countdown').textContent = 'Ready to count';
  byId('estimate').value = '';pulseRhythm='';pulseObservationComplete=false;
  for(const button of pulseRhythmButtons){button.disabled=true;button.setAttribute('aria-pressed','false');}
  byId('estimate').disabled = byId('save').disabled = true;
  byId('count').disabled = false;
}
byId('pulseDialog').onclose = resetCount;
byId('cancel').onclick = () => byId('pulseDialog').close();
document.addEventListener('visibilitychange', () => {
  if (document.hidden && byId('pulseDialog').open) resetCount();
});
byId('count').onclick = () => {
  resetCount();
  byId('count').disabled = true;
  sample = condition(call).pulse;
  const start = performance.now();
  function tick() {
    const ms = performance.now() - start;
    if (ms < 15000) {
      // A broad high-contrast expansion marks each sampled pulse. No label
      // exposes the rate and the period remains the authored sample.
      const period=60000/sample;
      byId('beat').classList.toggle('on', ms % period < period*.42);
      const label = Math.ceil((15000-ms)/1000) + ' seconds left';
      if (byId('countdown').textContent !== label) byId('countdown').textContent = label;
      frame = requestAnimationFrame(tick);
    } else {
      byId('beat').classList.remove('on');
      byId('countdown').textContent = 'Count complete';
      pulseObservationComplete=true;byId('estimate').disabled = byId('count').disabled = false;
      for(const button of pulseRhythmButtons)button.disabled=false;validatePulseRecord();
      byId('estimate').focus();
    }
  }
  tick();
};
byId('pulseForm').onsubmit = event => {
  event.preventDefault();
  if (byId('save').disabled||!pulseObservationComplete||!pulseRhythm||!byId('estimate').validity.valid) return;
  const e = act(call,'radial');
  if (!e) return;
  e.sample = sample;
  e.estimate = byId('estimate').valueAsNumber;e.pulseRhythm=pulseRhythm;
  byId('pulseDialog').close();
  show(e,'Your radial pulse estimate: ' + e.estimate + ' bpm • '+e.pulseRhythm+' rhythm.',true);
};

function partnerResult(event) {
  if (event.key === 'monitor') {
    return vitals(event) + ' • RR ' + event.rr + '/min • BP ' + event.sys + '/' + event.dia + ' mmHg';
  }
  return event.plan ? event.plan.label + ' • ' + findings[event.key](event) : findings[event.key](event);
}

function updatePartner() {
  const task = call.pending||call.assignments.at(-1);
  if (!task) return;
  for(const finished of call.assignments){
    if(finished.result&&!finished.logged){
      const message=stamp(finished.due)+' • '+partnerResult(finished.result);
      item(byId('notes'),'li','Partner • '+message);
      finished.logged=true;
      appendTalk('Partner',partnerResult(finished.result),finished.result.time,'unprompted');
    }
  }
  const label = partnerTasks[task.key][0];
  const remaining = task.due - call.time;
  const queued=(call.partnerQueue||[]).map(next=>partnerTasks[next.key][0]);
  let message;
  if (task.result) {
    message = stamp(task.due) + ' • ' + partnerResult(task.result);
  } else if (task.canceled !== undefined) {
    message = 'Available • Task canceled';
  } else {
    message = label + ' • ' + remaining + 's left'+(queued.length?' • Next: '+queued.join(', '):'');
  }
  byId('partnerStatus').textContent = message;
  byId('partnerUpdate').textContent = 'Partner • ' + message;
  byId('manage').textContent = call.pending ? 'Manage' : 'Assign task';
  for(const key of Object.keys(partnerTasks)){
    const button=byId('action-'+key),busy=delegatedKey(call,key),oneTime=key==='als'||key==='oxygen',started=oneTime&&Object.hasOwn(call.started,key);
    button.disabled=busy||started;
    button.querySelector('small').textContent=busy?(call.pending?.key===key?'Partner working':'Partner queued'):started?'✓ '+stamp(call.started[key]):'+'+actions[key][1]+'s';
    button.title=busy?'Partner has this task assigned. Wait for the report or cancel the task(s).':started?'Already completed in this call.':'';
  }
  if(typeof renderTalkTasks==='function')renderTalkTasks();
  if(typeof updateDockStatus==='function')updateDockStatus();
}

const teamDialog = byId('teamDialog');
function openPartnerTasks() {
  if (byId('regions').hidden) stopViewing();
  const task = call.pending;
  byId('teamPrompt').textContent = task ? byId('partnerStatus').textContent : 'What should your partner do?';
  byId('busy').hidden = !task;
  byId('orders').hidden = Boolean(task);
  byId('cancelTask').textContent=(call.partnerQueue||[]).length?'Cancel active and queued tasks':'Cancel task';
  if (task) byId('waitForTask').textContent = 'Wait ' + (task.due-call.time) + 's for report';
  for (const key of Object.keys(partnerTasks)) {
    byId('assign-' + key).disabled = Boolean(task || Object.hasOwn(call.started,key));
  }
  if(!teamDialog.open)teamDialog.showModal();
}
byId('manage').onclick=openPartnerTasks;
byId('closeTeam').onclick = () => teamDialog.close();
for (const [key,[label,duration]] of Object.entries(partnerTasks)) {
  const order = item(byId('orders'),'button',label);
  order.id = 'assign-' + key;
  item(order,'small',duration + 's');
  order.onclick = () => {
    if (key === 'oxygen') {
      // A canceled setup returns to the assignment menu. Accepted orders
      // close the menu and let the trainee continue patient care.
      const therapy=byId('therapy');
      therapy.addEventListener('close',()=>{if(!call.stopped&&!call.finished&&!call.bvm&&!call.pending&&teamDialog.open)openPartnerTasks();else if(teamDialog.open)teamDialog.close();},{once:true});
      return openTreatment(key,true);
    }
    if (!delegate(call,key)) return;
    item(byId('notes'),'li',stamp(call.time) + ' • Partner accepted: ' + label);
    appendTalk('Partner','Accepted: '+label,call.time,'unprompted');
    teamDialog.close();
    updatePartner();
  };
}
byId('cancelTask').onclick = () => {
  if (!call.pending) return;
  for(const task of [call.pending,...(call.partnerQueue||[])])item(byId('notes'),'li',stamp(call.time) + ' • Canceled: ' + partnerTasks[task.key][0]);
  cancelTask(call);
  teamDialog.close();
  updatePartner();
};
byId('waitForTask').onclick = () => {
  const task = call.pending;
  if (!task) return;
  const start=call.time,startCount=call.events.length,startSequence=call.documentationSequence||0;
  if (!advance(call,task.due)) return;
  if(task.result)task.result.timeDecision={label:'Wait for partner report',start,startCount,startSequence,elapsed:call.time-start};
  teamDialog.close();
  show(task.result,'Waited for partner report.',true);
};
