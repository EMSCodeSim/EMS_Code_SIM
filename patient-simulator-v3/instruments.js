'use strict';
let lungDescriptionsPreferred=false;try{lungDescriptionsPreferred=localStorage.getItem('medic2-lung-descriptions')==='on';}catch{}

// One snapshot at action completion. Canceling leaves the call untouched.
function examine(key) {
  const dialog = byId('instrument');
  const form = byId('measurement');
  const display = byId('display');
  const device = byId('device');
  const record = byId('record');
  const state = condition({...call,time:Math.min(arrestTime(call)-1,call.time + actions[key][1])});
  let frame, timer, audio, context, result;
  dialog.classList.toggle('bp-instrument',key==='bp');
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
    // Restore the shared instrument readout before removing a BP-specific layout.
    if(device.contains(display))device.after(display);
    dialog.classList.remove('bp-instrument');
    device.replaceChildren();
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (record.disabled) return;
    const [measurement,comparison] = result();
    const e = act(call,key);
    if (!e) return;
    Object.assign(e,{measurement,comparison,instrumentReference:{...state}});
    dialog.close();
    show(e,measurement,true);
  };

  if (key === 'lungs') {
    device.innerHTML = `
      <p>Compare both sides of the chest. Select each side to listen.</p>
      <div class="pair"><button type="button" id="left">Left lung</button><button type="button" id="right">Right lung</button></div>
      <audio src="/vitals/Lung-Wheezing.mp3" preload="auto"></audio>
      <div class="pair"><button type="button" id="transcript" aria-pressed="false">Use sound descriptions</button><button type="button" id="useLungAudio" aria-pressed="false">Use audio</button></div>
      <p id="description" role="status"></p>
      <label>What do you hear?<select required id="answer"><option value="">Choose a finding</option>
      <option>Clear bilaterally</option><option>Bilateral wheezing</option><option>Improved air movement with residual wheezing</option><option>Faint wheeze with poor air entry</option><option>Crackles</option></select></label>`;
    audio = device.querySelector('audio');
    const heard = new Set();
    const description = byId('description');
    let captions=lungDescriptionsPreferred;
    const selectMode=(enabled,remember=false)=>{
      captions=enabled;byId('transcript').setAttribute('aria-pressed',String(enabled));byId('useLungAudio').setAttribute('aria-pressed',String(!enabled));
      if(enabled){audio.pause();description.textContent='Select a side to read its sound description.';}
      else description.textContent='Select a side to listen.';
      if(remember){lungDescriptionsPreferred=enabled;try{localStorage.setItem('medic2-lung-descriptions',enabled?'on':'off');}catch{}}
    };
    byId('transcript').onclick=()=>selectMode(true,true);byId('useLungAudio').onclick=()=>selectMode(false,true);selectMode(captions);
    const describe=(label)=>label+(state.exhausted?' • Almost no airflow, barely audible wheeze.':state.critical?' • Very little airflow, soft whistle.':state.obstructed?' • Musical whistle on prolonged expiration.':' • More airflow with a soft whistle.');
    const markSide=side=>{
      heard.add(side);byId(side).setAttribute('aria-pressed','true');
      record.disabled=heard.size!==2;
      display.textContent=heard.size+' of 2 sides assessed';
    };
    for(const side of ['left','right']){
      byId(side).setAttribute('aria-pressed','false');
      byId(side).onclick=async()=>{
        const label=side==='left'?'Left':'Right';
        if(captions){description.textContent=describe(label);markSide(side);return;}
        try{
          audio.volume=state.exhausted?.06:state.critical?.18:state.obstructed?1:.48;
          audio.currentTime=0;
          await audio.play();
          if(!dialog.open||!audio.isConnected)return;
          if(captions)description.textContent=describe(label);
          else description.textContent=label+' • Listening…';
          markSide(side);
        }catch{
          if(!dialog.open||!audio.isConnected)return;
          // Show the existing authored description on audio failure, rather
          // than forcing the student to re-tap the same checked side.
          selectMode(true);description.textContent=describe(label)+' (Audio unavailable; description shown.)';
          markSide(side);
        }
      };
    }

    result = () => ['Your lung finding: ' + byId('answer').value, 'Simulated exam: ' + state.sounds];
  } else if (key === 'bp') {
    device.innerHTML = `
      <p class="bp-instruction">Inflate, then release. Read the moving needle and listen for the first and last beats.</p>
      <div class="bp-gauge-stage">
        <div id="bpGauge" role="meter" aria-label="Cuff pressure in millimeters of mercury" aria-valuemin="0" aria-valuemax="280" aria-valuenow="0">
          <img id="bpDialFace" src="/vitals/manual-dial.svg" alt="" draggable="false">
          <span id="bpNeedle" aria-hidden="true"></span><span class="bp-gauge-hub" aria-hidden="true"></span>
        </div>
        <p id="bpGaugeError" hidden>Dial image unavailable. Use the pressure readout below.</p>
        <div class="bp-beat-row"><span id="bpBeat" aria-hidden="true"></span><span>Beat cue</span><strong id="bpStatus" role="status">Ready • Inflate cuff</strong></div>
        <details id="bpNumeric"><summary>Numeric pressure readout (optional)</summary></details>
      </div>
      <div class="pair bp-controls"><button type="button" id="pump">Inflate</button><button type="button" id="release" disabled>Release</button></div>
      <div class="pair bp-entry" id="bpEntry" hidden><label>Systolic<input type="number" min="1" max="180" inputmode="numeric" required id="sys"></label>
      <label>Diastolic<input type="number" min="1" max="180" inputmode="numeric" required id="dia"></label></div>`;
    const gauge=byId('bpGauge'),needle=byId('bpNeedle'),beat=byId('bpBeat'),status=byId('bpStatus');
    const pump = byId('pump'), release = byId('release');
    byId('bpNumeric').append(display);
    function setGauge(pressure,pulsing=false){
      // The existing standalone BP face is 0–280 mmHg over a 300° sweep.
      // Derive the needle, accessible value and beat from the SAME pressure,
      // not from the hidden systolic/diastolic values.
      needle.style.transform='rotate('+((pressure/280)*300-150)+'deg)';
      gauge.setAttribute('aria-valuenow',String(Math.round(pressure)));
      gauge.setAttribute('aria-valuetext',Math.round(pressure)+' mmHg');
      beat.classList.toggle('on',pulsing);
      display.textContent=Math.round(pressure)+' mmHg'+(pulsing?' •':'');
    }
    byId('bpDialFace').onerror=()=>{gauge.hidden=true;byId('bpGaugeError').hidden=false;byId('bpNumeric').open=true;};
    setGauge(0);
    pump.onclick = () => {
      record.disabled = true;
      pump.disabled = true;
      release.disabled = false;
      byId('bpEntry').hidden=true;dialog.scrollTop=0;
      setGauge(180);status.textContent='Inflated • Release cuff';
      try {
        context ||= new (window.AudioContext || window.webkitAudioContext)();
        context.resume().catch(()=>{});
      } catch { /* Visual beat cue remains available. */ }
    };
    release.onclick = () => {
      release.disabled = true;
      status.textContent='Deflating • Watch & listen';
      const start = performance.now();
      let next = 0, last = -1000;
      function deflate() {
        const ms = performance.now()-start;
        const pressure = Math.max(0,180 - ms*.003);
        if (pressure <= state.sys && pressure > state.dia && ms >= next) {
          last = ms;
          next = ms + 60000/state.pulse;
          if (context?.state === 'running') cuffBeat(context);
        }
        setGauge(pressure,ms-last<150);
        if (pressure > 50) frame = requestAnimationFrame(deflate);
        else {
          setGauge(0);
          status.textContent='Cuff empty • Enter your reading';
          byId('bpEntry').hidden=false;
          pump.disabled = record.disabled = false;
        }
      }
      deflate();
    };
    result = () => ['Your BP: ' + byId('sys').value + '/' + byId('dia').value + ' mmHg',
      'Simulated BP: ' + state.sys + '/' + state.dia + ' mmHg'];
  } else if(key==='glucose'||key==='bodytemp'){
    const glucose=key==='glucose';
    // Use the already-authored case baseline, not random new physiology.
    const authored=glucose?String(scenario.assessmentFindings?.blood_glucose?.default||'').match(/^(\d+) mg\/dL$/)?.[1]:scenario.initialState?.temperature;
    const sample=authored===undefined||authored===null?NaN:Number(authored);
    const units=glucose?'mg/dL':'°F',route=glucose?'Capillary fingertip':'Forehead • infrared';
    device.innerHTML='<div class="extra-meter-stage"><div class="extra-device '+(glucose?'glucose-device':'temp-device')+'" role="group" aria-label="Simulated '+(glucose?'blood glucose meter':'forehead infrared thermometer')+'">'+
      '<div class="extra-device-label">'+(glucose?'GLUCOSE':'TEMPERATURE')+'</div><div id="extraMeterLCD" class="extra-lcd"><span id="extraMeterDigits">—</span> <small>'+units+'</small></div>'+
      '<div class="extra-device-route">'+route+'</div><div class="extra-device-button" aria-hidden="true"></div>'+
      (glucose?'<div class="meter-strip" id="meterStrip" hidden></div><div class="meter-finger" id="meterFinger" hidden><span id="fingerSample" hidden></span></div>':'<div class="temp-probe" aria-hidden="true"></div><div class="temp-site" id="temperatureSite" aria-hidden="true"></div>')+
      '</div><p id="extraMeterStatus" role="status"></p><button id="extraMeterStep" type="button" class="primary"></button></div>'+
      '<label id="extraMeterEntry" hidden>Record your '+(glucose?'blood glucose':'temperature')+' ('+units+')<input id="extraMeterValue" type="number" inputmode="'+(glucose?'numeric':'decimal')+'" step="'+(glucose?'1':'0.1')+'" min="'+(glucose?'1':'50')+'" max="'+(glucose?'999':'120')+'" required></label>';
    // Timing is simulated pacing, not an assertion about a particular device.
    const steps=glucose?[
      ['Prepare professional meter, compatible strip, gloves and single-use lancet','Supplies ready.'],
      ['Insert test strip','Strip inserted.'],
      ['Prepare clean, dry fingertip','Fingertip prepared.'],
      ['Collect sample with single-use lancet','Sample obtained.'],
      ['Apply sample to strip','Reading sample…'],
      ['Discard lancet safely and clean equipment','Read the display and document the result.']
    ]:[
      ['Prepare infrared thermometer and a dry, unobstructed forehead in shade','Meter and site ready.'],
      ['Position at the manufacturer-specified distance','Positioned at forehead.'],
      ['Measure temperature','Measuring…']
    ];
    const button=byId('extraMeterStep'),status=byId('extraMeterStatus'),digits=byId('extraMeterDigits'),entry=byId('extraMeterEntry'),value=byId('extraMeterValue');
    let step=0,complete=false;
    const validate=()=>{record.disabled=!(complete&&value.validity.valid);};
    value.oninput=validate;
    const next=()=>{if(step<steps.length){button.textContent=steps[step][0];button.disabled=false;}else{button.hidden=true;entry.hidden=false;complete=true;validate();value.focus();}};
    status.textContent=Number.isFinite(sample)?'Ready.':'No case-specific value is authored for this tool.';button.disabled=!Number.isFinite(sample);
    if(Number.isFinite(sample))next();else button.hidden=true;
    button.onclick=()=>{if(button.disabled||!dialog.open)return;const idx=step++;status.textContent=steps[idx][1];
      if(glucose&&idx===1)byId('meterStrip').hidden=false;
      if(glucose&&idx===2)byId('meterFinger').hidden=false;
      if(glucose&&idx===3)byId('fingerSample').hidden=false;
      if(!glucose&&idx===1)byId('temperatureSite').classList.add('positioned');
      if((glucose&&idx===4)||(!glucose&&idx===2)){
        button.disabled=true;digits.textContent='…';
        timer=setTimeout(()=>{if(!dialog.open||!digits.isConnected)return;digits.textContent=glucose?String(sample):sample.toFixed(1);status.textContent='Reading available.';next();},1400);
      }else if(glucose&&idx===5){byId('fingerSample').hidden=true;next();}else next();
    };
    result=()=>['Your '+(glucose?'blood glucose':'temperature')+': '+value.value+' '+units+(glucose?'':' • Forehead infrared'),
      'Simulated '+(glucose?'blood glucose':'temperature')+': '+(glucose?sample:sample.toFixed(1))+' '+units+(glucose?'':' • Forehead infrared')];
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
