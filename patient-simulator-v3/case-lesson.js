'use strict';
// Optional, local post-call study content. A lesson must match the actual
// scenario definition, never a URL parameter or an AI-inferred diagnosis.
// Do not add facts to the call model or change the scenario score.
const lessonSources = {
  anatomy:['NHLBI • What asthma is','https://www.nhlbi.nih.gov/health/asthma'],
  triggers:['NHLBI • Asthma attacks','https://www.nhlbi.nih.gov/health/asthma/attacks'],
  meds:['NHLBI • Asthma medicines','https://www.nhlbi.nih.gov/health/asthma/treatment-action-plan'],
  controller:['GINA 2026 • Medication classes and relievers','https://ginasthma.org/2026-gina-summary-guide/'],
  acute:['GINA 2026 • Acute exacerbation, figure 9','https://ginasthma.org/wp-content/uploads/2026/07/GINA-Summary-Guide-2026-WEB-WMS.pdf#page=36'],
  metro:['Denver Metro EMS • July 2026, adult respiratory distress and wheezing (2010/2030)','https://dmemsmd.org/wp-content/uploads/sites/51/2026/07/DMEMSMD-Protocols-July-2026-FINAL-2026-07-20.pdf#page=59'],
  protocols:['Denver Metro EMS • Current protocols and updates','https://dmemsmd.org/']
};
const caseLessons = Object.freeze({
  'adult-asthma': {
    title:'Asthma: beyond the wheeze',
    duration:'About 6 minutes',
    intro:'Connect your breathing-difficulty call to the underlying airway problem, common medications and field priorities.',
    chapters:[
      {id:'anatomy',tab:'A&P',title:'01 • Inside the airway',lead:'Asthma is a chronic inflammatory airway condition with variable obstruction. During a flare, three changes restrict the space through which air moves.',image:true,cards:[
        ['Muscle tightens','Bronchial smooth muscle contracts around the smaller airways. This is bronchospasm.'],
        ['Lining swells','Inflammation thickens the airway wall and reduces the opening.'],
        ['Mucus accumulates','Extra secretions further reduce the airway diameter. Air can become trapped during exhalation.']
      ], takeaway:'Moving air out becomes harder. Exhalation can be prolonged, and the work of breathing rises. Oxygenation and ventilation are related but not interchangeable: a pulse oximeter does not measure carbon dioxide clearance.',connect:'In your call, think back to the chest movement, speech, and air entry you examined. Which findings suggested difficulty moving air?',sources:['anatomy','triggers']},
      {id:'recognition',tab:'Recognize',title:'02 • Recognize the pattern',lead:'A history of asthma can support your impression, but the chief complaint alone does not prove the cause. Collect evidence while addressing immediate threats.',cards:[
        ['Look','Posture, effort, retractions, ability to speak and alertness. Ask how the current attack differs from usual.'],
        ['Listen & measure','Compare air movement on both sides. Look at the respiratory rate, rhythm and effort; trend actual vital signs and waveform capnography if available.'],
        ['Ask','Recent illness or other triggers, known allergies, symptom onset, inhaler use and effect, prior severe attacks, admissions, ICU care or intubation.']
      ], takeaway:'Think beyond asthma: anaphylaxis, pneumothorax, pneumonia, pulmonary edema, foreign-body/upper airway problems and pulmonary embolism can present with breathlessness. Wheeze is not a diagnosis.',connect:'In this fictional scenario, Jordan had asthma, tried her albuterol inhaler three times with little benefit and had previously been hospitalized twice. Compare those authored facts with what you actually established through Talk.',sources:['triggers','acute','metro']},
      {id:'medications',tab:'Home meds',title:'03 • What might be in the patient’s bag?',lead:'Inhaler color alone is not a reliable identifier. Read the medication name and device, then establish what it is for, when it was used and whether it helped.',meds:[
        ['Quick relief','Albuterol (salbutamol)','Short-acting beta₂ agonist (SABA)','Relaxes bronchial smooth muscle; tremor and faster heart rate can occur. Record recent use and response.'],
        ['Controller','Budesonide or fluticasone','Inhaled corticosteroid (ICS)','Reduces airway inflammation over time; a plain ICS inhaler is not a rapid bronchodilator.'],
        ['Combined treatment','Budesonide–formoterol','ICS + long-acting beta₂ agonist (LABA)','Some prescribed regimens use this for both maintenance and relief. Do not assume every combination inhaler is a reliever.'],
        ['Other controller','Montelukast','Leukotriene receptor antagonist','Oral preventive medication; not an immediate rescue treatment.'],
        ['Recent flare','Prednisone / prednisolone','Systemic corticosteroid','A recent prescription may signal an exacerbation; anti-inflammatory action is not an instant reversal of bronchospasm.'],
        ['Specialist care','Benralizumab or dupilumab','Biologic medicines','Selected patients with difficult-to-control asthma may receive injections; these are preventive therapies, not field rescue drugs.']
      ], takeaway:'Ask about all medications, not just the rescue inhaler. The product, prescribed regimen, last use, response and allergies are useful handoff details. Controller and rescue regimens differ.',connect:'The authored case includes an albuterol inhaler, not the other medications above. These are examples of medicines you may encounter on future calls.',sources:['meds','controller']},
      {id:'field',tab:'Field care',title:'04 • What care is trying to accomplish',lead:'Field care aims to preserve oxygen delivery, support adequate ventilation, reduce airway obstruction when appropriate, and get the patient to definitive care. Use your agency’s current medical direction and authorized scope.',cards:[
        ['Oxygenation','Supplemental oxygen addresses low oxygen levels; it does not itself relax constricted bronchi or establish adequate ventilation.'],
        ['Bronchodilation','Albuterol relaxes airway smooth muscle. Ipratropium is an adjunct bronchodilator in applicable protocols; steroids address inflammation more slowly.'],
        ['Escalation','In severe or deteriorating cases, early ALS involvement, transport and ventilatory support are important. Assisted ventilation is a separate lifesaving skill; avoid excessive rate or volume and allow exhalation.'],
        ['Advanced care context','Depending on protocol and presentation, ALS options may include noninvasive ventilation in selected patients, systemic steroids, magnesium or epinephrine for specific indications. These are not universal EMT interventions.']
      ], takeaway:'Denver Metro’s adult wheezing pathway covers additional medications and escalation options. Medic 2 models selected actions, not every treatment in that pathway. Consult current local protocols for indications, dosing, route, contraindications and scope; no dosing table is provided here.',connect:'Compare your patient’s breathing effort and air entry before and after care. Did the findings actually change, or did you only record that an intervention started?',sources:['metro','protocols','acute']},
      {id:'redflags',tab:'Red flags',title:'05 • Watch for the patient who is tiring',lead:'An asthma patient may worsen even as a monitor reading looks better. Look at the patient, not just the monitor.',cards:[
        ['Quiet chest','Decreasing wheeze may mean improving airflow, or critically reduced airflow. Compare air entry, effort and speech.'],
        ['Fatigue & altered responsiveness','Weak chest movement, falling effort and new drowsiness or confusion can signal impending respiratory failure. A slower respiratory rate is not necessarily improvement.'],
        ['Poor response or sudden change','Reassess the patient, check equipment and consider other causes or complications. A sudden asymmetric exam or new chest pain should prompt reassessment for alternatives, including pneumothorax.']
      ], takeaway:'Trend findings, recognize when spontaneous ventilation is no longer adequate, and use your local escalation and ventilation protocols. Report baseline findings, interventions, response and latest readings rather than claiming improvement based on one number.',connect:'Review your actual decision replay. What was your earliest clue of improvement or deterioration? What did you reassess before handoff?',sources:['acute','metro']},
      {id:'check',tab:'Quick check',title:'06 • Check your understanding',lead:'Four independent practice questions. Answer and read the explanations. This is not part of your simulation score.',questions:[
        {q:'What changes narrow the airways during an asthma flare?',choices:['Smooth muscle constriction, inflammation and mucus','Alveolar rupture alone','Pulmonary blood clot formation','Slow heart rate alone'],correct:0,why:'Asthma primarily affects the conducting airways; constriction, swelling and retained secretions reduce the opening for airflow.'},
        {q:'Which statement about an albuterol inhaler is accurate?',choices:['It directly corrects carbon dioxide retention in every patient','It is a short-acting bronchodilator; previous doses and response matter','It is an inhaled corticosteroid','It replaces the need for reassessment'],correct:1,why:'Albuterol can relieve bronchospasm. Reassess actual breathing, and report prior use and effects rather than assuming it worked.'},
        {q:'A patient’s wheeze becomes quieter, chest movement weakens and they become drowsy. What is the concern?',choices:['A quieter chest proves recovery','Oxygen saturation alone will establish ventilation','Possible critically reduced airflow and impending respiratory failure','The reduced breathing effort establishes that anxiety has resolved'],correct:2,why:'Less audible wheeze with reduced effort and alertness can reflect failing ventilation rather than relief. Assess promptly and follow authorized escalation and ventilation protocols.'},
        {q:'Which observation best helps determine response after an intervention?',choices:['Document that the treatment button was clicked','Compare only the pulse rate','Look only at the last SpO₂ reading','Repeat assessment of effort, air entry, responsiveness and measured vitals'],correct:3,why:'A repeat patient assessment plus recorded vital trends provides stronger evidence of response than a single reading or the fact that care was started.'}
      ],sources:['anatomy','meds','acute','metro']}
    ]
  }
});
const lessonDialog=byId('caseLessonDialog'),lessonBody=byId('caseLessonBody');
let activeLesson=null,lessonChapter=0;
const lessonAnswers=new Map();
function lessonNode(parent,tag,value='',className=''){
  const node=item(parent,tag,value);if(className)node.className=className;return node;
}
function drawAirwayComparison(parent){
  const fig=lessonNode(parent,'figure','','lesson-airways');
  // Original simplified cross-sections, not a reproduction of a clinical figure.
  for(const [name,narrow] of [['Open airway',false],['During an asthma flare',true]]){
    const pane=lessonNode(fig,'div','','lesson-airway');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 200 170');svg.setAttribute('role','img');svg.setAttribute('aria-label',narrow?'Illustration: contracted muscle, swollen lining and mucus surround a small airway opening':'Illustration: airway with relaxed muscle and open lumen');
    const create=(tag,attrs)=>{const n=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);svg.append(n);return n;};
    create('circle',{cx:100,cy:82,r:72,fill:'#804a58',stroke:'#e4a6ac','stroke-width':2});
    create('circle',{cx:100,cy:82,r:narrow?53:62,fill:'#ed9d96'});
    create('circle',{cx:100,cy:82,r:narrow?31:53,fill:'#122b3b',stroke:'#ffc7b2','stroke-width':3});
    if(narrow){for(const [cx,cy,rx,ry] of [[84,68,11,6],[113,99,12,7],[110,63,7,5]])create('ellipse',{cx,cy,rx,ry,fill:'#f1d27b'});}
    create('path',{d:narrow?'M94 81h12m-5-5 5 5-5 5':'M72 82h56m-9-9 9 9-9 9',fill:'none',stroke:'#78f0d3','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'});
    pane.append(svg);lessonNode(pane,'strong',name);lessonNode(pane,'small',narrow?'Less space for air':'More space for air');
  }
  const legend=lessonNode(fig,'figcaption','','lesson-legend');
  for(const [name,kind] of [['Smooth muscle','muscle'],['Airway lining','lining'],['Mucus','mucus'],['Airflow cue','air']]){
    const entry=lessonNode(legend,'span','');entry.dataset.color=kind;entry.append(document.createTextNode(name));
  }
  lessonNode(parent,'small','Conceptual cross-section, not to scale.','muted');
}
function renderLessonChapter(index){
  if(!activeLesson||!lessonDialog.open)return;
  const chapters=activeLesson.chapters;lessonChapter=Math.min(chapters.length-1,Math.max(0,index));const chapter=chapters[lessonChapter];
  byId('lessonPosition').textContent='Section '+(lessonChapter+1)+' of '+chapters.length;
  byId('caseLessonChapterPicker').value=String(lessonChapter);
  for(const b of byId('caseLessonTabs').children){const current=Number(b.dataset.chapter)===lessonChapter;b.setAttribute('aria-pressed',String(current));if(current)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');}
  lessonBody.replaceChildren();lessonBody.scrollTop=0;
  const heading=lessonNode(lessonBody,'h3',chapter.title);heading.tabIndex=-1;
  lessonNode(lessonBody,'p',chapter.lead,'lesson-lead');
  if(chapter.image)drawAirwayComparison(lessonBody);
  if(chapter.cards){
    const grid=lessonNode(lessonBody,'div','','lesson-card-grid');
    for(const [name,body] of chapter.cards){const card=lessonNode(grid,'article','','lesson-card');lessonNode(card,'h4',name);lessonNode(card,'p',body);}
  }
  if(chapter.meds){
    const grid=lessonNode(lessonBody,'div','','lesson-card-grid lesson-meds');
    for(const [purpose,name,group,body] of chapter.meds){const card=lessonNode(grid,'article','','lesson-card');lessonNode(card,'span',purpose,'lesson-badge');lessonNode(card,'h4',name);lessonNode(card,'strong',group);lessonNode(card,'p',body);}
  }
  if(chapter.takeaway){const c=lessonNode(lessonBody,'aside','','lesson-takeaway');lessonNode(c,'strong','Key takeaway');lessonNode(c,'p',chapter.takeaway);}
  if(chapter.connect){const c=lessonNode(lessonBody,'aside','','lesson-connect');lessonNode(c,'strong','Connect to your call');lessonNode(c,'p',chapter.connect);}
  if(chapter.questions){
    for(const [i,q] of chapter.questions.entries()){
      const card=lessonNode(lessonBody,'fieldset','','lesson-question');lessonNode(card,'legend',(i+1)+'. '+q.q);
      const buttons=lessonNode(card,'div','','lesson-answers');
      const feedback=lessonNode(card,'p','','lesson-feedback');feedback.setAttribute('role','status');feedback.hidden=true;
      const answer=choice=>{lessonAnswers.set(i,choice);for(const [j,b] of [...buttons.children].entries())b.setAttribute('aria-pressed',String(j===choice));feedback.hidden=false;feedback.classList.toggle('correct',choice===q.correct);feedback.textContent=(choice===q.correct?'Correct. ':'Review and try again. ')+q.why;updateLessonCheck();};
      for(const [j,choice] of q.choices.entries()){const button=lessonNode(buttons,'button',choice);button.type='button';button.setAttribute('aria-pressed','false');button.onclick=()=>answer(j);}
      if(lessonAnswers.has(i))answer(lessonAnswers.get(i));
    }
    lessonNode(lessonBody,'p','','lesson-check-total').id='lessonCheckResult';updateLessonCheck();
    const reset=lessonNode(lessonBody,'button','Try the questions again');reset.type='button';reset.onclick=()=>{lessonAnswers.clear();renderLessonChapter(lessonChapter);};
  }
  const references=lessonNode(lessonBody,'details','','lesson-references');lessonNode(references,'summary','Read the sources');
  const links=lessonNode(references,'ul','');
  for(const key of chapter.sources){const [title,url]=lessonSources[key],li=lessonNode(links,'li',''),a=lessonNode(li,'a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';}
  byId('lessonPrevious').disabled=lessonChapter===0;
  byId('lessonNext').textContent=lessonChapter===chapters.length-1?'Back to evaluation':'Next section →';
  heading.focus({preventScroll:true});
}
function updateLessonCheck(){
  const total=byId('lessonCheckResult');if(!total||!activeLesson)return;
  const questions=activeLesson.chapters.find(c=>c.questions)?.questions||[];
  const correct=questions.filter((q,i)=>lessonAnswers.get(i)===q.correct).length;
  total.textContent=lessonAnswers.size+' of '+questions.length+' answered • '+correct+' correct. Optional practice only.';
}
function prepareCaseLesson(caseId){
  activeLesson=Object.hasOwn(caseLessons,caseId)?caseLessons[caseId]:null;
  byId('caseLessonCard').hidden=!activeLesson;
  if(!activeLesson)return;
  byId('caseLessonCardTitle').textContent=activeLesson.title;
  byId('caseLessonCardIntro').textContent=activeLesson.intro;
  byId('caseLessonDuration').textContent=activeLesson.duration+' • Optional';
  byId('caseLessonTitle').textContent=activeLesson.title;
  const tabs=byId('caseLessonTabs'),picker=byId('caseLessonChapterPicker');tabs.replaceChildren();picker.replaceChildren();
  for(const [i,chapter] of activeLesson.chapters.entries()){
    const button=lessonNode(tabs,'button',chapter.tab);button.type='button';button.dataset.chapter=String(i);button.onclick=()=>renderLessonChapter(i);
    const option=lessonNode(picker,'option',(i+1)+'. '+chapter.tab);option.value=String(i);
  }
}
function openCaseLesson(){
  // No topic, answer, or lesson text rendered during the active call.
  if(!call.finished||!activeLesson||lessonDialog.open)return;
  lessonDialog.showModal();renderLessonChapter(lessonChapter);
}
byId('caseLessonChapterPicker').onchange=event=>renderLessonChapter(Number(event.target.value));
byId('openCaseLesson').onclick=openCaseLesson;
byId('closeCaseLesson').onclick=()=>lessonDialog.close();
byId('lessonPrevious').onclick=()=>renderLessonChapter(lessonChapter-1);
byId('lessonNext').onclick=()=>{if(lessonChapter===activeLesson.chapters.length-1)lessonDialog.close();else renderLessonChapter(lessonChapter+1);};
