'use strict';

// These choices document the learner's setup. The existing V3 model owns
// physiology, timing and duplicate prevention for direct and delegated care.
const equipment = {
  cannula: {name:'Nasal cannula',steps:['Connect to oxygen source','Fit cannula and verify flow']},
  mask: {name:'Non-rebreather mask',steps:['Connect source and fill reservoir','Fit mask and check reservoir']},
  nebulizer: {name:'Nebulizer',product:'vial',steps:['Load ordered solution into cup','Assemble circuit and verify mist']},
  spacer: {name:'Metered-dose inhaler with spacer',product:'inhaler',steps:['Check and prepare inhaler per label','Connect inhaler to spacer and check seal']}
};
const preparations = {vial:'Albuterol inhalation solution',inhaler:'Albuterol metered-dose inhaler'};
const treatmentStyles=document.createElement('style');document.head.append(treatmentStyles);
treatmentStyles.textContent=`
 #therapy #nextTherapy:disabled{background:#243744;color:#b4bec8;border:1px solid #627584;opacity:1;cursor:not-allowed}
 #therapy #therapyReadiness{padding:5px 7px;margin:3px 0 5px;font-size:.8rem;line-height:1.25}
 #therapy .therapy-setup{padding-left:1.45em;margin:4px 0;font-size:.88rem}
 #therapy .therapy-setup li{margin:3px 0}
 #therapy #therapyBody>h3,#therapy #therapyBody>p{margin:4px 0}
`;
function openTreatment(key,partner=false,partnerOrders=null) {
  const med = key === 'bronchodilator';
  const dialog = byId('therapy');
  const body = byId('therapyBody');
  const next = byId('nextTherapy');
  const back = byId('editTherapy');
  const error = byId('prepError');
  let stage = 0, device, product;
  const origin=document.activeElement;
  const title = med ? 'Albuterol' : 'Oxygen';
  byId('therapyTitle').textContent = partner ? 'Assign oxygen to partner' : title;
  function choice(parent,name,value,caption,selected) {
    const label = item(parent,'label','');
    const input = document.createElement('input');
    input.type = name ? 'radio' : 'checkbox';
    input.name = name;
    input.value = value;
    input.required = true;
    input.checked = selected === value;
    label.append(input,document.createTextNode(caption));
  }
  function options(name,legend,entries,selected) {
    const group = item(body,'fieldset','');
    item(group,'legend',legend);
    for (const [value,text] of entries) choice(group,name,value,text,selected);
  }
  // Keep the actual setup actions visible together with intended settings and
  // separate verification controls, rather than requiring two staged clicks.
  // This does not change patient effects, eligible actions, or simulated time.
  let readiness=byId('therapyReadiness');
  if(!readiness){readiness=item(body.parentElement,'p','');readiness.id='therapyReadiness';readiness.className='muted';readiness.setAttribute('role','status');error.after(readiness);}
  function updateReadiness(){
    const values=new FormData(byId('therapyForm'));
    let reason='';
    if(!stage){
      if(med&&!values.get('product'))reason='Choose the medication form.';
      else if(!values.get('device'))reason='Choose a delivery device.';
    }else{
      if(!values.has(partner?'brief':'prepare'))reason=partner?'Confirm the partner briefing.':'Confirm you prepared the selected device.';
      else if(med&&!values.has('verify'))reason='Review the documented history or acknowledge the unknowns.';
      else if(!values.get('settings'))reason='Enter intended settings or explicitly mark them unknown.';
      else if(values.get('settings')==='recorded'&&(med?['therapyDose','therapyConcentration']:['therapyFlow']).some(id=>!Number.isFinite(Number(values.get(id)))||Number(values.get(id))<=0))reason='Enter positive intended settings, or explicitly mark them unknown.';
      else if(!values.has('order'))reason='Confirm your final review of the selected treatment and settings.';
    }
    next.disabled=Boolean(reason);
    next.setAttribute('aria-describedby','therapyReadiness');
    readiness.textContent=reason||(!stage?'Ready to review setup.':'Ready to record the selected treatment.');
  }
  function render() {
    body.replaceChildren();
    error.textContent = '';
    byId('therapyStep').textContent = ['1 / 2 • Select','2 / 2 • Prepare & review'][stage];
    back.hidden = !stage;
    next.textContent = 'Continue';
    if (!stage) {
      if (med) options('product','Medication form',Object.entries(preparations),product);
      const devices = Object.entries(equipment).filter(([,d])=>Boolean(d.product)===med);
      options('device','Delivery device',devices.map(([k,d])=>[k,d.name]),device);
    } else {
      const kit = equipment[device];
      item(body,'h3',kit.name);
      item(body,'p',med ? preparations[product] + ' • Inhaled' : 'Supplemental oxygen');
      if (partner) {
        item(body,'p','Your partner will prepare the selected device and report when oxygen starts.');
        choice(body,'','brief','Confirm the delivery device and target with your partner');
      } else {
        const checklist=item(body,'ol','');checklist.className='therapy-setup';
        for(const text of kit.steps)item(checklist,'li',text);
        choice(body,'','prepare','I completed both device setup steps above.');
      }
        if(med){
          const documented=topic=>call.events.filter(e=>e.topic===topic&&e.reply).at(-1);
          const prior=documented('rescue'),allergy=documented('allergies');
          const h=item(body,'div','');h.className='therapy-history';
          item(h,'strong','Information actually obtained');
          item(h,'p','Prior inhaler use: '+(prior?prior.reply:'Not established in the interview.'));
          item(h,'p','Allergies: '+(allergy?allergy.reply:'Not established in the interview.'));
          if(!allergy||!prior)item(h,'small','Unconfirmed information is not a verified safety check. Return to Talk or record the uncertainty for instructor review.');
          choice(body,'','verify','I reviewed the available history; any unknowns remain unconfirmed.');
        }
        const settings=item(body,'fieldset','');settings.id='therapySettings';item(settings,'legend',med?'Record intended medication settings':'Record intended oxygen setting');
        item(settings,'p','Enter intended settings for your simulated plan, or mark unknown. Values are recorded for review, not validated or used to predict effects.').className='muted';
        const group=item(settings,'div','');group.className='setting-options';
        choice(group,'settings','recorded','Enter intended settings (not dose verification)');
        choice(group,'settings','unknown','Settings not supplied / unknown — flag for review');
        const unknown=group.querySelector('[value=unknown]');unknown.id='therapySettingsUnknown';
        const fields=item(settings,'div','');fields.id='therapySettingsFields';fields.hidden=true;
        function numberField(name,label){const wrap=item(fields,'label',label);const input=item(wrap,'input','');input.type='number';input.name=name;input.id=name;input.min='0.000001';input.step='any';input.inputMode='decimal';input.disabled=true;}
        if(med){
          numberField('therapyDose',product==='inhaler'?'Intended dose (puffs)':'Intended dose (mg)');
          numberField('therapyConcentration',product==='inhaler'?'Stock label (mcg/actuation)':'Stock concentration (mg/mL)');
        }else numberField('therapyFlow','Intended flow (L/min)');
        for(const choice of group.querySelectorAll('input'))choice.onchange=()=>{const show=group.querySelector('[value=recorded]').checked;fields.hidden=!show;for(const input of fields.querySelectorAll('input')){input.disabled=!show;input.required=show;}};
        choice(body,'','order',med?'I reviewed the selected medication, inhaled route and documented intended settings; actual authorization and dose correctness require clinical review.':'I reviewed the device, indication and documented intended flow; actual setting and target require local protocol review.');
        const seconds = partner ? partnerTasks[key][1] : actions[key][1];
        next.textContent = (partner ? 'Assign' : 'Start') + ' • ' + seconds + 's';
    }
    // Checkbox inputs lack a name in the original markup; identify them by
    // their unique stable value while preserving explicit required validation.
    for(const input of body.querySelectorAll('input[type=checkbox]'))input.name=input.value;
    updateReadiness();
    dialog.scrollTop=0;
  }
  byId('therapyForm').oninput=updateReadiness;
  byId('therapyForm').onchange=updateReadiness;
  byId('cancelTherapy').onclick = () => dialog.close();
  back.onclick = () => { stage--; render(); };
  byId('therapyForm').onsubmit = event => {
    event.preventDefault();
    if (!dialog.open || next.disabled) return;
    if (!stage) {
      const values = new FormData(event.currentTarget);
      product = values.get('product');
      device = values.get('device');
      if (med && equipment[device].product !== product) {
        error.textContent = 'Form and device do not match. Check the product label before preparing medication.';
        return;
      }
    }
    if (!stage) { stage=1; render(); return; }
    const values=new FormData(event.currentTarget),settings=values.get('settings');
    if(!values.has(partner?'brief':'prepare')||!values.has('order')||(med&&!values.has('verify'))){error.textContent='Complete the setup and safety checks before starting.';return;}
    if(!['recorded','unknown'].includes(settings)){error.textContent='Record intended settings or explicitly mark them unknown.';return;}
    const ids=med?['therapyDose','therapyConcentration']:['therapyFlow'];
    if(settings==='recorded'&&ids.some(id=>!Number.isFinite(Number(values.get(id)))||Number(values.get(id))<=0)){error.textContent='Enter positive numeric intended settings, or mark them unknown.';return;}
    const format=med?(product==='inhaler'?['puffs','mcg/actuation']:['mg','mg/mL']):['L/min'];
    const described=settings==='recorded'?ids.map((id,i)=>String(Number(values.get(id)))+' '+format[i]).join(' / '):'Settings unknown; no numeric verification claimed';
    const history=med?' • Allergy history '+(call.events.some(e=>e.topic==='allergies'&&e.reply)?'discussed':'not established')+' • Prior inhaler use '+(call.events.some(e=>e.topic==='rescue'&&e.reply)?'discussed':'not established'):'';
    const verification={settings,summary:described+history};
    const plan = {device,product,label:(med ? preparations[product] : title) + ' • ' + equipment[device].name,verification};
    if (partner) {
      const tasks=delegateTasks(call,(partnerOrders||[key]).map(taskKey=>({key:taskKey,...(taskKey===key?{plan}:{})})));
      if(!tasks)return;
      announcePartnerTasks(tasks);
    } else {
      const e = act(call,key);
      if (!e) return;
      e.plan = plan;
      const button = byId('action-'+key);
      button.disabled = true;
      button.querySelector('small').textContent = '✓ ' + stamp(e.time);
      show(e,plan.label + ' • ' + findings[key](e),true);
    }
    dialog.close();
  };
  render();
  dialog.addEventListener('close',()=>{if(document.querySelector('dialog[open]'))return;if(origin?.isConnected&&!origin.disabled&&origin.getClientRects().length)origin.focus({preventScroll:true});else if(!byId('dockResponse').hidden)byId('dockResponse').focus({preventScroll:true});},{once:true});
  dialog.showModal();
}

