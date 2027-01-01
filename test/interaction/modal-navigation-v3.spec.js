const {test,expect}=require('@playwright/test');
async function openWorksheet(page,mode){
 const tabs=page.locator('#historyQuickTabs');
 if(await tabs.isVisible()){await page.click('[data-history-mode='+mode+']');return;}
 if(await page.locator('#interview').isVisible())await page.click('#interview [data-modal-destination=assess]');
 else if(!await page.locator('#fieldAssessment').isVisible())await page.click('#workspaceDock [data-workspace=assess]');
 await expect(page.locator('#fieldAssessment')).toBeVisible();
 if(await page.locator('#assessmentOverview').isVisible())await page.click('#assessmentOverview');
 await page.click('[data-assessment-launch=history-'+mode+']');
}
async function start(page,width=390,height=844){
 await page.setViewportSize({width,height});await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
}
async function dock(page,id){
 const nav=page.locator('#'+id+' > .modal-workspace-dock');
 await expect(nav).toBeVisible();await expect(nav.locator('.modal-dock-buttons [data-modal-destination]')).toHaveCount(6);await expect(nav.locator('[data-modal-destination=home]')).toHaveText('Home');await expect(nav.locator('[data-modal-destination=crew]')).toHaveCount(0);
 for(const b of await nav.locator('.modal-dock-buttons button').all())await expect(b).toBeInViewport({ratio:1});
 return nav;
}
async function go(page,id,target){const nav=await dock(page,id);await nav.locator('[data-modal-destination='+target+']').click();}
test('navigate directly from assessment to Talk, Equipment, Chart and back while preserving recorded state and drafts',async({page})=>{
 await start(page);await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');
 await page.getByRole('button',{name:'Appears patent',exact:true}).click();await page.getByRole('button',{name:'Labored / increased effort',exact:true}).click();
 await go(page,'fieldAssessment','talk');await expect(page.locator('#fieldAssessment')).toBeHidden();await expect(page.locator('#interview')).toBeVisible();
 await page.fill('#question','Any allergies?');await openWorksheet(page,'sample');
 await go(page,'interview','bag');await expect(page.locator('#interview')).toBeHidden();await expect(page.locator('#action-oxygen')).toBeVisible();await expect(page.locator('#clock')).toHaveText('+00:05');
 await page.click('#action-monitor');await dock(page,'instrument');await page.click('#attach');
 await go(page,'instrument','chart');await expect(page.locator('#instrument')).toBeHidden();await expect(page.locator('#chartDetails')).toHaveJSProperty('open',true);await expect(page.locator('#clock')).toHaveText('+00:05');
 await page.click('#openTalk');await expect(page.locator('#question')).toHaveValue('Any allergies?');
 await go(page,'interview','assess');await expect(page.locator('#fieldAssessment')).toBeVisible();await page.click('[data-field-part=airway]');await expect(page.getByRole('button',{name:'Appears patent',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Regular breathing',exact:true}).click();await page.getByRole('button',{name:'Record finding',exact:true}).click();
 await go(page,'fieldAssessment','chart');await expect(page.locator('#chartLatest')).toContainText('Appears patent');await expect(page.locator('#clock')).toHaveText('+00:05');
});
test('nested body-map and treatment navigation does not reopen a prior modal or commit care',async({page})=>{
 await start(page);await page.click('[data-workspace=assess]');await page.locator('[data-assessment-launch=body-map]').click();
 await dock(page,'physical');await page.click('[data-zone=chest]');await page.click('[data-exam=effort]');
 await go(page,'fieldAssessment','bag');await expect(page.locator('#physical')).toBeHidden();await expect(page.locator('#fieldAssessment')).toBeHidden();
 await page.click('#action-oxygen');await dock(page,'therapy');await page.check('input[value=mask]');await page.click('#nextTherapy');await page.check('input[value=prepare]');
 await go(page,'therapy','home');await expect(page.locator('#therapy')).toBeHidden();await expect(page.locator('#manage')).toBeVisible();expect(await page.evaluate(()=>call.started.oxygen)).toBeUndefined();
 await page.click('#manage');await go(page,'teamDialog','transport');await expect(page.locator('#transfer')).toBeVisible();await expect(page.locator('#teamDialog')).toBeHidden();
 await go(page,'transfer','talk');await expect(page.locator('#transfer')).toBeHidden();await expect(page.locator('#interview')).toBeVisible();expect(await page.evaluate(()=>Boolean(call.trip))).toBe(false);
});
test('small phone keeps the new bottom row and message composer usable',async({page})=>{
 await start(page,320,568);await page.click('#openTalk');
 const phoneDock=await dock(page,'interview');await expect(phoneDock.locator('.modal-talk-badge')).toBeHidden();await expect(phoneDock.locator('[data-modal-destination=bag] span')).toHaveText('Equip');await expect(page.locator('#question')).toBeInViewport({ratio:1});await page.click('#askPartner');await page.locator('[data-talk-task=monitor]').click();await expect(page.locator('#confirmTalkOrder')).toBeInViewport({ratio:1});
 await go(page,'interview','assess');await dock(page,'fieldAssessment');await expect(page.locator('#manage')).toHaveText('Assign task');await expect(page.locator('#clock')).toHaveText('+00:00');
});
test('all remaining care modals expose a reachable navigation row, including radio and equipment practice',async({page})=>{
 await start(page);
 await page.click('[data-workspace=assess]');await page.locator('[data-assessment-launch=mental]').click();await go(page,'focusAssessment','bag');
 await page.locator('[data-bag-item="AED & pads"]').click();await go(page,'aedPracticeDialog','bag');
 await page.locator('[data-bag-item="Tourniquet"]').click();await go(page,'bagItemDialog','assess');
 await page.click('[data-field-part=circulation]');await page.locator('[data-assessment-launch=radial]').click();await go(page,'pulseDialog','bag');
 await page.click('#action-oxygen');await page.check('input[value=cannula]');await page.click('#nextTherapy');await page.check('input[value=prepare]');await page.check('#therapySettingsUnknown');await page.check('input[value=order]');await page.click('#nextTherapy');
 await page.click('#treatmentCheck');await go(page,'equipmentReviewDialog','transport');
 await page.check('#transferForm input[value=crew]');await page.check('#secureCot');await page.click('#depart');
 await page.click('#openRadio');await page.fill('#concern','Training draft');await go(page,'radio','home');await expect(page.locator('#radio')).toBeHidden();await expect(page.locator('#patientTitle')).toBeVisible();
 await page.click('#openRadio');await expect(page.locator('#concern')).toHaveValue('Training draft');await go(page,'radio','chart');await expect(page.locator('#chartDetails')).toHaveJSProperty('open',true);expect(await page.evaluate(()=>call.trip.reports)).toHaveLength(0);
});
test('navigation can continue while an in-flight fictional AI reply resolves',async({page})=>{
 await start(page);let release;const hold=new Promise(resolve=>release=resolve);
 await page.route('**/.netlify/functions/field-talk-fallback',async route=>{await hold;await route.fulfill({json:{topic:'medical'}}).catch(()=>{});});
 await page.click('#openTalk');await page.fill('#question','Do you have a long-term illness?');await page.click('#askForm button');
 const nav=page.locator('#interview .modal-workspace-dock');
 await expect(nav.locator('[data-modal-destination=bag]')).toBeEnabled();await expect(nav).toContainText('A reply is pending');
 await go(page,'interview','bag');await expect(page.locator('#interview')).toBeHidden();await expect(page.locator('#bagInventory')).toBeVisible();
 const time=await page.locator('#clock').innerText();release();
 await expect(page.locator('#talkBadge')).toContainText('1 new');
 await expect(page.locator('#clock')).toHaveText(time);
 await expect(page.locator('#bagInventory')).toBeVisible();
 await page.click('#openTalk');await expect(page.locator('#dialogue')).toContainText('Patient: I have asthma.');
 await expect(page.locator('#askForm button')).toBeEnabled();
});
