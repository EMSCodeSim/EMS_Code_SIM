const {test,expect}=require('@playwright/test');
async function start(page){
 await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
 if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
 await page.click('[data-workspace=assess]');
}
test('assessment overview opens direct tools without extra observation, preserves navigation and recorded readings',async({page})=>{
 await start(page);
 const field=page.locator('#fieldAssessment'),overview=field.locator('.assessment-overview');
 await expect(overview).toBeVisible();await expect(page.locator('#clock')).toHaveText('+00:00');
 await expect(field.locator('.assessment-vitals strong')).toHaveText(['—','—','—','—']);
 for(const [action,dialog,close] of [['bp','#instrument','#abandon'],['radial','#pulseDialog','#cancel'],['respirations','#physical','#examClose'],['eyeLeft','#physical','#examClose'],['capno','#instrument','#abandon'],['bodytemp','#instrument','#abandon'],['glucose','#instrument','#abandon'],['lungs','#instrument','#abandon'],['refill','#physical','#examClose'],['mental','#focusAssessment','#closeFocusedAssessment'],['stroke','#focusAssessment','#closeFocusedAssessment'],['history-sample','#interview','#leaveTalk'],['history-opqrst','#interview','#leaveTalk']]){
   const launch=field.locator('[data-assessment-launch="'+action+'"]');
   await launch.click();await expect(page.locator(dialog)).toBeVisible();
   if(action==='mental')await expect(page.locator('#focusMentalPanel')).toBeVisible();
   if(action==='history-sample')await expect(page.locator('#focusHistoryGuide')).toContainText('SAMPLE history');
   await page.click(close);await expect(overview).toBeVisible();await expect(page.locator('#clock')).toHaveText('+00:00');
 }
 await expect(page.locator('#chartCount')).toHaveText('0 findings');
 await field.locator('[data-assessment-launch=monitor]').click();await page.click('#attach');await page.click('#record');
 await expect(overview).toBeVisible();await expect(field.locator('[data-vital=spo2] strong')).not.toHaveText('—');
 await expect(page.locator('#chartCount')).toHaveText('2 findings');
});
test('assessment overview preserves unrecorded choices and makes recording status explicit',async({page})=>{
 await start(page);await page.click('[data-field-part=airway]');
 await page.getByRole('button',{name:'Appears patent',exact:true}).click();await page.click('#assessmentOverview');
 await expect(page.locator('[data-field-part=airway]')).toContainText('Resume draft');
 await expect(page.locator('#clock')).toHaveText('+00:05');await expect(page.locator('#chartCount')).toHaveText('0 findings');
 await page.click('[data-field-part=airway]');await expect(page.getByRole('button',{name:'Appears patent',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Labored / increased effort',exact:true}).click();
 await page.getByRole('button',{name:'Regular breathing',exact:true}).click();
 await page.getByRole('button',{name:'Record finding',exact:true}).click();
 await expect(page.locator('.assessment-saved')).toContainText('Recorded airway + breathing at 00:05');
 await expect(page.locator('[data-field-part=airway]')).toContainText('Recorded 00:05');
 await expect(page.locator('#chartCount')).toHaveText('2 findings');await expect(page.locator('#clock')).toHaveText('+00:05');
 await page.click('#closeFieldAssessment');await expect(page.locator('#fieldAssessment')).toBeHidden();
});
test('narrow viewport keeps exam navigation and record action accessible',async({page})=>{
 await page.setViewportSize({width:320,height:568});await start(page);await page.click('[data-field-part=airway]');
 const field=page.locator('#fieldAssessment'),box=await field.boundingBox();
 expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(321);
 await expect(page.locator('#assessmentOverview')).toBeInViewport();await expect(page.locator('#closeFieldAssessment')).toBeInViewport();
 await expect(page.getByRole('button',{name:'Record finding',exact:true})).toBeInViewport();
 await expect(page.locator('.field-content')).toBeVisible();
 await page.getByRole('button',{name:'Appears patent',exact:true}).click();await page.getByRole('button',{name:'Labored / increased effort',exact:true}).click();await page.getByRole('button',{name:'Regular breathing',exact:true}).click();
 await page.getByRole('button',{name:'Record finding',exact:true}).click();await expect(page.locator('.assessment-saved')).toBeVisible();
});
