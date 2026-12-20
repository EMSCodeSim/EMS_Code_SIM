'use strict';
const {test,expect}=require('@playwright/test');
const cases=[
 ['Typical adult tracing','39','14','39','14',[1,2,3,1]],
 ['Slow, shallow breathing','53','8','44','12',[1,3,2,2]],
 ['Rapid breathing','26','30','32','22',[1,1,1,3]],
 ['Obstructed exhalation','41','24','39','19',[2,2,2,4]],
 ['Loss of sample','—','—','38','16',[3,4,4,5]],
 ['Worsening ventilation','46','12','58','8',[1,3,1,2]]
];
for(const mode of ['learn','sim']) for(const [index,c] of cases.entries()){
 test('capnography '+mode+' · '+c[0],async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  // Choose a reproducible initial patient in Sim without changing production code.
  await page.addInitScript(i=>{Math.random=()=> (i+.5)/6},index);
  await page.goto('/vitals/capnography.html?view='+mode);
  const el=id=>page.locator('#'+id);
  await expect(el(mode==='learn'?'skLearn':'skSim')).toHaveAttribute('aria-pressed','true');
  if(mode==='learn')await el('pattern').selectOption(String(index));else await expect(el('pattern')).toBeHidden();
  await expect(el('pattern')).toHaveValue(String(index));
  await expect(el('fields')).toBeDisabled();
  await expect(el('strip')).toHaveAttribute('aria-label','No tracing');
  await el('assess').click();await el('attach').click();
  await expect(el('co')).toHaveText(c[1]);await expect(el('rr')).toHaveText(c[2]);
  await el('freeze').click();await expect(el('inspect')).toBeVisible();
  await el('cursor').press('Home');await expect(el('cursor')).toHaveValue('0');
  await expect(el('point')).not.toHaveText('');
  await el('freeze').click();
  await expect(el('state')).toHaveText(index===4?'⚠ NO SAMPLE':'● MONITORING');
  await el('line').click();await el('repeat').click();
  await expect(el('co')).toHaveText(c[3]);await expect(el('rr')).toHaveText(c[4]);
  await el('freeze').click();await el('freeze').click();
  await expect(el('state')).toHaveText('● +2 MIN');
  await el('compare').click();await expect(el('co')).toHaveText(c[1]);
  await el('freeze').click();
  await expect(el('state')).toHaveText(index===4?'INITIAL REPLAY · NO SAMPLE':'INITIAL REPLAY');
  await el('compare').click();await expect(el('co')).toHaveText(c[3]);
  const fields=['shape','range','trend','meaning'];
  for(let j=0;j<fields.length;j++)await el(fields[j]).selectOption({index:c[5][j]});
  await page.locator('#report button[type=submit]').click();
  await expect(el('result')).toContainText('4 / 4 · '+c[0]);
  await expect(el('fields')).toBeDisabled();
  if(mode==='sim')await expect(el('scores')).toHaveText('Session · 4 / 4 points');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  await el('next').click();
  await expect(el('strip')).toHaveAttribute('aria-label','No tracing');
  await expect(el('cursor')).toHaveValue('140');
  await expect(el('point')).toHaveText('');
  await expect(el('state')).toHaveText('○ STANDBY');
  await expect(el('co')).toHaveText('—');
  await expect(el('result')).toHaveText('');
  expect(errors).toEqual([]);
 });
}
test('capnography reports an incorrect finding without double-counting',async({page})=>{
 await page.addInitScript(()=>{Math.random=()=>0});
 await page.goto('/vitals/capnography.html?view=sim');
 for(const id of ['assess','attach','line','repeat'])await page.locator('#'+id).click();
 for(const [field,index] of [['shape',2],['range',2],['trend',3],['meaning',1]])await page.locator('#'+field).selectOption({index});
 await page.locator('#report button[type=submit]').click();
 await expect(page.locator('#result')).toContainText('3 / 4');
 await expect(page.locator('#result')).toContainText('Waveform');
 await expect(page.locator('#scores')).toHaveText('Session · 3 / 4 points');
 await expect(page.locator('#report button[type=submit]')).toBeDisabled();
});
