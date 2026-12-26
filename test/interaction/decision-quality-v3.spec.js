const {test,expect}=require('@playwright/test');
async function start(page){
 await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
 if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
}
async function visibleControl(page,locator){
 const box=await locator.boundingBox(),viewport=page.viewportSize();expect(box).toBeTruthy();
 expect(box.y).toBeGreaterThanOrEqual(0);expect(box.y+box.height).toBeLessThanOrEqual(viewport.height+1);
 expect(await locator.evaluate(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e===hit||e.contains(hit);})).toBe(true);
}
test('assessment tools, recorded-only vitals and record button stay accessible while observation content scrolls',async({page})=>{
 await start(page);if(page.viewportSize().width>=1100)await page.setViewportSize({width:1280,height:720});
 await page.click('[data-workspace=assess]');await page.click('[data-field-part=circulation]');
 const dialog=page.locator('#fieldAssessment'),strip=page.locator('.assessment-vitals'),save=page.getByRole('button',{name:'Record finding',exact:true});
 await expect(strip.locator('strong')).toHaveText(['—','—','—','—']);
 await expect(save).toBeDisabled();
 for(const name of ['Capillary refill','Manual blood pressure','Count radial pulse','Pulse oximeter','Feel skin temperature','Check skin moisture'])await visibleControl(page,page.getByRole('button',{name,exact:true}));
 await visibleControl(page,save);await visibleControl(page,strip);
 await page.locator('.field-content').evaluate(el=>el.scrollTop=el.scrollHeight);
 await visibleControl(page,save);await visibleControl(page,page.getByRole('button',{name:'Pulse oximeter',exact:true}));await visibleControl(page,strip);
 await page.getByRole('button',{name:'Pale',exact:true}).click();
 await page.getByRole('button',{name:'Pulse oximeter',exact:true}).click();await page.click('#attach');await expect(page.locator('#record')).toBeEnabled();
 const measured=await page.locator('#display').innerText();await page.click('#record');await expect(dialog).toBeVisible();
 const values=measured.match(/SpO₂ (\d+)% • Pulse (\d+)\/min/);
 await expect(strip.locator('[data-vital=spo2] strong')).toHaveText(values[1]+'%');await expect(strip.locator('[data-vital=pulse] strong')).toHaveText(values[2]+'/min');
 await expect(strip.locator('[data-vital=rr] strong')).toHaveText('—');await expect(strip.locator('[data-vital=bp] strong')).toHaveText('—');
 await expect(page.getByRole('button',{name:'Pale',exact:true})).toHaveAttribute('aria-pressed','true');await visibleControl(page,save);
 await expect(page.locator('#chartCount')).toHaveText('2 findings');await save.click();await expect(page.locator('#chartCount')).toHaveText('3 findings');
 await page.click('[data-field-part=breathing]');await visibleControl(page,page.getByRole('button',{name:'Count respirations',exact:true}));await visibleControl(page,page.getByRole('button',{name:'Listen to lungs',exact:true}));await visibleControl(page,save);
});
async function abc(page){
 await page.click('[data-field-part=airway]');
 for(const choice of ['Appears patent','Labored / increased effort','Regular breathing'])await page.getByRole('button',{name:choice,exact:true}).click();
 await page.getByRole('button',{name:'Record finding',exact:true}).click();
 await page.click('[data-field-part=circulation]');await page.getByRole('button',{name:'Palpable — quality unclear',exact:true}).click();await page.getByRole('button',{name:'Record finding',exact:true}).click();
}
async function treat(page,key,form,device){
 await page.click('[data-workspace=bag]');await page.fill('#bagSearch',key==='oxygen'?'oxygen':'albuterol');await page.click('#action-'+key);
 if(form)await page.getByLabel(form,{exact:true}).check();await page.getByLabel(device,{exact:true}).check();
 await page.click('#nextTherapy');await page.click('#prepareDevice');await page.click('#prepareDevice');await page.click('#nextTherapy');
 await page.check('#therapySettingsUnknown');for(const input of await page.locator('#therapyForm input[type=checkbox]').all())await input.check();await page.click('#nextTherapy');
}
test('complete independent call still produces actionable decision-quality evidence and no automatic clinical grade',async({page})=>{
 await start(page);await page.click('[data-workspace=assess]');await abc(page);await page.click('[data-field-part=circulation]');await page.getByRole('button',{name:'Pulse oximeter',exact:true}).click();await page.click('#attach');await expect(page.locator('#record')).toBeEnabled();await page.click('#record');await expect(page.locator('#fieldAssessment')).toBeVisible();await page.getByRole('button',{name:'Palpable — quality unclear',exact:true}).click();await page.getByRole('button',{name:'Record finding',exact:true}).click();await page.click('#closeFieldAssessment');
 await page.click('[data-workspace=crew]');await page.click('#action-als');await treat(page,'oxygen',null,'Non-rebreather mask');
 await page.click('#openTalk');await page.click('#askPatient');await page.fill('#question','Do you have asthma? Have you used your inhaler?');await page.press('#question','Enter');await expect(page.locator('#dialogue')).toContainText(/three times|3 times/i);await page.click('#leaveTalk');
 await page.click('[data-workspace=bag]');await page.fill('#bagSearch','stethoscope');await page.click('#action-lungs');await page.click('#transcript');await page.click('#left');await page.click('#right');await page.selectOption('#answer','Bilateral wheezing');await page.click('#record');
 await treat(page,'bronchodilator','Albuterol inhalation solution','Nebulizer');
 await page.click('[data-workspace=transport]');await page.check('#transferForm input[value=crew]');await page.check('#secureCot');await page.click('#depart');
 await page.click('[data-workspace=assess]');await abc(page);await page.click('[data-field-part=circulation]');await page.getByRole('button',{name:'Pulse oximeter',exact:true}).click();await page.click('#attach');await expect(page.locator('#record')).toBeEnabled();await page.click('#record');await expect(page.locator('#fieldAssessment')).toBeVisible();await page.getByRole('button',{name:'Palpable — quality unclear',exact:true}).click();await page.getByRole('button',{name:'Record finding',exact:true}).click();await page.click('#closeFieldAssessment');
 await page.click('#openRadio');await page.fill('#concern','Fictional breathing difficulty');await page.fill('#observed','Wheeze, repeated observations');await page.fill('#careGiven','Oxygen and nebulizer, ongoing assessment');await page.click('#radioForm .primary');
 while(await page.locator('#ride').isVisible())await page.click('#ride');
 await page.fill('#handoff','Fictional bedside report with recorded findings.');page.once('dialog',d=>d.accept());await page.click('#finish');
 await expect(page.locator('#grade')).toHaveText('100%');await expect(page.locator('#gradeCount')).toHaveText('12 of 12 objectives recorded');
 await expect(page.locator('#decisionQuality')).toBeVisible();await expect(page.locator('#decisionQualitySummary')).toContainText('evidence gap');await expect(page.locator('[data-domain=response]')).toContainText('no response impression');
 await expect(page.locator('[data-domain=response]')).toContainText('breathing recheck');await expect(page.locator('[data-domain=response]')).toContainText('first repeat vital');
 await expect(page.locator('#coachText')).toContainText('no response impression');await expect(page.locator('#decisionQuality')).toContainText('no automatic clinical pass/fail');
 await expect(page.locator('#therapyEntries')).toContainText('Completed individual ABC observations');
 await expect(page.locator('#coachStatus')).toContainText('No AI request has been sent');
 await expect(page.locator('#caseLessonCard')).toBeVisible();await expect(page.locator('#caseLessonDialog')).toBeHidden();await page.click('#openCaseLesson');
 await expect(page.locator('#caseLessonBody')).toContainText('Inside the airway');await page.click('#closeCaseLesson');
 await expect(page.locator('#grade')).toHaveText('100%');await expect(page.locator('#gradeCount')).toHaveText('12 of 12 objectives recorded');
});
