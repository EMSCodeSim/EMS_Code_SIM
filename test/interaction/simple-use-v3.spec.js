const {test,expect}=require('@playwright/test');
const {clearSiteStorage}=require('./helpers');
async function ready(page,mode=''){
 await clearSiteStorage(page);await page.goto('/patient-simulator-v3/'+mode);await page.click('#arrive');await page.click('#contactNow');
}
test('first-time launch makes mode and start obvious without exposing hidden findings',async({page})=>{
 await clearSiteStorage(page);await page.setViewportSize({width:390,height:667});await page.goto('/patient-simulator-v3/');
 await expect(page.locator('#fieldMode')).toHaveValue('independent');
 await expect(page.locator('#modeDescription')).toContainText('without suggested questions');
 await expect(page.locator('#arrive')).toBeInViewport({ratio:1});
 await expect(page.locator('#reactiveLab')).not.toHaveAttribute('open','');
 await expect(page.locator('#scene')).toBeHidden();await expect(page.locator('#survey')).toBeHidden();
 await page.selectOption('#fieldMode','learning');await expect(page.locator('#modeDescription')).toContainText('guided primary');
 await page.selectOption('#fieldMode','independent');
 await page.click('#howToPlay summary');await expect(page.locator('#howToPlay')).toContainText('any order');
 await page.click('#howToPlay summary');await page.click('#arrive');
 await expect(page.locator('#contactNow')).toBeInViewport({ratio:1});await expect(page.locator('#waitSceneSafety')).toBeInViewport({ratio:1});
 await page.click('[data-check=environment]');await expect(page.locator('#surveyClock')).toHaveText('+00:05');
 await page.click('#contactNow');await expect(page.locator('#scene')).toBeVisible();await expect(page.locator('#chartCount')).toHaveText('1 finding');
 await expect(page.locator('#openPatientAssessment,#historyCareAccess,#contactWorkspaceHint')).toHaveCount(0);
 const assess=page.locator('#workspaceDock [data-workspace=assess]');await expect(assess).toBeInViewport({ratio:1});
 await assess.click();await expect(page.locator('#fieldAssessment')).toBeVisible();await expect(page.locator('#clock')).toHaveText('+00:05');
 await expect(page.locator('[data-assessment-launch=history-sample]')).toBeVisible();await expect(page.locator('[data-assessment-launch=history-opqrst]')).toBeVisible();
 await page.locator('[data-assessment-launch=history-sample]').click();await expect(page.locator('#historyWorksheet')).toBeVisible();await page.click('#leaveTalk');
 await page.locator('[data-assessment-launch=history-opqrst]').click();await expect(page.locator('#talkTitle')).toHaveText('OPQRST history');await page.click('#leaveTalk');
 await page.click('#closeFieldAssessment');await expect(page.locator('#clock')).toHaveText('+00:05');
});
test('persistent Patient jump returns to current patient without losing equipment filters or spending time',async({page})=>{
 await ready(page);
 if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
 await page.click('[data-workspace=bag]');await expect(page.locator('#bagSearch')).toBeInViewport({ratio:1});
 await page.fill('#bagSearch','tourniquet');await expect(page.locator('[data-bag-item=Tourniquet]')).toBeVisible();
 await expect(page.locator('#backToPatient')).toBeInViewport({ratio:1});await page.click('#backToPatient');await expect(page.locator('#patientTitle')).toBeInViewport({ratio:1});await expect(page.locator('#patientTitle')).toBeFocused();
 await expect(page.locator('#clock')).toHaveText('+00:00');await expect(page.locator('#chartCount')).toHaveText('0 findings');
 // Returning to the patient is navigation only; returning to the same bag retains the current filter.
 await page.click('[data-workspace=bag]');await expect(page.locator('#bagSearch')).toHaveValue('tourniquet');
 await page.click('[data-workspace=crew]');await expect(page.locator('#partnerBar')).toBeInViewport({ratio:1});await page.click('#backToPatient');await expect(page.locator('#portrait')).toBeInViewport();
 await page.click('[data-workspace=transport]');await page.check('#transferForm input[value=crew]');await page.check('#secureCot');await page.click('#depart');
 await expect(page.locator('#dockPhase')).toContainText('ETA 04:00');await page.click('[data-workspace=chart]');await page.click('#backToPatient');
 await expect(page.locator('#patientTitle')).toHaveText('On the stretcher');await expect(page.locator('#patientTitle')).toBeInViewport({ratio:1});
 await expect(page.locator('#dockPhase')).toContainText('ETA 04:00');
});
test('small phone patient shortcut and six field controls fit without clipping',async({page})=>{
 await page.setViewportSize({width:320,height:568});await ready(page);
 const buttons=page.locator('#workspaceDock button:visible');await expect(buttons).toHaveCount(6);
 for(const b of await buttons.all()){const box=await b.boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(321);}
 await expect(page.locator('#backToPatient')).toBeInViewport({ratio:1});await expect(page.locator('#backToPatient')).toHaveText('Home');await expect(page.locator('#workspaceDock [data-workspace=crew]')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
