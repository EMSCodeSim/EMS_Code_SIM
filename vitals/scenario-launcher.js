(() => {
  'use strict';

  const api = window.EMSCodeSimPatientRecord;
  const session = window.EMSCodeSimScenarioSession;
  const $ = id => document.getElementById(id);

  const asthma = window.PSV2?.Scenarios?.adultAsthma;
  const asthmaSaveKey = 'psv2.adult-asthma.progress.v1';

  function savedAsthma() {
    try {
      const item = JSON.parse(localStorage.getItem(asthmaSaveKey) || 'null');
      return item?.version === 1 && item.progress?.scenarioId === 'adult-asthma' && !item.progress.ended && item.progress.patientState && Array.isArray(item.progress.timelineRaw) ? item : null;
    } catch (_) { return null; }
  }

  function currentRecord(item) {
    if (item?.id === 'asthma') return savedAsthma();
    const record = api?.active?.() || null;
    // Pre-V2 launcher records are not resumable V2 runs.
    return ['asthma', 'adult-asthma'].includes(record?.scenarioId) ? null : record;
  }

  // Public scenario menu: only completed/ready experiences are shown here.
  const cases = [
    {
      id:'horse_crush',
      featured:true,
      image:'/vitals/assets/horse-crush/patient-initial.webp',
      title:'Horse-Crush Hip Injury',
      patient:'64-year-old adult',
      scene:'5541 E Snow Bird Road • south barn',
      clue:'Alert on the ground with severe left-hip pain',
      dispatch:'Medic 181 Engine 182 respond emergent to 5541 E Snow Bird Road in reports of a 64 year old female smashed by a horse.',
      goal:'Assess before moving, protect the leg in its tolerated position, plan packaging, control pain, and repeat distal CSM after movement'
    },
    {
      id:'asthma',
      featured:true,
      image:'/vitals/assets/breathing-problem-cover.webp',
      title:'Breathing Problem',
      patient:asthma?.scenarioMetadata?.patientAge ? `${asthma.scenarioMetadata.patientAge}-year-old adult` : 'Adult patient',
      scene:'Public park • patient seated upright on a bench',
      clue:'Short sentences, wheezing, increased work of breathing',
      dispatch:asthma?.dispatch?.text || 'Respond for difficulty breathing in a public park.',
      goal:'Assess respiratory adequacy, treat, reassess, and report.'
    }
  ];

  let selectedCase = null;
  let activeRecord = null;

  function trainingMode(mode) {
    return mode === 'assessment' ? 'assessment' : 'learning';
  }

  function patientHome(caseId, mode = 'learning', options = {}) {
    if (caseId === 'asthma' || caseId === 'adult-asthma') {
      const v2 = new URLSearchParams({ training: trainingMode(mode), scenario: 'adult-asthma' });
      if (options.resume) v2.set('resume', '1');
      else v2.set('autostart', '1');
      return `/patient-simulator-v2/?${v2}`;
    }
    const params = new URLSearchParams({ case: caseId, training: trainingMode(mode) });
    if (options.reset) params.set('reset', '1');
    const current = new URLSearchParams(location.search);
    if (['skills', 'bootcamp'].includes(current.get('mode')) || current.get('skillsMode') === '1') {
      const bootcamp = current.get('mode') === 'bootcamp';
      params.set('mode', bootcamp ? 'bootcamp' : 'skills');
      if (bootcamp) params.set('path', current.get('path') || (caseId === 'horse_crush' ? 'trauma' : 'medical'));
      else params.set('station', current.get('station') || 'patient-assessment');
    }
    return `/vitals/visual-patient.html?${params}`;
  }

  function savedMode(record = activeRecord) {
    return trainingMode(record?.documentation?.trainingMode || 'learning');
  }

  function elapsedLabel(startedAt) {
    const started = new Date(startedAt || 0).getTime();
    if (!Number.isFinite(started) || started <= 0) return 'Progress is saved.';
    const totalMinutes = Math.max(1, Math.floor((Date.now() - started) / 60000));
    if (totalMinutes < 60) return `${totalMinutes} minute${totalMinutes === 1 ? '' : 's'} elapsed`;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours} hr${hours === 1 ? '' : 's'}${minutes ? ` ${minutes} min` : ''} elapsed`;
  }

  function progressSummary(record) {
    const careEvents = Array.isArray(record?.careLog) ? record.careLog.length : 0;
    const findings = record?.findings && typeof record.findings === 'object' ? Object.keys(record.findings).length : 0;
    const treatments = Array.isArray(record?.treatments) ? record.treatments.length : 0;
    const details = [`${elapsedLabel(record?.startedAt)}`, `${careEvents || findings} recorded event${(careEvents || findings) === 1 ? '' : 's'}`];
    if (treatments) details.push(`${treatments} treatment${treatments === 1 ? '' : 's'}`);
    return details.join(' • ');
  }

  function renderGallery() {
    const gallery = $('caseGallery');
    if (!gallery) return;
    gallery.innerHTML = '';
    cases.forEach(item => {
      const record = currentRecord(item);
      const inProgress = item.id === 'asthma' ? Boolean(record) : record?.scenarioId === item.id;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `case-choice${inProgress ? ' has-progress' : ''}`;
      button.dataset.case = item.id;
      button.setAttribute('aria-label', `${item.title}. ${inProgress ? 'Scenario in progress. Resume or start over.' : 'Choose practice mode.'}`);
      button.innerHTML = `
        <span class="case-image-wrap">
          <img src="${item.image}" alt="${item.title} patient scenario">
          ${inProgress ? '<span class="progress-badge">In progress</span>' : item.featured ? '<span class="progress-badge featured-badge">Available</span>' : ''}
        </span>
        <span class="case-choice-body">
          <strong>${item.title}</strong>
          <span>${item.patient}</span>
          <small>${inProgress ? 'Resume or start over' : 'Choose Learning or Assessment mode'}</small>
        </span>`;
      button.addEventListener('click', () => openCaseDialog(item));
      gallery.appendChild(button);
    });
  }

  function openCaseDialog(item) {
    selectedCase = item;
    activeRecord = currentRecord(item);
    $('caseDialogImage').src = item.image;
    $('caseDialogImage').alt = `${item.title} patient scenario`;
    $('caseDialogTitle').textContent = item.title;
    $('caseDialogMeta').textContent = `${item.patient} • ${item.scene}`;
    $('caseDialogClue').textContent = item.clue;

    const savedPanel = $('savedScenarioPanel');
    const modePanel = $('modeSelectionPanel');
    modePanel.querySelector('h3').textContent = 'Choose your mode';
    if (activeRecord) {
      const samePatient = item.id === 'asthma' || activeRecord.scenarioId === item.id;
      savedPanel.hidden = false;
      modePanel.hidden = true;
      $('savedScenarioTitle').textContent = samePatient
        ? `Resume ${item.title}?`
        : `${activeRecord.title || 'Another patient'} is still in progress`;
      const summary = item.id === 'asthma' ? `Saved at ${Math.floor(activeRecord.progress.elapsed / 60)} min in ${savedMode({ documentation: { trainingMode: activeRecord.mode } })} mode` : progressSummary(activeRecord);
      $('savedScenarioSummary').textContent = `${summary}. ${samePatient ? 'Resume where you stopped, or start over and choose a mode.' : `Resume that patient or start over before starting ${item.title}.`}`;
      $('continueSavedScenario').textContent = samePatient ? 'Resume' : `Resume ${activeRecord.title || 'current patient'}`;
    } else {
      savedPanel.hidden = true;
      modePanel.hidden = false;
    }

    $('caseDialog').hidden = false;
    $('caseDialogBackdrop').hidden = false;
    document.body.classList.add('dialog-open');
    window.setTimeout(() => {
      const first = activeRecord ? $('continueSavedScenario') : document.querySelector('[data-start-mode="learning"]');
      first?.focus();
    }, 0);
  }

  function closeCaseDialog() {
    $('caseDialog').hidden = true;
    $('caseDialogBackdrop').hidden = true;
    document.body.classList.remove('dialog-open');
    selectedCase = null;
  }

  function clearActiveProgress() {
    const current = api?.active?.() || activeRecord;
    const caseId = current?.scenarioId;
    api?.clear?.();
    if (caseId) {
      const partnerKey = session?.partnerTaskKey?.(caseId);
      [partnerKey, partnerKey && `${partnerKey}_backup`, partnerKey && `${partnerKey}_shadow`, `emscodesim_scenario_${caseId}`, `emscodesim_scenario_${caseId}_backup`, `emscodesim_scenario_${caseId}_shadow`]
        .filter(Boolean).forEach(key => localStorage.removeItem(key));
    }
    activeRecord = null;
  }

  function startFresh(item, mode) {
    if (!item) return;
    if (item.id === 'asthma') {
      location.href = patientHome(item.id, mode);
      return;
    }
    if (api?.active?.()?.scenarioId) clearActiveProgress();
    api?.create?.(item);
    session?.sync?.(item.id);
    api?.setDocumentation?.({ trainingMode: trainingMode(mode), trainingModeSetAt: new Date().toISOString() });
    location.href = patientHome(item.id, mode, { reset:true });
  }

  $('continueSavedScenario')?.addEventListener('click', () => {
    if (selectedCase?.id === 'asthma' && savedAsthma()) {
      location.href = patientHome('asthma', savedAsthma().mode, { resume:true });
      return;
    }
    const current = api?.active?.() || activeRecord;
    if (!current?.scenarioId) {
      $('savedScenarioPanel').hidden = true;
      $('modeSelectionPanel').hidden = false;
      return;
    }
    location.href = patientHome(current.scenarioId, savedMode(current));
  });

  $('resetSavedScenario')?.addEventListener('click', () => {
    if (selectedCase?.id === 'asthma') {
      if (!window.confirm('Start this case over? Its saved progress will be erased.')) return;
      try { localStorage.removeItem(asthmaSaveKey); } catch (_) { /* storage unavailable */ }
      renderGallery();
      openCaseDialog(selectedCase);
      return;
    }
    const current = api?.active?.() || activeRecord;
    const name = current?.title || 'current scenario';
    if (!window.confirm(`Reset ${name}? All findings, vitals, history, treatments, partner tasks, and log entries for this patient will be erased.`)) return;
    clearActiveProgress();
    renderGallery();
    $('savedScenarioPanel').hidden = true;
    $('modeSelectionPanel').hidden = false;
    $('modeSelectionPanel').querySelector('h3').textContent = 'Choose a mode to restart';
    document.querySelector('[data-start-mode="learning"]')?.focus();
  });

  document.querySelectorAll('[data-start-mode]').forEach(button => {
    button.addEventListener('click', () => startFresh(selectedCase, button.value));
  });

  $('randomCase')?.addEventListener('click', () => openCaseDialog(cases[Math.floor(Math.random() * cases.length)]));
  $('closeCaseDialog')?.addEventListener('click', closeCaseDialog);
  $('caseDialogBackdrop')?.addEventListener('click', closeCaseDialog);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('caseDialog')?.hidden) closeCaseDialog();
  });
  window.addEventListener('pageshow', renderGallery);

  renderGallery();

  const params = new URLSearchParams(location.search);
  const requested = params.get('select') || params.get('case');
  if (requested && cases.some(item => item.id === requested) && (params.get('open') === '1' || params.get('ended') === '1')) {
    openCaseDialog(cases.find(item => item.id === requested));
  }
})();