function measuredBefore(treatment) {
  const prior=findingsThrough(observedFindings(call.events),{count:call.events.indexOf(treatment),time:treatment.time});
  const latest=key=>prior.filter(e=>e.key===key).at(-1);
  const oxygen=latest('spo2'),pulse=latest('pulse'),breathing=latest('rr');
  return 'Before this intervention • '+(oxygen?stamp(oxygen.time)+' SpO₂ '+oxygen.value:'No baseline SpO₂ recorded before this intervention')+
    (pulse?' • '+stamp(pulse.time)+' Pulse '+pulse.value:'')+
    ' • '+(breathing?stamp(breathing.time)+' RR '+breathing.value:'No baseline RR');
}

function responseLine(e) {
  return stamp(e.time) + ' • ' + (e.bvmRecheck ? e.bvmResult : e.appearance);
}

function updateResponse() {
  const treatment=call.events.filter(e=>e.plan).at(-1);
  if(!treatment)return;
  const panel=byId('responsePanel');
  byId('dockResponse').hidden=false;
  panel.hidden=false;panel.replaceChildren();
  item(panel,'strong','Reassess response • '+treatment.plan.label);
  const evidence=responseEvidence(call.events,treatment.time);
  item(panel,'small',measuredBefore(treatment)).className='response-baseline';
  const results=[...evidence.breathing,...evidence.vitals].sort((a,b)=>a.time-b.time);
  if(!results.length&&!evidence.full)item(panel,'p','Response pending. Record what you observe and measure after care.');
  else {
    const latest=new Map(results.map(r=>[r.key,r]));
    const grid=item(panel,'div','');grid.className='response-readings';for(const row of latest.values())item(grid,'p',stamp(row.time)+' • '+row.label+': '+row.value);
    item(panel,'small',evidence.complete?'Repeat assessment recorded.':'Partial repeat assessment recorded. Continue relevant checks.');
  }
  if(fieldMode()==='independent'){
    const actions=item(panel,'div','');actions.className='row';
    const assess=item(actions,'button','Open assessment');assess.type='button';assess.onclick=()=>openFieldAssessment();
    const oxygen=item(actions,'button','Recheck pulse oximetry');oxygen.type='button';oxygen.disabled=byId('action-monitor').disabled;if(oxygen.disabled){oxygen.textContent+=' • '+(delegatedKey(call,'monitor')?'Partner assigned':'Currently unavailable');oxygen.title=delegatedKey(call,'monitor')?'Wait for the partner report or cancel the task.':'This measurement is unavailable right now.';}oxygen.onclick=()=>{if(!call.finished&&!call.stopped&&!call.bvm&&!oxygen.disabled){stopViewing();byId('action-monitor').click();}};
    const lungs=item(actions,'button','Recheck lung sounds');lungs.type='button';lungs.disabled=byId('action-lungs').disabled;if(lungs.disabled){lungs.textContent+=' • '+(delegatedKey(call,'lungs')?'Partner assigned':'Currently unavailable');lungs.title=delegatedKey(call,'lungs')?'Wait for the partner report or cancel the task.':'This assessment is unavailable right now.';}lungs.onclick=()=>{if(!call.finished&&!call.stopped&&!call.bvm&&!lungs.disabled){stopViewing();byId('action-lungs').click();}};
  }
  if(!results.length&&!evidence.full)return;
  const label=item(panel,'label','How has the patient changed?');
  const select=item(label,'select','');select.id='evaluateResponse';
  for(const value of ['','Improving','Unchanged','Worsening','Mixed or unclear'])item(select,'option',value||'Record your impression').value=value;
  select.value=evidence.impression?.impression||'';
  select.onchange=()=>{
    // Save only an explicit learner impression against existing recorded evidence.
    if(!select.value){select.value=responseEvidence(call.events,treatment.time).impression?.impression||'';return;}
    if(select.value===responseEvidence(call.events,treatment.time).impression?.impression)return;
    call.events.push({time:call.time,sceneLabel:'Response impression',impression:select.value,...condition(call)});
    updateFieldChart();
  };
}

