'use strict';

// Authored responses are always used first. AI may classify unmatched fictional
// questions; only an authored response can establish a scenario fact.
const prompts = {
  complaint: 'What’s going on?',
  breathing: 'How is your breathing now?',
  onset: 'When did this start?',
  trigger: 'What were you doing?',
  medical: 'Any medical history?',
  meds: 'What medications do you take?',
  rescue: 'Have you tried your inhaler?',
  allergies: 'Any allergies?',
  hospital: 'Hospitalized for this before?',
  tube: 'Ever needed a breathing tube?',
  pain: 'Any chest pain?',
  food: 'When did you last eat?',
  fever: 'Any fever?',
  name: 'What’s your name?',
  orientationPlace:'Where are you right now?',
  orientationTime:'What date or day is it today?',
  orientationEvent:'Do you know what happened to you?',
  baseline: 'How was she before this?'
};
const patterns = [
  ['orientationPlace', /\b(where (are we|are you)|what (place|location) (is this|are we in)|do you know where)\b/],
  ['orientationTime', /\b(what (day|date|month|year|time) (is it|is today|is this)|do you know (the date|what day|what month|what year|what time))\b/],
  ['orientationEvent', /\b(do you know what happened|what happened to you|why (are we|are you) here|why (did you call|are you in the ambulance))\b/],
  ['name', /\b(name|who are you|what (?:should|can|may) i call you|what do you go by|identify yourself)\b/],
  ['allergies', /\ballerg/],
  ['tube', /intubat|breathing tube|ventilator/],
  ['hospital', /hospital|admitted|admission/],
  ['fever', /fever|temperature/],
  ['pain', /pain|hurt|chest tight/],
  ['food', /\b(eat|ate|food|meal|oral intake|drink)\b/],
  ['rescue', /inhaler|albuterol|puffs?|tried|did (that|it) help|how many times|what (helps|helped|relieves|makes? (?:it|this|your breathing) better)|palliat/],
  ['meds', /\b(meds?|medications?|medicines?|prescriptions?|drugs?)\b/],
  ['medical', /asthma|medical|conditions?|history|health problems|happen(ed)? before|had (?:it|this) before/],
  ['baseline', /baseline|normal|before this|before she/],
  ['trigger', /trigger|were .*doing|walking|wind|dust|what (?:makes|made|causes?|caused) (?:it|this|your breathing|your symptoms) (?:worse|start)|aggravating|provok/],
  ['onset', /when|how long|onset|start|how did .*start/],
  ['breathing', /breath|feeling|worse|better|feel now|feel like|doing now|how are you|describe (?:it|the feeling|your symptoms)|how (?:severe|bad) (?:is|are)|severity/],
  ['complaint', /what.*(wrong|happen|going on|matter|problem|symptoms)|chief complaint|what brings you|tell me|why.*call/]
];
const reviewTopics = {
  name:'patient name', meds:'medication name', food:'last oral intake',
  onset:'onset', trigger:'circumstances', medical:'medical history',
  rescue:'inhaler use and response', allergies:'allergies', hospital:'prior hospitalizations',
  tube:'previous intubation'
};
const witness = {trigger:0,rescue:1,baseline:2};
let speaker = 'Patient';
const talkDrafts = new Map();
const contacts = {'Patient':'askPatient','Friend':'askFriend','Partner':'askPartner','Dispatch':'askDispatch','Fire crew':'askFire'};
const allTalk = [];
const unsolicited = new Set();
let unread = 0;
function appendTalk(role,text,time=call.time,kind='reply'){
  const log=byId('dialogue');
  const row=item(log,'p',stamp(time)+' • '+(role==='You'?'You: ':role+': ')+text);
  row.className=role==='You'?'student':role.toLowerCase().replace(' ','-');
  row.dataset.time=String(time);
  const later=[...log.children].find(child=>Number(child.dataset.time)>time);
  if(later)log.insertBefore(row,later);
  allTalk.push({role,text,time,kind});
  log.scrollTop=log.scrollHeight;
  if(role!=='You'&&['unprompted','background'].includes(kind)&&!byId('interview').open)unread++;
  updateTalkBadge();
}
function updateTalkBadge(){
  byId('talkBadge').hidden=unread===0;
  byId('talkBadge').textContent=unread+' new';
  byId('openTalk').setAttribute('aria-label',unread?'Talk, '+unread+' unread messages':'Talk');
}
function spontaneousTalk(){
  if(call.finished||contactTime===undefined)return;
  function once(key,when,role,text){
    if(when&&!unsolicited.has(key)){unsolicited.add(key);appendTalk(role,text,call.time,'unprompted');}
  }
  // Local scripted role messages are tied to elapsed simulated time, never
  // reveal unmeasured vitals and never make treatment decisions for students.
  once('dispatchCheck',call.time>=60,'Dispatch','Medic 2, confirm whether you need additional resources.');
  const e=condition(call);
  once('patientConcern',call.time>=90&&!e.critical&&!e.exhausted,'Patient','I’m worried. Is someone coming to help?');
  once('crowd',call.time>=120&&!call.trip,'Friend','A few people are stopping to watch. Do you want more space?');
  once('dispatchUpdate',call.started.als!==undefined,'Dispatch',call.reactiveVariant?'ALS request acknowledged. Simulated resource ETA '+stamp(reactiveCases[call.reactiveVariant].alsEta)+'.':'ALS request received. No arrival time confirmed.');
  if(call.reactiveVariant&&call.started.als!==undefined)once('dispatchResource',call.time>=call.started.als+reactiveCases[call.reactiveVariant].alsEta,'Dispatch','ALS resource available for coordination. Confirm the location or rendezvous; no automatic treatment is provided.');
  once('fireCheck',call.time>=180&&!call.trip,'Fire crew','Available over the radio for coordination if needed.');
}
function crewReply(role){
  if(role==='Partner') return call.pending ? 'Still working on '+partnerTasks[call.pending.key][0].toLowerCase()+'.'+((call.partnerQueue||[]).length?' Next: '+call.partnerQueue.map(task=>partnerTasks[task.key][0]).join(', ')+'.':'')+' I will report when each task is complete.' : call.assignments.at(-1)?.result ? 'My latest completed report is in the patient chart and conversation.' : 'Available. Tell me which task you want, or use Assign task.';
  if(role==='Dispatch'){const left=call.reactiveVariant&&call.started.als!==undefined?call.started.als+reactiveCases[call.reactiveVariant].alsEta-call.time:null;return left!==null?(left>0?'Simulated ALS ETA '+stamp(left)+'.':'ALS resource available for coordination.'):(call.started.als!==undefined?'ALS request is logged. No arrival time confirmed.':'Medic 2, dispatch copies. Request resources using Home → Crew & resources.');}
  return call.trip?'Your transport has departed; we remain on scene.':'Copy. Use Home → Crew & resources and scene controls to arrange assistance and access.';
}


