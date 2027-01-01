/* Existing installed Roadmap apps send source, topic, cert and task to the
 * Games Arcade URL. Keep that URL stable and route the learning intent here.
 * Query text is displayed only with textContent and is not copied to links. */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  if ((params.get('source') || '').toLowerCase() !== 'roadmap') return;
  const panel = document.getElementById('roadmapCompanion');
  if (!panel) return;
  const clean = value => String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 160);
  const topic = clean(params.get('topic'));
  const task = clean(params.get('task'));
  const cert = clean(params.get('cert')).toLowerCase();
  const norm = value => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const label = value => value.replace(/[_-]+/g, ' ');
  const words = norm(topic + ' ' + task);
  const courses = [
    {title:'Airway & breathing', match:/\b(airway|breathing|respiratory|asthma|oxygen|ventilation|bvm|capnography|lung sounds?)\b/, actions:[
      ['Review airway & breathing','/abc-training.html','Study the assessment foundations.'],
      ['Practice breath sounds','/breath-sound-training.html','Identify what you hear before checking the explanation.'],
      ['Run a patient call','/patient-simulator-v3/','Apply your assessment in a simulated call.']]},
    {title:'Patient assessment & vital signs', match:/\b(assessment|vitals?|pulse|blood pressure|glucose|mental status|gcs|sample|opqrst|primary survey|stroke)\b/, actions:[
      ['Review assessment','/abc-training.html','Refresh the primary assessment structure.'],
      ['Interactive assessment lab','/vitals/','Measure findings and check your interpretation.'],
      ['Run a patient call','/patient-simulator-v3/','Practice assessment, treatment decisions and handoff.']]},
    {title:'Trauma practice',match:/\b(trauma|bleeding|hemorrhage|splint|injury|shock|triage)\b/,actions:[
      ['Review trauma','/trauma-training.html','Study principles and reassessment.'],
      ['Practice START triage','/start-triage/','Work through an introductory sorting exercise.'],
      ['Guided EMT cases','/emt-scenario-practice.html','Use the case library for a scenario and debrief.']]},
    {title:'Medication knowledge',match:/\b(medication|medications|pharmacology|drug|drugs|dose|dosing)\b/,actions:[
      ['Medication learning','/medication-training.html','Review medication concepts and safety.'],
      ['Daily protocol practice','/daily-protocol.html','Practice interpreting a fictional case; verify local protocols.'],
      ['EMS training library','/ems-training-library.html','Find additional focused study and practice.']]},
    {title:'Communication & documentation',match:/\b(handoff|radio|communication|documentation|narrative|pcr|report|billing|quality assurance|call review)\b/,actions:[
      ['Partner handoff','/emt-partner-handoff-practice.html','Practice a structured report with a partner.'],
      ['Report writing class','/ems-report-writing-class','Work through examples and a narrative exercise.'],
      ['PCR review academy','/ems-pcr-review-academy','Study documentation review using fictional cases.']]},
    {title:'CPR & resuscitation',match:/\b(cpr|bls|acls|pals|resuscitation|cardiac arrest|aed|compressions)\b/,actions:[
      ['CPR learning center','/cpr-training.html','Review the available training activities.'],
      ['CPR practice','/cpr-practice.html','Practice in the browser; use hands-on evaluation for skills.'],
      ['Find a class','/cpr-class-finder.html','Find formal education and verify acceptance.']]},
    {title:'Certification & renewal',match:/\b(recertification|renewal|renew|continuing education|ce|nremt|cognitive exam|certification exam)\b/,actions:[
      ['NREMT renewal guide','/nremt-renewal/','Understand renewal options and official requirements.'],
      ['CE planner','/2027-ems-continuing-education-planner','Plan hours and keep actual education records.'],
      ['Official National Registry','https://www.nremt.org/','Verify the current requirements for your level.']]}
  ];
  const certLabels = {emt:'EMT',aemt:'AEMT',paramedic:'Paramedic',bls:'BLS',acls:'ACLS',pals:'PALS'};
  const certLabel = Object.hasOwn(certLabels,cert) ? certLabels[cert] : '';
  const matches = courses.filter(c => c.match.test(words));
  const matched = matches.find(c => c.title !== 'Patient assessment & vital signs') || matches[0];
  let chosen = matched;
  if (!chosen && ['bls','acls','pals'].includes(cert)) {
    chosen = courses.find(c => c.title === 'CPR & resuscitation');
  }
  if (!chosen) {
    const paramedic = cert === 'paramedic' || /\bparamedic\b/.test(words);
    chosen = {title:certLabel ? certLabel+' learning pathway' : 'EMS learning pathway', actions:[
      [paramedic?'Paramedic knowledge practice':'EMS study center',paramedic?'/quiz/paramedic_quiz.html':'/roadmap/#study',paramedic?'Check your knowledge and review rationales.':'Choose the study topic that matches your current need.'],
      ['Interactive vitals & assessment','/vitals/','Practice observations and measurements.'],
      ['Patient simulator','/patient-simulator-v3/','Apply assessment and communication in a simulated call.']]};
  }
  const set = (id,text) => { document.getElementById(id).textContent = text; };
  set('rrCompanionTitle', chosen.title);
  set('rrCompanionContext', [certLabel || (cert ? label(cert) : ''), topic || label(task)].filter(Boolean).join(' · ') || 'Opened from Responder Roadmap');
  set('rrCompanionNote', matched
    ? 'Related practice for your Roadmap topic. Select what fits your actual requirement.'
    : 'Choose related learning below. No exact task match has been established; confirm your requirement in Roadmap.');
  const list = document.getElementById('rrCompanionActions');
  chosen.actions.forEach(([name,href,description],i) => {
    const a = document.createElement('a');
    a.href = href;
    const number = document.createElement('span');
    number.className = 'rr-step-number';
    number.setAttribute('aria-hidden','true');
    number.textContent = String(i+1);
    const body = document.createElement('span');
    const strong = document.createElement('strong');
    strong.textContent = name;
    const desc = document.createElement('small');
    desc.textContent = description;
    body.append(strong,desc);
    a.append(number,body);
    list.append(a);
  });
  const schoolLink = document.getElementById('rrCompanionSchool');
  if(cert==='emt') {schoolLink.href='/emt-school-finder.html';schoolLink.textContent='Find an EMT school';schoolLink.hidden=false;}
  else if(['bls','acls','pals'].includes(cert)){schoolLink.href='/cpr-class-finder.html';schoolLink.textContent='Find formal training';schoolLink.hidden=false;}
  else if(['aemt','paramedic'].includes(cert)){schoolLink.href='https://www.nremt.org/';schoolLink.textContent='Official certification requirements';schoolLink.hidden=false;}
  panel.hidden = false;
})();
