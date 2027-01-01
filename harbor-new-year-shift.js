'use strict';
(function(){
const scenes=[
  {
    "title": "Who saw what?",
    "setting": "At Juniper Recreation Center, Alex is assessing Casey, an adult visitor who felt unwell. Staff member Robin found Casey seated near the entrance. Another visitor, Devon, heard a crash out of sight.",
    "speaker": "Robin",
    "line": "“Devon said Casey must have fallen. I found Casey sitting right here.”",
    "choices": [
      {
        "label": "“So you both witnessed a fall.”",
        "feedback": "Robin says, “No, we did not.” Morgan asks you to separate the two accounts."
      },
      {
        "label": "“Robin found Casey seated. Devon heard a sound. Did either of you actually see a fall?”",
        "feedback": "Neither witnessed a fall. Morgan confirms the source of each detail.",
        "right": true
      },
      {
        "label": "“Then no fall happened.”",
        "feedback": "Alex reminds you that an unwitnessed event is unknown, not ruled out."
      }
    ]
  },
  {
    "title": "Listen to Casey",
    "setting": "Alex continues the assessment. Casey is awake, speaking and worried about being late to meet a friend. You have a moment to clarify the account without interrupting care.",
    "speaker": "Casey",
    "line": "“I felt strange when I stood up. I don’t know what happened right after.”",
    "choices": [
      {
        "label": "“You fell because you stood up too fast.”",
        "feedback": "Morgan says, “That explanation is not established. Try an open question.”"
      },
      {
        "label": "“The staff can tell us everything; you don’t need to.”",
        "feedback": "Casey has their own perspective. Ask directly and respectfully."
      },
      {
        "label": "“Can you tell me what you remember before and after feeling strange? We can help you contact your friend if you want.”",
        "feedback": "Casey describes the available history and asks for help letting the friend know. Alex keeps assessing.",
        "right": true
      }
    ]
  },
  {
    "title": "Report the uncertainty",
    "setting": "Alex asks for a concise update before continuing the plan of care. You have a patient account and two separate witness accounts.",
    "speaker": "Alex Rivera",
    "line": "“Give me the facts and the limits of what we know.”",
    "choices": [
      {
        "label": "“Casey reports feeling strange on standing; Robin found Casey seated and Devon heard a sound. A fall is uncertain.”",
        "feedback": "Alex confirms your update and explains the need for further evaluation to Casey.",
        "right": true
      },
      {
        "label": "“Confirmed fall with a known cause.”",
        "feedback": "Alex says neither the event nor cause is confirmed. Report the available history."
      },
      {
        "label": "“Nothing to report because nobody saw a fall.”",
        "feedback": "Morgan says the reported symptom and observations still matter. Include them honestly."
      }
    ]
  }
];
if(typeof module==='object'&&module.exports){module.exports=scenes;return;}
const $=id=>document.getElementById(id);let index=0,confirmed=false,finished=false;
const key='emscodesim.harbor-city.new-year.v1';
const add=(tag,value,cls)=>{const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e;};
function begin(){index=0;confirmed=false;finished=false;$('intro').hidden=true;$('result').hidden=true;$('story-return').hidden=true;$('story-return').removeAttribute('href');$('scene').hidden=false;render();}
function render(){confirmed=false;const s=scenes[index];$('step-label').textContent='Conversation '+(index+1)+' of '+scenes.length;$('progress').value=index;$('scene-title').textContent=s.title;$('setting').textContent=s.setting;$('dialogue').replaceChildren(add('strong',s.speaker,'speaker'),document.createTextNode(s.line));$('choices').replaceChildren();$('feedback').textContent='';$('next').hidden=true;for(const c of s.choices){const b=add('button',c.label);b.type='button';b.onclick=()=>{if(confirmed)return;$('feedback').textContent=c.feedback;if(!c.right){b.disabled=true;return;}confirmed=true;for(const choice of $('choices').children)choice.disabled=true;$('next').hidden=false;$('next').textContent=index===scenes.length-1?'Finish assignment →':'Continue →';$('next').focus();};$('choices').append(b);}$('scene-title').focus();}
function finish(){if(finished)return;finished=true;$('scene').hidden=true;$('result').hidden=false;let message='Assignment complete for this session. Browser storage unavailable.';try{const parsed=JSON.parse(localStorage.getItem(key)||'0');const count=Number.isInteger(parsed)&&parsed>=0?Math.min(100000,parsed+1):1;localStorage.setItem(key,JSON.stringify(count));message='Completed '+count+' '+(count===1?'time':'times')+' on this browser.';}catch(e){}$('save-status').textContent=message;window.Station24Story?.finish('new-year');$('result-title').focus();}
$('start').addEventListener('click',begin);$('replay').addEventListener('click',begin);$('next').addEventListener('click',()=>{if(!confirmed||finished)return;if(index===scenes.length-1)finish();else{index++;render();}});
})();

