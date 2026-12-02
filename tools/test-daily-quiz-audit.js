'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const topics = [
  'Airway, Respiration & Ventilation', 'Cardiology & Resuscitation', 'Trauma',
  'Medical Emergencies', 'EMS Operations', 'Obstetrics & Gynecology'
];
const banks = Object.fromEntries(['emt', 'paramedic'].map(level =>
  [level, JSON.parse(fs.readFileSync(`quiz/${level}_quiz.json`, 'utf8'))]));
const emtBank = Array.isArray(banks.emt) ? banks.emt : banks.emt.quiz;
const find = phrase => emtBank.find(q => q.question.includes(phrase));

assert.equal(find('aspirin is useful').topic, topics[1]);
assert.equal(find('head trauma develops new unilateral').topic, topics[2]);
assert.equal(find('difficulty swallowing').topic, topics[3]);
assert.equal(find('community-paramedicine goal').topic, topics[4]);
assert.equal(find('team records heart rate').topic, topics[5]);
assert.equal(find('severe pneumonia with alveoli').topic, topics[0]);

const cachedAirway = [
  ...emtBank.filter(q => q.topic === topics[0] && q.topicQuiz !== false).slice(0, 4),
  { ...find('aspirin is useful'), topic: topics[0] }
];
const day = new Date().toISOString().split('T')[0];

async function openQuiz(level, topic, saved) {
  const html = fs.readFileSync(`quiz/${level}_quiz.html`, 'utf8');
  assert.match(html, /id="result" role="status"/);
  const script = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
  const selected = [];
  const nodes = new Map();
  const inputEvents = new Map();
  const node = () => ({
    hidden: true, disabled: false, textContent: '', innerHTML: '', style: {}, children: [],
    addEventListener(name, fn) { inputEvents.set(name, fn); },
    appendChild(child) { this.children.push(child); },
    classList: { add() {}, remove() {} }
  });
  const document = {
    getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, node());
      return nodes.get(id);
    },
    createElement: node,
    querySelector() { return null; }
  };
  const quizContainer = document.getElementById('quiz-container');
  const radio = node();
  quizContainer.querySelectorAll = () => [radio];
  quizContainer.querySelector = selector => selected[Number(/q(\d+)/.exec(selector)[1])] || null;
  let cacheWrite;
  const context = vm.createContext({
    document, console, URLSearchParams, location: { search: topic ? '?topic=' + encodeURIComponent(topic) : '' },
    localStorage: {
      getItem: () => saved && JSON.stringify({ date: day, topic, questions: saved }),
      setItem: (_k, value) => { cacheWrite = value; }
    },
    fetch: async url => ({ ok: true, json: async () => url.endsWith('study-links.json') ? {} : banks[level] })
  });
  vm.runInContext(script, context);
  await new Promise(setImmediate);
  const questions = vm.runInContext('todaysQuestions', context);
  assert.equal(quizContainer.children.length, 5);
  assert(quizContainer.children.every(card => !card.innerHTML.includes('Topic illustration')));
  return { context, questions, selected, inputEvents, document, radio, cacheWrite };
}

(async () => {
  for (const topic of topics) {
    const quiz = await openQuiz('emt', topic, topic === topics[0] ? cachedAirway : undefined);
    assert.equal(quiz.questions.length, 5);
    assert(quiz.questions.every(q => q.topic === topic && find(q.question)?.topicQuiz !== false));
    if (topic === topics[0]) {
      assert(quiz.cacheWrite, 'retagged questions must invalidate old scoped cache');
      assert(!quiz.questions.some(q => q.question.includes('aspirin is useful')));
    }
  }
  for (const level of ['emt', 'paramedic']) {
    const {questions, selected, inputEvents, document, radio} = await openQuiz(level);
    const result = document.getElementById('result');
    const btn = document.getElementById('submitBtn');
    selected[0] = { value: questions[0].choices.indexOf(questions[0].answer) };
    inputEvents.get('change')();
    inputEvents.get('click')();
    assert.match(result.textContent, /Answer 4 more questions/);
    assert.equal(document.getElementById('explain0').hidden, true);
    questions.forEach((q, i) => { selected[i] = { value: q.choices.indexOf(q.answer) }; });
    inputEvents.get('change')();
    assert.match(result.textContent, /Ready to submit/);
    inputEvents.get('click')();
    assert.match(result.innerHTML, /Score: 5\/5/);
    assert.equal(document.getElementById('explain0').hidden, false);
    assert.equal(btn.disabled, true);
    assert.equal(radio.disabled, true);
  }
  console.log('Six topic filters, stale topic cache, daily EMT and paramedic scoring passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
