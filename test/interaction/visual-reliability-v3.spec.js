const {test,expect}=require('@playwright/test');
async function start(page){
 await page.setViewportSize({width:390,height:844});
 await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));
 await page.goto('/patient-simulator-v3/');
 await page.click('#arrive');await page.click('#contactNow');
}
test('blocked moving footage still provides countable visual breathing and exact sample reference',async({page})=>{
 await page.route(/\/vitals\/assets\/asthma-.*\.(mp4|webm)/,r=>r.abort());
 await page.route('**/breathing/arrival.webp*',r=>r.abort());
 await start(page);
 const cue=page.locator('#portrait .breathing-cue canvas');
 await expect(cue).toBeVisible();
 const before=await cue.evaluate(c=>c.toDataURL());
 await expect.poll(()=>cue.evaluate(c=>c.toDataURL())).not.toBe(before);
 await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');
 const fieldCue=page.locator('#fieldObservationRows .breathing-cue canvas');
 await expect(fieldCue).toBeVisible();
 await page.click('[data-assessment-launch=respirations]');
 const counter=page.locator('#respVideo');await expect(counter).toBeVisible();
 await expect(page.locator('#respVisualMode')).toContainText('Animated chest view');
 await page.clock.install();
 const observed=await counter.evaluate(c=>c.toDataURL());
 await page.click('#startExam');
 await page.clock.fastForward(500);
 expect(await counter.evaluate(c=>c.toDataURL())).not.toBe(observed);
 await page.clock.fastForward(30000);
 await expect(counter).toBeHidden();
 await expect(page.locator('#respClock')).toContainText('Observation complete');
 await page.fill('#examAnswer','32');await page.selectOption('#respRhythm','Regular');await page.selectOption('#respEffort','Labored');
 await page.click('#saveExam');
 const data=await page.evaluate(()=>call.events.filter(e=>e.examId==='respirations').at(-1));
 expect(data.measurementReference).toBe(data.rr);
 expect(data.time).toBe(35);
});
test('treatment illustration shows only completed device setup and persists in observation view',async({page})=>{
 await start(page);
 await expect(page.locator('#bedsideTreatment')).toBeHidden();
 await page.click('[data-workspace=bag]');await page.click('#action-oxygen');await page.check('input[value=mask]');await page.click('#nextTherapy');
 await page.check('input[value=prepare]');
 await expect(page.locator('#bedsideTreatment')).toBeHidden();
 await page.check('#therapySettingsUnknown');await page.check('input[value=order]');await page.click('#nextTherapy');
 await expect(page.locator('#bedsideTreatment [data-device=mask]')).toBeVisible();
 await expect(page.locator('#bedsideTreatment')).toContainText('Equipment illustration');
 await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');
 await expect(page.locator('#fieldObservationRows .treatment-visual [data-device=mask]')).toBeVisible();
});
test('audio failure shows a sound description immediately and both checked sides retain state',async({page})=>{
 await page.addInitScript(()=>{const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){return this.tagName==='AUDIO'?Promise.reject(new DOMException('audio unavailable','NotSupportedError')):play.call(this);};});
 await start(page);
 await page.click('[data-workspace=bag]');await page.click('#action-lungs');
 await page.click('#left');
 await expect(page.locator('#description')).toContainText('Audio unavailable');
 await expect(page.locator('#left')).toHaveAttribute('aria-pressed','true');
 await page.click('#right');
 await expect(page.locator('#display')).toHaveText('2 of 2 sides assessed');
 await page.selectOption('#answer','Bilateral wheezing');await page.click('#record');
 await expect(page.locator('#finding')).toContainText('Your lung finding');
});
test('dispatch button visibly acknowledges playback, can stop, and reports unavailable voice',async({page})=>{
 await page.addInitScript(()=>{window.SpeechSynthesisUtterance=class {};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],speak:()=>{},cancel:()=>{}}});});
 await page.goto('/patient-simulator-v3/');await page.clock.install();
 await page.click('#playDispatch');await expect(page.locator('#dispatchPlaybackStatus')).toContainText('Starting radio voice');
 await expect(page.locator('#playDispatch')).toHaveText('Stop radio dispatch');
 await page.click('#playDispatch');await expect(page.locator('#dispatchPlaybackStatus')).toContainText('stopped');
 await page.click('#playDispatch');await page.clock.fastForward(4000);
 await expect(page.locator('#dispatchPlaybackStatus')).toContainText('unavailable');await expect(page.locator('#playDispatch')).toHaveText('Play radio dispatch');
});

