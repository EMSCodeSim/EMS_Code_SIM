'use strict';

// The scene mixer never controls cuff or stethoscope audio. Only fixed scenario
// lines go to the device reader; typed questions and handoffs stay out of it.
(() => {
  const reader = window.speechSynthesis;
  const level = byId('soundLevel');
  const status = byId('audioStatus');
  const toggles = document.querySelectorAll('[data-sound]');
  const tracks = new Map();
  let enabled = false, context, current, lastReply, radioUntil = 0;
  let voiceFault = false, trackFault = false, speechTimer;
  const active = () => enabled && !document.hidden && !call.finished;
  const volume = () => Number(level.value)/100;

  function updateControls() {
    for (const button of toggles) {
      button.setAttribute('aria-pressed',String(enabled));
      button.textContent = enabled ? 'Scene audio on' : 'Scene audio off';
    }
    byId('repeatVoice').disabled = !lastReply || !enabled;
    status.textContent = !enabled ? 'Optional ambience and device voices. Exam sounds are separate.' :
      [trackFault ? 'Some background sounds are unavailable.' : '',
       voiceFault ? 'Voice unavailable. Read the on-screen text.' : '',
       'Breathing is illustrative. Use the exam tools for measurements.'].filter(Boolean).join(' ');
  }

  function stopVoice() {
    clearTimeout(speechTimer);
    if (!current) return;
    current = null;
    reader.cancel();
  }

  function mix() {
    const muted = !active() || !volume() || byId('instrument').open || byId('pulseDialog').open || byId('physical').open;
    if (muted || (current && current.dispatch && byId('dispatch').hidden) ||
        (current && !current.dispatch && !byId('interview').open)) stopVoice();
    const bedside = !byId('scene').hidden;
    const outdoors = byId('dispatch').hidden && !call.started.transport;
    const patient = condition(call);
    for (const [key,track] of tracks) {
      if (!track.buffer) continue;
      const wanted = !muted && (key === 'park' ? outdoors : key === 'air' ? bedside && !patient.exhausted :
        !byId('dispatch').hidden && performance.now()<radioUntil);
      if (!wanted) {
        if (track.source) {
          track.source.stop();
          track.source.disconnect();
          track.source = null;
        }
        continue;
      }
      if (!track.source) {
        const source = context.createBufferSource();
        source.buffer = track.buffer;
        source.loop = key !== 'radio';
        source.connect(track.gain);
        source.start();
        track.source = source;
      }
      const scale = key === 'park' ? .25 : key === 'radio' ? .68 :
        patient.clip === 'improved' ? .18 : patient.critical ? .35 : .57;
      const target = volume()*scale*(current && key !== 'radio' ? .14 : 1);
      track.gain.gain.setTargetAtTime(target,context.currentTime,.04);
      if (key === 'air') track.source.playbackRate.value = Math.max(.8,Math.min(1.2,patient.rr/33));
    }
    if (call.finished) {
      byId('soundBar').hidden = true;
      byId('soundBar').style.display = 'none';
      if (context && context.state !== 'closed') context.close().catch(()=>{});
    }
  }

  function unavailable() {
    trackFault = true;
    updateControls();
  }

  function unlock() {
    try {
      context ||= new (window.AudioContext || window.webkitAudioContext)();
      context.resume().catch(unavailable);
      for (const key of ['park','air','radio']) {
        if (tracks.has(key)) continue;
        const track = {gain:context.createGain()};
        track.gain.gain.value = 0;
        track.gain.connect(context.destination);
        tracks.set(key,track);
        fetch('audio/' + key + '.mp3').then(response=>{
          if (!response.ok) throw Error('Unavailable');
          return response.arrayBuffer();
        }).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>{
          if (call.finished) return;
          track.buffer=buffer;
          mix();
        }).catch(unavailable);
      }
    } catch { unavailable(); }
  }

  function speak(text,role) {
    if (!active() || !volume()) return;
    stopVoice();
    try {
      const utterance = new SpeechSynthesisUtterance(text.replace('14:02','fourteen oh two'));
      utterance.lang = 'en-US';
      const voices = reader.getVoices().filter(v=>/^en[-_]/i.test(v.lang) && v.localService);
      const voice = voices.length && voices[{Patient:0,Friend:1,Dispatch:2,Partner:2,'Fire crew':1}[role] % voices.length];
      if (voice) utterance.voice = voice;
      utterance.volume = volume();
      utterance.rate = role === 'Dispatch' ? 1.02 : role === 'Friend' ? 1 : .91;
      utterance.pitch = role === 'Dispatch' ? .88 : role === 'Patient' ? 1.08 : 1;
      const request = {dispatch:role === 'Dispatch',utterance};
      current = request;
      function done(failed) {
        if (current !== request) return;
        clearTimeout(speechTimer);
        current = null;
        voiceFault = failed;
        updateControls();
        mix();
      }
      utterance.onend = () => done(false);
      utterance.onerror = () => done(true);
      speechTimer = setTimeout(()=>{ if (current===request) { done(true); reader.cancel(); } },30000);
      mix();
      reader.speak(utterance);
    } catch {
      current = null;
      voiceFault = true;
      updateControls();
      mix();
    }
  }

  function setAudio(on) {
    enabled = on;
    if (on) unlock();
    else radioUntil = 0;
    updateControls();
    mix();
  }
  for (const button of toggles) button.onclick = () => setAudio(!enabled);
  level.oninput = () => { stopVoice(); mix(); };
  byId('playDispatch').onclick = () => {
    if (!volume()) level.value = 60;
    setAudio(true);
    radioUntil = performance.now()+1500;
    const radio = tracks.get('radio');
    if (radio?.source) { radio.source.stop(); radio.source.disconnect(); radio.source = null; }
    mix();
    speak(scenario.dispatch.text,'Dispatch');
  };
  byId('repeatVoice').onclick = () => {
    if (lastReply) speak(lastReply.reply,lastReply.speaker);
  };
  // Dialog content is written synchronously by the simulator. Observe only
  // responses, never the learner's question or the free-text handoff.
  new MutationObserver(()=>{
    const reply = call.events.at(-1);
    if (!reply?.reply || reply === lastReply) return;
    if (reply.exhausted && reply.speaker === 'Patient') { stopVoice(); lastReply = null; updateControls(); return; }
    lastReply = reply;
    updateControls();
    speak(reply.reply,reply.speaker);
  }).observe(byId('dialogue'),{childList:true});
  const observer = new MutationObserver(mix);
  for (const id of ['scene','dispatch','survey','report','instrument','pulseDialog','interview','physical']) {
    observer.observe(byId(id),{attributes:true,attributeFilter:['open','hidden']});
  }
  observer.observe(byId('clock'),{childList:true});
  document.addEventListener('visibilitychange',mix);
  window.addEventListener('pagehide',()=>setAudio(false));
})();
