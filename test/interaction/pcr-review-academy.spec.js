'use strict';
const { test, expect } = require('@playwright/test');
const answers = {"lessons":[1,2,1,2,1,1],"audits":[[0,2],[0,2],[0,1,2],[0,3],[0,3],[0,1],[0]],"exam":[0,1,2,0,2,1,1,2,1,0,2,1,2,0,1,0,2,1,0,2]};
test('PCR review academy: activity gating, scoring, persistence and reset', async ({page}) => {
  await page.goto('/ems-pcr-review-academy.html');
  await expect(page.locator('#exam-fields')).toBeDisabled();
  await page.locator('[data-lesson="0"] input').first().check();
  await page.locator('[data-lesson="0"] button').click();
  await expect(page.locator('#progress')).toHaveAttribute('value','0');
  for (let i=0;i<answers.lessons.length;i++) {
    const form=page.locator('[data-lesson="'+i+'"]');
    await form.locator('input[value="'+answers.lessons[i]+'"]').check();
    await form.locator('button').click();
  }
  for (let i=0;i<answers.audits.length;i++) {
    const form=page.locator('[data-audit="'+i+'"]');
    for (const n of answers.audits[i]) await form.locator('input[value="'+n+'"]').check();
    await form.locator('button').click();
  }
  await expect(page.locator('#progress')).toHaveAttribute('value','13');
  await expect(page.locator('#exam-fields')).toBeEnabled();
  await page.reload();
  await expect(page.locator('#progress')).toHaveAttribute('value','13');
  for (let i=0;i<answers.exam.length;i++) await page.locator('input[name="q'+i+'"][value="'+((answers.exam[i]+1)%3)+'"]').check();
  await page.locator('#exam-form button').click();
  await expect(page.locator('#exam-result')).toContainText('0/20');
  await expect(page.locator('#completion')).toBeHidden();
  await page.locator('#retake').click();
  for (let i=0;i<answers.exam.length;i++) await page.locator('input[name="q'+i+'"][value="'+answers.exam[i]+'"]').check();
  await page.locator('#exam-form button').click();
  await expect(page.locator('#completion-score')).toContainText('20/20');
  await page.reload();
  await expect(page.locator('#completion')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  page.once('dialog',d=>d.accept());
  await page.locator('#reset').click();
  await expect(page.locator('#progress')).toHaveAttribute('value','0');
  await expect(page.locator('#exam-fields')).toBeDisabled();
  await expect(page.locator('#completion')).toBeHidden();
});
test('PCR academy is discoverable from the training library',async ({page})=>{
  await page.goto('/ems-training-library.html');
  await page.getByRole('link',{name:/EMS PCR Review Academy/}).click();
  await expect(page.getByRole('heading',{name:'EMS PCR Review Academy',exact:true})).toBeVisible();
});
