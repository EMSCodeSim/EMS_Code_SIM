const {test,expect}=require('@playwright/test');

async function contact(page){
  await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));
  await page.goto('/patient-simulator-v3/');
  await expect(page.locator('#fieldTop header .case-tag')).toBeVisible();
  await page.click('#arrive');
  await page.click('#contactNow');
  await expect(page.locator('#homeReadings')).toBeVisible();
  await page.evaluate(()=>scrollTo(0,0));
}
for(const width of [320,390])test('compact patient workspace preserves controls on '+width+'px phones',async({page})=>{
  await page.setViewportSize({width,height:width===320?568:844});
  await contact(page);
  const before=await page.locator('#clock').innerText();
  const layout=await page.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const t=rect('#fieldTop'),b=rect('#homeReadings'),p=rect('#portrait'),a=rect('#sceneSound'),v=rect('#soundLevel'),d=rect('#workspaceDock');
    return {top:b.top+scrollY,portraitBottom:p.bottom,dockTop:d.top,headerHeight:t.height,audioHeight:a.height,volumeHeight:v.height,controlsSeparate:a.right<=v.left,overflow:document.documentElement.scrollWidth>innerWidth};
  });
  expect(layout.top).toBeLessThanOrEqual(150);
  expect(layout.headerHeight).toBeLessThanOrEqual(50);
  expect(layout.audioHeight).toBeGreaterThanOrEqual(44);
  expect(layout.volumeHeight).toBeGreaterThanOrEqual(44);
  expect(layout.controlsSeparate).toBe(true);
  expect(layout.overflow).toBe(false);
  expect(layout.portraitBottom).toBeLessThan(layout.dockTop);
  await expect(page.locator('#watch')).toBeVisible();
  await expect(page.locator('#dockPhase')).toHaveText('On scene');
  await expect(page.locator('#callProgress [aria-current=step]')).toHaveText('Patient contact');
  await page.click('#sceneSound');
  await expect(page.locator('#sceneSound')).toHaveAttribute('aria-pressed','true');
  await page.locator('#soundLevel').focus();await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#soundLevel')).toHaveValue('59');
  await page.click('#sceneSound');await expect(page.locator('#sceneSound')).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('#clock')).toHaveText(before);
  await page.click('[data-workspace=assess]');await expect(page.locator('#fieldAssessment')).toBeVisible();
  await page.click('#closeFieldAssessment');await expect(page.locator('#homeReadings')).toBeVisible();
});
test('desktop retains the full header and call-phase progression',async({page})=>{
  await page.setViewportSize({width:1200,height:900});await contact(page);
  await expect(page.locator('#fieldTop header .case-tag')).toBeVisible();
  const nav=await page.locator('#callProgress').boundingBox();expect(nav.height).toBeGreaterThan(20);
  await expect(page.locator('#sceneSound')).toBeVisible();
  await expect(page.locator('#soundLevel')).toBeVisible();
  await expect(page.locator('#watch')).toBeVisible();
});
