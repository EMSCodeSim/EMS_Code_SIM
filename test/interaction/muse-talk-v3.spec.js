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
async function start(page){
 await page.setViewportSize({width:390,height:844});
 await page.goto('/patient-simulator-v3/');
 await page.click('#arrive');await page.click('#contactNow');await page.click('#openTalk');
}
async function message(page,text){await page.locator('#question').fill(text);await page.locator('#question').press('Enter');}
test('Friend receives all three long questions, relevant authored replies, and no invented history',async({page})=>{
 let requests=0;await page.route('**/.netlify/functions/field-talk-fallback',r=>{requests++;return r.fulfill({json:{topic:'baseline'}});});
 await start(page);await page.click('#askFriend');
 const first='Can you tell me what happened to her before we got to the park so I understand what you saw?';
 const second='Did she try to use her inhaler or did you see her take a puff while you were waiting for us?';
 const third='Does she have any diagnosed medical history or other health conditions that you know of?';
 const all=[first,second,third].join(' ');
 expect(all.length).toBeGreaterThan(180);
 await page.locator('#question').fill(all);await expect(page.locator('#question')).toHaveValue(all);await page.locator('#question').press('Enter');
 await expect(page.locator('#dialogue .student')).toHaveCount(3);
 await expect(page.locator('#dialogue .friend')).toHaveCount(3);
 await expect(page.locator('#dialogue .friend').nth(0)).toContainText('walking near the field');
 await expect(page.locator('#dialogue .friend').nth(1)).toContainText('I saw her use the inhaler');
 await expect(page.locator('#dialogue .friend').nth(2)).toContainText('I do not know anything else');
 expect(requests).toBe(0);
 await expect(page.locator('#clock')).toHaveText('+00:30');
 await openWorksheet(page,'sample');
 await expect(page.locator('[data-history-field=P] .worksheet-state')).toHaveText('Unknown');
 await page.click('#interview [data-modal-destination=talk]');
 await message(page,'How was she before this?');
 await expect(page.locator('#dialogue .friend').last()).toContainText('completely normal');
});
test('partner accepts reviewed multi-task order, executes sequentially, and records each report',async({page})=>{
 await start(page);await page.click('#askPartner');await message(page,'Please get BP and pulse ox and get oxygen ready.');
 await expect(page.locator('#talkOrderText')).toContainText('Obtain vital signs → Start controlled oxygen');
 await page.click('#confirmTalkOrder');await expect(page.locator('#therapy')).toBeVisible();
 await page.click('#cancelTherapy');await expect(page.locator('#partnerStatus')).toHaveText('Available');
 await message(page,'Please get BP and pulse ox and get oxygen ready.');
 await page.click('#confirmTalkOrder');
 await page.locator('input[value=cannula]').check();await page.click('#nextTherapy');
 await page.locator('input[value=brief]').check();
 await page.check('#therapySettingsUnknown');await page.locator('input[value=order]').check();await page.click('#nextTherapy');
 await expect(page.locator('#therapy')).toBeHidden();
 await expect(page.locator('#dialogue')).toContainText('Accepted: Obtain vital signs');
 await expect(page.locator('#dialogue')).toContainText('Queued: Oxygen');
 await expect(page.locator('#partnerStatus')).toContainText('Next: Start controlled oxygen');
 expect(await page.evaluate(()=>call.pending.key)).toBe('monitor');
 expect(await page.evaluate(()=>call.started.oxygen)).toBeUndefined();
 await page.click('#askPatient');await message(page,'What is your name? Any allergies? When did this start?');
 await message(page,'What medications do you take?');
 await expect(page.locator('#dialogue')).toContainText('SpO₂');
 expect(await page.evaluate(()=>call.pending.key)).toBe('oxygen');
 expect(await page.evaluate(()=>call.started.oxygen)).toBeUndefined();
 await message(page,'Any medical problems?');
 await expect(page.locator('#dialogue')).toContainText('Oxygen • Nasal cannula');
 expect(await page.evaluate(()=>call.started.oxygen)).toBe(50);
 expect(await page.evaluate(()=>call.events.filter(e=>e.partner).map(e=>[e.key,e.time]))).toEqual([['monitor',35],['oxygen',50]]);
});
test('pending multi-question AI answers survive panel switching, and no late reply rewinds the clock or gets recorded twice',async({page})=>{
 let release;const hold=new Promise(resolve=>release=resolve);
 const requests=[];
 await page.route('**/.netlify/functions/field-talk-fallback',async route=>{requests.push(route.request().postDataJSON());await hold;await route.fulfill({json:{topic:'medical'}}).catch(()=>{});});
 await start(page);
 await message(page,'Do you have a long-term illness? What is your name? Any allergies?');
 await expect(page.locator('#talkAiStatus')).toContainText('Finding a response');
 await expect(page.locator('#clock')).toHaveText('+00:30');
 await page.locator('#interview [data-modal-destination=assess]').click();
 await page.click('[data-field-part=airway]');
 await expect(page.locator('#clock')).toHaveText('+00:35');
 release();await expect(page.locator('#talkBadge')).toContainText('1 new');
 await expect(page.locator('#fieldAssessment')).toBeVisible();
 await expect(page.locator('#clock')).toHaveText('+00:35');
 await page.locator('#fieldAssessment [data-modal-destination=talk]').click();
 await expect(page.locator('#dialogue .patient')).toHaveCount(3);
 await expect(page.locator('#dialogue .patient').last()).toContainText('I have asthma');
 expect(await page.evaluate(()=>{const e=call.events.find(e=>e.topic==='medical');return [e.time,e.documentedAt];})).toEqual([10,35]);
 expect(requests).toHaveLength(1);
 await expect(page.locator('#askForm button')).toBeEnabled();
});
