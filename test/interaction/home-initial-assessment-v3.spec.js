const {test,expect}=require('@playwright/test');
async function start(page,width=390,height=844,mode='independent'){
  await page.setViewportSize({width,height});
  await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));
  await page.goto('/patient-simulator-v3/?mode='+mode);
  await page.click('#arrive');await page.click('#contactNow');
  await page.evaluate(()=>scrollTo(0,0));
}
const check=(p,key)=>p.locator('[data-home-check='+key+']');
const vital=(p,key)=>p.locator('#homeVitals [data-home-vital='+key+']');
test('initial patient view opens mental, airway/breathing and circulation without a menu and shares assessment drafts and findings',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await start(page);
  await expect(page.locator('#homeInitialChecks')).toBeInViewport({ratio:1});
  await expect(page.locator('#portrait')).toBeVisible();
  await check(page,'mental').click();
  await expect(page.locator('#focusMentalPanel')).toBeVisible();
  await expect(page.locator('#clock')).toHaveText('+00:00');
  const row=page.locator('#focusMentalChecks .focus-stroke-row');
  await row.getByRole('button',{name:/Perform check/}).click();
  await row.getByRole('button',{name:'A • Alert',exact:true}).click();
  await row.getByRole('button',{name:'Record observation'}).click();
  await page.click('#closeFocusedAssessment');
  await expect(check(page,'mental')).toContainText('Recorded');
  await check(page,'airway').click();
  await expect(page.locator('[data-observation-part=airway]')).toBeVisible();
  await page.getByRole('button',{name:'Appears patent',exact:true}).click();
  await page.click('#closeFieldAssessment');
  await expect(check(page,'airway')).toContainText('Resume draft');
  const time=await page.locator('#clock').innerText();
  await check(page,'airway').click();
  await expect(page.locator('#clock')).toHaveText(time);
  await expect(page.getByRole('button',{name:'Appears patent',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Labored / increased effort',exact:true}).click();
  await page.getByRole('button',{name:'Regular breathing',exact:true}).click();
  await page.getByRole('button',{name:'Record & return to care',exact:true}).click();
  await expect(check(page,'airway')).toContainText('Recorded');
  await check(page,'circulation').click();
  await expect(page.locator('[data-observation-part=circulation]')).toBeVisible();
  await page.getByRole('button',{name:'Pale',exact:true}).click();
  await page.getByRole('button',{name:'Palpable — strong',exact:true}).click();
  await page.getByRole('button',{name:'Record & return to care',exact:true}).click();
  await expect(check(page,'circulation')).toContainText('Recorded');
  expect(await page.evaluate(()=>call.events.filter(e=>e.examId==='field-airway'||e.examId==='field-circulation').length)).toBe(2);
  await page.click('#homeViewSwitch');await expect(page.locator('#homeInitialChecks')).toBeHidden();await expect(page.locator('#homeExamMap [data-zone]')).toHaveCount(6);
  await page.click('#homeExamMap [data-zone=neck]');await page.click('[data-exam=veins]');await page.click('#examClose');await expect(page.locator('#homeExamMap')).toBeVisible();
  await page.click('#homeViewSwitch');await expect(check(page,'airway')).toContainText('Recorded');
  expect(errors).toEqual([]);
});
test('all four Home vital tiles open the canonical measurement and only completed evidence populates them',async({page})=>{
 await start(page);
 for(const [key,dialog,close] of [['rr','#physical','#examClose'],['pulse','#pulseDialog','#cancel'],['bp','#instrument','#abandon']]){
  await vital(page,key).click();await expect(page.locator(dialog)).toBeVisible();
  if(key==='rr')await expect(page.locator('#startExam')).toBeVisible();
  await page.click(close);await expect(page.locator('#clock')).toHaveText('+00:00');await expect(vital(page,key).locator('strong')).toHaveText('—');
 }
 await vital(page,'spo2').click();await expect(page.locator('#instrument')).toBeVisible();await page.click('#attach');
 await expect(vital(page,'spo2').locator('strong')).toHaveText('—');await page.click('#record');
 await expect(vital(page,'spo2').locator('strong')).toHaveText('89%');await expect(vital(page,'spo2')).toContainText('Student');
 expect(await page.evaluate(()=>call.events.filter(e=>e.key==='monitor').length)).toBe(1);
 await page.click('#manage');await page.click('#assign-monitor');await expect(vital(page,'spo2')).toBeDisabled();
 await page.click('#crewResources');await page.click('#action-wait');await page.click('#backToPatient');
 await expect(vital(page,'spo2')).toBeEnabled();await expect(vital(page,'spo2')).toContainText('Partner');
});
test('small phone and learning mode preserve both assessment views and reachable vital controls',async({page})=>{
 await start(page,320,568,'learning');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 for(const key of ['mental','airway','circulation']){
  const button=check(page,key);await expect(button).toBeInViewport({ratio:1});expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 await check(page,'airway').click();await expect(page.locator('[data-observation-part=airway]')).toBeVisible();await page.click('#closeFieldAssessment');
 await page.click('#homeViewSwitch');await expect(page.locator('#homeInitialChecks')).toBeHidden();await expect(page.locator('#homeExamMap')).toBeVisible();
 await vital(page,'bp').click();await expect(page.locator('#instrument')).toBeVisible();await page.click('#abandon');await expect(page.locator('#homeExamMap')).toBeVisible();
 await page.click('#homeViewSwitch');await expect(check(page,'airway')).toContainText('Resume draft');
});
