'use strict';

// One snapshot at action completion. Canceling leaves the call untouched.
function examine(key) {
  const dialog = byId('instrument');
  const form = byId('measurement');
  const display = byId('display');
  const device = byId('device');
  const record = byId('record');
  const state = condition({...call,time:Math.min(arrestTime(call)-1,call.time + actions[key][1])});
  let frame, timer, audio, context, result;
  byId('testName').textContent = actions[key][0];
  record.disabled = true;
  display.textContent = '';
  byId('abandon').onclick = () => dialog.close();
  function pause() { if (document.hidden) dialog.close(); }
  document.addEventListener('visibilitychange',pause);
  dialog.onclose = () => {
    document.removeEventListener('visibilitychange',pause);
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    audio?.pause();
    if (context) context.close().catch(()=>{});
    device.replaceChildren();
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (record.disabled) return;
    const [measurement,comparison] = result();
    const e = act(call,key);
    if (!e) return;
    Object.assign(e,{measurement,comparison});
    dialog.close();
    show(e,measurement);
  };

  if (key === 'lungs') {
    device.innerHTML = `
      <p>Compare both sides of the chest. Select each side to listen.</p>
      <div class="pair"><button type="button" id="left">Left lung</button><button type="button" id="right">Right lung</button></div>
      <audio src="/vitals/Lung-Wheezing.mp3" preload="auto"></audio>
      <button type="button" id="transcript">Use sound descriptions</button>
      <p id="description" role="status"></p>
      <label>What do you hear?<select required id="answer"><option value="">Choose a finding</option>
      <option>Clear bilaterally</option><option>Bilateral wheezing</option><option>Faint wheeze with poor air entry</option><option>Crackles</option></select></label>`;
    audio = device.querySelector('audio');
    const heard = new Set();
    const description = byId('description');
    let captions = false;
    byId('transcript').onclick = () => {
      captions = true;
      audio.pause();
      description.textContent = 'Select a side to read its sound description.';
    };
    for (const side of ['left','right']) {
      byId(side).onclick = async () => {
        const label = side === 'left' ? 'Left' : 'Right';
        if (captions) {
          description.textContent = label + (state.exhausted ? " • Almost no airflow, barely audible wheeze." : state.critical ? ' • Very little airflow, soft whistle.' :
            state.obstructed ? ' • Musical whistle on prolonged expiration.' : ' • More airflow with a soft whistle.');
        } else {
          try {
            audio.volume = state.exhausted ? .06 : state.critical ? .18 : state.obstructed ? 1 : .48;
            audio.currentTime = 0;
            await audio.play();
            if (!dialog.open || !audio.isConnected) return;
            description.textContent = label + (state.exhausted ? " • Almost no airflow, barely audible wheeze." : state.critical ? ' • Very weak airflow' : state.obstructed ? ' • Prolonged expiration' : ' • Better airflow');
          } catch {
            description.textContent = 'Audio unavailable. Use sound descriptions.';
            return;
          }
        }
        heard.add(side);
        byId(side).setAttribute('aria-pressed','true');
        record.disabled = heard.size !== 2;
        display.textContent = heard.size + ' of 2 sides assessed';
      };
    }
    result = () => ['Your lung finding: ' + byId('answer').value, 'Simulated exam: ' + state.sounds];
  } else if (key === 'bp') {
    device.innerHTML = `
      <p>Inflate the cuff, then release. Watch the pressure and listen for the first and last beats. A dot also marks each beat.</p>
      <progress max="180" value="0" aria-label="Cuff pressure"></progress>
      <div class="pair"><button type="button" id="pump">Inflate</button><button type="button" id="release" disabled>Release</button></div>
      <div class="pair"><label>Systolic<input type="number" min="1" max="180" inputmode="numeric" required id="sys"></label>
      <label>Diastolic<input type="number" min="1" max="180" inputmode="numeric" required id="dia"></label></div>`;
    const gauge = device.querySelector('progress');
    const pump = byId('pump'), release = byId('release');
    pump.onclick = () => {
      record.disabled = true;
      pump.disabled = true;
      release.disabled = false;
      gauge.value = 180;
      display.textContent = '180 mmHg';
      try {
        context ||= new (window.AudioContext || window.webkitAudioContext)();
        context.resume().catch(()=>{});
      } catch { /* Visual beat cue remains available. */ }
    };
    release.onclick = () => {
      release.disabled = true;
      const start = performance.now();
      let next = 0, last = -1000;
      function deflate() {
        const ms = performance.now()-start;
        const pressure = Math.max(0,180 - ms*.003);
        gauge.value = pressure;
        if (pressure <= state.sys && pressure > state.dia && ms >= next) {
          last = ms;
          next = ms + 60000/state.pulse;
          if (context?.state === 'running') cuffBeat(context);
        }
        display.textContent = Math.round(pressure) + ' mmHg' + (ms-last < 150 ? ' •' : '');
        if (pressure > 50) frame = requestAnimationFrame(deflate);
        else {
          gauge.value = 0;
          display.textContent = 'Cuff empty • Enter your reading';
          pump.disabled = record.disabled = false;
        }
      }
      deflate();
    };
    result = () => ['Your BP: ' + byId('sys').value + '/' + byId('dia').value + ' mmHg',
      'Simulated BP: ' + state.sys + '/' + state.dia + ' mmHg'];
  } else {
    const cap = key === 'capno';
    device.innerHTML = `
      <button type="button" id="attach">${cap ? 'Connect sampling cannula' : 'Place probe on finger'}</button>
      <canvas width="640" height="160" aria-label="${cap ? 'Capnogram' : 'Pulse waveform'}"></canvas>
      ${cap ? '<label>Waveform shape<select id="answer" required><option value="">Choose a shape</option><option>Flat line</option><option>Near rectangular</option><option>Sloping shark fin</option></select></label>' : ''}`;
    byId('attach').onclick = () => {
      byId('attach').disabled = true;
      display.textContent = 'Acquiring signal…';
      timer = setTimeout(() => {
        record.disabled = false;
        display.textContent = cap ? 'EtCO₂ ' + state.co2 + ' mmHg • RR ' + state.rr + '/min' : vitals(state);
        const canvas = device.querySelector('canvas');
        function draw() {
          drawSignal(canvas,state,cap);
          frame = requestAnimationFrame(draw);
        }
        draw();
      },1800);
    };
    result = () => cap ? [display.textContent + ' • Your interpretation: ' + byId('answer').value,
      'Simulated shape: ' + (state.obstructed ? 'sloping shark fin' : 'near rectangular')] :
      [display.textContent,'Probe reading at measurement time'];
  }
  dialog.showModal();
}

