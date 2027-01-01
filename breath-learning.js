
(function(){
  function qs(s,c){return (c||document).querySelector(s)}
  function qsa(s,c){return Array.from((c||document).querySelectorAll(s))}
  const sounds={
    normal:{name:'Normal vesicular',src:'/vitals/Lung-NormalVesicular.mp3',volume:1,phase:'Mostly inspiratory, soft and low-pitched',clue:'Expected over most peripheral lung fields.'},
    wheeze:{name:'Wheezing',src:'/vitals/Lung-Wheezing.mp3',volume:1,phase:'Continuous, musical, often louder on expiration',clue:'Suggests narrowed lower airways; connect it to work of breathing and history.'},
    crackles:{name:'Coarse crackles',src:'/vitals/Lung-CoarseCrackles.mp3',volume:1,phase:'Discontinuous popping or bubbling, commonly inspiratory',clue:'Can occur with fluid, secretions, infection, or reopening small airways.'},
    stridor:{name:'Inspiratory stridor',src:'/vitals/Lung-InspiratoryStridor.mp3',volume:1,phase:'Harsh, high-pitched upper-airway sound, often inspiratory',clue:'Treat as an airway warning sign, especially with distress.'},
    diminished:{name:'Diminished breath sounds',src:'/vitals/Lung-NormalVesicular.mp3',volume:.22,phase:'Quieter-than-expected airflow',clue:'May result from shallow breathing, poor air movement, obstruction, effusion, pneumothorax, body habitus, or technique.'}
  };
  const audio=new Audio(); audio.preload='auto';
  let currentKey='normal', playbackMode='lab';
  const mainPlay=qs('#mainSoundPlay');
  const visualData={
    normal:{label:'Open lower airway',detail:'Air moves freely through an open airway. Vesicular sounds are generally softer during expiration.',width:44,flow:1,color:'#38bdf8'},
    wheeze:{label:'Narrowed lower airway',detail:'Bronchoconstriction, swelling or mucus can narrow the lumen. Flow through narrowed airways can produce a musical wheeze, often on expiration.',width:17,flow:.65,color:'#fbbf24'},
    crackles:{label:'Small airway reopening',detail:'Brief reopening of small airways can create popping sounds. Coarse crackles may also reflect secretions in larger airways; this is one illustrative mechanism.',width:27,flow:.8,color:'#a7f3d0'},
    stridor:{label:'Narrowed upper airway (larynx)',detail:'Upper airway narrowing can generate a harsh sound, often on inspiration. Stridor with respiratory distress is an airway emergency warning.',width:12,flow:.55,color:'#fb7185'},
    diminished:{label:'Reduced air movement',detail:'Less air movement may produce quieter sounds. Other causes include pleural air or fluid, body habitus and listening technique. This model illustrates only low airflow.',width:44,flow:.27,color:'#94a3b8'}
  };
  let visual=null, frame=0;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(mainPlay){
    const player=mainPlay.closest('.sound-player');
    if(player){
      const panel=document.createElement('div');
      panel.className='breath-card';
      panel.id='breathVisualLab';
      panel.style.cssText='margin-top:16px;min-width:0;overflow:hidden';
      panel.innerHTML='<p class="eyebrow">Visual listening lab</p><h3 id="airwayVisualTitle">Open lower airway</h3><p id="airwayVisualDetail"></p><svg id="airwayVisualSvg" viewBox="0 0 360 212" role="img" aria-labelledby="airwaySvgTitle airwaySvgDesc" style="width:100%;height:auto;display:block;border-radius:14px;background:#081c2d"><title id="airwaySvgTitle">Illustrative airway and airflow</title><desc id="airwaySvgDesc">Airflow through a cross section of an airway.</desc><defs><linearGradient id="airwayWallGradient" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fb7185"/><stop offset="1" stop-color="#9f1239"/></linearGradient><marker id="airwayArrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#cbd5e1"/></marker></defs><text x="18" y="24" fill="#e2e8f0" font-size="12" font-weight="bold">AIRWAY CROSS SECTION</text><path id="airwayTop" fill="url(#airwayWallGradient)"/><path id="airwayBottom" fill="url(#airwayWallGradient)"/><g id="airwayParticles"></g><g id="airwaySecretions" fill="#a7f3d0" opacity=".85"><circle cx="151" cy="125" r="4"/><circle cx="174" cy="132" r="5"/><circle cx="202" cy="126" r="3"/></g><path id="airwayDirection" d="M45 173H315" stroke="#cbd5e1" stroke-width="1.5" marker-end="url(#airwayArrow)"/><text id="airwayPhase" x="180" y="196" text-anchor="middle" fill="#e2e8f0" font-size="12">Illustrative airflow</text></svg><p style="font-size:.85rem;margin-top:10px">Schematic only. Motion plays alongside the recording; respiratory timing is illustrative, not measured from the audio.</p><div class="breath-actions"><button id="airwayReplay" class="breath-btn ghost" type="button">Replay sound &amp; visual</button></div><p id="airwayStatus" role="status" style="font-size:.85rem"></p>';
      player.appendChild(panel);
      visual={panel:panel,title:qs('#airwayVisualTitle'),detail:qs('#airwayVisualDetail'),desc:qs('#airwaySvgDesc'),top:qs('#airwayTop'),bottom:qs('#airwayBottom'),particles:qs('#airwayParticles'),secretions:qs('#airwaySecretions'),direction:qs('#airwayDirection'),phase:qs('#airwayPhase'),status:qs('#airwayStatus'),dots:[]};
      for(let i=0;i<12;i++){const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');dot.setAttribute('r',i%3===0?'4':'2.5');visual.particles.appendChild(dot);visual.dots.push(dot)}
      qs('#airwayReplay').addEventListener('click',function(){playSound(currentKey,qs('#soundOrb'),'lab')});
    }
  }
  function drawVisual(t){
    if(!visual)return;
    const d=visualData[currentKey], staticMotion=motion.matches, cycle=staticMotion?.25:(t%4)/4, inward=cycle<.5;
    const pulse=staticMotion?0:Math.sin(cycle*Math.PI*2);
    let half=d.width;
    if(currentKey==='crackles')half+=staticMotion?0:(inward?Math.max(0,pulse)*17:0);
    if(currentKey==='wheeze')half+=inward?3:-3;
    const y=99, top=y-half,bottom=y+half;
    visual.top.setAttribute('d','M18 40H342V55 C267 55 246 '+top+' 180 '+top+' S93 55 18 55Z');
    visual.bottom.setAttribute('d','M18 158H342V143 C267 143 246 '+bottom+' 180 '+bottom+' S93 143 18 143Z');
    visual.secretions.style.display=currentKey==='crackles'?'':'none';
    visual.direction.setAttribute('d',inward?'M45 173H315':'M315 173H45');
    visual.phase.textContent=staticMotion?'Illustrative airflow':inward?'Inspiration • air moves in':'Expiration • air moves out';
    visual.dots.forEach(function(dot,i){
      const p=staticMotion?(i+.5)/12:((i/12+t*d.flow*.28)%1);
      const x=18+324*(inward?p:1-p), offset=(i%3-1)*Math.min(half*.52,19);
      const turbulence=(currentKey==='wheeze'||currentKey==='stridor')&&!staticMotion?Math.sin(t*15+i)*Math.min(half*.2,4):0;
      dot.setAttribute('cx',String(x));dot.setAttribute('cy',String(y+offset+turbulence));
      dot.setAttribute('fill',d.color);dot.setAttribute('opacity',i<Math.ceil(12*d.flow)?'.95':'0');
    });
  }
  function refreshVisual(){
    if(!visual)return;
    const d=visualData[currentKey];
    visual.title.textContent=d.label;visual.detail.textContent=d.detail;visual.desc.textContent=d.label+'. '+d.detail;
    drawVisual(0);
  }
  function stopFrames(){if(frame){cancelAnimationFrame(frame);frame=0}}
  function tick(){frame=0;if(audio.paused||audio.ended||playbackMode!=='lab'||motion.matches)return;drawVisual(audio.currentTime);frame=requestAnimationFrame(tick)}
  function updatePlayback(){
    stopFrames();
    if(!mainPlay)return;
    const active=playbackMode==='lab'&&!audio.paused&&!audio.ended;
    mainPlay.textContent=active?'Pause selected sound':(playbackMode==='lab'&&audio.currentTime>0&&!audio.ended?'Resume selected sound':'Play selected sound');
    if(visual){visual.status.textContent=active?(motion.matches?'Playing audio; motion reduced.':'Playing audio and illustrative motion.'):'';
      if(active&&!motion.matches)frame=requestAnimationFrame(tick);
    }
  }
  ['playing','pause','ended','emptied','error'].forEach(function(event){audio.addEventListener(event,updatePlayback)});
  if(motion.addEventListener)motion.addEventListener('change',function(){if(visual)drawVisual(audio.currentTime);updatePlayback()});
  function playSound(key,orb,mode){
    const d=sounds[key];if(!d)return;
    audio.pause();playbackMode=mode||'lab';
    if(playbackMode==='lab'){
      currentKey=key;
      qsa('.sound-chip').forEach(function(b){const selected=b.dataset.sound===key;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))});
      const title=qs('#soundTitle'),desc=qs('#soundDescription');
      if(title)title.textContent=d.name;if(desc)desc.innerHTML='<strong>'+d.phase+'</strong><br>'+d.clue;
      refreshVisual();
    }else{stopFrames();if(visual)drawVisual(0)}
    audio.src=d.src;audio.volume=d.volume;audio.currentTime=0;
    audio.play().catch(function(){if(visual&&playbackMode==='lab')visual.status.textContent='Audio could not play. Use Play selected sound to retry.'});
    if(orb){orb.classList.add('playing');setTimeout(function(){orb.classList.remove('playing')},350)}
    updatePlayback();
  }
  qsa('[data-sound]').forEach(function(btn){btn.setAttribute('aria-pressed',String(btn.dataset.sound===currentKey));btn.addEventListener('click',function(){playSound(btn.dataset.sound,qs('#soundOrb'),'lab')})});
  if(mainPlay)mainPlay.addEventListener('click',function(){
    if(playbackMode==='lab'&&!audio.paused&&!audio.ended){audio.pause();return}
    if(playbackMode==='lab'&&audio.currentTime>0&&!audio.ended){audio.play().catch(function(){if(visual)visual.status.textContent='Audio could not resume. Try replay.'});return}
    playSound(currentKey,qs('#soundOrb'),'lab')
  });
  refreshVisual();

  const goalData={
    new:{title:'Start with the sound library',text:'Learn what normal vesicular sounds, wheezes, crackles, stridor, rhonchi, and diminished sounds mean before testing yourself.',link:'/breath-sound-library.html',label:'Open sound library'},
    listen:{title:'Use the audio listening lab',text:'Play the training clips side by side, compare normal with abnormal sounds, and try the mystery-sound challenge.',link:'/breath-sound-library.html#listen',label:'Start listening'},
    technique:{title:'Open the auscultation skills page',text:'Learn where to place the stethoscope, how to compare side to side, and how to avoid common listening errors.',link:'/breath-sound-skills.html',label:'Learn auscultation'},
    sim:{title:'Practice in your simulator',text:'Select left and right sounds, rotate the patient, and tap listening points in the existing EMSCodeSim simulator.',link:'/vitals/breath-sound-simulator.html',label:'Launch simulator'}
  };
  qsa('[data-breath-goal]').forEach(function(btn){btn.addEventListener('click',function(){qsa('[data-breath-goal]').forEach(function(b){b.classList.remove('active')});btn.classList.add('active');const d=goalData[btn.dataset.breathGoal],out=qs('#goalResult');if(out&&d)out.innerHTML='<h3>'+d.title+'</h3><p>'+d.text+'</p><div class="breath-actions"><a class="breath-btn teal" href="'+d.link+'">'+d.label+'</a><a class="breath-btn ghost" href="/vitals/breath-sound-simulator.html">Open simulator</a></div>';});});

  qsa('[data-sound-tab]').forEach(function(tab){tab.addEventListener('click',function(){const id=tab.dataset.soundTab;qsa('[data-sound-tab]').forEach(function(t){t.setAttribute('aria-selected',String(t===tab))});qsa('[data-sound-panel]').forEach(function(p){p.hidden=p.dataset.soundPanel!==id});});});

  qsa('[data-compare-play]').forEach(function(btn){btn.addEventListener('click',function(){const sel=qs(btn.dataset.comparePlay);if(sel)playSound(sel.value,null,'compare')});});

  let mysteryAnswer='normal', mysteryReady=false;
  const mysteryKeys=['normal','wheeze','crackles','stridor'];
  const newMystery=qs('#newMystery'),playMystery=qs('#playMystery'),mysteryStatus=qs('#mysteryStatus');
  function makeMystery(){mysteryAnswer=mysteryKeys[Math.floor(Math.random()*mysteryKeys.length)];mysteryReady=true;qsa('[data-mystery-answer]').forEach(function(b){b.classList.remove('correct','wrong');b.disabled=false});if(mysteryStatus)mysteryStatus.textContent='Mystery sound loaded. Play it, then choose the best answer.';}
  if(newMystery)newMystery.addEventListener('click',makeMystery);
  if(playMystery)playMystery.addEventListener('click',function(){if(!mysteryReady)makeMystery();playSound(mysteryAnswer,qs('#mysteryOrb'),'mystery')});
  qsa('[data-mystery-answer]').forEach(function(btn){btn.addEventListener('click',function(){if(!mysteryReady){if(mysteryStatus)mysteryStatus.textContent='Load a mystery sound first.';return}const ok=btn.dataset.mysteryAnswer===mysteryAnswer;btn.classList.add(ok?'correct':'wrong');qsa('[data-mystery-answer]').forEach(function(b){if(b.dataset.mysteryAnswer===mysteryAnswer)b.classList.add('correct');b.disabled=true});if(mysteryStatus)mysteryStatus.textContent=ok?'Correct: '+sounds[mysteryAnswer].name+'.':'The correct answer is '+sounds[mysteryAnswer].name+'. Listen again and focus on pitch, continuity, and respiratory phase.';});});

  const siteData={
    anterior:{title:'Anterior chest',text:'Start above the clavicles, then compare matching upper and lower fields side to side. Avoid listening directly over bone when possible.'},
    lateral:{title:'Lateral chest',text:'Listen along the midaxillary areas to better assess the right middle lobe and lateral lower lung fields.'},
    posterior:{title:'Posterior chest',text:'Posterior fields provide broad access to the lower lobes. Move in a side-to-side ladder while the patient takes slow breaths through an open mouth.'},
    neck:{title:'Neck / upper airway',text:'Listen over the neck when stridor or an upper-airway obstruction is suspected. Stridor may be audible without a stethoscope.'}
  };
  qsa('[data-listen-site]').forEach(function(btn){btn.addEventListener('click',function(){qsa('[data-listen-site]').forEach(function(b){b.classList.remove('active')});btn.classList.add('active');const d=siteData[btn.dataset.listenSite],out=qs('#siteResult');if(out&&d)out.innerHTML='<h3>'+d.title+'</h3><p>'+d.text+'</p>';});});

  const seqOptions=qs('#sequenceOptions'),seqChosen=qs('#sequenceChosen'),seqResult=qs('#sequenceResult');
  const expected=['Expose the chest and reduce background noise','Warm the stethoscope and use the diaphragm','Ask for slow breaths through an open mouth','Listen to one full respiratory cycle','Compare matching sites side to side','Describe location, phase, pitch, and intensity','Reassess after treatment or patient change'];
  if(seqOptions&&seqChosen){qsa('button',seqOptions).forEach(function(btn){btn.addEventListener('click',function(){seqChosen.appendChild(btn)})});seqChosen.addEventListener('click',function(e){if(e.target.matches('button'))seqOptions.appendChild(e.target)});const check=qs('#checkSequence');if(check)check.addEventListener('click',function(){const selected=qsa('button',seqChosen).map(function(b){return b.textContent.trim()});if(selected.length!==expected.length){seqResult.textContent='Move all seven steps into your sequence first.';return}const ok=selected.every(function(v,i){return v===expected[i]});seqResult.textContent=ok?'Correct. Prepare, listen systematically, describe what you hear, then reassess.':'Not quite. Start with preparation, move side to side, describe the finding, and finish with reassessment.';});const reset=qs('#resetSequence');if(reset)reset.addEventListener('click',function(){qsa('button',seqChosen).forEach(function(b){seqOptions.appendChild(b)});seqResult.textContent='';});}

  qsa('form[data-breath-quiz]').forEach(function(form){form.addEventListener('submit',function(e){e.preventDefault();let score=0,total=0,complete=true;qsa('.quiz-question',form).forEach(function(q){total++;const chosen=form.querySelector('input[name="'+q.dataset.name+'"]:checked');if(!chosen){complete=false;return}if(chosen.value===q.dataset.answer)score++;});const out=qs('.quiz-result',form);if(!complete){out.hidden=false;out.textContent='Answer each question before checking your score.';return}out.hidden=false;out.innerHTML='<strong>'+score+' of '+total+' correct.</strong> '+(score===total?'Excellent. Move to the mystery-sound challenge or simulator.':score>=Math.ceil(total*.7)?'Good start. Review the missed sound patterns and try again.':'Review pitch, timing, continuity, and location, then retake the quiz.');});});

  qsa('[data-scenario-answer]').forEach(function(btn){btn.addEventListener('click',function(){const group=btn.closest('[data-scenario]');if(group.dataset.answered)return;group.dataset.answered='1';const ok=btn.dataset.scenarioAnswer==='correct';btn.classList.add(ok?'correct':'wrong');qsa('[data-scenario-answer]',group).forEach(function(b){if(b.dataset.scenarioAnswer==='correct')b.classList.add('correct')});const out=qs('.scenario-feedback',group);out.textContent=btn.dataset.feedback||'';});});
})();
