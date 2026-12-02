/**
 * Patient Simulator V2 — UI application controller
 */
(function () {
  'use strict';

  const STAGES = [
    'Dispatch', 'Enroute', 'Scene', 'Patient Contact', 'Assessment', 'Treatment',
    'Reassessment', 'Transport', 'Handoff', 'Documentation', 'Debrief'
  ];

  const CALL_GUIDE = {
    Dispatch: { title:'Start with the caller', text:'Confirm where help is needed, what is happening, and whether the patient is conscious and breathing normally. Then dispatch and update responding units.', tab:null, action:'Dispatch console' },
    Enroute: { title:'Prepare before arrival', text:'Review the dispatch details, consider what equipment may be needed, and decide what information your team still needs.', tab:'crew', action:'Open crew tasks' },
    Scene: { title:'Check the scene first', text:'Look for hazards, access problems, and useful bystanders. Then approach the patient and form an initial impression.', tab:'scene', action:'Open scene' },
    'Patient Contact': { title:'Make patient contact', text:'Observe the patient, introduce yourself, identify the immediate concern, and address any obvious life threat before moving into a focused assessment.', tab:'scene', action:'Open scene' },
    Assessment: { title:'Build your assessment', text:'Choose relevant assessment findings, obtain the vital signs you need, and ask focused questions. Connect each finding to the whole patient.', tab:'assess', action:'Open assessment' },
    Treatment: { title:'Treat, then check the response', text:'Choose care that fits your training and the scenario. Reassess the patient after an intervention and follow your approved local protocol.', tab:'treat', action:'Open treatment' },
    Reassessment: { title:'Reassess what changed', text:'Repeat the most important measurements and compare them with your earlier findings. Record whether the patient improved, stayed the same, or worsened.', tab:'assess', action:'Open reassessment' },
    Transport: { title:'Plan transport and keep reassessing', text:'Choose a transport plan and destination appropriate to the scenario, communicate the plan, and continue monitoring the patient.', tab:'transport', action:'Open transport' },
    Handoff: { title:'Give a focused handoff', text:'Summarize the chief concern, important findings, changes over time, care provided, and the patient’s response.', tab:'handoff', action:'Open handoff' },
    Documentation: { title:'Complete the patient care report', text:'Document objective findings and the call in a clear sequence. Compare your report with the event timeline before submitting.', tab:'pcr', action:'Open PCR' },
    Debrief: { title:'Review the call and choose one next step', text:'Look at your strengths and opportunities. Explain your reasoning, then choose one specific action to practice on the next run.', tab:'debrief', action:'Open debrief' }
  };

  const MONITOR_CHANNELS = [
    { id: 'hr', label: 'HR', unit: 'bpm' },
    { id: 'spo2', label: 'SpO₂', unit: '%' },
    { id: 'rr', label: 'RR', unit: '/min' },
    { id: 'bp', label: 'BP', unit: 'mmHg' },
    { id: 'etco2', label: 'EtCO₂', unit: 'mmHg' },
    { id: 'temp', label: 'Temp', unit: '°F' },
    { id: 'gcs', label: 'GCS', unit: '' }
  ];

  const WORKSPACE_TITLES = {
    scene: 'Scene', talk: 'Field communications', crew: 'Crew tasks', assess: 'Assessment', treat: 'Treatment',
    transport: 'Transport decision', handoff: 'Hospital handoff', pcr: 'Patient care report',
    timeline: 'Call timeline', grade: 'Performance', debrief: 'Debrief'
  };
  const TALK_NAMES = { patient: 'Patient', partner: 'EMT partner', fire: 'Fire crew', dispatch: 'Dispatch', bystander: 'Bystander' };
  const CREW_TALK_CONTACT = { lead_emt: 'partner', emt_partner: 'partner', firefighter: 'fire', dispatcher: 'dispatch' };

  const TREND_KEYS = { hr: 'heartRate', spo2: 'spo2', rr: 'respiratoryRate' };

  const COMPARED_CHECKS = [
    'breathing', 'work_of_breathing', 'lung_sounds', 'respiratory_rate',
    'spo2', 'pulse', 'blood_pressure', 'etco2', 'temperature', 'gcs'
  ];

  const ASSESS_GROUPS = [
    ['Primary assessment', ['scene', 'primary']],
    ['Focused exam', ['exam']],
    ['Manual vital signs', ['vitals']]
  ];

  const PCR_FIELDS = [
    ['patientAge', 'Age'],
    ['patientSex', 'Sex'],
    ['chiefComplaint', 'Chief complaint'],
    ['history', 'History'],
    ['allergies', 'Allergies'],
    ['medications', 'Medications'],
    ['assessmentFindings', 'Assessment findings'],
    ['vitals', 'Vital signs'],
    ['treatments', 'Treatments'],
    ['responseToTreatment', 'Response to treatment'],
    ['reassessments', 'Reassessments'],
    ['transportPriority', 'Transport priority'],
    ['destination', 'Destination'],
    ['narrative', 'Narrative']
  ];

  const progressKey = 'psv2.adult-asthma.progress.v1';
  const entry = new URLSearchParams(location.search);
  let practiceMode = entry.get('training') === 'assessment' ? 'assessment' : 'learning';
  let dispatchState = null;
  let session = null;
  let scenarioEnded = false;
  let patientContact = false;
  let currentVideoUrl = '';
  let videoFailed = false;
  let observedChange = null;
  let monitorBaseline = {};
  let talkSeenCount = 0;
  let talkKnownCount = 0;
  let ambientTalkAt = -Infinity;
  const playedTalkCues = new Set();
  let careComplete = false;
  let handoffFeedback = null;
  let pcrCoaching = null;
  let transportStarted = false;
  let pcrRequest = 0;
  let reassessMode = false;
  let activeDebrief = null;
  let decisionReplay = [];
  let decisionIndex = 0;
  let activeSceneTarget = 'environment';
  let selectedRole = 'lead_emt';
  const crewEvents = [];
  const crewTaskTimers = new Set();
  const crewAwareness = { lastEscalationAt: -999, anticipated: new Set() };
  let activeSkillTask = null;
  let bpMarks = { systolic:null, diastolic:null, lastPressure:0 };
  let pulseCount = 0;
  let pulseTimer = null;
  let pulseRemaining = 0;
  let genericSkillStep = 0;
  const roleKnowledge = {};
  const closedLoopTasks = [];

  const $ = (id) => document.getElementById(id);

  function formatClock(seconds) {
    const s = Math.max(0, Math.floor(Number(seconds) || 0));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function openTab(name, { reveal = false } = {}) {
    if (!patientContact) return;
    const tool = document.querySelector(`#psv2ToolTabs [data-tab="${name}"]`);
    if (!tool || tool.disabled) return;
    $('psv2ToolBody').scrollTop = 0;
    $('psv2WorkspaceTitle').textContent = name === 'assess' && reassessMode ? 'Reassessment' : WORKSPACE_TITLES[name];
    $('psv2WorkspaceStep').textContent = ['pcr', 'timeline', 'grade', 'debrief'].includes(name) ? 'Review and closeout' : 'Field workspace';
    document.querySelectorAll('#psv2ToolTabs button').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.tab === name));
    });
    document.querySelectorAll('.psv2-tab-panel').forEach(panel => {
      panel.hidden = panel.dataset.panel !== name;
    });
    const mainAction = name === 'crew' ? 'talk' : name;
    document.querySelectorAll('#psv2ActionBar button').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.action === mainAction));
    });
    if (reveal) document.querySelector('.psv2-simple-tools')?.scrollIntoView({ block: 'start' });
    if (name === 'talk') {
      const previousSeen = talkSeenCount;
      renderChat(true);
      if (talkSeenCount !== previousSeen) saveProgress();
    }
  }

  function renderDispatchIntro() {
    const fieldRole = Boolean(session) && selectedRole !== 'dispatcher';
    const beforeContact = fieldRole && !patientContact;
    $('psv2DispatchIntro').hidden = !beforeContact;
    document.querySelectorAll('[data-field-workspace]').forEach(panel => { panel.hidden = !fieldRole || !patientContact; });
    if (!beforeContact) return;

    const phases = {
      Dispatch: { step: 'psv2DispatchStep', title: 'Dispatch', message: 'Review the call details before responding.', button: 'Respond to call' },
      Enroute: { step: 'psv2EnrouteStep', title: 'En route', message: 'Review the location and the reason for the call while responding.', button: 'Arrive on scene' },
      Scene: { step: 'psv2SceneStep', title: 'On scene', message: 'Check the surroundings before approaching the patient.', button: 'Make patient contact' }
    };
    const phase = phases[session.stage] || phases.Dispatch;
    document.querySelectorAll('.psv2-arrival-steps li').forEach(step => {
      if (step.id === phase.step) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    $('psv2ArrivalTitle').textContent = phase.title;
    $('psv2ArrivalMessage').textContent = phase.message;
    $('psv2ArrivalBrief').textContent = roleDispatchBrief() || session.scenario.dispatch.text;
    $('psv2AdvanceArrival').textContent = phase.button;
  }

  function advanceArrival() {
    if (!session || selectedRole === 'dispatcher' || patientContact) return;
    if (session.stage === 'Dispatch') {
      session.markEnroute();
    } else if (session.stage === 'Enroute') {
      session.advanceTime(selectedRole === 'firefighter' ? 25 : 40);
      session.markArrived();
    } else if (session.stage === 'Scene') {
      if (selectedRole !== 'emt_partner') session.advanceTime(15);
      patientContact = true;
      session.markPatientContact();
      session.startClock(1000, 1);
    }
    refreshAll();
    if (patientContact) {
      openTab('scene');
      document.querySelector('[data-action="scene"]').focus({ preventScroll: true });
    }
    saveProgress();
  }

  function renderCallControls() {
    $('psv2App').classList.toggle('psv2-care-complete', careComplete);
    $('psv2App').classList.toggle('psv2-scenario-ended', scenarioEnded);
    $('psv2ToolTabs').hidden = !(transportStarted || careComplete || scenarioEnded);
    renderDispatchIntro();
    $('psv2ActionBar').hidden = !patientContact || selectedRole === 'dispatcher' || careComplete || scenarioEnded;
    const allowed = {
      handoff: transportStarted, pcr: careComplete,
      timeline: transportStarted || scenarioEnded, grade: scenarioEnded, debrief: scenarioEnded
    };
    document.querySelectorAll('#psv2ToolTabs button').forEach(btn => {
      const name = btn.dataset.tab;
      btn.hidden = !Object.hasOwn(allowed, name);
      btn.disabled = btn.hidden ? careComplete || scenarioEnded : !allowed[name];
    });
    document.querySelectorAll('#psv2ActionBar button').forEach(btn => { btn.disabled = careComplete || scenarioEnded; });
    $('psv2PauseBtn').disabled = (!patientContact && selectedRole !== 'dispatcher') || careComplete || scenarioEnded;
    $('psv2EndBtn').disabled = !patientContact || scenarioEnded || selectedRole === 'dispatcher';
    $('psv2HandoffSubmit').disabled = careComplete || scenarioEnded;
    $('psv2PcrSubmit').disabled = scenarioEnded;
    $('psv2OcrIngest').disabled = $('psv2OcrConfirm').disabled = scenarioEnded;
    document.querySelectorAll('[data-pcr], #psv2OcrInput').forEach(input => { input.readOnly = scenarioEnded; });
    $('psv2OpenPcr').hidden = !careComplete;
    $('psv2FinishCall').hidden = scenarioEnded || !session?.pcr.getSubmitted();
    $('psv2DebriefStart').disabled = !scenarioEnded;
    $('psv2Mode').textContent = practiceMode === 'assessment' ? 'ASSESSMENT · NO LIVE HINTS' : 'LEARNING · GUIDED PRACTICE';
  }

  function finishCall() {
    if (!session || scenarioEnded) return;
    scenarioEnded = true;
    crewTaskTimers.forEach(clearTimeout);
    crewTaskTimers.clear();
    closeSkillSimulator();
    session.endScenario();
    clearProgress();
    renderGrade(session.gradeResult);
    initializeDecisionReplay();
    refreshAll();
    openTab('grade', { reveal: true });
  }

  function renderWorkflow(stage) {
    const nav = $('psv2Workflow');
    const idx = STAGES.indexOf(stage);
    nav.innerHTML = STAGES.map((label, i) => {
      const current = label === stage;
      const done = i < idx;
      return `<button type="button" data-stage="${label}" ${current ? 'aria-current="step"' : ''} class="${done ? 'done' : ''}">${i + 1}. ${label}</button>`;
    }).join('');
  }

  function renderNextStep(stage) {
    if (selectedRole === 'dispatcher') stage = 'Dispatch';
    else if (scenarioEnded) stage = 'Debrief';
    else if (careComplete) stage = 'Documentation';
    else if (transportStarted) stage = 'Handoff';
    const guidePanel = $('psv2NextStep');
    if (guidePanel) {
      guidePanel.hidden = (!patientContact && selectedRole !== 'dispatcher') || (practiceMode === 'assessment' && stage !== 'Debrief');
      guidePanel.style.display = guidePanel.hidden ? 'none' : '';
    }
    const guide = CALL_GUIDE[stage] || CALL_GUIDE.Scene;
    const index = STAGES.indexOf(stage);
    $('psv2NextStepProgress').textContent = index >= 0 ? `CALL GUIDE · STEP ${index + 1} OF ${STAGES.length}` : 'CALL GUIDE';
    $('psv2NextStepTitle').textContent = guide.title;
    $('psv2NextStepText').textContent = guide.text;
    const action = $('psv2NextStepAction');
    action.textContent = guide.action;
    action.dataset.guideTarget = guide.tab || '';
    action.hidden = !guide.tab;
  }

  function renderMonitorValues() {
    if (!session) return;
    const channels = session.getMonitorChannels();
    const vitals = session.patient.getVitals();
    $('psv2Wave').hidden = !channels.ecg;
    const values = {
      hr: channels.hr ? String(vitals.heartRate) : '—',
      spo2: channels.spo2 ? String(vitals.spo2) : '—',
      rr: channels.rr ? String(vitals.respiratoryRate) : '—',
      bp: channels.bp ? `${vitals.bloodPressure.systolic}/${vitals.bloodPressure.diastolic}` : '—',
      etco2: channels.etco2 ? String(vitals.etco2) : '—',
      temp: channels.temp ? String(vitals.temperature) : '—',
      gcs: channels.gcs ? String(vitals.gcs) : '—'
    };

    const root = $('psv2Monitor');
    if (!root.querySelector('[data-vital]')) {
      root.innerHTML = MONITOR_CHANNELS.map(ch => `
        <div class="psv2-vital" data-vital="${ch.id}">
          <div class="label"><span>${ch.label}</span><span>${ch.unit}</span></div>
          <div class="value"></div><small class="psv2-delta" hidden></small>
        </div>
      `).join('');
    }

    MONITOR_CHANNELS.forEach(ch => {
      const card = root.querySelector(`[data-vital="${ch.id}"]`);
      const value = card.querySelector('.value');
      if (value.textContent !== values[ch.id]) value.textContent = values[ch.id];
      value.classList.toggle('off', !channels[ch.id]);
      card.classList.toggle('psv2-vital-optional-off', !channels[ch.id] && !['hr', 'spo2', 'rr', 'bp'].includes(ch.id));

      const key = TREND_KEYS[ch.id];
      if (key && channels[ch.id] && monitorBaseline[ch.id] == null) {
        // Use the recorded first monitoring event so refreshing does not move the comparison point.
        const first = session.timeline.list().find(event => event.metadata?.monitorChannel === ch.id);
        monitorBaseline[ch.id] = first?.clinicalStateAfter?.[key] ?? vitals[key];
      }
      const baseline = monitorBaseline[ch.id];
      const diff = key && channels[ch.id] && Number.isFinite(baseline) ? vitals[key] - baseline : 0;
      const marker = card.querySelector('.psv2-delta');
      const label = diff ? `${diff > 0 ? '↑' : '↓'} from ${baseline}` : '';
      if (marker.textContent !== label) marker.textContent = label;
      if (diff) marker.setAttribute('aria-label', `${diff > 0 ? 'Increased' : 'Decreased'} from ${baseline}`);
      else marker.removeAttribute('aria-label');
      marker.hidden = !diff;
      card.classList.toggle('psv2-vital-changed', Boolean(diff));
    });
  }

  function renderMonitorActions() {
    if (!session) return;
    const channels = session.getMonitorChannels();
    const signature = JSON.stringify(channels);
    const host = $('psv2MonitorActions');
    if (host.dataset.signature === signature) return;
    host.dataset.signature = signature;
    const previous = $('psv2MonitorMore');
    const wasExpanded = previous?.open;
    previous?.remove();
    const standardChannels = ['hr', 'spo2', 'rr', 'bp'];
    const standardConnected = standardChannels.every(id => channels[id]);
    host.innerHTML = [
      `<button type="button" class="psv2-monitor-quick ${standardConnected ? 'on' : ''}" data-monitor="standard"><span>${standardConnected ? '✓' : '+'}</span><strong>${standardConnected ? 'Standard monitor connected' : 'Connect standard monitor'}</strong><small>${standardConnected ? 'HR · SpO₂ · RR · BP updating' : 'One tap adds HR, SpO₂, RR, and BP'}</small></button>`,
      `<details class="psv2-monitor-more"><summary>Additional monitor channels</summary><div>`,
      ...MONITOR_CHANNELS.map(ch =>
        `<button type="button" class="psv2-chip ${channels[ch.id] ? 'on' : ''}" data-monitor="${ch.id}">${channels[ch.id] ? '✓ ' : ''}${ch.label}</button>`
      ),
      `<button type="button" class="psv2-chip ${channels.ecg ? 'on' : ''}" data-monitor="ecg">${channels.ecg ? '✓ ' : ''}ECG</button>`,
      `<button type="button" class="psv2-chip ${channels.capno ? 'on' : ''}" data-monitor="capno">${channels.capno ? '✓ ' : ''}Capno</button>`,
      `</div></details>`
    ].join('');
    const more = host.querySelector('details');
    more.open = Boolean(wasExpanded);
    // Keep setup above the numbers, but expanded optional channels below them.
    $('psv2Monitor').insertAdjacentElement('afterend', more);
    more.id = 'psv2MonitorMore';
  }

  function renderMonitor() {
    renderMonitorValues();
    renderMonitorActions();
  }

  function updateVideo() {
    if (!session || !patientContact) return;
    const videoCfg = session.getVideo();
    if (observedChange?.key !== videoCfg.key || !$('psv2Condition').dataset.state) {
      const sameState = observedChange?.key === videoCfg.key;
      const time = $('psv2ConditionTime');
      const elapsed = session.patient.getFullState().elapsedTime;
      observedChange = sameState ? observedChange : { key: videoCfg.key, at: observedChange ? elapsed : null };
      $('psv2Condition').dataset.state = videoCfg.key;
      $('psv2VideoStateLabel').textContent = videoCfg.label;
      $('psv2VideoEyebrow').textContent = observedChange.at == null ? 'Patient status' : 'Patient change';
      $('psv2VideoCopy').textContent = (videoCfg.copy || '').split(' — ')[0];
      time.hidden = observedChange.at == null;
      time.textContent = observedChange.at == null ? '' : formatClock(observedChange.at);
    }
    const el = $('psv2Video');
    const fallback = $('psv2VideoFallback');
    if (videoCfg.url && videoCfg.url !== currentVideoUrl) {
      currentVideoUrl = videoCfg.url;
      videoFailed = false;
      el.src = videoCfg.url;
      el.muted = true;
      el.loop = true;
      el.playsInline = true;
      const play = el.play();
      if (play && typeof play.catch === 'function') play.catch(() => { /* autoplay blocked */ });
    }
    fallback.hidden = Boolean(videoCfg.url) && !videoFailed;
  }

  function renderTimeline() {
    if (!session) return;
    const rows = session.timeline.toDisplayRows();
    $('psv2Timeline').innerHTML = rows.map(r => `
      <div class="psv2-timeline-row">
        <span class="t">${r.clock}</span>
        <span class="a"><strong>${escapeHtml(r.action)}</strong>${r.result ? ` — ${escapeHtml(String(r.result).slice(0, 140))}` : ''}</span>
      </div>
    `).join('') || '<p style="color:var(--psv2-muted)">No events yet.</p>';
  }

  function talkName(recipient) {
    return recipient === 'partner' && selectedRole === 'emt_partner' ? 'Lead EMT' : TALK_NAMES[recipient];
  }

  function readTalkMessages() {
    const messages = [];
    const push = (event, recipient, direction, text) => {
      if (Object.hasOwn(TALK_NAMES, recipient) && typeof text === 'string' && text.trim()) {
        messages.push({ id: event.id, at: event.timestamp, recipient, direction, text });
      }
    };
    session.timeline.list().forEach(event => {
      const meta = event.metadata;
      if (event.eventType === 'conversation') {
        push(event, 'patient', 'out', meta.learnerQuestion);
        push(event, 'patient', 'in', event.result);
      } else if (event.eventType === 'field_communication' || event.eventType === 'field_talk_cue' || (event.eventType === 'scene' && meta.talkRecipient)) {
        const recipient = meta.talkRecipient;
        push(event, recipient, 'out', meta.learnerQuestion);
        push(event, recipient, 'in', event.result);
      } else if (event.eventType === 'crew' && meta.crew) {
        push(event, CREW_TALK_CONTACT[meta.crew.to], 'out', meta.crew.message);
      } else if (event.eventType === 'crew' && ['escalation', 'anticipation', 'clarification', 'communication_reply'].includes(meta.type)) {
        push(event, CREW_TALK_CONTACT[meta.roleId], 'in', event.result);
      }
    });
    return messages;
  }

  function renderChat(forceLatest = false) {
    if (!session) return;
    const log = $('psv2ChatLog');
    const messages = readTalkMessages();
    const alreadyShown = log.querySelectorAll('.psv2-msg').length;
    const nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight <= 36;
    $('psv2TalkEmpty').hidden = Boolean(messages.length);
    log.insertAdjacentHTML('beforeend', messages.slice(alreadyShown).map(message => `
      <div class="psv2-msg ${message.direction === 'out' ? 'learner' : message.recipient}" data-speaker="${message.recipient}" data-direction="${message.direction}" data-event="${escapeHtml(message.id)}">
        <span class="who"><strong>${message.direction === 'out' ? 'You → ' : ''}${escapeHtml(talkName(message.recipient))}</strong><time>${formatClock(message.at)}</time></span>
        <span class="psv2-message-text">${escapeHtml(message.text)}</span>
      </div>
    `).join(''));
    if (forceLatest || nearBottom) log.scrollTop = log.scrollHeight;
    const incoming = messages.filter(message => message.direction === 'in');
    const panelOpen = !document.querySelector('.psv2-talk-panel').hidden && $('psv2StartOverlay').hidden;
    const lookingAtLatest = panelOpen && document.visibilityState === 'visible' && (forceLatest || nearBottom);
    if (lookingAtLatest) talkSeenCount = incoming.length;
    const unread = Math.max(0, incoming.length - talkSeenCount);
    const badge = $('psv2TalkBadge');
    const jump = $('psv2TalkJump');
    badge.hidden = jump.hidden = unread === 0;
    $('psv2TalkOrder').hidden = unread > 0;
    badge.textContent = unread > 99 ? '99+' : String(unread);
    $('psv2TalkAction').setAttribute('aria-label', unread ? `Talk, ${unread} unread ${unread === 1 ? 'message' : 'messages'}` : 'Talk');
    jump.textContent = `${unread} new ${unread === 1 ? 'message' : 'messages'} ↓`;
    const notice = $('psv2TalkAnnouncement');
    if (!unread) notice.textContent = '';
    else if (!panelOpen && incoming.length > talkKnownCount && document.visibilityState === 'visible') {
      const sender = talkName(incoming.at(-1).recipient);
      notice.textContent = `New message from ${sender}. ${unread} unread in Talk.`;
    }
    talkKnownCount = incoming.length;
  }

  function playAmbientTalk(elapsed) {
    if (!session || careComplete || scenarioEnded || selectedRole === 'dispatcher' || elapsed - ambientTalkAt < 24) return;
    // Use elapsed simulation time, and log each cue once so it survives resume.
    const cues = session.scenario.fieldTalkCues || [];
    for (const cue of cues) {
      if (playedTalkCues.has(cue.id) || elapsed < cue.at || elapsed > cue.until) continue;
      if (cue.onScene && transportStarted) continue;
      const clinical = session.patient.snapshotClinical();
      if (cue.requiresSpeech && /drowsy|unresponsive/i.test(clinical.mentalStatus)) continue;
      if (cue.requiresSpeech && /unable|single_words/i.test(clinical.speech)) continue;
      if (cue.skipIfDiscussed && readTalkMessages().some(message => {
        return (message.recipient === 'patient' || message.recipient === 'bystander') && message.direction === 'in' && cue.skipIfDiscussed.test(message.text);
      })) {
        playedTalkCues.add(cue.id);
        continue;
      }
      session.timeline.push({
        timestamp: elapsed,
        eventType: 'field_talk_cue',
        action: 'Unprompted message from ' + talkName(cue.from),
        result: cue.text,
        clinicalStateBefore: clinical,
        clinicalStateAfter: clinical,
        metadata: { talkRecipient: cue.from, cueId: cue.id, cueKind: cue.kind }
      });
      playedTalkCues.add(cue.id);
      ambientTalkAt = elapsed;
      renderTimeline();
      renderChat();
      saveProgress();
      return;
    }
  }

  function contactAnswer(contact, question) {
    const normalized = question.toLowerCase().replace(/₂/g, '2').replace(/[^a-z0-9]+/g, ' ').trim();
    const words = ' ' + normalized + ' ';
    const match = contact.facts.find(row => row.keys.some(key =>
      words.includes(' ' + key + ' ') || words.includes(' ' + key + 's ')
    ));
    return {
      reply: (match?.answer || contact.fallback).replace(/^(?:Fire crew|Friend|Partner):\s*/i, ''),
      matched: Boolean(match)
    };
  }

  function fieldAnswer(recipient, message) {
    if (recipient === 'dispatch') {
      const dispatch = session.scenario.dispatch;
      const radio = message.toLowerCase();
      if (/\b(location|address|where|pavilion)\b/.test(radio)) return { reply: 'Confirmed: ' + dispatch.location + '.', matched: true };
      if (/\b(scene|hazards?|safe)\b/.test(radio)) return { reply: dispatch.notes.join('. ') + '. That is the information reported to dispatch.', matched: true };
      if (/\b(eta|arrival|backup|resources?|units?|status)\b/.test(radio)) return { reply: 'Copy. No additional unit or arrival time is confirmed. Use Transport to record a resource request.', matched: true };
      if (/\b(complaint|call|details|report|nature|happened)\b/.test(radio)) return { reply: roleDispatchBrief() || dispatch.text, matched: true };
      return { reply: 'Copy your traffic. I can repeat the location, call details, or reported scene information.', matched: false };
    }
    if (recipient === 'partner' && selectedRole === 'emt_partner') {
      // This input addresses the teammate, not the role currently being played.
      return { reply: 'Copy. I am with the patient. Report any findings you have or tell me what you need.', matched: false };
    }
    const contact = session.scenario.sceneExperience.contacts[recipient];
    return contact ? contactAnswer(contact, message) : { reply: 'I do not have any information on that yet.', matched: false };
  }

  function recordTalkExchange(recipient, message, { scene = false } = {}) {
    const answer = fieldAnswer(recipient, message);
    const clinical = session.patient.snapshotClinical();
    session.timeline.push({
      timestamp: session.patient.getFullState().elapsedTime,
      eventType: scene ? 'scene' : 'field_communication',
      action: (scene ? 'Questioned ' : 'Talked to ') + talkName(recipient),
      result: answer.reply,
      clinicalStateBefore: clinical,
      clinicalStateAfter: clinical,
      metadata: { talkRecipient: recipient, learnerQuestion: message, matched: answer.matched, ...(scene ? { target: recipient } : {}) }
    });
    renderTimeline();
    renderChat(true);
    saveProgress();
    return answer.reply;
  }

  function renderAssessments() {
    if (!session) return;
    const items = session.assessment.listAvailable();
    const buttons = (list) => list.map(item =>
      `<button type="button" class="psv2-list-btn" data-assess="${escapeHtml(item.id)}">${escapeHtml(item.label)}</button>`
    ).join('');
    const grid = (list) => `<div class="psv2-assess-grid">${buttons(list)}</div>`;
    const touched = new Set();
    const groups = ASSESS_GROUPS.map(([label, categories]) => {
      const list = items.filter(item => categories.includes(item.category));
      list.forEach(item => touched.add(item.id));
      if (!list.length) return '';
      return categories.includes('vitals')
        ? `<details class="psv2-optional"><summary>${label}</summary>${grid(list)}</details>`
        : `<section class="psv2-choice-section"><h3>${label}</h3>${grid(list)}</section>`;
    });
    const other = items.filter(item => !touched.has(item.id));
    if (other.length) groups.push(`<section class="psv2-choice-section"><h3>Other assessments</h3>${grid(other)}</section>`);
    $('psv2AssessGrid').innerHTML = groups.join('');
  }

  function observationCell(reading, missing) {
    return reading
      ? `<time datetime="PT${Math.max(0, Math.floor(reading.at))}S" class="psv2-observation-time">${formatClock(reading.at)}</time><span>${escapeHtml(reading.finding)}</span>`
      : `<span class="psv2-observation-missing">${missing}</span>`;
  }

  function renderAssessmentComparison() {
    if (!session) return;
    const available = new Map(session.assessment.listAvailable().map(item => [item.id, item.label]));
    const ids = COMPARED_CHECKS.filter(id => available.has(id));
    const rows = window.PSV2.Assessment.summarizeAssessmentHistory(session.timeline.list(), ids);
    $('psv2ComparisonRows').innerHTML = ids.map(id => {
      const { first, latest, count } = rows.get(id);
      const changed = first && latest && first.finding !== latest.finding;
      return `<tr data-comparison="${id}" data-check-count="${count}">
        <th scope="row">${escapeHtml(available.get(id))}</th>
        <td data-comparison-first>${observationCell(first, 'Not checked')}</td>
        <td data-comparison-latest ${changed ? 'class="psv2-observation-changed"' : ''}>${observationCell(latest, 'Not reassessed')}</td>
      </tr>`;
    }).join('');
    return rows;
  }

  function renderTreatments() {
    if (!session) return;
    const cats = session.treatment.listCategories();
    $('psv2TreatPanel').innerHTML = cats.map(cat => `
      <section class="psv2-choice-section">
        <h3>${escapeHtml(cat.label)}</h3>
        <div class="psv2-assess-grid">
          ${cat.items.map(item => `
            <button type="button" class="psv2-list-btn" data-treat="${item.id}" data-category="${cat.id}">
              ${escapeHtml(item.name)}
              <small style="display:block;color:var(--psv2-muted);font-weight:500;margin-top:4px">${escapeHtml([item.defaultDose, item.defaultRoute, item.defaultDevice].filter(Boolean).join(' · '))}</small>
            </button>
          `).join('')}
        </div>
      </section>
    `).join('');
  }

  function renderTransportDestinations() {
    const dests = session?.scenario?.transportRules?.destinations || [];
    $('psv2TransportDest').innerHTML = dests.map(d =>
      `<option value="${escapeHtml(d.label)}">${escapeHtml(d.label)} (~${d.minutes} min)</option>`
    ).join('');
  }

  function renderPcrFields() {
    const draft = session ? session.pcr.getDraft() : {};
    $('psv2PcrFields').innerHTML = PCR_FIELDS.map(([key, label]) => {
      const isLong = key === 'narrative' || key === 'assessmentFindings' || key === 'treatments' || key === 'reassessments';
      if (isLong) {
        return `<div class="psv2-field${key === 'narrative' ? ' psv2-pcr-narrative' : ''}"><label for="pcr_${key}">${label}</label><textarea id="pcr_${key}" data-pcr="${key}" rows="3">${escapeHtml(draft[key] || '')}</textarea></div>`;
      }
      return `<div class="psv2-field"><label for="pcr_${key}">${label}</label><input id="pcr_${key}" data-pcr="${key}" value="${escapeHtml(draft[key] || '')}"></div>`;
    }).join('');
  }

  function renderGrade(grade) {
    if (!grade) return;
    const panel = $('psv2GradePanel');
    panel.innerHTML = `
      <div style="margin-bottom:12px">
        <div style="font-family:var(--psv2-display);font-size:2rem;color:var(--psv2-cyan)">${grade.percent}%</div>
        <div style="color:var(--psv2-muted)">Deterministic domain score · ${grade.totalScore}/${grade.totalMax}</div>
        <button class="psv2-btn psv2-followup" type="button" id="psv2OpenDecisionReplay">Review decisions</button>
      </div>
      <div class="psv2-grade-domains">
        ${Object.values(grade.domains).map(d => `
          <div class="psv2-grade-row">
            <strong>${escapeHtml(d.label)}</strong>
            <span>${d.score}/${d.max}</span>
            <div class="bar"><span style="width:${d.percent}%"></span></div>
          </div>
        `).join('')}
      </div>
      <div class="psv2-feedback-list">
        ${(grade.timelineFeedback || []).map(f => `
          <article>
            <div class="tag ${f.type === 'opportunity' ? 'opp' : ''}">${f.type === 'strong' ? 'Strong action' : 'Opportunity'} · ${escapeHtml(f.clock || '')}</div>
            <p style="margin:6px 0 0">${escapeHtml(f.text)}</p>
          </article>
        `).join('')}
        ${(grade.strengths || []).map(s => `<article><div class="tag">Strong</div><p style="margin:6px 0 0">${escapeHtml(s)}</p></article>`).join('')}
        ${(grade.opportunities || []).map(s => `<article><div class="tag opp">Opportunity</div><p style="margin:6px 0 0">${escapeHtml(s)}</p></article>`).join('')}
        ${(grade.missedCritical || []).map(m => `<article><div class="tag opp">Missed critical</div><p style="margin:6px 0 0">${escapeHtml(m.label)}${m.why ? ` — ${escapeHtml(m.why)}` : ''}</p></article>`).join('')}
      </div>
    `;
  }

  function initializeDecisionReplay() {
    decisionReplay = window.PSV2.Debrief.buildDecisionReplay(session.timeline.list(), session.scenario);
    decisionIndex = 0;
    $('psv2ReplaySelect').innerHTML = decisionReplay.map((item, index) =>
      `<option value="${index}">${formatClock(item.at)} · ${escapeHtml(item.label)}</option>`
    ).join('');
    $('psv2ReplayControls').hidden = !decisionReplay.length;
    renderDecisionReplay();
  }

  function renderDecisionReplay() {
    const item = decisionReplay[decisionIndex];
    const card = $('psv2ReplayCard');
    if (!item) {
      card.textContent = 'No patient-care decisions were recorded for this call.';
      return;
    }
    const rows = (events, empty) => events.length ? '<ul>' + events.map(event => `
      <li><strong><time>${formatClock(event.at)}</time> ${escapeHtml(event.label)}</strong>${event.detail ? '<span>' + escapeHtml(event.detail) + '</span>' : ''}</li>
    `).join('') + '</ul>' : `<p>${escapeHtml(empty)}</p>`;
    $('psv2ReplaySelect').value = String(decisionIndex);
    $('psv2ReplayPrev').disabled = decisionIndex === 0;
    $('psv2ReplayNext').disabled = decisionIndex >= decisionReplay.length - 1;
    $('psv2ReplayCounter').textContent = `${decisionIndex + 1} of ${decisionReplay.length} · ${item.label}`;
    card.innerHTML = `
      <section id="psv2ReplayBefore"><h4>Available before</h4>${rows(item.context, 'No earlier information was recorded.')}</section>
      <section id="psv2ReplayDecision"><h4>Your decision</h4><p><strong><time>${formatClock(item.at)}</time> ${escapeHtml(item.label)}</strong>${item.detail ? '<span>' + escapeHtml(item.detail) + '</span>' : ''}</p></section>
      <section id="psv2ReplayAfter"><h4>Recorded afterward</h4>${rows(item.response, item.noResponse)}</section>
    `;
  }

  function refreshAll() {
    if (!session) return;
    const snap = session.getSnapshot();
    $('psv2Clock').textContent = formatClock(snap.elapsed);
    renderCallControls();
    renderWorkflow(snap.stage);
    renderNextStep(snap.stage);
    if (patientContact) {
      renderMonitor();
      updateVideo();
    }
    renderTimeline();
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function collectPcrFromForm() {
    const fields = {};
    document.querySelectorAll('[data-pcr]').forEach(el => {
      fields[el.dataset.pcr] = el.value;
    });
    return fields;
  }



  function auditHandoff(report) {
    const text = String(report || '');
    const checks = [
      ['patient age and sex', /\b\d{1,3}\b.*\b(?:female|male|woman|man)\b|\b(?:female|male|woman|man)\b.*\b\d{1,3}\b/i],
      ['chief complaint', /breath|respir|asthma|wheez/i],
      ['pertinent history', /history|asthma|inhaler|allerg/i],
      ['current vital signs', /spo2|o2 sat|oxygen saturation|\brr\b|respiratory rate|\bhr\b|heart rate|blood pressure|\bbp\b/i],
      ['treatments provided', /albuterol|ipratropium|oxygen|nebul|nrb|non.?rebreather|cpap/i],
      ['response to treatment', /improv|wors|unchang|response|now|increased|decreased/i],
      ['transport destination and ETA', /eta|minute|emergency department|hospital|medical center/i]
    ];
    const strengths = [];
    const gaps = [];
    checks.forEach(([label, pattern]) => (pattern.test(text) ? strengths : gaps).push(label));
    return { strengths, gaps };
  }

  async function fetchAiLanguageCoach(coachingType, strengths, gaps) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 3200) : null;
    try {
      const res = await fetch('/api/patient-simulator-v2-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenarioId: 'adult-asthma',
          mode: 'coach',
          coachingType,
          strengths,
          gaps
        }),
        signal: controller?.signal
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.reply || null;
    } catch (_) {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function renderRoleSelector() {
    const roles = window.PSV2.Scenarios.adultAsthma.crewRoles || {};
    $('psv2RoleCards').innerHTML = Object.entries(roles).map(([id, role]) =>
      '<button type="button" class="psv2-role-card" data-role="' + escapeHtml(id) + '"><strong>' + escapeHtml(role.label) + '</strong><span>' + escapeHtml(role.summary) + '</span></button>'
    ).join('');
    selectRole(selectedRole);
  }

  function selectRole(roleId) {
    const role = window.PSV2.Scenarios.adultAsthma.crewRoles?.[roleId];
    if (!role) return;
    selectedRole = roleId;
    document.querySelectorAll('[data-role]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.role === roleId)));
    $('psv2RoleBrief').hidden = false;
    $('psv2RoleBrief').innerHTML = '<strong>' + escapeHtml(role.label) + '</strong><br>' + escapeHtml(role.summary) + '<br><small>Starting information: ' + escapeHtml(roleId !== 'dispatcher' && roleDispatchBrief() ? roleDispatchBrief() : role.startingInformation.join(' ')) + '</small>';
    $('psv2StartBtn').disabled = false;
    $('psv2StartBtn').textContent = ($('psv2StartBtn').dataset.hasSavedRun === 'true' ? 'Start over as ' : 'Start as ') + role.label;
  }


  function appendCrewMessage(roleId, message, kind = 'patient') {
    const role = session?.scenario?.crewRoles?.[roleId];
    if (!role || !$('psv2CrewLog')) return;
    $('psv2CrewLog').insertAdjacentHTML('beforeend','<div class="psv2-msg ' + kind + '"><span class="who">' + escapeHtml(role.label) + '</span>' + escapeHtml(message) + '</div>');
    $('psv2CrewLog').scrollTop = $('psv2CrewLog').scrollHeight;
  }

  function pushCrewEvent(roleId, action, result, metadata = {}) {
    if (!session) return;
    const clinical = session.patient.snapshotClinical();
    session.timeline.push({timestamp:session.patient.getFullState().elapsedTime,eventType:'crew',action,result,clinicalStateBefore:clinical,clinicalStateAfter:clinical,metadata:{roleId,...metadata}});
    renderTimeline();
    renderChat();
  }

  function evaluateCrewAwareness() {
    if (!session || selectedRole === 'dispatcher') return;
    const behavior = session.scenario.simulatedCrew?.behavior;
    if (!behavior) return;
    const state = session.patient.getFullState();
    const vitals = session.patient.getVitals();
    const now = state.elapsedTime;
    const severe = vitals.spo2 <= behavior.deterioration.severeSpo2 || vitals.respiratoryRate >= behavior.deterioration.severeRespiratoryRate || Number(state.fatigue || 0) >= behavior.deterioration.severeFatigue;
    if (severe && now - crewAwareness.lastEscalationAt >= behavior.escalationCooldownSec) {
      const roleId = selectedRole === 'emt_partner' ? 'firefighter' : 'emt_partner';
      const template = roleId === 'emt_partner' ? behavior.deterioration.partnerMessage : behavior.deterioration.firefighterMessage;
      const msg = template.replace('{spo2}', String(vitals.spo2)).replace('{rr}', String(vitals.respiratoryRate));
      appendCrewMessage(roleId, msg);
      pushCrewEvent(roleId, 'Crew concern escalated', msg, {type:'escalation'});
      crewAwareness.lastEscalationAt = now;
    }
    behavior.anticipation.forEach(item => {
      if (item.role === selectedRole || crewAwareness.anticipated.has(item.id)) return;
      const shouldSpeak = item.when === 'respiratory_distress'
        ? vitals.respiratoryRate >= 28
        : item.when === 'persistent_hypoxia' ? vitals.spo2 <= 92 && now >= 90 : false;
      if (!shouldSpeak) return;
      crewAwareness.anticipated.add(item.id);
      appendCrewMessage(item.role, item.message);
      pushCrewEvent(item.role, 'Crew anticipated need', item.message, {type:'anticipation',anticipationId:item.id});
    });
  }

  function maybeClarifyCrewMessage(targetId, message) {
    const clarification = session?.scenario?.simulatedCrew?.behavior?.clarification;
    if (!clarification) return false;
    const normalized = message.toLowerCase();
    const vague = clarification.vagueTerms.some(term => normalized.includes(term));
    if (!vague) return false;
    appendCrewMessage(targetId, clarification.response);
    pushCrewEvent(targetId, 'Crew requested clarification', clarification.response, {type:'clarification',original:message});
    return true;
  }



  function resetRoleKnowledge() {
    Object.keys(roleKnowledge).forEach(k=>delete roleKnowledge[k]);
    const roles = session.scenario.crewRoles || {};
    Object.keys(roles).forEach(id=>roleKnowledge[id]=new Map());
    Object.entries(session.scenario.roleKnowledge?.facts || {}).forEach(([factId,fact])=>{
      (fact.initial || []).forEach(roleId=>roleKnowledge[roleId]?.set(factId,{value:fact.label,source:fact.source||'initial',at:0}));
    });
  }

  function learnFact(roleId, factId, value, source='discovered') {
    if (!roleKnowledge[roleId]) roleKnowledge[roleId]=new Map();
    roleKnowledge[roleId].set(factId,{value,source,at:session.patient.getFullState().elapsedTime});
    renderRoleKnowledge();
  }

  function transferFact(fromRole,toRole,factId) {
    const known=roleKnowledge[fromRole]?.get(factId);
    if (!known) return false;
    learnFact(toRole,factId,known.value,'communicated by '+fromRole);
    pushCrewEvent(fromRole,'Information transferred',known.value,{type:'information_transfer',toRole,factId});
    return true;
  }

  function renderRoleKnowledge() {
    if (!session || !$('psv2RoleKnowledge')) return;
    const facts=[...(roleKnowledge[selectedRole]?.entries() || [])];
    $('psv2RoleKnowledge').innerHTML=facts.length?facts.map(([id,f])=>'<div class="psv2-objective" data-fact="'+escapeHtml(id)+'">✓ '+escapeHtml(f.value)+'</div>').join(''):'<div class="psv2-objective">No additional facts have been communicated to this role yet.</div>';
    $('psv2ClosedLoopTasks').innerHTML=closedLoopTasks.length?closedLoopTasks.map(t=>'<div class="psv2-objective"><strong>'+escapeHtml(t.label)+'</strong> · '+escapeHtml(t.status.replaceAll('_',' '))+'</div>').join(''):'<div class="psv2-objective">No delegated tasks yet.</div>';
  }

  function updateClosedLoop(taskId,status,result='') {
    const task=closedLoopTasks.find(t=>t.id===taskId);
    if (!task) return;
    task.status=status; if(result) task.result=result;
    renderRoleKnowledge();
  }

  function renderFireCommand() {
    if (!session) return;
    const panel = $('psv2FireCommand');
    if (!panel) return;
    panel.hidden = selectedRole !== 'firefighter';
    if (panel.hidden) return;
    const cfg = session.scenario.fireSceneManagement;
    $('psv2FirePriorities').innerHTML = cfg.hazards.map(h=>'<div class="psv2-objective">⚠ '+escapeHtml(h.label)+'</div>').join('');
    $('psv2FireActions').innerHTML = cfg.fireActions.map(a=>'<button type="button" class="psv2-list-btn" data-fire-action="'+escapeHtml(a.id)+'">'+escapeHtml(a.label)+'</button>').join('');
    $('psv2FireResources').innerHTML = cfg.resources.map(r=>'<div class="psv2-objective"><strong>'+escapeHtml(r.label)+'</strong> · '+escapeHtml(r.status)+(r.etaMin ? ' · ETA '+r.etaMin+' min' : '')+'</div>').join('');
    $('psv2HospitalStatus').innerHTML = cfg.hospitalStatus.map(h=>'<div class="psv2-objective"><strong>'+escapeHtml(h.label)+'</strong> · '+escapeHtml(h.status)+' · ~'+h.minutes+' min · '+escapeHtml(h.capability)+'</div>').join('');
  }

  function performFireAction(actionId) {
    if (!session || selectedRole !== 'firefighter') return;
    const cfg = session.scenario.fireSceneManagement;
    const action = cfg.fireActions.find(a=>a.id===actionId);
    if (!action) return;
    $('psv2FireSceneStatus').textContent = action.result;
    const button = document.querySelector('[data-fire-action="'+actionId+'"]');
    if (button) { button.disabled=true; button.textContent='✓ '+action.label; }
    pushCrewEvent('firefighter','Scene management: '+action.label,action.result,{type:'scene_management',actionId});
  }

  function renderCrewWorkspace() {
    if (!session || !selectedRole) return;
    const roles = session.scenario.crewRoles;
    const role = roles[selectedRole];
    $('psv2RoleBadge').textContent = role.label;
    $('psv2CrewRoleSummary').innerHTML = '<strong>' + escapeHtml(role.label) + '</strong><br>' + escapeHtml(role.summary);
    $('psv2CrewObjectives').innerHTML = role.objectives.map(item => '<div class="psv2-objective">○ ' + escapeHtml(item) + '</div>').join('');
    $('psv2CrewTarget').innerHTML = Object.entries(roles).filter(([id]) => id !== selectedRole).map(([id, r]) => '<option value="' + escapeHtml(id) + '">' + escapeHtml(r.label) + '</option>').join('');
    const tasks = session.scenario.simulatedCrew?.tasks || {};
    $('psv2CrewTask').innerHTML = Object.entries(tasks)
      .filter(([,task]) => task.assignedTo.some(id => id !== selectedRole))
      .map(([id,task]) => '<option value="' + escapeHtml(id) + '">' + escapeHtml(task.label) + '</option>').join('');
    $('psv2CrewEventType').innerHTML = session.scenario.teamPerformance.communicationEvents.map(item => '<option value="' + escapeHtml(item.id) + '">' + escapeHtml(item.label) + '</option>').join('');
    $('psv2CrewLog').innerHTML = '';
    renderFireCommand();
  }




  const GENERIC_SKILLS = {
    respiratory_rate: { prompt:'Observe chest rise without announcing that you are counting.', steps:[['Start observation','start'],['Count for 30 seconds','count'],['Report respirations ×2','report']], result:()=>{const rr=session.patient.getVitals().respiratoryRate; return {text:'Respiratory rate reported as '+rr+' /min.', measured:{respiratoryRate:rr}};} },
    spo2: { prompt:'Choose the sequence for a reliable pulse-ox reading.', steps:[['Check finger/perfusion and remove obstruction','site'],['Apply probe correctly','probe'],['Wait for a stable signal','stable']], result:()=>{const v=session.patient.getVitals(); return {text:'Stable pulse oximetry reading: '+v.spo2+'% with pulse '+v.heartRate+'.', measured:{spo2:v.spo2,heartRate:v.heartRate}};} },
    lung_sounds: { prompt:'Perform a structured bilateral lung assessment.', steps:[['Expose chest appropriately','expose'],['Compare upper fields bilaterally','upper'],['Compare lower fields bilaterally','lower']], result:()=>({text:'Lung sounds: diffuse bilateral expiratory wheezing with diminished air movement at the bases.',measured:{lungSounds:'diffuse bilateral expiratory wheezing; diminished bases'}}) },
    glucose: { prompt:'Perform a point-of-care glucose check.', steps:[['Prepare meter and strip','meter'],['Clean/dry site and obtain sample','sample'],['Apply sample and wait for result','read']], result:()=>({text:'Blood glucose: 104 mg/dL.',measured:{glucose:104}}) },
    ecg: { prompt:'Place monitoring electrodes before reading the rhythm.', steps:[['Prepare/dry electrode sites','prep'],['Place RA/LA/RL/LL electrodes correctly','leads'],['Confirm signal quality','signal']], result:()=>{const hr=session.patient.getVitals().heartRate; return {text:'ECG monitoring established: regular narrow-complex tachycardia at '+hr+' bpm.',measured:{heartRate:hr,rhythm:'sinus tachycardia'}};} },
    oxygen_setup: { prompt:'Prepare oxygen equipment safely before applying it.', steps:[['Open cylinder/source and verify pressure','source'],['Select delivery device','device'],['Set flow and confirm oxygen delivery','flow']], result:()=>({text:'Oxygen delivery system is assembled, flowing, and ready to apply.',measured:{ready:true}}) },
    nebulizer_setup: { prompt:'Assemble the nebulizer before medication administration.', steps:[['Select nebulizer kit and oxygen tubing','kit'],['Connect cup, mouthpiece/mask and tubing','assemble'],['Connect gas source and verify mist','mist']], result:()=>({text:'Nebulizer is assembled and producing visible mist; ready for ordered medication.',measured:{ready:true}}) }
  };

  function renderGenericSkill(simulator) {
    const def = GENERIC_SKILLS[simulator];
    if (!def) return;
    genericSkillStep = 0;
    $('psv2GenericSkillPrompt').textContent = def.prompt;
    $('psv2GenericSkillStatus').textContent = 'Complete the skill steps in order.';
    $('psv2GenericSkillChoices').innerHTML = def.steps.map((step,i)=>'<button type="button" class="psv2-list-btn" data-generic-step="'+i+'">'+escapeHtml(step[0])+'</button>').join('');
  }

  function doGenericSkillStep(index) {
    if (!activeSkillTask) return;
    const def = GENERIC_SKILLS[activeSkillTask.task.simulator];
    if (!def) return;
    if (index !== genericSkillStep) {
      $('psv2GenericSkillStatus').textContent = 'That step is out of sequence. Reconsider the skill workflow.';
      return;
    }
    genericSkillStep += 1;
    document.querySelector('[data-generic-step="'+index+'"]')?.setAttribute('disabled','');
    if (genericSkillStep < def.steps.length) {
      $('psv2GenericSkillStatus').textContent = 'Step complete. Continue the skill.';
      return;
    }
    const result = def.result();
    $('psv2GenericSkillStatus').textContent = 'Skill complete.';
    setTimeout(()=>completeSkillTask(result.text,result.measured),250);
  }

  function closeSkillSimulator() {
    $('psv2SkillSimulator').hidden = true;
    $('psv2BpSim').hidden = true;
    $('psv2PulseSim').hidden = true;
    $('psv2GenericSkillSim').hidden = true;
    activeSkillTask = null;
    if (pulseTimer) { clearInterval(pulseTimer); pulseTimer = null; }
  }

  function launchSkillSimulator(taskId, assignee, task) {
    activeSkillTask = { taskId, assignee, task };
    $('psv2SkillSimulator').hidden = false;
    $('psv2SkillTitle').textContent = task.label;
    $('psv2BpSim').hidden = task.simulator !== 'blood_pressure';
    $('psv2PulseSim').hidden = task.simulator !== 'pulse';
    const isGeneric = Boolean(GENERIC_SKILLS[task.simulator]);
    $('psv2GenericSkillSim').hidden = !isGeneric;
    if (isGeneric) renderGenericSkill(task.simulator);
    if (task.simulator === 'blood_pressure') {
      bpMarks = { systolic:null, diastolic:null, lastPressure:0 };
      $('psv2CuffPressure').value = '0'; $('psv2CuffReadout').textContent = '0';
      $('psv2BpMarks').textContent = 'Systolic: — · Diastolic: —';
      $('psv2BpAudioCue').textContent = 'Cuff deflated. Inflate to begin.';
    }
    if (task.simulator === 'pulse') {
      pulseCount = 0; pulseRemaining = 0;
      $('psv2PulseTap').disabled = true; $('psv2PulseSubmit').disabled = true;
      $('psv2PulseStatus').textContent = 'Count not started.';
    }
  }

  function completeSkillTask(resultText, measured) {
    if (!session || !activeSkillTask) return;
    const { taskId, assignee, loopId } = activeSkillTask;
    const roles = session.scenario.crewRoles;
    $('psv2CrewTaskStatus').innerHTML = '<strong>' + escapeHtml(roles[assignee].label) + ':</strong> ' + escapeHtml(resultText);
    appendCrewMessage(assignee, resultText);
    pushCrewEvent(assignee, 'Crew skill completed', resultText, {type:'skill',taskId,measured,loopId});
    const factId = taskId === 'blood_pressure' ? 'manual_bp' : taskId === 'pulse' ? 'manual_pulse' : taskId;
    learnFact(assignee,factId,resultText,'skill');
    if (assignee !== selectedRole) transferFact(assignee,selectedRole,factId);
    updateClosedLoop(loopId,'reported',resultText);
    closeSkillSimulator();
  }

  function updateBpCue() {
    if (!session) return;
    const pressure = Number($('psv2CuffPressure').value);
    const actual = session.patient.getVitals().bloodPressure;
    $('psv2CuffReadout').textContent = String(pressure);
    const deflating = pressure < bpMarks.lastPressure;
    if (!deflating) {
      $('psv2BpAudioCue').textContent = pressure > actual.systolic + 20 ? 'No sounds. Cuff is above systolic pressure.' : 'Inflating…';
    } else if (pressure <= actual.systolic && pressure >= actual.diastolic) {
      $('psv2BpAudioCue').textContent = 'Korotkoff sounds audible: tap… tap… tap…';
    } else {
      $('psv2BpAudioCue').textContent = pressure < actual.diastolic ? 'Sounds have disappeared.' : 'No sounds yet.';
    }
    bpMarks.lastPressure = pressure;
  }

  function markBp(kind) {
    const pressure = Number($('psv2CuffPressure').value);
    bpMarks[kind] = pressure;
    $('psv2BpMarks').textContent = 'Systolic: ' + (bpMarks.systolic ?? '—') + ' · Diastolic: ' + (bpMarks.diastolic ?? '—');
  }

  function submitBp() {
    if (!session || bpMarks.systolic == null || bpMarks.diastolic == null) {
      $('psv2BpMarks').textContent = 'Mark both the first and last sounds before reporting.';
      return;
    }
    completeSkillTask('Manual BP reported as ' + bpMarks.systolic + '/' + bpMarks.diastolic + ' mmHg.', {systolic:bpMarks.systolic,diastolic:bpMarks.diastolic});
  }

  function startPulseCount() {
    if (!session || pulseTimer) return;
    pulseCount = 0; pulseRemaining = 15;
    $('psv2PulseTap').disabled = false; $('psv2PulseSubmit').disabled = true;
    $('psv2PulseStatus').textContent = '15 seconds remaining · 0 beats counted';
    pulseTimer = setInterval(() => {
      pulseRemaining -= 1;
      $('psv2PulseStatus').textContent = pulseRemaining + ' seconds remaining · ' + pulseCount + ' beats counted';
      if (pulseRemaining <= 0) {
        clearInterval(pulseTimer); pulseTimer = null;
        $('psv2PulseTap').disabled = true; $('psv2PulseSubmit').disabled = false;
        $('psv2PulseStatus').textContent = 'Count complete: ' + pulseCount + ' beats in 15 sec = ' + (pulseCount * 4) + ' bpm.';
      }
    },1000);
  }

  function submitPulse() {
    if (pulseRemaining > 0 || pulseCount <= 0) return;
    completeSkillTask('Manual pulse reported as ' + (pulseCount * 4) + ' bpm.', {heartRate:pulseCount * 4,count:pulseCount,seconds:15});
  }

  function assignSimulatedCrewTask() {
    if (!session || !selectedRole) return;
    const taskId = $('psv2CrewTask').value;
    const task = session.scenario.simulatedCrew?.tasks?.[taskId];
    if (!task) return;
    const assignee = task.assignedTo.find(id => id !== selectedRole);
    if (!assignee) return;
    const roles = session.scenario.crewRoles;
    const status = $('psv2CrewTaskStatus');
    const startAt = session.patient.getFullState().elapsedTime;
    const loopId = taskId+'-'+startAt+'-'+assignee;
    closedLoopTasks.push({id:loopId,taskId,label:task.label,from:selectedRole,to:assignee,status:'acknowledged',assignedAt:startAt});
    status.innerHTML = '<strong>' + escapeHtml(roles[assignee].label) + ':</strong> Copy. ' + escapeHtml(task.label) + '.';
    const clinical = session.patient.snapshotClinical();
    session.timeline.push({timestamp:startAt,eventType:'crew',action:'Assignment acknowledged',result:roles[assignee].label + ' accepted: ' + task.label,clinicalStateBefore:clinical,clinicalStateAfter:clinical,metadata:{taskId,assignee,status:'acknowledged',loopId}});
    renderTimeline();
    if (task.simulator) {
      activeSkillTask = { ...(activeSkillTask||{}), loopId };
      launchSkillSimulator(taskId, assignee, task);
      if (activeSkillTask) activeSkillTask.loopId=loopId;
      return;
    }
    const timer = setTimeout(() => {
      crewTaskTimers.delete(timer);
      if (!session) return;
      const nowClinical = session.patient.snapshotClinical();
      status.innerHTML = '<strong>' + escapeHtml(roles[assignee].label) + ':</strong> ' + escapeHtml(task.result);
      session.timeline.push({timestamp:session.patient.getFullState().elapsedTime,eventType:'crew',action:'Crew task completed',result:task.result,clinicalStateBefore:nowClinical,clinicalStateAfter:nowClinical,metadata:{taskId,assignee,status:'reported',reveals:task.reveals,loopId}});
      updateClosedLoop(loopId,'reported',task.result);
      renderTimeline();
    }, Math.max(1000, task.durationSec * 1000));
    crewTaskTimers.add(timer);
  }

  function recordCrewCommunication() {
    if (!session || !selectedRole) return;
    const message = $('psv2CrewMessage').value.trim();
    if (!message) return;
    const targetId = $('psv2CrewTarget').value;
    const type = $('psv2CrewEventType').value;
    const roles = session.scenario.crewRoles;
    const event = { from: selectedRole, to: targetId, type, message, timestamp: session.patient.getFullState().elapsedTime };
    crewEvents.push(event);
    if (type === 'finding_report') {
      const sourceFacts=[...(roleKnowledge[selectedRole]?.keys() || [])];
      if (sourceFacts.length) transferFact(selectedRole,targetId,sourceFacts[sourceFacts.length-1]);
    }
    if (type === 'acknowledgement') {
      const pending=[...closedLoopTasks].reverse().find(t=>t.to===selectedRole && t.status==='reported');
      if (pending) updateClosedLoop(pending.id,'closed_loop_complete');
    }
    const clinical = session.patient.snapshotClinical();
    session.timeline.push({ timestamp:event.timestamp,eventType:'crew',action:roles[selectedRole].label + ' → ' + roles[targetId].label,result:message,clinicalStateBefore:clinical,clinicalStateAfter:clinical,metadata:{crew:event} });
    $('psv2CrewLog').insertAdjacentHTML('beforeend','<div class="psv2-msg learner"><span class="who">' + escapeHtml(roles[selectedRole].label + ' → ' + roles[targetId].label) + '</span>' + escapeHtml(message) + '</div>');
    $('psv2CrewMessage').value='';
    const needsClarification = maybeClarifyCrewMessage(targetId, message);
    if (!needsClarification && type === 'specific_assignment') {
      const reply = 'Copy. I have that assignment.';
      appendCrewMessage(targetId, reply);
      pushCrewEvent(targetId, 'Crew acknowledged message', reply, { type: 'communication_reply' });
    }
    renderTimeline();
    renderChat();
  }

  function renderScene(targetId = 'environment') {
    if (!session || !session.scenario.sceneExperience) return;
    activeSceneTarget = targetId;
    const scene = session.scenario.sceneExperience;
    const target = scene.targets[targetId];
    if (!target) return;
    $('psv2SceneTitle').textContent = target.label;
    const clues = scene.clues.filter(clue => clue.target === targetId);
    const media = $('psv2SceneMedia');
    media.innerHTML = '';
    const usesMainPatientView = targetId === 'patient' || target.kind === 'dynamic-video';
    media.hidden = usesMainPatientView;
    media.style.display = usesMainPatientView ? 'none' : '';
    if (usesMainPatientView) {
      // The main patient player already follows the current clinical state.
      // Keep this workspace focused on learner-triggered observations.
    } else if (target.src) {
      if (target.kind === 'video') {
        const video = document.createElement('video');
        video.src = target.src; video.controls = true; video.preload = 'none'; video.muted = true; video.playsInline = true;
        media.appendChild(video);
      } else {
        const img = document.createElement('img'); img.src = target.src; img.alt = target.alt || target.label; media.appendChild(img);
      }
    } else {
      const visualDescription = target.alt || ('Focused view of ' + target.label.toLowerCase());
      const available = clues.length
        ? clues.length + ' observation' + (clues.length === 1 ? '' : 's') + ' available below'
        : (scene.contacts[targetId] ? 'Focused questions available below' : 'Use the written scene information');
      media.innerHTML = '<div class="psv2-scene-placeholder"><span class="psv2-scene-placeholder-icon" aria-hidden="true">⌖</span><span class="psv2-scene-placeholder-kicker">FOCUSED SCENE VIEW</span><strong>' + escapeHtml(target.label) + '</strong><p>' + escapeHtml(visualDescription) + '</p><small>' + escapeHtml(available) + '</small></div>';
    }
    $('psv2SceneTargets').querySelectorAll('[data-scene-target]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.sceneTarget === targetId)));
    $('psv2SceneClues').innerHTML = clues.map(clue => '<button type="button" class="psv2-btn" data-scene-clue="' + escapeHtml(clue.id) + '">' + escapeHtml(clue.label) + '</button>').join('');
    const contact = scene.contacts[targetId];
    $('psv2ContactForm').hidden = !contact;
    $('psv2ContactLog').innerHTML = '';
    $('psv2SceneFinding').textContent = clues.length ? (usesMainPatientView ? 'Observe the main patient view and select an assessment below to reveal findings.' : 'Inspect the visual scene for useful information.') : (contact ? 'Ask this person what they know.' : 'Observe the patient.');
  }

  function buildScene() {
    if (!session || !session.scenario.sceneExperience) return;
    const targets = session.scenario.sceneExperience.targets;
    const entries = Object.entries(targets);
    const primaryIds = new Set(['patient', 'environment', 'backpack']);
    const primary = entries.filter(([id]) => primaryIds.has(id));
    const additional = entries.filter(([id]) => !primaryIds.has(id));
    const button = ([id, target]) => '<button type="button" class="psv2-chip" data-scene-target="' + escapeHtml(id) + '">' + escapeHtml(target.label) + '</button>';
    $('psv2SceneTargets').innerHTML =
      '<div class="psv2-scene-primary">' + primary.map(button).join('') + '</div>' +
      (additional.length ? '<details class="psv2-scene-more"><summary>More scene areas</summary><div>' + additional.map(button).join('') + '</div></details>' : '');
    renderScene('patient');
  }

  function recordSceneEvent(action, result, metadata = {}) {
    const clinical = session.patient.snapshotClinical();
    session.timeline.push({
      timestamp: session.patient.getFullState().elapsedTime,
      eventType: 'scene',
      action,
      result,
      clinicalStateBefore: clinical,
      clinicalStateAfter: clinical,
      metadata
    });
    renderTimeline();
  }

  function partnerAssist() {
    if (!session) return;
    session.timeline.push({
      timestamp: session.patient.getFullState().elapsedTime,
      eventType: 'partner',
      action: 'Partner assist requested',
      result: 'Partner available for equipment, vitals, or stretcher.',
      clinicalStateBefore: session.patient.snapshotClinical(),
      clinicalStateAfter: session.patient.snapshotClinical(),
      metadata: {}
    });
    const finding = $('psv2AssessFinding');
    finding.hidden = false;
    finding.textContent = 'Partner: Ready. Tell me what you need — monitor, neb setup, or stretcher.';
    openTab('assess');
    renderTimeline();
  }

  function savedProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(progressKey) || 'null');
      return saved?.version === 1 && saved.progress?.scenarioId === 'adult-asthma' &&
        !saved.progress.ended && saved.progress.patientState && Array.isArray(saved.progress.timelineRaw) &&
        window.PSV2.Scenarios.adultAsthma.crewRoles?.[saved.role] ? saved : null;
    } catch (_) { return null; }
  }

  function clearProgress() {
    try { localStorage.removeItem(progressKey); } catch (_) { /* storage unavailable */ }
  }

  function saveProgress() {
    if (!session) return;
    if (session.ended || dispatchState?.closed) { clearProgress(); return; }
    try {
      session.pcr.update(collectPcrFromForm());
      localStorage.setItem(progressKey, JSON.stringify({
        version: 1, role: selectedRole, mode: practiceMode, progress: session.exportProgress(),
        roleKnowledge: Object.fromEntries(Object.entries(roleKnowledge).map(([role, facts]) => [role, [...facts]])),
        closedLoopTasks: closedLoopTasks.filter(task => ['reported', 'closed_loop_complete'].includes(task.status)),
        dispatch: dispatchState,
        observedChange,
        patientContact,
        talkSeenCount,
        handoffFeedback,
        pcrCoaching,
        handoffDraft: $('psv2HandoffReport').value,
        crewMessages: [...$('psv2CrewLog').querySelectorAll('.psv2-msg')].map(el => el.textContent)
      }));
    } catch (_) { /* Storage may be unavailable or full; keep the live run playable. */ }
  }

  function resumeProgress(saved) {
    if (!saved) return false;
    practiceMode = saved.mode === 'assessment' ? 'assessment' : 'learning';
    selectRole(saved.role);
    startSimulation(saved);
    if (selectedRole === 'dispatcher') startDispatcherConsole(saved.dispatch);
    refreshAll();
    return true;
  }

  function showSavedChoice(saved) {
    $('psv2Saved').hidden = !saved;
    $('psv2StartBtn').dataset.hasSavedRun = String(Boolean(saved));
    selectRole(selectedRole);
    if (!saved) return;
    const role = window.PSV2.Scenarios.adultAsthma.crewRoles[saved.role];
    $('psv2SavedDetails').textContent = `Unfinished ${saved.mode === 'assessment' ? 'assessment' : 'learning'} session as ${role.label}. Progress is saved on this browser.`;
  }

  function wantsAutostart() {
    const params = new URLSearchParams(location.search);
    return params.get('autostart') === '1' || params.get('start') === '1';
  }


  const DISPATCH_HANDOFF_KEY = 'psv2.adult-asthma.dispatch-handoff.v1';
  function loadDispatchHandoff() {
    try {
      const data=JSON.parse(localStorage.getItem(DISPATCH_HANDOFF_KEY)||'null');
      return data?.scenario==='adult-asthma' && Array.isArray(data.updates) ? data : null;
    } catch { return null; }
  }
  function saveDispatchHandoff(state) {
    try {
      const details=[];
      if(state.address)details.push('Riverside Park, south pavilion');
      if(state.conscious)details.push('Patient awake, speaking in short sentences');
      if(state.breathing)details.push('Abnormal breathing with wheezing');
      if(state.history)details.push('Asthma history; rescue inhaler reported empty');
      const data={scenario:'adult-asthma',createdAt:new Date().toISOString(),dispatched:state.dispatched,priority:$('psv2CadPriority').value,units:Object.keys(state.unitStatus),details,updates:state.callerUpdated?['Caller reports worsening fatigue and difficulty speaking']:[]};
      localStorage.setItem(DISPATCH_HANDOFF_KEY,JSON.stringify(data));
    } catch { /* Local storage unavailable; scenario remains playable. */ }
  }
  function roleDispatchBrief() {
    // Single-player: each role starts with its own scenario-defined knowledge.
    // Previous dispatcher playthroughs must not leak into a fresh role session.
    return null;
  }
  function startDispatcherConsole(saved = null) {
    const cad = $('psv2DispatcherConsole');
    if (!cad) return;
    cad.hidden = false;
    document.querySelectorAll('.psv2-main > .psv2-panel').forEach(el => el.hidden = true);
    $('psv2ActionBar').hidden = true;
    const s = dispatchState = saved || {address:false,callback:false,conscious:false,breathing:false,history:false,dispatched:false,updated:false,closed:false,penalties:[],unitStatus:{},callerUpdated:false,unitTimes:{},radioCount:0,incidentStart:Date.now()};
    if (saved) {
      $('psv2CadLog').textContent = session.timeline.list().filter(e => e.eventType === 'dispatch').map(e => e.action).join('\n') + '\n';
    } else {
      $('psv2CadLog').textContent = '';
      $('psv2CadScore').textContent = '';
    }
    const qs = [
      ['address','Verify exact incident address','Riverside Park, south pavilion'],
      ['callback','Verify callback number','555-0104'],
      ['conscious','Ask if patient is conscious','Yes, speaking in short sentences'],
      ['breathing','Ask if breathing normally','No, rapid breathing and wheezing'],
      ['history','Ask about medical history','History of asthma; rescue inhaler empty']
    ];
    const record = msg => {
      $('psv2CadLog').textContent += new Date().toLocaleTimeString() + ' — ' + msg + '\n';
      if(session?.timeline && session?.patient){
        const clinical=session.patient.snapshotClinical();
        session.timeline.push({timestamp:session.patient.getFullState().elapsedTime,eventType:'dispatch',action:msg,result:msg,clinicalStateBefore:clinical,clinicalStateAfter:clinical,metadata:{roleId:'dispatcher'}});
      }
    };
    const render = () => {
      $('psv2CadActions').innerHTML='';
      qs.filter(q=>!s.closed && !s[q[0]]).forEach(q=>{
        const b=document.createElement('button');b.className='psv2-btn';b.textContent=q[1];
        b.onclick=()=>{s[q[0]]=true;$('psv2CadCaller').textContent='Caller: '+q[2];record(q[1]+': '+q[2]);render()};
        $('psv2CadActions').appendChild(b);
      });
      if(s.dispatched&&!s.closed&&!s.callerUpdated){const b=document.createElement('button');b.className='psv2-btn';b.textContent='Request caller update';b.onclick=()=>{s.callerUpdated=true;record('Caller reports worsening fatigue and difficulty speaking');render()};$('psv2CadActions').append(b)}
      Object.entries(s.unitStatus).forEach(([unit,status])=>{if(status==='Available')return;const steps=['Dispatched','En route','On scene','Transporting','At hospital','Available'];const b=document.createElement('button');b.className='psv2-btn';b.textContent=unit+': '+status+' → '+steps[steps.indexOf(status)+1];b.onclick=()=>{const next=steps[steps.indexOf(status)+1];if(unit==='Engine 2'&&next==='Transporting'){s.unitStatus[unit]='Available';record(unit+' cleared scene and returned available');}else{s.unitStatus[unit]=next;record(unit+' reports '+next);}s.unitTimes[unit+'|'+s.unitStatus[unit]]=new Date().toLocaleTimeString();s.updated=true;render()};$('psv2CadActions').append(b)});
      $('psv2CadUpdate').textContent=s.radioCount?'Request next radio update':'Request first radio update';
      $('psv2CadFacts').textContent='Address: '+(s.address?'Riverside Park, south pavilion':'Unverified')+' · Callback: '+(s.callback?'Verified':'Pending')+' · Conscious: '+(s.conscious?'Yes':'Unknown')+' · Breathing: '+(s.breathing?'Abnormal':'Unknown');
      $('psv2CadDispatch').disabled=s.dispatched||s.closed;
      $('psv2CadUpdate').disabled=!s.dispatched||s.closed;
      $('psv2CadClose').disabled=!s.dispatched||s.closed;
    };
    $('psv2CadDispatch').onclick=()=>{
      if(!s.address){record('Location verification required before dispatch');return;}
      s.dispatched=true;
      const choice=$('psv2CadResources').value;
      (choice==='both'?['Medic 4','Engine 2']:choice==='medic'?['Medic 4']:['Engine 2']).forEach(u=>s.unitStatus[u]='Dispatched');
      if(!s.breathing)s.penalties.push('Breathing not verified');
      if($('psv2CadResources').value==='engine')s.penalties.push('Ambulance not assigned');
      if($('psv2CadPriority').value==='routine')s.penalties.push('Inappropriate routine response priority');
      record('Dispatched '+$('psv2CadResources').selectedOptions[0].text+' · '+$('psv2CadPriority').value);
      Object.keys(s.unitStatus).forEach(u=>s.unitTimes[u+'|Dispatched']=new Date().toLocaleTimeString());
      record('Dispatch transmitted. Awaiting unit acknowledgements.');

      render();
    };
    $('psv2CadUpdate').onclick=()=>{
      const statuses=Object.entries(s.unitStatus);
      const onScene=statuses.filter(([,v])=>v==='On scene').map(([u])=>u);
      const transporting=statuses.filter(([,v])=>v==='Transporting').map(([u])=>u);
      const atHospital=statuses.filter(([,v])=>v==='At hospital').map(([u])=>u);
      const enroute=statuses.filter(([,v])=>v==='En route').map(([u])=>u);
      const dispatched=statuses.filter(([,v])=>v==='Dispatched').map(([u])=>u);
      let msg='';
      if(atHospital.length)msg=atHospital.join(', ')+' reports hospital handoff underway; awaiting available status.';
      else if(transporting.length)msg=transporting.join(', ')+' confirms transport in progress and requests hospital notification.';
      else if(onScene.length)msg=onScene.join(', ')+' reports patient contact; respiratory distress confirmed, evaluating transport.';
      else if(enroute.length)msg=enroute.join(', ')+' reports en route; responding to verified incident address.';
      else if(dispatched.length)msg=dispatched.join(', ')+' acknowledges dispatch; awaiting en-route status.';
      else msg='No active units. Incident may be closed after documentation.';
      s.updated=true;s.radioCount++;
      record('RADIO: '+msg);
      render();
    };
    $('psv2CadClose').onclick=()=>{
      if(Object.values(s.unitStatus).some(v=>v!=='Available')){record('Cannot close until all units are available');return}
      s.closed=true;
      session.pause();
      $('psv2PauseBtn').disabled = true;
      $('psv2PauseBtn').textContent = 'Incident closed';
      clearProgress();
      if(!s.updated)s.penalties.push('Missing responding-unit status update');
      const count=qs.filter(q=>s[q[0]]).length;
      if(!s.callerUpdated)s.penalties.push('No follow-up caller update');
      if(!s.radioCount)s.penalties.push('No radio traffic documented');
      const score=Math.max(0,100-(5-count)*10-s.penalties.length*15);
      $('psv2CadScore').textContent='Dispatch training score: '+score+'/100. '+(s.penalties.join('; ')||'No major flags')+'. Educational simulation, not certified EMD protocol scoring.';
      record('Incident closed');
      const summary=Object.entries(s.unitTimes).map(([key,time])=>key.replace('|',' — ')+': '+time).join(' · ');
      $('psv2CadScore').textContent+=' Unit timestamps: '+summary;
      render();
    };
    if (!saved) record('911 call received: caller reports severe difficulty breathing');
    render();
  }
  function beginCallFlow() {
    if (!selectedRole) return;
    startSimulation();
    if (selectedRole === 'dispatcher') startDispatcherConsole();
    refreshAll();
    if (selectedRole !== 'dispatcher') $('psv2AdvanceArrival').focus({ preventScroll: true });
  }

  function startSimulation(saved = null) {
    if (session) {
      crewTaskTimers.forEach(timer => clearTimeout(timer)); crewTaskTimers.clear();
      closeSkillSimulator();
      session.destroy();
      session = null;
    }
    dispatchState = null;
    $('psv2DispatcherConsole').hidden = true;
    patientContact = false;
    const video = $('psv2Video');
    video.pause();
    video.removeAttribute('src');
    video.load();
    $('psv2VideoFallback').hidden = true;
    currentVideoUrl = '';
    videoFailed = false;
    observedChange = saved?.observedChange || null;
    monitorBaseline = {};
    talkSeenCount = 0;
    talkKnownCount = 0;
    playedTalkCues.clear();
    ambientTalkAt = -Infinity;
    delete $('psv2Condition').dataset.state;
    scenarioEnded = false;
    careComplete = false;
    handoffFeedback = saved?.handoffFeedback || null;
    pcrCoaching = saved?.pcrCoaching || null;
    transportStarted = false;
    crewAwareness.lastEscalationAt = -999; crewAwareness.anticipated.clear();
    activeDebrief = null;
    reassessMode = false;
    $('psv2ReassessBtn').setAttribute('aria-pressed', 'false');
    $('psv2TreatReassess').hidden = true;
    if ($('psv2AiCoach')) {
      $('psv2AiCoach').hidden = true;
      $('psv2AiCoach').innerHTML = '';
    }
    if ($('psv2DebriefForm')) $('psv2DebriefForm').hidden = false;

    session = window.PSV2.Session.startNewSession('adult-asthma');
    closedLoopTasks.length=0;
    resetRoleKnowledge();
    if (saved && !session.restoreProgress(saved.progress)) return startSimulation();
    if (saved) {
      // Preserve prior releases' saved patient-facing progress without revealing
      // a pre-contact save early in this release.
      const scenarioEvents = session.timeline.list();
      patientContact = selectedRole !== 'dispatcher' && (typeof saved.patientContact === 'boolean'
        ? saved.patientContact
        : scenarioEvents.some(event => event.action === 'Patient contact' ||
          ['assessment', 'monitoring', 'conversation', 'treatment', 'transport', 'handoff', 'documentation'].includes(event.eventType)));
      if (!patientContact && selectedRole !== 'dispatcher' && !['Dispatch', 'Enroute', 'Scene'].includes(session.stage)) {
        session.setStage('Scene');
      }
      const incomingCount = readTalkMessages().filter(message => message.direction === 'in').length;
      talkSeenCount = Number.isSafeInteger(saved.talkSeenCount)
        ? Math.min(incomingCount, Math.max(0, saved.talkSeenCount)) : incomingCount;
      talkKnownCount = incomingCount;
      session.timeline.list().filter(event => event.eventType === 'field_talk_cue').forEach(event => {
        playedTalkCues.add(event.metadata.cueId);
        ambientTalkAt = Math.max(ambientTalkAt, event.timestamp);
      });
      transportStarted = saved.progress.transportDecision?.action === 'transport';
      careComplete = Boolean(transportStarted && saved.progress.handoffReport?.trim());
      if (careComplete) session.pause();
      Object.entries(saved.roleKnowledge || {}).forEach(([role, facts]) => { roleKnowledge[role] = new Map(facts); });
      closedLoopTasks.push(...(saved.closedLoopTasks || []));
    }
    $('psv2PauseBtn').textContent = careComplete ? 'Care complete' : session.paused ? 'Resume' : 'Pause';
    $('psv2HandoffReport').value = saved?.handoffDraft || '';
    $('psv2HandoffReport').readOnly = careComplete;
    $('psv2TransportAction').value = 'transport';
    $('psv2TransportPriority').value = 'emergent';
    $('psv2TransportSubmit').textContent = 'Start transport';
    $('psv2TransportPriority').disabled = $('psv2TransportDest').disabled = false;
    ['psv2TransportStatus', 'psv2AssessFinding', 'psv2TreatNote', 'psv2PcrResult', 'psv2HandoffReply', 'psv2DebriefReply', 'psv2DebriefActive'].forEach(id => { $(id).hidden = true; });
    $('psv2DebriefStart').hidden = false;
    $('psv2GradePanel').innerHTML = '<p>Finish the call to see performance.</p>';
    $('psv2DebriefAnswer').value = '';
    $('psv2OcrInput').value = '';
    if (careComplete) {
      $('psv2HandoffReply').hidden = false;
      const audit = auditHandoff(session.getSnapshot().handoffReport);
      const feedback = handoffFeedback || (audit.gaps.length ? 'On the next report, add ' + audit.gaps.slice(0, 2).join(' and ') + '.' : 'The expected handoff elements were present.');
      $('psv2HandoffReply').innerHTML = '<strong>Receiving</strong><br>Report received. You can now complete your patient care report.<br><br><strong>Report feedback</strong><br>' + escapeHtml(feedback);
    }
    $('psv2DispatchText').textContent = selectedRole !== 'dispatcher' && roleDispatchBrief() ? roleDispatchBrief() : session.scenario.dispatch.text;
    $('psv2StartOverlay').hidden = true;

    renderAssessments();
    renderAssessmentComparison();
    $('psv2AssessmentComparison').open = false;
    renderTreatments();
    renderTransportDestinations();
    renderPcrFields();
    $('psv2ChatLog').querySelectorAll('.psv2-msg').forEach(message => message.remove());
    document.querySelectorAll('[data-talk-recipient]').forEach(form => form.reset());
    $('psv2PartnerTalkLabel').textContent = talkName('partner');
    $('psv2PartnerForm').querySelector('button').setAttribute('aria-label', 'Send to ' + talkName('partner'));
    renderChat();
    buildScene();
    renderCrewWorkspace();
    (saved?.crewMessages || []).forEach(text => { const li = document.createElement('div'); li.className = 'psv2-msg'; li.textContent = text; $('psv2CrewLog').appendChild(li); });
    renderRoleKnowledge();
    refreshAll();

    // Dispatch review isn't a timed patient-care decision. Travel steps
    // advance simulated time explicitly, then the live clock starts at contact.
    if (patientContact || selectedRole === 'dispatcher') session.startClock(1000, 1);
    openTab(careComplete ? 'pcr' : transportStarted ? 'handoff' : 'scene');
    if (session.pcr.getSubmitted()) renderPcrFeedback(session.pcr.getSubmitted(), pcrCoaching);

    session.subscribe((evt) => {
      if (evt.type === 'tick' || evt.type === 'physiology') {
        $('psv2Clock').textContent = formatClock(evt.session.elapsed);
        if (patientContact) {
          renderMonitorValues();
          updateVideo();
          evaluateCrewAwareness();
          if (evt.type === 'tick') playAmbientTalk(evt.session.elapsed);
        }
      }
      if (evt.type === 'stage') {
        renderWorkflow(evt.session.stage);
        renderNextStep(evt.session.stage);
      }
      if (evt.type === 'assessment' || evt.type === 'treatment' || evt.type === 'conversation' || evt.type === 'transport' || evt.type === 'handoff' || evt.type === 'pcr') {
        renderTimeline();
      }
      // Treatment nudges patient physiology immediately; refresh any active monitor
      // channels in the same event turn instead of waiting for the next clock tick.
      if (evt.type === 'treatment' || evt.type === 'monitor') renderMonitorValues();
      if (evt.type === 'conversation') renderChat();
      if (evt.type === 'monitor') renderMonitor();
    });
  }

  async function fetchAiCoachSummary(grade) {
    const box = $('psv2AiCoach');
    if (!box || !grade) return;
    const coachingSession = session;
    box.hidden = false;
    box.innerHTML = '<em>Requesting AI instructor summary…</em>';
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 4000) : null;
    try {
      const res = await fetch('/api/scenario-debrief-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // Existing coach endpoint recognizes asthma; V2 grade remains authoritative.
          scenarioId: 'asthma',
          score: grade.percent,
          label: grade.percent >= 80 ? 'Strong' : grade.percent >= 60 ? 'Developing' : 'Needs work',
          categoryScores: {
            clinical: Math.round(((grade.domains.primary?.percent || 0) + (grade.domains.exam?.percent || 0)) / 2),
            treatment: grade.domains.treatment?.percent || 0,
            communication: grade.domains.communication?.percent || 0
          },
          phaseRatings: Object.entries(grade.domains).slice(0, 8).map(([id, d]) => ({
            id: id === 'primary' ? 'primary' : id === 'treatment' ? 'treatment' : id === 'reassessment' ? 'reassessment' : id === 'transport' ? 'impression' : id === 'documentation' ? 'handoff' : 'focused',
            label: d.label,
            score: d.percent,
            rating: d.percent >= 80 ? 'strong' : d.percent >= 50 ? 'partial' : 'weak',
            detail: (d.notes || []).slice(0, 2).join('; ')
          })),
          strengths: grade.strengths || [],
          opportunities: grade.opportunities || [],
          criticalErrors: (grade.missedCritical || []).map(m => m.label),
          priorities: (grade.missedCritical || []).slice(0, 3).map(m => ({
            level: 'high',
            title: m.label,
            detail: m.why || ''
          }))
        }),
        signal: controller?.signal
      });
      if (!res.ok) throw new Error('coach unavailable');
      const data = await res.json();
      if (session !== coachingSession) return;
      const coaching = data?.coaching;
      if (!coaching) {
        box.innerHTML = '<strong>AI coach</strong><br>Local debrief questions are ready. Deterministic grade is unchanged.';
        return;
      }
      box.innerHTML = `
        <strong>${escapeHtml(coaching.headline || 'Instructor summary')}</strong>
        <p style="margin:6px 0 0">${escapeHtml(coaching.summary || '')}</p>
        <p style="margin:8px 0 0"><em>Priority:</em> ${escapeHtml(coaching.priorityAction || '')}</p>
        <p style="margin:6px 0 0;color:var(--psv2-muted)">Grade unchanged at ${grade.percent}%.</p>
      `;
    } catch (_) {
      if (session !== coachingSession) return;
      box.innerHTML = '<strong>AI coach</strong><br>Continuing with local instructor questions. Deterministic grade is unchanged.';
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function renderPcrFeedback(submitted, coaching) {
    const box = $('psv2PcrResult');
    const discrepancies = submitted.comparison.discrepancies;
    box.hidden = false;
    box.innerHTML = discrepancies.length
      ? '<strong>PCR submitted. Check these items:</strong><ul>' + discrepancies.map(d => '<li>' + escapeHtml(d) + '</li>').join('') + '</ul>'
      : '<strong>PCR submitted.</strong> No major discrepancies detected against the timeline.';
    if (coaching) box.innerHTML += '<br><br><strong>Documentation feedback</strong><br>' + escapeHtml(coaching);
  }

  function wireEvents() {
    $('psv2OpenCrewTasks').addEventListener('click', () => {
      openTab('crew', { reveal: true });
      $('psv2BackToTalk').focus({ preventScroll: true });
    });
    $('psv2BackToTalk').addEventListener('click', () => {
      openTab('talk', { reveal: true });
      $('psv2ChatLog').focus({ preventScroll: true });
    });
    $('psv2TalkJump').addEventListener('click', () => {
      renderChat(true);
      saveProgress();
      $('psv2ChatLog').focus({ preventScroll: true });
    });
    $('psv2ChatLog').addEventListener('scroll', () => {
      if ($('psv2TalkJump').hidden) return;
      const previousSeen = talkSeenCount;
      renderChat();
      if (previousSeen !== talkSeenCount) saveProgress();
    }, { passive: true });

    $('psv2RoleCards').addEventListener('click', (e) => {
      const btn=e.target.closest('[data-role]'); if(btn) selectRole(btn.dataset.role);
    });
    $('psv2CrewSend').addEventListener('click', recordCrewCommunication);
    $('psv2AssignTask').addEventListener('click', assignSimulatedCrewTask);
    $('psv2SkillCancel').addEventListener('click', closeSkillSimulator);
    $('psv2CuffPressure').addEventListener('input', updateBpCue);
    $('psv2BpMarkSystolic').addEventListener('click', () => markBp('systolic'));
    $('psv2BpMarkDiastolic').addEventListener('click', () => markBp('diastolic'));
    $('psv2BpSubmit').addEventListener('click', submitBp);
    $('psv2PulseStart').addEventListener('click', startPulseCount);
    $('psv2PulseTap').addEventListener('click', () => { pulseCount += 1; $('psv2PulseStatus').textContent = pulseRemaining + ' seconds remaining · ' + pulseCount + ' beats counted'; });
    $('psv2PulseSubmit').addEventListener('click', submitPulse);
    $('psv2FireActions').addEventListener('click', (e) => {
      const btn=e.target.closest('[data-fire-action]'); if(btn) performFireAction(btn.dataset.fireAction);
    });
    $('psv2GenericSkillChoices').addEventListener('click', (e) => {
      const btn=e.target.closest('[data-generic-step]'); if(btn) doGenericSkillStep(Number(btn.dataset.genericStep));
    });
    $('psv2ResumeSaved').addEventListener('click', () => {
      const saved = savedProgress();
      if (saved) resumeProgress(saved);
      else showSavedChoice(null);
    });
    $('psv2StartBtn').addEventListener('click', () => {
      if (savedProgress() && !confirm('Start over? This replaces the saved scenario in this browser.')) return;
      if (savedProgress()) clearProgress();
      beginCallFlow();
    });

    $('psv2AdvanceArrival').addEventListener('click', advanceArrival);
    $('psv2PauseBtn').addEventListener('click', () => {
      if (!session) return;
      if (session.paused) {
        session.resume();
        $('psv2PauseBtn').textContent = 'Pause';
      } else {
        session.pause();
        $('psv2PauseBtn').textContent = 'Resume';
      }
    });

    $('psv2RestartBtn').addEventListener('click', () => {
      if (!confirm('Restart scenario with a completely clean session?')) return;
      clearProgress();
      beginCallFlow();
    });

    $('psv2EndBtn').addEventListener('click', () => {
      if (!session || (!session.pcr.getSubmitted() && !confirm('End the call before completing the report? You can still review your performance.'))) return;
      finishCall();
    });
    $('psv2OpenPcr').addEventListener('click', () => openTab('pcr', { reveal: true }));
    $('psv2FinishCall').addEventListener('click', finishCall);

    $('psv2Workflow').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-stage]');
      if (!btn || !session) return;
      // Soft navigation — does not force rigid wizard, but records stage intent
      session.setStage(btn.dataset.stage);
      refreshAll();
    });

    document.querySelectorAll('#psv2ToolTabs button').forEach(btn => {
      btn.addEventListener('click', () => openTab(btn.dataset.tab));
    });

    $('psv2ActionBar').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn || !session) return;
      openTab(btn.dataset.action, { reveal: true });
    });

    $('psv2NextStepAction').addEventListener('click', (e) => {
      const panel = e.currentTarget.dataset.guideTarget;
      if (panel) openTab(panel, { reveal: true });
    });

    $('psv2Video').addEventListener('error', () => {
      videoFailed = true;
      $('psv2VideoFallback').hidden = false;
    });

    async function maybeAiPatientPhrasing(responseSession, text, local) {
      if (!local?.matchedFact || local.factValue == null || (local.matchedFacts?.length || 0) > 1) return null;
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 1800) : null;
      try {
        const res = await fetch('/api/patient-simulator-v2-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            scenarioId: 'adult-asthma',
            question: text,
            factKey: local.matchedFact,
            factValue: local.factValue,
            allowedReplyFallback: local.reply,
            clinicalSpeech: responseSession.patient.snapshotClinical().speech
          }),
          signal: controller?.signal
        });
        if (!res.ok) return null;
        const data = await res.json();
        if (data?.reply && data.source === 'ai') {
          if (session !== responseSession) return null;
          const safe = responseSession.conversation.sanitizeAiReply(data.reply, [local.matchedFact]);
          if (safe) return { factKey: local.matchedFact, reply: safe };
        }
      } catch (_) {
        /* offline / timeout / no AI — local engine is authoritative */
      } finally {
        if (timer) clearTimeout(timer);
      }
      return null;
    }

    $('psv2SceneTargets').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-scene-target]');
      if (!btn || !session) return;
      renderScene(btn.dataset.sceneTarget);
    });

    $('psv2SceneClues').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-scene-clue]');
      if (!btn || !session) return;
      const clue = session.scenario.sceneExperience.clues.find(item => item.id === btn.dataset.sceneClue);
      if (!clue) return;
      $('psv2SceneFinding').textContent = clue.finding;
      recordSceneEvent('Scene observation: ' + clue.label, clue.finding, { clueId: clue.id, target: clue.target });
    });

    $('psv2ContactForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!session || careComplete || scenarioEnded) return;
      const input = $('psv2ContactInput');
      const question = input.value.trim().slice(0, 500);
      const recipient = activeSceneTarget;
      if (!question || !session.scenario.sceneExperience.contacts[recipient]) return;
      const answer = recordTalkExchange(recipient, question, { scene: true });
      const log = $('psv2ContactLog');
      log.insertAdjacentHTML('beforeend', '<div class="psv2-msg learner"><span class="who">You</span>' + escapeHtml(question) + '</div><div class="psv2-msg patient"><span class="who">' + escapeHtml(talkName(recipient)) + '</span>' + escapeHtml(answer) + '</div>');
      input.value = '';
    });

    document.querySelectorAll('[data-talk-recipient]').forEach(form => form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!session || careComplete || scenarioEnded) return;
      const input = form.elements.message;
      const text = input.value.trim().slice(0, 500);
      const recipient = form.dataset.talkRecipient;
      if (!text || !Object.hasOwn(TALK_NAMES, recipient)) return;
      input.value = '';
      if (recipient !== 'patient') {
        recordTalkExchange(recipient, text);
        return;
      }

      // Keep the authoritative history and any scoring in the existing patient engine.
      const responseSession = session;
      const local = responseSession.talkToPatient(text);
      const event = responseSession.timeline.list().at(-1);
      renderChat(true);
      renderTimeline();
      refreshAll();
      saveProgress();

      // Optional phrasing may only update the specific patient bubble it belongs to.
      maybeAiPatientPhrasing(responseSession, text, local).then(phrased => {
        if (!phrased || session !== responseSession || !event?.id) return;
        const bubble = [...$('psv2ChatLog').querySelectorAll('[data-speaker="patient"][data-direction="in"]')]
          .find(el => el.dataset.event === event.id);
        if (bubble) bubble.querySelector('.psv2-message-text').textContent = phrased.reply;
      });
    }));

    $('psv2AssessGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-assess]');
      if (!btn || !session) return;
      const id = btn.dataset.assess;
      const options = {};
      if (reassessMode) {
        options.reassessment = true;
        options.isReassessment = true;
      }
      if (id === 'lung_sounds') {
        options.location = 'bilateral posterior';
      }
      const result = session.performAssessment(id, options);
      const comparison = renderAssessmentComparison().get(id);
      if (session.stage === 'Reassessment') $('psv2AssessmentComparison').open = true;
      const box = $('psv2AssessFinding');
      box.hidden = false;
      box.innerHTML = comparison?.latest
        ? `<strong>${escapeHtml(btn.textContent)}</strong><div class="psv2-observation-pair">
          <div><b>First check</b>${observationCell(comparison.first, 'Not checked')}</div>
          <div><b>Latest recheck</b>${observationCell(comparison.latest, 'Not reassessed')}</div>
        </div>`
        : `<strong>${escapeHtml(btn.textContent)}</strong><br>${escapeHtml(result.finding)}`;
      if (result.audio) {
        try {
          const audio = new Audio(result.audio);
          audio.volume = 0.7;
          audio.play().catch(() => {});
        } catch (_) { /* ignore */ }
      }
      renderTimeline();
      refreshAll();
      box.scrollIntoView({ block: 'nearest' });
    });

    $('psv2ShowMonitor').addEventListener('click', () => document.querySelector('.psv2-compact-monitor').scrollIntoView({ block: 'start' }));
    const setReassessment = (active) => {
      reassessMode = active;
      $('psv2ReassessBtn').setAttribute('aria-pressed', String(active));
      $('psv2WorkspaceTitle').textContent = active ? 'Reassessment' : 'Assessment';
      if (active) $('psv2AssessmentComparison').open = true;
      $('psv2AssessFinding').hidden = false;
      $('psv2AssessFinding').textContent = active
        ? 'Reassessment on. Select a finding to check it again.'
        : 'Reassessment selection off.';
    };
    $('psv2ReassessBtn').addEventListener('click', () => setReassessment(!reassessMode));
    $('psv2TreatReassess').addEventListener('click', () => {
      openTab('assess', { reveal: true });
      setReassessment(true);
    });

    document.querySelector('.psv2-monitor-body').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-monitor]');
      if (!btn || !session) return;
      if (btn.dataset.monitor === 'standard') {
        ['hr', 'spo2', 'rr', 'bp'].forEach(channel => {
          if (!session.getMonitorChannels()[channel]) session.enableMonitor(channel);
        });
      } else {
        session.enableMonitor(btn.dataset.monitor);
      }
      renderMonitor();
      renderTimeline();
    });

    $('psv2TreatPanel').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-treat]');
      if (!btn || !session) return;
      const item = session.treatment.findItem(btn.dataset.treat);
      if (!item) return;
      const result = session.administerTreatment({
        id: item.id,
        medication: item.medication || item.name,
        dose: item.defaultDose,
        route: item.defaultRoute,
        device: item.defaultDevice,
        category: item.category || btn.dataset.category
      });
      const note = $('psv2TreatNote');
      note.hidden = false;
      const details = [result.record.dose, result.record.route, result.record.device].filter(Boolean).join(' · ');
      note.textContent = `${result.record.name || result.record.medication} recorded${details ? ' · ' + details : ''}`;
      $('psv2TreatReassess').hidden = practiceMode === 'assessment';
      renderTimeline();
      updateVideo();
      refreshAll();
      note.scrollIntoView({ block: 'nearest' });
    });

    $('psv2TransportAction').addEventListener('change', () => {
      const isTransport = $('psv2TransportAction').value === 'transport';
      $('psv2TransportSubmit').textContent = isTransport ? 'Start transport' : 'Record decision';
      $('psv2TransportPriority').disabled = $('psv2TransportDest').disabled = !isTransport;
    });

    $('psv2TransportSubmit').addEventListener('click', () => {
      if (!session || careComplete || scenarioEnded) return;
      const action = $('psv2TransportAction').value;
      if (transportStarted && action !== 'transport') {
        $('psv2TransportStatus').hidden = false;
        $('psv2TransportStatus').textContent = 'Transport is already in progress. Use Handoff when you are ready to report.';
        return;
      }
      if (!transportStarted) {
        session.decideTransport({
          action,
          priority: action === 'transport' ? $('psv2TransportPriority').value : null,
          destination: action === 'transport' ? $('psv2TransportDest').value : null,
          resources: action === 'als_intercept' ? 'ALS intercept' : action === 'additional_resources' ? 'Additional resources' : null
        });
      }
      transportStarted = action === 'transport';
      refreshAll();
      saveProgress();
      if (transportStarted) openTab('handoff', { reveal: true });
      else {
        $('psv2TransportStatus').hidden = false;
        $('psv2TransportStatus').textContent = action === 'continue_scene'
          ? 'Decision recorded. Continue care and reassess before choosing transport.'
          : 'Request recorded. Continue care; this does not start transport.';
      }
    });

    $('psv2HandoffSubmit').addEventListener('click', async () => {
      if (!session || !transportStarted || careComplete || scenarioEnded) return;
      const report = $('psv2HandoffReport').value.trim();
      const reply = $('psv2HandoffReply');
      reply.hidden = false;
      if (!report) {
        reply.textContent = 'Enter a hospital report before sending.';
        $('psv2HandoffReport').focus();
        return;
      }
      const reportSession = session;
      if (!session.submitHandoff(report)) return;
      careComplete = true;
      session.pause();
      crewTaskTimers.forEach(clearTimeout);
      crewTaskTimers.clear();
      closeSkillSimulator();
      $('psv2PauseBtn').textContent = 'Care complete';
      $('psv2HandoffReport').readOnly = true;
      const audit = auditHandoff(report);
      const localCoach = audit.gaps.length
        ? 'On the next report, add ' + audit.gaps.slice(0, 2).join(' and ') + '.'
        : 'The expected handoff elements were present.';
      const localReceiving = 'Report received. You can now complete your patient care report.';
      const showReply = (receiving, coaching) => {
        reply.innerHTML = '<strong>Receiving</strong><br>' + escapeHtml(receiving)
          + '<br><br><strong>Report feedback</strong><br>' + escapeHtml(coaching);
      };
      handoffFeedback = localCoach;
      showReply(localReceiving, localCoach);
      refreshAll();
      saveProgress();
      const coaching = await fetchAiLanguageCoach('handoff', audit.strengths, audit.gaps);
      if (session === reportSession && !scenarioEnded && coaching) {
        handoffFeedback = coaching;
        showReply(localReceiving, coaching);
        saveProgress();
      }
    });

    $('psv2OcrIngest').addEventListener('click', () => {
      if (!session) return;
      const raw = $('psv2OcrInput').value;
      session.pcr.ingestOcrRaw(raw, { source: 'manual_paste' });
      $('psv2PcrResult').hidden = false;
      $('psv2PcrResult').textContent = 'OCR draft loaded. Confirm/correct the text before it can affect grading.';
    });

    $('psv2OcrConfirm').addEventListener('click', () => {
      if (!session) return;
      try {
        if (!session.pcr.getOcrPending()) {
          session.pcr.ingestOcrRaw($('psv2OcrInput').value, { source: 'manual_paste' });
        }
        session.pcr.confirmExtractedText($('psv2OcrInput').value, { narrative: $('psv2OcrInput').value });
        renderPcrFields();
        $('psv2PcrResult').hidden = false;
        $('psv2PcrResult').textContent = 'OCR text confirmed by learner. Documentation can now be graded against the timeline.';
      } catch (err) {
        $('psv2PcrResult').hidden = false;
        $('psv2PcrResult').textContent = err.message || 'Confirm failed.';
      }
    });

    $('psv2PcrSubmit').addEventListener('click', async () => {
      if (!session || !careComplete || scenarioEnded) return;
      const fields = collectPcrFromForm();
      const box = $('psv2PcrResult');
      box.hidden = false;
      if (!fields.narrative.trim()) {
        box.textContent = 'Enter a narrative before submitting the patient care report.';
        $('pcr_narrative').focus();
        return;
      }
      const submitSession = session;
      const request = ++pcrRequest;
      const submitted = session.submitPcr(fields);
      if (!submitted) return;
      pcrCoaching = null;
      renderPcrFeedback(submitted);
      refreshAll();
      saveProgress();
      const comparison = submitted.comparison;
      const coaching = await fetchAiLanguageCoach('documentation', comparison.matches || [], comparison.discrepancies);
      if (session === submitSession && !scenarioEnded && pcrRequest === request && coaching) {
        pcrCoaching = coaching;
        renderPcrFeedback(submitted, coaching);
        saveProgress();
      }
    });

    $('psv2GradePanel').addEventListener('click', (e) => {
      if (e.target.closest('#psv2OpenDecisionReplay')) openTab('debrief', { reveal: true });
    });
    $('psv2ReplaySelect').addEventListener('change', (e) => {
      decisionIndex = Number(e.target.value);
      renderDecisionReplay();
    });
    $('psv2ReplayPrev').addEventListener('click', () => {
      if (decisionIndex > 0) decisionIndex--;
      renderDecisionReplay();
    });
    $('psv2ReplayNext').addEventListener('click', () => {
      if (decisionIndex + 1 < decisionReplay.length) decisionIndex++;
      renderDecisionReplay();
    });

    $('psv2DebriefStart').addEventListener('click', () => {
      if (!session) return;
      if (!session.gradeResult) session.runGrading();
      renderGrade(session.gradeResult);
      activeDebrief = session.startDebrief();
      $('psv2DebriefStart').hidden = true;
      $('psv2DebriefActive').hidden = false;
      const q = activeDebrief.nextQuestion();
      if (q.done) {
        $('psv2DebriefPrompt').textContent = q.summary.message;
      } else {
        $('psv2DebriefPrompt').textContent = q.question.prompt;
      }
      fetchAiCoachSummary(session.gradeResult);
      refreshAll();
    });

    $('psv2DebriefForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!activeDebrief || !$('psv2DebriefAnswer').value.trim()) return;
      const answer = $('psv2DebriefAnswer').value.trim();
      const result = activeDebrief.evaluateAnswer(answer);
      $('psv2DebriefAnswer').value = '';
      const reply = $('psv2DebriefReply');
      reply.hidden = false;
      reply.innerHTML = `${escapeHtml(result.evaluation.instructorReply)}<br><small style="color:var(--psv2-muted)">Grade unchanged: ${result.evaluation.authoritativePercent}%</small>`;
      if (result.next.done) {
        $('psv2DebriefPrompt').textContent = result.next.summary.message;
        $('psv2DebriefForm').hidden = true;
      } else {
        $('psv2DebriefPrompt').textContent = result.next.question.prompt;
      }
    });
  }

  window.addEventListener('pagehide', saveProgress);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveProgress();
  });

  document.addEventListener('DOMContentLoaded', () => {
    renderRoleSelector();
    renderCallControls();
    wireEvents();
    renderWorkflow('Dispatch');
    // Prebuild empty monitor
    $('psv2Monitor').innerHTML = MONITOR_CHANNELS.map(ch => `
      <div class="psv2-vital">
        <div class="label"><span>${ch.label}</span><span>${ch.unit}</span></div>
        <div class="value off">—</div>
      </div>
    `).join('');

    const saved = savedProgress();
    if (entry.get('resume') === '1' && saved) {
      if (!resumeProgress(saved)) return;
      try {
        const url = new URL(location.href);
        url.searchParams.delete('resume');
        history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
      } catch (_) { /* ignore */ }
      return;
    }
    showSavedChoice(saved);
    if (wantsAutostart() && !saved) {
      beginCallFlow();
      // Clean the autostart flag so refresh/restart does not loop unexpectedly.
      try {
        const url = new URL(location.href);
        url.searchParams.delete('autostart');
        url.searchParams.delete('start');
        history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
      } catch (_) { /* ignore */ }
    }
  });
})();
