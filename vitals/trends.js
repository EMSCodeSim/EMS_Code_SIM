(()=>{
'use strict';
const $=id=>document.getElementById(id);
const measures=[
 ['Pulse','bpm',30],['Systolic BP','mmHg',40],['Diastolic BP','mmHg',25],
 ['Respirations','/min',14],['SpO₂','%',10],['EtCO₂','mmHg',20],['Glucose','mg/dL',50],['Temperature','°F',4]
];
const times=['Initial','5 min','10 min','15 min'];
const refs=[
 ['MSD Manual · Shock','https://www.msdmanuals.com/professional/critical-care-medicine/shock-and-fluid-resuscitation/shock'],
 ['MSD Manual · Respiratory failure','https://www.msdmanuals.com/home/quick-facts-lung-and-airway-disorders/respiratory-failure-and-acute-respiratory-distress-syndrome/respiratory-failure'],
 ['FDA · Pulse oximeters','https://www.fda.gov/medical-devices/products-and-medical-procedures/pulse-oximeters'],
 ['CDC · Treating low blood sugar','https://www.cdc.gov/diabetes/treatment/treatment-low-blood-sugar-hypoglycemia.html'],
 ['MSD Manual · Asthma','https://www.msdmanuals.com/professional/pulmonary-disorders/asthma-and-related-disorders/asthma']
];
// Columns follow measures. Illustrative readings, not thresholds for a diagnosis.
const cases=[
 {name:'Blood loss after trauma',story:'A 34-year-old passenger reports abdominal pain after a collision.',ref:0,focus:1,
 data:[[90,126,78,18,98,38],[104,118,76,22,98,34],[118,104,72,26,97,30],[132,88,64,30,97,25]],
 exam:['Alert. Skin warm. No obvious external bleeding.','Anxious and pale. Hands feel cool.','Skin clammy. Radial pulse is weak.','Confused with a rapid, weak pulse. Room air throughout.'],
 answer:'Worsening perfusion with possible internal bleeding',proof:'Faster pulse, falling pressure and new confusion',
 why:'Blood loss can reduce stroke volume. A faster pulse and constriction of peripheral vessels may initially preserve pressure. Here the pressure eventually falls and mentation worsens. A good saturation does not establish adequate blood flow.',
 check:'Repeat the pressure with a properly fitted cuff, reassess mental status and distal pulses, and look for bleeding. Prioritize urgent trauma care per protocol.',
 hand:'After blunt abdominal trauma, pulse rose from 90 to 132 and BP fell from 126/78 to 88/64 over 15 minutes. The patient is now confused and clammy.',
 notes:['A rising pulse may compensate for reduced stroke volume.','The initial systolic pressure masked the developing problem. The fall is now substantial.','Pulse pressure, the difference between systolic and diastolic pressure, narrows from 48 to 24 mmHg.','Increasing respiratory effort may accompany worsening perfusion.','The saturation changes little despite worsening circulation.','Less CO₂ delivery to the lungs and faster breathing can both lower EtCO₂.']},
 {name:'Respiratory fatigue',story:'A 47-year-old with asthma has been struggling to breathe for an hour.',ref:4,focus:3,
 data:[[120,148,88,34,92,29],[124,144,86,30,94,35],[128,136,82,22,94,45],[130,120,72,12,91,58]],
 exam:['Upright, wheezing and speaking in short phrases on room air.','Supplemental oxygen started. Still working hard.','Less wheezing, but air entry is poor. Becoming tired.','Drowsy with shallow chest rise despite oxygen.'],
 answer:'Worsening ventilation and respiratory fatigue',proof:'Slower, shallower breaths with rising CO₂ and drowsiness',
 why:'As the patient tires, each breath moves less air. Carbon dioxide accumulates. A quieter chest may reflect less air movement. The respiratory rate falls toward a familiar number while the patient deteriorates.',
 check:'Immediately reassess airway, chest rise, air movement and responsiveness. Support inadequate ventilation per protocol without waiting for another set.',
 hand:'Respirations fell from 34 to 12, EtCO₂ rose from 29 to 58 and the patient is now drowsy with shallow breathing despite oxygen.',
 notes:['The pulse remains high as respiratory effort becomes unsustainable.','Falling pressure does not establish recovery when the patient is becoming drowsy.','Read both pressures alongside the declining level of consciousness.','Rate falls but breaths also become shallow. Compare this with the recovery case.','Oxygen initially improves saturation while ventilation worsens.','Rising EtCO₂ together with shallow breaths suggests inadequate CO₂ clearance.']},
 {name:'Improvement after respiratory care',story:'A 39-year-old with wheezing is being reassessed after respiratory care.',ref:4,focus:3,
 data:[[116,146,88,32,91,30],[112,140,84,26,94,34],[104,136,82,22,96,37],[94,132,80,18,97,39]],
 exam:['Alert, working hard and speaking two words at a time on room air.','Oxygen and prescribed respiratory treatment underway. Air entry better.','Using fewer accessory muscles. Speaking longer phrases.','Alert, speaking full sentences, equal chest rise and improved airflow on oxygen.'],
 answer:'Improving respiratory status with continued monitoring needed',proof:'Less effort, better air entry and longer sentences',
 why:'The respiratory rate is falling as air movement and speech improve. EtCO₂ rises from a low initial value while the patient remains alert. Compare this with respiratory fatigue, where the rate also falls but the patient becomes drowsy.',
 check:'Reassess breath sounds, effort and ability to speak. Document the oxygen support and watch for return of symptoms.',
 hand:'After respiratory care, RR decreased from 32 to 18 and SpO₂ rose from 91% on room air to 97% on oxygen. The patient is now speaking full sentences.',
 notes:['The pulse slows as distress eases. Medication effects can also influence heart rate.','The modest decline accompanies improving appearance and effort.','A small change alone cannot establish treatment response.','A lower rate with fuller breaths and easier speech supports improvement.','The patient is now receiving oxygen. Include that change in the report.','The rise occurs with improving airflow and alertness. An isolated rise has more than one explanation.']},
 {name:'Oxygen masking poor ventilation',story:'A 61-year-old has become sleepy after taking a sedating medication.',ref:1,focus:5,
 data:[[88,132,78,16,97,40],[84,128,78,12,98,46],[80,124,76,9,98,54],[74,116,72,6,97,65]],
 exam:['Awake to voice, breathing spontaneously on supplemental oxygen.','Needs repeated prompting. Breaths are shallower.','Responds briefly to a loud voice. Slow chest movement.','Minimal response. Very shallow breaths. Supplemental oxygen continues.'],
 answer:'Inadequate ventilation despite preserved saturation',proof:'Very slow breathing, rising EtCO₂ and decreasing responsiveness',
 why:'Oxygen saturation estimates oxygenation. It cannot tell you whether enough carbon dioxide is being cleared. Supplemental oxygen can maintain the displayed saturation as ventilation declines.',
 check:'Assess responsiveness, airway protection and effective chest movement immediately. Support ventilation per local protocol and reassess the response.',
 hand:'On oxygen, SpO₂ remains 97%, but RR fell from 16 to 6 and EtCO₂ climbed from 40 to 65. The patient is minimally responsive.',
 notes:['The falling pulse does not establish recovery.','This pressure does not exclude severe respiratory compromise.','Relatively stable diastolic pressure cannot establish ventilation.','Six shallow breaths per minute with minimal response is an immediate concern.','The displayed saturation looks reassuring despite inadequate ventilation.','CO₂ rises markedly as breathing slows and becomes shallow.']},
 {name:'Unreliable pulse oximetry',story:'A 52-year-old is being assessed outdoors after a long wait in the cold.',ref:2,focus:4,
 data:[[88,130,80,16,98,38],[88,128,80,16,86,38],[86,130,78,16,96,39],[86,128,78,16,98,38]],
 exam:['Talking comfortably on room air. Strong pulse waveform.','Cold moving finger. Weak waveform and displayed pulse 46. Manual pulse 88. Breathing appears unchanged.','Patient reassessed. Probe moved to a warm, still finger. Waveform improves.','Good signal. Device pulse matches palpation. Still on room air.'],
 answer:'A transient measurement problem is likely',proof:'Poor pulse signal, pulse mismatch and recovery after repositioning',
 why:'Cold fingers and movement can degrade the pulsatile signal. The transient drop warrants immediate assessment. Here the displayed pulse disagreed with palpation and the saturation recovered with a reliable signal.',
 check:'Assess the patient before attributing a low value to artifact. Recheck sensor position and perfusion, compare pulse rates and confirm unexpected findings.',
 hand:'At five minutes SpO₂ briefly read 86% with poor signal. It returned to 98% on room air after repositioning. Manual pulse and respiratory exam remained stable.',
 notes:['These are manual pulse readings. At five minutes the monitor pulse disagreed.','There is no sustained fall in systolic pressure.','The diastolic readings vary little.','The observed rate and breathing effort remain stable.','The initial and final values match. Looking only at endpoints misses the dip to 86%.','Stable EtCO₂ adds context but cannot rule out hypoxemia.']},
 {name:'Glucose recovery',story:'A 58-year-old with diabetes feels shaky and sweaty after missing a meal.',ref:3,focus:6,
 data:[[108,142,86,20,98,36,52],[102,138,84,19,98,36,60],[94,134,82,18,98,37,73],[86,130,80,16,98,38,91]],
 exam:['Awake, following commands, pale and sweaty. Low glucose confirmed.','After simulated glucose treatment, still shaky but responding appropriately.','Less sweaty. Answers questions more easily.','At mental baseline. Symptoms have resolved at the 15-minute recheck.'],
 answer:'Improvement following treatment of low glucose',proof:'Rising glucose with clearer answers and less sweating',
 why:'Low glucose can cause sweating, tremor and a rapid pulse. In this case those findings resolve as glucose rises. The response supports improvement, but the cause and risk of another drop still matter.',
 check:'Reassess mental status and glucose per protocol. Review medications and food intake and consider recurrence risk.',
 hand:'Initial glucose was 52 mg/dL with sweating and tremor. At 15 minutes it is 91 mg/dL after treatment, and the patient is back at baseline.',
 notes:['The pulse settles as adrenergic symptoms improve.','The modest pressure change is less informative than the glucose and mental status.','No substantial deterioration in diastolic pressure is apparent.','Breathing settles as symptoms ease.','A stable saturation does not exclude a glucose problem.','There is no marked change in exhaled CO₂.','The first recheck is still low. Continue reassessment even when the patient starts to feel better.']}
];
refs.push(['CDC · Sepsis','https://www.cdc.gov/sepsis/about/index.html']);
cases.push({name:'Fever and declining perfusion',story:'A 71-year-old with a productive cough and fever reports increasing weakness.',ref:5,focus:7,
 data:[[102,122,72,20,95,35,148,102.2],[110,110,66,24,94,32,146,102.1],[118,98,58,28,93,29,145,102],[124,86,50,32,92,26,145,101.9]],
 exam:['Alert and flushed. All temperatures taken by the same tympanic method.','Increasingly weak. Skin clammy.','New disorientation. Radial pulse weaker.','Confused with labored breathing and cool extremities.'],
 answer:'Possible sepsis with worsening perfusion',proof:'Infection symptoms, falling pressure, rapid breathing and new confusion',
 why:'A small decrease in temperature does not mean the illness is resolving. Suspected infection together with hypotension, tachypnea and altered mentation raises concern for sepsis. Vital signs alone cannot confirm the cause.',
 check:'Reassess circulation, breathing and mental status immediately. Follow the local sepsis and shock pathway and communicate deterioration promptly.',
 hand:'With fever and cough, BP fell from 122/72 to 86/50 and RR rose from 20 to 32 over 15 minutes. The patient developed new confusion.',
 notes:['The rising pulse accompanies declining pressure.','Systolic pressure falls by 36 mmHg as mentation worsens.','Both pressures are falling. Correlate with skin, pulses and mental status.','Increasing respiratory rate can signal systemic illness or respiratory compromise.','Falling saturation warrants reassessment of oxygenation and signal quality.','Rapid breathing and reduced pulmonary blood flow can both contribute to low EtCO₂.','Glucose varies little and does not suggest hypoglycemia here.','Temperature remains elevated. A change of 0.3°F may reflect measurement variability.']});
refs.push(
 ['StatPearls · Cushing reflex','https://www.ncbi.nlm.nih.gov/books/NBK549801/'],
 ['MSD Manual · Cardiac tamponade','https://www.msdmanuals.com/professional/injuries-poisoning/thoracic-trauma/cardiac-tamponade'],
 ['MSD Manual · Tension pneumothorax','https://www.msdmanuals.com/professional/injuries-poisoning/thoracic-trauma/tension-pneumothorax']
);
cases.push(
 {name:'Cushing’s triad · head injury',story:'A 42-year-old fell from a ladder and struck the back of their head.',ref:6,focus:0,
 data:[[88,134,82,18,98,38],[74,152,80,16,98,39],[58,176,76,12,96,44],[44,202,72,8,93,52]],
 exam:['Confused but following commands. Breathing is regular.','Increasingly drowsy. Opens eyes to voice. Breaths are still regular.','Responds only to pressure. Breathing depth and timing are uneven.','Unresponsive. Breathing is irregular with long pauses. One pupil is now enlarged and sluggish.'],
 answer:'Cushing’s triad with concern for critically elevated intracranial pressure',
 proof:'Rising systolic pressure with widening pulse pressure, slowing pulse and irregular respirations',
 triad:['Widening pulse pressure','Bradycardia','Irregular respirations'],
 why:'As pressure inside the skull rises, arterial pressure may rise in an effort to maintain blood flow to the brain. The pulse can slow, and brainstem dysfunction can disrupt breathing. This is a late warning of possible brain herniation. A patient can have dangerous intracranial pressure before the full triad appears.',
 check:'Act on declining responsiveness immediately. Reassess airway, ventilation, oxygenation, pupils and neurologic status. Follow the local head injury protocol and prioritize rapid transport. Do not wait for all three signs.',
 hand:'After a fall, the patient went from confused to unresponsive. BP rose from 134/82 to 202/72, pulse fell from 88 to 44, and breathing became irregular with pauses. Concern for rising intracranial pressure.',
 notes:['The pulse falls to 44 as systolic pressure rises. In this setting the slowing pulse is concerning.','The higher systolic pressure accompanies neurologic deterioration. It does not indicate recovery.','Diastolic pressure falls slightly while systolic pressure rises. The gap widens from 52 to 130 mmHg.','Irregular timing and pauses are the key respiratory signs. A rate alone cannot show irregularity.','Saturation drops as the patient loses effective breathing. Check airway and breathing immediately.','The increase is consistent with reduced ventilation here. EtCO₂ does not directly measure intracranial pressure.']},
 {name:'Beck’s triad · chest injury',story:'A 28-year-old has a penetrating wound near the sternum and feels faint.',ref:7,focus:1,
 data:[[104,112,80,22,98,36],[116,100,76,26,97,32],[126,88,70,28,96,29],[136,76,62,32,95,24]],
 exam:['Anxious with equal breath sounds. Neck veins are difficult to assess.','Pale and dizzy. Neck veins appear full. Air entry remains equal.','Neck veins are distended. Heart sounds are faint in a quieter setting.','Confused. Distended neck veins, muffled heart sounds and equal bilateral air entry.'],
 answer:'Beck’s triad with concern for traumatic cardiac tamponade',
 proof:'Hypotension, distended neck veins and muffled heart sounds',
 triad:['Hypotension','Distended neck veins','Muffled heart sounds'],
 why:'Blood accumulating around the heart can restrict filling. Less blood leaves with each beat, pressure falls and venous pressure can rise. The classic findings may be incomplete. Blood loss may mask neck vein distention and noise may obscure heart sounds.',
 check:'Reassess airway, ventilation, bilateral breath sounds, pulses and perfusion. Consider other causes of traumatic shock and prioritize rapid transport under local protocol. Do not delay for a complete triad.',
 hand:'Penetrating chest trauma with BP down from 112/80 to 76/62 and pulse up to 136. Neck veins are distended and heart sounds muffled. Bilateral air entry remains equal. Concern for tamponade.',
 notes:['Tachycardia may compensate for falling stroke volume. It is not one of Beck’s three findings.','Systolic pressure is falling as the patient becomes confused.','Pulse pressure narrows from 32 to 14 mmHg. This supports concern for reduced stroke volume but is not specific to tamponade.','Rapid breathing can accompany shock. Check both sides of the chest.','A saturation of 95% does not establish adequate cardiac output.','Less blood reaching the lungs and faster breathing can both lower EtCO₂.']},
 {name:'Tension pneumothorax · comparison',story:'A 36-year-old struck the right side of their chest in a motorcycle crash.',ref:8,focus:3,
 data:[[106,122,80,24,95,36],[118,110,76,28,92,32],[130,94,66,34,88,29],[140,78,58,36,84,23]],
 exam:['Right chest pain. Slightly reduced air entry on the right.','More distress. Right chest movement is reduced.','Right breath sounds are nearly absent. Left air entry is present.','Severe distress and confusion. No right breath sounds. Left breath sounds remain audible.'],
 answer:'Possible tension pneumothorax with obstructive shock',
 proof:'Progressive respiratory distress, unilateral loss of breath sounds and falling BP',
 why:'Air under pressure in the pleural space can collapse a lung and reduce venous return. Like tamponade, this can reduce cardiac output. In this case the striking one-sided loss of air entry and worsening respiratory distress favor tension pneumothorax.',
 check:'Immediately reassess airway, breathing, bilateral chest movement and perfusion. Escalate per scope and local trauma protocol. Do not wait for tracheal deviation or another set of vitals.',
 hand:'After right chest trauma, right breath sounds disappeared. RR rose to 36, SpO₂ fell to 84% and BP fell to 78/58. Concern for tension pneumothorax.',
 notes:['The pulse rises as respiratory distress and shock progress.','The falling systolic pressure with severe chest findings is an emergency.','Both pressures fall. The BP trend alone cannot distinguish the cause of shock.','Increased respiratory rate with asymmetric chest movement suggests major respiratory compromise.','The saturation falls as right-sided air movement worsens.','Low EtCO₂ may reflect impaired pulmonary blood flow and rapid breathing.']}
);
const trauma=[0,7,8,9];
let current=-1,c,selected,focus,learn,graded,tries=0,points=0;
const shuffle=items=>{
 const result=[...items];
 for(let i=result.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [result[i],result[j]]=[result[j],result[i]];
 }
 return result;
};
const random=()=>shuffle(cases.map((_,i)=>i).filter(i=>i!==current))[0];
const format=(v,j)=>j===7?v.toFixed(1):String(v);
function line(j){
 const values=c.data.map(row=>row[j]);
 const low=Math.min(...values),high=Math.max(...values);
 const span=Math.max(high-low,measures[j][2]);
 const pts=values.map((v,i)=>[12+i*62,36-(v-(high+low)/2)*48/span]);
 const path=pts.map(p=>p.join(',')).join(' ');
 const dots=pts.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i===selected?6:3.5)+'" fill="'+(i===selected?'#ffd36a':'#8ce6d4')+'"/>').join('');
 return '<svg aria-hidden="true" viewBox="0 0 210 72"><path d="M12 12H198 M12 36H198 M12 60H198" stroke="#38566a"/><polyline fill="none" stroke="#8ce6d4" stroke-width="3" stroke-linejoin="round" points="'+path+'"/>'+dots+'</svg>';
}
function delta(j){
 if(!selected)return 'Baseline';
 const diff=+(c.data[selected][j]-c.data[0][j]).toFixed(1);
 return diff===0?'No net change':(diff>0?'↑ +':'↓ ')+diff+(j===4?(Math.abs(diff)===1?' pt':' pts'):'')+' vs initial';
}
function detail(){
 const [label,unit]=measures[focus];
 $('detail').innerHTML='<small>'+label+' · '+unit+'</small><h2>'+c.data.map(row=>format(row[focus],focus)).join(' → ')+'</h2><p>'+(learn||graded?c.notes[focus]:'Compare the direction and size of this change with the patient’s appearance at each time.')+'</p>';
}
function paint(){
 const gaps=c.data.map(row=>row[1]-row[2]);
 const row=c.data[selected];
 $('pressure').innerHTML='<small>PULSE PRESSURE · '+times[selected]+'</small><strong>'+row[1]+' − '+row[2]+' = '+gaps[selected]+' mmHg</strong><div>'+gaps.map((v,i)=>'<span class="'+(i===selected?'current':'')+'">'+times[i]+'<b>'+v+'</b></span>').join('')+'</div>';
 $('exam').textContent=times[selected]+' · '+c.exam[selected];
 Array.from($('times').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===selected));
 const tiles=Array.from($('charts').children);
 tiles.forEach((b,j)=>{
   const [label,unit]=measures[j];
   b.setAttribute('aria-pressed',focus===j);
   b.innerHTML=label+'<span><strong>'+format(c.data[selected][j],j)+'</strong> '+unit+'</span>'+line(j)+'<span class="samples">'+c.data.map((r,k)=>'<b class="'+(k===selected?'marked':'')+'">'+format(r[j],j)+'</b>').join('')+'</span><span class="delta">'+delta(j)+'</span>';
 });
 $('table').innerHTML='<table><caption>All four assessments</caption><thead><tr><th>Measure</th>'+times.map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+tiles.map((_,j)=>'<tr><th scope="row">'+measures[j].slice(0,2).join(' · ')+'</th>'+c.data.map((row,i)=>'<td class="'+(i===selected?'current':'')+'">'+format(row[j],j)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 detail();
}
function questions(){
 $('questions').disabled=false;
 $('choices').replaceChildren();
 $('evidence').replaceChildren(new Option('Choose supporting evidence',''));
 const ids=cases.map((_,i)=>i).filter(i=>i!==current);
 const other=trauma.includes(current)?trauma.filter(i=>i!==current):shuffle(ids).slice(0,3);
 for(const i of shuffle([current,...other])){
   const label=document.createElement('label'),radio=document.createElement('input');
   label.className='choice';radio.type='radio';radio.name='answer';radio.value=i;radio.required=true;
   label.append(radio,cases[i].answer);$('choices').append(label);
 }
 for(const i of shuffle([current,...other]))$('evidence').add(new Option(cases[i].proof,String(i)));
}
function load(i){
 current=i;c=cases[i];graded=false;selected=3;focus=learn?c.focus:0;
 $('case').value=i;
 $('story').textContent=c.story;
 $('patterns').hidden=!learn;
 Array.from($('patterns').children).forEach(b=>b.setAttribute('aria-pressed',Number(b.value)===i));
 $('signs').innerHTML=(c.triad||[]).map((sign,j)=>'<span>'+(j+1)+' · '+sign+'</span>').join('');
 $('challenge').hidden=learn;$('picker').hidden=!learn;$('takeaway').hidden=!learn;
 $('conclusion').textContent=c.answer;$('why').textContent=c.why;
 $('recheck').textContent=c.check;$('handoff').textContent=c.hand;
 $('ref').textContent=refs[c.ref][0]+' ↗';$('ref').href=refs[c.ref][1];
 $('charts').replaceChildren();
 c.data[0].forEach((_,j)=>{
   const b=document.createElement('button');b.className='tile';
   b.onclick=()=>{focus=j;paint();$('detail').scrollIntoView({block:'nearest'})};
   $('charts').append(b);
 });
 $('score').textContent='';
 if(!learn)questions();
 paint();
}
$('answers').onsubmit=e=>{
 e.preventDefault();if(learn||graded)return;
 const answer=Number(new FormData(e.target).get('answer')),evidence=Number($('evidence').value);
 const score=Number(answer===current)+Number(evidence===current);
 tries++;points+=score;graded=true;
 $('score').textContent=score+'/2 this patient · '+points+'/'+(tries*2)+' this session\n'+(answer===current?'Interpretation correct.':'Review the interpretation below.')+'\n'+(evidence===current?'Evidence correct.':'Strongest evidence • '+c.proof);
 $('takeaway').hidden=false;$('questions').disabled=true;selected=3;focus=c.focus;paint();
 $('score').scrollIntoView({block:'start'});
};
times.forEach((t,i)=>{
 const b=document.createElement('button');b.textContent=t;
 b.onclick=()=>{selected=i;paint()};$('times').append(b);
});
for(const i of [7,8,9,0]){
 const b=document.createElement('button');
 b.textContent=i===0?'Blood loss':cases[i].name.split(' · ')[0];
 b.value=i;b.onclick=()=>load(i);$('patterns').append(b);
}
cases.forEach((item,i)=>$('case').add(new Option(item.name,String(i))));
$('case').onchange=e=>load(Number(e.target.value));
$('next').onclick=()=>{load(learn?(current+1)%cases.length:random());window.scrollTo(0,0)};
$('all').onclick=()=>{
 const table=$('table');table.hidden=!table.hidden;
 $('all').textContent=table.hidden?'View table':'Hide table';
 $('all').setAttribute('aria-expanded',!table.hidden);
};
function sync(){
 const mode=document.body.classList.contains('sk-learning');
 if(learn===mode)return;
 learn=mode;load(learn&&new URLSearchParams(location.search).get('pattern')==='cushing'?7:learn?0:random());
}
new MutationObserver(sync).observe(document.body,{attributeFilter:['class']});
sync();
})();
