'use strict';
const {test,expect}=require('@playwright/test');const D=require('../../ems-ambulance-billing-data');
const path='/ems-ambulance-billing-academy.html';
async function fillClaim(page,c,wrong=false){await page.locator('select[name=base]').selectOption(String(c.base));await page.locator('select[name=mod]').selectOption(String(c.mod));if(c.miles==='')await page.locator('input[name=unknown]').check();else await page.locator('input[name=miles]').fill(c.miles);await page.locator('select[name=action]').selectOption(String(wrong?0:c.action))}
async function finishDraft(page,submit){await page.locator('#draft').fill('Verify the actual documented evidence and route any supported correction to the appropriate reviewer.');await page.getByRole('button',{name:submit,exact:true}).click();await page.locator('#self-check').check();await page.getByRole('button',{name:'Complete activity',exact:true}).click();await expect(page.locator('#feedback')).toContainText('Activity complete')}
async function learn(page){
 for(let i=0;i<D.lessons.length;i++){await page.locator('#outline button').nth(i).click();await page.locator('#lesson-form input').nth(D.lessons[i].correct).check();await page.getByRole('button',{name:'Check answer'}).click();await expect(page.locator('#feedback')).toContainText('Correct.')}
 await page.getByRole('button',{name:'Claim simulator',exact:true}).click();
 for(let i=0;i<D.practice.length;i++){await page.locator('#outline button').nth(i).click();await fillClaim(page,D.practice[i]);await finishDraft(page,'Check claim')}
 await page.getByRole('button',{name:'Denial lab',exact:true}).click();
 for(let i=0;i<D.denials.length;i++){await page.locator('#outline button').nth(i).click();await page.locator('#denial-form input[name=denial]').nth(D.denials[i].correct).check();await finishDraft(page,'Check resolution')}
}
async function exam(page,missCritical){
 await page.getByRole('button',{name:'Final assessment',exact:true}).click();await page.getByRole('button',{name:/Start assessment|Retake assessment/}).click();
 for(let s=0;s<4;s++){await page.locator('#outline button').nth(s).click();let f=page.locator('#exam-page fieldset');for(let i=0;i<5;i++){let q=f.nth(i),name=await q.locator('input').first().getAttribute('name');await q.locator('input[value="'+D.questions[Number(name.slice(1))].correct+'"]').check()}}
 for(let i=0;i<10;i++){await page.locator('#outline button').nth(4+i).click();let title=await page.locator('.case-top h3').innerText(),c=D.capstone.find(c=>c.title===title);expect(c).toBeTruthy();await fillClaim(page,c,missCritical&&c.title==='Possible fabricated mileage')}
 await page.getByRole('button',{name:'Submit entire assessment'}).click()
}
test('Billing academy gates progress and critical compliance, reviews denial and claim fields, and persists score',async({page})=>{
 test.setTimeout(240000);await page.goto(path);await page.getByRole('button',{name:'Final assessment',exact:true}).click();await expect(page.locator('#panel')).toContainText('Complete all 25');await page.getByRole('button',{name:'Lessons',exact:true}).click();await learn(page);await expect(page.locator('#progress')).toHaveAttribute('value','25');await page.reload();await expect(page.locator('#progress')).toHaveAttribute('value','25');
 await exam(page,true);await expect(page.locator('#panel')).toContainText('Not yet passed');await expect(page.locator('#completion')).toBeHidden();
 await exam(page,false);await expect(page.locator('#completion-score')).toContainText('Knowledge 20/20');await expect(page.locator('#completion-score')).toContainText('Claim decisions 10/10');await page.reload();await expect(page.locator('#completion')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);page.once('dialog',d=>d.accept());await page.locator('#reset').click();await expect(page.locator('#progress')).toHaveAttribute('value','0');
});
test('Level 3 discoverability and code reference',async({page})=>{await page.goto('/ems-pcr-review-academy.html');await page.getByRole('link',{name:/Level 3/}).click();await expect(page.getByRole('heading',{name:'Ambulance Billing & Compliance Academy'})).toBeVisible();await page.getByRole('button',{name:'Code & source library'}).click();await expect(page.locator('#refs')).toContainText('A0425');await expect(page.locator('#refs')).toContainText('Novitas');await page.goto('/ems-training-library.html');await page.getByRole('link',{name:/Ambulance Billing & Compliance Academy/}).click();await expect(page.getByRole('heading',{name:'Ambulance Billing & Compliance Academy'})).toBeVisible()});