// Same two-frequency pulse synthesis used in vitals/bp.html.
function cuffBeat(ctx) {
  const buffer = ctx.createBuffer(1,Math.floor(ctx.sampleRate*.16),ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i=0;i<data.length;i++) {
    const t=i/ctx.sampleRate;
    data[i]=(Math.sin(2*Math.PI*88*t)+.3*Math.sin(2*Math.PI*176*t))*Math.exp(-28*t)*.72;
  }
  const source=ctx.createBufferSource();
  source.buffer=buffer;
  source.connect(ctx.destination);
  source.start();
}

// Adapt the four-second pleth from vitals/pulse-ox.html to the call snapshot.
function drawSignal(canvas,state,cap) {
  const ctx=canvas.getContext('2d');
  const now=performance.now()/1000;
  const hz=(cap ? state.rr : state.pulse)/60;
  ctx.clearRect(0,0,640,160);
  ctx.strokeStyle=cap ? '#ffcf70' : '#65ebcf';
  ctx.lineWidth=4;
  ctx.beginPath();
  for (let x=0;x<=640;x++) {
    const cycle=(now + (x/640-1)*(cap ? 8 : 4))*hz;
    const u=cycle-Math.floor(cycle);
    let y;
    if (cap) {
      const rise=state.obstructed ? .25 : .06;
      const shoulder=state.obstructed ? .42 : .9;
      y=(u<rise ? shoulder*u/rise : u<.68 ? shoulder+(1-shoulder)*(u-rise)/(.68-rise) :
        Math.max(0,1-(u-.68)/.05))*state.co2/55;
    } else {
      const t=u/.15;
      y=(t*t*Math.exp(2-2*t)-.16*Math.exp(-(((u-.39)/.048)**2))+.14*Math.exp(-(((u-.51)/.082)**2)))*(1-u**6);
    }
    ctx.lineTo(x,140-120*y);
  }
  ctx.stroke();
}
