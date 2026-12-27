'use strict';

// Findings are scripted for this patient. Re-examination takes a fresh snapshot.
const examRegions = {
  head:[
    ['voice','Speak to the patient',e=>e.failing?'Barely responds to voice.':e.exhausted?'Opens eyes briefly. No verbal response.':e.critical?'Looks at you and answers one word at a time.':e.clip==='improved'?'Alert, calmer and responding in sentences.':'Alert and anxious. Turns toward your voice.'],
    ['airway','Inspect mouth and airway',e=>airway(e)+'No visible foreign body or tongue swelling.'],
    ['bodytemp','Measure forehead temperature'],
    ...['Left','Right'].map(side=>['eye'+side,side+' eye • Apply penlight',()=>side+' pupil constricts. The opposite pupil constricts with it. Pupils appear equal.'])
  ],
  neck:[
    ['veins','Inspect jugular veins',()=> 'No visible jugular venous distention in this position.'],
    ['trachea','Check tracheal position',()=> 'Trachea feels midline.'],
    ['neckEffort','Watch neck muscles',e=>e.exhausted?'Weak neck muscle movement with shallow breaths.':e.clip==='improved'?'Minimal neck muscle use.':'Neck muscles tighten with inspiration.']
  ],
  chest:[
    ['expansion','Compare chest expansion',e=>e.exhausted?'Very slight rise on both sides.':e.critical?'Both sides rise less with each effort.':'Equal chest rise on both sides.'],
    ['effort','Inspect for retractions',e=>e.exhausted?'Less movement between the ribs. Breaths are shallow.':e.clip==='improved'?'Minimal pulling between the ribs.':e.critical?'Deep pulling above the sternum and between the ribs.':'Intercostal retractions with prolonged expiration.'],
    ['respirations','Count respirations',null,30],
    ['lungs','Listen to both lungs']
  ],
  abdomen:[
    ['distention','Inspect for distention',()=> 'Abdomen is not distended.'],
    ...['Right upper','Left upper','Right lower','Left lower'].map((q,i)=>['quadrant'+i,'Palpate • '+q,e=>q+' quadrant feels soft without rigidity. '+(e.exhausted?'Too drowsy to report tenderness reliably.':'No tenderness reported.')])
  ],
  limbs:[
    ['quality','Compare radial pulses',e=>e.exhausted?'Weak on both sides.':'Equal and readily palpable on both sides.'],
    ['radial','Count radial pulse'],
    ['edema','Check both ankles for edema',()=> 'No swelling or pitting at either ankle.'],
    ['refill','Test capillary refill',null,10],
    ['bp','Take manual blood pressure'],
    ['monitor','Apply pulse oximeter'],
    ['glucose','Measure blood glucose']
  ],
  skin:[
    ['color','Inspect skin color',e=>e.clip==='worsening'?'Pale compared with her arrival appearance.':'Skin appears pink.'],
    ['temperature','Feel skin temperature',e=>e.exhausted?'Hands feel cool.':'Skin feels warm.'],
    ['moisture','Check moisture',e=>e.clip==='improved'?'Light moisture at the hairline.':'Sweat beads on the forehead. Skin feels damp.']
  ]
};
const physical = byId('physical');
const examPatient = byId('examPatient');
function useExamLabels() { byId('anatomy').classList.add('fallback'); }
examPatient.addEventListener('error',useExamLabels);
examPatient.addEventListener('load',()=>byId('anatomy').classList.remove('fallback'));
if (examPatient.complete && !examPatient.naturalWidth) useExamLabels();
const examTask = byId('examTask');
const examFinding = byId('examFinding');
let examFrame;
const anatomy=byId('anatomy'),homeExamMap=byId('homeExamMap'),homeViewSwitch=byId('homeViewSwitch');
let homeMapOrigin=null;
function isHomeBodyView(){return byId('careView').dataset.patientView==='body';}
function placeExamMap(inHome){
  const host=inHome?homeExamMap:byId('examMap');
  if(anatomy.parentElement!==host)host.append(anatomy);
}
function setHomePatientView(body){
  if(call.finished||call.stopped||call.bvm||byId('scene').hidden||byId('careView').hidden)return;
  if(body)stopViewing();
  byId('careView').dataset.patientView=body?'body':'patient';
  homeExamMap.hidden=!body;
  homeViewSwitch.textContent=body?'Patient view':'Body map';
  homeViewSwitch.setAttribute('aria-expanded',String(body));
  placeExamMap(body&&!physical.open);
}
homeViewSwitch.onclick=()=>setHomePatientView(!isHomeBodyView());
function clearExamTask() {
  cancelAnimationFrame(examFrame);
  examTask.replaceChildren();byId('backExamRegion').hidden=true;
  byId('examButtons').inert = false;
  byId('examButtons').style.display = '';
}
function examMap() {
  placeExamMap(false);
  clearExamTask();
  byId('examDetail').hidden = true;
  byId('examMap').hidden = false;
  physical.scrollTop = 0;
}
function openPhysicalExam(origin=null){
  if(call.finished||call.stopped||call.bvm||byId('careView').hidden)return false;
  homeMapOrigin=origin;
  stopViewing();
  examMap();
  if(!physical.open)physical.showModal();
  return true;
}
byId('openExam').onclick=()=>openPhysicalExam();
byId('examClose').onclick = () => physical.close();
physical.addEventListener('close',()=>{
  clearExamTask();
  if(isHomeBodyView())placeExamMap(true);
  if(homeMapOrigin&&!document.querySelector('dialog[open]')&&!(typeof workspaceSwitching!=='undefined'&&workspaceSwitching)){
    const origin=homeMapOrigin;homeMapOrigin=null;
    requestAnimationFrame(()=>{
      if(isHomeBodyView()&&!call.finished&&!call.stopped&&!call.bvm&&!document.querySelector('dialog[open]'))origin.focus({preventScroll:true});
    });
  }
});
byId('allRegions').onclick = examMap;byId('backExamRegion').onclick=()=>{clearExamTask();examFinding.textContent='';byId('regionTitle').focus();};
document.addEventListener('visibilitychange',()=>{
  if (document.hidden && physical.open) physical.close();
});
byId('anatomy').addEventListener('click',event=>{
  const site = event.target.closest('[data-site]');
  if (site) anatomy.querySelector('[data-zone="'+site.dataset.site+'"]').click();
});
for (const zone of anatomy.querySelectorAll('[data-zone]')) {
  zone.onclick = () => {
    if(!physical.open&&!openPhysicalExam(zone))return;
    placeExamMap(false);
    byId('examMap').hidden = true;
    byId('examDetail').hidden = false;
    byId('regionTitle').textContent = zone.textContent;
    byId('examClock').textContent = '+'+stamp(call.time);
    examFinding.textContent = '';
    const buttons = byId('examButtons');
    buttons.replaceChildren();
    for (const check of examRegions[zone.dataset.zone]) {
      const [id,label,read,seconds=5] = check;
      const independent=typeof fieldMode==='function'&&fieldMode()==='independent';
      if(independent&&['expansion','neckEffort'].includes(id))continue;
      const control = item(buttons,'button','');
      control.dataset.exam = id;
      const action = byId('action-'+id);
      control.disabled = Boolean(action?.disabled);
      item(control,'small',control.disabled?'Partner working — wait or cancel':'+'+(action ? actions[id][1] : seconds)+'s');
      item(control,'span',independent&&id==='effort'?'Observe chest movement and effort':label);
      control.onclick = () => {
        if(typeof fieldMode==='function'&&fieldMode()==='independent'&&['expansion','effort','neckEffort'].includes(id)){openLinkedFieldPart('airway');return;}
        if(independent&&id==='color'){openLinkedFieldPart('circulation');return;}
        if(id.startsWith('eye')){pupilExam(check);return;}
        if (action) {
          const target=byId(id==='radial'?'pulseDialog':'instrument');
          target.addEventListener('close',()=>{
            if(!physical.open||call.finished||call.stopped||call.bvm)return;
            byId('examClock').textContent='+'+stamp(call.time);
            const row=observedFindings(call.events).filter(r=>r.key===({monitor:'spo2',radial:'pulse'})[id]||r.key===id).at(-1);
            if(row)examFinding.textContent=stamp(row.time)+' • '+row.label+': '+row.value;
          },{once:true});
          openMeasurement(id);
        } else if (read) recordExam(check);
        else timedExam(check);
      };
    }
    byId('regionTitle').focus();
    physical.scrollTop = 0;
  };
}
function openLinkedFieldPart(part){
  const field=byId('fieldAssessment');
  if(field.open){physical.close();openFieldAssessment();}
  else {
    const region=[...physical.querySelectorAll('[data-zone]')].find(z=>z.textContent===byId('regionTitle').textContent);
    physical.close();
    field.addEventListener('close',()=>{
      if(!call.stopped&&!call.finished&&!call.bvm&&!physical.open&&!(typeof workspaceSwitching!=='undefined'&&workspaceSwitching)){physical.showModal();region?.click();}
    },{once:true});
    openFieldAssessment();
  }
  field.querySelector('[data-field-part='+part+']')?.click();
}
function recordExam([id,label,read,seconds=5],estimate,observations,measurementReference) {
  clearExamTask();
  if (!advance(call,call.time+seconds)) return;
  const e = {time:call.time,sceneLabel:label,examId:id,...condition(call)};
  if (id==='respirations') {
    e.estimate = estimate;
    if(Number.isFinite(measurementReference))e.measurementReference=measurementReference;
    e.examText = 'Your respiratory rate • '+estimate+'/min'+(observations.length?' • '+observations.join(' • '):'');
  } else if (id==='refill') {
    e.examText = 'Your refill finding • '+estimate;
  } else if(id.startsWith('eye')) {
    e.examText='Your pupil finding • '+estimate;
    e.eyeReference=read(e);
  } else e.examText = typeof fieldMode==='function'&&fieldMode()==='independent'&&id==='airway'?read(e).replace(/^(?:Airway patent\. |Airway protection uncertain\. )/,''):read(e);
  call.events.push(e);
  show(e,label+' • '+e.examText);
  byId('examClock').textContent = '+'+stamp(e.time);
  examFinding.textContent = e.examText;
  examFinding.scrollIntoView({block:'nearest'});
  if (e.failing) physical.close();
}
// Present the existing bilateral response as an interactive visual rather than
// announcing the answer. No new neurologic state or scored clinical rule.
function pupilExam(check){
  const [id,label]=check,side=id==='eyeLeft'?'Left':'Right';
  clearExamTask();byId('backExamRegion').hidden=false;byId('examButtons').style.display='none';examFinding.textContent='';
  item(examTask,'h3','Pupil examination');
  const switchEye=item(examTask,'button','Examine '+(side==='Left'?'right':'left')+' eye instead');switchEye.type='button';switchEye.onclick=()=>pupilExam(examRegions.head.find(e=>e[0]===(side==='Left'?'eyeRight':'eyeLeft')));
  item(examTask,'p','Compare both pupils before, during and after shining the penlight.');
  const eyes=item(examTask,'div','');eyes.id='penlight';eyes.setAttribute('role','img');eyes.setAttribute('aria-label','Simulated left and right pupils; text alternative below');
  for(const name of ['Right','Left']){
    const eye=item(eyes,'div','');eye.className='pupil-eye';
    const iris=item(eye,'span','');iris.dataset.eye=name;iris.setAttribute('aria-hidden','true');
    item(eye,'small','Patient '+name.toLowerCase());
  }
  const light=item(examTask,'button','Shine penlight on '+side.toLowerCase()+' eye');light.id='pupilLight';light.type='button';light.setAttribute('aria-pressed','false');
  const alt=item(examTask,'details','');item(alt,'summary','Text alternative (if visual observation is unavailable)');
  const cue=item(alt,'p','Both pupils appear equal before the light is applied.');cue.setAttribute('role','status');
  const group=item(examTask,'div','');group.className='quick-picks';group.setAttribute('role','group');group.setAttribute('aria-label','Pupil response finding');
  let lit=false,observed=false,selected='';
  const options=['Both pupils constrict','Only the illuminated pupil constricts','Neither pupil constricts','Unable to assess'];
  const save=item(examTask,'button','Record finding');save.id='saveExam';save.type='button';save.disabled=true;
  const validate=()=>{save.disabled=!(observed&&!lit&&selected);};
  for(const option of options){
    const button=item(group,'button',option);button.type='button';button.setAttribute('aria-pressed','false');
    button.onclick=()=>{selected=selected===option?'':option;for(const b of group.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.textContent===selected));validate();};
  }
  light.onclick=()=>{
    lit=!lit;observed=true;eyes.classList.toggle('illuminated',lit);
    eyes.querySelector('[data-eye='+side+']').classList.toggle('lit',lit);
    light.setAttribute('aria-pressed',String(lit));light.textContent=lit?'Remove penlight':'Shine penlight on '+side.toLowerCase()+' eye';
    cue.textContent=lit?'Both pupils constrict while the light is applied.':'Both pupils return toward their resting size.';
    validate();
  };
  save.onclick=()=>{if(!save.disabled&&physical.open&&!call.finished&&!call.stopped&&!call.bvm)recordExam(check,selected);};
}
// Each 6 x 6 sheet holds one stabilized chest rise and return cropped from
// the existing 24 fps asthma video. Source windows (zero-based, inclusive):
// arrival 35–74, improved 41–80, worsening 0–39. Four frames overlap at the
// seam. Use elapsed time, not frame counts or video end/seek events, for pace.
function breathFrame(elapsed,rate,irregular=false) {
  if (rate<=0) return 0;
  return Math.min(35,Math.floor(36*breathingPhase(elapsed,rate,irregular)));
}

