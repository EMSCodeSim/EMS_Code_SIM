const {test,expect}=require('@playwright/test');
async function start(page){
  await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
  if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
  await page.clock.install({time:new Date('2026-01-01T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
}
async function pressure(page,want){
  const gauge=page.locator('#bpGauge');await expect(gauge).toHaveAttribute('aria-valuenow',String(want));
  const angle=await page.locator('#bpNeedle').evaluate(el=>Number(el.style.transform.match(/rotate\(([-\d.]+)deg\)/)?.[1]));
  expect(Math.round((angle+150)/300*280)).toBe(want);
}
test('aneroid round dial matches real cuff pressure, keeps beat accessible and records only the learner reading',async({page})=>{
  await start(page);await page.click('[data-workspace=bag]');await page.fill('#bagSearch','blood pressure');await page.click('#action-bp');
  await expect(page.locator('#bpGauge')).toBeVisible();await expect.poll(()=>page.locator('#bpDialFace').evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);
  await pressure(page,0);await expect(page.locator('#bpNumeric')).toHaveJSProperty('open',false);
  await page.click('#pump');await pressure(page,180);
  await expect(page.locator('#record')).toBeDisabled();await page.click('#release');
  await page.clock.fastForward(10000);await pressure(page,150);await expect(page.locator('#bpBeat')).not.toHaveClass(/\bon\b/);
  await page.clock.fastForward(4000);await pressure(page,138);await expect(page.locator('#bpBeat')).toHaveClass(/\bon\b/);
  await page.locator('#bpNumeric summary').click();await expect(page.locator('#display')).toContainText('138 mmHg');
  await expect(page.locator('#sys')).toBeHidden();await expect(page.locator('#dia')).toBeHidden();await expect(page.locator('#sys')).toHaveValue('');await expect(page.locator('#dia')).toHaveValue('');
  await page.click('#abandon');await expect(page.locator('#clock')).toHaveText('+00:00');await expect(page.locator('#chartCount')).toHaveText('0 findings');
  await expect(page.locator('#bagSearch')).toHaveValue('blood pressure');
  await page.click('[data-workspace=assess]');await page.click('[data-field-part=circulation]');await page.getByRole('button',{name:'Pale',exact:true}).click();
  await page.getByRole('button',{name:'Manual blood pressure',exact:true}).click();await pressure(page,0);await page.click('#pump');await page.click('#release');await page.clock.fastForward(45000);await page.clock.runFor(100);
  await pressure(page,0);await expect(page.locator('#bpStatus')).toHaveText('Cuff empty • Enter your reading');
  await page.fill('#sys','138');await page.fill('#dia','82');await page.click('#record');
  await expect(page.getByRole('button',{name:'Pale',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-vital=bp] strong')).toHaveText('138/82 mmHg');
  await expect(page.locator('#chartLatest [data-finding-key=bp]')).toHaveCount(1);
  await expect(page.locator('#clock')).toHaveText('+01:05');
  await page.click('#closeFieldAssessment');await page.click('[data-workspace=bag]');await page.fill('#bagSearch','capnography');await page.click('#action-capno');
  await page.click('#attach');await page.clock.fastForward(2000);await expect(page.locator('#display')).toBeVisible();await expect(page.locator('#display')).toContainText('EtCO₂');await page.click('#abandon');
});
test('dial stays readable on a small phone and blocked image has numeric fallback',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await start(page);
  await page.click('[data-workspace=bag]');await page.fill('#bagSearch','blood pressure');await page.click('#action-bp');await page.click('#pump');
  for(const id of ['bpGauge','release','abandon']){const box=await page.locator('#'+id).boundingBox();expect(box.y).toBeGreaterThanOrEqual(0);expect(box.y+box.height).toBeLessThanOrEqual(568);}
  await page.click('#release');await page.clock.fastForward(10000);const box=await page.locator('#bpGauge').boundingBox();expect(box.y).toBeGreaterThanOrEqual(0);expect(box.y+box.height).toBeLessThanOrEqual(568);await page.click('#abandon');
  await page.route('**/vitals/manual-dial.svg',r=>r.abort());
  await page.click('[data-workspace=bag]');await page.fill('#bagSearch','blood pressure');await page.click('#action-bp');
  await expect(page.locator('#bpGaugeError')).toBeVisible();await expect(page.locator('#bpNumeric')).toHaveJSProperty('open',true);
  await page.click('#pump');await expect(page.locator('#display')).toContainText('180 mmHg');
  await page.click('#abandon');await expect(page.locator('#clock')).toHaveText('+00:00');
});
