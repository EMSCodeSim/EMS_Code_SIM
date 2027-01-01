'use strict';
const {test,expect}=require('@playwright/test');
const D=require('../../ems-pcr-review-data');
const path='/ems-pcr-review-academy.html';
async function activities(page){
 await page.getByRole('button',{name:'Start advanced course'}).click();
 for(let i=0;i<D.lessons.length;i++){
  await page.locator('#outline button').nth(i).click();
  await page.locator('#lesson-form input').nth(D.lessons[i][3][4]).check();
  await page.getByRole('button',{name:'Check answer'}).click();
  await expect(page.locator('#lesson-feedback')).toContainText('Correct.');
 }
 await page.getByRole('button',{name:'PCR audits',exact:true}).click();
 for(let i=0;i<D.practice.length;i++){
  await page.locator('#outline button').nth(i).click();
  let c=D.practice[i];
  for(let n of c.findings.flatMap((v,j)=>v[1]?[j]:[]))await page.locator('input[name=finding]').nth(n).check();
  for(let n of c.actions)await page.locator('input[name=disposition]').nth(n).check();
  await page.locator('#feedback-draft').fill('Please verify the actual chart findings and clarify the evidence as appropriate.');
  await page.getByRole('button',{name:'Review my findings'}).click();
  await page.locator('#self-check').check();
  await page.getByRole('button',{name:'Complete audit',exact:true}).click();
  await expect(page.locator('#audit-feedback')).toContainText('Audit complete');
 }
}
async function assessment(page,{missCritical=false}={}){
 await page.getByRole('button',{name:'Final assessment',exact:true}).click();
 await page.getByRole('button',{name:/Start assessment|Retake assessment/}).click();
 for(let section=0;section<4;section++){
  await page.locator('#outline button').nth(section).click();
  const fieldsets=page.locator('#exam-page fieldset');
  for(let i=0;i<10;i++){const f=fieldsets.nth(i);const n=Number((await f.locator('input').first().getAttribute('name')).slice(1));await f.locator('input[value="'+D.questions[n].correct+'"]').check()}
 }
 for(let i=0;i<5;i++){
  await page.locator('#outline button').nth(4+i).click();
  let c=D.capstone[i];
  for(let n of c.findings.flatMap((v,j)=>v[1]?[j]:[]))await page.locator('input[name=finding]').nth(n).check();
  for(let n of (missCritical&&i===0?[1]:c.actions))await page.locator('input[name=disposition]').nth(n).check();
 }
 await page.getByRole('button',{name:'Submit complete assessment'}).click();
}
test('Academy: advanced workflow gates, complete practice, scores and safety gate',async({page})=>{
 test.setTimeout(240000);
 await page.goto(path);
 await page.getByRole('button',{name:'Final assessment',exact:true}).click();
 await expect(page.locator('#panel')).toContainText('Complete all eight lessons');
 await activities(page);
 await expect(page.locator('#progress')).toHaveAttribute('value','23');
 await page.reload();
 await expect(page.locator('#progress')).toHaveAttribute('value','23');
 await assessment(page,{missCritical:true});
 await expect(page.locator('#panel')).toContainText('Not yet passed');
 await expect(page.locator('#panel')).toContainText('Needs remediation');
 await expect(page.locator('#completion')).toBeHidden();
 await assessment(page);
 await expect(page.locator('#completion-score')).toContainText('Clinical 20/20');
 await expect(page.locator('#completion-score')).toContainText('Capstone 5/5');
 await page.reload();
 await expect(page.locator('#completion')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 page.once('dialog',d=>d.accept());await page.locator('#reset').click();
 await expect(page.locator('#progress')).toHaveAttribute('value','0');
});
test('Instructor: learner-specific assignment, invalid and valid self-reported result import',async({page})=>{
 await page.goto(path);
 await page.getByRole('button',{name:'Instructor',exact:true}).click();
 await page.locator('#assignment-code').fill('QA-TEST');await page.locator('#learner-code').fill('LEARNER-01');await page.getByRole('button',{name:'Add learner assignment'}).click();
 const link=await page.locator('#roster input[readonly]').inputValue();
 expect(link).toContain('assignment=QA-TEST&learner=LEARNER-01');
 await page.locator('#import-result').fill('invalid');await page.locator('#import-btn').click();
 await expect(page.locator('#roster-status')).toContainText('Invalid');
 await page.locator('#import-result').fill('PCR2:'+JSON.stringify({assignment:'QA-TEST',learner:'LEARNER-01',clinical:16,billing:18,cases:4,safety:true,at:'2026-12-28T00:00:00Z'}));
 await page.locator('#import-btn').click();await expect(page.locator('#roster')).toContainText('Clinical 16/20');
 await page.locator('[data-reviewed]').check();await page.reload();await page.getByRole('button',{name:'Instructor',exact:true}).click();await expect(page.locator('[data-reviewed]')).toBeChecked();
 await page.goto(link);await expect(page.locator('#assignment-banner')).toContainText('QA-TEST');await expect(page.locator('#progress')).toHaveAttribute('value','0');
});
test('Academy is discoverable from Training Library',async({page})=>{await page.goto('/ems-training-library.html');await page.getByRole('link',{name:/EMS PCR Review Academy/}).click();await expect(page.getByRole('heading',{name:'EMS PCR Review Academy',exact:true})).toBeVisible()});
