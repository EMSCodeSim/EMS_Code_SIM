(function(root){
  'use strict';
  // Deliberately qualitative teaching bands, not a validated patient model.
  function model(value){
    const loss=Math.max(0,Math.min(40,Number(value)||0));
    if(loss===0)return {loss,stage:'Baseline',hr:'Baseline',bp:'Baseline',skin:'Warm, usual color',mental:'Alert',perfusion:'Adequate in this model',message:'The heart pumps blood through the lungs and systemic circulation.'};
    if(loss<15)return {loss,stage:'Early volume loss',hr:'May rise',bp:'May remain normal',skin:'May appear unchanged',mental:'Often alert',perfusion:'May begin to decline',message:'Reduced circulating volume can reduce venous return and stroke volume. Compensation may mask early shock.'};
    if(loss<30)return {loss,stage:'Compensatory response',hr:'Often increased',bp:'May remain normal',skin:'May become cool or clammy',mental:'Possible anxiety or restlessness',perfusion:'Reduced',message:'Tachycardia and vasoconstriction may preserve pressure even as tissue perfusion declines.'};
    return {loss,stage:'Severe volume loss',hr:'Often markedly increased',bp:'May fall',skin:'Often cool, pale or clammy',mental:'Possible confusion or decreased alertness',perfusion:'Markedly reduced',message:'Compensation may fail. Inadequate oxygen delivery threatens organ function; urgent hemorrhage control and definitive care are essential.'};
  }
  if(typeof module==='object'&&module.exports)module.exports={model};
  if(!root.document)return;
  const doc=root.document, lab=doc.getElementById('shock-lab');
  if(!lab)return;
  const find=id=>lab.querySelector('#'+id);
  const slider=find('shockLoss'), advance=find('shockAdvance'), control=find('shockControl'), reset=find('shockReset'), motion=find('shockMotion');
  let controlled=false, paused=root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function render(){
    const d=model(slider.value);
    for(const k of ['stage','hr','bp','skin','mental','perfusion','message'])find('shock-'+k).textContent=d[k];
    find('shockPercent').textContent=d.loss+'%';
    find('shockVolume').style.width=(100-d.loss)+'%';
    find('shockVolume').parentElement.setAttribute('aria-valuenow',String(100-d.loss));
    lab.style.setProperty('--flow-opacity',String(Math.max(.25,1-d.loss/48)));
    lab.style.setProperty('--beat-duration',String(Math.max(.45,1.1-d.loss/70))+'s');
    lab.classList.toggle('shock-paused',paused);
    lab.classList.toggle('shock-controlled',controlled);
    lab.classList.toggle('shock-bleeding',d.loss>0&&!controlled);
    slider.disabled=controlled;
    advance.disabled=controlled||d.loss>=40;
    control.disabled=controlled||d.loss===0;
    motion.textContent=paused?'Play animation':'Pause animation';
    motion.setAttribute('aria-pressed',String(!paused));
    find('shockState').textContent=controlled?'Bleeding controlled in this model. Existing blood loss remains; reassess and transport.':d.loss===0?'No simulated bleeding. Move the slider or advance the scenario.':'Simulated bleeding ongoing. Control the source without waiting for hypotension.';
  }
  slider.addEventListener('input',render);
  advance.addEventListener('click',()=>{if(!controlled){slider.value=String(Math.min(40,Number(slider.value)+5));render()}});
  control.addEventListener('click',()=>{if(Number(slider.value)>0){controlled=true;render()}});
  reset.addEventListener('click',()=>{controlled=false;slider.value='0';render()});
  motion.addEventListener('click',()=>{paused=!paused;render()});
  const preference=root.matchMedia('(prefers-reduced-motion: reduce)');
  if(preference.addEventListener)preference.addEventListener('change',e=>{paused=e.matches;render()});
  lab.querySelectorAll('[data-shock-answer]').forEach(button=>button.addEventListener('click',()=>{
    find('shockFeedback').textContent=button.dataset.shockAnswer==='yes'?'Correct. Normal blood pressure does not rule out shock. Assess perfusion and trends, control bleeding and follow local protocols.':'Not quite. Compensatory mechanisms may maintain blood pressure despite reduced tissue perfusion.';
  }));
  render();
})(typeof window!=='undefined'?window:globalThis);
