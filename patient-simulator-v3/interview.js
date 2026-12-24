'use strict';

// Keep the interview deterministic and local. A topic counts only if the speaker
// actually provided the information. Prompts bypass free-text matching.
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
  baseline: 'How was she before this?'
};
const patterns = [
  ['name', /\b(name|who are you)\b/],
  ['allergies', /\ballerg/],
  ['tube', /intubat|breathing tube|ventilator/],
  ['hospital', /hospital|admitted|admission/],
  ['fever', /fever|temperature/],
  ['pain', /pain|hurt|chest tight/],
  ['food', /\b(eat|ate|food|meal|oral intake|drink)\b/],
  ['rescue', /inhaler|albuterol|puffs?|tried|did (that|it) help|how many times/],
  ['meds', /\b(meds?|medications?|medicines?|prescriptions?|drugs?)\b/],
  ['medical', /asthma|medical|conditions?|history|health problems|happen(ed)? before/],
  ['baseline', /baseline|normal|before this|before she/],
  ['trigger', /trigger|were .*doing|walking|wind|dust/],
  ['onset', /when|how long|onset|start|how did .*start/],
  ['breathing', /breath|feeling|worse|better|feel now|doing now|how are you/],
  ['complaint', /what.*(wrong|happen|going on|matter|problem)|tell me|why.*call/]
];
const reviewTopics = {
  onset:'onset', trigger:'circumstances', medical:'medical history',
  rescue:'inhaler use and response', allergies:'allergies', hospital:'prior hospitalizations',
  tube:'previous intubation'
};
const witness = {trigger:0,rescue:1,baseline:2};
let speaker = 'Patient';

function answerQuestion(topic,e) {
  const facts = scenario.conversationFacts;
  if (speaker === 'Friend') {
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
    const brief = {trigger:'Walking… dusty outside.',rescue:'Three times… no relief.',medical:'Asthma.',
      onset:'Twenty minutes… before you came.',meds:'Albuterol.',hospital:'Twice.',breathing:'Getting… tired.',
      complaint:'Harder… to breathe.',pain:'Tight… no pain.',food:'Sandwich… three hours ago.',allergies:'No known drug allergies.'};
    return [topic,brief[topic] || replies[topic]];
  }
  return [topic,replies[topic]];
}

function chooseSpeaker(name) {
  speaker = name;
  const friend = speaker === 'Friend';
  byId('askPatient').setAttribute('aria-pressed',String(!friend));
  byId('askFriend').setAttribute('aria-pressed',String(friend));
  byId('talkContext').textContent = '+' + stamp(call.time) + ' • ' + speaker +
    (call.started.transport ? ' • Friend stayed on scene' : '') + ' • ' + condition(call).appearance;
  const options = byId('suggestions');
  options.replaceChildren();
  for (const topic of Object.keys(prompts)) {
    if (friend ? !Object.hasOwn(witness,topic) : topic === 'baseline') continue;
    const question = friend ? {trigger:'What happened?',rescue:'Did she try her inhaler?',baseline:prompts.baseline}[topic] : prompts[topic];
    const button = item(options,'button',question);
    button.dataset.topic = topic;
    button.onclick = () => ask(question,topic);
  }
}

function ask(question,topic) {
  const e = act(call,'history');
  if (!e) return;
  const [answered,reply] = answerQuestion(topic,e);
  Object.assign(e,{topic:answered,speaker,question,reply});
  const log = byId('dialogue');
  item(log,'p',stamp(e.time) + ' • You: ' + question).className = 'student';
  item(log,'p',speaker + ': ' + reply).className = speaker.toLowerCase();
  log.scrollTop = log.scrollHeight;
  show(e,speaker + ': ' + reply);
  byId('talkContext').textContent = '+' + stamp(e.time) + ' • ' + speaker + ' • ' + e.appearance;
  byId('interview').scrollTop = 0;
  byId('question').blur();
}

function openInterview() {
  const dialog = byId('interview');
  byId('askFriend').disabled = Boolean(call.started.transport);
  byId('askFriend').onclick = () => chooseSpeaker('Friend');
  byId('askPatient').onclick = () => chooseSpeaker('Patient');
  byId('leaveTalk').onclick = () => dialog.close();
  byId('askForm').onsubmit = event => {
    event.preventDefault();
    const question = byId('question').value.trim();
    if (!question) return;
    const text = question.toLowerCase();
    let topic = patterns.find(([,rule]) => rule.test(text))?.[0];
    if (speaker === 'Friend' && topic === 'complaint') topic = 'trigger';
    if (speaker === 'Friend' && topic === 'meds') topic = 'rescue';
    ask(question,topic);
    byId('question').value = '';
  };
  chooseSpeaker('Patient');
  byId('question').value = '';
  dialog.showModal();
  byId('dialogue').scrollTop = byId('dialogue').scrollHeight;
}

function interviewReview() {
  const exchanges = call.events.filter(e => e.key === 'history');
  const covered = new Set(exchanges.map(e => e.topic));
  const missed = Object.keys(reviewTopics).filter(topic => !covered.has(topic));
  byId('missed').textContent = missed.length ? 'Details not established: ' +
    missed.map(key => reviewTopics[key]).join(', ') + '.' : 'All interview topics in this review were covered.';
  for (const e of exchanges) {
    item(byId('exchanges'),'p',stamp(e.time) + ' • You: ' + e.question + ' • ' + e.speaker + ': ' + e.reply);
  }
}
