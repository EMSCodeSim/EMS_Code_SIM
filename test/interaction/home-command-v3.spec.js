const {test,expect}=require('@playwright/test');
async function start(page,width=390,height=844){
 await page.setViewportSize({width,height});await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
}
const vital=(p,key)=>p.locator('#homeVitals [data-home-vital='+key+']');
test('Home vital strip shows only obtained readings, their source and timestamp, and preserves prior readings',async({page})=>{
 await start(page);
 for(const key of ['rr','pulse','spo2','bp']){await expect(vital(page,key).locator('strong')).toHaveText('—');await expect(vital(page,key)).toContainText('Not recorded');}
 await expect(page.locator('#homeReadings')).not.toContainText('89%');await expect(page.locator('#homeReadings')).toBeInViewport();
 await page.click('[data-workspace=bag]');await page.click('#action-monitor');await page.click('#attach');
 // Acquisition before Record is not documented.
 await expect(vital(page,'spo2').locator('strong')).toHaveText('—');
 await page.click('#record');await page.click('#backToPatient');await expect(page.locator('#bagTop.floating')).toBeHidden();
 await expect(vital(page,'spo2').locator('strong')).toHaveText('89%');await expect(vital(page,'spo2')).toContainText('+00:15 · Student');
 await expect(vital(page,'bp').locator('strong')).toHaveText('—');
 await page.click('#manage');await page.click('#assign-monitor');
 await expect(vital(page,'bp').locator('strong')).toHaveText('—');await expect(page.locator('#partnerStatus')).toContainText('35s left');
 await page.click('#crewResources');await page.click('#action-wait');await page.click('#backToPatient');
 await expect(vital(page,'bp').locator('strong')).not.toHaveText('—');await expect(vital(page,'bp')).toContainText('+00:50 · Partner');await expect(vital(page,'spo2')).toContainText('Prev 89%');await expect(vital(page,'rr')).toContainText('Partner');
 await expect(page.locator('#homeMessages')).toBeVisible();await page.click('#homeMessages');await expect(page.locator('#dialogue')).toContainText('Partner');await page.click('#leaveTalk');await expect(page.locator('#homeMessages')).toBeHidden();
 expect(await page.evaluate(()=>call.events.filter(e=>e.key==='monitor').length)).toBe(2);
});
test('Home actions reuse ALS, treatment response and equipment check, with no automatic interventions or findings',async({page})=>{
 await start(page);await expect(page.locator('#homeTreatmentEmpty')).toHaveText('No treatment recorded');await expect(page.locator('#homeEquipment')).toBeHidden();await expect(page.locator('#homeResponse')).toBeHidden();
 await page.click('#homeALS');await expect(page.locator('#clock')).toHaveText('+00:05');await expect(page.locator('#homeALS')).toHaveText('ALS requested');await expect(page.locator('#homeALS')).toBeDisabled();expect(await page.evaluate(()=>call.events.filter(e=>e.key==='als').length)).toBe(1);
 await page.click('[data-workspace=bag]');await page.click('#action-oxygen');await page.check('input[value=mask]');await page.click('#nextTherapy');await page.click('#prepareDevice');await page.click('#prepareDevice');
 await expect(page.locator('#homeTreatmentEmpty')).toBeVisible();await page.check('#therapySettingsUnknown');await page.check('input[value=order]');await page.click('#nextTherapy');await page.click('#backToPatient');
 await expect(page.locator('#bedsideTreatment')).toContainText('Non-rebreather mask');await expect(page.locator('#bedsideTreatment')).toContainText('Settings unknown');await expect(page.locator('#homeTreatmentEmpty')).toBeHidden();await expect(page.locator('#homeResponse')).toBeVisible();await expect(page.locator('#homeEquipment')).toBeVisible();
 await page.click('#homeEquipment');await expect(page.locator('#equipmentReviewDialog')).toBeVisible();await page.click('#cancelEquipmentReview');await expect(page.locator('#clock')).toHaveText('+00:15');
 await page.click('#homeResponse');await expect(page.locator('#responsePanel')).toBeInViewport();await expect(page.locator('#clock')).toHaveText('+00:15');expect(await page.evaluate(()=>call.events.filter(e=>e.key==='oxygen').length)).toBe(1);
 for(const key of ['rr','pulse','spo2','bp'])await expect(vital(page,key).locator('strong')).toHaveText('—');
});
test('small phone keeps patient, recorded vitals and home navigation compact and reachable',async({page})=>{
 await start(page,320,568);await expect(page.locator('#homeVitals')).toBeInViewport();
 await expect(page.locator('#backToPatient')).toBeInViewport({ratio:1});await expect(page.locator('#workspaceDock [data-workspace=crew]')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await expect(page.locator('#historyCareAccess,#openPatientAssessment')).toHaveCount(0);
 await page.click('[data-workspace=assess]');await expect(page.locator('[data-assessment-launch=history-sample]')).toBeVisible();await page.click('#fieldAssessment [data-modal-destination=home]');await expect(page.locator('#fieldAssessment')).toBeHidden();
 await expect(page.locator('#patientTitle')).toBeInViewport({ratio:1});
});
