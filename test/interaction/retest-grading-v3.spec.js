const {test,expect}=require('@playwright/test');
async function openWorksheet(page,mode){
 const tabs=page.locator('#historyQuickTabs');
 if(await tabs.isVisible()){await page.click('[data-history-mode='+mode+']');return;}
 if(await page.locator('#interview').isVisible())await page.click('#interview [data-modal-destination=assess]');
 else if(!await page.locator('#fieldAssessment').isVisible())await page.click('#workspaceDock [data-workspace=assess]');
 await expect(page.locator('#fieldAssessment')).toBeVisible();
 if(await page.locator('#assessmentOverview').isVisible())await page.click('#assessmentOverview');
 await page.click('[data-assessment-launch=history-'+mode+']');
}
async function start(page){
 await page.setViewportSize({width:390,height:844});
 await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));
 await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
}
async function manualPulse(page){
 await page.clock.install();
 await page.click('[data-workspace=assess]');await page.click('[data-field-part=circulation]');
 await page.getByRole('button',{name:'Count radial pulse',exact:true}).click();await page.click('#count');await page.clock.fastForward(15500);
 await page.fill('#estimate','108');await page.getByRole('button',{name:'Regular',exact:true}).click();await page.click('#save');
 await page.click('#closeFieldAssessment');
}
async function oxygen(page){
 await page.click('[data-workspace=bag]');await page.click('#action-oxygen');
 await page.check('input[value=mask]');await page.click('#nextTherapy');await page.check('input[value=prepare]');
 await page.check('#therapySettingsUnknown');await page.check('input[value=order]');await page.click('#nextTherapy');
}
test('a manual baseline pulse is credited as a recorded finding even when the combined objective is incomplete',async({page})=>{
 await start(page);await manualPulse(page);await oxygen(page);
 const before=await page.evaluate(()=>review(call)[1]);
 expect(before[1]).toBeFalsy();expect(before[2]).toMatch(/Pulse recorded 108.*SpO₂ not recorded before treatment/);
 await page.click('[data-workspace=bag]');await page.click('#action-monitor');await page.click('#attach');await page.click('#record');
 page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
 await expect(page.locator('#feedback')).toContainText('Baseline pulse and oxygen saturation set incomplete');
 await expect(page.locator('#feedback')).toContainText('Pulse recorded 108 /min (manual)');
 await expect(page.locator('#feedback')).toContainText('SpO₂ not recorded before treatment');
 await expect(page.locator('[data-domain=priority]')).toContainText('Pulse recorded 108 /min (manual)');
 await expect(page.locator('[data-domain=priority]')).toContainText('(at or after treatment)');
 await expect(page.locator('#gradeCount')).toContainText('of 12 objectives recorded');
});
test('ordinary transport monitoring is separated from elapsed explicit waits in debrief',async({page})=>{
 await start(page);
 await page.click('[data-workspace=transport]');await page.check('#transferForm input[value=crew]');await page.check('#secureCot');await page.click('#depart');
 await page.click('#ride');await page.click('#ride');
 page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
 const waitCard=page.locator('#decisionSummaryCards article').filter({hasText:'Explicit wait time'});
 await expect(waitCard.locator('strong')).toHaveText('00:00');
 await expect(page.locator('[data-domain=waiting]')).toHaveCount(0);
 await expect(page.locator('[data-domain=transit-monitoring]')).toHaveAttribute('data-quality','recorded');
 await expect(page.locator('#decisionTimeList')).toContainText('Transit monitoring time: 01:00');
 await expect(page.locator('#decisionTimeList')).toContainText('Normal travel and observation time; no wait penalty.');
 await expect(page.locator('#replayMoments')).toContainText('Transit monitoring interval');
 await expect(page.locator('#replayMoments')).not.toContainText('Deliberate waiting decision');
});

test('worksheet latest reply follows receipt order when evidence arrives out of question order',async({page})=>{
 await start(page);await page.click('#openTalk');await openWorksheet(page,'sample');
 // Controlled async-event fixture: an earlier asked question receives its
 // authored reply after a subsequent action. The receipt time is later.
 await page.evaluate(()=>{
   call.time=35;
   call.events.push({key:'history',topic:'meds',speaker:'Patient',reply:'Albuterol inhaler.',time:10,documentedAt:35,documentedSequence:2},
     {key:'history',topic:'allergies',speaker:'Patient',reply:'No drug allergies.',time:20,documentedAt:20,documentedSequence:1});
   renderFocusedHistory();
 });
 const worksheet=page.locator('#historyWorksheet [data-history-field=M]');
 await expect(worksheet.locator('.worksheet-source')).toContainText('00:35 (asked 00:10) • Patient');
 await expect(page.locator('#historyLatestReply')).toContainText('00:35 (asked 00:10) • Patient: Albuterol inhaler.');
});
