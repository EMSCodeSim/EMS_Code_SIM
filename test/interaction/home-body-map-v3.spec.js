const {test,expect}=require('@playwright/test');
async function start(page,mode='independent'){
  await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));
  await page.goto('/patient-simulator-v3/?mode='+mode);
  await page.click('#arrive');await page.click('#contactNow');
}
test('Home switches to shared body map, records via existing region tools, and preserves view without time cost',async({page})=>{
  await page.setViewportSize({width:390,height:844});await start(page);
  const initial=await page.locator('#clock').innerText();
  await page.click('#homeViewSwitch');
  await expect(page.locator('#homeViewSwitch')).toHaveText('Patient view');
  await expect(page.locator('#homeExamMap #anatomy')).toBeVisible();
  await expect(page.locator('#homeExamMap [data-zone]')).toHaveCount(6);
  await expect(page.locator('#anatomy')).toHaveCount(1);
  await expect(page.locator('#portrait')).toBeHidden();
  await expect(page.locator('#watch')).toBeHidden();
  await expect(page.locator('#clock')).toHaveText(initial);
  await page.click('#homeExamMap [data-zone=neck]');
  await expect(page.locator('#physical')).toBeVisible();
  await expect(page.locator('#regionTitle')).toHaveText('Neck');
  await expect(page.locator('#clock')).toHaveText(initial);
  await page.click('[data-exam=veins]');
  await expect(page.locator('#examFinding')).toContainText('jugular');
  await expect(page.locator('#clock')).toHaveText('+00:05');
  expect(await page.evaluate(()=>call.events.filter(e=>e.examId==='veins').length)).toBe(1);
  await page.click('#examClose');
  await expect(page.locator('#homeExamMap #anatomy')).toBeVisible();
  await expect(page.locator('#homeVitals')).toBeVisible();
  await expect(page.locator('#homeExamMap [data-zone=neck]')).toBeFocused();
  // A body region may open an existing independent assessment; closing it
  // restores the same region and returning Home retains the map.
  await page.click('#homeExamMap [data-zone=chest]');
  await page.click('[data-exam=effort]');
  await expect(page.locator('#fieldAssessment')).toBeVisible();
  await page.click('#fieldAssessment [data-modal-destination=home]');
  await expect(page.locator('#physical')).toBeHidden();
  await expect(page.locator('#homeExamMap #anatomy')).toBeVisible();
  // The regular assessment path still opens the single canonical map.
  await page.click('[data-workspace=assess]');
  if(!await page.locator('[data-assessment-launch=body-map]').isVisible())await page.click('#assessmentOverview');
  await page.click('[data-assessment-launch=body-map]');
  await expect(page.locator('#physical #anatomy')).toBeVisible();
  await page.click('#physical [data-modal-destination=home]');
  await expect(page.locator('#homeExamMap #anatomy')).toBeVisible();
  const clock=await page.locator('#clock').innerText();
  await page.click('#homeViewSwitch');
  await expect(page.locator('#portrait')).toBeVisible();
  await expect(page.locator('#homeExamMap')).toBeHidden();
  await expect(page.locator('#homeViewSwitch')).toHaveText('Body map');
  await expect(page.locator('#clock')).toHaveText(clock);
});
test('home map follows ambulance image and numbered regions through transport',async({page})=>{
  await page.setViewportSize({width:390,height:844});await start(page);
  await page.click('#homeViewSwitch');
  await page.click('[data-workspace=transport]');await page.check('#transferForm input[value=crew]');await page.check('#secureCot');await page.click('#depart');
  await page.click('#workspaceDock [data-workspace=home]');
  await expect(page.locator('#homeExamMap #anatomy')).toBeVisible();
  await expect(page.locator('#examPatient')).toHaveAttribute('src',/ambulance\.webp|poses\/cot-/);
  await expect(page.locator('#homeExamMap [data-zone]')).toHaveCount(6);
  await expect(page.locator('#homeExamMap svg')).toHaveAttribute('viewBox','0 0 400 300');
  const clock=await page.locator('#clock').innerText();
  await page.click('#homeExamMap [data-zone=limbs]');
  await expect(page.locator('#regionTitle')).toHaveText('Extremities');
  await expect(page.locator('#examButtons [data-exam=radial]')).toBeVisible();
  await expect(page.locator('#clock')).toHaveText(clock);
  await page.click('#examClose');await expect(page.locator('#homeExamMap #anatomy')).toBeVisible();
});
test('compact and desktop Home body map controls are reachable, and a missing photo keeps region buttons',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.route('**/exam-patient.webp',r=>r.abort());
  await start(page,'learning');await page.click('#homeViewSwitch');
  await expect(page.locator('#homeExamMap #anatomy')).toHaveClass('fallback');
  await expect(page.locator('#homeExamMap [data-zone]:visible')).toHaveCount(6);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.click('#homeExamMap [data-zone=head]');
  await expect(page.locator('#regionTitle')).toHaveText('Head');
  await page.click('#examClose');
  await page.setViewportSize({width:1200,height:900});
  await expect(page.locator('#homeExamMap #anatomy')).toBeVisible();
  await page.click('#homeViewSwitch');await expect(page.locator('#openExam')).toBeVisible();
  await page.click('#openExam');await expect(page.locator('#physical #anatomy')).toBeVisible();
});
