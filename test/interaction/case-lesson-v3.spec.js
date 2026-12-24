const {test,expect}=require('@playwright/test');
async function start(page){
  await page.goto('/patient-simulator-v3/');
  await expect(page.locator('#caseLessonCard')).toBeHidden();
  await expect(page.locator('#caseLessonBody')).toBeEmpty();
  await page.click('#arrive');await page.click('#contactNow');
  if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
  await expect(page.locator('#caseLessonDialog')).toBeHidden();
  await expect(page.locator('#caseLessonBody')).toBeEmpty();
}
test('optional asthma lesson stays out of active call, has six chapters and returns without changing score or evidence',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await start(page);page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
  await expect(page.locator('#caseLessonCard')).toBeVisible();await expect(page.locator('#caseLessonDialog')).toBeHidden();
  const score=await page.locator('#grade').innerText(),summary=await page.locator('#summary').innerText(),trend=await page.locator('#trend').innerText();
  await page.click('#openCaseLesson');await expect(page.locator('#caseLessonDialog')).toBeVisible();
  await expect(page.locator('#caseLessonTabs button')).toHaveCount(6);
  await expect(page.locator('.lesson-airways svg')).toHaveCount(2);
  await expect(page.locator('#caseLessonBody')).toContainText('Muscle tightens');
  await expect(page.locator('#lessonPrevious')).toBeDisabled();
  await page.click('#lessonNext');await expect(page.locator('#caseLessonBody')).toContainText('Wheeze is not a diagnosis');
  await page.getByRole('button',{name:'Home meds',exact:true}).click();
  await expect(page.locator('#caseLessonBody')).toContainText('Albuterol');
  await expect(page.locator('#caseLessonBody')).toContainText('Budesonide–formoterol');
  await expect(page.locator('#caseLessonBody')).toContainText('not an immediate rescue treatment');
  await page.getByRole('button',{name:'Field care',exact:true}).click();
  await expect(page.locator('#caseLessonBody')).toContainText('no dosing table');
  await page.getByRole('button',{name:'Red flags',exact:true}).click();
  await expect(page.locator('#caseLessonBody')).toContainText('Quiet chest');
  await page.locator('#caseLessonBody summary').click();
  await expect(page.locator('#caseLessonBody a').first()).toHaveAttribute('href',/ginasthma\.org/);
  await page.getByRole('button',{name:'Quick check',exact:true}).click();
  const questions=page.locator('.lesson-question');await expect(questions).toHaveCount(4);
  await questions.nth(0).locator('button').nth(1).click();await expect(questions.nth(0).locator('.lesson-feedback')).toContainText('Review and try again');
  await questions.nth(0).locator('button').nth(0).click();await expect(questions.nth(0).locator('.lesson-feedback')).toContainText('Correct');
  for(let i=1;i<4;i++)await questions.nth(i).locator('button').nth(i).click();
  await expect(page.locator('#lessonCheckResult')).toHaveText('4 of 4 answered • 4 correct. Optional practice only.');
  await page.click('#lessonNext');await expect(page.locator('#caseLessonDialog')).toBeHidden();
  await expect(page.locator('#grade')).toHaveText(score);await expect(page.locator('#summary')).toHaveText(summary);expect(await page.locator('#trend').innerText()).toBe(trend);
  await page.click('#openCaseLesson');await expect(page.locator('#lessonCheckResult')).toContainText('4 correct');
  await page.getByRole('button',{name:'Try the questions again'}).click();await expect(page.locator('#lessonCheckResult')).toContainText('0 of 4 answered');
  await page.click('#closeCaseLesson');await expect(page.locator('#caseLessonDialog')).toBeHidden();expect(errors).toEqual([]);
});
test('lesson header, navigation and close fit phone and desktop without horizontal overflow',async({page})=>{
  await start(page);page.once('dialog',d=>d.accept());await page.click('#endIncomplete');await page.click('#openCaseLesson');
  const dialog=page.locator('#caseLessonDialog');
  expect(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
  const body=page.locator('#caseLessonBody');await expect(body).toBeVisible();
  await body.evaluate(e=>e.scrollTop=e.scrollHeight);
  for(const id of ['closeCaseLesson','lessonNext','caseLessonTabs']){
    const rect=await page.locator('#'+id).boundingBox();expect(rect.y).toBeGreaterThanOrEqual(0);expect(rect.y+rect.height).toBeLessThanOrEqual(page.viewportSize().height+1);
  }
  await page.click('#lessonNext');await expect(page.locator('#lessonPosition')).toHaveText('Section 2 of 6');
  await page.click('#closeCaseLesson');await page.emulateMedia({media:'print'});await expect(page.locator('#caseLessonCard')).toBeHidden();await expect(page.locator('#printSummary')).toBeVisible();
  await page.emulateMedia({media:'screen'});await page.click('#retry');await expect(page.locator('#caseLessonCard')).toBeHidden();
});