function respiratoryExam(check,sample) {
  const stopIn = (arrestTime(call)-call.time)*1000;
  const duration = check[3]*1000;
  const view=sample.clip;
  const footageAvailable=!call.trip&&!sample.exhausted&&!sample.failing&&!sample.arrest&&!sample.supported&&['arrival','improved','worsening'].includes(view);
  // Only when the learner just recorded an independent visual breathing
  // assessment is a rate-only measurement offered. Never carry old answers
  // forward as newly observed or set a finding on the learner's behalf.
  const prior=typeof fieldMode==='function'&&fieldMode()==='independent'?
    call.events.filter(e=>e.examId&&e.fieldFindings?.breathing&&e.time===call.time&&(e.documentedAt??e.time)===call.time).at(-1):null;
  item(examTask,'p',prior?'Watch the chest for 30 seconds and count each rise. You already recorded breathing effort and rhythm; record the rate alone or make new observations.':'Watch the chest for 30 seconds. Count each rise, then enter breaths per minute, rhythm and effort.');
  const screen = item(examTask,'canvas','Patient breathing');
  screen.id = 'respVideo';
  screen.hidden=false;
  screen.width = 360;
  screen.height = 240;
  screen.setAttribute('aria-label','Close view of simulated chest movement');
  const ctx = screen.getContext('2d');
  const mode=item(examTask,'small','Animated chest view • count each rise');mode.id='respVisualMode';
  const clock = item(examTask,'strong','00:00 / 00:30');
  clock.id = 'respClock';
  const start = item(examTask,'button','Start counting');
  start.id = 'startExam';
  // The schematic is instantly available, even if the footage asset fails.
  // If the real chest sprite arrives before Start, prefer it; never switch
  // sources mid-count. The sampled rate and source are frozen for the count.
  let sheet,last=-1,decoded=false,useFootage=false,counting=false;
  const switchView=item(examTask,'button','Use animated chest view');switchView.type='button';switchView.id='respSwitchVisual';switchView.hidden=true;
  switchView.onclick=()=>{
    if(counting||!decoded)return;
    useFootage=!useFootage;last=-1;mode.textContent=useFootage?'Patient chest footage • count each rise':'Animated chest view • count each rise';
    switchView.textContent=useFootage?'Use animated chest view':'Use patient chest footage';paint(0);
  };
  function paint(elapsed){
    if(useFootage){
      const frame=breathFrame(elapsed,sample.rr,sample.failing);
      if(last!==frame){ctx.drawImage(sheet,(frame%6)*360,Math.floor(frame/6)*240,360,240,0,0,360,240);last=frame;}
    }else paintBreathingDiagram(screen,sample,elapsed);
  }
  paint(0);
  if(footageAvailable&&ctx){
    sheet=new Image();
    sheet.onload=()=>{
      if(counting||!screen.isConnected||!physical.open||sheet.naturalWidth!==2160||sheet.naturalHeight!==1440)return;
      decoded=true;useFootage=!videoWasBlocked('/vitals/assets/asthma-'+view+'.mp4');
      mode.textContent=useFootage?'Patient chest footage • count each rise':'Animated chest view • count each rise';
      switchView.hidden=false;switchView.textContent=useFootage?'Use animated chest view':'Use patient chest footage';paint(0);
    };
    sheet.onerror=()=>{if(!counting&&screen.isConnected&&physical.open)mode.textContent='Animated chest view • footage unavailable';};
    sheet.src='breathing/'+view+'.webp';
  }

  function response() {
    clock.textContent = '00:30 • Observation complete';
    start.hidden = true;switchView.hidden=true;
    screen.hidden = true;mode.hidden=true;
    const answer = item(examTask,'input','');
    answer.id = 'examAnswer';
    answer.type = 'number';
    answer.min = 0;
    answer.max = 150;
    answer.required = true;
    answer.placeholder = 'Breaths per minute';
    answer.setAttribute('aria-label',answer.placeholder);
    function choices(id,title,options) {
      const select = item(examTask,'select','');
      select.id = id;
      select.setAttribute('aria-label',title);
      item(select,'option',title).value = '';
      for (const option of options) item(select,'option',option);
      return select;
    }
    const rhythm = choices('respRhythm','Select rhythm',['Regular','Irregular','Uncertain']);
    const effort = choices('respEffort','Select effort',['Unlabored','Labored','Weak or shallow','Uncertain']);
    const save = item(examTask,'button','Record finding');
    save.id = 'saveExam';
    save.disabled = true;
    let rateOnly=Boolean(prior);
    const validate=()=>{save.disabled=!(answer.validity.valid&&(rateOnly||Boolean(rhythm.value&&effort.value)));};
    if(prior){
      const earlier=item(examTask,'div','');earlier.className='prior-breathing';earlier.setAttribute('aria-label','Earlier recorded breathing observation');
      item(earlier,'strong','Already recorded • +'+stamp(prior.time));
      item(earlier,'p',prior.fieldFindings.breathing);
      const choice=item(earlier,'button','Update effort and rhythm');choice.type='button';choice.id='respRateOnly';choice.setAttribute('aria-expanded','false');
      const status=item(earlier,'small','Record the rate only, or update effort and rhythm if they changed.');status.setAttribute('role','status');
      const sync=()=>{choice.setAttribute('aria-expanded',String(!rateOnly));choice.textContent=rateOnly?'Update effort and rhythm':'Keep earlier observation';status.textContent=rateOnly?'Record the rate only, or update effort and rhythm if they changed.':'Choose fresh effort and rhythm below.';rhythm.disabled=effort.disabled=rateOnly;rhythm.hidden=effort.hidden=rateOnly;validate();};
      choice.onclick=()=>{rateOnly=!rateOnly;sync();};sync();
      examTask.insertBefore(earlier,rhythm);
    }
    for (const input of [answer,rhythm,effort]) input.oninput = validate;
    save.onclick = ()=>recordExam(check,answer.valueAsNumber,rateOnly?[]:[rhythm.value,effort.value],sample.rr);
    answer.focus();
  }
  start.onclick = ()=>{
    start.disabled = true;counting=true;switchView.hidden=true;
    screen.scrollIntoView({block:'nearest'});
    const t = performance.now();
    function tick() {
      if (!physical.open || !screen.isConnected) return;
      const elapsed = performance.now()-t;
      if (elapsed>=stopIn && stopIn<=duration) {
        advance(call,call.time+stopIn/1000);
        return;
      }
      if (elapsed>=duration) return response();
      paint(elapsed);
      const time = stamp(Math.floor(elapsed/1000))+' / 00:30';
      if (clock.textContent!==time) clock.textContent=time;
      examFrame = requestAnimationFrame(tick);
    }
    tick();
  };
}

