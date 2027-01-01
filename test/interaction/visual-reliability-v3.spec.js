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
 await page.click('#prepareDevice');await page.click('#prepareDevice');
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
