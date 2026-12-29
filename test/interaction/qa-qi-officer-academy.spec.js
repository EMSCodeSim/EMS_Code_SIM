'use strict';
const {test,expect}=require('@playwright/test'),D=require('../../ems-qa-qi-officer-data');
const path='/ems-qa-qi-officer-academy.html';
test('reviewer completes queue and follow-up without closing escalated cases',async({page})=>{
test.setTimeout(180000);await page.goto(path);await page.getByRole('button',{name:'Final knowledge check'}).click();await expect(page.locator('#panel')).toContainText('to unlock');await page.getByRole('button',{name:'Lessons',exact:true}).click();
for(let i=0;i<D.lessons.length;i++){await page.locator('[data-lesson="'+i+'"]').click();await page.locator('input[name=answer][value="'+D.lessons[i].correct+'"]').check();await page.getByRole('button',{name:'Check answer'}).click();await expect(page.locator('#feedback')).toContainText('Correct.')}
await page.getByRole('button',{name:'Daily review queue'}).click();
for(let i=0;i<D.cases.length;i++)await page.locator('select[name=p'+i+']').selectOption(String(i===0?2:D.cases[i].priority));await page.getByRole('button',{name:'Check triage'}).click();await expect(page.locator('#feedback')).toContainText('cases 1');await page.locator('select[name=p0]').selectOption(String(D.cases[0].priority));await page.getByRole('button',{name:'Check triage'}).click();
for(const {c,i} of D.cases.map((c,i)=>({c,i})).sort((a,b)=>a.c.priority-b.c.priority)){
await page.getByRole('button',{name:'Start next priority case'}).click();await expect(page.locator('#panel h2')).toContainText(c.title);
for(let r=0;r<3;r++)await page.locator('select[name=r'+r+']').selectOption(String(c.rubric[r]));
for(const a of c.action)await page.locator('input[name=action][value="'+a+'"]').check();
await page.locator('textarea[name=draft]').fill('Review the fictional source and verify the documented facts.');
await page.getByRole('button',{name:'Record review'}).click();await expect(page.locator('#panel')).toContainText('Follow-up update');
if(c.priority===0){await page.locator('select[name=follow]').selectOption('0');await page.getByRole('button',{name:'Record follow-up'}).click();await expect(page.locator('#feedback')).toContainText('not closure')}
await page.locator('select[name=follow]').selectOption(String(c.followChoice));await page.getByRole('button',{name:'Record follow-up'}).click();await expect(page.locator('#panel')).toContainText('Disposition: '+c.status);await page.getByRole('button',{name:'Back to queue'}).click()}
await expect(page.locator('#panel')).toContainText('All training cases reviewed');await expect(page.locator('.qa-stat').last().locator('strong')).toHaveText('6');
await page.getByRole('button',{name:'Quality dashboard'}).click();for(let i=0;i<D.qi.length;i++)await page.locator('input[name=q'+i+'][value="'+D.qi[i].correct+'"]').check();await page.getByRole('button',{name:'Check QI plan'}).click();await expect(page.locator('#progress')).toHaveAttribute('value','19');
await page.getByRole('button',{name:'Final knowledge check'}).click();for(let i=0;i<D.quiz.length;i++)await page.locator('input[name=q'+i+'][value="'+((D.quiz[i].correct+1)%D.quiz[i].a.length)+'"]').check();await page.getByRole('button',{name:'Submit knowledge check'}).click();await expect(page.locator('#completion')).toBeHidden();
for(let i=0;i<D.quiz.length;i++)await page.locator('input[name=q'+i+'][value="'+D.quiz[i].correct+'"]').check();await page.getByRole('button',{name:'Submit knowledge check'}).click();await expect(page.locator('#completion')).toBeVisible();await page.reload();await expect(page.locator('#completion')).toBeVisible();
await page.getByRole('button',{name:'Starter kit & references'}).click();await expect(page.locator('#panel')).toContainText('First 30 days');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);page.once('dialog',d=>d.accept());await page.locator('#reset').click();await expect(page.locator('#progress')).toHaveAttribute('value','0');
});
test('Level 4 is discoverable from billing and training library',async({page})=>{await page.goto('/ems-ambulance-billing-academy.html');await page.getByRole('link',{name:/Level 4/}).click();await expect(page.getByRole('heading',{name:'EMS Call Review Officer Academy',exact:true})).toBeVisible();await page.goto('/ems-training-library.html');await page.getByRole('link',{name:/EMS Call Review Officer Academy/}).click();await expect(page.getByRole('heading',{name:'EMS Call Review Officer Academy',exact:true})).toBeVisible()});
