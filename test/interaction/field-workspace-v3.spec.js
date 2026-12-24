const {test,expect}=require('@playwright/test');
async function start(page,mode='learning'){
  await page.goto('/patient-simulator-v3/'+(mode?'?mode='+mode:''));await page.click('#arrive');await page.click('#contactNow');
  if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
}
test('compact workspace and independent assessment record only learner findings',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await start(page,null);await expect(page.locator('#fieldMode')).toHaveValue('independent');await expect(page.locator('#workspaceDock')).toBeVisible();
  await expect(page.locator('[data-workspace=assess]')).toBeInViewport();
  await page.click('[data-workspace=assess]');await page.click('#action-primary');
  await expect(page.locator('#fieldAssessment')).toBeVisible();await expect(page.locator('#chartCount')).toHaveText('0 findings');
  await page.click('[data-field-part=airway]');await expect(page.locator('#fieldObservationRows')).toContainText('Airway patent');await expect(page.locator('#chartCount')).toHaveText('0 findings');
  await page.getByLabel('Airway finding',{exact:true}).fill('Airway open');await page.getByRole('button',{name:'Record finding'}).click();await expect(page.locator('#chartCount')).toHaveText('1 finding');
  await page.click('[data-field-part=breathing]');await page.getByLabel('Breathing effort finding',{exact:true}).fill('Increased effort');await page.getByRole('button',{name:'Record finding'}).click();
  await page.click('[data-field-part=circulation]');await page.getByLabel('Circulation • pulse quality finding',{exact:true}).fill('Radial pulse palpable');await page.getByRole('button',{name:'Record finding'}).click();
  await page.click('#closeFieldAssessment');await expect(page.locator('#clock')).toHaveText('+00:15');await expect(page.locator('#chartCount')).toHaveText('3 findings');
  await page.click('#openTalk');await expect(page.locator('#talkQuestionIdeas')).toBeHidden();await page.click('#leaveTalk');
  page.once('dialog',d=>d.accept());await page.click('#endIncomplete');await expect(page.locator('#fieldModeReview')).toContainText('Airway open');await expect(page.locator('#fieldModeReview')).toContainText('Simulated cue');await expect(page.locator('#feedback')).toContainText('Initial ABC check');await expect(page.locator('#qualityRubric')).toContainText('Recognition & assessment');await page.locator('#qualityRubric select').first().selectOption('Needs coaching');await expect(page.locator('#qualityRubric .rating-print').first()).toHaveText('Needs coaching');expect(errors).toEqual([]);
});
test('partner text task needs confirmation and runs concurrently; multiple patient questions preserve time and evidence',async({page})=>{
  await start(page);await page.click('#openTalk');await page.click('#askPartner');await page.fill('#question','Please obtain vital signs');await page.press('#question','Enter');
  await expect(page.locator('#talkOrder')).toBeVisible();await expect(page.locator('#partnerStatus')).toHaveText('Available');
  await page.click('#cancelTalkOrder');await expect(page.locator('#talkOrder')).toBeHidden();await expect(page.locator('#partnerStatus')).toHaveText('Available');
  await page.fill('#question','Can you get vital signs?');await page.press('#question','Enter');await page.click('#confirmTalkOrder');
  await expect(page.locator('#dialogue')).toContainText('Accepted: Obtain vital signs');await expect(page.locator('#partnerStatus')).toContainText('35s left');
  await page.fill('#question','Please listen to both lungs');await page.press('#question','Enter');await expect(page.locator('#dialogue')).toContainText('already on an assignment');await expect(page.locator('#talkOrder')).toBeHidden();
  await page.click('#askPatient');await page.fill('#question','What is your name? Where are you right now? What day is it today?');await page.press('#question','Enter');
  await expect(page.locator('#dialogue')).toContainText('Jordan Hale');await expect(page.locator('#dialogue')).toContainText('Riverside Park');await expect(page.locator('#dialogue')).toContainText('April 14');await expect(page.locator('#clock')).toHaveText('+00:30');
  await page.fill('#question','Any allergies?');await page.press('#question','Enter');await expect(page.locator('#dialogue')).toContainText('SpO₂');await expect(page.locator('#clock')).toHaveText('+00:40');await page.click('#leaveTalk');await expect(page.locator('#chartLatest')).toContainText('SpO₂');
});
test('direct oxygen order opens existing device verification without administering anything on confirm',async({page})=>{
  await start(page);await page.click('#openTalk');await page.click('#askPartner');await page.fill('#question','Please start oxygen');await page.press('#question','Enter');await page.click('#confirmTalkOrder');await expect(page.locator('#therapy')).toBeVisible();await page.click('#cancelTherapy');await expect(page.locator('#clock')).toHaveText('+00:00');await expect(page.locator('#partnerStatus')).toHaveText('Available');
});

test('equipment review records a verified active setup without a repeat administration',async({page})=>{
  await start(page);await page.click('[data-area=bag]');await page.click('#action-oxygen');await page.locator('input[value=cannula]').check();await page.click('#nextTherapy');await page.click('#prepareDevice');await page.click('#prepareDevice');await page.click('#nextTherapy');await page.locator('#therapyForm input[type=checkbox]').check();await page.click('#nextTherapy');
  await page.click('#treatmentCheck');await expect(page.locator('#activeEquipment')).toContainText('Nasal cannula');await page.click('#cancelEquipmentReview');await expect(page.locator('#clock')).toHaveText('+00:10');
  await page.click('#treatmentCheck');await page.check('#verifyEquipment');await page.locator('#equipmentReviewForm button[type=submit]').click();await expect(page.locator('#clock')).toHaveText('+00:15');await expect(page.locator('#action-oxygen')).toBeDisabled();
});
