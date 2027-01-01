const {test,expect}=require('@playwright/test');
async function start(page){
 await page.setViewportSize({width:390,height:844});
 await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));
 await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
}
async function logRadio(page,concern,observed){
 await page.click('#openRadio');await page.fill('#concern',concern);await page.fill('#observed',observed);await page.fill('#careGiven','Continue monitoring en route');await page.click('#radioForm .primary');
}
async function ask(page,text){
 await page.click('#openTalk');await page.click('#askPatient');await page.fill('#question',text);await page.press('#question','Enter');await page.click('#leaveTalk');
}
test('communication review checks observed history and exact prefixes without AI or changing objective completion',async({page})=>{
 const requests=[];page.on('request',r=>{if(r.url().includes('field-report-review'))requests.push(r.url());});
 await start(page);await page.click('[data-workspace=transport]');await page.check('#transferForm input[value=crew]');await page.check('#secureCot');await page.click('#depart');
 await logRadio(page,'Onset about an hour; running in the park','Current SpO₂ 98%');
 await ask(page,'When did it start? What were you doing?');
 await page.click('[data-workspace=bag]');await page.click('[data-quick-equipment="Pulse oximeter"]');await page.click('#attach');await page.click('#record');
 const documented=await page.evaluate(()=>observedFindings(call.events).find(r=>r.key==='spo2')?.value);
 expect(documented).toMatch(/\d+%/);expect(documented).not.toBe('98%');
 await logRadio(page,'Onset about an hour; was running in the park','Current SpO₂ 98%');
 for(let i=0;i<10&&await page.locator('#ride').isVisible();i++)await page.click(await page.locator('#rideLong').isVisible()?'#rideLong':'#ride');
 await expect(page.locator('#dockPhase')).toHaveText('At hospital');await page.click('[data-workspace=transport]');await page.fill('#handoff','Onset approximately 20 minutes before arrival; walking in the park; last SpO₂ '+documented);
 page.once('dialog',d=>d.accept());await page.click('#finish');
 const cards=page.locator('.report-coach-card');await expect(cards).toHaveCount(3);
 await expect(cards.nth(0).locator('.report-discrepancy')).toHaveCount(0); // no future history or measurements used
 await expect(cards.nth(1).locator('.report-discrepancy')).toHaveCount(3);
 await expect(cards.nth(1).locator('.report-discrepancy')).toContainText(['Symptom onset','Activity at onset','SpO₂ latest recorded reading']);
 await expect(cards.nth(1).locator('.report-evidence-check')).toContainText('Patient name not established');
 await expect(cards.nth(2).locator('.report-discrepancy')).toHaveCount(0);
 await expect(page.locator('#breakdown > div').filter({hasText:'Communication'})).toContainText('2 / 2');
 await expect(page.locator('[data-domain=communication]')).toContainText('3 recorded-evidence discrepancies to verify');
 await expect(page.locator('#coachStatus')).toContainText('No AI request has been sent');expect(requests).toHaveLength(0);
});
test('pulse count reference is consistent across review and simulated trend, learner entry stays unchanged',async({page})=>{
 await start(page);
 await page.clock.install();
 await page.click('[data-workspace=assess]');await page.click('[data-field-part=circulation]');
 await page.getByRole('button',{name:'Count radial pulse',exact:true}).click();await page.click('#count');await page.clock.fastForward(15500);await page.fill('#estimate','116');await page.getByRole('button',{name:'Regular',exact:true}).click();await page.click('#save');
 const event=await page.evaluate(()=>call.events.find(e=>e.key==='radial'));
 await page.click('#closeFieldAssessment');page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
 await expect(page.locator('#accuracy')).toContainText('Simulated rate: '+event.sample+' bpm');
 await expect(page.locator('[data-domain=measurement]')).toContainText('116/min vs simulated '+event.sample+'/min');
 const row=page.locator('#trend tr').filter({hasText:'Count a radial pulse'}).last().locator('td').nth(3);
 if(event.sample!==event.pulse)await expect(row).toContainText(event.sample+' (count reference; '+event.pulse+' at completion)');
 else await expect(row).toHaveText(String(event.sample));
 await expect(page.locator('#measuredTrend')).toContainText('116 /min (manual)');
});
