'use strict';
(function(){
const scenes=[
 {title:'At the senior center',setting:'Alex begins assessing Jo, a resident who told a staff member she felt unwell. Jo keeps looking at the door. Staff member Pat waits nearby.',speaker:'Jo',line:'“I am supposed to meet my daughter. She doesn’t know what’s happening.”',choices:[
  {label:'“Your daughter can wait. Let’s stop talking about that.”',feedback:'Jo looks away. Morgan says, “We can acknowledge what matters while Alex keeps assessing her. Try a different response.”'},
  {label:'“You’re worried she won’t know where you are. Would you like us to help you reach her?”',feedback:'Jo nods. “Yes. That’s what I’m worried about.” Alex continues the assessment.',right:true},
  {label:'“I’ll promise her you’ll be back for dinner.”',feedback:'Alex says, “We cannot know that yet. Offer help without promising an outcome.”'}]},
 {title:'Clarify what happened',setting:'With Jo’s permission, Pat offers more information while Alex reassesses. You need to keep observations and unknowns separate.',speaker:'Pat',line:'“I found Jo sitting down. She said she felt faint before I got here. I didn’t see what happened.”',choices:[
  {label:'“You saw her faint, so I’ll tell Alex that.”',feedback:'Pat shakes their head. “I didn’t see it.” Morgan says, “Report only what we actually know.”'},
  {label:'“I’ll write that she definitely didn’t faint.”',feedback:'Morgan says, “That isn’t established either. Uncertainty is useful information.”'},
  {label:'“You found her sitting; she reported feeling faint before you arrived, and you didn’t witness the event. Is that right?”',feedback:'Pat confirms the details. Alex thanks you for a concise, accurate update.',right:true}]},
 {title:'Coordinate the plan',setting:'Alex explains why further evaluation is recommended. Jo agrees but wants someone to let her daughter know. Pat offers to call.',speaker:'Morgan Chen',line:'“Jo wants Pat’s help. Let’s make sure everyone understands the plan without sharing information she hasn’t agreed to share.”',choices:[
  {label:'“Jo, what would you like Pat to tell your daughter? I’ll confirm the plan with Alex.”',feedback:'Jo tells Pat what she wants shared. Morgan confirms the plan with Alex and the team prepares to continue care.',right:true},
  {label:'“I’ll share everything from the assessment with the whole room.”',feedback:'Morgan says, “Keep personal information private. Ask Jo what she wants shared and with whom.”'},
  {label:'“Let’s wait until her daughter reaches the center, no matter how long it takes.”',feedback:'Alex says, “We can coordinate the call while continuing care. Don’t introduce an unnecessary delay.”'}]}
];
if(typeof module==='object'&&module.exports){module.exports=scenes;return;}
const $=id=>document.getElementById(id);let index=0,confirmed=false,finished=false;
const key='emscodesim.harbor-city.holiday.v1';
const add=(tag,value,cls)=>{const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e;};
function begin(){index=0;confirmed=false;finished=false;$('intro').hidden=true;$('result').hidden=true;$('story-return').hidden=true;$('story-return').removeAttribute('href');$('scene').hidden=false;render();}
function render(){confirmed=false;const s=scenes[index];$('step-label').textContent='Conversation '+(index+1)+' of '+scenes.length;$('progress').value=index;$('scene-title').textContent=s.title;$('setting').textContent=s.setting;$('dialogue').replaceChildren(add('strong',s.speaker,'speaker'),document.createTextNode(s.line));$('choices').replaceChildren();$('feedback').textContent='';$('next').hidden=true;for(const c of s.choices){const b=add('button',c.label);b.type='button';b.onclick=()=>{if(confirmed)return;$('feedback').textContent=c.feedback;if(!c.right){b.disabled=true;return;}confirmed=true;for(const choice of $('choices').children)choice.disabled=true;$('next').hidden=false;$('next').textContent=index===scenes.length-1?'Finish assignment →':'Continue →';$('next').focus();};$('choices').append(b);}$('scene-title').focus();}
function finish(){if(finished)return;finished=true;$('scene').hidden=true;$('result').hidden=false;let message='Assignment complete for this session. Browser storage unavailable.';try{const parsed=JSON.parse(localStorage.getItem(key)||'0');const count=Number.isInteger(parsed)&&parsed>=0?Math.min(100000,parsed+1):1;localStorage.setItem(key,JSON.stringify(count));message='Completed '+count+' '+(count===1?'time':'times')+' on this browser.';}catch(e){}$('save-status').textContent=message;window.Station24Story?.finish('holiday');$('result-title').focus();}
$('start').addEventListener('click',begin);$('replay').addEventListener('click',begin);$('next').addEventListener('click',()=>{if(!confirmed||finished)return;if(index===scenes.length-1)finish();else{index++;render();}});
})();