function timedExam(check) {
  const [id,,,seconds] = check;
  const sample = condition({...call,time:Math.min(call.time+seconds,arrestTime(call)-1)});
  byId('examButtons').style.display = 'none';byId('backExamRegion').hidden=false;
  examFinding.textContent = '';
  if (id==='respirations') return respiratoryExam(check,sample);
  const duration = sample.exhausted ? 8200 : 6400;
  item(examTask,'p','Apply pressure to the fingertip for five seconds, then watch the color return after release.');
  const target = item(examTask,'div','');
  target.className = 'target nail flushed';
  const cue = item(examTask,'strong','Ready');
  const start = item(examTask,'button','Press fingertip');
  start.id = 'startExam';
  const answer = item(examTask,'select','');
  answer.id = 'examAnswer';
  answer.setAttribute('aria-label','Capillary refill');
  for (const choice of ['Choose your finding','Under 2 seconds','2 seconds or longer']) item(answer,'option',choice);
  const save = item(examTask,'button','Record finding');
  save.id='saveExam';
  answer.disabled = save.disabled = true;
  answer.oninput = ()=>{ save.disabled = !answer.selectedIndex; };
  save.onclick = ()=>recordExam(check,answer.value);
  start.onclick = ()=>{
    start.disabled = true;
    const t = performance.now();
    function tick() {
      if (!physical.open || !target.isConnected) return;
      const elapsed = performance.now()-t;
      if (elapsed >= duration) {
        target.classList.add('flushed');
        cue.textContent = 'Color has returned.';
        answer.disabled = false;
        answer.focus();
        return;
      }
      target.classList.remove('flushed');
      cue.textContent = elapsed<5000 ? 'Pressure • '+Math.ceil((5000-elapsed)/1000)+'s' : 'Released • Watch color';
      examFrame = requestAnimationFrame(tick);
    }
    tick();
  };
}
function physicalReview() {
  for (const e of call.events.filter(x=>x.examId)) {
    byId('examReport').hidden = false;
    const comparison = e.examId==='respirations' ? ' • Simulated RR '+(e.measurementReference??e.rr)+'/min'+((e.measurementReference??e.rr)%2 ? ' (a 30-second count can differ by one breath/min)' : '') :
      e.examId==='refill' ? ' • Simulated refill '+(e.exhausted?'3.2':'1.4')+' seconds' : e.eyeReference?' • Simulated exam: '+e.eyeReference:'';
    item(byId('examLog'),'li',stamp(e.time)+' • '+e.sceneLabel+' • '+e.examText+comparison);
  }
}