function answerQuestion(topic,e,role=speaker) {
  const facts = scenario.conversationFacts;
  if (['Partner','Dispatch','Fire crew'].includes(role)) return [null,crewReply(role)];
  if (role === 'Friend') {
    const friend = scenario.sceneExperience.contacts.bystander;
    const index = witness[topic];
    if (index === undefined) return [null,friend.fallback.replace(/^Friend: /,'')];
    return [topic,friend.facts[index].answer.replace(/^Friend: /,'')];
  }
  if (e.exhausted) return [null,"[No verbal response]"];
  if (e.critical) return [null,facts.severePhrase];
  const breathing = e.clip === 'improved' ? facts.improvingPhrase :
    e.clip === 'worsening' ? facts.worseningPhrase :
    call.started.bronchodilator ? facts.stabilizingPhrase : facts.severityDescription;
  const replies = {
    name:profile.name, complaint:breathing, breathing,
    orientationPlace:call.trip?(call.time>=call.trip.due?'At the hospital.':'In the ambulance.'):'Riverside Park.',
    orientationTime:'Tuesday, April 14, 2026. It’s afternoon.',
    orientationEvent:'I was walking and then had trouble breathing.',
    onset:'About 20 minutes before you arrived.',
    trigger:facts.trigger, medical:'I have asthma.',
    meds:'I use an ' + profile.medications[0] + '.',
    rescue:'About ' + profile.inhalerAttempts + ' times today… barely helped.',
    allergies:profile.allergies === 'NKDA' ? 'No drug allergies that I know of.' : profile.allergies,
    hospital:'Twice… for my breathing.',
    tube:profile.previousIntubation ? 'Yes.' : 'No… never.',
    pain:facts.chestPain, fever:facts.fever, food:facts.lastOralIntake
  };
  if (!replies[topic]) return [null,'Could you ask that another way?'];
  if (e.clip === 'worsening') {
    const brief = {orientationPlace:call.trip?(call.time>=call.trip.due?'Hospital.':'Ambulance.'):'Riverside Park.',orientationTime:'Tuesday… April 14, 2026.',orientationEvent:'Walking… couldn’t breathe.',trigger:'Walking… dusty outside.',rescue:'Three times… no relief.',medical:'Asthma.',
      onset:'Twenty minutes… before you came.',meds:'Albuterol.',hospital:'Twice.',breathing:'Getting… tired.',
      complaint:'Harder… to breathe.',pain:'Tight… no pain.',food:'Sandwich… three hours ago.',allergies:'No known drug allergies.'};
    return [topic,brief[topic] || replies[topic]];
  }
  return [topic,replies[topic]];
}

