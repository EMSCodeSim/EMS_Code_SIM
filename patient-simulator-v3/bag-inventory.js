'use strict';
// Fictional vehicle inventory, not a packing mandate or scope authorization.
// Reuse the sole action button for each modeled device or medication. Other
// items with no live-case adapter open isolated skills stations when available.
const bagCategories = [
  {id:'assessment',title:'Assessment & monitoring',icon:'M2 12h4l3-6 4 12 3-6h6',items:[
    ['Stethoscope','lungs','lung sounds auscultation'],['BP cuff','bp','manual blood pressure sphygmomanometer adult pediatric'],['Pulse oximeter','monitor','spo2 pulse ox probe'],['Capnography','capno','ETCO2 waveform'],
    ['Penlight',null,'pupils eyes','exam:head:eyeLeft'],['Glucometer & supplies','glucose','blood glucose lancets test strips'],['Thermometer','bodytemp','temperature forehead infrared'],['Radial pulse timer',null,'watch pulse respiration timing','radial'],
    ['Capillary refill',null,'fingertip perfusion','exam:limbs:refill'],['AED & pads',null,'defibrillator adult pediatric electrodes','aed']
  ]},
  {id:'airway',title:'Airway & breathing',icon:'M12 3v8m0 0 5-3m-5 3-5-3M9 6C4 6 2 13 3 19c4 2 8 0 8-5M15 6c5 0 7 7 6 13-4 2-8 0-8-5',items:[
    ['Oxygen','oxygen','tank regulator nasal cannula non rebreather mask tubing'],['Bag-valve-mask (BVM)',null,'bag mask ventilation adult pediatric infant','bvm'],
    ['Oropharyngeal airways (OPA)',null,'oral airway'],['Nasopharyngeal airways (NPA)',null,'nasal airway'],['Portable suction & catheters',null,'yankauer rigid flexible'],['CPAP / NIPPV kit',null,'positive pressure mask'],['Nebulizer / spacer',null,'inhalation delivery MDI albuterol'],['Oxygen tubing & connectors',null,'oxygen supply'],['Pocket resuscitation mask',null,'barrier mask']
  ]},
  {id:'medications',title:'Medications',icon:'M8 3h8v4H8zM7 7h10v14H7zM9 14h6m-3-3v6',items:[
    ['Albuterol','bronchodilator','MDI inhalation solution inhaler nebulizer'],['Aspirin',null,'ASA'],['Nitroglycerin',null,'nitro'],['Epinephrine auto-injector',null,'epipen'],['Naloxone',null,'narcan'],['Oral glucose',null,'glucose gel'],['Acetaminophen',null,'tylenol'],['Ipratropium bromide',null,'atrovent'],['Diphenhydramine',null,'benadryl'],['Glucagon',null,'']
  ]},
  {id:'trauma',title:'Bleeding & wounds',icon:'M12 2v20M2 12h20M5 5l14 14M19 5 5 19',items:[
    ['Tourniquet',null,'bleeding control'],['Hemostatic gauze',null,'wound packing'],['Rolled gauze',null,'bandage'],['Sterile dressings',null,'4x4 pads'],['Pressure dressing',null,'trauma bandage'],['Chest seals',null,'occlusive dressing'],['Burn dressings',null,'burn sheet'],['Eye shield',null,'eye protection'],['Trauma shears',null,'scissors'],['Tape',null,'adhesive'],['Saline irrigation',null,'wound wash']
  ]},
  {id:'movement',title:'Splinting & transport',icon:'M3 16h18M6 16v4m12-4v4M4 6h6l4 7h7',items:[
    ['Malleable splint',null,'SAM splint'],['Rigid splints',null,'extremity'],['Traction splint',null,''],['Sling & swathe',null,'triangular bandage'],['Cervical collars',null,'spinal motion restriction'],['Pelvic binder',null,''],['Stair chair',null,''],['Stretcher / cot',null,'transport'],['Transfer sheet',null,'lift move'],['Blankets & heat packs',null,'warming']
  ]},
  {id:'pediatric',title:'Pediatric & childbirth',icon:'M3 12h18M12 3v18M5 5h14v14H5z',items:[
    ['Pediatric length-based reference',null,'pediatric sizing tape'],['Infant / pediatric BVM',null,'child bag mask'],['Pediatric airway adjuncts',null,'OPA NPA child'],['Pediatric BP cuffs',null,'child blood pressure'],['Pediatric pulse ox probe',null,'child spo2'],['Pediatric transport restraint',null,'child cot restraint'],['OB delivery kit',null,'childbirth obstetric'],['Cord clamps',null,'umbilical'],['Newborn warming supplies',null,'neonate blanket'],['Bulb suction',null,'newborn']
  ]},
  {id:'safety',title:'PPE & miscellaneous',icon:'M12 2l9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6zM8 12l3 3 5-6',items:[
    ['Exam gloves',null,'PPE'],['Eye protection',null,'goggles'],['Masks & respirators',null,'N95'],['Protective gown',null,'PPE'],['Hand sanitizer',null,'infection control'],['Biohazard bags',null,'waste'],['Sharps container',null,''],['Emesis bags',null,'vomit'],['Triage tags',null,'mass casualty'],['Flashlight',null,'scene light']
  ]},
  {id:'advanced',title:'Advanced / agency-specific supplies',icon:'M3 5h18v14H3zM7 12h3l2-5 2 10 2-5h2',advanced:true,items:[
    ['ECG monitor / defibrillator',null,'12 lead cardiac monitor pacing'],['ECG electrodes & leads',null,''],['IV supplies',null,'catheter tubing'],['IO access kit',null,'intraosseous'],['IV fluids',null,'normal saline crystalloid'],['Supraglottic airways',null,'SGA'],['Intubation kit',null,'laryngoscope'],['Advanced airway supplies',null,''],
    ...['Adenosine','Amiodarone','Atropine','Benzodiazepines','Calcium','Dextrose','Diltiazem','Dopamine','Epinephrine (advanced formulations)','Hydroxocobalamin','Lidocaine','Magnesium sulfate','Methylprednisolone','Antiemetics','Opioids','Phenylephrine','Racemic epinephrine','Sodium bicarbonate','NSAIDs','Antipsychotics','DuoDote'].map(name=>[name,null,''])
  ]}
];
const bagRoot=byId('bagInventory'),bagList=byId('bagItems'),bagSearch=byId('bagSearch'),categoryBar=byId('bagCategories');
let bagCategory='all',bagActive=false,bagExpanded=false,bagResume=null;
function rememberBagView(){if(bagActive)bagResume={category:bagCategory,query:bagSearch.value,expanded:bagExpanded};}
const fullBagToggle=item(bagRoot.querySelector('.bag-top'),'button','');
fullBagToggle.id='bagFullToggle';
fullBagToggle.type='button';
fullBagToggle.setAttribute('aria-controls','bagItems');
categoryBar.before(fullBagToggle);
const bagStyles=item(document.head,'style','');
bagStyles.textContent=`
 #bagItems[hidden]{display:none!important}
 #controls.bag #bagFullToggle{width:100%;min-height:44px;margin:5px 0;text-align:center;justify-content:center;font-size:.85rem;border-style:solid}
 #controls.bag #bagQuickItems button{min-height:48px;text-align:left}
 #bagQuickItems button[data-bag-item="Oxygen"],#bagQuickItems button[data-bag-item="Albuterol"]{border-color:#699c9a}
 #controls.bag #bagQuickItems button:disabled,#controls.bag #bagItems button:disabled{opacity:1;background:#192c39;color:#a9bac6;border-color:#52616c;cursor:not-allowed}
`;
fullBagToggle.onclick=()=>{
  if(bagSearch.value.trim()||bagCategory!=='all'){bagSearch.value='';bagCategory='all';bagExpanded=false;}
  else bagExpanded=!bagExpanded;
  renderBag();
};
const totalBagItems=bagCategories.reduce((n,group)=>n+group.items.length,0);
const inventoryActions=new Set(bagCategories.flatMap(group=>group.items.map(([,action])=>action).filter(Boolean)));
function bagIcon(parent,path){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.5');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',path);svg.append(p);parent.append(svg);
}
function inspectBagItem(name,group){
  byId('bagItemName').textContent=name;
  byId('bagItemCategory').textContent=group.title;
  const modeled=openEquipmentPractice(name);
  if(!modeled)byId('equipmentPracticeBody').replaceChildren();
  byId('bagItemInfo').textContent=modeled?'Independent equipment trainer • No patient action recorded.':(group.advanced?'Advanced or agency-specific stock. ':'')+'Interactive use of this item is not modeled here. No patient action recorded.';
  resetBagIntent(name);
  byId('bagItemDialog').showModal();
}
function useBagItem(name,group,special){
  if(call.finished||call.stopped||call.bvm)return;
  if(special==='aed'){openAedPractice();return;}
  if(special==='bvm'&&!byId('assistBvm').hidden&&!byId('assistBvm').disabled){byId('assistBvm').click();return;}
  if(special==='radial'&&!byId('action-radial').disabled){byId('action-radial').click();return;}
  if(special?.startsWith('exam:')){
    const [,region,id]=special.split(':');byId('openExam').click();byId('physical').querySelector('[data-zone='+region+']').click();if(id)byId('examButtons').querySelector('[data-exam='+id+']').click();return;
  }
  inspectBagItem(name,group);
}
// Common tools appear once in the combined view, using their actual action
// controls. Search and category filters place those same controls in results.
const quickEquipment=['Oxygen','Pulse oximeter','Albuterol','Stethoscope','BP cuff','Bag-valve-mask (BVM)','Glucometer & supplies','AED & pads','Tourniquet','Sterile dressings'];
function bagDisabledReason(key){
 if(call.finished||call.stopped)return 'Call is closed';
 if(call.bvm)return 'Finish assisted ventilation first';
 if(delegatedKey(call,key))return call.pending?.key===key?'Partner is performing this task':'Partner has this task queued';
 if(['oxygen','bronchodilator'].includes(key)&&Object.hasOwn(call.started,key))return 'Already started • check active equipment';
 if(key==='bronchodilator'&&condition(call).failing)return 'Unavailable in the current patient state';
 return 'Unavailable at this phase of the call';
}
function syncQuickEquipment(){
 if(!bagActive)return;
 for(const button of bagRoot.querySelectorAll('button[data-bag-item]')){
   const key=button.id.startsWith('action-')?button.id.slice(7):null;
   if(!key)button.disabled=Boolean(call.finished||call.stopped||call.bvm);
   let hint=button.querySelector('.bag-disabled-reason');
   if(button.disabled){
     const reason=bagDisabledReason(key);
     if(!hint){hint=item(button,'span','');hint.className='bag-disabled-reason';}
     hint.textContent=reason;button.title=reason;
   }else{hint?.remove();button.removeAttribute('title');}
 }
}
function bagControl(entry,group,grid,quick=false){
 const [name,action,,special]=entry;
 let control;
 if(action){control=byId('action-'+action);control.hidden=false;grid.append(control);}
 else{control=item(grid,'button','');control.type='button';bagIcon(control,group.icon);item(control,'span',name);control.onclick=()=>useBagItem(name,group,special);}
 control.dataset.bagItem=name;
 if(quick)control.dataset.quickEquipment=name;
 else delete control.dataset.quickEquipment;
}
function renderBag(){
  // Move, never clone, actual action buttons so all entry points share state.
  for(const key of inventoryActions){const button=byId('action-'+key);byId('controls').append(button);delete button.dataset.quickEquipment;button.querySelector('.bag-disabled-reason')?.remove();}
  bagList.replaceChildren();
  const quickRoot=byId('bagQuickAccess'),quickGrid=byId('bagQuickItems');
  quickGrid.replaceChildren();
  const query=bagSearch.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const showQuick=bagCategory==='all'&&!query.length;
  quickRoot.hidden=!showQuick;
  const showCatalog=!showQuick||bagExpanded;
  bagList.hidden=!showCatalog;
  fullBagToggle.setAttribute('aria-expanded',String(showCatalog));
  fullBagToggle.textContent=showQuick?(bagExpanded?'Show common equipment only':'Browse full equipment bag ('+totalBagItems+' items)'):'← Common equipment';

  if(showQuick)for(const name of quickEquipment){
    const group=bagCategories.find(g=>g.items.some(row=>row[0]===name));
    bagControl(group.items.find(row=>row[0]===name),group,quickGrid,true);
  }
  let count=0;
  for(const group of bagCategories){
    if(bagCategory!=='all'&&bagCategory!==group.id)continue;
    const matching=group.items.filter(([name,,aliases])=>query.every(word=>(name+' '+aliases+' '+group.title).toLowerCase().includes(word)));
    count+=matching.length;
    const matches=matching.filter(([name])=>!showQuick||!quickEquipment.includes(name));
    if(!matches.length)continue;
    const section=item(bagList,'section','');section.className='bag-section';section.dataset.bagGroup=group.id;
    const header=item(section,'h3','');bagIcon(header,group.icon);item(header,'span',group.title);item(header,'small',String(matches.length));
    const grid=item(section,'div','');grid.className='bag-grid';
    for(const entry of matches)bagControl(entry,group,grid);
  }
  for(const key of inventoryActions){
    const button=byId('action-'+key);if(!bagList.contains(button)&&!quickGrid.contains(button))button.hidden=true;
  }
  byId('bagCount').textContent=count+' item'+(count===1?'':'s');
  byId('bagEmpty').hidden=count>0;
  for(const button of categoryBar.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.bagCategory===bagCategory));
  syncQuickEquipment();
}
function syncBagInventory(area){
  if(area==='bag'){
    bagRoot.hidden=false;
    // Reopening a bag gives the complete inventory, not a stale filter.
    if(!bagActive){bagCategory=bagResume?.category||'all';bagSearch.value=bagResume?.query||'';bagExpanded=Boolean(bagResume?.expanded);bagResume=null;}
    bagActive=true;renderBag();
  }else if(bagActive){
    for(const key of inventoryActions){const control=byId('action-'+key);byId('controls').append(control);delete control.dataset.quickEquipment;control.querySelector('.bag-disabled-reason')?.remove();control.removeAttribute('title');}
    bagRoot.hidden=true;bagActive=false;byId('bagTop').classList.remove('floating');
  }
}
const bagShortNames={assessment:'Assessment',airway:'Airway',medications:'Medications',trauma:'Trauma',movement:'Transport',pediatric:'Peds / OB',safety:'PPE',advanced:'Advanced'};
for(const [id,title] of [['all','All'],...bagCategories.map(c=>[c.id,c.title])]){
  const button=item(categoryBar,'button',bagShortNames[id]||title);button.type='button';button.dataset.bagCategory=id;button.title=title;button.setAttribute('aria-label',title);button.onclick=()=>{bagCategory=id;bagSearch.value='';bagExpanded=true;renderBag();};
}
bagSearch.oninput=()=>{bagCategory='all';renderBag();};
byId('bagClear').onclick=()=>{bagSearch.value='';bagCategory='all';bagExpanded=false;renderBag();bagSearch.focus();};
byId('closeBagItem').onclick=()=>byId('bagItemDialog').close();
byId('bagTop').onclick=()=>{bagRoot.querySelector('.bag-top').scrollIntoView({block:'start'});};
const bagTopObserver=new IntersectionObserver(entries=>{
 byId('bagTop').classList.toggle('floating',bagActive&&!bagList.hidden&&!entries[0].isIntersecting);
},{threshold:.15});
bagTopObserver.observe(bagRoot.querySelector('.bag-top'));
let intendedBagItem=null;
function resetBagIntent(name){
 intendedBagItem=name;
 byId('bagDecisionToggle').hidden=false;
 byId('bagDecisionPanel').hidden=true;
 byId('equipmentPracticeBody').hidden=false;
 byId('bagDecisionCommit').disabled=true;
 for(const r of byId('bagDecisionReasons').querySelectorAll('input'))r.checked=false;
}
function openBagIntent(){
 if(!intendedBagItem||call.finished||call.stopped||call.bvm)return;
 byId('bagDecisionPanel').hidden=false;
 byId('equipmentPracticeBody').hidden=true;
 byId('bagDecisionToggle').hidden=true;
 byId('bagDecisionPanel').querySelector('h3').focus();
}
byId('bagDecisionToggle').onclick=openBagIntent;
byId('bagDecisionCancel').onclick=()=>{if(intendedBagItem==='AED & pads'){byId('bagItemDialog').close();openAedPractice();}else resetBagIntent(intendedBagItem);};
byId('bagDecisionReasons').onchange=()=>{byId('bagDecisionCommit').disabled=!byId('bagDecisionReasons').querySelector('input:checked');};
byId('bagDecisionCommit').onclick=()=>{
 const name=intendedBagItem,reason=byId('bagDecisionReasons').querySelector('input:checked')?.value;
 if(!name||!reason||!byId('bagItemDialog').open||call.finished||call.stopped||call.bvm)return;
 byId('bagDecisionCommit').disabled=true;
 const start=call.time,priorStage=condition(call).stage,startCount=call.events.length,startSequence=call.documentationSequence||0;
 byId('bagItemDialog').close();
 // This is a fictional setup-time decision; no live treatment effects or
 // credit are invented. Existing course and concurrent tasks advance normally.
 const completed=advance(call,start+15);
 const outcome=completed?'Setup attempt recorded; no equipment or medication administered.':'Setup interrupted by a change in the simulated call; no equipment or medication administered.';
 const event={time:call.time,sceneLabel:'Equipment setup attempt — '+name,equipmentAttempt:{name,reason,start,startCount,startSequence,elapsed:call.time-start,completed,priorStage},...condition(call)};
 call.events.push(event);
 if(completed)show(event,name+' • '+outcome,true);
 else item(byId('notes'),'li',stamp(call.time)+' • '+name+' • '+outcome);
 intendedBagItem=null;
};
byId('bagItemDialog').addEventListener('close',()=>{if(byId('bagItemDialog').open)return;intendedBagItem=null;byId('bagDecisionPanel').hidden=true;byId('equipmentPracticeBody').hidden=false;});
