/* Curated, first-party study destinations. These are learning aids, not
   clinical protocols or an endorsement of the question bank's answer keys. */
(function () {
  'use strict';

  const resources = {
    library: ['/ems-training-library.html', 'Browse the Training Library'],
    abc: ['/abc-training.html', 'ABC Learning Center'],
    airway: ['/vitals/airway-assessment.html', 'Airway assessment practice'],
    breath: ['/breath-sound-training.html', 'Breath Sound Learning Center'],
    respiratory: ['/vitals/respiratory-assessment-visual.html', 'Respiratory assessment practice'],
    capno: ['/vitals/capno.html', 'Capnography waveform trainer'],
    cpr: ['/cpr-training.html', 'CPR Learning Center'],
    perfusion: ['/vitals/perfusion-assessment.html', 'Perfusion assessment practice'],
    trauma: ['/trauma-training.html', 'Trauma Learning Center'],
    burns: ['/vitals/nines.html', 'Burn assessment: rule of nines'],
    glucose: ['/vitals/bgl.html', 'Blood glucose meter practice'],
    stroke: ['/vitals/stroke.html', 'Stroke assessment practice'],
    medication: ['/medication-training.html', 'EMT medication fundamentals'],
    pediatric: ['/vitals/pediatric-assessment-triangle.html', 'Pediatric Assessment Triangle'],
    newborn: ['/APGAR/', 'Newborn APGAR assessment practice'],
    triage: ['/start-triage/', 'START triage practice'],
    patient: ['/patient-assessment.html', 'Patient assessment guide'],
    terminology: ['/emt-prep/module-2-medical-terminology.html', 'Medical terminology foundations'],
    report: ['/ems-report-writing-class.html', 'EMS documentation practice']
  };

  const bySubtopic = new Map([
    ['Airway Management', 'airway'], ['Airway, Respiration', 'abc'],
    ['Respiratory Assessment', 'respiratory'], ['Oxygenation', 'abc'],
    ['Gas Exchange', 'breath'], ['Ventilation', 'abc'],
    ['Respiratory', 'respiratory'], ['Respiratory Distress', 'respiratory'],
    ['Noninvasive ventilation', 'respiratory'], ['Capnography', 'capno'],
    ['Respiratory Pharmacology', 'medication'], ['Resuscitation', 'cpr'],
    ['Cardiac Assessment', 'perfusion'], ['Tachycardia', 'perfusion'],
    ['Cardiology', 'perfusion'], ['Bleeding & Shock', 'trauma'],
    ['Bleeding and Shock', 'trauma'], ['Hemorrhage', 'trauma'],
    ['Shock', 'perfusion'], ['Burns', 'trauma'], ['Chest Trauma', 'trauma'],
    ['Head Injury', 'trauma'], ['Spinal Trauma', 'trauma'],
    ['Trauma Assessment', 'trauma'], ['Trauma Care', 'trauma'],
    ['Endocrine', 'glucose'], ['Stroke', 'stroke'],
    ['Stroke & Neurologic Emergencies', 'stroke'], ['Pediatric Assessment', 'pediatric'],
    ['Pediatrics', 'pediatric'], ['Newborn Assessment', 'newborn'],
    ['Mass-Casualty Triage', 'triage'], ['Patient Assessment', 'patient'],
    ['Scene Size-Up', 'patient'], ['Anatomy & Terminology', 'terminology']
  ]);
  const byTopic = new Map([
    ['Airway, Respiration & Ventilation', 'abc'],
    ['Airway Management, Respiration & Ventilation', 'abc'],
    ['Cardiology & Resuscitation', 'perfusion'], ['Cardiovascular', 'perfusion'],
    ['Trauma', 'trauma'], ['Patient Assessment', 'patient']
  ]);

  function resourceFor(question) {
    const { topic, subtopic } = question || {};
    const stem = String(question?.question || '');
    let key;
    // A few broad labels cover distinct skills. Only use explicit cues in
    // the question stem, never in the answer choices or user-entered text.
    if (subtopic === 'Cardiac Emergencies') {
      if (/\b(CPR|AED|compressions?|pulseless|cardiac arrest)\b/i.test(stem)) key = 'cpr';
      else if (/\b(aspirin|nitroglycerin)\b/i.test(stem)) key = 'medication';
      else key = 'perfusion';
    } else if (subtopic === 'Burns' && /\b(TBSA|body surface area|rule of nines)\b/i.test(stem)) {
      key = 'burns';
    } else if (subtopic === 'Respiratory' || subtopic === 'Respiratory Assessment') {
      if (/\b(wheez\w*|crackles?|stridor|breath sounds)\b/i.test(stem)) key = 'breath';
    } else if (subtopic === 'Legal & Ethics' && /\b(document\w*|refus\w*|declines?)\b/i.test(stem)) {
      key = 'report';
    }
    key = key || bySubtopic.get(subtopic) || byTopic.get(topic) || 'library';
    const [href, label] = resources[key];
    return { href, label, specific: key !== 'library' };
  }

  function createLink(resource) {
    const link = document.createElement('a');
    link.href = resource.href;
    link.textContent = resource.label;
    link.target = '_blank';
    link.rel = 'noopener';
    link.setAttribute('aria-label', resource.label + ' (opens in a new tab)');
    return link;
  }

  function appendFeedback(container, question) {
    const resource = resourceFor(question);
    const section = document.createElement('div');
    section.className = 'quiz-topic-learning';
    const label = document.createElement('strong');
    label.textContent = resource.specific ? 'Related learning:' : 'More study resources:';
    const note = document.createElement('small');
    note.textContent = 'Free practice · opens in a new tab. Review within your scope and local protocols.';
    section.append(label, createLink(resource), note);
    container.append(section);
  }

  function appendMissedLinks(container, missedQuestions) {
    const unique = new Map();
    for (const question of missedQuestions) {
      const resource = resourceFor(question);
      unique.set(resource.href, resource);
    }
    for (const resource of unique.values()) container.append(createLink(resource));
  }

  window.EMSQuizLearning = { resourceFor, appendFeedback, appendMissedLinks };
}());