function draftConversationQuestion(question,topic){
  if(call.stopped||call.bvm||call.finished)return;
  const input=byId('question');input.value=question;input.dataset.draftText=question;input.dataset.draftTopic=topic||'';input.focus();
}
function saveTalkDraft(){
  const input=byId('question');
  if(input.value.trim()){
    talkDrafts.set(speaker,{text:input.value,topic:input.dataset.draftText===input.value?input.dataset.draftTopic:null});
  }else talkDrafts.delete(speaker);
}
function chooseSpeaker(name) {
  if(byId('interview').open)saveTalkDraft();
  clearTalkOrder();
  speaker = name;
  const input=byId('question'),draft=talkDrafts.get(name);input.removeAttribute('aria-invalid');if(!aiPending)byId('talkAiStatus').hidden=true;
  delete input.dataset.draftText;delete input.dataset.draftTopic;
  input.value=draft?.text||'';
  if(draft?.topic){input.dataset.draftText=draft.text;input.dataset.draftTopic=draft.topic;}
  const friend = speaker === 'Friend';
  const nonPatient = ['Partner','Dispatch','Fire crew'].includes(speaker);
  for(const [name,id] of Object.entries(contacts)) byId(id).setAttribute('aria-pressed',String(speaker===name));
  byId('questionLabel').textContent='Message '+speaker.toLowerCase();
  input.placeholder='Message '+speaker.toLowerCase()+'…';
  byId('talkContext').textContent = '+' + stamp(call.time) + ' • ' + speaker +
    (call.started.transport ? ' • En route or hospital' : '');
  renderTalkTasks();
  const options = byId('suggestions');
  options.replaceChildren();
  if(nonPatient){
    const question=({Partner:'What is your status?',Dispatch:'Any status from dispatch?','Fire crew':'Can you coordinate scene support?'})[speaker];
    item(options,'button',question).onclick=()=>draftConversationQuestion(question,null);
    return;
  }
  for (const topic of Object.keys(prompts)) {
    if (friend ? !Object.hasOwn(witness,topic) : topic === 'baseline') continue;
    const question = friend ? {trigger:'What happened?',rescue:'Did she try her inhaler?',baseline:prompts.baseline}[topic] : prompts[topic];
    const button = item(options,'button',question);
    button.dataset.topic = topic;
    button.onclick = () => draftConversationQuestion(question,topic);
  }
}