function treatmentReview() {
  const entries = byId('therapyEntries');
  const treatments = call.events.filter(e=>e.plan);
  byId('therapyReview').hidden = !treatments.length;
  for (const [index,e] of treatments.entries()) {
    const row = item(entries,'article','');
    item(row,'h3',stamp(e.time) + (e.partner?' • Partner • ':' • ') + e.plan.label);
    item(row,'p',measuredBefore(e));
    if(e.plan.verification)item(row,'p','Verification record • '+e.plan.verification.summary+'. Intended settings only; not clinically validated.');
    const until = treatments[index+1]?.time ?? Infinity;
    const evidence=responseEvidence(call.events,e.time,until);
    const results=[...evidence.breathing,...evidence.vitals].sort((a,b)=>a.time-b.time);
    if(!results.length&&!evidence.full&&!evidence.impression)item(row,'p',until===Infinity?'No repeat assessment recorded.':'Another treatment began before the next repeat assessment.');
    else {
      if(evidence.full)item(row,'p',evidence.full.fieldPart?stamp(evidence.full.time)+' • Completed individual ABC observations; see recorded chart.':responseLine(evidence.full));
      for(const r of results)item(row,'p',stamp(r.time)+' • '+r.label+': '+r.value+' ('+r.source+')');
      item(row,'p',(evidence.complete?'Repeat assessment recorded.':'Partial repeat assessment recorded.')+' • Your impression: '+(evidence.impression?.impression||'not recorded'));
    }
  }
}
