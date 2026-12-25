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
async function chapter(page,label,index){
  const picker=page.locator('#caseLessonChapterPicker');
  if(await picker.isVisible())await picker.selectOption(String(index));
  else await page.getByRole('button',{name:label,exact:true}).click();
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
  await chapter(page,'Home meds',2);
  await expect(page.locator('#caseLessonBody')).toContainText('Albuterol');
  await expect(page.locator('#caseLessonBody')).toContainText('Budesonide–formoterol');
  await expect(page.locator('#caseLessonBody')).toContainText('not an immediate rescue treatment');
  await chapter(page,'Field care',3);
  await expect(page.locator('#caseLessonBody')).toContainText('no dosing table');
  await chapter(page,'Red flags',4);
  await expect(page.locator('#caseLessonBody')).toContainText('Quiet chest');
  await page.locator('#caseLessonBody summary').click();
  await expect(page.locator('#caseLessonBody a').first()).toHaveAttribute('href',/ginasthma\.org/);
  await chapter(page,'Quick check',5);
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
  for(const id of ['closeCaseLesson','lessonNext',await page.locator('#caseLessonChapterPicker').isVisible()?'caseLessonChapterPicker':'caseLessonTabs']){
    const rect=await page.locator('#'+id).boundingBox();expect(rect.y).toBeGreaterThanOrEqual(0);expect(rect.y+rect.height).toBeLessThanOrEqual(page.viewportSize().height+1);
  }
  await page.click('#lessonNext');await expect(page.locator('#lessonPosition')).toHaveText('Section 2 of 6');
  await page.click('#closeCaseLesson');await page.emulateMedia({media:'print'});await expect(page.locator('#caseLessonCard')).toBeHidden();await expect(page.locator('#printSummary')).toBeVisible();
  await page.emulateMedia({media:'screen'});await page.click('#retry');await expect(page.locator('#caseLessonCard')).toBeHidden();
});

test('full-screen lesson reader has legible text and reachable controls on narrow phone displays',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await start(page);page.once('dialog',d=>d.accept());await page.click('#endIncomplete');await page.click('#openCaseLesson');
  for(const size of [{width:320,height:568},{width:393,height:852},{width:430,height:932}]){
    await page.setViewportSize(size);
    const dialog=page.locator('#caseLessonDialog'),picker=page.locator('#caseLessonChapterPicker'),body=page.locator('#caseLessonBody');
    await expect(picker).toBeVisible();await expect(page.locator('#caseLessonTabs')).toBeHidden();
    const rect=await dialog.boundingBox();expect(rect.x).toBeLessThanOrEqual(1);expect(rect.width).toBeGreaterThanOrEqual(size.width-1);expect(rect.height).toBeGreaterThanOrEqual(size.height-1);
    for(const i of ['0','2','5']){
      await picker.selectOption(i);await expect(picker).toHaveValue(i);
      expect(await body.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
      expect(await body.locator('.lesson-lead').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(18);
      expect(await body.locator('.lesson-lead').evaluate(el=>parseFloat(getComputedStyle(el).lineHeight))).toBeGreaterThanOrEqual(27);
      const readingViewport=await body.boundingBox();expect(readingViewport.height).toBeGreaterThan(size.height*.5);
      await body.evaluate(el=>el.scrollTop=el.scrollHeight);
      for(const id of ['closeCaseLesson','caseLessonChapterPicker','lessonPrevious','lessonNext']){
        const button=await page.locator('#'+id).boundingBox();expect(button.y).toBeGreaterThanOrEqual(0);expect(button.height).toBeGreaterThanOrEqual(44);expect(button.y+button.height).toBeLessThanOrEqual(size.height+1);
      }
    }
  }
  await page.click('#lessonNext');await expect(page.locator('#caseLessonDialog')).toBeHidden();
});
