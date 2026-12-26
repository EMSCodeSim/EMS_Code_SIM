const {test,expect}=require('@playwright/test');
async function start(page){
 await page.setViewportSize({width:390,height:844});
 await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));
 await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
}
async function bag(page){await page.click('[data-workspace=bag]');}
async function pulse(page){await bag(page);await page.click('#action-monitor');await page.click('#attach');await page.click('#record');}
async function lungs(page){await bag(page);await page.click('#action-lungs');await page.click('#transcript');await page.click('#left');await page.click('#right');await page.selectOption('#answer','Bilateral wheezing');await page.click('#record');}
async function treat(page,key,device){
 await bag(page);await page.click('#action-'+key);
 if(device==='nebulizer')await page.check('input[value=vial]');
 await page.check('input[value='+device+']');await page.click('#nextTherapy');await page.click('#prepareDevice');await page.click('#prepareDevice');await page.click('#nextTherapy');
 if(device==='nebulizer')await page.check('input[value=verify]');await page.check('#therapySettingsUnknown');await page.check('input[value=order]');await page.click('#nextTherapy');
}
test('original moving footage plays through compatible format when MP4 fails at contact and focused exam',async({page})=>{
 await page.route(/\/vitals\/assets\/asthma-.*\.mp4/,r=>r.abort());
 await page.route(/\/vitals\/assets\/asthma-.*\.webm/,async r=>{await new Promise(resolve=>setTimeout(resolve,1200));await r.continue();});
 await start(page);
 const clip=page.locator('#clip');await expect(clip).toHaveAttribute('src',/\.webm/);await expect(page.locator('#patientStill')).toBeVisible();
 await expect.poll(()=>clip.evaluate(v=>v.currentTime>0&&!v.paused),{timeout:15000}).toBe(true);
 await expect(page.locator('#portrait')).toHaveAttribute('data-video-playing','true');
 await expect(page.locator('#clock')).toHaveText('+00:00');
 await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');
 const focused=page.locator('#fieldObservationRows video');await expect(focused).toHaveAttribute('src',/\.webm/);
 await expect.poll(()=>focused.evaluate(v=>v.currentTime>0&&!v.paused),{timeout:15000}).toBe(true);
 await expect(page.locator('#clock')).toHaveText('+00:05');
});
test('actual focused rechecks earn objective credit, separately record response impression without extra time',async({page})=>{
 await start(page);await pulse(page);await lungs(page);await treat(page,'oxygen','mask');await treat(page,'bronchodilator','nebulizer');
 await pulse(page);
 await expect(page.locator('#responsePanel')).toContainText('Partial repeat assessment recorded');
 expect(await page.evaluate(()=>Boolean(review(call)[8][1]))).toBe(false);
 await lungs(page);
 await expect(page.locator('#responsePanel')).toContainText('Repeat assessment recorded');
 const responseButton=page.locator('#dockResponse');await expect(responseButton).toBeVisible();const box=await responseButton.boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);expect(box.x+box.width).toBeLessThanOrEqual(390);await responseButton.click();await expect(page.locator('#evaluateResponse')).toBeVisible();
 const before=await page.locator('#clock').innerText();
 await page.selectOption('#evaluateResponse','Improving');await expect(page.locator('#clock')).toHaveText(before);
 expect(await page.evaluate(()=>Boolean(review(call)[8][1]))).toBe(true);
 await expect(page.locator('#chartLatest')).toContainText('Response impression');
 page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
 await expect(page.locator('#therapyEntries')).toContainText('Repeat assessment recorded');
 await expect(page.locator('#therapyEntries')).toContainText('Your impression: Improving');
 await expect(page.locator('[data-domain=response]')).toContainText('Your recorded response impression: Improving');
 await expect(page.locator('[data-domain=response]')).toContainText('SpO₂');
});
test('natural compound instruction confirms only supported scope; no automatic task',async({page})=>{
 await start(page);await page.click('#openTalk');await page.click('#askPartner');
 await page.fill('#question','Please, get a blood pressure and bring the stretcher.');await page.press('#question','Enter');
 await expect(page.locator('#talkOrderText')).toContainText('Obtain vital signs');
 await expect(page.locator('#talkOrderText')).toContainText('Stretcher setup is separate in Transport');
 expect(await page.evaluate(()=>call.pending)).toBe(null);await page.click('#confirmTalkOrder');
 await expect(page.locator('#dialogue')).toContainText('Accepted: Obtain vital signs');
 expect(await page.evaluate(()=>call.pending.key)).toBe('monitor');
 await expect(page.locator('#clock')).toHaveText('+00:00');
});
test('long transit monitoring advances bounded intervals without inventing readings and stops on a condition change or report',async({page})=>{
 await start(page);await treat(page,'bronchodilator','nebulizer');
 await page.click('[data-workspace=transport]');await page.check('#transferForm input[value=crew]');await page.check('#secureCot');await page.click('#depart');
 const before=await page.evaluate(()=>({time:call.time,n:observedFindings(call.events).length}));
 await page.click('#rideLong');const after=await page.evaluate(()=>({time:call.time,n:observedFindings(call.events).length,last:call.events.at(-1)}));
 expect(after.time-before.time).toBeGreaterThan(0);expect(after.time-before.time).toBeLessThanOrEqual(120);expect(after.n).toBe(before.n);
 expect(after.last.timeDecision.elapsed).toBe(after.time-before.time);
 expect(after.last.observeRide).toBe(true);
 await page.click('#openTalk');await page.click('#askPartner');await page.fill('#question','Please obtain vital signs');await page.press('#question','Enter');await page.click('#confirmTalkOrder');await page.click('#leaveTalk');
 const task=await page.evaluate(()=>({time:call.time,due:call.pending.due}));
 if(await page.locator('#rideLong').isVisible()){await page.click('#rideLong');expect(await page.evaluate(()=>call.time)).toBeLessThanOrEqual(task.due);}
});
