(function(root){
'use strict';
const cases={
normal:{title:'Normal cerebral circulation',mechanism:'Blood delivers oxygen and glucose to brain tissue. Neurons communicate through organized electrical activity.',clues:'Baseline neurologic function varies by patient.',priority:'Establish the patient’s usual function and assess for new deficits.',risk:'Normal appearance does not exclude early illness.'},
ischemic:{title:'Ischemic stroke',mechanism:'An obstructed cerebral artery reduces blood flow downstream. Tissue may become ischemic and may eventually infarct.',clues:'Sudden facial weakness, arm weakness, speech difficulty, visual changes or imbalance may occur.',priority:'Use the local stroke screen, establish last known well, check glucose, notify the receiving facility and expedite transport.',risk:'Prehospital symptoms cannot reliably distinguish ischemic from hemorrhagic stroke.'},
hemorrhagic:{title:'Hemorrhagic stroke',mechanism:'A ruptured vessel releases blood into or around the brain. Bleeding can injure tissue, increase pressure and impair perfusion.',clues:'Sudden focal deficits, severe headache, vomiting or altered mental status may occur.',priority:'Support ABCs, establish last known well, check glucose, use the local stroke pathway and expedite transport.',risk:'Headache is not always present; imaging is needed to distinguish stroke types.'},
seizure:{title:'Seizure',mechanism:'Abnormal excessive or synchronous neuronal activity can disrupt normal brain function. Seizures may be focal or generalized.',clues:'Convulsions, staring, altered awareness or focal movements may occur; postictal confusion is possible.',priority:'Protect from injury, assess airway and ventilation, check glucose, note duration and follow local seizure protocols.',risk:'A convulsive seizure lasting five minutes or recurrent seizures without recovery warrants urgent treatment per protocol.'},
icp:{title:'Increased intracranial pressure',mechanism:'The rigid skull limits expansion. Increased volume from swelling or bleeding may raise intracranial pressure and impair cerebral perfusion.',clues:'Declining mental status, headache, vomiting or pupillary changes may occur.',priority:'Prevent hypoxia and hypotension, reassess neurologic status and expedite appropriate transport per protocol.',risk:'Cushing’s triad (hypertension or widening pulse pressure, bradycardia and irregular respirations) is a late warning sign; its absence does not exclude elevated ICP.'}
};
if(typeof module==='object'&&module.exports)module.exports=cases;
if(!root.document)return;
const lab=root.document.getElementById('neuro-lab');if(!lab)return;
const q=id=>lab.querySelector('#'+id), sel=q('neuroCondition'), btn=q('neuroMotion'), pref=root.matchMedia('(prefers-reduced-motion: reduce)');
let paused=pref.matches;
function render(){
 const key=Object.hasOwn(cases,sel.value)?sel.value:'normal',d=cases[key];
 lab.dataset.condition=key;
 for(const k of ['title','mechanism','clues','priority','risk'])q('neuro-'+k).textContent=d[k];
 q('neuroDiagramLabel').textContent=({normal:'Normal perfusion',ischemic:'Reduced downstream perfusion',hemorrhagic:'Bleeding into brain tissue',seizure:'Abnormal neuronal activity',icp:'Swelling in a rigid skull'})[key];
 lab.classList.toggle('neuro-paused',paused);
 btn.textContent=paused?'Play animation':'Pause animation';btn.setAttribute('aria-pressed',String(!paused));
}
sel.addEventListener('change',()=>{q('neuroFeedback').textContent='';render()});
btn.addEventListener('click',()=>{paused=!paused;render()});
if(pref.addEventListener)pref.addEventListener('change',e=>{paused=e.matches;render()});
lab.querySelectorAll('[data-neuro-answer]').forEach(b=>b.addEventListener('click',()=>{q('neuroFeedback').textContent=b.dataset.neuroAnswer==='no'?'Correct. Stroke type requires imaging; use the stroke pathway and avoid delaying transport to guess the type.':'Not quite. Symptoms overlap; brain imaging is needed to distinguish ischemic and hemorrhagic stroke.'}));
render();
})(typeof window!=='undefined'?window:globalThis);