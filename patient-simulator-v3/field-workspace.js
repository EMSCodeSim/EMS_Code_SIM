'use strict';
// UI-only field workspace; independent observations reuse existing authored
// exam findings. No new medication, dose, onset curve or clinical threshold.
const fieldModeSelector=byId('fieldMode');
const dock=byId('workspaceDock');
let lastPatientView=null,unseenPatientView=null;
const fieldModeParams=new URLSearchParams(location.search);
fieldModeSelector.value=fieldModeParams.get('mode')==='learning'||(!fieldModeParams.has('mode')&&fieldModeParams.get('training')==='learning')?'learning':'independent';
function fieldMode(){return fieldModeSelector.value;}
function applyFieldMode(change=false){
  if(typeof selectArea==='function'&&byId('action-primary'))selectArea('contact');
  document.body.classList.toggle('independent',fieldMode()==='independent');
  byId('modeDescription').textContent=fieldMode()==='independent'?'Choose your own assessments and decisions, without suggested questions.':'Optional question ideas and guided primary assessment.';
  if(change){const url=new URL(location.href);url.searchParams.set('mode',fieldMode());history.replaceState(null,'',url);}
}
fieldModeSelector.addEventListener('change',()=>applyFieldMode(true));applyFieldMode();
byId('copyCaseLink').onclick=async()=>{
  const url=new URL(location.pathname,location.origin);url.searchParams.set('mode',fieldMode());if(call.reactiveVariant)url.searchParams.set('reactive',call.reactiveVariant);
  try{await navigator.clipboard.writeText(url.href);byId('copyCaseStatus').textContent='Assignment link copied.';}catch{byId('copyCaseStatus').textContent=url.href;}
};
byId('arrive').addEventListener('click',()=>{fieldModeSelector.disabled=true;});
function viewKey(visual){return visual.photo+'|'+(visual.video||'still');}
function syncPatientViewNotice(){
  const active=Boolean(unseenPatientView)&&fieldMode()==='independent'&&!call.finished&&!call.stopped&&!call.bvm&&!byId('scene').hidden&&!byId('careView').hidden;
  const nav=dock.querySelector('[data-workspace=assess]');
  byId('patientViewNotice').hidden=!active;byId('dockView').hidden=!active;nav.dataset.viewChange=String(active);nav.setAttribute('aria-label',active?'Assess, new patient view':'Assess');
}
function trackPatientView(state){
  // Only changes in the actual visible assets can trigger this notice. No
  // hidden vitals, internal fatigue scores, diagnostic labels, or grading.
  if(fieldMode()!=='independent'||call.finished||call.stopped||call.bvm)return;
  const visual=currentFieldVisual(state),key=viewKey(visual),location=call.trip?'cot':'park';
  const changed=lastPatientView&&(lastPatientView.pose!==state.pose||(lastPatientView.location===location&&lastPatientView.key!==key));
  if(changed||unseenPatientView)unseenPatientView=key;
  lastPatientView={key,location,pose:state.pose,at:lastPatientView?.key===key?lastPatientView.at:state.time};syncPatientViewNotice();
}
function acknowledgePatientView(visual,observedAt=call.time){
  if(unseenPatientView&&lastPatientView&&observedAt>=lastPatientView.at&&viewKey(visual||currentFieldVisual(condition(call)))===lastPatientView.key)unseenPatientView=null;
  syncPatientViewNotice();
}
byId('patientTextAlternative').addEventListener('toggle',()=>{if(byId('patientTextAlternative').open)acknowledgePatientView();});
function updateDockStatus(){
  byId('dockClock').textContent='+'+stamp(call.time);
  const arrived=Boolean(call.trip&&call.time>=call.trip.due);
  byId('dockPhase').textContent=arrived?'At hospital':call.trip?'ETA '+stamp(Math.max(0,call.trip.due-call.time)):call.bvm?'Ventilation':'On scene';
  dock.querySelector('[data-workspace=transport] .dock-label').textContent=arrived?'Handoff':'Transport';
  const task=byId('dockTask');
  task.hidden=!call.pending;
  task.textContent=call.pending?'Partner • '+Math.max(0,call.pending.due-call.time)+'s':'';
}
function selectDockWorkspace(target){
  for(const b of dock.querySelectorAll('button[data-workspace]'))b.setAttribute('aria-current',String(b.dataset.workspace===target));
}
function updateWorkspace(){
  updateDockStatus();
  dock.hidden=byId('scene').hidden||call.finished;
  byId('treatmentCheck').hidden=(call.started.oxygen===undefined&&call.started.bronchodilator===undefined)||(fieldMode()==='independent'&&dock.querySelector('[data-area=bag]').getAttribute('aria-pressed')!=='true');
  byId('manage').hidden=false;byId('manage').disabled=Boolean(call.finished||call.stopped||call.bvm);byId('crewResources').disabled=byId('manage').disabled;
  for(const b of dock.querySelectorAll('[data-workspace]'))b.disabled=Boolean(call.bvm||call.stopped||byId('careView').hidden);
  if(typeof syncQuickEquipment==='function')syncQuickEquipment();byId('openTalk').disabled=false;byId('backToPatient').disabled=Boolean(call.bvm||call.stopped||byId('careView').hidden);byId('dockResponse').disabled=byId('backToPatient').disabled;syncPatientViewNotice();if(typeof syncHomeActions==='function')syncHomeActions();
}
byId('jumpToWorkspace').onclick=()=>dock.querySelector('[data-workspace=home]').focus();
for(const button of dock.querySelectorAll('[data-workspace]'))button.onclick=event=>{
  if(call.finished||call.bvm?.inhale)return;
  const target=button.dataset.workspace;
  if(target==='home'){returnToPatientHome();return;}
  if(target==='talk'){byId('openTalk').click();return;}
  if(target==='assess'&&fieldMode()==='independent'){selectArea('contact');openFieldAssessment();return;}
  if(target==='chart'){selectDockWorkspace('chart');byId('chartDetails').open=true;byId('fieldChart').scrollIntoView({block:matchMedia('(max-width:739px)').matches?'start':'nearest'});return;}
  if(target==='transport'){selectArea('crew');selectDockWorkspace('transport');if(call.trip){if(call.time>=call.trip.due)byId('toHandoff').click();else byId('trip').scrollIntoView({block:'start'});}else byId('action-transport').click();return;}
  selectArea(target==='assess'?'contact':target);byId('areaHeading').scrollIntoView({block:matchMedia('(max-width:739px)').matches?'start':'nearest'});
  if(target==='bag'&&(event.detail===0||matchMedia('(min-width:740px)').matches))byId('bagSearch').focus({preventScroll:true});
};
const dockObserver=new MutationObserver(updateWorkspace);dockObserver.observe(byId('scene'),{attributes:true,attributeFilter:['hidden']});dockObserver.observe(byId('careView'),{attributes:true,attributeFilter:['hidden']});dockObserver.observe(byId('talkBadge'),{attributes:true,childList:true,subtree:true});
new MutationObserver(updateDockStatus).observe(byId('clock'),{childList:true,characterData:true,subtree:true});
selectDockWorkspace('home');updateWorkspace();
byId('crewResources').onclick=()=>{if(call.finished||call.stopped||call.bvm)return;selectArea('crew');byId('partnerBar').scrollIntoView({block:matchMedia('(max-width:739px)').matches?'start':'nearest'});};
byId('dockResponse').onclick=()=>{if(!call.finished&&!call.stopped&&!call.bvm){stopViewing();byId('responsePanel').scrollIntoView({block:'start'});}};
// Repeatable manual primary assessment. Existing authored cues only; the
// student's own notes are stored locally and are not transmitted to AI.
const fieldParts=[['airway','Airway & breathing','head','airway'],['circulation','Circulation • skin & pulse','limbs','quality']];
const fieldPending=new Map(),fieldDrafts=new Map(),fieldPickDrafts=new Map();
// The same non-answer-key choices are available at every patient state.
// These are the learner's impressions only, not authored clinical findings.
// Both video entry points use the same respiratory findings. No choice
// claims that the video exposes internal airway anatomy or a measured rate.
const respiratoryEffort={key:'effort',title:'Breathing effort',required:true,choices:['Unlabored','Labored / increased effort','Weak / shallow','No spontaneous breathing','Unable to assess effort']};
const respiratoryRhythm={key:'rhythm',title:'Breathing rhythm',required:true,choices:['Regular breathing','Irregular breathing','No spontaneous breaths','Unable to assess rhythm']};
const chestRise={key:'rise',title:'Chest rise (optional)',optional:true,choices:['Equal rise','Unequal rise','Unable to assess']};
const fieldPickGroups={
  airway:[{key:'airway',title:'Airway status',required:true,choices:['Appears patent','Possible compromise','Obstructed','Unable to establish']},respiratoryEffort,respiratoryRhythm,chestRise],
  circulation:[{key:'skin',title:'Skin color',choices:['Usual color / pink','Pale','Blue / gray tint','Flushed','Unable to assess visually']},{key:'pulse',title:'Radial pulse quality',choices:['Palpable — strong','Palpable — weak','Palpable — quality unclear','Not palpable','Unable to assess']}]
};
function fieldRequiredPicks(key,picks){return fieldPickGroups[key].filter(g=>g.required&&!picks.has(g.key));}
function fieldObservationRecorded(event,part){
  return Boolean(event.examId&&(event.fieldFindings?.[part]||event.fieldPart===part));
}
function recordFieldFindings(event,picks,notes){
  if(event.fieldPart==='airway'){
    event.fieldFindings={
      airway:[picks.get('airway'),notes.trim()].filter(Boolean).join(' • '),
      breathing:[picks.get('effort'),picks.get('rhythm'),picks.get('rise')].filter(Boolean).join(' • ')
    };
  }
}
function fieldHasDraft(key){return Boolean(fieldDrafts.get(key)?.trim()||fieldPickDrafts.get(key)?.size);}
function fieldRecordedText(key,picks,notes){
  return [...fieldPickGroups[key].flatMap(group=>picks.has(group.key)?[picks.get(group.key)]:[]),...(notes.trim()?[notes.trim()]:[])].join(' • ');
}
function renderQuickPicks(card,key,picks,onChange){
  const root=item(card,'div','');root.className='quick-finding-picker';item(root,'strong','Choose your findings');
  for(const group of fieldPickGroups[key]){
    const wrap=group.optional?item(root,'details',''):item(root,'div','');wrap.className='quick-group';
    if(group.optional){wrap.open=picks.has(group.key);item(wrap,'summary',group.title);}else item(wrap,'small',group.title);
    const buttons=item(wrap,'div','');buttons.className='quick-picks';buttons.setAttribute('role','group');buttons.setAttribute('aria-label',group.title);
    for(const choice of group.choices){const button=item(buttons,'button',choice);button.type='button';button.dataset.quickPick=group.key;button.setAttribute('aria-label',choice);button.setAttribute('aria-pressed',String(picks.get(group.key)===choice));button.onclick=()=>{
      if(call.finished||call.stopped||call.bvm)return;
      if(picks.get(group.key)===choice)picks.delete(group.key);else picks.set(group.key,choice);
      for(const b of buttons.querySelectorAll('button'))b.setAttribute('aria-pressed',String(picks.get(group.key)===b.textContent));onChange();
    };}
  }
}

