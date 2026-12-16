'use strict';
const {test,expect}=require('@playwright/test');
const catalog=require('../../quiz/home_med.json');
const byGeneric=new Map(catalog.map(m=>[m.Generic,m]));

test('external drug references, daily drug and study class filters',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  expect(catalog.length).toBeGreaterThanOrEqual(200);
  expect(byGeneric.size).toBe(catalog.length);
  expect(new Set(catalog.map(m=>m.Class)).size).toBeGreaterThanOrEqual(90);
  for(const m of catalog) {
    for(const key of ['Generic','Brand','Class','Category']) expect(m[key],m.Generic+' '+key).toBeTruthy();
    for(const key of Object.keys(m)) expect(['Generic','Brand','Class','Category','Practice']).toContain(key);
  }
  await page.goto('/quiz/home_med.html');
  await expect(page.locator('#hm-med-count')).toHaveText(String(catalog.length));
  await expect(page.locator('#medication h2')).toBeVisible();
  await expect(page.locator('#hm-medlineplus')).toHaveAttribute('href','https://medlineplus.gov/druginformation.html');
  await expect(page.locator('#hm-dailymed')).toHaveAttribute('href','https://dailymed.nlm.nih.gov/dailymed/');
  await expect(page.locator('.hm-lookup-form')).toHaveAttribute('action','https://dailymed.nlm.nih.gov/dailymed/search.cfm');
  await expect(page.locator('#hm-external-query')).toHaveAttribute('name','query');
  await expect(page.locator('.hm-lookup-form')).toHaveAttribute('target','_blank');
  await expect(page.locator('#review-daily')).toHaveAttribute('href',/^https:\/\/dailymed\.nlm\.nih\.gov\/dailymed\/search\.cfm\?query=/);
  await expect(page.locator('#hm-results .hm-study-card')).toHaveCount(12);
  await page.locator('#hm-more').click();
  await expect(page.locator('#hm-results .hm-study-card')).toHaveCount(24);
  await page.locator('#hm-category').selectOption('Diabetes & hormones');
  await page.locator('#hm-class').selectOption('Sulfonylurea');
  await expect(page.locator('#hm-results .hm-study-card')).toHaveCount(1);
  await expect(page.locator('.hm-example-list li')).toHaveCount(3);
  await expect(page.locator('.hm-example-list a').filter({hasText:'Glipizide'})).toHaveAttribute('href','https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=Glipizide');
  await page.locator('#hm-clear').click();
  await expect(page.locator('#hm-class')).toHaveValue('');
  await expect(page.locator('#hm-results .hm-study-card')).toHaveCount(12);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  expect(errors).toEqual([]);
});

async function answer(page,wrong=false,multiple=false){
  const cls=(await page.locator('#hm-question').innerText()).split(': ')[1];
  const names=await page.locator('.hm-option strong').allTextContents();
  expect(names).toHaveLength(6);
  const indexes=names.map((name,i)=>byGeneric.get(name)?.Class===cls?i:-1).filter(i=>i>=0);
  expect(indexes.length).toBeGreaterThanOrEqual(1);
  expect(indexes.length).toBeLessThanOrEqual(multiple?3:1);
  await expect(page.locator('#hm-check')).toBeDisabled();
  for(const index of wrong?[names.findIndex((_,i)=>!indexes.includes(i))]:indexes) await page.locator('.hm-option input').nth(index).check();
  await page.locator('#hm-check').click();
  await expect(page.locator('#hm-feedback strong')).toHaveText(wrong?'Not quite.':'Correct!');
  await expect(page.locator('#hm-feedback .hm-source-link').first()).toHaveAttribute('href',/^https:\/\/dailymed\.nlm\.nih\.gov\/dailymed\/search\.cfm\?query=/);
  await page.locator('#hm-next').click();
}

test('single and multi-select practice, feedback, missed-class review and restart',async({page})=>{
  await page.goto('/quiz/home_med.html#practice');
  await expect(page.locator('#practice')).toBeVisible();
  await page.locator('#hm-start').click();
  for(let i=0;i<10;i++)await answer(page,i===0);
  await expect(page.locator('#hm-summary-score')).toHaveText('9 / 10 correct');
  await expect(page.locator('#hm-review .hm-review-entry')).toHaveCount(1);
  await page.locator('#hm-review button').click();
  await expect(page.locator('#reference')).toBeVisible();
  await page.locator('#practice-mode').click();
  await page.locator('#hm-restart').click();
  await page.locator('#hm-practice-category').selectOption('Heart & circulation');
  await page.locator('#hm-difficulty').selectOption('multiple');
  await page.locator('#hm-start').click();
  for(let i=0;i<10;i++)await answer(page,false,true);
  await expect(page.locator('#hm-summary-score')).toHaveText('10 / 10 correct');
  await page.locator('#hm-restart').click();
  await page.locator('#hm-name-mode').selectOption('brand');
  await page.locator('#hm-start').click();
  const label=await page.locator('.hm-option strong').first().innerText();
  expect(catalog.some(m=>m.Brand.split(',')[0].trim()===label)).toBeTruthy();
  await page.locator('#hm-end').click();
  await expect(page.locator('#hm-summary-heading')).toHaveText('Practice ended');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
});

test('medication load failure provides a readable fallback',async({page})=>{
  await page.route('**/quiz/home_med.json*',route=>route.fulfill({status:503,body:'Unavailable'}));
  await page.goto('/quiz/home_med.html');
  await expect(page.locator('#hm-error')).toBeVisible();
  await expect(page.locator('#hm-loading')).toBeHidden();
  await expect(page.locator('#reference')).toBeHidden();
  await expect(page.locator('#hm-medlineplus')).toBeVisible();
  await expect(page.locator('#hm-dailymed')).toBeVisible();
});
