const {test,expect}=require('@playwright/test');
async function start(page,width=390,height=844){
 await page.setViewportSize({width,height});await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));
 await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
 if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
}
test('Home and Chart are distinct, no duplicate crew menu or chat history tabs',async({page})=>{
 await start(page);await expect(page.locator('#regions [data-home-check]')).toHaveCount(3);
 await expect(page.locator('#crewResources,#homeMessages,#homeResponse')).toHaveCount(0);
 await expect(page.locator('#fieldChart')).toBeHidden();
 await expect(page.locator('#homeALS')).toBeVisible();await expect(page.locator('#homeWait')).toBeVisible();
 await page.click('#homeWait');await expect(page.locator('#clock')).toHaveText('+01:00');
 await page.click('#homeALS');await expect(page.locator('#clock')).toHaveText('+01:05');await expect(page.locator('#homeALS')).toBeDisabled();
 await page.click('#openTalk');await expect(page.locator('#historyQuickTabs')).toBeHidden();
 await page.fill('#question','Any allergies?');await page.press('#question','Enter');await expect(page.locator('#dialogue')).toContainText('No drug allergies');
 await page.click('#interview [data-modal-destination=assess]');
 await expect(page.locator('.field-more')).toHaveCount(0);await expect(page.locator('[data-assessment-launch=body-map]')).toBeVisible();
 await page.click('[data-assessment-launch=history-sample]');await expect(page.locator('#historyWorksheet')).toContainText('No drug allergies');
 await page.click('#interview [data-modal-destination=chart]');await expect(page.locator('#fieldChart')).toBeVisible();await expect(page.locator('#portrait')).toBeHidden();
 await expect(page.locator('#chartLatest')).toContainText('No findings recorded');await page.click('#backToPatient');
 await expect(page.locator('#fieldChart')).toBeHidden();await expect(page.locator('#portrait')).toBeVisible();
 await expect(page.locator('#clock')).toHaveText('+01:15');
});
test('direct mental tag opens only its own assessment, no extra choice menu',async({page})=>{
 await start(page,320,568);await page.click('#regions [data-home-check=mental]');
 await expect(page.locator('#focusAssessment .focus-options')).toBeHidden();
 await expect(page.locator('#focusMentalPanel')).toBeVisible();await expect(page.locator('#focusTitle')).toHaveText('Mental status');
 await page.click('#focusAssessment [data-modal-destination=assess]');await expect(page.locator('[data-assessment-launch=mental]')).toBeVisible();
 await page.click('[data-assessment-launch=stroke]');await expect(page.locator('#focusAssessment .focus-options')).toBeHidden();
 await expect(page.locator('#focusStrokePanel')).toBeVisible();await expect(page.locator('#focusTitle')).toHaveText('Stroke screen');
});
