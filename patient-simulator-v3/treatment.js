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
function openTreatment(key,partner=false) {
  const med = key === 'bronchodilator';
  const dialog = byId('therapy');
  const body = byId('therapyBody');
  const next = byId('nextTherapy');
  const back = byId('editTherapy');
  const error = byId('prepError');
  let stage = 0, device, product, step;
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
  function render() {
    body.replaceChildren();
    error.textContent = '';
    byId('therapyStep').textContent = ['1 / 3 • Select','2 / 3 • Prepare','3 / 3 • Review'][stage];
    back.hidden = !stage;
    next.disabled = false;
    next.textContent = 'Continue';
    if (!stage) {
      if (med) options('product','Medication form',Object.entries(preparations),product);
      const devices = Object.entries(equipment).filter(([,d])=>Boolean(d.product)===med);
      options('device','Delivery device',devices.map(([k,d])=>[k,d.name]),device);
    } else {
      const kit = equipment[device];
      item(body,'h3',kit.name);
      item(body,'p',med ? preparations[product] + ' • Inhaled' : 'Supplemental oxygen');
      if (stage===1) {
        if (partner) {
          item(body,'p','Your partner will prepare the selected device and report when oxygen starts.');
          choice(body,'','brief','Confirm the delivery device and target with your partner');
        } else {
          step = 0;
          const checklist = item(body,'ol','');
          for (const text of kit.steps) item(checklist,'li',text);
          const prepare = item(body,'button',kit.steps[0]);
          prepare.type = 'button';
          prepare.id = 'prepareDevice';
          next.disabled = true;
          prepare.onclick = () => {
            checklist.children[step].textContent = '✓ ' + kit.steps[step];
            step++;
            if (step < kit.steps.length) prepare.textContent = kit.steps[step];
            else {
              prepare.hidden = true;
              next.disabled = false;
              next.focus();
            }
          };
        }
      } else {
        if (med) {
          const asked = topic => call.events.some(e=>e.topic===topic);
          item(body,'small','Interview record • Prior inhaler use ' + (asked('rescue')?'discussed':'unconfirmed') +
            ' • Allergies ' + (asked('allergies')?'discussed':'unconfirmed'));
          choice(body,'','verify','I reviewed prior use, allergies and contraindications.');
          choice(body,'','order','I verified patient, drug, expiration, dose, route and authorization against the simulated order.');
        } else {
          choice(body,'','order','I verified the indication, flow setting and oxygen target against local protocol.');
        }
        const seconds = partner ? partnerTasks[key][1] : actions[key][1];
        next.textContent = (partner ? 'Assign' : 'Start') + ' • ' + seconds + 's';
      }
    }
    dialog.scrollTop=0;
  }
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
    if (stage < 2) { stage++; render(); return; }
    const plan = {device,product,label:(med ? preparations[product] : title) + ' • ' + equipment[device].name};
    if (partner) {
      const task = delegate(call,key);
      if (!task) return;
      task.plan = plan;
      item(byId('notes'),'li',stamp(call.time) + ' • Partner accepted: ' + plan.label);
      appendTalk('Partner','Accepted: '+plan.label,call.time,'reply');updatePartner();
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
  dialog.showModal();
}

function measuredBefore(treatment) {
  const prior=findingsThrough(observedFindings(call.events),{count:call.events.indexOf(treatment),time:treatment.time}).filter(e=>e.time<treatment.time);
  const latest=key=>prior.filter(e=>e.key===key).at(-1);
  const oxygen=latest('spo2'),pulse=latest('pulse'),breathing=latest('rr');
  return 'Before • '+(oxygen?stamp(oxygen.time)+' SpO₂ '+oxygen.value:'No baseline SpO₂')+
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
  item(panel,'small',measuredBefore(treatment));
  const results=[...evidence.breathing,...evidence.vitals].sort((a,b)=>a.time-b.time);
  if(!results.length&&!evidence.full)item(panel,'p','Response pending. Record what you observe and measure after care.');
  else {
    const latest=new Map(results.map(r=>[r.key,r]));
    for(const row of latest.values())item(panel,'p',stamp(row.time)+' • '+row.label+': '+row.value);
    item(panel,'small',evidence.complete?'Repeat assessment recorded.':'Partial repeat assessment recorded. Continue relevant checks.');
  }
  if(fieldMode()==='independent'){
    const actions=item(panel,'div','');actions.className='row';
    const assess=item(actions,'button','Open assessment');assess.type='button';assess.onclick=()=>openFieldAssessment();
    const oxygen=item(actions,'button','Recheck pulse oximetry');oxygen.type='button';oxygen.disabled=!!call.pending&&call.pending.key==='monitor';oxygen.onclick=()=>{if(!call.finished&&!call.stopped&&!call.bvm&&!oxygen.disabled){stopViewing();byId('action-monitor').click();}};
    const lungs=item(actions,'button','Recheck lung sounds');lungs.type='button';lungs.disabled=!!call.pending&&call.pending.key==='lungs';lungs.onclick=()=>{if(!call.finished&&!call.stopped&&!call.bvm&&!lungs.disabled){stopViewing();byId('action-lungs').click();}};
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
