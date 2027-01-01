const {test,expect}=require('@playwright/test');
async function start(page){
 await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
 if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
 await page.click('[data-workspace=bag]');
}
test('full equipment bag can be searched and categorized without changing the call',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await start(page);await expect(page.locator('#bagInventory')).toBeVisible();
 const total=await page.locator('#bagInventory [data-bag-item]').count();expect(total).toBeGreaterThanOrEqual(70);
 await expect(page.locator('#bagCount')).toHaveText(total+' items');
 await expect(page.locator('#action-bronchodilator small')).toBeHidden();
 await expect(page.locator('#bagItems [data-bag-group]')).toHaveCount(8);
 const search=await page.locator('#bagSearch').boundingBox(),clear=await page.locator('#bagClear').boundingBox();expect(search.width).toBeGreaterThan(150);expect(clear.width).toBeLessThan(100);
 const all=await page.locator('[data-bag-category=all]').boundingBox(),assess=await page.locator('[data-bag-category=assessment]').boundingBox();expect(Math.abs(all.y-assess.y)).toBeLessThan(2);
 await page.locator('[data-bag-category=trauma]').click();
 await expect(page.locator('[data-bag-group]')).toHaveCount(1);
 await expect(page.locator('[data-bag-item=Tourniquet]')).toBeVisible();await expect(page.locator('#action-oxygen')).toBeHidden();
 await page.locator('[data-bag-item=Tourniquet]').click();
 await expect(page.locator('#bagItemDialog')).toBeVisible();await expect(page.locator('#bagItemInfo')).toContainText('No patient action recorded');await page.click('#closeBagItem');
 await expect(page.locator('#clock')).toHaveText('+00:00');await expect(page.locator('#chartCount')).toHaveText('0 findings');
 await page.fill('#bagSearch','nitro');await expect(page.locator('#bagItems [data-bag-item]')).toHaveCount(1);
 await page.locator('[data-bag-item=Nitroglycerin]').click();await expect(page.locator('#bagItemName')).toHaveText('Nitroglycerin');await expect(page.locator('#therapy')).toBeHidden();await page.click('#closeBagItem');
 await page.fill('#bagSearch','D50');await expect(page.locator('#bagEmpty')).toBeVisible();
 await page.fill('#bagSearch','blood pressure');await expect(page.locator('#action-bp')).toBeVisible();await page.click('#action-bp');await expect(page.locator('#instrument')).toBeVisible();await page.click('#abandon');
 await expect(page.locator('#clock')).toHaveText('+00:00');
 await page.fill('#bagSearch','nasal cannula');await expect(page.locator('#action-oxygen')).toBeVisible();await page.click('#action-oxygen');await expect(page.locator('#therapy')).toBeVisible();await expect(page.locator('input[value=cannula]')).toBeVisible();await page.click('#cancelTherapy');
 await page.click('#bagClear');await expect(page.locator('#bagCount')).toHaveText(total+' items');
 await page.locator('[data-bag-category=advanced]').click();await expect(page.locator('[data-bag-item=Adenosine]')).toBeVisible();
 await page.click('[data-workspace=assess]');await expect(page.locator('#bagInventory')).toBeHidden();await page.click('#closeFieldAssessment');
 await page.click('[data-workspace=bag]');await expect(page.locator('#bagCount')).toHaveText(total+' items');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 for(const key of ['lungs','bp','monitor','capno','oxygen','bronchodilator'])await expect(page.locator('#action-'+key)).toHaveCount(1);
 expect(errors).toEqual([]);
});
test('original bag actions retain verification and completion across filters and body views',async({page})=>{
 await start(page);
 await page.locator('[data-bag-category=airway]').click();await page.click('#action-oxygen');
 await page.locator('input[value=cannula]').check();await page.click('#nextTherapy');await page.check('input[value=prepare]');await page.check('#therapySettingsUnknown');await page.check('input[value=order]');await page.click('#nextTherapy');
 await expect(page.locator('#clock')).toHaveText('+00:10');await expect(page.locator('#action-oxygen')).toBeDisabled();
 await page.locator('[data-bag-category=medications]').click();await expect(page.locator('#action-oxygen')).toBeHidden();
 await page.click('#backToPatient');await page.click('#homeViewSwitch');await expect(page.locator('#homeExamMap')).toBeVisible();await page.click('#homeViewSwitch');
 await page.click('[data-workspace=bag]');await expect(page.locator('#action-oxygen')).toBeHidden();await page.click('[data-bag-category=airway]');await expect(page.locator('#action-oxygen')).toBeVisible();await expect(page.locator('#action-oxygen')).toBeDisabled();await expect(page.locator('#clock')).toHaveText('+00:10');
 await page.locator('[data-bag-item="Bag-valve-mask (BVM)"]').click();await expect(page.locator('#bagItemDialog')).toBeVisible();await page.click('#closeBagItem');
 await expect(page.locator('#clock')).toHaveText('+00:10');
});
