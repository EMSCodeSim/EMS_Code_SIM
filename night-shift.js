'use strict';
const cases=[
  {
    "district": "north",
    "name": "North District",
    "time": "22:14",
    "message": "Unit 24, respond to North District, Willow Court apartments, building C. Caller reports a 68-year-old who fell. The patient is awake. Use the west entrance; staff will meet you there.",
    "questions": [
      [
        "Which building?",
        "Building C",
        "Building A",
        "Building B"
      ],
      [
        "What was reported?",
        "An awake 68-year-old after a fall",
        "An unconscious teenager",
        "A 45-year-old with chest discomfort"
      ],
      [
        "Where should you enter?",
        "West entrance",
        "East loading dock",
        "Main gate"
      ]
    ]
  },
  {
    "district": "market",
    "name": "Market District",
    "time": "23:08",
    "message": "Unit 24, Market District, Pine Plaza food hall, second floor. Caller reports an adult with difficulty breathing. Security will meet you at the north doors. Fire crew is also responding.",
    "questions": [
      [
        "Which floor?",
        "Second floor",
        "Ground floor",
        "Third floor"
      ],
      [
        "What was the reported complaint?",
        "Difficulty breathing",
        "An ankle injury",
        "A headache"
      ],
      [
        "Who will meet you, and where?",
        "Security at the north doors",
        "Police at the south doors",
        "A manager at the loading bay"
      ]
    ]
  },
  {
    "district": "east",
    "name": "East District",
    "time": "00:26",
    "message": "Unit 24, East District, Juniper Recreation Center, court 2. Caller reports a 15-year-old who injured an ankle. A coach is with the patient. Bring your equipment through the gym entrance.",
    "questions": [
      [
        "Which court?",
        "Court 2",
        "Court 1",
        "Court 3"
      ],
      [
        "What is the reported age?",
        "15 years",
        "9 years",
        "25 years"
      ],
      [
        "Who is with the patient?",
        "A coach",
        "A security guard",
        "A neighbor"
      ]
    ]
  },
  {
    "district": "docks",
    "name": "Docks District",
    "time": "01:42",
    "message": "Unit 24, Docks District, Beacon Warehouse, bay 4. Caller reports an adult worker with a hand injury. The site supervisor reports the machinery has been shut down. Confirm scene safety on arrival; use the marked pedestrian gate.",
    "questions": [
      [
        "Which bay?",
        "Bay 4",
        "Bay 1",
        "Bay 7"
      ],
      [
        "What did the caller report?",
        "A hand injury",
        "A fall from a roof",
        "A breathing problem"
      ],
      [
        "Which entry point was given?",
        "Marked pedestrian gate",
        "Vehicle ramp",
        "Unmarked side door"
      ]
    ]
  },
  {
    "district": "west",
    "name": "West District",
    "time": "03:17",
    "message": "Unit 24, West District, Alder Senior Center, room 12. Staff reports a 74-year-old with dizziness. A nurse is with the patient. Use the covered main entrance.",
    "questions": [
      [
        "Which room?",
        "Room 12",
        "Room 21",
        "Room 10"
      ],
      [
        "Which complaint was reported?",
        "Dizziness",
        "Shoulder pain",
        "Vomiting"
      ],
      [
        "Who is with the patient?",
        "A nurse",
        "A coach",
        "A security guard"
      ]
    ]
  },
  {
    "district": "harbor",
    "name": "Harbor District",
    "time": "05:03",
    "message": "Unit 24, Harbor District, Lighthouse Hotel, lobby. Caller reports a 42-year-old with abdominal pain. The front desk has requested an ambulance. The hotel driveway is closed; approach the public drop-off area.",
    "questions": [
      [
        "Where is the patient reported?",
        "Hotel lobby",
        "Room 402",
        "Hotel kitchen"
      ],
      [
        "What was the complaint?",
        "Abdominal pain",
        "Back pain",
        "Chest discomfort"
      ],
      [
        "Where should the crew approach?",
        "Public drop-off area",
        "Closed hotel driveway",
        "Staff parking garage"
      ]
    ]
  }
];
function shuffled(items, rng=Math.random){const copy=items.slice();for(let i=copy.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;}
function chooseShift(data,rng=Math.random){return shuffled(data,rng).slice(0,4).sort((a,b)=>data.indexOf(a)-data.indexOf(b));}
function optionsFor(question,rng=Math.random){return shuffled(question.slice(1),rng);}
(function(){
const $=id=>document.getElementById(id);
const speechAvailable=typeof window.speechSynthesis!=='undefined'&&typeof window.SpeechSynthesisUtterance==='function';
let shift=[],call=0,question=0,correct=0,answered=0,locked=false,history=[],speechToken=0;
function stopSpeech(){speechToken++;if(speechAvailable)window.speechSynthesis.cancel();$('audio').textContent='▶ Listen to dispatch';}
function showText(){ $('transcript').hidden=false; $('toggle').textContent='Hide dispatch text';$('toggle').setAttribute('aria-expanded','true');}
function stats(){ $('callCount').textContent=(call+1)+'/4';$('score').textContent=answered?Math.round(correct/answered*100)+'%':'—';$('progress').value=answered;}
function start(){stopSpeech();shift=chooseShift(cases);call=0;question=0;correct=0;answered=0;history=[];locked=false;$('welcome').hidden=true;$('finish').hidden=true;$('play').hidden=false;loadCall();}
function loadCall(){stopSpeech();question=0;locked=false;const c=shift[call];document.querySelectorAll('.map .pin').forEach(p=>p.classList.toggle('active',p.id==='pin-'+c.district));$('district').textContent=c.name+' · active call';$('clock').textContent=c.time;$('status').textContent='Dispatch received · call '+(call+1)+' of 4';$('transcript').textContent=c.message;showText();$('audioNote').textContent=speechAvailable?'':'Device speech is unavailable; use the transcript.';$('begin').hidden=false;$('quiz').hidden=true;$('next').hidden=true;stats();$('consoleTitle').focus();}
function renderQuestion(){locked=false;const q=shift[call].questions[question];$('begin').hidden=true;$('quiz').hidden=false;$('questionCount').textContent='Relay '+(question+1)+' of 3';$('question').textContent=q[0];$('feedback').textContent='';$('next').hidden=true;$('answers').replaceChildren();for(const label of optionsFor(q)){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>answer(label,b));$('answers').append(b);}$('question').focus();}
function answer(label,button){if(locked)return;locked=true;const c=shift[call],q=c.questions[question],ok=label===q[1];answered++;if(ok)correct++;history.push({call:c.name,prompt:q[0],chosen:label,expected:q[1],ok});for(const b of $('answers').children){b.disabled=true;if(b.textContent===q[1])b.classList.add('correct');else if(b===button)b.classList.add('wrong');}$('feedback').textContent=ok?'Confirmed. '+q[1]+'.':'Correction from dispatch: '+q[1]+'. Repeat back to confirm.';stats();$('next').textContent=question<2?'Next detail →':call<3?'Next call →':'Finish shift →';$('next').hidden=false;$('next').focus();}
function advance(){if(!locked)return;if(question<2){question++;renderQuestion();}else if(call<3){call++;loadCall();}else finish();}
function finish(){if(!$("finish").hidden)return;stopSpeech();if(window.HarborCityProgress)window.HarborCityProgress.record("radio",correct);if(window.Station24Story)window.Station24Story.finish("radio");$('play').hidden=true;$('finish').hidden=false;$('status').textContent='Unit 24 · shift complete';$('district').textContent='Unit 24 · off duty';document.querySelectorAll('.map .pin').forEach(p=>p.classList.remove('active'));$('clock').textContent='06:00';$('result').textContent=correct+' / 12 details relayed accurately. '+(correct===12?'Perfect readback.':correct>=9?'Solid shift. Review the details below.':'Review the missed details and try another shift.');$('report').replaceChildren();const missed=history.filter(x=>!x.ok);if(!missed.length){const li=document.createElement('li');li.textContent='All four calls relayed accurately.';$('report').append(li);}else for(const row of missed){const li=document.createElement('li');li.textContent=row.call+' — '+row.prompt+' You said: '+row.chosen+'. Dispatch reported: '+row.expected+'.';$('report').append(li);}$('finishHeading').focus();}
$('start').addEventListener('click',start);$('restart').addEventListener('click',start);$('begin').addEventListener('click',()=>{stopSpeech();$('transcript').hidden=true;$('toggle').textContent='Show dispatch text';$('toggle').setAttribute('aria-expanded','false');renderQuestion();});$('next').addEventListener('click',advance);$('toggle').setAttribute('aria-controls','transcript');$('toggle').addEventListener('click',()=>{if($('transcript').hidden)showText();else{$('transcript').hidden=true;$('toggle').textContent='Show dispatch text';$('toggle').setAttribute('aria-expanded','false');}});
$('audio').disabled=!speechAvailable;$('audio').addEventListener('click',()=>{if(!speechAvailable||!shift.length)return;if($('audio').textContent==='■ Stop audio'){stopSpeech();return;}stopSpeech();const token=speechToken;const u=new SpeechSynthesisUtterance(shift[call].message);u.lang='en-US';u.rate=.94;$('audio').textContent='■ Stop audio';u.onend=()=>{if(token===speechToken)$('audio').textContent='▶ Listen to dispatch';};u.onerror=()=>{if(token!==speechToken)return;$('audio').textContent='▶ Listen to dispatch';$('audioNote').textContent='Audio could not play. The full written dispatch is available.';showText();};try{window.speechSynthesis.speak(u);}catch(e){u.onerror();}});
window.addEventListener('pagehide',stopSpeech);
})();