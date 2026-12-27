const {test,expect}=require('@playwright/test');
async function start(page,stage=false){
 await page.goto('/patient-simulator-v3/');await page.click('#arrive');
 if(stage)await page.click('#waitSceneSafety');
 await page.click('#contactNow');if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
 await page.click('[data-workspace=bag]');
}
test('practice and cancelled intention are free; explicit unmodeled patient setup costs time, records intent, no treatment',async({page})=>{
 await start(page,true);
 await expect(page.locator('#clock')).toHaveText('+00:30');
 await page.click('[data-bag-category=trauma]');await page.locator('[data-bag-item="Tourniquet"]').click();
 await expect(page.locator('#equipmentPracticeBody')).toBeVisible();
 await page.click('#bagDecisionToggle');await expect(page.locator('#bagDecisionPanel')).toBeVisible();await expect(page.locator('#equipmentPracticeBody')).toBeHidden();
 await expect(page.locator('#bagDecisionCommit')).toBeDisabled();await page.getByLabel('Unsure / other',{exact:true}).check();
 await page.click('#bagDecisionCancel');await expect(page.locator('#equipmentPracticeBody')).toBeVisible();
 await page.click('#closeBagItem');await expect(page.locator('#clock')).toHaveText('+00:30');
 await page.locator('[data-bag-item="Tourniquet"]').click();await page.click('#bagDecisionToggle');await page.getByLabel('Treatment / support',{exact:true}).check();await page.click('#bagDecisionCommit');
 await expect(page.locator('#clock')).toHaveText('+00:45');await expect(page.locator('#bagItemDialog')).toBeHidden();
 await expect(page.locator('#notes li').filter({hasText:'Tourniquet • Setup attempt recorded'})).toHaveCount(1);
 await expect(page.locator('#chartLatest')).not.toContainText('Tourniquet');
 const state=await page.evaluate(()=>({attempts:call.events.filter(e=>e.equipmentAttempt),started:call.started}));
 expect(state.attempts).toHaveLength(1);expect(state.attempts[0].equipmentAttempt.elapsed).toBe(15);expect(state.attempts[0].equipmentAttempt.reason).toBe('Treatment / support');expect(state.started).toEqual({});
 await expect(page.locator('[data-bag-group=trauma]')).toBeVisible();
 await page.locator('[data-bag-item="Tourniquet"]').click();await expect(page.locator('#bagDecisionPanel')).toBeHidden();await page.click('#closeBagItem');
 page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
 await expect(page.locator('#decisionSummaryCards')).toContainText('00:15');await expect(page.locator('#decisionSummaryCards')).toContainText('00:30');
 await expect(page.locator('#decisionTimeList')).toContainText('Tourniquet');await expect(page.locator('#decisionTimeList')).toContainText('No equipment or medication administered');
 await expect(page.locator('#decisionTimeList')).toContainText('Scene safety staging');
 await expect(page.locator('[data-domain=equipment]')).toContainText('not proof');
 await page.locator('#decisionAssessmentReview summary').click();await expect(page.locator('#decisionAssessmentList')).toContainText('Blood pressure');await expect(page.locator('#decisionAssessmentList')).toContainText('Not recorded');
 await expect(page.locator('#decisionReplay')).toContainText('Unmodeled equipment setup decision');
 await expect(page.locator('#grade')).toHaveText('0%');
});
test('compact icon dock and category shortcut remain accessible without exposing hidden findings',async({page})=>{
 await start(page);
 const dock=page.locator('#workspaceDock');await expect(dock.locator('svg')).toHaveCount(6);
 const bounds=await dock.boundingBox();if(page.viewportSize().width>=375&&page.viewportSize().width<740)expect(bounds.height).toBeLessThan(75);
 for(const button of await dock.locator('button:visible').all()){const b=await button.boundingBox();expect(b.height).toBeGreaterThanOrEqual(44);expect(b.x+b.width).toBeLessThanOrEqual(page.viewportSize().width+1);}
 await page.click('#bagFullToggle');await page.locator('[data-bag-item="Saline irrigation"]').scrollIntoViewIfNeeded();await expect(page.locator('#bagTop')).toHaveClass(/floating/);await page.click('#bagTop');
 await expect(page.locator('#bagSearch')).toBeInViewport();await expect(page.locator('#chartCount')).toHaveText('0 findings');
});
test('AED practice remains separate while an intended setup can be documented without any shock',async({page})=>{
 await start(page);await page.click('[data-bag-category=assessment]');await page.locator('[data-bag-item="AED & pads"]').click();
 await expect(page.locator('#aedPracticeDialog')).toBeVisible();await page.click('#recordAedIntent');await expect(page.locator('#bagDecisionPanel')).toBeVisible();await page.click('#bagDecisionCancel');await expect(page.locator('#aedPracticeDialog')).toBeVisible();
 await page.click('#recordAedIntent');await page.getByLabel('Unsure / other',{exact:true}).check();await page.click('#bagDecisionCommit');
 await expect(page.locator('#clock')).toHaveText('+00:15');expect(await page.evaluate(()=>call.events.filter(e=>e.equipmentAttempt).map(e=>e.equipmentAttempt.name))).toEqual(['AED & pads']);
 expect(await page.evaluate(()=>call.started)).toEqual({});await expect(page.locator('#chartCount')).toHaveText('0 findings');
});
test('repeated setup decisions advance the existing patient course and publish a view-change notice, not a fabricated treatment response',async({page})=>{
 await start(page);
 await page.click('[data-workspace=crew]');await page.click('#action-wait');
 await expect(page.locator('#clock')).toHaveText('+01:00');
 await page.click('[data-workspace=bag]');await page.click('[data-bag-category=trauma]');
 for(let i=0;i<5;i++){
   await page.locator('[data-bag-item="Tourniquet"]').click();await page.click('#bagDecisionToggle');
   await page.getByLabel('Unsure / other',{exact:true}).check();await page.click('#bagDecisionCommit');
 }
 await expect(page.locator('#clock')).toHaveText('+02:15');
 const state=await page.evaluate(()=>({condition:condition(call).stage,attempts:call.events.filter(e=>e.equipmentAttempt).length,started:call.started}));
 expect(state.condition).toBe('Increasing distress');expect(state.attempts).toBe(5);expect(state.started).toEqual({});
 await expect(page.locator('[data-workspace=assess]')).toHaveAttribute('data-view-change','true');
 await expect(page.locator('#chartCount')).toHaveText('0 findings');
});
