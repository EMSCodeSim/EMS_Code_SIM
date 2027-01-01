const {test,expect}=require('@playwright/test');
const groups={
 airway:['Bag-valve-mask (BVM)','Oropharyngeal airways (OPA)','Nasopharyngeal airways (NPA)','Portable suction & catheters','CPAP / NIPPV kit','Nebulizer / spacer','Oxygen tubing & connectors','Pocket resuscitation mask'],
 trauma:['Tourniquet','Hemostatic gauze','Rolled gauze','Sterile dressings','Pressure dressing','Chest seals','Burn dressings','Eye shield','Trauma shears','Tape','Saline irrigation'],
 movement:['Malleable splint','Rigid splints','Traction splint','Sling & swathe','Cervical collars','Pelvic binder','Stair chair','Stretcher / cot','Transfer sheet','Blankets & heat packs'],
 pediatric:['Pediatric length-based reference','Infant / pediatric BVM','Pediatric airway adjuncts','Pediatric BP cuffs','Pediatric pulse ox probe','Pediatric transport restraint','OB delivery kit','Cord clamps','Newborn warming supplies','Bulb suction']
};
async function start(page){
 await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
 if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
 await page.click('[data-workspace=bag]');
}
for(const [group,names] of Object.entries(groups)){
 test(group+' pictured equipment opens and completes isolated visual stations',async({page})=>{
  test.setTimeout(120000);page.setDefaultTimeout(7000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await start(page);
  await page.click('[data-bag-category='+group+']');
  await expect(page.locator('[data-bag-group='+group+'] [data-bag-item]')).toHaveCount(names.length+(group==='airway'?1:0));
  const original=await page.locator('#chartCount').textContent();
  for(const name of names){
   console.log(group+": "+name);
   await page.locator('[data-bag-item="'+name+'"]').click();
   await expect(page.locator('#bagItemName')).toHaveText(name);
   await expect(page.locator('#bagItemInfo')).toContainText('No patient action recorded');
   await expect(page.locator('.ep-choice')).toHaveCount(3);
   await page.click('[data-practice-choice="1"]');await expect(page.locator('.ep-feedback')).toBeVisible();
   await page.click('[data-practice-choice="0"]');
   const definition=await page.evaluate(n=>({target:equipmentPracticeCatalog[n].target,mechanic:equipmentPracticeCatalog[n].mechanic}),name);
   await expect(page.locator('.ep-map svg').first()).toBeVisible();
   const wrong=page.locator('[data-practice-target]:not([data-practice-target="'+definition.target+'"])').first();
   await wrong.click();await expect(page.locator('.ep-feedback')).toBeVisible();
   await page.locator('[data-practice-target="'+definition.target+'"]').click();
   await expect(page.locator('.ep-overlay')).toBeVisible();
   await expect(page.locator('#practiceDone')).toHaveCount(0);
   const operations=definition.mechanic==='gauge'?4:1;
   for(let i=0;i<operations;i++)await page.click('#practiceOperate');
   await expect(page.locator('.ep-device-status')).toHaveClass(/complete/);
   await expect(page.locator('.ep-overlay')).toHaveClass(/ep-operated/);
   await expect(page.locator('#practiceDone')).toBeVisible();
   await page.click('#practiceDone');await expect(page.locator('#bagItemDialog')).toBeHidden();
   await expect(page.locator('[data-bag-group='+group+']')).toBeVisible();
   await expect(page.locator('#clock')).toHaveText('+00:00');
   await expect(page.locator('#chartCount')).toHaveText(original);
  }
  expect(errors).toEqual([]);
 });
}
test('cancel and restart do not affect active patient; oxygen keeps existing live workflow',async({page})=>{
 await start(page);
 await page.click('[data-bag-category=airway]');await page.click('#action-oxygen');await expect(page.locator('#therapy')).toBeVisible();await page.click('#cancelTherapy');
 await page.locator('[data-bag-item="Bag-valve-mask (BVM)"]').click();await page.click('[data-practice-choice="0"]');await page.click('#practiceRestart');
 await expect(page.locator('.ep-choice')).toHaveCount(3);await page.click('#closeBagItem');
 await page.locator('[data-bag-item="Bag-valve-mask (BVM)"]').click();await expect(page.locator('.ep-choice')).toHaveCount(3);await page.click('#closeBagItem');
 await expect(page.locator('#clock')).toHaveText('+00:00');await expect(page.locator('#chartCount')).toHaveText('0 findings');
});
