(()=>{'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const qs=new URLSearchParams(location.search), caseId=qs.get('case')||'', mode=qs.get('mode')||((qs.get('embedded')==='1')?'scenario':'standalone');
const runtime=window.EMSCodeSimScenarioRuntime,session=window.EMSCodeSimScenarioSession;
// Practice patients are local to this exercise. Never activate a scenario by changing the selector.
const linked=mode==='scenario'||!!caseId;
const profiles=window.EMSCodeSimScenarioDefinitions?.PROFILES||{};
const examples={
 baseline:{label:'Routine assessment'},
 asthma:{label:'Shortness of breath',airway:'Patent, short phrases'},
 stroke:{label:'Sudden change at home',motor_sensory:'Right facial droop, right arm drift and slurred speech',lkw:'Family last saw the patient at baseline at 09:10. Symptoms noticed at 09:25.'},
 trauma:{label:'Motor vehicle collision',airway:'Air moving, protection uncertain',trauma_assessment:'Left chest pain and diffuse abdominal tenderness',abdominal_assessment:'Diffuse tenderness',perfusion:'Weak pulses, cool clammy skin, delayed refill',distal_csm:'Weak pulses, delayed refill',chest_assessment:'Left chest wall tenderness'},
 horse_crush:{label:'Fall at a barn',pelvis_hip:'Left hip pain',trauma_assessment:'Severe left hip pain and pain down the left leg'},
 pediatric:{label:'Febrile child',airway:'Air moving, protection uncertain',perfusion:'Weak pulses, mottled skin, delayed refill'},
 hypoglycemia:{label:'Altered responsiveness',airway:'Air moving, protection uncertain'},
 noise:{label:'Noisy inspiration',airway:'Stridor with increased effort',breath_sound_type:'stridor',breath_sounds:'Inspiratory stridor',respirations:26},
 injury:{label:'Lower limb injury',distal_csm:'Absent distal pulse, numb toes, unable to move toes, delayed refill',perfusion:'Absent distal pulse, numb toes, unable to move toes, delayed refill',trauma_assessment:'Right lower leg deformity'},
 abdominal:{label:'Abdominal discomfort',abdominal_assessment:'RLQ tenderness'}
};
const drill=document.querySelector('[data-a]')?'airway':document.querySelector('[data-q]')?'abdomen':document.querySelector('[data-n]')?'neuro':document.querySelector('[data-r]')?'trauma':document.querySelector('[data-field]')?'chest':'limb';
const routes={airway:['asthma','trauma','noise'],abdomen:['abdominal','trauma','horse_crush'],neuro:['stroke','hypoglycemia'],trauma:['trauma','horse_crush','injury'],chest:['asthma','trauma','pediatric','noise'],limb:['trauma','injury','horse_crush']};
const allowed=['baseline',...routes[drill]];
const patient=window.studentRound?allowed[Math.floor(Math.random()*allowed.length)]:linked ? caseId||runtime?.record?.()?.scenarioId : allowed.includes(qs.get('practice'))?qs.get('practice'):'baseline';
function vital(key,fallback=''){
 const value=examples[patient]?.[key]??profiles[patient]?.vitals?.[key]??fallback;
 if(!linked)return value;
 try{return runtime?.vital?.(key,value)??value}catch(_){return value}
}
const head=$('.va-head');
if(head&&!linked){
 const select=document.createElement('select');
 select.setAttribute('aria-label','Practice patient');
 allowed.forEach(id=>select.add(new Option(examples[id].label,id)));
 select.value=patient;
 select.onchange=()=>{const url=new URL(location.href);url.searchParams.set('practice',select.value);location.assign(url)};
 head.lastElementChild.replaceWith(select);
}
const status=$('.va-visual p');
if(status)status.setAttribute('role','status');
const guide={
 airway:'An open airway can still be at risk. Compare speech, visible material, breath sounds and the ability to manage secretions.',
 abdomen:'Inspect first. If appropriate, begin away from the reported pain. Do not rock or repeatedly compress the pelvis.',
 neuro:'Compare both sides. Last known well is the last confirmed baseline, which may precede symptom discovery. A normal screen cannot exclude stroke.',
 trauma:'Address immediate threats first. Compare both sides and assess the back only when safe. A normal surface exam cannot exclude internal injury.',
 chest:'Facing the patient, your left is their right. Compare matching fields. A sound alone does not establish ventilation adequacy.',
 limb:'Compare with the other side. Document pulse quality, sensation, movement and refill separately. Temperature can change refill time.'
};
if(head){
 const note=document.createElement('details');note.className='va-guide';
 note.innerHTML='<summary>Learn · What to check</summary><p>'+guide[drill]+'</p>';
 head.after(note);
}
function tone(freq=440,d=.08,vol=.16,type='sine'){try{const C=window.AudioContext||window.webkitAudioContext,c=new C,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=freq;g.gain.value=vol;o.connect(g);g.connect(c.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+d);o.stop(c.currentTime+d+.02);o.onended=()=>c.close().catch(()=>{})}catch(_){}}
function click(){tone(760,.035,.09,'square')}
function beep(){tone(920,.09,.16,'sine')}
function pulse(){tone(90,.05,.18,'sine');try{navigator.vibrate?.(25)}catch(_){}}
function playBreath(kind='normal',volume=1){
 const files={normal:'/vitals/Lung-NormalVesicular.mp3',wheeze:'/vitals/Lung-Wheezing.mp3',crackles:'/vitals/Lung-CoarseCrackles.mp3',stridor:'/vitals/Lung-InspiratoryStridor.mp3',diminished:'/vitals/Lung-NormalVesicular.mp3'};
 const a=new Audio(files[kind]||files.normal);a.volume=volume;a.readyToHear=a.play();a.readyToHear.catch(()=>{});return a
}
function installInterpretStyles(){if(document.querySelector('style[data-va-interpret]'))return;const s=document.createElement('style');s.dataset.vaInterpret='1';s.textContent='.va-interpret{display:grid;gap:10px}.va-interpret>small{color:#526777;font-size:.72rem;font-weight:900;letter-spacing:.05em}.va-interpret h2{margin:0;font-size:1rem}.va-interpret p{margin:0;color:#526777;line-height:1.4}.va-interpret-options{display:grid;gap:7px}.va-interpret-option{min-height:44px;border:1px solid #b8cbd7;border-radius:11px;background:#f7fbfd;color:#173044;padding:9px 10px;text-align:left;font:inherit;font-weight:800;cursor:pointer}.va-interpret-option.selected{border-color:#087eae;background:#e7f6fc;box-shadow:inset 0 0 0 1px #087eae}.va-interpret-save{min-height:44px;border:0;border-radius:11px;background:#087eae;color:#fff;font:inherit;font-weight:900;cursor:pointer}.va-interpret-save:disabled{opacity:.45;cursor:not-allowed}.va-result.saved{display:grid;gap:4px}.va-result.saved span{color:#526777}';document.head.appendChild(s)}
function result(key,label,value,detail='',meta={}){
 if(typeof value!=='string')value=String(value);
 const box=$('#result');
 if(box){
   box.classList.add('saved');
   const summary=document.createElement('strong'),detail=document.createElement('span');
   summary.textContent=linked ? label+' • Response selected' : meta.correct?'Correct finding':'Review your finding';
   detail.textContent=value;
   box.replaceChildren(summary,detail);
   if(!linked){
     const why=document.createElement('p');
     why.textContent='Case findings — '+meta.expectedFinding+'. '+guide[drill];
     const again=document.createElement('button');
     again.className='va-btn';again.textContent='Repeat assessment';again.onclick=()=>location.reload();
     box.append(why,again);
   }
 }
 try{
  const api=window.EMSCodeSimPatientRecord;
  if(mode==='scenario'&&api&&caseId){
   const payload={description:detail||value,source:'visual-assessment-sim',label,learnerFinding:String(value),reviewAtDebrief:true,...meta};
   if(session?.saveFinding)session.saveFinding(key,String(value),payload,caseId);else{api.ensure?.({id:caseId});api.setFinding?.(key,String(value),payload)}
  }
 }catch(error){
   if(box){box.textContent='Unable to save the finding. Keep this page open and retry.';const retry=document.createElement('button');retry.className='va-btn';retry.textContent='Retry';retry.onclick=()=>result(key,label,value,detail,meta);box.append(retry)}
   return null;
 }
 beep();
 try{parent?.postMessage?.({type:'ems-assessment-saved',key,label,value:String(value)},location.origin)}catch(_){}
 if(mode==='scenario'&&caseId&&window.parent===window){
  window.setTimeout(()=>location.replace(`/vitals/visual-patient.html?case=${encodeURIComponent(caseId)}&training=learning`),450);
 }
 return value
}
function interpret(config={}){
 installInterpretStyles();
 const box=$('#result');if(!box)return null;
 const choices=(config.choices||[]).map(choice=>typeof choice==='string'?{value:choice,label:choice}:choice).filter(choice=>choice?.value!=null);
 if(!choices.length)return null;
 let selected='';
 box.classList.remove('saved');
 box.innerHTML=`<div class="va-interpret"><small>INTERPRET WHAT YOU OBSERVED</small><h2>${config.prompt||'What finding did you obtain?'}</h2><p>${config.help||'Use only the visual, sound, movement, and exam clues you discovered.'}</p><div class="va-interpret-options"></div><button type="button" class="va-interpret-save" disabled>Record finding</button></div>`;
 const options=box.querySelector('.va-interpret-options'),save=box.querySelector('.va-interpret-save');
 const round=window.studentRound;
 let check,note,expected;
 if(round){
   const [prompt,items,index]={
     airway:['Which clue stood out?',['Clear speech and airway','Short phrases','Uncertain airway protection','Noisy inspiration'],allowed.indexOf(patient)],
     neuro:['What happened during the smile?',['Symmetric movement','Right facial droop'],Number(patient==='stroke')],
     perfusion:['How did the distal pulse feel?',['Distinct','Weak','Absent'],({trauma:1,injury:2})[patient]||0],
     chest:['What did chest palpation reveal?',['No focal tenderness','Left chest tenderness'],Number(patient==='trauma')],
     breathing:['What rate did you observe?',['Under 20/min','20–29/min','30/min or higher'],vital('respirations',18)>=30?2:vital('respirations',18)>=20?1:0],
     abdomen:['Where did you find pain?',['No focal pain','Right lower quadrant','Diffuse abdomen','Left hip'],allowed.indexOf(patient)],
     trauma:['Which regions need follow-up?',['No injury found','Left chest and abdomen','Left hip and leg','Right lower leg'],allowed.indexOf(patient)]
   }[round.id];
   expected=items[index];
   check=round.question(save.parentNode,prompt,items);
   note=round.noteField(save.parentNode);
   save.textContent='Check answer';
   save.parentNode.append(save);
 }
 choices.forEach(choice=>{const button=document.createElement('button');button.type='button';button.className='va-interpret-option';button.dataset.value=String(choice.value);button.textContent=choice.label||String(choice.value);button.addEventListener('click',()=>{selected=String(choice.value);options.querySelectorAll('.va-interpret-option').forEach(item=>item.classList.toggle('selected',item===button));save.disabled=false});options.appendChild(button)});
 save.addEventListener('click',()=>{
  if(!selected)return;
  const choice=choices.find(item=>String(item.value)===selected)||{label:selected};
  const correct=typeof config.isAccurate==='function'?Boolean(config.isAccurate(selected)):String(selected)===String(config.correctValue??'');
  const value=typeof config.formatValue==='function'?config.formatValue(selected,choice):String(choice.savedValue||choice.label||selected);
  if(round){
    if(!round.complete([check,note]))return;
    round.finish(Number(correct)+Number(check.value===expected),2,['Your interpretation • '+choice.label,'Expected • '+(choices.find(c=>String(c.value)===String(config.correctValue))?.label||config.expectedFinding),'Your observation • '+check.value,'Observed in this case • '+expected,'Why • '+({airway:'Speech and secretion control help distinguish airflow from the ability to protect the airway.',neuro:'A new asymmetric smile is a focal warning sign. Compare it with the arm and speech exams.',perfusion:'The pulse tests distal blood flow. Motor and sensory changes add evidence about limb function.',chest:'Tenderness localizes chest wall pain. Compare it with expansion and sounds on that side.',breathing:'Rate alone cannot establish adequate ventilation. Compare depth and work of breathing.',abdomen:'Location helps distinguish focal tenderness from diffuse pain and hip injury.',trauma:'Match tenderness or deformity to the injured region and reassess for changes.'})[round.id],guide[drill]],note.value);
    return;
  }
  const sharedMeta={expectedFinding:String(config.expectedFinding??''),expectedChoice:String(config.correctValue??''),accurate:correct,correct,selectedChoice:selected,...(config.meta||{})};
  (config.alsoSave||[]).forEach(extra=>{
   const extraValue=typeof extra.formatValue==='function'?extra.formatValue(selected,choice):String(extra.value??choice.savedValue??choice.label??selected);
   result(extra.key,extra.label||extra.key,extraValue,extra.detail||extraValue,{...sharedMeta,expectedFinding:String(extra.expectedFinding??config.expectedFinding??'')});
  });
  result(config.key||'assessment',config.label||'Assessment',value,config.detail||value,sharedMeta);
 });
 return {box,choices}
}
window.VA={patient,result,interpret,$,$$,vital,tone,click,beep,pulse,playBreath,caseId,mode};
})();