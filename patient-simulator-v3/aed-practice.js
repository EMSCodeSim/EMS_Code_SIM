'use strict';
// Independent AED skills station. This case models respiratory failure and
// respiratory arrest, not pulseless cardiac arrest. The trainer cannot shock,
// alter, grade or document the actual fictional patient or advance call time.
const aedDialog=byId('aedPracticeDialog'),aedBody=byId('aedPracticeBody');
const aedLocations=[
  ['rightUpper','Patient’s right upper chest'],
  ['leftLateral','Patient’s left lateral ribs, below armpit'],
  ['center','Center of sternum'],
  ['abdomen','Upper abdomen']
];
let aedStage=0,aedMode='',aedPads=new Set(),aedPadError=false;
function aedButton(parent,label,fn,id,primary=false){
  const button=item(parent,'button',label);button.type='button';if(id)button.id=id;if(primary)button.className='primary';button.onclick=fn;return button;
}
function renderAedPractice(){
  aedBody.replaceChildren();
  const trainer=item(aedBody,'div','');trainer.className='aed-trainer';
  const header=item(trainer,'strong','AED TRAINER');header.className='tag';
  const screen=item(trainer,'div','');screen.className='aed-lcd';screen.setAttribute('role','status');screen.id='aedTrainerStatus';
  const stages=['Select practice','AED off','Prepare chest','Attach pads','Clear for analysis',aedMode==='shock'?'Shock advised':'No shock advised','Clear for shock','Shock delivered','Practice complete'];
  screen.textContent=stages[aedStage];
  const buttons=item(aedBody,'div','');buttons.className='aed-buttons';
  function next(){aedStage++;renderAedPractice();}
  if(aedStage===0){
    item(aedBody,'p','Select a separate adult cardiac-arrest manikin practice. CPR is underway in this fictional drill. Nothing here shocks or changes the current patient.');
    aedButton(buttons,'Practice shock-advised sequence',()=>{aedMode='shock';next();},'aedShockCase',true);
    aedButton(buttons,'Practice no-shock sequence',()=>{aedMode='no-shock';next();},'aedNoShockCase');
  }else if(aedStage===1){
    item(aedBody,'p','Power on the training AED. Follow its prompts while minimizing interruptions to CPR.');
    aedButton(buttons,'Power on AED',next,'aedPower',true);
  }else if(aedStage===2){
    item(aedBody,'p','Prepare the manikin’s chest for adult pads.');
    aedButton(buttons,'Expose and dry chest',next,'aedPrep',true);
  }else if(aedStage===3){
    item(aedBody,'p','Tap two locations for anterior-lateral pad placement. The manikin faces you.');
    const map=item(aedBody,'div','');map.className='aed-map';map.innerHTML='<svg viewBox="0 0 300 300" role="img" aria-label="Front view of training manikin torso, patient right is viewer left"><path d="M116 20V45L65 62Q40 74 30 113L18 238H70L80 149 88 280H212L220 149 230 238H282L270 113Q260 74 235 62L184 45V20Z" fill="#bea9a3" stroke="#e6d4c8" stroke-width="3"/><path d="M104 77Q130 72 150 86Q170 72 196 77M150 90V191M88 173Q150 198 212 173" fill="none" stroke="#997e77" stroke-width="2"/><text x="74" y="18" fill="#c1e5ee" font-size="13" text-anchor="middle">Patient R</text><text x="226" y="18" fill="#c1e5ee" font-size="13" text-anchor="middle">Patient L</text></svg>';
    for(const [id,label] of aedLocations){
      const selected=aedPads.has(id),button=aedButton(map,selected?'PAD':'＋',()=>{if(selected)aedPads.delete(id);else if(aedPads.size<2)aedPads.add(id);aedPadError=false;renderAedPractice();},null);
      button.dataset.aedPad=id;button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(selected));button.disabled=!selected&&aedPads.size===2;
    }
    if(aedPadError)item(aedBody,'p','Review pad positioning. For this anterior-lateral practice, use the patient’s right upper chest and left lateral ribs below the armpit. Tap a pad again to move it.');
    const check=aedButton(buttons,'Check pad placement',()=>{if(aedPads.has('rightUpper')&&aedPads.has('leftLateral'))next();else{aedPadError=true;renderAedPractice();}},'aedCheckPads',true);
    check.disabled=aedPads.size!==2;
  }else if(aedStage===4){
    item(aedBody,'p','Pads attached. Ensure everyone is clear of the practice manikin for device analysis.');
    aedButton(buttons,'All clear • Analyze',next,'aedAnalyze',true);
  }else if(aedStage===5){
    item(aedBody,'p',aedMode==='shock'?'The simulated AED advises a shock. Clear everyone again before delivering the training shock.':'The simulated AED does not advise a shock. Resume CPR promptly.');
    if(aedMode==='shock')aedButton(buttons,'All clear for shock',next,'aedClearShock',true);
    else aedButton(buttons,'Resume CPR',()=>{aedStage=8;renderAedPractice();},'aedResume',true);
  }else if(aedStage===6){
    aedButton(buttons,'Deliver simulated shock',next,'aedDeliver',true);
  }else if(aedStage===7){
    item(aedBody,'p','The training shock is complete. Resume CPR without delay.');
    aedButton(buttons,'Resume CPR',next,'aedResume',true);
  }else{
    item(aedBody,'p','Practice sequence complete. Continue following device prompts and your resuscitation protocol in real care. This was independent of the patient call.');
    aedButton(buttons,'Practice again',()=>{resetAedPractice();renderAedPractice();},'aedReset');
    aedButton(buttons,'Return to equipment',()=>aedDialog.close(),'aedDone',true);
    const source=item(aedBody,'a','AHA adult basic life support guidance');source.href='https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-basic-life-support/';source.target='_blank';source.rel='noopener noreferrer';
  }
}
function resetAedPractice(){aedStage=0;aedMode='';aedPads.clear();aedPadError=false;}
function openAedPractice(){
  if(call.finished||call.bvm||call.stopped||aedDialog.open)return;
  resetAedPractice();renderAedPractice();aedDialog.showModal();
}
byId('closeAedPractice').onclick=()=>aedDialog.close();
aedDialog.addEventListener('close',()=>{resetAedPractice();aedBody.replaceChildren();});

// A learner may document a patient-care intention without shocking the
// patient or borrowing information/credit from the independent AED drill.
byId('recordAedIntent').onclick=()=>{
 if(call.finished||call.stopped||call.bvm)return;
 aedDialog.close();
 inspectBagItem('AED & pads',bagCategories.find(g=>g.id==='assessment'));
 byId('bagItemInfo').textContent='AED manikin practice is separate. No patient action recorded.';
 openBagIntent();
};
