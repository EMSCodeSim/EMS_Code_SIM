const {test,expect}=require('@playwright/test');
for(const [width,height] of [[320,568],[390,844],[1440,900]]){
  test('Home first with readable dock and distinct chart at '+width,async({page})=>{
    await page.setViewportSize({width,height});await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));
    await page.goto('/patient-simulator-v3/');
    await page.click('#howToPlay summary');await expect(page.locator('#howToPlay')).toContainText('Home also has Crew & resources');
    await page.click('#howToPlay summary');await page.click('#arrive');await page.click('#contactNow');
    await expect(page.locator('#workspaceDock>button').first()).toHaveAttribute('data-workspace','home');
    await page.click('[data-workspace=bag]');await page.click('#action-bronchodilator');
    const modal=page.locator('#therapy .modal-dock-buttons');
    await expect(modal.locator('button').first()).toHaveAttribute('data-modal-destination','home');
    for(const button of await modal.locator('button').all()){
      await expect(button).toBeInViewport({ratio:1});
      expect(await button.evaluate(b=>b.scrollWidth<=b.clientWidth+1)).toBeTruthy();
      expect(await button.locator('span').evaluate(s=>getComputedStyle(s).whiteSpace)).toBe('nowrap');
    }
    await modal.locator('[data-modal-destination=home]').click();
    await expect(page.locator('#therapy')).toBeHidden();
    await expect(page.locator('#workspaceDock [data-workspace=home]')).toHaveAttribute('aria-current','true');
    await expect(page.locator('#bagInventory')).toBeHidden();
    await expect(page.locator('#homeReadingsTitle')).toHaveText('Latest recorded vitals');
    if(width<740)await expect(page.locator('#chartDetails')).toHaveJSProperty('open',false);
    await page.click('[data-workspace=chart]');await expect(page.locator('#chartDetails')).toHaveJSProperty('open',true);
    await expect(page.locator('#chartDetails summary').first()).toContainText('full record');
    await expect(page.locator('#clock')).toHaveText('+00:00');
  });
}
