const {test,expect}=require('@playwright/test');
for(const [width,height] of [[320,568],[390,844],[1440,900]]){
 test('Talk foreground, recipient and composer fit at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height});
  await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));
  await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');await page.click('#openTalk');
  await expect(page.locator('#talkExtras')).not.toHaveAttribute('open','');
  await expect(page.locator('#talkLocalOnly')).toBeHidden();
  await expect(page.locator('#talkAiNotice')).toBeInViewport({ratio:1});
  for(const target of ['#historyQuickTabs','#dialogue','#askPatient','#askFire','#question','#askForm button','#interview .modal-workspace-dock'])
   await expect(page.locator(target)).toBeInViewport({ratio:1});
  const log=await page.locator('#dialogue').boundingBox(),people=await page.locator('#askPatient').boundingBox(),question=await page.locator('#question').boundingBox();
  expect(log.y+log.height).toBeLessThanOrEqual(people.y);
  expect(people.y+people.height).toBeLessThanOrEqual(question.y);
  await page.fill('#question','When did this start?');await page.press('#question','Enter');
  await expect(page.locator('#dialogue')).toContainText('20 minutes');
  await page.click('#askFriend');await expect(page.locator('#question')).toHaveAttribute('placeholder','Message friend…');
  await page.fill('#question','What happened?');await page.press('#question','Enter');
  await expect(page.locator('#dialogue .friend')).toContainText(/walking near the field/i);
  await expect(page.locator('#dialogue .patient')).toContainText('20 minutes');
  await page.click('[data-history-mode=opqrst]');await expect(page.locator('#historyWorksheet')).toContainText('20 minutes');
  await page.click('[data-history-mode=all]');
  await page.click('#talkExtras>summary');await expect(page.locator('#talkLocalOnly')).toBeVisible();await page.click('#talkLocalOnly');
  await expect(page.locator('#talkAiNotice')).toContainText('no conversation AI request');
  await page.click('#talkExtras>summary');
  await page.fill('#question','Draft message');
  await page.click('#interview [data-modal-destination=home]');await page.click('#openTalk');await page.click('#askFriend');
  await expect(page.locator('#question')).toHaveValue('Draft message');
  await expect(page.locator('#dialogue .patient')).toContainText('20 minutes');
 });
}
