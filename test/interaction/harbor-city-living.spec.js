'use strict';
const {test,expect}=require('@playwright/test');
test('living world completes, persists, and resets independently of story and career', async ({page})=>{
  const key='emscodesim.harbor-city.living.v1';
  await page.goto('/harbor-city.html');
  await page.evaluate(()=>{localStorage.setItem('emscodesim.harbor-city.v1',JSON.stringify({radio:{count:1,best:12},handoff:{count:0,best:0},rig:{count:0,best:0}}));localStorage.setItem('emscodesim.station24.story.v1',JSON.stringify(['quiet-house-observations']));});
  await page.reload();
  await page.getByRole('link',{name:'Play Living World'}).click();
  const event=page.locator('#world-event');
  for(let i=0;i<6;i++){
    await expect(page.locator('#world-day')).toHaveText('Chapter '+(i+1)+' of 6');
    await event.locator('button').nth(i%3).click();
    await expect(page.locator('#world-journal li')).toHaveCount(i+1);
  }
  await expect(page.locator('#world-day')).toContainText('complete');
  await page.reload();
  await expect(page.locator('#world-day')).toContainText('complete');
  await expect(page.locator('#world-journal li')).toHaveCount(6);
  await page.locator('#world-reset').click();
  await page.locator('#world-reset-no').click();
  await expect(page.locator('#world-day')).toContainText('complete');
  await page.locator('#world-reset').click();
  await page.locator('#world-reset-yes').click();
  await expect(page.locator('#world-day')).toHaveText('Chapter 1 of 6');
  expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).history,key)).toEqual([]);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('emscodesim.station24.story.v1')))).toEqual(['quiet-house-observations']);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('emscodesim.harbor-city.v1')).radio.count)).toBe(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
