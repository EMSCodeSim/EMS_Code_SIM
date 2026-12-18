(()=>{
'use strict';
const stations=[
 ['arrival','First look','initial-assessment-video','Watch the scene. Mark a moment that changes your assessment, then answer the questions.'],
 ['airway','Airway','visual-airway-assessment','Examine the patient’s face, mouth and throat. Decide if the airway is at risk.'],
 ['breathing','Breathing quality','respiratory-assessment-visual','Observe the chest, examine the chest wall and compare all four fields.'],
 ['lungs','Lung sounds','breath-sound-simulator','Listen on both sides, front and back. Identify the sounds without seeing the labels.'],
 ['chest','Chest exam','respiratory-assessment-visual','Check for tenderness, watch chest movement and compare air entry on both sides.'],
 ['perfusion','Circulation & perfusion','distal-csm-assessment','Check the pulse, sensation, movement and nail bed. Watch for color return.'],
 ['neuro','Motor & sensory','visual-neuro-stroke-assessment','Compare both sides. Check speech and ask a witness for the last known baseline.'],
 ['stroke','BE FAST','stroke','Perform all five examinations. Watch arm drift for ten seconds and document the time.'],
 ['abdomen','Abdomen & pelvis','abdomen-pelvis-visual','Inspect first. Select each quadrant and check the hip history before interpreting.'],
 ['trauma','Trauma survey','visual-trauma-body-exam','Survey ten regions and identify where you found injuries.'],
 ['sample','SAMPLE history','sample-history','Ask six questions in your preferred order. Identify the most important history.'],
 ['pain','OPQRST interview','pain-opqrst','Ask about the pain, then identify the concerning features and priority.'],
 ['pat','Pediatric assessment','pediatric-assessment-triangle','Check the three sides of the triangle. Decide which observations are concerning.']
];
const params=new URLSearchParams(location.search);
const id=params.get('assignment');
const page=location.pathname.split('/').filter(Boolean).pop()?.replace(/\.html$/,'');
const idx=stations.findIndex(s=>s[0]===id && page===s[2]);
const hub=page==='student-rounds';
const route=s=>s[2]+'.html?assignment='+s[0]+(s[0]==='chest'?'&key=chest_assessment':s[0]==='perfusion'?'&key=perfusion':'');
const key='ems.assessment.rounds.v1';
const read=()=>{try{const data=JSON.parse(localStorage.getItem(key));return Array.isArray(data)?data:[]}catch{return []}};
const el=(tag,txt,cls)=>{const item=document.createElement(tag);if(txt!=null)item.textContent=txt;if(cls)item.className=cls;return item};
const link=(txt,url)=>{const a=el('a',txt);a.href=url;return a};
const nextStation=rows=>stations.find(s=>!rows.some(a=>a.id===s[0]));
function report(row){
 const box=el('article',null,'sr-record');
 box.append(el('strong',row.title+' · '+row.score+'/'+row.total),el('small',new Date(row.time).toLocaleString()));
 for(const line of row.lines)box.append(el('p',line));
 if(row.note)box.append(el('p','Handoff • '+row.note));
 return box;
}
if(hub){
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 document.addEventListener('DOMContentLoaded',()=>{
  const rows=read(),grid=document.getElementById('stationList'),list=document.getElementById('roundResults');
  const complete=stations.filter(s=>rows.some(r=>r.id===s[0])).length;
  document.getElementById('total').textContent=complete+' of '+stations.length+' completed';
  document.getElementById('overall').value=complete;
  const next=nextStation(rows);
  if(next)document.getElementById('resume').append(link((complete?'Continue with ':'Start with ')+next[1]+' →',route(next)));
  stations.forEach((s,i)=>{
   const a=link('',route(s)),latest=rows.find(r=>r.id===s[0]);
   a.append(el('small',String(i+1).padStart(2,'0')+(latest?'   •   Latest '+latest.score+'/'+latest.total:'')),el('strong',s[1]+' →'),el('span',s[3]));
   if(latest)a.className='finished';
   grid.append(a);
  });
  rows.forEach(row=>list.append(report(row)));
  if(!rows.length)list.append(el('p','Your submitted findings will appear here.'));
  document.getElementById('clearRound').onclick=()=>{
    if(confirm('Clear all student round results in this browser?')){
      try{localStorage.removeItem(key);location.reload()}catch{alert('Browser storage is unavailable.')}
    }
  };
 });
 return;
}
if(idx<0&&!location.search&&window===window.top){
 const match=stations.find(s=>page===s[2]);
 if(match)document.addEventListener('DOMContentLoaded',()=>{
   const linkBar=el('div',null,'sr-entry');
   linkBar.append(link('Try this as a student assignment →',route(match)),link('All 13 stations','student-rounds.html'));
   document.body.prepend(linkBar);
 });
}
if(idx<0||params.has('case')||params.has('mode')||params.has('embedded'))return;
document.documentElement.classList.add('sr-active');
const station=stations[idx];
let finished=false;
function finish(score,total,lines,note=''){
 if(finished)return;
 finished=true;document.documentElement.classList.add('sr-done');
 const row={id,title:station[1],score,total,lines,note,time:Date.now()};
 const rows=[row,...read()].slice(0,100);
 let saved=true;
 try{localStorage.setItem(key,JSON.stringify(rows))}catch{saved=false}
 const box=el('section',null,'sr-panel sr-finished');
 box.tabIndex=-1;
 box.append(el('small',saved?'SUBMITTED • SAVED ON THIS DEVICE':'STORAGE UNAVAILABLE • PRINT BEFORE LEAVING'),el('h2','Answer explained'),report(row));
 const next=nextStation(rows);
 const nav=el('div',null,'sr-actions');
 if(next)nav.append(link('Next · '+next[1]+' →',route(next)));
 nav.append(link('Retry',route(station)),link('View results','student-rounds.html#results'));
 const print=el('button','Print attempt');print.onclick=()=>window.print();nav.append(print);
 box.append(nav);document.body.append(box);box.focus();box.scrollIntoView({block:'start'});
}
let pending;
function progress(done,total){
 pending=[done,total];
 const bar=document.getElementById('srProgress');
 if(bar){bar.max=total;bar.value=done;document.getElementById('srCount').textContent=done+' / '+total}
}
function noteField(host){
 const label=el('label','Brief handoff • What did you observe?','sr-note');
 const field=el('textarea');field.rows=2;field.maxLength=350;field.required=true;
 field.placeholder='Use simulated findings only. No patient or student identifiers.';
 label.append(field);host.append(label);return field;
}
function question(host,text,items){
 const label=el('label',text,'sr-note'),select=el('select');
 select.add(new Option('Choose your finding…',''));
 for(const option of items)select.add(new Option(option,option));
 select.required=true;label.append(select);host.append(label);return select;
}
function complete(fields){
 for(const f of fields){
  f.setCustomValidity(f.value.trim()?'':'Enter your observation before submitting.');
  f.oninput=()=>f.setCustomValidity('');
  if(!f.reportValidity())return false;
 }
 return true;
}
window.studentRound={id,finish,progress,noteField,question,complete,get finished(){return finished}};
document.addEventListener('DOMContentLoaded',()=>{
 const bar=el('section',null,'sr-panel sr-top'),line=el('div',null,'sr-actions');
 line.append(link('← Assignments','student-rounds.html'),el('small','STATION '+(idx+1)+' / '+stations.length));
 bar.append(line,el('strong',station[1]),el('p',station[3]));
 const track=el('progress'),num=el('small');
 track.id='srProgress';track.value=0;track.setAttribute('aria-label','Exam actions completed');num.id='srCount';
 bar.append(track,num);document.body.prepend(bar);
 if(pending)progress(...pending);
 if(document.querySelector('.va-stage'))setupExam();
});
function setupExam(){
 const status=document.querySelector('.va-visual p');
 // Keep a running log. Text is copied from observed findings only.
 const log=el('details',null,'sr-log'),entries=el('ol');
 log.append(el('summary','Review observed findings'),entries);
 document.querySelector('.va-stage').after(log);
 const seen=new Set();
 new MutationObserver(()=>{
  const text=status.textContent.trim();
  if(text&&!seen.has(text)){seen.add(text);entries.append(el('li',text))}
 }).observe(status,{childList:true,characterData:true,subtree:true});
 const controls=document.querySelector('.va-controls');
 const spec={
  airway:[['speak','Ask the patient to speak',50,20],['look','Inspect mouth',18,55],['listen','Listen',83,62],['protect','Check secretions',50,82]],
  neuro:[['face','Smile',50,49],['arms','Raise arms',20,78],['speech','Repeat phrase',83,39],['sensation','Compare touch',83,78]],
  perfusion:[['pulse','Pulse',32,55],['sensation','Touch',17,17],['movement','Move toes',42,27],['cap','Nail bed',79,48]],
  breathing:[['palpate','Chest wall',50,86]],
  chest:[['palpate','Chest wall',50,86]]
 }[id];
 if(spec){
  const figure=document.querySelector('.va-airway,.va-stroke-face,.va-csm,.va-chest');
  const zone=el('div',null,'sr-zone');
  figure.before(zone);zone.append(figure);
  if(id==='perfusion')zone.after(status);
  const instruction=el('p','Select a point on the patient to perform a check.','sr-instruction');zone.before(instruction);
  for(const [key,label,x,y] of spec){
   const original=controls.querySelector('[data-a="'+key+'"],[data-n="'+key+'"],[data-step="'+key+'"]');
   if(!original)continue;
   const pin=el('button',String(spec.findIndex(a=>a[0]===key)+1),'sr-pin');
   pin.style.left=x+'%';pin.style.top=y+'%';pin.setAttribute('aria-label',label);pin.title=label;
   zone.append(pin);
   original.prepend(document.createTextNode(pin.textContent+' · '));
   pin.onclick=()=>original.click();
   original.addEventListener('click',()=>{pin.classList.add('visited');instruction.textContent=label+' ✓'});
  }
 }
 if(id==='abdomen'){
  const quads=document.querySelectorAll('[data-q]');
  quads.forEach(b=>b.disabled=true);
  controls.querySelector('[data-step="inspect"]').addEventListener('click',()=>quads.forEach(b=>b.disabled=false));
 }
 const actions=[...document.querySelectorAll('[data-r],[data-step],[data-field],[data-n],[data-q],[data-a]')];
 const refresh=()=>progress(actions.filter(b=>b.matches('.done,.active')).length,actions.length);
 actions.forEach(b=>new MutationObserver(refresh).observe(b,{attributes:true,attributeFilter:['class']}));
 refresh();
}
})();