test('failed contact clip uses its immediate fallback in later assessment without another automatic video attempt',async({page})=>{
 let requests=0;
 await page.route(/\/vitals\/assets\/asthma-.*\.(mp4|webm)/,r=>{requests++;return r.abort();});
 await start(page);
 await expect(page.locator('#watch')).toContainText('Retry video');
 await expect(page.locator('#portrait .breathing-cue canvas')).toBeVisible();
 const prior=requests;
 await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');
 await expect(page.locator('#fieldObservationRows .breathing-cue canvas')).toBeVisible();
 const retry=page.getByRole('button',{name:'Retry video',exact:true});await expect(retry).toBeVisible();
 expect(requests).toBe(prior);
 await expect(page.locator('#fieldObservationRows video')).toBeHidden();
 await retry.click();
 await expect.poll(()=>requests).toBeGreaterThan(prior);
 await expect(retry).toBeVisible();
 await expect(page.locator('#fieldObservationRows .breathing-cue canvas')).toBeVisible();
 await expect(page.locator('#clock')).toHaveText('+00:05');
});

test('stalled assessment video returns control within one 2.5-second budget',async({page})=>{
 await start(page);
 // Let contact footage work normally; simulate a focused video that
 // never presents even its first frame, including on a codec retry.
 await page.evaluate(()=>{
   const play=HTMLMediaElement.prototype.play;window.focusedAttempts=0;
   HTMLMediaElement.prototype.play=function(){if(this.tagName==='VIDEO'&&this.id!=='clip'){window.focusedAttempts++;return new Promise(()=>{});}return play.call(this);};
 });
 await page.clock.install();
 await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');
 await expect(page.locator('#fieldObservationRows .breathing-cue canvas')).toBeVisible();
 await page.clock.fastForward(2700);
 await expect(page.getByRole('button',{name:'Retry video',exact:true})).toBeVisible();
 await expect(page.locator('#fieldObservationRows video')).toBeHidden();
 expect(await page.evaluate(()=>window.focusedAttempts)).toBe(1);
 await expect(page.locator('#clock')).toHaveText('+00:05');
});

test('fallback chest rises and count pulses use countable visual cycles without exposing numeric answers',async({page})=>{
 await page.route(/\/vitals\/assets\/asthma-.*\.(mp4|webm)/,r=>r.abort());
 await page.route('**/breathing/*.webp',r=>r.abort());
 await start(page);
 // Verify the actual painted contour reaches one peak per sampled breath,
 // including on small displays, rather than a static or irregular still.
 const cycles=await page.evaluate(()=>{
   const canvas=document.createElement('canvas');canvas.width=360;canvas.height=180;
   const ctx=canvas.getContext('2d');
   const state=condition(call);
   const contour=()=>{
     const data=ctx.getImageData(180,45,1,65).data;
     for(let y=0;y<65;y++){const i=y*4;if(data[i]<130&&data[i+1]>180&&data[i+2]>160)return y;}
     throw Error('Chest contour not rendered');
   };
   paintBreathingDiagram(canvas,state,0);
   const baseline=contour();let wasHigh=false,peaks=0;
   for(let t=0;t<30000;t+=20){
     paintBreathingDiagram(canvas,state,t);
     const high=contour()<baseline-4;
     if(high&&!wasHigh)peaks++;
     wasHigh=high;
   }
   return {peaks,rate:state.rr};
 });
 expect(Math.abs(cycles.peaks-cycles.rate/2)).toBeLessThanOrEqual(1);
 await page.click('[data-workspace=assess]');
 await page.locator('[data-assessment-launch=radial]').click();
 await page.clock.install();
 await page.evaluate(()=>{
   const beat=document.getElementById('beat');window.visualPulses=0;
   new MutationObserver(()=>{if(beat.classList.contains('on'))window.visualPulses++;}).observe(beat,{attributes:true,attributeFilter:['class']});
 });
 await page.click('#count');
 await expect(page.locator('#estimate')).toBeDisabled();
 await expect(page.locator('#estimate')).toHaveValue('');
 await page.clock.runFor(15016);
 const count=await page.evaluate(()=>({peaks:window.visualPulses,sample}));
 expect(Math.abs(count.peaks-count.sample/4)).toBeLessThanOrEqual(1);
 await expect(page.locator('#estimate')).toHaveValue('');
 await page.fill('#estimate',String(count.peaks*4));
 await page.getByRole('button',{name:'Regular',exact:true}).click();await page.click('#save');
 expect(await page.evaluate(()=>call.events.find(e=>e.key==='radial').sample)).toBe(count.sample);
});
