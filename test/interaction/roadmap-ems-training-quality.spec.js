'use strict';
const { test, expect } = require('@playwright/test');
const { blockThirdPartyNoise, watchPageErrors } = require('./helpers');
const fs = require('node:fs');
test('Roadmap hub surfaces skills and renewal and returns from resource', async ({page}) => {
 await blockThirdPartyNoise(page);
 const noErrors = watchPageErrors(page);
 await page.goto('/roadmap/');
 await expect(page.locator('.tile')).toHaveCount(6);
 await expect(page.getByRole('link',{name:'NREMT renewal guide →'})).toBeVisible();
 await page.getByRole('link',{name:'Skills & Drills'}).click();
 await page.getByRole('link',{name:/Interactive vitals & assessment lab/}).click();
 await expect(page.getByRole('link',{name:'← EMS training center'})).toBeVisible();
 await page.getByRole('link',{name:'← EMS training center'}).click();
 await expect(page).toHaveURL(/\/roadmap\/$/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await noErrors();
});
test('ready EMS drills can be searched and new handoff exercise opens', async ({page}) => {
 await blockThirdPartyNoise(page);
 const noErrors = watchPageErrors(page);
 await page.goto('/ems-drills.html');
 await expect(page.locator('#drillCount')).toContainText('ready-to-run');
 await page.locator('#drillSearch').fill('Evidence, Not Assumptions');
 await expect(page.locator('#drillGrid .drill-card')).toHaveCount(1);
 await page.locator('#drillGrid summary').click();
 await expect(page.getByText('Observer marks each demonstrated behavior separately.')).toBeVisible();
 await page.locator('#drillSearch').fill('unknown-xyz');
 await expect(page.locator('#drillGrid')).toContainText('No matching');
 await page.locator('#drillSearch').fill('');
 expect(await page.locator('#drillGrid .drill-card').count()).toBeGreaterThan(1);
 await noErrors();
});
test('partner checklist is interactive without exposing case by default', async ({page}) => {
 await blockThirdPartyNoise(page);
 await page.goto('/emt-partner-handoff-practice.html');
 await expect(page.locator('.partner-script p')).toBeHidden();
 await page.locator('.partner-script summary').click();
 await expect(page.locator('.partner-script p')).toBeVisible();
 for (const item of await page.locator('#handoffChecklist input').all()) await item.check();
 await expect(page.locator('#handoffCount')).toHaveText('4 of 4 observed');
 await page.locator('#resetChecklist').click();
 await expect(page.locator('#handoffCount')).toHaveText('0 of 4 observed');
});
test('CE mobile cards preserve progress and CSV values', async ({page}) => {
 await blockThirdPartyNoise(page);
 const noErrors=watchPageErrors(page);
 await page.goto('/2027-ems-continuing-education-planner.html');
 await page.locator('#target').fill('40');
 await page.getByLabel('Planned hours 1',{exact:true}).fill('5');
 await page.getByLabel('Earned hours 1',{exact:true}).fill('4');
 await expect(page.locator('#ceProgressText')).toHaveText('4 / 40 entered hours (10%)');
 await page.getByLabel('Earned hours 1',{exact:true}).fill('-1');
 await expect(page.locator('#export')).toBeDisabled();
 await expect(page.locator('#ceValidation')).toBeVisible();
 await page.getByLabel('Earned hours 1',{exact:true}).fill('4');
 await expect(page.locator('#export')).toBeEnabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 const pending = page.waitForEvent('download');
 await page.locator('#export').click();
 const d=await pending;
 expect(d.suggestedFilename()).toBe('2027-ems-ce-planner.csv');
 expect(fs.readFileSync(await d.path(),'utf8')).toContain('"January","Airway and ventilation","5","4"');
 await noErrors();
});

test('linked learning hub has loaded artwork and a stable phone layout', async ({page}) => {
 await blockThirdPartyNoise(page);
 await page.goto('/roadmap/');
 const hero=page.locator('.hub-hero');
 await expect(hero.locator('h1')).toHaveText('EMS Training & Learning Center');
 await expect.poll(()=>hero.locator('.hub-photo').evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
 await expect(page.locator('.launch-grid .launch-card')).toHaveCount(3);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await expect(page.locator('.learning:visible')).toHaveCount(0);
 await page.getByRole('link',{name:/Study Center/}).click();
 await expect(page.locator('#study')).toBeVisible();
 await expect(page.locator('.learning:visible')).toHaveCount(1);
 await page.getByRole('link',{name:'PCR Review Academy'}).click();
 await expect(page.getByRole('link',{name:'← EMS training center'})).toBeVisible();
 await expect(page.locator('body')).toHaveClass(/rr-learning-page/);
 await page.getByRole('link',{name:'← EMS training center'}).click();
 await expect(page).toHaveURL(/\/roadmap\/$/);
});

test('compact category navigation keeps direct hashes, back and unique resources', async ({page, browser}) => {
 await blockThirdPartyNoise(page);
 await page.goto('/roadmap/');
 await expect(page.locator('.learning:visible')).toHaveCount(0);
 await expect(page.locator('.tile[aria-expanded="false"]')).toHaveCount(6);
 for (const tile of await page.locator('.tile').all()) {
  const hash = await tile.getAttribute('href');
  await tile.click();
  await expect(page.locator(hash)).toBeVisible();
  await expect(page.locator('.learning:visible')).toHaveCount(1);
  await expect(tile).toHaveAttribute('aria-expanded','true');
 }
 await page.locator('.learning:visible .category-close').click();
 await expect(page).toHaveURL(/#categories$/);
 await expect(page.locator('.learning:visible')).toHaveCount(0);
 await page.goBack();
 await expect(page.locator('#exam')).toBeVisible();
 await page.goForward();
 await expect(page.locator('.learning:visible')).toHaveCount(0);
 await page.goto('/roadmap/#study');
 await expect(page.locator('#study')).toBeVisible();
 await expect(page.locator('a[href="/ems-pcr-review-academy"]')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 const fallback=await browser.newPage({javaScriptEnabled:false});
 try {
  await fallback.goto(new URL('/roadmap/',page.url()).href);
  await expect(fallback.locator('.learning:visible')).toHaveCount(6);
 } finally { await fallback.close(); }
});