let aiPending=null;
let scriptedOnly=false;
// Guard obvious direct identifiers before even recording or transmitting a question.
// This is not de-identification; the visible fictional-data warning still applies.
const identifyingText = q => /[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b\d{3}-\d{2}-\d{4}\b|(?:\+?1[ .-]?)?\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}\b|\b(?:mrn|medical record number|ssn|social security number|dob|date of birth)\s*(?:[:=#]|is)?\s*\d/i.test(q);
function updateTalkMode(){
  byId("talkLocalOnly").setAttribute("aria-pressed",String(scriptedOnly));
  byId("talkAiNotice").textContent=scriptedOnly?"Scripted replies only; no conversation AI request is sent. Do not enter real patient details.":"AI-assisted replies are on. Unmatched questions and selected role may go to AI. Do not enter real patient details.";
}
const topicAllowlist={
  Patient:Object.keys(prompts).filter(k=>k!=='baseline'),
  Friend:Object.keys(witness),Partner:['status'],Dispatch:['status'],'Fire crew':['status']
};
const crewRole=role=>['Partner','Dispatch','Fire crew'].includes(role);
const statusQuestion=q=>/status|available|help|resource|crew|als|coordinate|update|report|arriv/i.test(q);
// Only submitting another message is locked while a batch is resolving. The
// student can leave Talk, work on the patient, or draft to another recipient.
function lockTalk(locked){
  const stopped=Boolean(call.finished||call.stopped||call.bvm);
  for(const id of Object.values(contacts))byId(id).disabled=stopped||(id==='askFriend'&&Boolean(call.started.transport));
  byId('question').disabled=stopped;
  byId('askForm').querySelector('button').disabled=stopped||locked;
  byId('talkLocalOnly').disabled=stopped||locked;
  for(const button of byId('suggestions').querySelectorAll('button'))button.disabled=stopped;
  byId('cancelTalkAi').hidden=!locked;renderTalkTasks();
  if(typeof syncModalDocks==='function')syncModalDocks();
}
let pendingTalkOrder=null;
function clearTalkOrder(){pendingTalkOrder=null;byId('talkOrder').hidden=true;}
function partnerInstruction(text){
  const q=text.trim().toLowerCase().replace(/[’]/g,"'").replace(/^[“"']|[”"']$/g,'').replace(/[,;:]+/g,' ').trim();
  if(/\b(?:not|never|stop|cancel|don't|do not|if|unless|whether|did you|have you|are you|when|what|how|why)\b/.test(q))return null;
  if(!/^(?:(?:please|partner|hey|emt|can you|could you|would you|will you|i need you to|i want you to)\s+)*(?:get|take|obtain|check|measure|listen|request|call|ask|start|apply|give|put|place|administer|grab|assess|bring|do|run|prepare)\b/.test(q)&&!/\+/.test(q))return null;
  const matches=[
    ['monitor',/vital signs|\bvitals\b|pulse ox|spo₂|spo2|oxygen (?:saturation|level|sat(?:uration)?|reading)|blood pressure|\bbp\b|\bheart rate\b|\brespiratory rate\b/],
    ['lungs',/lung sounds|listen to (?:both |the )?lungs|auscultat/],
    ['als',/\bals\b|advanced life support/],
    ['oxygen',/\boxygen\b(?!\s+(?:saturation|level|sat(?:uration)?|reading))|non.rebreather|nasal cannula/]
  ];
  const keys=matches.map(([key,rule])=>({key,index:q.search(rule)})).filter(match=>match.index>=0).sort((a,b)=>a.index-b.index).map(match=>match.key);
  return {keys,stretcher:/\bstretcher\b|\bcot\b/.test(q)};
}
function renderTalkTasks(){
  const root=byId('talkTasks'),tasks=byId('talkTaskButtons'),manage=byId('talkManageTask');
  if(!root)return;
  root.hidden=speaker!=='Partner'||Boolean(call.finished||call.bvm||call.stopped);
  if(root.hidden)return;
  tasks.replaceChildren();
  const locked=Boolean(call.pending);
  for(const [key,[label]] of Object.entries(partnerTasks)){
    const b=item(tasks,'button',label);b.type='button';b.dataset.talkTask=key;
    b.disabled=locked||Object.hasOwn(call.started,key);
    b.onclick=()=>{clearTalkOrder();proposeTalkOrder('Please '+label.toLowerCase(),key);};
  }
  manage.hidden=!call.pending;manage.disabled=false;manage.onclick=openPartnerTasks;
}
function proposeTalkOrder(question,explicitKey){
  if(speaker!=='Partner'||identifyingText(question))return false;
  const order=explicitKey?{keys:[explicitKey],stretcher:false}:partnerInstruction(question);
  if(!order)return false;
  if(!order.keys.length){
    appendTalk('You',question,call.time,'question');
    appendTalk('Partner',order.stretcher?'Stretcher setup is available in Transport. No task has started.':'That task is not modeled for me. Choose an available task below.',call.time,'reply');return true;
  }
  if(call.pending||order.keys.some(key=>Object.hasOwn(call.started,key))||call.stopped||call.bvm||call.finished){
    appendTalk('You',question,call.time,'question');appendTalk('Partner',call.pending?'I am already on an assignment. Cancel it or wait for my report.':'At least one requested task is unavailable or already started. No task accepted; revise the order.',call.time,'reply');return true;
  }
  const labels=order.keys.map(key=>partnerTasks[key][0]+(key==='oxygen'?' (verify device and settings)':''));
  pendingTalkOrder={question,keys:order.keys};
  byId('talkOrderText').textContent='Confirm partner '+(labels.length===1?'task':'tasks, in order')+': '+labels.join(' → ')+'. '+order.keys.reduce((total,key)=>total+partnerTasks[key][1],0)+' simulated seconds, concurrent with your actions.'+(order.stretcher?' Stretcher setup is separate in Transport; only the listed tasks are being confirmed.':'')+(order.keys.includes('oxygen')?' No task starts until oxygen setup is reviewed.':'');
  byId('confirmTalkOrder').textContent=labels.length===1?'Confirm task':'Confirm tasks';
  byId('talkOrder').hidden=false;byId('confirmTalkOrder').scrollIntoView({block:'center',inline:'nearest'});return true;
}
function announcePartnerTasks(tasks){
  for(const [index,task] of tasks.entries()){
    const label=task.plan?.label||partnerTasks[task.key][0];
    const message=(index?'Queued: ':'Accepted: ')+label;
    appendTalk('Partner',message,call.time,'reply');item(byId('notes'),'li',stamp(call.time)+' • Partner '+message.charAt(0).toLowerCase()+message.slice(1));
  }
  updatePartner();updateFieldChart();
}
document.getElementById('confirmTalkOrder').onclick=()=>{
  const order=pendingTalkOrder;clearTalkOrder();if(!order||call.pending||order.keys.some(key=>Object.hasOwn(call.started,key))||call.stopped||call.bvm||call.finished)return;
  appendTalk('You',order.question,call.time,'question');
  if(order.keys.includes('oxygen')){appendTalk('Partner','Which oxygen device should I prepare? No task starts until you confirm setup.',call.time,'reply');openTreatment('oxygen',true,order.keys);return;}
  const tasks=delegateTasks(call,order.keys.map(key=>({key})));
  if(tasks)announcePartnerTasks(tasks);
};
document.getElementById('cancelTalkOrder').onclick=clearTalkOrder;
document.getElementById('interview').addEventListener('close',clearTalkOrder);
// Routing identifies an authored answer; intent separately controls what that
// answer can establish in the worksheet. In particular a current snapshot
// must not be silently promoted to severity or a longitudinal time course.
function breathingQuestionIntent(question=''){
  const q=question.toLowerCase().replace(/[’]/g,"'");
  if(/\b(?:how (?:severe|bad)|severity|(?:on|using) (?:a |the )?scale|(?:rate|score) (?:your|the|this|it))\b/.test(q))return 'severity';
  if(/\b(?:is|are|do)\b.*\b(?:better|worse)\s*[?.!]*$/.test(q))return 'course';
  if(/\b(?:getting (?:better|worse)|(?:better or worse|worse or better)|(?:become|been|grown|gotten) (?:better|worse)|(?:better|worse) (?:than|since|over)|(?:has|have|how) .*\b(?:changed|improved|worsened|progressed)|(?:course|progression|over time)|(?:is|are) .*\b(?:improving|worsening|changing)|(?:is|are|do) .*\b(?:better|worse) (?:now|today)|(?:is|does) .*\b(?:medicine|medication|treatment) (?:help|helping|working))\b/.test(q))return 'course';
  if(/\b(?:describe|quality|what (?:kind|type) of|what .*feel(?:s)? like|how .*feel(?:s)? like|what does it feel like)\b/.test(q))return 'quality';
  return 'snapshot';
}
// Witnesses have just three authored facts. Match them separately from the
// patient's broad history patterns, and explicitly abstain from asking AI to
// guess unsupported details (e.g. diagnosing asthma from witnessed inhaler use).
function friendTopic(q){
  if(/\b(?:baseline|last known (?:well|normal)|(?:was|did) she (?:feel |seem |look )?(?:okay|fine|well|normal|sick)|how was she before|usual health|normal before|well before)\b/.test(q))return 'baseline';
  if(/\b(?:inhaler|puffs?|did she (?:try|take|use) (?:her|anything)|what did she (?:try|take|use))\b/.test(q))return 'rescue';
  if(/\b(?:medical history|health problems|conditions?|asthma|allerg\w*|meds?|medications?|hospital|fever|name|food|ate|eat|previous diagnosis|diagnosed)\b/.test(q))return 'witness-unavailable';
  if(/\b(?:what (?:happened|was she doing|were you doing|did you see)|where (?:were you|was she)|when|how long|onset|start(?:ed)?|trigger|before this|walking|suddenly)\b/.test(q))return 'trigger';
  return undefined;
}
function topicFor(question,role){
  const q=question.toLowerCase().replace(/[’]/g,"'");
  if(role==='Friend')return friendTopic(q);
  // A question asking an inhaler's name is not a request for the patient's
  // name. Never use the medication name implied by the learner's wording as
  // evidence; the authored answer must supply it.
  if(!/\ballerg/.test(q)&&/\b(?:what|which|name|called)\b/.test(q)&&/\b(?:inhaler|meds?|medication|medications|medicine|medicines|prescription|drug)\b/.test(q)&&
    /\b(?:name|called|which|what (?:kind|type)|what (?:is|are) (?:your|the)|what (?:inhaler|meds?|medications?|medicines?|prescriptions?|drugs?))\b/.test(q)){
    return role==='Friend'?'rescue':/\b(?:tried|used|taken|take today|how many|last dose)\b/.test(q)&&!/\b(?:name|called|which)\b/.test(q)?'rescue':'meds';
  }
  const preceding=call.events.filter(e=>e.key==='history'&&e.speaker===role&&e.topic).at(-1);
  if(role==='Patient'&&preceding?.topic==='rescue'&&/\b(?:what(?:'s| is) (?:its name|it called)|which one(?: is it)?)\b/i.test(q))return 'meds';
  let topic=patterns.find(([,rule])=>rule.test(q))?.[0];
  if(role==='Patient'&&call.started.bronchodilator!==undefined&&/\b(?:medicine|medication|treatment|nebulizer|breathing treatment)\b/.test(q)&&/\b(?:helping|helped|working|better)\b/.test(q))topic='breathing';
  // Explicit comparison and severity questions can otherwise hit broad
  // history/onset patterns. Preserve distinct authored trigger, rescue,
  // medication and orientation topics.
  if(role==='Patient'&&['course','severity','quality'].includes(breathingQuestionIntent(q))&&
    /\b(?:breath\w*|feel(?:ing|s)?|symptoms?|tight(?:ness)?|it|this)\b/.test(q)&&
    [undefined,'baseline','onset','complaint','breathing'].includes(topic))topic='breathing';
  return topic;
}
// Capture answer candidates and consent at the exact fictional time of each
// submitted question. Delayed classification never reads a newer patient's
// state, advances the clock later, or resets the current view.
function stageQuestion(question,topic,role){
  const e=act(call,'history');
  if(!e)return null;
  const crew=crewRole(role);
  let [answered,reply]=answerQuestion(topic,e,role);
  const known=crew?statusQuestion(question):Boolean(answered)||topic==='witness-unavailable'||(role==='Patient'&&(e.exhausted||e.critical));
  if(crew&&!known)reply='I only have the information provided by this simulated call. Ask about my status.';
  appendTalk('You',question,e.time,'question');
  Object.assign(e,{speaker:role,question});
  const job={e,role,question,answered,reply,done:false,choices:new Map(topicAllowlist[role].map(key=>[key,answerQuestion(key,e,role)]))};
  if(known||scriptedOnly){
    completeTalkJob(job,answered,reply,false);
    show(e,role+': '+reply);
    return null;
  }
  show(e,'Question sent to '+role+'; response pending.',true);
  return job;
}
function completeTalkJob(job,answered=job.answered,reply=job.reply,refresh=true){
  if(job.done)return;
  job.done=true;
  const {e,role}=job;
  Object.assign(e,{topic:answered,speaker:role,reply});
  markFindingDocumented(e);
  const delayed=e.time!==call.time;
  appendTalk(role,reply+(delayed?' (Reply to '+stamp(e.time)+' question.)':''),call.time,byId('interview').open?'reply':'background');
  if(!refresh)return;
  // Reply belongs to its original time. Do not show() an old patient snapshot
  // or scroll/steal focus while the student is working in another panel.
  item(byId('notes'),'li',stamp(call.time)+' • '+role+': '+reply+(delayed?' (Question '+stamp(e.time)+')':''));
  updateFieldChart();
  if(typeof updateWorkspace==='function')updateWorkspace();
}
function finishPendingTalk(){
  const batch=aiPending;
  if(!batch)return;
  batch.cancelled=true;batch.controller?.abort();
  for(const job of batch.jobs)completeTalkJob(job);
  aiPending=null;lockTalk(false);
  byId('talkAiStatus').hidden=false;byId('talkAiStatus').textContent='AI fallback unavailable or canceled. Using the local response.';
}
async function resolveTalkBatch(jobs){
  if(!jobs.length)return;
  const status=byId('talkAiStatus'),batch={jobs,controller:null,cancelled:false};
  aiPending=batch;lockTalk(true);
  status.hidden=false;status.textContent='Finding a response… You can continue care.';
  for(const job of jobs){
    if(batch.cancelled||aiPending!==batch||call.finished)break;
    const {role,question}=job,crew=crewRole(role),controller=new AbortController();batch.controller=controller;
    const timer=setTimeout(()=>controller.abort(),12000);
    let {answered,reply}=job;
    try{
      const response=await fetch('/.netlify/functions/field-talk-fallback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role,question,consent:true}),signal:controller.signal});
      if(!response.ok)throw Error();
      const data=await response.json();
      if(![...topicAllowlist[role],'unknown','clarify'].includes(data.topic))throw Error();
      if(batch.cancelled||aiPending!==batch||call.finished)break;
      if(job.choices.has(data.topic)){
        [answered,reply]=job.choices.get(data.topic);
        if(crew)answered=null;
        status.textContent='AI matched your question to a scripted response.';
      }else{
        answered=null;
        reply=data.topic==='clarify'?'Could you ask that another way?':'I don’t have that information.';
        status.textContent='No authored fact answered that question.';
      }
    }catch{
      if(batch.cancelled||aiPending!==batch)break;
      status.textContent='AI fallback unavailable or canceled. Using the local response.';
    }finally{clearTimeout(timer);}
    if(batch.cancelled||aiPending!==batch||call.finished)break;
    completeTalkJob(job,answered,reply);
  }
  if(aiPending===batch){aiPending=null;lockTalk(false);}
}

function openInterview() {
  const dialog = byId('interview');
  byId('talkLocalOnly').onclick=()=>{scriptedOnly=!scriptedOnly;updateTalkMode();byId('talkAiStatus').hidden=true;};
  byId('cancelTalkAi').onclick=finishPendingTalk;
  dialog.oncancel=()=>saveTalkDraft();
  byId('askFriend').disabled = Boolean(call.started.transport);
  for(const [name,id] of Object.entries(contacts)) byId(id).onclick=()=>chooseSpeaker(name);
  unread=0;updateTalkBadge();
  const locked=Boolean(call.stopped||call.bvm||call.finished);
  byId('talkPaused').hidden=!locked;
  byId('askForm').hidden=locked;
  byId('talkAiControls').hidden=locked;
  byId('talkAiNotice').hidden=locked;
  byId('talkRules').hidden=locked;
  updateTalkMode();
  byId('suggestions').hidden=locked;
  byId('leaveTalk').onclick = () => {saveTalkDraft();dialog.close();};
  const input=byId('question');input.removeAttribute('maxlength');
  byId('askForm').onsubmit = async event => {
    event.preventDefault();
    const question = byId('question').value.trim();
    if (!question) return;
    if(aiPending||call.finished||call.stopped||call.bvm)return;
    const input=byId('question');const draftTopic=input.dataset.draftText===question?input.dataset.draftTopic:null;
    delete input.dataset.draftText;delete input.dataset.draftTopic;
    const status=byId('talkAiStatus');status.hidden=true;
    if(identifyingText(question)){talkDrafts.delete(speaker);status.hidden=false;status.textContent='Please remove identifying details and ask a fictional question. Nothing was sent.';input.value='';return;}
    if(question.length>600){status.hidden=false;status.textContent='Keep each message to 600 characters or fewer. Nothing was sent; shorten your message and try again.';input.setAttribute('aria-invalid','true');return;}
    clearTalkOrder();
    if(proposeTalkOrder(question)){talkDrafts.delete(speaker);input.value='';return;}
    const role=speaker;
    const parts=question.match(/[^?]+(?:\?|$)/g)?.map(p=>p.trim().replace(/^[,;]+\s*/,'')).filter(Boolean)||[question];
    if(parts.length>3){byId('talkAiStatus').hidden=false;byId('talkAiStatus').textContent='Ask up to three questions at a time. Nothing was sent; revise your message and try again.';input.setAttribute('aria-invalid','true');input.focus({preventScroll:true});return;}
    if(parts.some(part=>part.length>180)){status.hidden=false;status.textContent='Keep each question to 180 characters or fewer. Nothing was sent; shorten your message and try again.';input.setAttribute('aria-invalid','true');return;}
    input.removeAttribute('aria-invalid');
    talkDrafts.delete(role);input.value='';
    const jobs=[];
    for(const part of parts){if(call.stopped||call.bvm||call.finished)break;const job=stageQuestion(part,parts.length===1&&draftTopic?draftTopic:topicFor(part,role),role);if(job)jobs.push(job);}
    byId('talkContext').textContent='+'+stamp(call.time)+' • '+speaker;
    if(jobs.length)await resolveTalkBatch(jobs);

  };
  chooseSpeaker('Patient');
  byId('talkQuestionIdeas').open=false;byId('focusHistoryTools').open=false;byId('talkExtras').open=false;
  dialog.showModal();
  lockTalk(Boolean(aiPending));
  byId('dialogue').scrollTop = byId('dialogue').scrollHeight;
}

function interviewReview() {
  const exchanges = call.events.filter(e => e.key === 'history');
  const covered = new Set(exchanges.map(e => e.topic));
  const missed = Object.keys(reviewTopics).filter(topic => !covered.has(topic));
  byId('missed').textContent = missed.length ? 'Details not established: ' +
    missed.map(key => reviewTopics[key]).join(', ') + '.' : 'All interview topics in this review were covered.';
  for(const e of [...allTalk].sort((a,b)=>a.time-b.time)) item(byId('exchanges'),'p',stamp(e.time)+' • '+e.role+': '+e.text);
}
