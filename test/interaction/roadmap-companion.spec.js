'use strict';
const {test,expect}=require('@playwright/test');
const {blockThirdPartyNoise,watchPageErrors}=require('./helpers');
test('installed Roadmap EMS links open relevant study activities without changing general Arcade',async({page})=>{
 await blockThirdPartyNoise(page);
 const noErrors=watchPageErrors(page);
 const base='/ems-training-tools.html';
 const cases=[
  ['topic=adult%20asthma','Airway & breathing','/breath-sound-training.html'],
  ['topic=patient%20assessment','Patient assessment & vital signs','/vitals/'],
  ['cert=emt&task=trauma_assessment','Trauma practice','/trauma-training.html'],
  ['cert=paramedic&task=medications','Medication knowledge','/medication-training.html'],
  ['topic=radio%20handoff','Communication & documentation','/emt-partner-handoff-practice.html'],
  ['cert=bls','CPR & resuscitation','/cpr-training.html'],
  ['topic=NREMT%20renewal','Certification & renewal','/nremt-renewal/'],
  ['cert=paramedic&task=unknown_fixture','Paramedic learning pathway','/quiz/paramedic_quiz.html'],
  ['cert=aemt&task=custom_fixture','AEMT learning pathway','/vitals/']
 ];
 for(const [query,title,href] of cases){
  await page.goto(base+'?source=roadmap&'+query,{waitUntil:'domcontentloaded'});
  const panel=page.locator('#roadmapCompanion');
  await expect(panel).toBeVisible();
  await expect(panel.locator('h2')).toHaveText(title);
  await expect(panel.locator('#rrCompanionActions a')).toHaveCount(3);
  await expect(panel.locator('a[href="'+href+'"]')).toBeVisible();
  await expect(panel).toContainText('does not automatically award CE');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
 await page.goto(base+'?source=roadmap&topic='+encodeURIComponent('<img src=x onerror=alert(1)>'));
 await expect(page.locator('#rrCompanionContext')).toContainText('<img');
 await expect(page.locator('#rrCompanionContext img')).toHaveCount(0);
 await expect(page.locator('#rrCompanionNote')).toContainText('No exact task match');
 await page.goto(base);
 await expect(page.locator('#roadmapCompanion')).toBeHidden();
 await expect(page.locator('.arcade-card')).toHaveCount(7);
 await page.goto('/roadmap/');
 for(const href of ['/ems-pcr-review-academy','/ems-ambulance-billing-academy','/ems-qa-qi-officer-academy']){
  await expect(page.locator('a[href="'+href+'"]')).toBeAttached();
 }
 await noErrors();
});
