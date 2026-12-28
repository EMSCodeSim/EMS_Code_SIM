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
 await page.goto('/patient-simulator-v3/');
 await page.click('#arrive');await page.click('#contactNow');
}
async function say(page,text){await page.fill('#question',text);await page.press('#question','Enter');}
function row(page,letter){return page.locator('#historyWorksheet [data-history-field='+letter+']');}
test('dedicated SAMPLE and OPQRST fill from out-of-order replies in different chats and roles without charging time to open',async({page})=>{
 await start(page);await page.click('#openTalk');
 await expect(page.locator('#historyQuickTabs')).toBeHidden();
 await say(page,'When did you last eat?');await expect(page.locator('#dialogue')).toContainText(/sandwich/i);
 await page.click('#leaveTalk');await page.click('[data-workspace=assess]');
 const sample=page.locator('[data-assessment-launch=history-sample]');await expect(sample).toBeInViewport({ratio:1});await sample.click();
 await expect(page.locator('#talkTitle')).toHaveText('SAMPLE history');await expect(page.locator('#historyWorksheet')).toBeVisible();
 await expect(page.locator('#historyWorksheet .worksheet-card')).toHaveCount(6);
 await expect(row(page,'L')).toContainText(/sandwich/i);await expect(row(page,'L')).toContainText('00:10 • Patient');
 await expect(row(page,'A')).toContainText('Not established');await expect(page.locator('#historyWorksheet .worksheet-progress')).toContainText('1 of 6');
 await expect(page.locator('#dialogue')).toBeHidden();
 await say(page,'Any allergies?');await expect(row(page,'A')).toContainText('No drug allergies');await expect(page.locator('#historyLatestReply')).toContainText('No drug allergies');
 await openWorksheet(page,'opqrst');await expect(page.locator('#talkTitle')).toHaveText('OPQRST history');
 await expect(page.locator('#historyWorksheet .worksheet-card')).toHaveCount(6);
 await say(page,'What makes it worse?');await expect(row(page,'P')).toContainText(/dust/i);
 await expect(row(page,'P')).toContainText('Partial');await say(page,'What helps?');await expect(row(page,'P')).toContainText(/barely helped|no relief/i);
 await say(page,'When did this start?');await expect(row(page,'O')).toContainText('20 minutes');await expect(row(page,'T')).toContainText('20 minutes');
 await page.click('#interview [data-modal-destination=talk]');await expect(page.locator('#dialogue')).toBeVisible();await page.click('#askFriend');await say(page,'How was she before this?');
 await openWorksheet(page,'sample');await expect(row(page,'P')).not.toContainText('completely normal');await expect(row(page,'E')).toContainText('completely normal');await expect(row(page,'E')).toContainText('Friend');
 await expect(row(page,'E')).toContainText(/dust/i);await expect(row(page,'M')).toContainText(/barely helped|no relief/i);await expect(row(page,'A')).toContainText('No drug allergies');
 await expect(page.locator('#clock')).toHaveText('+01:00');await page.click('#leaveTalk');await expect(page.locator('#fieldAssessment')).toBeVisible();await page.click('#closeFieldAssessment');
 await expect(page.locator('#clock')).toHaveText('+01:00');
 page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
 await expect(page.locator('#focusReviewRows')).toContainText('completely normal');await expect(page.locator('#focusReviewRows')).toContainText('Friend');await expect(page.locator('#focusReviewRows')).toContainText('No drug allergies');
});
test('worksheet cannot invent an answer or numeric severity; shared talk draft stays intact',async({page})=>{
 await start(page);await page.click('#openTalk');await openWorksheet(page,'opqrst');
 await say(page,'What is the meaning of life?');await expect(page.locator('#historyWorksheet .worksheet-progress')).toContainText('0 of 6');
 await expect(row(page,'S')).toContainText('Not established');await expect(row(page,'S')).toContainText('numeric rating is not authored');await expect(row(page,'R')).toContainText('radiation is not separately authored');
 await page.fill('#question','What medications do you take?');await openWorksheet(page,'sample');await expect(page.locator('#question')).toHaveValue('What medications do you take?');await page.press('#question','Enter');await expect(row(page,'M')).toContainText('albuterol inhaler');
 await openWorksheet(page,'opqrst');await expect(page.locator('#historyWorksheet .worksheet-progress')).toContainText('0 of 6');
 await page.click('#interview [data-modal-destination=talk]');await expect(page.locator('#dialogue')).toContainText('albuterol inhaler');await expect(page.locator('#clock')).toHaveText('+00:20');
 await page.click('#leaveTalk');await openWorksheet(page,'sample');await expect(page.locator('[data-history-mode=sample]')).toContainText('1/6');await expect(row(page,'M')).toContainText('albuterol inhaler');
});

