(function(root){
'use strict';
const cases={
normal:{title:'Normal breathing',mechanism:'Air reaches the alveoli and oxygen crosses into pulmonary capillaries while carbon dioxide crosses in the opposite direction.',sounds:'Vesicular over peripheral fields',effort:'Usually unlabored',exchange:'Effective in this illustration',warning:'Normal sounds alone do not exclude illness.',narrow:12,expand:1,fluid:0,air:0,gas:1},
asthma:{title:'Asthma',mechanism:'Bronchoconstriction, inflammation and mucus narrow lower airways. Expiratory flow may be limited, with air trapping and ventilation–perfusion mismatch.',sounds:'Often expiratory wheeze; may become quiet',effort:'May be prolonged expiration and increased effort',exchange:'Ventilation may be impaired',warning:'A quiet chest with severe distress can mean critically limited airflow, not improvement.',narrow:4,expand:.65,fluid:0,air:0,gas:.45},
edema:{title:'Pulmonary edema',mechanism:'Fluid in the interstitium and alveoli impairs oxygen transfer and may reduce lung compliance.',sounds:'Often crackles; sometimes wheeze',effort:'May be increased; orthopnea possible',exchange:'Oxygenation may be impaired',warning:'Assess breathing, oxygenation and perfusion together; crackles are not specific to edema.',narrow:12,expand:.72,fluid:1,air:0,gas:.32},
pneumo:{title:'Pneumothorax',mechanism:'Air in the pleural space reduces the pressure gradient that keeps the lung expanded. The affected lung may partially collapse.',sounds:'May be diminished or absent on affected side',effort:'May be increased, with sudden dyspnea or pain',exchange:'Ventilation on affected side may fall',warning:'Worsening distress with circulatory compromise raises concern for tension physiology, an emergency. This diagram does not model tension.',narrow:12,expand:.48,fluid:0,air:1,gas:.38}
};
if(typeof module==='object'&&module.exports)module.exports=cases;
if(!root.document)return;
const lab=root.document.getElementById('resp-body-lab');if(!lab)return;
const q=id=>lab.querySelector('#'+id), select=q('respCondition'), motion=q('respMotion'), preference=root.matchMedia('(prefers-reduced-motion: reduce)');
let paused=preference.matches;
function draw(){
 const d=cases[select.value]||cases.normal;
 for(const k of ['title','mechanism','sounds','effort','exchange','warning'])q('resp-'+k).textContent=d[k];
 lab.dataset.condition=select.value;
 lab.classList.toggle('resp-paused',paused);
 lab.style.setProperty('--resp-expand',String(d.expand));
 lab.style.setProperty('--resp-gas',String(d.gas));
 q('respAirway').setAttribute('stroke-width',String(d.narrow));
 q('respFluid').setAttribute('opacity',String(d.fluid));
 q('respPleural').setAttribute('opacity',String(d.air));
 motion.textContent=paused?'Play animation':'Pause animation';motion.setAttribute('aria-pressed',String(!paused));
}
select.addEventListener('change',()=>{q('respFeedback').textContent='';draw()});
motion.addEventListener('click',()=>{paused=!paused;draw()});
if(preference.addEventListener)preference.addEventListener('change',e=>{paused=e.matches;draw()});
lab.querySelectorAll('[data-resp-answer]').forEach(b=>b.addEventListener('click',()=>{q('respFeedback').textContent=b.dataset.respAnswer==='yes'?'Correct. A silent or very quiet chest in a distressed asthma patient can indicate dangerously poor airflow.':'Not necessarily. Evaluate the patient’s effort, air movement, mental status and oxygenation rather than assuming less wheezing means recovery.'}));
draw();
})(typeof window!=='undefined'?window:globalThis);
