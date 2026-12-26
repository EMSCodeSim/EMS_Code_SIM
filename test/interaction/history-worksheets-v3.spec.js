const {test,expect}=require('@playwright/test');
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
 await expect(page.locator('#historyQuickTabs')).toBeInViewport({ratio:1});
 await say(page,'When did you last eat?');await expect(page.locator('#dialogue')).toContainText(/sandwich/i);
 await page.click('#leaveTalk');await page.click('[data-workspace=assess]');
 const sample=page.locator('[data-assessment-launch=history-sample]');await expect(sample).toBeInViewport({ratio:1});await sample.click();
 await expect(page.locator('#talkTitle')).toHaveText('SAMPLE history');await expect(page.locator('#historyWorksheet')).toBeVisible();
 await expect(page.locator('#historyWorksheet .worksheet-card')).toHaveCount(6);
 await expect(row(page,'L')).toContainText(/sandwich/i);await expect(row(page,'L')).toContainText('00:10 • Patient');
 await expect(row(page,'A')).toContainText('Not established');await expect(page.locator('#historyWorksheet .worksheet-progress')).toContainText('1 of 6');
 await expect(page.locator('#dialogue')).toBeHidden();
 await say(page,'Any allergies?');await expect(row(page,'A')).toContainText('No drug allergies');await expect(page.locator('#historyLatestReply')).toContainText('No drug allergies');
 await page.click('[data-history-mode=opqrst]');await expect(page.locator('#talkTitle')).toHaveText('OPQRST history');
 await expect(page.locator('#historyWorksheet .worksheet-card')).toHaveCount(6);
 await say(page,'What makes it worse?');await expect(row(page,'P')).toContainText(/dust/i);
 await expect(row(page,'P')).toContainText('Partial');await say(page,'What helps?');await expect(row(page,'P')).toContainText(/barely helped|no relief/i);
 await say(page,'When did this start?');await expect(row(page,'O')).toContainText('20 minutes');await expect(row(page,'T')).toContainText('20 minutes');
 await page.click('[data-history-mode=all]');await expect(page.locator('#dialogue')).toBeVisible();await page.click('#askFriend');await say(page,'How was she before this?');
 await page.click('[data-history-mode=sample]');await expect(row(page,'P')).toContainText('completely normal');await expect(row(page,'P')).toContainText('Friend');
 await expect(row(page,'E')).toContainText(/dust/i);await expect(row(page,'M')).toContainText(/barely helped|no relief/i);await expect(row(page,'A')).toContainText('No drug allergies');
 await expect(page.locator('#clock')).toHaveText('+01:00');await page.click('#leaveTalk');await expect(page.locator('#fieldAssessment')).toBeVisible();await page.click('#closeFieldAssessment');
 await expect(page.locator('#clock')).toHaveText('+01:00');
 page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
 await expect(page.locator('#focusReviewRows')).toContainText('completely normal');await expect(page.locator('#focusReviewRows')).toContainText('Friend');await expect(page.locator('#focusReviewRows')).toContainText('No drug allergies');
});
test('worksheet cannot invent an answer or numeric severity; shared talk draft stays intact',async({page})=>{
 await start(page);await page.click('#openTalk');await page.click('[data-history-mode=opqrst]');
 await say(page,'What is the meaning of life?');await expect(page.locator('#historyWorksheet .worksheet-progress')).toContainText('0 of 6');
 await expect(row(page,'S')).toContainText('Not established');await expect(row(page,'S')).toContainText('numeric rating is not authored');await expect(row(page,'R')).toContainText('radiation is not separately authored');
 await page.fill('#question','What medications do you take?');await page.click('[data-history-mode=sample]');await expect(page.locator('#question')).toHaveValue('What medications do you take?');await page.press('#question','Enter');await expect(row(page,'M')).toContainText('albuterol inhaler');
 await page.click('[data-history-mode=opqrst]');await expect(page.locator('#historyWorksheet .worksheet-progress')).toContainText('0 of 6');
 await page.click('[data-history-mode=all]');await expect(page.locator('#dialogue')).toContainText('albuterol inhaler');await expect(page.locator('#clock')).toHaveText('+00:20');
 await page.click('#leaveTalk');await page.click('#openTalk');await expect(page.locator('[data-history-mode=sample]')).toContainText('1/6');await page.click('[data-history-mode=sample]');await expect(row(page,'M')).toContainText('albuterol inhaler');
});
