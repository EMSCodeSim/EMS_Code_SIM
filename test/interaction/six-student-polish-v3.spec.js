const {test,expect}=require('@playwright/test');
async function start(page,w=390,h=844){
 await page.setViewportSize({width:w,height:h});await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));
 await page.goto('/patient-simulator-v3/');
 await page.click('#arrive');await page.click('#contactNow');
}
async function openTherapy(page,key,device){
 await page.click('[data-workspace=bag]');await page.click('#action-'+key);
 if(device==='nebulizer')await page.check('input[value=vial]');
 await page.check('input[value='+device+']');await page.click('#nextTherapy');await page.click('#prepareDevice');await page.click('#prepareDevice');await page.click('#nextTherapy');
}
async function unknownTreatment(page,key,device){
 await openTherapy(page,key,device);await page.check('#therapySettingsUnknown');
 if(device==='nebulizer')await page.check('input[value=verify]');await page.check('input[value=order]');await page.click('#nextTherapy');await expect(page.locator('#therapy')).toBeHidden();
}
test('compact 320px scene and assessment navigation keep primary actions reachable',async({page})=>{
 await page.setViewportSize({width:320,height:568});await page.goto('/patient-simulator-v3/');await expect(page.locator('#arrive')).toBeInViewport({ratio:1});
 await page.click('#arrive');await expect(page.locator('#contactNow')).toBeInViewport({ratio:1});await expect(page.locator('#waitSceneSafety')).toBeInViewport({ratio:1});
 await page.click('#contactNow');await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');
 const jump=page.getByRole('button',{name:'Findings ↓'});await expect(jump).toBeVisible();await jump.click();
 await expect(page.getByRole('button',{name:'Appears patent',exact:true})).toBeInViewport();await expect(page.getByRole('button',{name:'Appears patent',exact:true})).toBeFocused();
 await expect(page.getByRole('button',{name:'Record finding',exact:true})).toBeInViewport();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('tablet uses side-by-side patient observation and learner findings',async({page})=>{
 await start(page,768,1024);await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');
 const box=await page.locator('.field-visual-col').boundingBox(),findings=await page.locator('.field-entry-col').boundingBox();
 expect(findings.x).toBeGreaterThan(box.x+box.width-2);await expect(page.getByRole('button',{name:'Appears patent',exact:true})).toBeInViewport();
});
test('keyboard equipment search and saved lung-description preference',async({page})=>{
 await start(page,1280,720);const equipment=page.locator('[data-workspace=bag]');await equipment.focus();await page.keyboard.press('Enter');await expect(page.locator('#bagSearch')).toBeFocused();
 await page.click('#action-lungs');await page.click('#transcript');await page.click('#left');await page.click('#right');await page.selectOption('#answer','Bilateral wheezing');await page.click('#record');
 await page.click('#action-lungs');await expect(page.locator('#transcript')).toHaveAttribute('aria-pressed','true');await page.click('#left');await expect(page.locator('#description')).toContainText('Left');await page.click('#right');
 await page.selectOption('#answer','Improved air movement with residual wheezing');await page.click('#record');await expect(page.locator('#chartLatest')).toContainText('Improved air movement with residual wheezing');
});
test('review settings require explicit intent, cannot silently claim allergy confirmation, and remain unvalidated',async({page})=>{
 await start(page);await openTherapy(page,'oxygen','mask');
 await page.check('input[value=order]');await page.click('#nextTherapy');await expect(page.locator('#therapy')).toBeVisible();await expect(page.locator('#clock')).toHaveText('+00:00');
 await page.check('input[name=settings][value=recorded]');await page.click('#nextTherapy');await expect(page.locator('#therapy')).toBeVisible();await expect(page.locator('#clock')).toHaveText('+00:00');
 // Deliberately arbitrary test fixture; not a clinical setting.
 await page.fill('#therapyFlow','1.23');await page.click('#nextTherapy');await expect(page.locator('#clock')).toHaveText('+00:10');
 expect(await page.evaluate(()=>call.events.find(e=>e.key==='oxygen').plan.verification.summary)).toContain('1.23 L/min');
 await openTherapy(page,'bronchodilator','nebulizer');await expect(page.locator('#therapyBody')).toContainText('Allergies: Not established');await expect(page.locator('#therapyBody')).toContainText('not a verified safety check');
 await page.check('#therapySettingsUnknown');await page.check('input[value=verify]');await page.check('input[value=order]');await page.click('#nextTherapy');
 page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
 await expect(page.locator('#quickDebrief')).toBeVisible();await expect(page.locator('#quickDebriefRows article')).toHaveCount(3);
 await expect(page.locator('#quickDebriefNote')).toContainText('separate from decision quality');
 await expect(page.locator('#therapyEntries')).toContainText('Settings unknown; no numeric verification claimed');
 await expect(page.locator('#therapyEntries')).toContainText('1.23 L/min');
 await expect(page.locator('#therapyEntries')).toContainText('not clinically validated');
 expect(await page.locator('#quickDebrief').evaluate(e=>e.getBoundingClientRect().top)).toBeLessThan(await page.locator('#gradeCard').evaluate(e=>e.getBoundingClientRect().top));
});
test('monitoring explains stop, records unreviewed view without revealing diagnosis',async({page})=>{
 await start(page);await unknownTreatment(page,'bronchodilator','nebulizer');await page.click('[data-workspace=transport]');await page.check('#transferForm input[value=crew]');await page.check('#secureCot');await page.click('#depart');
 await page.click('#rideLong');await expect(page.locator('#monitorOutcome')).toContainText('Monitoring stopped:');
 const reason=await page.evaluate(()=>call.events.at(-1).monitorReason);expect(['interval ended','new patient view','observation checkpoint','partner report ready','hospital arrival']).toContain(reason);
 if(await page.locator('#rideLong').isVisible()){const unseen=await page.evaluate(()=>Boolean(unseenPatientView));await page.click('#rideLong');expect(await page.evaluate(()=>call.events.at(-1).unreviewedViewBeforeMonitor)).toBe(unseen);}
});
