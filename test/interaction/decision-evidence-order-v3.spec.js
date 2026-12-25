const {test,expect}=require('@playwright/test');
async function start(page){
 await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
}
async function observe(page){
 await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');
 for(const label of ['Appears patent','Labored / increased effort','Regular breathing'])await page.getByRole('button',{name:label,exact:true}).click();
}
async function setup(page){
 await page.click('[data-workspace=bag]');await page.click('[data-bag-category=trauma]');await page.locator('[data-bag-item="Tourniquet"]').click();await page.click('#bagDecisionToggle');await page.getByLabel('Unsure / other',{exact:true}).check();await page.click('#bagDecisionCommit');
}
async function complete(page){page.once('dialog',d=>d.accept());await page.click('#endIncomplete');}
test('late recording cannot backfill information at a prior equipment decision',async({page})=>{
 await start(page);await observe(page);await page.click('#closeFieldAssessment');await setup(page);
 await expect(page.locator('#clock')).toHaveText('+00:20');await expect(page.locator('#chartCount')).toHaveText('0 findings');
 await page.click('[data-workspace=assess]');await page.getByRole('button',{name:'Record finding',exact:true}).click();
 await expect(page.locator('#chartLatest [data-finding-key=airway]')).toContainText('00:05');await expect(page.locator('#clock')).toHaveText('+00:20');await page.click('#closeFieldAssessment');await complete(page);
 await expect(page.locator('#decisionTimeList')).toContainText('No documented findings available at setup');
 const moment=page.locator('#replayMoments article').filter({hasText:'Unmodeled equipment setup decision'});
 await expect(moment).toContainText('No recorded findings were available before this action.');
 await expect(moment).toContainText('What was documented next');
 await expect(moment).toContainText('Appears patent');
});
test('recording before setup at the same clock time is available to the decision',async({page})=>{
 await start(page);await observe(page);await page.getByRole('button',{name:'Record finding',exact:true}).click();await page.click('#closeFieldAssessment');await setup(page);await complete(page);
 await expect(page.locator('#decisionTimeList')).toContainText('Documented information available at setup:');await expect(page.locator('#decisionTimeList')).toContainText('Appears patent');
 const moment=page.locator('#replayMoments article').filter({hasText:'Unmodeled equipment setup decision'});await expect(moment).toContainText('Appears patent');
});
test('radio review freezes evidence even if a draft is recorded in the very same simulated second',async({page})=>{
 await start(page);
 await page.click('[data-workspace=transport]');await page.check('#transferForm input[value=crew]');await page.check('#secureCot');await page.click('#depart');
 await observe(page);await page.click('#closeFieldAssessment');
 const log=async()=>{await page.click('#openRadio');await page.fill('#concern','Fictional breathing difficulty');await page.fill('#observed','Assessment ongoing');await page.fill('#careGiven','Continuing observation');await page.click('#radioForm .primary');};
 await log();
 await page.click('[data-workspace=assess]');await page.getByRole('button',{name:'Record finding',exact:true}).click();await page.click('#closeFieldAssessment');await log();
 const reports=await page.evaluate(()=>call.trip.reports.map(r=>({time:r.time,count:r.eventCount,sequence:r.documentationSequence,findings:buildReportRequest('radio',r.text,r.time,r.eventCount,r.documentationSequence).findings})));
 expect(reports).toHaveLength(2);expect(reports[0].time).toBe(reports[1].time);expect(reports[0].count).toBe(reports[1].count);
 expect(reports[0].findings.some(f=>f.label==='Airway')).toBe(false);expect(reports[1].findings.some(f=>f.label==='Airway'&&f.value==='Appears patent')).toBe(true);
 // A payload for AI review contains only the existing approved schema, never internal timing metadata.
 expect(Object.keys(reports[1].findings.find(f=>f.label==='Airway')).sort()).toEqual(['label','source','time','value']);
 await complete(page);
 const cards=page.locator('#reportCards .report-coach-card');
 await expect(cards.nth(0).locator('.eval-example')).not.toContainText('Appears patent');
 await expect(cards.nth(1).locator('.eval-example')).toContainText('Appears patent');
});
test('focused neurological draft uses the same documented-time boundary', async({page})=>{
 await start(page);await page.click('[data-workspace=assess]');await page.locator('[data-assessment-launch=mental]').click();
 await page.locator('#focusMentalChecks').getByRole('button',{name:'Perform check • +5s'}).click();await page.getByRole('button',{name:'A • Alert',exact:true}).click();
 await page.click('#closeFocusedAssessment');await page.click('#closeFieldAssessment');await setup(page);
 await page.click('[data-workspace=assess]');await page.locator('[data-assessment-launch=mental]').click();await page.getByRole('button',{name:'Record observation',exact:true}).click();
 await page.click('#closeFocusedAssessment');await page.click('#closeFieldAssessment');await complete(page);
 await expect(page.locator('#decisionTimeList')).toContainText('No documented findings available at setup');
 const moment=page.locator('#replayMoments article').filter({hasText:'Unmodeled equipment setup decision'});await expect(moment).toContainText('A • Alert');
});
test('partner readings completed during a deliberate wait are not shown as pre-wait evidence',async({page})=>{
 await start(page);await page.click('#openTalk');await page.click('#askPartner');await page.locator('[data-talk-task=monitor]').click();await page.click('#confirmTalkOrder');await page.click('#leaveTalk');
 await page.click('[data-workspace=crew]');await page.click('#action-wait');
 await expect(page.locator('#chartCount')).toHaveText('4 findings');await complete(page);
 const moment=page.locator('#replayMoments article').filter({hasText:'Deliberate waiting decision'});
 await expect(moment).toContainText('No recorded findings were available before this action.');
 await expect(moment).toContainText('SpO₂');
});
