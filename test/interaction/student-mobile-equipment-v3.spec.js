const {test,expect}=require('@playwright/test');
async function start(page,width=390,height=844){
 await page.setViewportSize({width,height});await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
}
test('common bag has one visible control per item including albuterol and oxygen, and all 99 remain searchable',async({page})=>{
 await start(page);await page.click('[data-workspace=bag]');
 const quick=page.locator('#bagQuickItems');
 await expect(quick.locator('#action-oxygen')).toBeInViewport();
 await expect(quick.locator('#action-bronchodilator')).toBeInViewport();
 const names=await page.locator('#bagInventory [data-bag-item]').evaluateAll(nodes=>nodes.map(n=>n.dataset.bagItem));
 expect(names.length).toBe(99);expect(new Set(names).size).toBe(99);
 await page.click('#action-oxygen');await page.check('input[value=mask]');await page.click('#nextTherapy');
 await expect(page.locator('#nextTherapy')).toBeDisabled();await page.click('#prepareDevice');await page.click('#prepareDevice');
 await expect(page.locator('#therapyStep')).toHaveText('3 / 3 • Review');await expect(page.locator('#therapySettingsUnknown')).toBeVisible();
 await page.check('#therapySettingsUnknown');await page.check('input[value=order]');await page.click('#nextTherapy');
 await expect(page.locator('#action-oxygen')).toBeDisabled();
 await expect(page.locator('#action-oxygen')).toContainText('Already started');
 await page.fill('#bagSearch','oxygen');await expect(page.locator('#bagQuickAccess')).toBeHidden();
 await expect(page.locator('#bagItems #action-oxygen')).toHaveCount(1);
 await expect(page.locator('#bagItems #action-oxygen')).toBeDisabled();
});
test('assessment and communication headers do not overlap and partner actions are prominent on phone',async({page})=>{
 await start(page);await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');
 const title=await page.locator('#fieldAssessmentTitle').boundingBox(),clock=await page.locator('#assessmentClock').boundingBox(),done=await page.locator('#closeFieldAssessment').boundingBox();
 expect(title.x+title.width).toBeLessThanOrEqual(clock.x+1);expect(clock.y+clock.height).toBeLessThanOrEqual(done.y+1);
 await page.click('#closeFieldAssessment');await page.click('#openTalk');
 const talk=await page.locator('#talkTitle').boundingBox(),back=await page.locator('#leaveTalk').boundingBox();
 expect(talk.x+talk.width).toBeLessThanOrEqual(back.x+1);
 await page.click('#askPartner');await expect(page.locator('#talkTasks')).toBeInViewport();
 await page.fill('#question','Please get a set of vitals');await page.click('#askForm button');
 await expect(page.locator('#confirmTalkOrder')).toBeInViewport();
 await page.click('#confirmTalkOrder');await expect(page.locator('#partnerUpdate')).toContainText('Partner');
});