for(const snapshotFirst of [true,false]){
 test('current symptom does not establish severity or time course '+(snapshotFirst?'before':'after')+' onset',async({page})=>{
  await start(page);await page.click('#openTalk');
  const snapshot='How is your breathing right now?',onset='When did this start?';
  await say(page,snapshotFirst?snapshot:onset);
  await openWorksheet(page,'opqrst');
  if(snapshotFirst){
   await expect(row(page,'Q').locator('.worksheet-state')).toHaveText('Partial');
   await expect(row(page,'S').locator('.worksheet-state')).toHaveText('Unknown');
   await expect(row(page,'T').locator('.worksheet-state')).toHaveText('Unknown');
   await expect(page.locator('#historyWorksheet .worksheet-progress')).toContainText('0 of 6 recorded · 1 partial');
   await expect(page.locator('[data-history-mode=opqrst]')).toContainText('0/6 recorded · 1 partial');
   await expect(page.locator('#historyWorksheet progress')).toHaveJSProperty('value',0);
  }else await expect(row(page,'T').locator('.worksheet-state')).toHaveText('Partial');
  await say(page,snapshotFirst?onset:snapshot);
  await expect(row(page,'Q').locator('.worksheet-state')).toHaveText('Partial');
  await expect(row(page,'S').locator('.worksheet-state')).toHaveText('Unknown');
  await expect(row(page,'T').locator('.worksheet-state')).toHaveText('Partial');
  await expect(row(page,'T').locator('.worksheet-group').nth(1)).toContainText('Not established');
  await expect(page.locator('#historyWorksheet .worksheet-progress')).toContainText('1 of 6 recorded · 2 partial');
  await expect(row(page,'T')).toContainText('20 minutes');
  await expect(row(page,'T')).not.toContainText('It’s hard to breathe');
  await say(page,'How severe is your breathing?');
  await expect(row(page,'S').locator('.worksheet-state')).toHaveText('Partial');
  await expect(row(page,'S')).toContainText('few words');
  await say(page,'How has your breathing changed?');
  await expect(row(page,'T').locator('.worksheet-state')).toHaveText('Partial'); // Reply still lacks comparative evidence.
  // Repeated conversational actions advance the actual authored model. An
  // explicit question after deterioration can establish a real change.
  await page.click('#interview [data-modal-destination=talk]');
  for(let i=0;i<8;i++)await say(page,'Any allergies?');
  await openWorksheet(page,'opqrst');
  await say(page,'How has your breathing changed?');
  await expect(row(page,'T').locator('.worksheet-state')).toHaveText('Recorded');
  await expect(row(page,'T').locator('.worksheet-group').nth(1)).toContainText(/tired|harder|worse/i);
  await page.click('#leaveTalk');if(await page.locator('#fieldAssessment').isVisible())await page.click('#closeFieldAssessment');page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
  await expect(page.locator('#focusReviewRows')).toContainText('T • Time / course — Recorded');
 });
}
test('medication usage cannot establish a name; clarification obtains name without duplicating evidence',async({page})=>{
 await start(page);await page.click('#openTalk');await openWorksheet(page,'sample');
 await say(page,'Have you tried your inhaler?');
 await expect(row(page,'M').locator('.worksheet-state')).toHaveText('Partial');
 await expect(row(page,'M')).toContainText('Medication name not established');
 await expect(row(page,'M')).toContainText(/3 times|three times/i);
 await say(page,'Have you tried your inhaler?');
 await expect(row(page,'M').locator('.worksheet-group').nth(1).locator('p')).toHaveCount(1);
 await say(page,"What is it called?");
 await expect(row(page,'M').locator('.worksheet-state')).toHaveText('Recorded');
 await expect(row(page,'M').locator('.worksheet-group').first()).toContainText('albuterol inhaler');
 await expect(row(page,'M').locator('.worksheet-note')).toContainText('Medication name documented');
 await expect(row(page,'M').locator('.worksheet-note')).not.toContainText('does not establish');
 await expect(row(page,'M')).not.toContainText('Jordan Hale');
 await say(page,"What's the name of your inhaler?");
 await expect(row(page,'M').locator('.worksheet-group').first().locator('p')).toHaveCount(1);
 await say(page,'What medications are you allergic to?');
 await expect(row(page,'A')).toContainText('No drug allergies');
 await expect(row(page,'L').locator('.worksheet-state')).toHaveText('Unknown');
 await page.click('#leaveTalk');if(await page.locator('#fieldAssessment').isVisible())await page.click('#closeFieldAssessment');page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
 await expect(page.locator('#missed')).toContainText('patient name');
 await expect(page.locator('#missed')).not.toContainText('medication name');
 await expect(page.locator('#focusReviewRows')).toContainText('M • Medications — Recorded');
});
