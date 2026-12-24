const {test,expect}=require('@playwright/test');
async function start(page){
  await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
  if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
  await page.click('[data-workspace=bag]');await page.click('[data-bag-category=assessment]');
}
test('each of the ten pictured assessment tools opens an actual simulation and cancel returns to the bag',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await start(page);
  const group=page.locator('[data-bag-group=assessment]');await expect(group.locator('[data-bag-item]')).toHaveCount(10);
  for(const [name,selector,close] of [
    ['Stethoscope','#instrument #left','#abandon'],
    ['BP cuff','#instrument #bpGauge','#abandon'],
    ['Pulse oximeter','#instrument #attach','#abandon'],
    ['Capnography','#instrument #attach','#abandon'],
    ['Penlight','#physical #pupilLight','#examClose'],
    ['Glucometer & supplies','#instrument #extraMeterLCD','#abandon'],
    ['Thermometer','#instrument #extraMeterLCD','#abandon'],
    ['Radial pulse timer','#pulseDialog #count','#cancel'],
    ['Capillary refill','#physical #startExam','#examClose'],
    ['AED & pads','#aedPracticeDialog #aedShockCase','#closeAedPractice']
  ]){
    await group.locator('[data-bag-item="'+name+'"]').click();await expect(page.locator(selector)).toBeVisible();
    await expect(page.locator('#bagItemDialog')).toBeHidden();
    if(name==='Penlight'){await page.click('#pupilLight');await expect(page.locator('#penlight')).toHaveClass('illuminated');await page.click('#pupilLight');await page.getByRole('button',{name:'Examine right eye instead',exact:true}).click();await expect(page.locator('#pupilLight')).toContainText('right eye');}
    await page.click(close);
    await expect(group).toBeVisible();await expect(page.locator('#clock')).toHaveText('+00:00');await expect(page.locator('#chartCount')).toHaveText('0 findings');
  }
  expect(errors).toEqual([]);
});
async function meterSteps(page,steps,reading,entered){
  await expect(page.locator('#extraMeterDigits')).toHaveText('—');await expect(page.locator('#record')).toBeDisabled();
  for(let i=0;i<steps;i++)await page.click('#extraMeterStep');
  await expect(page.locator('#extraMeterDigits')).toHaveText(reading);
  if(steps===5){await expect(page.locator('#record')).toBeDisabled();await page.click('#extraMeterStep');}
  await expect(page.locator('#extraMeterValue')).toBeVisible();await expect(page.locator('#record')).toBeDisabled();
  await page.fill('#extraMeterValue',entered);await expect(page.locator('#record')).toBeEnabled();await page.click('#record');
}
test('glucose and forehead thermometer require hands-on steps then chart learner entries, not unmeasured baseline',async({page})=>{
  await start(page);await page.click('#action-glucose');await meterSteps(page,5,'104','103');
  await expect(page.locator('#chartLatest [data-finding-key=glucose]')).toContainText('103 mg/dL');
  await expect(page.locator('#chartLatest')).not.toContainText('104 mg/dL');
  await expect(page.locator('#clock')).toHaveText('+00:30');
  await page.click('#action-bodytemp');await meterSteps(page,3,'98.6','98.7');
  await expect(page.locator('#chartLatest [data-finding-key=bodytemp]')).toContainText('98.7 °F • Forehead infrared');
  await expect(page.locator('#clock')).toHaveText('+00:40');await expect(page.locator('#chartCount')).toHaveText('2 findings');
  await page.click('[data-workspace=assess]');await page.getByRole('button',{name:'Physical exam / manual vitals'}).click();await page.click('[data-zone=head]');await page.click('[data-exam=bodytemp]');await meterSteps(page,3,'98.6','98.6');
  await expect(page.locator('#regionTitle')).toHaveText('Head');await expect(page.locator('#examFinding')).toContainText('98.6 °F');await page.click('#examClose');await page.click('#closeFieldAssessment');
  await expect(page.locator('#chartLatest [data-finding-key=bodytemp]')).toHaveCount(1);await expect(page.locator('#chartLatest [data-finding-key=bodytemp]')).toContainText('Previous 00:40');await expect(page.locator('#clock')).toHaveText('+00:50');
  page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
  await expect(page.locator('#accuracy')).toContainText('Simulated blood glucose: 104 mg/dL');
  await expect(page.locator('#accuracy')).toContainText('Simulated temperature: 98.6 °F');
});
async function prepareAed(page,mode){
  await page.locator('[data-bag-item="AED & pads"]').click();await page.click(mode==='shock'?'#aedShockCase':'#aedNoShockCase');await page.click('#aedPower');await page.click('#aedPrep');
}
test('AED separate manikin practice handles pad placement and shock/no-shock paths without altering patient',async({page})=>{
  await start(page);await prepareAed(page,'shock');
  await page.click('[data-aed-pad=center]');await page.click('[data-aed-pad=abdomen]');await page.click('#aedCheckPads');
  await expect(page.locator('#aedPracticeBody')).toContainText('Review pad positioning');await expect(page.locator('#aedAnalyze')).toHaveCount(0);
  await page.click('[data-aed-pad=center]');await page.click('[data-aed-pad=abdomen]');
  await page.click('[data-aed-pad=rightUpper]');await page.click('[data-aed-pad=leftLateral]');await page.click('#aedCheckPads');
  await expect(page.locator('#aedDeliver')).toHaveCount(0);await page.click('#aedAnalyze');await expect(page.locator('#aedTrainerStatus')).toHaveText('Shock advised');
  await expect(page.locator('#aedDeliver')).toHaveCount(0);await page.click('#aedClearShock');await page.click('#aedDeliver');await page.click('#aedResume');await expect(page.locator('#aedTrainerStatus')).toHaveText('Practice complete');await page.click('#aedDone');
  await prepareAed(page,'no-shock');await page.click('[data-aed-pad=rightUpper]');await page.click('[data-aed-pad=leftLateral]');await page.click('#aedCheckPads');await page.click('#aedAnalyze');await expect(page.locator('#aedTrainerStatus')).toHaveText('No shock advised');await expect(page.locator('#aedDeliver')).toHaveCount(0);await page.click('#aedResume');await page.click('#aedDone');
  await expect(page.locator('#clock')).toHaveText('+00:00');await expect(page.locator('#chartCount')).toHaveText('0 findings');
});
