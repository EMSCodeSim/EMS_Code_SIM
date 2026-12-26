'use strict';
// Native dialogs trap keyboard/pointer interaction. Mirror the shared
// workspace controls inside each care dialog and dispatch the canonical
// handlers, rather than opening separate copies of tools or chart data.
const modalWorkspaceIds=['fieldAssessment','focusAssessment','physical','instrument','pulseDialog','interview','teamDialog','transfer','radio','therapy','equipmentReviewDialog','bagItemDialog','aedPracticeDialog'];
let workspaceSwitching=false;
const modalWorkspaceDocks=new Map();
const modalTargets=[
 ['assess','Assess','[data-workspace=assess]'],
 ['talk','Talk','#openTalk'],
 ['bag','Equipment','[data-workspace=bag]'],
 ['crew','Crew','[data-workspace=crew]'],
 ['transport','Transport','[data-workspace=transport]'],
 ['chart','Chart','[data-workspace=chart]']
];
function modalArea(dialog){
 if(['fieldAssessment','focusAssessment','physical','pulseDialog'].includes(dialog.id))return 'assess';
 if(dialog.id==='interview')return 'talk';
 if(dialog.id==='teamDialog')return 'crew';
 if(['transfer','radio'].includes(dialog.id))return 'transport';
 if(['therapy','equipmentReviewDialog','bagItemDialog','aedPracticeDialog'].includes(dialog.id))return 'bag';
 return document.querySelector('#workspaceDock [aria-current=true]')?.dataset.workspace||'assess';
}
function syncModalDocks(){
 const blocked=workspaceSwitching||call.finished||call.stopped||Boolean(call.bvm)||Boolean(aiPending);
 for(const [dialog,nav] of modalWorkspaceDocks){
  if(!dialog.open)continue;
  nav.querySelector('.modal-dock-clock').textContent='+'+stamp(call.time);
  const message=nav.querySelector('.modal-dock-message');
  message.textContent=aiPending?'Wait for the reply or choose Use local response now.':call.bvm||call.stopped?'Return to ventilation or emergency care.':['instrument','pulseDialog','physical','therapy','transfer','equipmentReviewDialog','bagItemDialog','aedPracticeDialog'].includes(dialog.id)?'Switching cancels unfinished tool work; recorded findings stay.':'Switch care screens without advancing the call.';
  for(const b of nav.querySelectorAll('button')){
    b.disabled=blocked;
    if(b.dataset.modalDestination==='response')b.hidden=byId('dockResponse').hidden;
    if(b.dataset.modalDestination==='transport'){const arrived=Boolean(call.trip&&call.time>=call.trip.due);b.querySelector('span').textContent=arrived?'Handoff':'Transport';b.dataset.arrived=String(arrived);b.setAttribute('aria-label',arrived?'Handoff':'Transport');}
    if(b.dataset.modalDestination==='talk'){
     const badge=b.querySelector('.modal-talk-badge'),root=byId('talkBadge');
     badge.hidden=root.hidden;badge.textContent=root.textContent;
     b.setAttribute('aria-label',root.hidden?'Talk':'Talk, '+root.textContent+' messages');
    }
    if(b.dataset.modalDestination==='assess'){
      b.dataset.viewChange=String(byId('workspaceDock').querySelector('[data-workspace=assess]').dataset.viewChange==='true');
    }
    if(!['patient','response'].includes(b.dataset.modalDestination))b.setAttribute('aria-current',String(b.dataset.modalDestination===modalArea(dialog)));
  }
 }
}
async function switchModalWorkspace(target,event){
 if(workspaceSwitching||call.finished||call.stopped||call.bvm||aiPending)return;
 const source=event.currentTarget.closest('dialog');
 if(!source?.open)return;
 // The selected direct assessment/Talk tab stays in its current mode.
 if(target==='talk'&&source.id==='interview'){
   if(focusedHistoryMode!=='all')setFocusedHistory('all');
   return;
 }
 if(target==='assess'&&source.id==='fieldAssessment'){
   byId('assessmentOverview').click();
   return;
 }
 workspaceSwitching=true;syncModalDocks();
 try{
   // Save the same unsent Talk draft that Back saves; every other modal's
   // normal close event cancels unfinished measurements/preparation and media.
   if(byId('interview').open)saveTalkDraft();
   const open=modalWorkspaceIds.map(byId).filter(dialog=>dialog?.open);
   // Close the topmost dialog first, then its parents. Await close handlers
   // before opening another view so stale callbacks cannot reopen an old tool.
   const ordered=[source,...open.filter(d=>d!==source)];
   const closed=ordered.map(dialog=>new Promise(resolve=>{
     dialog.addEventListener('close',resolve,{once:true});
     dialog.close();
   }));
   await Promise.all(closed);
   if(call.finished||call.stopped||call.bvm)return;
   const canonical=target==='patient'?byId('backToPatient'):target==='response'?byId('dockResponse'):document.querySelector('#workspaceDock '+modalTargets.find(([id])=>id===target)[2]);
   if(canonical&&!canonical.disabled)canonical.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:event.detail}));
 }finally{workspaceSwitching=false;syncModalDocks();}
}
for(const id of modalWorkspaceIds){
 const dialog=byId(id);if(!dialog)continue;
 const nav=item(dialog,'nav','');nav.className='modal-workspace-dock';nav.setAttribute('aria-label','Care screen navigation');
 const status=item(nav,'div','');status.className='modal-dock-status';
 item(status,'strong','+00:00').className='modal-dock-clock';
 const message=item(status,'small','');message.className='modal-dock-message';message.setAttribute('role','status');
 const response=item(status,'button','Response');response.type='button';response.hidden=true;response.dataset.modalDestination='response';response.setAttribute('aria-label','Response: reassess patient');response.onclick=e=>switchModalWorkspace('response',e);
 const patient=item(status,'button','Patient ↑');patient.type='button';patient.dataset.modalDestination='patient';patient.setAttribute('aria-label','Return to patient view');patient.onclick=e=>switchModalWorkspace('patient',e);
 const buttons=item(nav,'div','');buttons.className='modal-dock-buttons';
 for(const [target,label,selector] of modalTargets){
   const button=item(buttons,'button','');button.type='button';button.dataset.modalDestination=target;button.setAttribute('aria-label',label);
   const original=document.querySelector('#workspaceDock '+selector);
   if(original?.querySelector('svg'))button.append(original.querySelector('svg').cloneNode(true));
   const caption=item(button,'span',target==='bag'?'Equip':label);if(target==='transport')caption.className='modal-transport-label';
   if(target==='talk'){const badge=item(button,'small','');badge.hidden=true;badge.className='modal-talk-badge';}
   button.onclick=e=>switchModalWorkspace(target,e);
 }
 modalWorkspaceDocks.set(dialog,nav);
}
const modalDockObserver=new MutationObserver(syncModalDocks);
for(const dialog of modalWorkspaceDocks.keys())modalDockObserver.observe(dialog,{attributes:true,attributeFilter:['open']});
modalDockObserver.observe(byId('clock'),{childList:true,characterData:true,subtree:true});
modalDockObserver.observe(byId('dockResponse'),{attributes:true,attributeFilter:['hidden','disabled']});
modalDockObserver.observe(byId('talkBadge'),{attributes:true,childList:true,subtree:true});
modalDockObserver.observe(byId('workspaceDock').querySelector('[data-workspace=assess]'),{attributes:true,attributeFilter:['data-view-change']});
syncModalDocks();
