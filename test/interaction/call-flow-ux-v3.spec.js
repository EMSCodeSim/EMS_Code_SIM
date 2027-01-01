const {test,expect}=require('@playwright/test');
const {clearSiteStorage}=require('./helpers');
async function start(page){
 await clearSiteStorage(page);await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
 if(await page.locator('#skipOpening').isVisible())await page.click('#skipOpening');
}
test('call context follows bag scrolling, partner tasks and transport; one dock selection',async({page})=>{
 await start(page);await page.click('[data-workspace=bag]');
 await page.locator('[data-bag-item="Tourniquet"]').scrollIntoViewIfNeeded();
 await expect(page.locator('#dockClock')).toBeInViewport();await expect(page.locator('#dockClock')).toHaveText('+00:00');
 await expect(page.locator('#workspaceDock [aria-current=true]')).toHaveCount(1);
 await expect(page.locator('[data-workspace=bag]')).toHaveAttribute('aria-current','true');
 await page.click('#openTalk');await page.click('#askPartner');await page.click('[data-talk-task=monitor]');await page.click('#confirmTalkOrder');await page.click('#leaveTalk');
 await expect(page.locator('#dockTask')).toContainText('35s');
 await page.click('[data-workspace=crew]');await page.click('#action-wait');await expect(page.locator('#dockClock')).toHaveText('+01:00');await expect(page.locator('#dockTask')).toBeHidden();
 await page.click('[data-workspace=transport]');await page.locator('input[name=move][value=crew]').check();await page.check('#secureCot');await page.click('#depart');
 await expect(page.locator('#dockPhase')).toContainText('ETA 04:00');
 await page.click('[data-workspace=chart]');await expect(page.locator('[data-workspace=chart]')).toHaveAttribute('aria-current','true');
 await expect(page.locator('#workspaceDock [aria-current=true]')).toHaveCount(1);
 await expect(page.locator('#dockPhase')).toBeInViewport();
 await page.click('[data-workspace=transport]');await expect(page.locator('[data-workspace=transport]')).toHaveAttribute('aria-current','true');
 await page.click('#ride');await expect(page.locator('#dockPhase')).toContainText('ETA 03:30');
 await expect(page.locator('#dockClock')).toHaveText(await page.locator('#clock').textContent());
});
test('communication keeps message composer visible and drafts isolated by recipient',async({page})=>{
 await start(page);await page.click('#openTalk');await page.fill('#question','Any allergies?');
 await page.click('#askPartner');await expect(page.locator('#question')).toHaveValue('');
 await page.fill('#question','Please obtain vitals');
 await expect(page.locator('#question')).toBeInViewport({ratio:1});await expect(page.locator('#dialogue')).toBeInViewport();
 await page.click('#askPatient');await expect(page.locator('#question')).toHaveValue('Any allergies?');
 await page.click('#leaveTalk');await expect(page.locator('#clock')).toHaveText('+00:00');
 await page.click('#openTalk');await expect(page.locator('#question')).toHaveValue('Any allergies?');
 await page.press('#question','Enter');await expect(page.locator('#dialogue')).toContainText('allergies');
 await page.click('#askPartner');await expect(page.locator('#question')).toHaveValue('Please obtain vitals');
 await page.press('#question','Enter');await expect(page.locator('#talkOrder')).toBeVisible();
 await page.click('#confirmTalkOrder');await expect(page.locator('#partnerUpdate')).toContainText('35s left');
 await page.click('#askPatient');await expect(page.locator('#question')).toHaveValue('');
 await expect(page.locator('#question')).toBeInViewport({ratio:1});
 await expect(page.locator('#dialogue')).toContainText('Partner');
 await page.click('#leaveTalk');await expect(page.locator('#clock')).toHaveText('+00:10');
});
test('small phone keeps recipients, message input and navigation usable',async({page})=>{
 await page.setViewportSize({width:320,height:568});await start(page);
 await page.click('#openTalk');await page.click('#askPartner');
 await expect(page.locator('#question')).toBeInViewport({ratio:1});
 await expect(page.locator('#dialogue')).toBeInViewport();
 await expect(page.locator('#askFire')).toBeInViewport({ratio:1});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.click('[data-talk-task=monitor]');await expect(page.locator('#confirmTalkOrder')).toBeInViewport({ratio:1});
 await page.click('#cancelTalkOrder');await page.click('#leaveTalk');await expect(page.locator('#clock')).toHaveText('+00:00');
 await expect(page.locator('#dockClock')).toBeInViewport({ratio:1});
});
