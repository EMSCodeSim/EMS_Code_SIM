const {test,expect}=require('@playwright/test');
async function start(page,width=390,height=844,mode='independent'){
  await page.setViewportSize({width,height});
  await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));
  await page.goto('/patient-simulator-v3/?mode='+mode);
  await page.click('#arrive');await page.click('#contactNow');
  await page.evaluate(()=>{if(document.getElementById('regions').hidden)document.getElementById('watch').click();scrollTo(0,0);});
}
const check=(p,key)=>p.locator('#regions [data-home-check='+key+']');
const vital=(p,key)=>p.locator('#homeVitals [data-home-vital='+key+']');
test('initial patient view opens mental, airway/breathing and circulation without a menu and shares assessment drafts and findings',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await start(page);
  await expect(page.locator('#homeInitialChecks')).toHaveCount(0);
  await expect(page.locator('#regions [data-home-check]')).toHaveCount(3);
  await expect(page.locator('#regions')).toBeInViewport({ratio:1});
  await expect(page.locator('#portrait')).toBeVisible();
  await check(page,'mental').locator('span').click();
  await expect(page.locator('#focusMentalPanel')).toBeVisible();
  await expect(page.locator('#clock')).toHaveText('+00:00');
  const row=page.locator('#focusMentalChecks .focus-stroke-row');
  await row.getByRole('button',{name:/Perform check/}).click();
  await row.getByRole('button',{name:'A • Alert',exact:true}).click();
  await row.getByRole('button',{name:'Record observation'}).click();
  await page.click('#closeFocusedAssessment');
  await expect(check(page,'mental')).toHaveAttribute('title',/^Recorded/);
  await check(page,'airway').locator('span').click();
  await expect(page.locator('[data-observation-part=airway]')).toBeVisible();
  await page.getByRole('button',{name:'Appears patent',exact:true}).click();
  await page.click('#closeFieldAssessment');
  await expect(check(page,'airway')).toHaveAttribute('title','Resume draft');
  const time=await page.locator('#clock').innerText();
  await check(page,'airway').locator('span').click();
  await expect(page.locator('#clock')).toHaveText(time);
  await expect(page.getByRole('button',{name:'Appears patent',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Labored / increased effort',exact:true}).click();
  await page.getByRole('button',{name:'Regular breathing',exact:true}).click();
  await page.getByRole('button',{name:'Record & return to care',exact:true}).click();
  await expect(check(page,'airway')).toHaveAttribute('title',/^Recorded/);
  await check(page,'circulation').locator('span').click();
  await expect(page.locator('[data-observation-part=circulation]')).toBeVisible();
  await page.getByRole('button',{name:'Pale',exact:true}).click();
  await page.getByRole('button',{name:'Palpable — strong',exact:true}).click();
  await page.getByRole('button',{name:'Record & return to care',exact:true}).click();
  await expect(check(page,'circulation')).toHaveAttribute('title',/^Recorded/);
  expect(await page.evaluate(()=>call.events.filter(e=>e.examId==='field-airway'||e.examId==='field-circulation').length)).toBe(2);
  await page.click('#homeViewSwitch');await expect(page.locator('#regions')).toBeHidden();await expect(page.locator('#homeExamMap [data-zone]')).toHaveCount(6);
  await page.click('#homeExamMap [data-zone=neck]');await page.click('[data-exam=veins]');await page.click('#examClose');await expect(page.locator('#homeExamMap')).toBeVisible();
  await page.click('#homeViewSwitch');await expect(check(page,'airway')).toHaveAttribute('title',/^Recorded/);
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
 await check(page,'airway').locator('span').click();await expect(page.locator('[data-observation-part=airway]')).toBeVisible();await page.click('#closeFieldAssessment');
 await page.click('#homeViewSwitch');await expect(page.locator('#regions')).toBeHidden();await expect(page.locator('#homeExamMap')).toBeVisible();
 await vital(page,'bp').click();await expect(page.locator('#instrument')).toBeVisible();await page.click('#abandon');await expect(page.locator('#homeExamMap')).toBeVisible();
 await page.click('#homeViewSwitch');await expect(check(page,'airway')).toHaveAttribute('title','Resume draft');
});
test('assessment photo labels remain separate, tappable and anatomically placed during transport',async({page})=>{
  await start(page,320,568);
  const verify=async()=>{
    await expect(page.locator('#regions [data-home-check]:visible')).toHaveCount(3);
    const result=await page.evaluate(()=>{
      const photo=document.querySelector('#portrait').getBoundingClientRect();
      const tags=[...document.querySelectorAll('#regions button')].map(b=>b.getBoundingClientRect());
      return {within:tags.every(b=>b.left>=photo.left-1&&b.right<=photo.right+1&&b.top>=photo.top-1&&b.bottom<=photo.bottom+1&&b.height>=44),
        separate:tags.every((a,i)=>tags.slice(i+1).every(b=>a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top))};
    });
    expect(result).toEqual({within:true,separate:true});
    for(const key of ['mental','airway','circulation'])await check(page,key).locator('span').click({trial:true});
  };
  await verify();
  await page.click('[data-workspace=transport]');await page.check('#transferForm input[value=crew]');await page.check('#secureCot');await page.click('#depart');
  await page.click('#backToPatient');await verify();
  const before=await page.locator('#clock').innerText();
  await check(page,'mental').locator('span').click();await expect(page.locator('#focusMentalPanel')).toBeVisible();await page.click('#closeFocusedAssessment');await expect(page.locator('#clock')).toHaveText(before);
  await check(page,'airway').locator('span').click();await expect(page.locator('[data-observation-part=airway]')).toBeVisible();await page.click('#closeFieldAssessment');
  await page.click('#homeViewSwitch');await expect(page.locator('#homeExamMap')).toBeVisible();await page.click('#homeViewSwitch');await expect(check(page,'airway')).toHaveAttribute('title','Resume draft');
});
