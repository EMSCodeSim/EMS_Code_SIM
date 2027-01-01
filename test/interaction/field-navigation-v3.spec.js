const {test,expect}=require('@playwright/test');
async function start(page){
  await page.goto('/patient-simulator-v3/');
  await page.click('#arrive');await page.click('#contactNow');
  if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
}
async function probe(page){
  await page.click('#attach');await expect(page.locator('#record')).toBeEnabled();await page.click('#record');
}
test('all routes record pulse oximetry in one chart, Back returns to the exact region or equipment filter',async({page})=>{
  await start(page);await page.click('[data-workspace=bag]');await page.fill('#bagSearch','pulse oximeter');
  await page.click('#action-monitor');await page.click('#abandon');
  await expect(page.locator('#bagSearch')).toHaveValue('pulse oximeter');await expect(page.locator('#clock')).toHaveText('+00:00');
  await page.click('#action-monitor');await probe(page);
  await expect(page.locator('#bagSearch')).toHaveValue('pulse oximeter');await expect(page.locator('#chartCount')).toHaveText('2 findings');
  await page.click('[data-workspace=assess]');await page.locator('#fieldAssessment').getByRole('button',{name:'Physical exam / manual vitals'}).click();await page.click('[data-zone=limbs]');await page.click('[data-exam=monitor]');await probe(page);
  await expect(page.locator('#regionTitle')).toHaveText('Extremities');await expect(page.locator('#instrument')).toBeHidden();
  await page.click('#examClose');await expect(page.locator('#fieldAssessment')).toBeVisible();
  await page.click('[data-field-part=circulation]');await page.getByRole('button',{name:'Pale',exact:true}).click();
  await page.getByRole('button',{name:'Pulse oximeter',exact:true}).click();await probe(page);
  await expect(page.getByRole('button',{name:'Pale',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-vital=spo2] strong')).not.toHaveText('—');
  await page.click('#closeFieldAssessment');await expect(page.locator('#chartCount')).toHaveText('6 findings');
  await expect(page.locator('#chartLatest [data-finding-key=spo2]')).toHaveCount(1);
  await expect(page.locator('#chartLatest [data-finding-key=pulse]')).toHaveCount(1);
  await expect(page.locator('#chartLog li').filter({hasText:'SpO₂'})).toHaveCount(3);
});
test('nested focused history returns to focused menu and main assessment without losing draft',async({page})=>{
  await start(page);await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');await page.getByRole('button',{name:'Appears patent',exact:true}).click();
  await page.locator('#fieldAssessment').getByRole('button',{name:'Focused assessments',exact:true}).click();
  await page.locator('#focusAssessment [data-open-history=sample]').click();
  await expect(page.locator('#interview')).toBeVisible();await page.click('#leaveTalk');
  await expect(page.locator('#focusAssessment')).toBeVisible();await page.click('#closeFocusedAssessment');
  await expect(page.getByRole('button',{name:'Appears patent',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#clock')).toHaveText('+00:05');await expect(page.locator('#chartCount')).toHaveText('0 findings');
});
test('partner quick tasks work from Talk, cancel returns to Talk, vital signs share the chart and can be repeated',async({page})=>{
  await start(page);await expect(page.locator('#manage')).toBeVisible();
  await page.click('#openTalk');await page.click('#askPartner');
  await page.click('[data-talk-task=oxygen]');await page.click('#confirmTalkOrder');await expect(page.locator('#therapy')).toBeVisible();await page.click('#cancelTherapy');
  await expect(page.locator('#askPartner')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#talkTasks')).toBeVisible();
  await page.click('[data-talk-task=monitor]');await page.click('#confirmTalkOrder');
  await expect(page.locator('#partnerUpdate')).toContainText('35s left');
  await expect(page.locator('[data-talk-task=lungs]')).toBeDisabled();await page.click('#talkManageTask');await page.click('#waitForTask');
  await expect(page.locator('#talkTasks')).toBeVisible();await expect(page.locator('#clock')).toHaveText('+00:35');
  await expect(page.locator('#chartCount')).toHaveText('4 findings');
  await expect(page.locator('[data-talk-task=monitor]')).toBeEnabled();
  await page.fill('#question','I need you to get another set of vitals');await page.press('#question','Enter');
  await expect(page.locator('#talkOrder')).toBeVisible();await page.click('#confirmTalkOrder');await page.click('#talkManageTask');await page.click('#waitForTask');
  await page.click('#leaveTalk');await expect(page.locator('#chartCount')).toHaveText('8 findings');
  await expect(page.locator('#chartLatest [data-finding-key=spo2]')).toHaveCount(1);await expect(page.locator('#chartLatest [data-finding-key=spo2]')).toContainText('Previous 00:35');
});
