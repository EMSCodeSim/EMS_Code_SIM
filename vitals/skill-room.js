(()=>{
'use strict';
// Each row pairs a teaching cue with an actual control on the patient or instrument.
const skills={
 capnography:['Waveform capnography','Assess breathing, obtain a tracing and compare the next reading.',
 ['Look at the patient','#assess','Check responsiveness, airway, chest movement, rate and effort first. Address immediate threats without waiting for a reading.'],
 ['Collect exhaled gas','#attach','Use a compatible CO₂ sampling cannula for this spontaneously breathing patient. Connect the line, position the nasal prongs and align the oral scoop with the mouth per device instructions.'],
 ['Read the tracing','#screen','Look for repeating breaths. The rise shows exhaled CO₂, the plateau reflects alveolar gas and the final point before the drop is EtCO₂. Inspiration brings the trace back toward baseline. Freeze the strip to inspect a breath.'],
 ['Check the signal','#line','Compare the monitor rate with visible chest movement. A missing trace calls for immediate patient assessment and a check for displaced or blocked tubing.'],
 ['Trend the result','#repeat','Compare the second strip with the first. A typical adult reference is 35–45 mmHg. Ventilation, circulation and metabolism all affect EtCO₂. Interpret the shape, value and patient together.']],
 bp:['Manual blood pressure','Measure and report systolic and diastolic pressure in mmHg.',
 ['Prepare the arm','#gauge-container','Explain the exam. Fit a cuff to the bare upper arm and support it at heart level. Locate the brachial artery.'],
 ['Inflate the cuff','#pumpBtn','Estimate systolic pressure by palpation first. In this trainer, pump above the expected systolic until the beats disappear.'],
 ['Listen while releasing','#releaseBtn','Place the stethoscope over the brachial artery. Release slowly, about 2–3 mmHg per second. Note the first clear beat and where sounds disappear.'],
 ['Report both readings','#sysInput','Enter the first sound as systolic and disappearance as diastolic. Repeat uncertain readings and document arm, position and time.']],
 pulse:['Radial pulse','Find the pulse, count beats and report the rate.',
 ['Locate the artery','#radial','Rest the wrist. Place two fingertips on the thumb side and press gently. Find the pulse cue on the arm.'],
 ['Count each beat','#startBtn','Start the watch and count each pulse once. Notice spacing and strength. Keep counting until the timer stops.'],
 ['Calculate the rate','#pulseInput','For a regular rhythm, double the 30-second count. Count a full minute for an irregular rhythm in the field.'],
 ['Report the pulse','#checkBtn','Record beats per minute, site, rhythm and strength. Compare with the monitor if available.']],
 'respiratory-rate':['Respiratory rate','Count breaths and assess depth and effort.',
 ['Observe at rest','#torso','While the patient rests, watch the chest or abdomen without coaching the breathing pattern.'],
 ['Count cycles','#startBtn','Start the timer. One rise and fall is one breath. Count for the whole interval and watch for pauses.'],
 ['Assess the work','#depthGuess','Compare chest excursion and look for extra muscle use. A rate alone cannot describe ventilation.'],
 ['Record the rate','#rateGuess','Double a regular 30-second count. For irregular breathing count a full minute in practice. Enter rate, depth and effort.']],
 'pulse-ox':['Pulse oximetry','Obtain a reliable signal and interpret it in context.',
 ['Choose a site','#scenarioText','Check the patient first. Choose a warm, still finger with adequate circulation. Check for nail coverings and use a suitable sensor.'],
 ['Place the probe','#applyProbe','Align the emitter and detector across the finger. Apply the probe below and let the reading settle.'],
 ['Validate the signal','#pleth','Check the waveform and compare the displayed pulse with a palpable pulse. Motion, poor perfusion and skin pigmentation may affect accuracy.'],
 ['Interpret the reading','#choicesBox','Compare saturation, respiratory effort and mental status. Document oxygen delivery. Saturation alone does not measure ventilation.']],
 bgl:['Blood glucose','Prepare the meter and obtain a simulated sample.',
 ['Prepare the meter','#powerBtn','Explain the test, use hand hygiene and gloves, and confirm the device and compatible strips are ready. Turn on the meter.'],
 ['Insert a strip','#stripBtn','Check the strip expiration and storage. Insert a strip and wait for the sample prompt.'],
 ['Apply the sample','#applyBtn','Use a clean, dry site and a single-use lancet per protocol. Hold the sample control until the strip fills.'],
 ['Read and record','#reading','Check units and patient context. Repeat unexpected results per protocol. Dispose of sharps safely and disinfect the meter.']],
 temperature:['Temperature','Take a reading and document its route and units.',
 ['Assess the patient','#caseText','Review age, exposure and ability to cooperate. Select a safe site and compatible thermometer.'],
 ['Position the probe','#measureTemp','Use the indicated route and a clean cover as directed. Position the probe according to the device instructions, then start measurement.'],
 ['Wait for completion','#reading','Keep the device in position until it signals completion. Check units and site before interpreting.'],
 ['Document the finding','#classGuess','Select the temperature category and route. Record the exact reading and trend using the same method when possible.']],
 skin:['Skin and perfusion','Compare skin appearance, feel and capillary refill.',
 ['Inspect color','#skin','Use good lighting. Compare with baseline and inspect mucosa and palms. The left image is the reference.'],
 ['Assess by touch','#skin','Use the back of your hand to assess warmth and note moisture. In Learn, adjust the controls to compare appearances.'],
 ['Check refill','#crtBtn','Press a nail bed until blanched, release and watch color return. Try both speeds. Cold can slow refill.'],
 ['Integrate findings','#skin','Report color, temperature, moisture and refill alongside pulse and mental status. In Sim, examine an unknown patient.']],
 avpu:['AVPU','Identify the least stimulus that produces a response.',
 ['Observe first','#observeBtn','Look for spontaneous engagement and purposeful activity before speaking.'],
 ['Use voice','#voiceBtn','If needed, address the patient and give a simple command. Note whether they respond only to voice.'],
 ['Escalate only if needed','#painBtn','If there is no response to voice, use only an approved stimulus within training and protocol. Stop once a response is established.'],
 ['Reassess and classify','#airwayBtn','Assess airway and breathing immediately. Choose alert, responds to voice, responds to pain, or unresponsive. Document what you saw.']],
 aao:['Orientation','Ask open questions and identify which domains are intact.',
 ['Begin the conversation','#startBtn','Choose a patient and introduce yourself. Check hearing and language barriers. Use the transcript if sound is off.'],
 ['Person and place','#askPerson','Ask the patient their name and where they are. Avoid supplying the answers.'],
 ['Time and event','#askTime','Ask when it is and what happened. Allow time for a response.'],
 ['Report specifics','#log','Review the answers. Document each intact or impaired domain and any change from baseline.']],
 gcs:['Glasgow Coma Scale','Observe and score the best eye, verbal and motor responses.',
 ['Check for barriers','#scContext','Read the situation. Consider language, sedation or injuries that could interfere with testing.'],
 ['Eye opening','#btnEyes','Observe spontaneous opening before using sound or an approved stimulus. Record the best response observed.'],
 ['Verbal response','#btnVerbal','Ask an open orientation question. Distinguish conversation from isolated words or sounds.'],
 ['Motor response','#btnMotor','Give a clear command. Distinguish following commands from localization, withdrawal and abnormal posturing.'],
 ['Report components','#selE','Select E, V and M separately. Document untestable components as NT in practice and avoid a misleading total.']],
 trends:['Vital Sign Trends','Compare four assessments and decide what the changes mean.',
 ['Establish a baseline','#context','Select Initial. Read the first set and note breathing effort, responsiveness, oxygen delivery and signal quality.'],
 ['Compare readings','#times','Choose a reassessment time. Each chart shows one measure over time. Compare the values and units, as each scale is different.'],
 ['Connect the findings','#charts','Select a vital sign for its meaning. Compare breathing rate with effort and EtCO₂, and compare pressure with pulse and mental status.'],
 ['Explain the change','#takeaway','Read the case explanation and handoff. Switch to Sim to interpret a new patient before seeing the answer.']],
 'full-vitals-set':['Complete vital signs','Build a timed set of findings and compare trends.',
 ['Identify the encounter','#patient','Use a fictional patient. Enter the time and observed level of consciousness.'],
 ['Assess circulation and breathing','#pulse','Collect pulse, breathing, pressure and oxygen saturation. Include quality and oxygen support.'],
 ['Add relevant findings','#temperature','Record temperature with route, skin, pupils and glucose if obtained. Never invent missing values.'],
 ['Reassess and hand off','#trend','Compare with prior findings and interventions. Build the entry and verify units and times.']],
 'visual-airway-assessment':['Airway','Assess patency and ability to protect the airway.',
 ['Check the response','[data-a=speak]','Ask a short question. Listen for voice quality and how much the patient can say.'],
 ['Inspect the mouth','[data-a=look]','Look for visible obstruction, blood or secretions. Avoid blind finger sweeps.'],
 ['Listen for airflow','[data-a=listen]','Listen for air movement and abnormal sounds such as stridor or gurgling.'],
 ['Check protection','[data-a=protect]','Consider alertness and handling of secretions. Identify threats immediately and reassess after intervention.']],
 'respiratory-assessment-visual':['Breathing quality','Examine movement, effort and air entry.',
 ['Observe the chest','[data-step=inspect]','Assess rate, depth, symmetry and use of accessory muscles.'],
 ['Check the chest wall','[data-step=palpate]','Explain the exam and gently check for tenderness, instability or abnormal sensation.'],
 ['Compare lung fields','[data-step=listen]','Choose auscultation. Listen on bare skin, alternating matching upper and lower sites on both sides.'],
 ['Summarize findings','[data-field]','Visit all four sites. Identify sound quality and any asymmetry alongside movement and effort.']],
 'breath-sound-simulator':['Lung sounds','Compare eight sites on the front and back.',
 ['Prepare to listen','[data-ausc-view=front]','Explain the exam. Use the diaphragm on bare skin. Ask for comfortable breaths through the mouth if tolerated.'],
 ['Compare the front','.sv-point','Listen through a breath at each point. Alternate right and left at equal heights. Use patient-side labels.'],
 ['Compare the back','[data-ausc-view=back]','Switch to posterior. Avoid the shoulder blades and compare upper and lower fields on each side.'],
 ['Describe the sounds','.sv-point','Report side, level, intensity and added sounds. In Sim, identify both sides before submitting.']],
 'distal-csm-assessment':['Circulation and perfusion','Check distal circulation, sensation and movement.',
 ['Palpate the pulse','[data-step=pulse]','Check a pulse beyond the injury and compare with the opposite limb. Note strength and skin temperature.'],
 ['Test sensation','[data-step=sensation]','Ask where the patient feels light touch. Compare both sides for numbness or tingling.'],
 ['Check movement','[data-step=movement]','If safe, ask the patient to move their toes. Avoid forcing movement.'],
 ['Check color return','[data-step=cap]','Observe refill after release. Report findings together and repeat before and after splinting.']],
 'visual-neuro-stroke-assessment':['Motor and sensory exam','Compare sides and establish the timeline.',
 ['Check the face','[data-n=face]','Ask for a smile. Compare both corners of the mouth.'],
 ['Observe arm strength','[data-n=arms]','If safe, ask the patient to hold both arms out. Observe drift or asymmetry.'],
 ['Compare speech and touch','[data-n=speech]','Ask for a repeated phrase, then compare light touch on both sides.'],
 ['Confirm last known well','[data-n=lkw]','Ask a witness when the patient was last at baseline. Distinguish it from when the change was noticed.']],
 stroke:['BE FAST','Perform the screen and establish last known well.',
 ['Balance and eyes','#tab-balance','Ask about sudden imbalance and vision changes. Select Balance and Eyes. Avoid unsafe walking tests.'],
 ['Face','#tab-face','Ask for a smile and compare both sides.'],
 ['Arms','#tab-drift','Ask the patient to hold both arms out with palms up. Watch the full ten seconds for drift.'],
 ['Speech','#tab-speech','Ask for a familiar phrase. Listen for slurring or difficulty producing words.'],
 ['Time','#fTime','Establish last known well. Record each finding and follow local stroke protocol promptly for suspected stroke.']],
 'abdomen-pelvis-visual':['Abdomen and pelvis','Inspect and localize symptoms without repeated manipulation.',
 ['Inspect first','[data-step=inspect]','Ask where it hurts. Look for bruising, distention or injury while maintaining privacy.'],
 ['Compare quadrants','[data-q]','Use patient right and left. If appropriate, palpate gently, beginning away from pain and leaving the painful area last.'],
 ['Review tenderness','[data-step=palpate]','Distinguish localized pain from diffuse tenderness and guarding.'],
 ['Ask about hip pain','[data-step=pelvis]','Inspect for deformity and ask about pain. Avoid rocking or repeatedly compressing the pelvis.']],
 'visual-trauma-body-exam':['Trauma survey','Examine ten regions and localize injuries.',
 ['Address threats first','[data-r=Head]','Check scene safety, life-threatening bleeding and ABCs. Address threats as encountered.'],
 ['Survey the torso','[data-r=Chest]','Select head and neck, then chest, abdomen and pelvis. Inspect for injuries and ask about tenderness.'],
 ['Compare limbs','[data-r="Right arm"]','Check both arms and legs. Compare alignment and distal circulation, sensation and movement.'],
 ['Complete the survey','#finish','Assess the back when safe with appropriate assistance. Confirm all regions, then report location and side.']],
 'initial-assessment-video':['First look','Observe the scene and prioritize the first assessment.',
 ['Survey the scene','#patientVideo','From the approach identify hazards, number of patients and additional resources needed.'],
 ['Form an impression','#playVideo','Play the clip. Watch posture, effort, responsiveness and interactions.'],
 ['Pause and review','#patientVideo','Pause at a meaningful change. Separate what you can see from what requires direct examination.'],
 ['Prioritize','#assessmentForm','Identify immediate threats and what to check next. Answer using the scene evidence.']],
};
skills.pupil=['Pupils and gaze','Compare size, reaction and eye movements.',
 ['Check baseline size','#sizeChart','Compare both pupils in equal ambient light before using the penlight. Estimate diameter in millimeters.'],
 ['Illuminate each eye','#btnLightR','Test one side at a time. Observe the illuminated pupil and the opposite pupil. Let them recover before switching.'],
 ['Check tracking','#gaze','Ask the patient to keep their head still and follow a target. Compare both eyes and note any restricted movement.'],
 ['Document separately','#sizeR','Enter each size and reaction. Describe symmetry, tracking and changes from baseline.']];
skills['pupil-lab']=[...skills.pupil];
skills['pupil-lab'][0]='Pupil response lab';
['#eyes','#light0','#pad','#answers'].forEach((target,i)=>{
 const [label,,cue]=skills.pupil[i+2];skills['pupil-lab'][i+2]=[label,target,cue];
});
skills.chest=['Chest assessment','Compare the chest wall, movement and breath sounds.',...skills['respiratory-assessment-visual'].slice(2)];
skills.chest[3]=['Examine the chest wall','[data-step=palpate]','Ask about pain, inspect for injury and gently compare both sides. Note focal tenderness and relate it to chest movement.'];
skills['sample-history']=['SAMPLE history','Gather a focused history from the patient or witness.',
 ['Symptoms and allergies','#examInterview button','Ask what is bothering them. Ask about allergies and the reaction experienced.'],
 ['Medications and history','#examInterview button:nth-child(3)','Ask what they take, recent doses and relevant medical problems. Clarify any missed doses.'],
 ['Intake and events','#examInterview button:nth-child(5)','Ask when they last ate or drank and what happened leading up to this event.'],
 ['Prioritize and hand off','#prioritySelect','Identify the history that changes your priorities. Document the source and pertinent positives and negatives.']];
skills['pain-opqrst']=['OPQRST pain interview','Explore the symptom in the patient’s own words.',
 ['Onset and triggers','#examInterview button','Ask what the patient was doing when it started and what makes it better or worse.'],
 ['Quality and location','#examInterview button:nth-child(3)','Ask them to describe the feeling and point to where it starts. Ask whether it travels.'],
 ['Severity and timing','#examInterview button:nth-child(5)','Ask how severe it is using an appropriate scale and how it has changed over time.'],
 ['Summarize and reassess','#prioritySelect','Identify concerning features. Document the initial severity and repeat using the same scale.']];
skills['pediatric-assessment-triangle']=['Pediatric assessment triangle','Form a first impression before touching the child.',
 ['Appearance','#examInterview button','Observe tone, interaction, consolability, gaze and speech or cry in context of development.'],
 ['Work of breathing','#examInterview button:nth-child(2)','Look for positioning, retractions and nasal flaring. Listen for abnormal sounds.'],
 ['Circulation to skin','#examInterview button:nth-child(3)','Look for pallor, mottling or cyanosis in context of baseline skin tone and lighting.'],
 ['Combine the observations','#patternSelect','Describe each side and identify the pattern. Continue the primary assessment and address threats immediately.']];
const stations={
 'initial-assessment-video':'arrival','visual-airway-assessment':'airway','respiratory-assessment-visual':'breathing',
 'breath-sound-simulator':'lungs',chest:'chest','distal-csm-assessment':'perfusion','visual-neuro-stroke-assessment':'neuro',
 stroke:'stroke','abdomen-pelvis-visual':'abdomen','visual-trauma-body-exam':'trauma','sample-history':'sample',
 'pain-opqrst':'pain','pediatric-assessment-triangle':'pat'
};
const q=new URLSearchParams(location.search);
if(window!==window.top||['mode','embedded','case','skillsMode','bootcampMode'].some(k=>q.has(k)))return;
const page=location.pathname.split('/').filter(Boolean).pop()?.replace(/\.html$/,'');
const id=page==='respiratory-assessment-visual'&&q.get('key')==='chest_assessment'?'chest':page;
if(!Object.hasOwn(skills,id))return;
const [title,task,...steps]=skills[id];
const $=s=>document.querySelector(s);
const round=window.studentRound;
const station=stations[id];
const url=mode=>{
 const u=new URL(location.href);
 u.searchParams.delete('assignment');
 u.searchParams.set('view',mode);
 if(mode==='sim'&&station)u.searchParams.set('assignment',station);
 if(station==='perfusion')u.searchParams.set('key','perfusion');
 return u.href;
};
// Deferred script runs before the original instruments start acquiring readings.
if(id==='temperature'||id==='pulse-ox'){
 const take=document.createElement('button'),ox=id==='pulse-ox';
 take.type='button';take.className='sk-take';take.hidden=true;
 take.id=ox?'applyProbe':'measureTemp';
 take.textContent=ox?'Apply finger probe':'Take temperature';
 if(ox)$('#scenarioText').after(take);else $('.thermometer').before(take);
}
function init(){
 const body=document.body;
 body.classList.add('sk-room');
 body.dataset.skill=id;
 const shell=document.createElement('div');
 shell.id='skillRoom';
 shell.innerHTML=`<div class="sk-line"><a href="/vitals/">‹ Skills</a><span>EMSCodeSim &nbsp; / &nbsp; ${station?'Assessment':'Vital signs'}</span><button id="skInfo" type="button" hidden>Info</button></div>
 <div class="sk-row"><h1>${title}</h1><div class="sk-switch" role="group" aria-label="Practice mode"><button id="skLearn" type="button">Learn</button><button id="skSim" type="button">Sim</button></div></div>
 <div id="skTask">${task}</div>
 <div id="skCoach" hidden><div class="sk-meter"></div><div aria-live="polite"><strong id="skStep"></strong><p id="skCue"></p></div>
 <div class="sk-row"><button type="button" id="skPrev">Back</button><button type="button" id="skFind">Show me ↓</button><button type="button" id="skNext">Next →</button></div></div>`;
 body.prepend(shell);
 const artwork=document.createElement('script');
 artwork.src='/vitals/clinical-art.js';
 document.head.append(artwork);
 const info=$('#infoBtn,#btnInfo');
 if(info){$('#skInfo').hidden=false;$('#skInfo').onclick=()=>info.click()}
 const practice=$('.va-head select');
 if(practice&&!round)$('#skTask').after(practice);
 const detail=$('.app-vitals-learning-shell');
 if(detail){
   const extra=document.createElement('details');
   extra.className='sk-extra';extra.innerHTML='<summary>More practice, explanations and review</summary>';
   detail.before(extra);extra.append(detail);
 }
 if($('#practicePanel')){
   $('.lesson-tab[data-panel="practicePanel"]')?.click();
   const tabs=$('.lesson-tabs');
   if(tabs&&!round){
     const extra=document.createElement('details');
     extra.className='sk-extra';extra.innerHTML='<summary>Review full lesson and knowledge checks</summary>';
     tabs.before(extra);extra.append(tabs);
     extra.ontoggle=()=>{if(!extra.open)$('.lesson-tab[data-panel="practicePanel"]').click()};
   }
 }
 let learn=false,step=0;
 const jump=document.createElement('button');
 jump.type='button';jump.id='skReturn';jump.textContent='↑ Return to step';jump.hidden=true;
 body.append(jump);
 jump.onclick=()=>{shell.scrollIntoView({block:'start'});jump.hidden=true;$('#skNext').focus({preventScroll:true})};
 new IntersectionObserver(([entry])=>{if(entry.isIntersecting)jump.hidden=true}).observe($('#skNext'));
 const bars=steps.map(()=>$('.sk-meter').appendChild(document.createElement('i')));
 function draw(){
   const [label,target,cue]=steps[step];
   document.querySelectorAll('.sk-focus').forEach(x=>x.classList.remove('sk-focus'));
   $('#skLearn').setAttribute('aria-pressed',String(learn));
   $('#skSim').setAttribute('aria-pressed',String(!learn));
   $('#skCoach').hidden=!learn;
   $('#skTask').hidden=learn;
   body.classList.toggle('sk-learning',learn);
   if(!learn)return;
   $('#skStep').textContent=(step+1)+' / '+steps.length+'   ·   '+label;
   $('#skCue').textContent=cue;
   bars.forEach((bar,i)=>bar.classList.toggle('sk-lit',i<=step));
   $('#skPrev').disabled=!step;
   $('#skNext').textContent=step===steps.length-1?'Start Sim →':'Next →';
   let node=$(target);
   if(id==='temperature'&&step===2&&!node.getClientRects().length)node=$('#measureTemp');
   if(id==='temperature'&&step===1&&node.hidden)node=$('#reading');
   if(id==='pulse-ox'&&step===1&&node.hidden)node=$('#pleth');
   node?.classList.add('sk-focus');
   $('#skFind').hidden=!node;
   $('#skFind').onclick=()=>{
     node.scrollIntoView({block:'center'});
     jump.hidden=$('#skNext').getBoundingClientRect().bottom>0;
   };
 }
 function change(wantLearn){
   if(round&&wantLearn){window.open(url('learn'),'_blank','noopener');return}
   if(station&&!round&&!wantLearn){location.assign(url('sim'));return}
   if(learn&&!wantLearn)startPatient();
   learn=wantLearn;
   history.replaceState(history.state,'',url(learn?'learn':'sim'));
   if($('#practicePanel'))$('.lesson-tab[data-panel="practicePanel"]')?.click();
   draw();
 }
 $('#skLearn').onclick=()=>change(true);
 $('#skSim').onclick=()=>change(false);
 $('#skPrev').onclick=()=>{if(step>0)step--;draw()};
 $('#skNext').onclick=()=>{if(step===steps.length-1)change(false);else{step++;draw()}};
 learn=!round&&(q.get('view')==='learn'||!!station);
 if(round){
   $('#skLearn').title='Open a separate guided practice patient';
   $('#skLearn').textContent='Learn ↗';
   $('#skTask').textContent='Record your observations and choose a working impression when asked. Check your answer to see how the findings fit together.';
 }
 if(id==='capnography'){
   document.addEventListener('capno-step',event=>{
     if(learn){step=event.detail;draw()}
   });
 }
 const resetSkin=id==='skin'?setupSkin():null;
 function startPatient(){
   resetSkin?.();
   if(id==='aao'||(id==='pupil-lab'&&!location.hash)){
     const picker=$(id==='aao'?'#scenarioSelect':'#cases');
     const first=id==='aao'?1:0;
     picker.selectedIndex=first+Math.floor(Math.random()*(picker.options.length-first));
     picker.dispatchEvent(new Event('change'));
   }
 }
 if(!learn)startPatient();
 setupWorkflow();

 if(round&&$('.sr-top')){
   const bar=$('.sr-top');
   $('#skTask').textContent=bar.querySelector('p').textContent;
   bar.querySelector('p').remove();
   $('#skTask').after(bar);
 }
 draw();
}
// Standalone practice only. Assignment sessions keep their own record and navigation.
function setupWorkflow(){
 const flow=document.createElement('ol');
 flow.id='skFlow';
 for(const label of ['Examine','Record findings','Check answer','Review explanation']){
   const item=document.createElement('li');item.textContent=label;flow.append(item);
 }
 $('#skTask').after(flow);
 const checks={
   bp:'#submitBtn',pulse:'#checkBtn','respiratory-rate':'#checkBtn',temperature:'#checkBtn',
   capnography:'#report button[type=submit]',skin:'#skCheck','pupil-lab':'#grade',pupil:'#btnGrade',avpu:'#checkBtn',gcs:'#showResults',
   stroke:'#btnGrade',trends:'#answers button.primary','initial-assessment-video':'#assessmentForm button[type=submit]',
   'sample-history':'#sampleForm button[type=submit]','pain-opqrst':'.primary-btn[type=submit]',
   'pediatric-assessment-triangle':'.primary-btn[type=submit]'
 };
 const check=checks[id]&&$(checks[id]);
 if(check){
   check.textContent=id==='pupil-lab'?'Check answer & save':'Check answer';
   check.removeAttribute('aria-label');
 }
 const sim=()=>!document.body.classList.contains('sk-learning');
 const seen=new Set();
 const guard=(required,fields,message)=>{
   const status=document.createElement('div');
   status.setAttribute('role','status');status.className='sk-alert';check.after(status);
   document.addEventListener('click',event=>{
     const key=event.target.closest('button')?.id;
     if(['next','nextBtn','btnNewCase'].includes(key)){seen.clear();status.textContent=''}
     if(required.includes(key)||key==='voiceBtn'||key==='painBtn')seen.add(key);
     if(event.target.closest('button')!==check||!sim())return;
     status.textContent='';
     const needed=id==='avpu'?({V:['voiceBtn'],P:['voiceBtn','painBtn'],U:['voiceBtn','painBtn']}[document.querySelector('[data-answer].selected')?.dataset.answer]||[]):[];
     if([...required,...needed].some(k=>!seen.has(k))||fields.some(k=>!$('#'+k).value)){
       event.stopImmediatePropagation();event.preventDefault();status.textContent=message;
     }
   },true);
 };
 if(id==='gcs'){
   const fields=['selE','selV','selM'];
   const clear=()=>fields.forEach(k=>$('#'+k).selectedIndex=0);
   fields.forEach(k=>$('#'+k).add(new Option('Select response…',''),0));
   clear();$('#next').addEventListener('click',clear);
   guard(['btnEyes','btnVerbal','btnMotor'],fields,'Test and score eye, verbal and motor responses first.');
 }
 if(id==='pupil')$('#gaze').addEventListener('input',()=>seen.add('gaze'));
 if(id==='pupil')guard(['btnLightR','btnLightL','gaze'],['sizeR','sizeL','reactR','reactL','trackR','trackL','perl'],'Use both penlights and the tracking slider. Record size, reaction, tracking and PERL.');
 if(id==='avpu')guard(['observeBtn'],[],'Observe first and test the response you selected. Stop at the first meaningful response.');
 function panel(anchor,markup,grade){
   const box=document.createElement('section');box.className='sk-sheet';
   box.innerHTML='<strong>Record findings</strong>'+markup+'<button type="button" class="sk-grade">Check answer</button><div role="status"></div>';
   anchor.after(box);
   const report=box.lastElementChild;
   box.querySelector('.sk-grade').onclick=()=>{
     const blank=[...box.querySelectorAll('select,input')].find(f=>!f.value.trim()||!f.checkValidity());
     if(blank){report.textContent='Complete each finding first.';blank.focus();return}
     report.textContent=grade();
     report.scrollIntoView({block:'nearest'});
   };
   const clear=()=>report.textContent='';
   box.addEventListener('input',clear);
   return ()=>{clear();box.querySelectorAll('select,input').forEach(f=>f.value='')};
 }
 const number=(key,label)=>'<label>'+label+'<input type="number" inputmode="numeric" min="0" required id="'+key+'"></label>';
 const select=(key,label,items)=>'<label>'+label+'<select id="'+key+'"><option value="">Choose…</option>'+items.map(x=>'<option>'+x+'</option>').join('')+'</select></label>';
 if(id==='bgl'){
   const bands=['Low','Within exercise band','High','Very high'];
   const reset=panel($('#status'),number('skMg','Meter reading (mg/dL)')+select('skBand','Interpretation',bands),()=>{
     const n=Number($('#reading').textContent);
     if(!(n>0))return 'Complete the meter test first.';
     const band=n<70?0:n<=180?1:n<=350?2:3;
     const score=Number(+$('#skMg').value===n)+Number($('#skBand').value===bands[band]);
     return score+'/2 • '+n+' mg/dL — '+bands[band]+'. Why? '+[
       'Below 70 can help explain altered mentation. Assess airway protection and follow local protocol.',
       '70–180 is the practice range here. Investigate other causes of any change in mental status.',
       '181–350 exceeds this exercise’s reference band. Check symptoms and hydration.',
       'Over 350 is markedly elevated. Assess breathing and hydration. Glucose alone cannot confirm ketoacidosis.'
     ][band];
   });
   new MutationObserver(reset).observe($('#reading'),{childList:true});
 }
 if(id==='aao'){
   const cases={
     basic:['Chest tightness', '1111'],confused:['Dizziness on a bus and a missing wallet','0001'],
     aphasia:['Car crash','1111'],intox:['Feeling ill after a party','1101']
   };
   const names=['Person','Place','Time','Event'];
   const reset=panel($('#log'),'<p id="skFacts"></p>'+names.map((n,i)=>select('skAxis'+i,n,['Matches','Incorrect or uncertain'])).join(''),()=>{
     if(names.some(n=>!$('#ask'+n).dataset.asked))return 'Ask all four questions first.';
     const key=cases[$('#scenarioSelect').value||'basic'][1];
     const matches=names.filter((_,i)=>key[i]==='1');
     const missed=names.filter((_,i)=>Number(key[i])!==Number($('#skAxis'+i).selectedIndex===1));
     return (4-missed.length)+'/4 • Oriented ×'+matches.length+'. Matches: '+matches.join(', ')+'. '+(missed.length?'Recheck '+missed.join(', ')+'. ':'')+'Compare each reply with the dispatch facts. Short or slurred speech can still convey a correct answer.';
   });
   function facts(){
     reset();$('#skFacts').textContent='Verified by crew • Jordan Smith, hospital ED, Tuesday at 2 pm. '+cases[$('#scenarioSelect').value||'basic'][0]+'.';
   }
   facts();$('#scenarioSelect').addEventListener('change',facts);$('#nextBtn').addEventListener('click',facts);
 }
 if(id==='full-vitals-set'){
   const cases=[
    ['After a fall, an adult becomes pale, cool and less responsive.',[94,20,120,78,98],[124,30,88,60,96],1,'A rising pulse and falling pressure with worsening mentation suggest poor perfusion. Assess for bleeding even with preserved saturation.'],
    ['An adult with dyspnea can now speak in full sentences after care.',[118,32,142,86,88],[96,20,132,82,96],2,'Respiratory rate falls as speech and saturation improve. Together these support improvement. Reassess for fatigue.'],
    ['An adult becomes difficult to wake. Breaths are increasingly shallow.',[86,14,120,74,97],[74,6,112,70,89],0,'Slower, shallow breaths with declining responsiveness suggest inadequate ventilation. Assess airway and breathing immediately.']
   ];
   const labels=['Pulse /min','Breaths /min','Systolic mmHg','Diastolic mmHg','SpO₂ %'];
   const choices=['Inadequate ventilation','Possible shock','Improving respiratory status'];
   let index=Math.floor(Math.random()*cases.length),examined=false;
   const host=document.createElement('section');host.className='sk-sheet';
   $('#vitalsForm').before(host);
   host.innerHTML='<strong>Reassess the patient</strong><p></p><button type="button">Repeat vital signs</button><p aria-live="polite"></p>';
   const reset=panel(host,labels.map((l,i)=>number('skVital'+i,l)).join('')+select('skImpression','Working impression',choices),()=>{
     if(!examined)return 'Repeat the vital signs first.';
     const [,,values,key,why]=cases[index];
     const missed=labels.filter((_,i)=>+$('#skVital'+i).value!==values[i]);
     const correct=$('#skImpression').value===choices[key];
     return (5-missed.length+Number(correct))+'/6 • '+choices[key]+'. Expected • '+format(values)+'. '+(missed.length?'Review '+missed.join(', ')+'. ':'')+'Why? '+why;
   });
   const format=([p,r,s,d,o])=>'Pulse '+p+' • RR '+r+' • BP '+s+'/'+d+' • SpO₂ '+o+'%';
   function start(){examined=false;reset();host.querySelector('p').textContent=cases[index][0]+' Initial • '+format(cases[index][1]);host.lastElementChild.textContent=''}
   host.querySelector('button').onclick=()=>{examined=true;host.lastElementChild.textContent='5 min • '+format(cases[index][2])};
   const next=document.createElement('button');next.type='button';next.textContent='Next patient';
   next.onclick=()=>{index=(index+1)%cases.length;start()};
   host.nextElementSibling.append(next);start();
 }
}
function setupSkin(){
 const controls=$('.under-skin');
 const box=document.createElement('div');
 box.className='sk-skin';
 box.innerHTML='<button type="button" id="skTouch">Feel the skin</button> <button type="button" id="skRefill">Check nail refill</button><p role="status" id="skSense"></p><label>Color compared with baseline <select id="skColor"><option value="">Choose</option><option>Pale</option><option>Flushed</option><option>Unchanged</option></select></label><label>Color return <select id="skTime"><option value="">Choose</option><option>Under 2 seconds</option><option>Over 2 seconds</option></select></label><button type="button" id="skCheck">Check findings</button> <button type="button" id="skAnother">New patient</button><p role="status" id="skResult"></p>';
 controls.before(box);
 let patient,touched,measured,timeout;
 function reset(){
   clearTimeout(timeout);
   patient=[['Pale','Cool and clammy',2],['Flushed','Warm and dry',1],['Unchanged','Warm and dry',1]][Math.floor(Math.random()*3)];
   for(const b of document.querySelectorAll('.under-skin .tbtn[aria-pressed=true]'))b.click();
   if(patient[0]!=='Unchanged')$(patient[0]==='Pale'?'#btnPale':'#btnFlush').click();
   $(patient[2]===2?'#speedSlow':'#speedFast').click();
   $(patient[2]===2?'#moistWet':'#moistDry').click();
   $('#skTime').value=$('#skColor').value='';
   $('#skResult').textContent=$('#skSense').textContent='';
   touched=measured=false;
   $('#skRefill').disabled=$('#skAnother').disabled=false;
 }
 $('#skTouch').onclick=()=>{touched=true;$('#skSense').textContent=patient[1]};
 $('#skRefill').onclick=()=>{
   $('#crtBtn').click();measured=false;
   $('#skAnother').disabled=$('#skRefill').disabled=true;
   timeout=setTimeout(()=>{measured=true;$('#skRefill').disabled=$('#skAnother').disabled=false},4100);
 };
 $('#skCheck').onclick=()=>{
   const color=$('#skColor'),time=$('#skTime');
   $('#skResult').textContent=(!touched||!measured||!color.value||!time.value)?'Feel the skin, watch the full refill and answer both items.':
    (Number(color.value===patient[0])+Number(time.selectedIndex===patient[2]))+'/2 · '+patient[0]+' · '+patient[1]+' · '+time.options[patient[2]].text+'. Compare color with baseline and time the return after release. A longer delay can reflect reduced peripheral perfusion or cold skin.';
 };
 $('#skAnother').onclick=reset;
 return reset;

}
if(document.readyState==='complete')init();else window.addEventListener('DOMContentLoaded',()=>queueMicrotask(init),{once:true});
})();

