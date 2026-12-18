(()=>{
'use strict';
const $=id=>document.getElementById(id);
const cases=[
 {name:'Typical adult tracing',story:'An adult resting after a minor fall is talking comfortably.',exam:'Alert. Equal chest rise at 14/min. No increased effort.',first:[39,14],second:[39,14],meaning:0,follow:'Still comfortable, with no visible change in effort.',why:'A rapid rise and near-level plateau repeat at regular intervals. The readings remain stable in this patient. Continue to assess the patient as well as the monitor.'},
 {name:'Slow, shallow breathing',story:'A patient becomes increasingly drowsy after taking a sedating medication.',exam:'Responds to voice. Shallow breaths at 8/min. Address inadequate ventilation immediately per protocol.',first:[53,8],second:[44,12],meaning:1,follow:'The crew has supported ventilation. Chest rise improves with assisted breaths.',why:'Slow, shallow breathing with elevated EtCO₂ suggests reduced ventilation here. The second value falls as ventilation improves. Reassess airway, mental status and chest rise.'},
 {name:'Rapid breathing',story:'A driver is breathing quickly after a near collision.',exam:'Alert, taking deep breaths at 30/min. No obvious chest injury.',first:[26,30],second:[32,22],meaning:2,follow:'The patient is breathing more slowly during reassessment.',why:'Faster, deeper breathing can lower exhaled CO₂. The repeat value increases but is still low. Consider other causes including poor perfusion and metabolic illness before attributing this to anxiety.'},
 {name:'Obstructed exhalation',story:'A patient with a history of asthma is speaking in short phrases.',exam:'Audible wheezing, prolonged exhalation and accessory muscle use at 24/min.',first:[41,24,1],second:[39,19,.35],meaning:3,follow:'After simulated care the patient speaks in longer phrases. Wheezing is less pronounced.',why:'Uneven emptying of narrowed airways can produce a shark-fin shape. An EtCO₂ within the reference range does not rule out respiratory distress. Compare the flatter second plateau with reduced effort.'},
 {name:'Loss of sample',story:'The monitor is being reconnected after a stretcher transfer.',exam:'Alert with chest rise at 16/min and audible airflow.',first:[null,null],second:[38,16],meaning:4,follow:'The patient is still talking. A repeating trace returns after the line is reseated.',why:'An absent tracing can reflect a patient emergency or a sampling problem. Check the patient immediately. Here continued airflow and the return of a trace after reconnection support sampling failure.'},
 {name:'Worsening ventilation',story:'A patient with a prolonged respiratory illness appears exhausted.',exam:'Awake but tiring. Shallow chest movement at 12/min.',first:[46,12],second:[58,8],meaning:1,follow:'The patient is harder to wake. Chest movement is shallow and slower. Address this deterioration immediately per protocol.',why:'Increasing EtCO₂ together with slowing, shallow respirations and declining responsiveness is concerning for worsening ventilation. A falling respiratory rate alone does not establish improvement.'}
];
const meanings=['Stable tracing and comfortable breathing','Reduced ventilation with CO₂ retention','Rapid deep breathing with low EtCO₂','An obstructive expiratory pattern','A sampling problem despite visible breathing'];
const options={shape:['Box with a near-level plateau','Sloped upstroke and rising plateau','No detectable waveform'],range:['Below 35 mmHg','35–45 mmHg','Above 45 mmHg','No reliable value'],trend:['Higher EtCO₂','Lower EtCO₂','Unchanged EtCO₂','Signal restored'],meaning:meanings};
$('meaning').add(new Option('Select a finding',''));
meanings.forEach(m=>$('meaning').add(new Option(m,m)));
cases.forEach((c,i)=>$('pattern').add(new Option(c.name,String(i))));
const canvas=$('strip'),ctx=canvas.getContext('2d');
let index=-1,patient,stage,reading,origin,frozen,learning,attempts=0,total=0;
function fresh(i){
 index=i;patient=cases[i];stage=0;reading=null;origin=null;frozen=null;
 canvas.setAttribute('aria-label','No tracing');
 $('cursor').value=$('cursor').defaultValue;$('point').textContent='';
 $('compare').textContent='Review initial strip';
 $('pattern').value=String(i);$('compare').hidden=true;
 $('story').textContent=patient.story;
 $('explain').textContent=patient.why;
 for(const id of ['result','exam','hint'])$(id).textContent='';
 $('report').reset();$('fields').disabled=true;
 $('record').textContent='NO READINGS';
 $('timeline').textContent='Waiting for exhaled gas';
 $('state').textContent='○ STANDBY';
 $('co').textContent=$('rr').textContent='—';
 $('freeze').disabled=true;$('freeze').textContent='Freeze';$('inspect').hidden=true;
 enable();
}
function randomCase(){return (index+1+Math.floor(Math.random()*(cases.length-(index<0?0:1))))%cases.length}
function enable(){
 if(learning)document.dispatchEvent(new CustomEvent('capno-step',{detail:[0,1,2,4,4][stage]}));
 ['assess','attach','line','repeat'].forEach((id,i)=>$(id).disabled=i!==stage);
}
function mode(){
 const guided=document.body.classList.contains('sk-learning');
 if(guided===learning)return;
 learning=guided;
 fresh(guided?0:randomCase());
 $('scores').textContent=guided?'Guided practice':attempts?'Session · '+total+' / '+attempts*4+' points':'';
}
new MutationObserver(mode).observe(document.body,{attributes:true,attributeFilter:['class']});
mode();
$('pattern').onchange=e=>fresh(Number(e.target.value));
$('next').onclick=()=>{fresh(learning?(index+1)%cases.length:randomCase());window.scrollTo(0,0)};
$('assess').onclick=()=>{
 $('exam').textContent=patient.exam;
 stage=1;enable();
};
function summary([co,rr]){
 return co===null?'No sampled breath':co+' mmHg · '+rr+' breaths/min';
}
function monitorStatus(){
 if(frozen!==null)return 'Ⅱ FROZEN';
 if(stage>=4&&reading===patient.first)return reading[0]===null?'INITIAL REPLAY · NO SAMPLE':'INITIAL REPLAY';
 if(reading[0]===null)return '⚠ NO SAMPLE';
 return stage>=4?'● +2 MIN':'● MONITORING';
}
function show(data){
 reading=data;origin=performance.now();frozen=null;
 $('co').textContent=data[0]??'—';$('rr').textContent=data[1]??'—';
 $('state').textContent=monitorStatus();
 $('freeze').disabled=false;$('freeze').textContent='Freeze';$('inspect').hidden=true;
 $('timeline').textContent='Initial · '+summary(patient.first)+(stage>=4?'   /   +2 min · '+summary(patient.second):'');
 $('record').textContent=$('timeline').textContent;
 canvas.setAttribute('aria-label',summary(data)+(data[2]?' with sloping plateau':data[0]===null?' with flat trace':' with near-level plateau'));
}
$('attach').onclick=()=>{
 stage=2;enable();show(patient.first);
 $('hint').textContent=reading[0]===null?'No sample. Check breathing and the line immediately.':'Sampling connected. Compare the displayed rate with chest movement.';
};
$('line').onclick=()=>{
 stage=3;enable();
 $('hint').textContent=reading[0]===null?'Chest rise and airflow continue. You find and reconnect a loose sampling line. Reassess to confirm the signal.':'Chest movement matches the trace. Cannula and tubing are secure. Reassess to compare the next strip.';
};
$('repeat').onclick=()=>{
 stage=4;enable();show(patient.second);
 $('compare').hidden=false;$('compare').textContent='Review initial strip';
 $('hint').textContent=patient.follow;
 $('fields').disabled=false;
};
$('compare').onclick=()=>{
 const initial=reading===patient.second;
 show(initial?patient.first:patient.second);
 $('compare').textContent=initial?'Return to repeat strip':'Review initial strip';
 if(initial)$('freeze').click();
};
$('report').onsubmit=e=>{
 e.preventDefault();if(stage!==4)return;
 const [a,,slope]=patient.first,b=patient.second[0];
 const keys=[a===null?2:slope?1:0,a===null?3:a<35?0:a>45?2:1,a===null?3:b>a?0:b<a?1:2,patient.meaning];
 const corrections=[];
 Object.keys(options).forEach((key,i)=>{
   const expected=options[key][keys[i]];
   if($(key).value!==expected)corrections.push(['Waveform','Initial value','Trend','Interpretation'][i]+' • '+expected);
 });
 const score=4-corrections.length;
 if(!learning){
   attempts++;total+=score;
   $('scores').textContent='Session · '+total+' / '+attempts*4+' points';
 }
 $('result').textContent=[score+' / 4 · '+patient.name,...corrections,patient.why].join('\n');
 $('fields').disabled=true;stage=5;
};
// The window includes 20 simulated seconds before the live edge.
// Each complete cycle spans exactly 60/RR seconds and peaks at the displayed EtCO₂.
function sample(t){
 if(!reading||reading[0]===null)return [0,'No sampled breath'];
 const [co,rr,s=0]=reading;
 const phase=((t*rr/60)%1+1)%1;
 const rise=.075+.19*s,end=.56+.15*s;
 if(phase<rise)return [co*(.93-.46*s)*phase/rise,'Expiratory upstroke'];
 if(phase<end)return [co*(1-(.07+.46*s)*(end-phase)/(end-rise)),'Alveolar plateau'];
 if(phase<end+.065)return [co*(1-(phase-end)/.065),'Inspiratory downstroke'];
 return [0,'Baseline'];
}
const elapsed=()=> (performance.now()-origin)/1000;
$('freeze').onclick=()=>{
 frozen=frozen===null?elapsed():null;
 if(learning&&stage===2)document.dispatchEvent(new CustomEvent('capno-step',{detail:3}));
 $('freeze').textContent=frozen===null?'Freeze':'Resume';
 $('inspect').hidden=frozen===null;
 $('state').textContent=monitorStatus();
};
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 }
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const x=t=>24+(w-26)*t/20,y=v=>h-10-v*(h-22)/80;
 ctx.strokeStyle='#24414a';ctx.lineWidth=1;ctx.fillStyle='#b6cdd1';ctx.font='11px monospace';
 ctx.beginPath();
 for(let i=0;i<=20;i++){ctx.moveTo(x(i),y(0));ctx.lineTo(x(i),y(80))}
 for(let v=0;v<=80;v+=20){ctx.fillText(v,1,y(v)+4);ctx.moveTo(x(0),y(v));ctx.lineTo(x(20),y(v))}
 ctx.stroke();
 if(!reading)return;
 const time=(frozen??elapsed())-20;
 ctx.strokeStyle='#ffe168';ctx.lineWidth=2.4;ctx.lineJoin='round';ctx.beginPath();
 for(let j=0;j<=1000;j++)ctx.lineTo(x(j/50),y(sample(time+j/50)[0]));
 ctx.stroke();
 if(frozen!==null){
   const t=Number($('cursor').value)/10,[v,phase]=sample(time+t);
   ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x(t),y(0));ctx.lineTo(x(t),y(80));ctx.stroke();
   ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x(t),y(v),4,0,Math.PI*2);ctx.fill();
   const label=reading[0]===null?phase:Math.round(v)+' mmHg'+(learning?' · '+phase:'');
   if($('point').textContent!==label)$('point').textContent=label;
 }
}
let last=0;
function frame(now){
 if(now-last>=32){draw();last=now}
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();