let fieldActive=null,fieldMedia=null,fieldMediaTimer,lastAssessmentSave='';
function stopFieldMedia(){clearTimeout(fieldMediaTimer);if(fieldMedia){const v=fieldMedia;fieldMedia=null;v.pause();v.removeAttribute('src');v.load();}}
function currentFieldVisual(state){
  const inAmbulance=Boolean(call.trip);
  const photo=inAmbulance&&state.pose==='initial'?'ambulance.webp':'poses/'+(inAmbulance?'cot':'park')+'-'+state.pose+'.webp';
  // Existing park clips don't portray transport or exhausted/failed breathing.
  // Never reuse a misleading clip for these states: show the matching still.
  const video=!inAmbulance&&!state.exhausted&&!state.failing&&!state.arrest&&!state.supported&&['arrival','improved','worsening'].includes(state.clip)?'/vitals/assets/asthma-'+state.clip+'.mp4':null;
  return {photo,video};
}
function renderObservationMedia(card,event,autoplay){
  const visual=item(card,'div','');visual.className='observation-visual';
  const stage=item(visual,'div','');stage.className='observation-media-stage';
  const photo=item(stage,'img','');photo.src=event.fieldVisual.photo;photo.alt='Simulated patient at the time of this observation';
  const seen=()=>acknowledgePatientView(event.fieldVisual,event.time);
  photo.addEventListener('load',()=>{stage.classList.remove('photo-unavailable');if(!photo.hidden)seen();});
  photo.addEventListener('error',()=>stage.classList.add('photo-unavailable'));
  const fallback=event.fieldPart==='circulation'?null:makeBreathingCue(stage,event);
  const treatment=item(card,'div','');renderTreatmentView(treatment,event.time);
  if(event.fieldVisual.video&&event.fieldPart!=='circulation'){
    const v=item(stage,'video','');v.controls=true;v.muted=true;v.playsInline=true;v.preload='metadata';v.poster=photo.src;v.classList.add('awaiting-frame');v.setAttribute('aria-label','Patient observation video');fieldMedia=v;
    const status=item(visual,'small','');status.setAttribute('role','status');const retry=item(visual,'button','Retry video');retry.type='button';retry.hidden=true;
    const still=item(visual,'button','Use patient still');still.type='button';still.hidden=true;
    let generation=0,session=null;
    const showStill=(message,button='Retry video')=>{
      if(fieldMedia!==v)return;
      generation++;session=null;clearTimeout(fieldMediaTimer);v.pause();v.hidden=true;
      photo.hidden=false;if(fallback)fallback.node.hidden=false;still.hidden=true;retry.hidden=false;retry.textContent=button;status.textContent=message;
      // The animated chart is the current simulated observation. Allow the
      // student to proceed even when the photo itself was unavailable.
      if((photo.complete&&photo.naturalWidth)||fallback)seen();
    };
    const failed=(id,reason)=>{
      if(fieldMedia!==v||generation!==id||!session)return;
      if(!session.revealed&&reason!=='timeout'&&reason!=='NotAllowedError'&&session.index+1<session.sources.length&&performance.now()+150<session.deadline){
        session.index++;attempt(true);return;
      }
      if(reason!=='NotAllowedError')rememberVideoResult(event.fieldVisual.video,false);
      showStill(reason==='NotAllowedError'?'Watch simulated chest movement or tap Play video.':'Video unavailable. Observe the simulated chest movement or use the text alternative.',reason==='NotAllowedError'?'Play video':'Retry video');
    };
    const attempt=reload=>{
      if(fieldMedia!==v||!session)return;
      const id=++generation;clearTimeout(fieldMediaTimer);v.hidden=false;v.classList.add('awaiting-frame');photo.hidden=false;
      if(fallback)fallback.node.hidden=false;retry.hidden=true;still.hidden=true;status.textContent='Observe chest movement while the video loads.';
      v.src=session.sources[session.index]+(reload?'?retry='+Date.now():'');v.load();
      const frame=()=>{
        if(fieldMedia!==v||generation!==id||!session||session.revealed||v.paused||v.readyState<2)return;
        session.revealed=true;rememberVideoResult(v.src,true);
        v.classList.remove('awaiting-frame');photo.hidden=true;if(fallback)fallback.node.hidden=true;still.hidden=false;status.textContent='';clearTimeout(fieldMediaTimer);seen();
      };
      v.onplaying=()=>{clearTimeout(fieldMediaTimer);if(session&&!session.revealed){fieldMediaTimer=setTimeout(()=>failed(id,'timeout'),Math.max(0,session.deadline-performance.now()));if(typeof v.requestVideoFrameCallback==='function')v.requestVideoFrameCallback(frame);}};
      v.ontimeupdate=()=>{if(v.currentTime>0)frame();};
      v.onwaiting=()=>{if(session?.revealed&&!v.paused)fieldMediaTimer=setTimeout(()=>failed(id,'timeout'),VIDEO_START_BUDGET);};
      v.onerror=()=>failed(id,'network');
      fieldMediaTimer=setTimeout(()=>failed(id,'timeout'),Math.max(0,session.deadline-performance.now()));
      v.play().catch(e=>failed(id,e?.name));
    };
    function start(reload){
      if(!reload&&videoWasBlocked(event.fieldVisual.video)){
        showStill('Video unavailable. Observe the simulated chest movement or use the text alternative.');return;
      }
      if(!autoplay&&!reload){showStill('Current patient still with simulated chest movement. Choose Play video for footage.','Play video');return;}
      session={sources:videoSources(event.fieldVisual.video,v),index:0,revealed:false,deadline:performance.now()+VIDEO_START_BUDGET};
      attempt(reload);
    }
    retry.onclick=()=>start(true);still.onclick=()=>showStill('Current patient still with simulated chest movement. Choose Play video for footage.','Play video');start(false);
  }else {if(event.fieldPart!=='circulation')item(visual,'small','Current patient still with simulated chest movement for this phase. Use other assessment tools for findings the image cannot establish.');if((photo.complete&&photo.naturalWidth)||fallback)seen();}
  const alt=item(visual,'details','');item(alt,'summary','Text alternative (if visual observation is unavailable)');item(alt,'p',event.fieldVisualText);alt.addEventListener('toggle',()=>{if(alt.open)seen();});
}
function renderFieldVitals(zone){
  const strip=item(zone,'div','');strip.className='assessment-vitals';strip.setAttribute('aria-label','Latest recorded vitals');
  const measurements=observedFindings(call.events);
  for(const [key,label] of [['rr','RR'],['pulse','Pulse'],['spo2','SpO₂'],['bp','BP']]){
    const latest=measurements.filter(row=>row.key===key).at(-1);
    const cell=item(strip,'div','');cell.dataset.vital=key;
    item(cell,'small',label);
    const value=latest?.value;
    // Compact only existing chart text; never expose a model value.
    const compact=key==='rr'&&value?value.match(/\d+\s*\/min/)?.[0]||value:value;
    item(cell,'strong',compact||'—');
    item(cell,'small',latest?stamp(latest.time)+' • '+latest.source:'Not recorded');
    if(value)cell.title=value;
  }
}
function returnToFieldAssessment(target){
  const parent=byId('fieldAssessment'),scroll=parent.querySelector('.field-content')?.scrollTop||0;
  const launch=document.activeElement?.dataset.assessmentLaunch;
  stopFieldMedia();
  target.addEventListener('close',()=>{
    if(!parent.open||call.finished||call.stopped||call.bvm)return;
    renderFieldObservations();
    const content=parent.querySelector('.field-content');if(content)content.scrollTop=scroll;
    if(launch)[...parent.querySelectorAll('[data-assessment-launch]')].find(b=>b.dataset.assessmentLaunch===launch)?.focus({preventScroll:true});
  },{once:true});
}
function openMeasurement(key){
  if(byId('action-'+key).disabled)return;
  if(key==='radial')byId('pulseDialog').showModal();else examine(key);
}
function renderBreathingTools(zone){
  const measure=item(zone,'div','');measure.className='context-measure';measure.setAttribute('role','group');measure.setAttribute('aria-label','Breathing assessment tools');
  const count=item(measure,'button','Count respirations');count.type='button';count.dataset.assessmentLaunch='respirations';count.onclick=()=>{
    const target=byId('physical');returnToFieldAssessment(target);
    byId('openExam').click();target.querySelector('[data-zone=chest]').click();byId('examButtons').querySelector('[data-exam=respirations]').click();
  };
  const lungs=item(measure,'button','Listen to lungs');lungs.type='button';lungs.dataset.assessmentLaunch='lungs';lungs.disabled=byId('action-lungs').disabled;if(lungs.disabled)item(lungs,'small','Partner working — wait or cancel');lungs.onclick=()=>{
    if(lungs.disabled)return;returnToFieldAssessment(byId('instrument'));openMeasurement('lungs');
  };
}
function renderCirculationTools(card){
  const tools=item(card,'div','');tools.className='circulation-tools';tools.setAttribute('role','group');tools.setAttribute('aria-label','Circulation assessment tools');
  item(tools,'strong','Additional assessments');
  const options=[
    ['Capillary refill','limbs','refill'],['Manual blood pressure','limbs','bp'],
    ['Count radial pulse','limbs','radial'],['Pulse oximeter','limbs','monitor'],
    ['Feel skin temperature','skin','temperature'],['Check skin moisture','skin','moisture']
  ];
  for(const [label,region,id] of options){
    const button=item(tools,'button',label);button.type='button';button.dataset.assessmentLaunch=id;const action=byId('action-'+id);
    button.disabled=Boolean(action?.disabled);
    if(button.disabled)item(button,'small','Partner working — wait or cancel');
    button.onclick=()=>{
      if(call.finished||call.stopped||call.bvm||button.disabled)return;
      // Reuse the existing instrument and exam controllers; no extra time
      // or evidence is recorded merely for opening or closing a tool.
      const target=action?byId(id==='radial'?'pulseDialog':'instrument'):byId('physical');
      returnToFieldAssessment(target);
      if(action){openMeasurement(id);}
      else{byId('openExam').click();target.querySelector('[data-zone='+region+']').click();byId('examButtons').querySelector('[data-exam='+id+']').click();}
    };
  }
}
function assessmentShortcut(zone,label,id,region=null,description=''){
  const button=item(zone,'button',label);button.type='button';button.dataset.assessmentLaunch=id;
  if(description)item(button,'small',description);
  // The same chart supports every route, including partner measurements.
  // Show the acquisition time/source so the learner can decide whether a
  // new assessment is needed without reopening a completed tool.
  const keys=({respirations:['rr'],radial:['pulse'],monitor:['spo2'],eyeLeft:['eyeLeft','eyeRight'],mental:['mental-responsiveness']})[id]||[id];
  const last=observedFindings(call.events).filter(r=>keys.includes(r.key)).at(-1);
  if(last){const recorded=item(button,'small','Recorded +'+stamp(last.time)+' · '+last.source);recorded.className='assessment-tool-recorded';recorded.id='assessment-recorded-'+id;button.setAttribute('aria-label',description?label+' '+description:label);button.setAttribute('aria-describedby',recorded.id);}
  const action=byId('action-'+id);
  button.disabled=Boolean(action?.disabled);
  if(button.disabled)item(button,'small','Partner working — wait or cancel');
  button.onclick=()=>{
    if(call.finished||call.stopped||call.bvm||button.disabled)return;
    if(id==='mental'||id==='stroke'){
      returnToFieldAssessment(byId('focusAssessment'));byId('openFocusedAssessment').click();byId(id==='mental'?'showMentalExam':'showStrokeExam').click();
    }else if(action){
      returnToFieldAssessment(byId(id==='radial'?'pulseDialog':'instrument'));openMeasurement(id);
    }else if(region){
      const target=byId('physical');returnToFieldAssessment(target);byId('openExam').click();target.querySelector('[data-zone='+region+']').click();byId('examButtons').querySelector('[data-exam='+id+']').click();
    }
  };
}
function renderAssessmentOverview(content){
  const overview=item(content,'div','');overview.className='assessment-overview';
  if(lastAssessmentSave){const status=item(overview,'div',lastAssessmentSave);status.className='assessment-saved';status.setAttribute('role','status');}
  item(overview,'h3','Assessment tools');
  item(overview,'p','Only the findings you record populate the chart.');
  const group=(title)=>{const section=item(overview,'section','');section.className='assessment-tool-group';item(section,'h3',title);const grid=item(section,'div','');grid.className='assessment-tool-grid';return grid;};
  const history=group('Patient history');
  for(const [mode,label] of [['sample','SAMPLE'],['opqrst','OPQRST'],['stroke','Symptom timeline']]){
    const button=item(history,'button',label);button.type='button';button.dataset.assessmentLaunch='history-'+mode;
    if(mode!=='stroke'){item(button,'small',typeof worksheetCountLabel==='function'?worksheetCountLabel(mode):'0/6 recorded').dataset.worksheetCount=mode;}
    button.onclick=()=>{
      if(call.finished||call.stopped||call.bvm)return;
      returnToFieldAssessment(byId('interview'));openFocusedHistory(mode);
    };
  }
  const vitals=group('Vital signs');
  for(const [label,id,region] of [['Count respirations','respirations','chest'],['Count radial pulse','radial','limbs'],['Manual blood pressure','bp','limbs'],['Pulse oximeter','monitor','limbs'],['Capnography','capno'],['Temperature','bodytemp'],['Blood glucose','glucose']])assessmentShortcut(vitals,label,id,region);
  const exam=group('Hands-on checks');
  for(const [label,id,region] of [['Listen to lungs','lungs','chest'],['Capillary refill','refill','limbs'],['Pupils / penlight','eyeLeft','head'],['Feel skin temperature','temperature','skin'],['Check skin moisture','moisture','skin']])assessmentShortcut(exam,label,id,region);
  const focused=group('Focused exams');
  assessmentShortcut(focused,'Mental status','mental',null,'Responsiveness / orientation');
  assessmentShortcut(focused,'Stroke screen','stroke',null,'Face · arms · speech');

}
function renderFieldObservations(autoplay=false){
  stopFieldMedia();const zone=byId('fieldObservationRows');zone.replaceChildren();
  byId('assessmentClock').textContent='+'+stamp(call.time);byId('assessmentOverview').hidden=!fieldActive;
  const choices=item(zone,'div','');choices.className='field-choices';choices.setAttribute('role','group');choices.setAttribute('aria-label','Assessment actions');
  for(const [key,title,region,exam] of fieldParts){
    const btn=item(choices,'button',key==='circulation'?'Circulation':'Airway & breathing');btn.type='button';btn.dataset.fieldPart=key;btn.setAttribute('aria-pressed',String(fieldActive===key));
    const prior=call.events.filter(e=>fieldObservationRecorded(e,key)).at(-1);btn.dataset.recorded=String(Boolean(prior));item(btn,'small',fieldPending.has(key)?(fieldActive===key?'Observing':'Resume draft'):prior?'Recorded '+stamp(prior.documentedAt??prior.time)+' · repeat':key==='airway'?'Watch patient • +5s':'Inspect skin & pulse • +5s');
    btn.onclick=()=>{
      if(call.finished||call.stopped||call.bvm)return;
      fieldActive=key;
      if(!fieldPending.has(key)){
        if(!advance(call,call.time+5)){fieldActive=null;return;}
        const state=condition(call),def=examRegions[region].find(d=>d[0]===exam);
        const circulation=key==='circulation';
        const skinColor=circulation?examRegions.skin.find(d=>d[0]==='color')[2](state):null;
        const e={...state,time:call.time,fieldPart:key,sceneLabel:title,fieldCue:circulation?skinColor+' '+def[2](state):state.appearance};
        e.fieldVisual=currentFieldVisual(state);e.fieldVisualText=circulation?skinColor:state.appearance;
        if(circulation)e.fieldPulseCue=def[2](state);
        call.events.push(e);fieldPending.set(key,e);show(e,title+' • Observation available; document your own findings.');
      }
      renderFieldObservations(true);
    };
  }
  renderFieldVitals(zone);
  const pending=fieldPending.get(fieldActive);
  if(pending?.fieldPart==='airway')renderBreathingTools(zone);
  if(pending?.fieldPart==='circulation')renderCirculationTools(zone);
  const content=item(zone,'div','');content.className='field-content';
  if(pending){
    const title=fieldParts.find(([k])=>k===fieldActive)[1],card=item(content,'article','');card.className='field-active';card.dataset.observationPart=fieldActive;item(card,'h3',(fieldActive==='airway'?'Airway & breathing':title)+' • '+stamp(pending.time));
    const visualCol=item(card,'div','');visualCol.className='field-visual-col';
    const entryCol=item(card,'div','');entryCol.className='field-entry-col';
    if(matchMedia('(max-width:739px)').matches){const jump=item(card.querySelector('h3'),'button','Findings ↓');jump.type='button';jump.className='findings-jump';jump.onclick=()=>{entryCol.scrollIntoView({block:'start'});entryCol.querySelector('button')?.focus({preventScroll:true});};}
    if(pending.fieldVisual){
      renderObservationMedia(visualCol,pending,autoplay);
      if(pending.fieldPart==='circulation'){item(visualCol,'p','Radial palpation: '+pending.fieldPulseCue).className='evidence-cue';}
      else item(visualCol,'small','Use Talk or direct examination for findings visual observation cannot establish.');
      if(lastPatientView&&(pending.time<lastPatientView.at||viewKey(pending.fieldVisual)!==lastPatientView.key)){
        const refresh=item(visualCol,'button','Observe current patient • +5s');refresh.type='button';refresh.onclick=()=>{if(call.finished||call.stopped||call.bvm)return;if(fieldHasDraft(pending.fieldPart)&&!confirm('Start a fresh observation? Unsaved choices and notes will be cleared.'))return;fieldPending.delete(pending.fieldPart);fieldDrafts.delete(pending.fieldPart);fieldPickDrafts.delete(pending.fieldPart);zone.querySelector('[data-field-part='+pending.fieldPart+']').click();};
      }
    }
    else item(visualCol,'p',pending.fieldCue).className='evidence-cue'; // palpation cannot be seen in a video
    const picks=fieldPickDrafts.get(pending.fieldPart)||new Map();fieldPickDrafts.set(pending.fieldPart,picks);
    // No choice is selected by the simulator. Changing a choice does not
    // advance time, grade the learner, or add a chart finding until Record.
    let validate=()=>{};renderQuickPicks(entryCol,pending.fieldPart,picks,()=>validate());
    const noteEntry=item(entryCol,'details','');noteEntry.className='field-note-entry';noteEntry.open=Boolean(fieldDrafts.get(fieldActive));item(noteEntry,'summary','Add optional note');
    const label=item(noteEntry,'label','Your finding (optional detail)');const input=item(label,'textarea','');input.maxLength=240;input.placeholder='Optional detail';input.setAttribute('aria-label',title+' finding');input.value=fieldDrafts.get(fieldActive)||'';
    const saveBar=item(zone,'div','');saveBar.className='field-savebar';
    const saveActions=item(saveBar,'div','');saveActions.className='field-record-actions';const save=item(saveActions,'button','Record finding');save.type='button';save.className='primary record-quick-finding';const saveReturn=item(saveActions,'button','Record & return to care');saveReturn.type='button';saveReturn.className='record-quick-finding';
    const chosen=item(saveBar,'small','');chosen.className='quick-selection-status';chosen.setAttribute('role','status');
    validate=()=>{fieldDrafts.set(pending.fieldPart,input.value);const missing=fieldRequiredPicks(pending.fieldPart,picks);save.disabled=Boolean(missing.length)||!fieldRecordedText(pending.fieldPart,picks,input.value)||identifyingText(input.value);saveReturn.disabled=save.disabled;chosen.textContent=missing.length?(missing.length===1?'Select '+missing[0].title.toLowerCase():'Select '+missing.length+' more findings'):picks.size?picks.size+' '+(picks.size===1?'choice selected':'choices selected'):'No quick picks selected';};input.oninput=validate;validate();
    const commitFinding=returnToCare=>{const finding=fieldRecordedText(pending.fieldPart,picks,input.value);if(call.finished||call.stopped||call.bvm||!finding||fieldRequiredPicks(pending.fieldPart,picks).length||identifyingText(input.value)||fieldPending.get(pending.fieldPart)!==pending)return;pending.examId='field-'+pending.fieldPart;pending.examText=finding;recordFieldFindings(pending,picks,input.value);markFindingDocumented(pending);fieldPending.delete(pending.fieldPart);fieldDrafts.delete(pending.fieldPart);fieldPickDrafts.delete(pending.fieldPart);fieldActive=null;lastAssessmentSave='Last visual observation: Recorded '+(pending.fieldPart==='airway'?'airway + breathing':pending.sceneLabel.toLowerCase())+' at '+stamp(pending.documentedAt)+(pending.documentedAt!==pending.time?' (observation '+stamp(pending.time)+')':'')+'.';updateFieldChart();updateResponse();const note=stamp(pending.time)+(pending.documentedAt!==pending.time?' (recorded '+stamp(pending.documentedAt)+')':'')+' • Your '+(pending.fieldPart==='airway'?'airway & breathing':pending.sceneLabel.toLowerCase())+' finding: '+pending.examText;byId('finding').textContent=note;item(byId('notes'),'li',note);renderFieldObservations();if(returnToCare)byId('fieldAssessment').close();};save.onclick=()=>commitFinding(false);saveReturn.onclick=()=>commitFinding(true);
  }else renderAssessmentOverview(content);
  const other=item(pending?content:zone,'div','');other.className='field-more';
  const more=item(other,'button','Physical exam / manual vitals');more.dataset.assessmentLaunch='body-map';more.onclick=()=>{returnToFieldAssessment(byId('physical'));byId('openExam').click();};
  const focused=item(other,'button','Focused assessments');focused.dataset.assessmentLaunch='focused';focused.onclick=()=>{returnToFieldAssessment(byId('focusAssessment'));byId('openFocusedAssessment').click();};
  const saved=call.events.filter(e=>e.fieldPart&&e.examId);if(saved.length){const summary=item(content,'details','');summary.className='recorded-summary';item(summary,'summary','Your recorded observations ('+saved.length+')');for(const e of saved)item(summary,'p',documentedFindingTime(e)+' • '+e.sceneLabel+': '+e.examText);}
}
function openFieldAssessment(){if(call.finished||call.stopped||call.bvm)return;stopViewing();renderFieldObservations();if(!byId('fieldAssessment').open)byId('fieldAssessment').showModal();}
byId('assessmentOverview').onclick=()=>{fieldActive=null;renderFieldObservations();};
byId('closeFieldAssessment').onclick=()=>byId('fieldAssessment').close();
byId('fieldAssessment').addEventListener('close',stopFieldMedia);
for(const key of ['primary','reassess']){const b=byId('action-'+key),original=b.onclick;b.onclick=()=>fieldMode()==='independent'?openFieldAssessment():original();}
// Only verify already-started equipment. The fictional model's actual
// disconnected-tubing repair remains available; no speculative repeat-dose logic.
byId('treatmentCheck').onclick=()=>{
  if(call.finished||call.stopped||call.bvm)return;
  if(!byId('equipmentWarning').hidden){byId('equipmentWarning').scrollIntoView({block:'nearest'});return;}
  const zone=byId('activeEquipment');zone.replaceChildren();
  for(const key of ['oxygen','bronchodilator']){const e=call.events.filter(e=>e.key===key&&e.plan).at(-1);if(e)item(zone,'p',stamp(e.time)+' • '+e.plan.label);}
  if(!zone.childElementCount)item(zone,'p','No device details recorded.');
  byId('verifyEquipment').checked=false;byId('equipmentReviewDialog').showModal();
};
byId('cancelEquipmentReview').onclick=()=>byId('equipmentReviewDialog').close();
byId('equipmentReviewForm').onsubmit=event=>{
  event.preventDefault();if(call.finished||call.stopped||call.bvm||!byId('verifyEquipment').checked||!byId('equipmentReviewDialog').open)return;
  byId('equipmentReviewDialog').close();if(!advance(call,call.time+5))return;
  const e={...condition(call),time:call.time,sceneLabel:'Reviewed active equipment',equipmentReview:true};call.events.push(e);
  show(e,'Equipment review recorded. Reassess the patient and verify device settings under the simulation protocol. No new treatment administered.');
};
function completedIndependentSurvey(events,after=-1){
  if(fieldMode()!=='independent')return null;
  // Keep the three clinical evidence requirements independent of the two UI controls.
  const observations=['airway','breathing','circulation'].map(key=>events.find(e=>fieldObservationRecorded(e,key)&&e.time>after));
  return observations.every(Boolean)?observations.reduce((latest,e)=>e.time>latest.time?e:latest):null;
}
function renderFieldModeReview(){
  const zone=byId('fieldModeRows');zone.replaceChildren();const ev=call.events.filter(e=>e.fieldPart||e.equipmentReview);
  byId('fieldModeReview').hidden=false;item(zone,'p','Mode: '+(fieldMode()==='independent'?'Independent field assessment':'Learning'));
  for(const [key,title] of fieldParts){
    if(fieldMode()!=='independent')continue;
    // One combined observation, separate airway and breathing chart evidence.
    // Legacy breathing-only events remain readable in the combined section.
    const group=ev.filter(e=>e.fieldPart===key||(key==='airway'&&e.fieldPart==='breathing'));
    const card=item(zone,'article','');card.dataset.reviewPart=key;
    item(card,'h3',title);
    if(!group.length)item(card,'p','Not observed.');
    for(const e of group){
      item(card,'p',stamp(e.time)+' • Simulated reference (may include findings not visible in footage): '+e.fieldCue);
      const time=Number.isFinite(e.documentedAt)&&e.documentedAt!==e.time?' (recorded '+stamp(e.documentedAt)+')':'';
      if(key==='airway'&&e.fieldFindings){
        item(card,'p','Learner record'+time+' · Airway: '+(e.fieldFindings.airway||'Not recorded'));
        item(card,'p','Breathing: '+(e.fieldFindings.breathing||'Not recorded'));
      }else item(card,'p','Learner record'+time+': '+(e.fieldFindings?.[key]||e.examText||'Not recorded'));
    }
  }
  for(const e of ev.filter(e=>e.equipmentReview))item(zone,'p',stamp(e.time)+' • Active equipment reviewed; no additional treatment administered.');
  renderQualityRubric();
}
function renderQualityRubric(){
  const target=byId('qualityRubric');target.replaceChildren();item(target,'h3','Instructor judgment (local, optional)');item(target,'p','Review the student’s sequence, documented findings and response. No automatic threshold or certification.');
  const e=call.events, first=key=>e.find(x=>x.key===key), at=x=>x?stamp(x.time):'Not recorded';
  const firstSurvey=first('primary')||completedIndependentSurvey(e);
  const recorded=observedFindings(e),after=Math.max(call.started.oxygen??-1,call.started.bronchodilator??-1),response=after>=0?responseEvidence(e,after):null; const repeat=response?[...new Set([...response.breathing,...response.vitals].map(r=>r.time))]:[];if(response?.full&&!repeat.includes(response.full.time))repeat.push(response.full.time);
  const domains=[
    ['Recognition & assessment','First recorded ABC: '+at(firstSurvey)+' · '+recorded.length+' chart findings.','Were immediate threats recognized from observed patient findings?'],
    ['Care & escalation','Oxygen: '+at(first('oxygen'))+' · ALS: '+at(first('als'))+' · Medication: '+at(first('bronchodilator'))+'.','Was the choice and timing of care appropriate under your local protocol?'],
    ['Reassessment & response',repeat.length?'Recorded reassessment events: '+repeat.sort((a,b)=>a-b).map(stamp).join(', '):'No documented repeat assessment or measurement.','Did the student recognize change rather than rely on one value?'],
    ['Crew & transport',call.assignments.length+' partner assignments · Departure '+at(first('transport'))+'.','Did team use and transport planning support continued patient care?'],
    ['Communication & handoff',(call.trip?.reports.length||0)+' radio reports · '+(call.handoffComplete?'Care transferred':'Transfer not completed')+'.','Did verbal reports accurately reflect the information available at the time?']
  ];
  for(const [title,evidence,question] of domains){const card=item(target,'article','');item(card,'h4',title);item(card,'p',evidence);item(card,'p',question);const label=item(card,'label','Instructor rating');const select=item(label,'select','');for(const val of ['Not reviewed','Demonstrated','Needs coaching','Not observed','Not applicable'])item(select,'option',val);const notes=item(card,'textarea','');notes.placeholder='Optional fictional case feedback (local only)';notes.maxLength=350;notes.setAttribute('aria-label',title+' instructor feedback');const print=item(card,'p','Not reviewed');print.className='rating-print';const update=()=>print.textContent=select.value+(notes.value.trim()?' • '+notes.value.trim():'');select.onchange=update;notes.oninput=update;}
}
byId('printInstructorReview').onclick=()=>{document.body.classList.add('print-instructor');try{window.print();}finally{setTimeout(()=>document.body.classList.remove('print-instructor'),1000);}};
window.addEventListener('afterprint',()=>document.body.classList.remove('print-instructor'));
