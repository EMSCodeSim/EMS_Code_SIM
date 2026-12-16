(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const unique = values => [...new Set(values)].sort((a,b) => a.localeCompare(b));
  const shuffle = values => {
    const result = [...values];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  };
  const element = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const referenceURL = med => 'https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=' + encodeURIComponent(med.Generic.replace(/\b(inhaled|transdermal|auto-injector)\b/g,'').trim().replace(/\s*\/\s*/g,' '));
  const lookupLink = (med, copy) => {
    const link = element('a',copy || med.Generic,'hm-source-link');
    link.href = referenceURL(med); link.target = '_blank'; link.rel = 'noopener noreferrer';
    return link;
  };
  const PAGE_SIZE = 12;
  let meds = [], classes = [], categories = [], filtered = [], limit = PAGE_SIZE, session = null;

  function options(select, values, firstLabel, preferred = '') {
    select.replaceChildren(new Option(firstLabel, ''));
    for (const value of values) select.add(new Option(value, value));
    if (values.includes(preferred)) select.value = preferred;
  }
  function updateClasses(preferred = $('hm-class').value) {
    const category = $('hm-category').value;
    options($('hm-class'), unique(meds.filter(m => !category || m.Category === category).map(m => m.Class)), 'All classes', preferred);
  }
  function classCard(cls) {
    const card = element('article',null,'hm-study-card');
    const examples = meds.filter(m => m.Class === cls).sort((a,b)=>a.Generic.localeCompare(b.Generic));
    card.append(element('h3',cls), element('p',examples[0].Category,'hm-study-category'));
    const list = element('ul',null,'hm-example-list');
    for (const med of examples) {
      const row = element('li');
      row.append(lookupLink(med),element('span',med.Brand));
      list.append(row);
    }
    card.append(list);
    return card;
  }
  function appendResults(start = 0) {
    $('hm-results-count').textContent = 'Showing ' + Math.min(limit,filtered.length) + ' of ' + filtered.length + ' medication class' + (filtered.length === 1 ? '' : 'es');
    for (const cls of filtered.slice(start,limit)) $('hm-results').append(classCard(cls));
    $('hm-more').hidden = filtered.length <= limit;
    if (!filtered.length) $('hm-results').append(element('p','No classes match those filters. Choose another clinical group or clear the filters.','hm-empty'));
  }
  function search() {
    const category = $('hm-category').value;
    const cls = $('hm-class').value;
    filtered = unique(meds.filter(m => (!category || m.Category === category) && (!cls || m.Class === cls)).map(m => m.Class));
    limit = PAGE_SIZE; $('hm-results').replaceChildren(); appendResults();
  }
  function filterClass(cls) {
    $('hm-category').value = ''; updateClasses(cls); search(); $('hm-class').focus();
  }
  function setupLibrary() {
    categories = unique(meds.map(m=>m.Category));
    classes = unique(meds.map(m=>m.Class));
    $('hm-med-count').textContent = meds.length;
    $('hm-class-count').textContent = classes.length;
    $('hm-category-count').textContent = categories.length;
    options($('hm-category'), categories, 'All clinical groups');
    options($('hm-practice-category'), categories.filter(c => meds.some(m => m.Category === c && m.Practice !== false)), 'Mixed clinical groups');
    updateClasses();
    // Local calendar day in UTC arithmetic avoids daylight-saving offsets.
    const now = new Date();
    const day = Math.floor((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()) - Date.UTC(now.getFullYear(),0,0))/86400000);
    const dailyMed = meds[day % meds.length];
    $('medication').append(element('h2',dailyMed.Generic),element('p',dailyMed.Brand + ' · ' + dailyMed.Class,'hm-daily-brand'));
    $('review-daily').href = referenceURL(dailyMed);
    $('hm-category').addEventListener('change', () => {updateClasses(); search();});
    $('hm-class').addEventListener('change', search);
    $('hm-clear').addEventListener('click', () => {$('hm-category').value='';updateClasses('');search();$('hm-category').focus();});
    $('hm-more').addEventListener('click', () => {const start=limit;limit+=PAGE_SIZE;appendResults(start);$('hm-results').children[start]?.querySelector('a')?.focus();});
    search();
  }

  function setMode() {
    const practice = location.hash === '#practice';
    $('practice').hidden = !practice;
    $('reference').hidden = practice;
    for (const [id,active] of [['reference-mode',!practice],['practice-mode',practice]]) {
      $(id).classList.toggle('active',active);
      if (active) $(id).setAttribute('aria-current','page'); else $(id).removeAttribute('aria-current');
    }
  }
  function chooseQuestions(category,multiple) {
    // Exclude multi-class examples from scoring and choose distractors from other
    // clinical groups to avoid treating clinically valid overlapping classes as wrong.
    const bank = meds.filter(m=>m.Practice!==false);
    const pool = bank.filter(m=>!category || m.Category===category);
    const allClasses = unique(pool.map(m=>m.Class));
    let deck = [];
    return Array.from({length:10}, (_,index) => {
      if (!deck.length) deck = shuffle(allClasses);
      const cls = deck.pop();
      const eligible = shuffle(pool.filter(m=>m.Class===cls));
      const correctCount = multiple ? Math.min(eligible.length, index % 3 === 0 ? 1 : 2 + (index % 2)) : 1;
      const correct = eligible.slice(0,correctCount);
      const distractors = shuffle(bank.filter(m=>m.Class!==cls && !correct.some(c=>c.Category===m.Category))).slice(0,6-correctCount);
      return { cls, correct, choices:shuffle([...correct,...distractors]) };
    });
  }
  function startPractice() {
    const multiple = $('hm-difficulty').value === 'multiple';
    session = {multiple, nameMode:$('hm-name-mode').value, questions:chooseQuestions($('hm-practice-category').value,multiple), index:0, results:[], answered:false};
    $('hm-setup').hidden=true; $('hm-summary').hidden=true; $('hm-game').hidden=false;
    renderQuestion();
  }
  function answerName(med) {
    if (session.nameMode === 'brand') return [med.Brand.split(',')[0].trim(), ''];
    if (session.nameMode === 'generic') return [med.Generic,''];
    return [med.Generic,med.Brand];
  }
  function renderQuestion() {
    const item=session.questions[session.index];
    session.answered=false;
    $('hm-question-number').textContent='Question '+(session.index+1)+' of '+session.questions.length;
    $('hm-score').textContent=session.results.filter(r=>r.correct).length+' correct';
    $('hm-progress').value=session.index;
    $('hm-question').textContent=(session.multiple?'Select every medication classified as: ':'Which medication is classified as: ')+item.cls;
    $('hm-instructions').textContent=session.multiple?'Select all that apply, then check your answer. There may be one or more matches.':'Choose one medication from the list.';
    $('hm-options').replaceChildren();
    $('hm-feedback').hidden=true; $('hm-feedback').replaceChildren();
    $('hm-check').hidden=false; $('hm-check').disabled=true; $('hm-next').hidden=true;
    for (const [index,med] of item.choices.entries()) {
      const label=element('label',null,'hm-option');
      const input=element('input');input.type=session.multiple?'checkbox':'radio';input.name='med-choice';input.value=String(index);
      input.addEventListener('change',()=>{$('hm-check').disabled=!$('hm-options').querySelector('input:checked');});
      const copy=element('span');const [name,sub]=answerName(med);
      copy.append(element('strong',name));if(sub)copy.append(element('small',sub));
      label.append(input,copy);$('hm-options').append(label);
    }
    $('hm-question').focus();
  }
  function checkAnswer() {
    if (!session || session.answered) return;
    const item=session.questions[session.index];
    const inputs=[...$('hm-options').querySelectorAll('input')];
    const chosen=inputs.filter(input=>input.checked).map(input=>item.choices[Number(input.value)]);
    if (!chosen.length) return;
    session.answered=true;
    const correct=chosen.length===item.correct.length && chosen.every(m=>item.correct.includes(m));
    session.results.push({item,chosen,correct});
    for (const input of inputs) {
      input.disabled=true;
      const med=item.choices[Number(input.value)];
      const label=input.closest('label');
      const match=item.correct.includes(med);
      if (match) label.classList.add('hm-correct');
      else if (input.checked) label.classList.add('hm-wrong');
      label.lastElementChild.append(element('small',(match?'Correct class':input.checked?'Different class':'Class')+': '+med.Class));
    }
    $('hm-score').textContent=session.results.filter(r=>r.correct).length+' correct';
    $('hm-progress').value=session.index+1;
    const feedback=$('hm-feedback');feedback.className='hm-feedback';feedback.hidden=false;
    feedback.append(element('strong',correct?'Correct!':'Not quite.'),element('p','Correct medication'+(item.correct.length===1?'':'s')+': '+item.correct.map(m=>m.Generic+' ('+m.Brand+')').join('; ')));
    const explanations=element('ul');
    for (const med of item.correct) {
      const row = element('li');
      row.append(document.createTextNode(med.Generic+' — '+med.Class+' · '),lookupLink(med,'Read current labeling ↗'));
      explanations.append(row);
    }
    feedback.append(explanations);
    $('hm-check').hidden=true;$('hm-next').hidden=false;$('hm-next').textContent=session.index===9?'View results':'Next question';
    $('hm-next').focus();
  }
  function nextQuestion() {
    if (!session?.answered) return;
    if (session.index===session.questions.length-1) finishPractice();
    else {session.index++;renderQuestion();}
  }
  function finishPractice() {
    $('hm-game').hidden=true;$('hm-summary').hidden=false;
    const correct=session.results.filter(r=>r.correct).length;
    $('hm-summary-heading').textContent=session.results.length===10?'Practice complete':'Practice ended';
    $('hm-summary-score').textContent=correct+' / '+session.results.length+' correct';
    $('hm-summary-message').textContent=session.results.length ? 'Answered '+session.results.length+' of 10 questions. '+(correct===session.results.length?'Great work!':'Review your missed classes below.') : 'No questions were submitted. Start another session when you are ready.';
    $('hm-review').replaceChildren();
    for (const result of session.results.filter(r=>!r.correct)) {
      const entry=element('div',null,'hm-review-entry');
      entry.append(element('strong',result.item.cls),element('p','Correct: '+result.item.correct.map(m=>m.Generic).join(', ')),element('p','You selected: '+result.chosen.map(m=>m.Generic).join(', ')));
      const button=element('button','Study this class','hm-secondary');button.type='button';
      button.addEventListener('click',()=>{location.hash='reference';setMode();filterClass(result.item.cls);});entry.append(button);$('hm-review').append(entry);
    }
    $('hm-summary-heading').focus();
  }
  function setupPractice() {
    $('hm-start').addEventListener('click',startPractice);
    $('hm-check').addEventListener('click',checkAnswer);
    $('hm-next').addEventListener('click',nextQuestion);
    $('hm-end').addEventListener('click',finishPractice);
    $('hm-restart').addEventListener('click',()=>{$('hm-summary').hidden=true;$('hm-setup').hidden=false;$('hm-start').focus();});
    $('hm-study').addEventListener('click',()=>{location.hash='reference';setMode();$('hm-category').focus();});
  }
  fetch('/quiz/home_med.json?v=20261216-external').then(response => {
    if (!response.ok) throw Error('Catalog fetch failed');
    return response.json();
  }).then(data => {
    if(!Array.isArray(data) || !data.length || data.some(m=>!m.Generic||!m.Brand||!m.Class||!m.Category)) throw Error('Invalid catalog');
    meds=data;
    setupLibrary();setupPractice();setMode();
    window.addEventListener('hashchange',setMode);
    $('hm-loading').hidden=true;
  }).catch(error => { console.error('Home medications:',error);$('hm-loading').hidden=true;$('hm-error').hidden=false; });
})();
