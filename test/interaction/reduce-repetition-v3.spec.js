const {test,expect}=require('@playwright/test');
const {clearSiteStorage}=require('./helpers');
async function contact(page){
 await clearSiteStorage(page);await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
 if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
}
async function combined(page){
 await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');
 for(const label of ['Appears patent','Labored / increased effort','Regular breathing'])await page.getByRole('button',{name:label,exact:true}).click();
 await page.getByRole('button',{name:'Record finding',exact:true}).click();
}
test('immediately following breathing assessment, rate-only recording avoids repeating effort and rhythm',async({page})=>{
 await contact(page);await combined(page);await expect(page.locator('#clock')).toHaveText('+00:05');
 await expect(page.locator('#chartCount')).toHaveText('2 findings');
 await page.clock.install({time:new Date('2026-01-01T12:00:00Z')});await page.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
 await page.locator('[data-assessment-launch=respirations]').click();await page.click('#startExam');await page.clock.fastForward(30000);await page.clock.runFor(100);
 await expect(page.locator('#respRateOnly')).toBeVisible();
 await expect(page.locator('.prior-breathing')).toContainText('Regular breathing');
 await expect(page.locator('#respRhythm')).toBeHidden();await expect(page.locator('#respEffort')).toBeHidden();
 await page.click('#respRateOnly');await expect(page.locator('#respRhythm')).toBeVisible();
 await page.click('#respRateOnly');await expect(page.locator('#saveExam')).toBeDisabled();
 await page.fill('#examAnswer','32');await page.click('#saveExam');await page.click('#examClose');
 await expect(page.locator('#clock')).toHaveText('+00:35');
 await expect(page.locator('#chartCount')).toHaveText('3 findings');
 await expect(page.locator('#chartLatest [data-finding-key=rr]')).toContainText('32/min');
 await expect(page.locator('#chartLatest [data-finding-key=rr]')).not.toContainText('Regular');
 await expect(page.locator('#chartLatest [data-finding-key=effort]')).toContainText('00:05');
 await expect(page.locator('#chartLatest [data-finding-key=effort]')).not.toContainText('00:35');
 await expect(page.locator('[data-assessment-launch=respirations] .assessment-tool-recorded')).toContainText('00:35 · Student');
 await page.locator('[data-assessment-launch=respirations]').click();await page.click('#startExam');await page.clock.fastForward(30000);await page.clock.runFor(100);
 await expect(page.locator('#respRateOnly')).toHaveCount(0);await page.fill('#examAnswer','30');await expect(page.locator('#saveExam')).toBeDisabled();
 await page.click('#examClose');await page.click('#closeFieldAssessment');
 page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
 await expect(page.locator('[data-review-part=airway]')).toContainText('Regular breathing');
 await expect(page.locator('[data-review-part=airway]').getByText(/Simulated reference/)).toHaveCount(1);
 await expect(page.locator('[data-review-part=breathing]')).toHaveCount(0);
});
test('OPQRST does not ask the same authored question twice; prior replies are reused and reasking stays intentional',async({page})=>{
 await contact(page);await page.click('#openTalk');await page.fill('#question','When did this start?');await page.press('#question','Enter');await page.click('#leaveTalk');
 await page.click('[data-workspace=assess]');await page.locator('[data-assessment-launch=history-opqrst]').click();
 await expect(page.locator('#focusHistoryGuide')).toContainText('20 minutes');
 await expect(page.locator('[data-focus-topic=onset]')).toHaveCount(1);
 await expect(page.locator('[data-focus-topic=breathing]')).toHaveCount(1);
 await expect(page.locator('[data-focus-topic=onset]')).toContainText('Ask again');
 await expect(page.locator('#clock')).toHaveText('+00:10');
 await page.click('#leaveTalk');await page.click('#closeFieldAssessment');
 await expect(page.locator('#clock')).toHaveText('+00:10');
});
async function pulseOx(page){
 await page.click('[data-workspace=assess]');await page.locator('[data-assessment-launch=monitor]').click();await page.click('#attach');await page.click('#record');await page.click('#closeFieldAssessment');
}
test('reuse only selected recorded chart rows without retyping or duplicating; handoff stays a distinct report',async({page})=>{
 await contact(page);await pulseOx(page);await page.click('[data-workspace=bag]');await page.click('#action-bronchodilator');
 await page.check('input[value=vial]');await page.check('input[value=nebulizer]');await page.click('#nextTherapy');await page.check('input[value=prepare]');await page.check('input[value=verify]');await page.check('#therapySettingsUnknown');await page.check('input[value=order]');await page.click('#nextTherapy');
 await page.click('[data-workspace=transport]');await page.check('#transferForm input[value=crew]');await page.check('#secureCot');await page.click('#depart');
 await pulseOx(page);
 const clock=await page.locator('#clock').textContent(),count=await page.locator('#chartCount').textContent();
 await page.click('#openRadio');await expect(page.locator('#observed')).toHaveValue('');await page.locator('#radioEvidence summary').click();
 await expect(page.locator('#radioEvidenceRows [data-report-finding=bp]')).toHaveCount(0);
 const latest=page.locator('#radioEvidenceRows [data-report-finding=spo2][data-report-recency=latest]');
 const earlier=page.locator('#radioEvidenceRows [data-report-finding=spo2][data-report-recency=earlier]');
 await latest.click();await expect(page.locator('#radioForm .radio-actions')).toBeInViewport();const value=await page.locator('#observed').inputValue();expect(value).toContain('SpO₂:');expect(value).toContain('student');
 await latest.click();await expect(page.locator('#observed')).toHaveValue(value);await expect(page.locator('#radioEvidenceStatus')).toContainText('already');
 await earlier.click();expect((await page.locator('#observed').inputValue()).match(/SpO₂:/g)).toHaveLength(2);
 await expect(page.locator('#clock')).toHaveText(clock);await expect(page.locator('#chartCount')).toHaveText(count);
 await expect(page.locator('#concern')).toHaveValue('');await expect(page.locator('#careGiven')).toHaveValue('');
 await page.locator('#radioEvidence summary').click();await page.fill('#concern','Fictional breathing difficulty');await page.fill('#careGiven','Nebulizer started; reassessing');await page.click('#radioForm .primary');
 for(let i=0;i<10&&await page.locator('#ride').isVisible();i++)await page.click('#ride');
 await expect(page.locator('#dockPhase')).toHaveText('At hospital');await page.click('[data-workspace=transport]');await expect(page.locator('#handoff')).toHaveValue('');
 await page.locator('#handoffEvidence summary').click();await expect(page.locator('#handoffEvidenceRows .prior-radio')).toContainText('Fictional breathing difficulty');
 await page.locator('#handoffEvidenceRows [data-report-finding=spo2][data-report-recency=latest]').click();
 await expect(page.locator('#handoff')).not.toHaveValue('');await expect(page.locator('#handoff')).not.toHaveValue(/Fictional breathing difficulty/);
 await expect(page.locator('#report')).toBeHidden();await page.locator('#handoffEvidence summary').click();
 await page.fill('#handoff','Current response and ongoing care. '+await page.locator('#handoff').inputValue());page.once('dialog',d=>d.accept());await page.click('#finish');
 await expect(page.locator('#report')).toBeVisible();await expect(page.locator('#reportCards .report-coach-card')).toHaveCount(2);
});
