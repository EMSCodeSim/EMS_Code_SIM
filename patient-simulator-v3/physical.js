'use strict';

// Findings are scripted for this patient. Re-examination takes a fresh snapshot.
const examRegions = {
  head:[
    ['voice','Speak to the patient',e=>e.failing?'Barely responds to voice.':e.exhausted?'Opens eyes briefly. No verbal response.':e.critical?'Looks at you and answers one word at a time.':e.clip==='improved'?'Alert, calmer and responding in sentences.':'Alert and anxious. Turns toward your voice.'],
    ['airway','Inspect mouth and airway',e=>airway(e)+'No visible foreign body or tongue swelling.'],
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
    ['monitor','Apply pulse oximeter']
  ],
  skin:[
    ['color','Inspect skin color',e=>e.clip==='worsening'?'Pale compared with her arrival appearance.':'Skin appears pink.'],
    ['temperature','Feel skin temperature',e=>e.exhausted?'Hands feel cool.':'Skin feels warm.'],
    ['moisture','Check moisture',e=>e.clip==='improved'?'Light moisture at the hairline.':'Sweat beads on the forehead. Skin feels damp.']
  ]
};
const physical = byId('physical');
const examTask = byId('examTask');
const examFinding = byId('examFinding');
let examFrame;
function clearExamTask() {
  cancelAnimationFrame(examFrame);
  examTask.replaceChildren();
  byId('examButtons').inert = false;
  byId('examButtons').style.display = '';
}
function examMap() {
  clearExamTask();
  byId('examDetail').hidden = true;
  byId('examMap').hidden = false;
  physical.scrollTop = 0;
}
byId('openExam').onclick = () => {
  stopViewing();
  examMap();
  physical.showModal();
};
byId('examClose').onclick = () => physical.close();
physical.addEventListener('close',clearExamTask);
byId('allRegions').onclick = examMap;
document.addEventListener('visibilitychange',()=>{
  if (document.hidden && physical.open) physical.close();
});
for (const site of physical.querySelectorAll('[data-site]')) {
  site.onclick = () => physical.querySelector('[data-zone="'+site.dataset.site+'"]').click();
}
for (const zone of physical.querySelectorAll('[data-zone]')) {
  zone.onclick = () => {
    byId('examMap').hidden = true;
    byId('examDetail').hidden = false;
    byId('regionTitle').textContent = zone.textContent;
    byId('examClock').textContent = '+'+stamp(call.time);
    examFinding.textContent = '';
    const buttons = byId('examButtons');
    buttons.replaceChildren();
    for (const check of examRegions[zone.dataset.zone]) {
      const [id,label,read,seconds=5] = check;
      const control = item(buttons,'button','');
      control.dataset.exam = id;
      const action = byId('action-'+id);
      control.disabled = Boolean(action?.disabled);
      item(control,'small',control.disabled?'Partner busy':'+'+(action ? actions[id][1] : seconds)+'s');
      item(control,'span',label);
      control.onclick = () => {
        if (action) {
          physical.close();
          selectArea(id==='lungs'?'chest':id==='bp'?'arm':'hand');
          action.click();
        } else if (read) recordExam(check);
        else timedExam(check);
      };
    }
    byId('regionTitle').focus();
    physical.scrollTop = 0;
  };
}
function recordExam([id,label,read,seconds=5],estimate) {
  clearExamTask();
  if (!advance(call,call.time+seconds)) return;
  const e = {time:call.time,sceneLabel:label,examId:id,...condition(call)};
  if (id==='respirations') {
    e.estimate = estimate;
    e.examText = 'Your respiratory rate • '+estimate+'/min';
  } else if (id==='refill') {
    e.examText = 'Your refill finding • '+estimate;
  } else e.examText = read(e);
  call.events.push(e);
  show(e,label+' • '+e.examText);
  byId('examClock').textContent = '+'+stamp(e.time);
  if (id.startsWith('eye')) {
    const eyes = item(examTask,'div','');
    eyes.id = 'penlight';
    eyes.setAttribute('aria-hidden','true');
    for (const side of ['Right','Left']) {
      const eye = item(eyes,'span','');
      if (id==='eye'+side) eye.className='lit';
    }
  }
  examFinding.textContent = e.examText;
  examFinding.scrollIntoView({block:'nearest'});
  if (e.failing) physical.close();
}
function timedExam(check) {
  const [id,,,seconds] = check;
  const rr = id==='respirations';
  const sample = condition({...call,time:Math.min(call.time+seconds,arrestTime(call)-1)});
  const duration = rr ? 30000 : (sample.exhausted ? 8200 : 6400);
  byId('examButtons').style.display = 'none';
  examFinding.textContent = '';
  item(examTask,'p',rr?'Count each rise for 30 seconds. Enter your estimate in breaths per minute.':'Apply pressure to the fingertip for five seconds, then watch the color return after release.');
  const target = item(examTask,'div','');
  target.className = rr?'thorax':'target nail flushed';
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (rr) target.innerHTML = `<svg viewBox="0 0 150 112" aria-hidden="true">
    <path d="M63 5Q62 16 28 20Q7 21 7 55L24 58L33 39L39 103Q75 112 111 103L117 39L126 58L143 55Q143 21 122 20Q88 16 87 5"/>
    <path class="ribs" d="M40 24L75 33L110 24M75 33V82M41 48Q60 38 75 47Q90 38 109 48M42 61Q60 51 75 59Q90 51 108 61M44 75Q60 64 75 71Q90 64 106 75M46 88L75 79L104 88"/>
  </svg>`;
  const cue = item(examTask,'strong','Ready');
  const start = item(examTask,'button',rr?'Start counting':'Press fingertip');
  start.id = 'startExam';
  const answer = item(examTask,rr?'input':'select','');
  answer.id = 'examAnswer';
  answer.setAttribute('aria-label',rr?'Breaths per minute':'Capillary refill');
  if (rr) {
    answer.type='number';
    answer.min=0;
    answer.max=150;
    answer.placeholder='Breaths per minute';
  } else {
    for (const choice of ['Choose your finding','Under 2 seconds','2 seconds or longer']) item(answer,'option',choice);
  }
  const save = item(examTask,'button','Record finding');
  save.id='saveExam';
  answer.disabled = save.disabled = true;
  answer.oninput = ()=>{ save.disabled = rr ? !answer.value || !answer.validity.valid : !answer.selectedIndex; };
  save.onclick = ()=>recordExam(check,rr?answer.valueAsNumber:answer.value);
  start.onclick = ()=>{
    start.disabled = true;
    const t = performance.now();
    function tick() {
      if (!physical.open || !target.isConnected) return;
      const elapsed = performance.now()-t;
      if (elapsed >= duration) {
        target.classList.remove('up');
        if (!rr) target.classList.add('flushed');
        else target.firstElementChild.style.transform = '';
        cue.textContent = rr?'Time. Enter your estimate.':'Color has returned.';
        answer.disabled = false;
        answer.focus();
        return;
      }
      if (rr) {
        const phase = (elapsed*sample.rr/60000)%1;
        const up = phase < .33;
        const expansion = (sample.exhausted ? .025 : .09)*(up ? phase/.33 : (1-phase)/.67);
        if (motion) target.firstElementChild.style.transform = 'scale('+(1+expansion)+')';
        target.classList.toggle('up',up);
        cue.textContent = Math.ceil((duration-elapsed)/1000)+'s • '+(up?'Rise':'Fall');
      } else {
        target.classList.remove('flushed');
        cue.textContent = elapsed<5000 ? 'Pressure • '+Math.ceil((5000-elapsed)/1000)+'s' : 'Released • Watch color';
      }
      examFrame = requestAnimationFrame(tick);
    }
    tick();
  };
}
function physicalReview() {
  for (const e of call.events.filter(x=>x.examId)) {
    byId('examReport').hidden = false;
    const comparison = e.examId==='respirations' ? ' • Simulated RR '+e.rr+'/min' :
      e.examId==='refill' ? ' • Simulated refill '+(e.exhausted?'3.2':'1.4')+' seconds' : '';
    item(byId('examLog'),'li',stamp(e.time)+' • '+e.sceneLabel+' • '+e.examText+comparison);
  }
}
