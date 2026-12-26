const {test,expect}=require('@playwright/test');
async function start(page){
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>{window.studentTaps=0;document.addEventListener('click',e=>{if(e.isTrusted)window.studentTaps++;},true);});
 await page.route('**/.netlify/functions/**',r=>r.fulfill({status:503,body:'{}'}));
 await page.goto('/patient-simulator-v3/');
 await page.click('#arrive');await page.click('[data-check=environment]');await page.click('#contactNow');
 // Assess is directly available while the contact video loads; no separate skip is required.
}
async function abc(page,circulation=true){
 await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');
 for(const label of ['Appears patent','Labored / increased effort','Regular breathing'])await page.getByRole('button',{name:label,exact:true}).click();
 await page.getByRole('button',{name:'Record finding',exact:true}).click();
 if(circulation){
  await page.click('[data-field-part=circulation]');
  for(const label of ['Usual color / pink','Palpable — strong'])await page.getByRole('button',{name:label,exact:true}).click();
  await page.getByRole('button',{name:'Record & return to care',exact:true}).click();
 }else await page.click('#closeFieldAssessment');
}
async function pulseOx(page){await page.click('[data-workspace=bag]');await page.click('[data-quick-equipment="Pulse oximeter"]');await page.click('#attach');await page.click('#record');}
async function prepare(page,device){
 const product={nebulizer:'vial'}[device];if(product)await page.check('input[value='+product+']');
 await page.check('input[value='+device+']');await page.click('#nextTherapy');await page.click('#prepareDevice');await page.click('#prepareDevice');await page.click('#nextTherapy');
 if(product)await page.check('input[value=verify]');await page.check('#therapySettingsUnknown');await page.check('input[value=order]');await page.click('#nextTherapy');
}
test('full independent phone call reaches evaluation; measure trusted control clicks',async({page})=>{
 test.setTimeout(120000);await start(page);await abc(page);
 await pulseOx(page);
 await page.click('#openTalk');await page.fill('#question','What happened? Any medical problems? Did you use your inhaler?');await page.press('#question','Enter');
 await expect(page.locator('#dialogue')).toContainText('asthma');
 await page.click('#askPartner');await page.click('[data-talk-task=monitor]');await page.click('#confirmTalkOrder');await page.click('#leaveTalk');
 await page.click('[data-workspace=crew]');await page.click('#action-als');
 await page.click('[data-workspace=bag]');await page.click('#action-oxygen');await prepare(page,'mask');
 await page.click('#action-bronchodilator');await prepare(page,'nebulizer');
 await abc(page,true);await pulseOx(page);
 await page.click('[data-workspace=transport]');await page.check('#transferForm input[value=crew]');await page.check('#secureCot');await page.click('#depart');
 await page.click('#openRadio');await page.fill('#concern','Fictional respiratory distress');await page.fill('#observed','Observed breathing effort and documented measured vitals');await page.fill('#careGiven','Care given and reassessment recorded');await page.click('#radioForm .primary');
 for(let i=0;i<10&&await page.locator('#ride').isVisible();i++)await page.click(await page.locator('#rideLong').isVisible()?'#rideLong':'#ride');
 await expect(page.locator('#dockPhase')).toHaveText('At hospital');await page.click('[data-workspace=transport]');await page.fill('#handoff','Fictional patient, care and recorded reassessment.');page.once('dialog',d=>d.accept());await page.click('#finish');
 await expect(page.locator('#report')).toBeVisible();const results=await page.evaluate(()=>({taps:studentTaps,grade:document.getElementById('gradeCount').textContent,clock:call.time,events:call.events.length}));console.log('MOBILE_STUDENT_RESULT',JSON.stringify(results));expect(results.taps).toBeLessThan(75);expect(results.grade).toContain('11 of 12');
});
test('check question limit warning and compact dock visibility',async({page})=>{
 await start(page);await page.click('#openTalk');await page.fill('#question','Name? Allergies? Medications? Onset? Pain? Last meal?');await page.press('#question','Enter');
 await expect(page.locator('#talkComposer #talkAiStatus')).toContainText('Ask up to three questions at a time. Nothing was sent');await expect(page.locator('#talkAiStatus')).toBeInViewport({ratio:1});await expect(page.locator('#question')).toHaveAttribute('aria-invalid','true');await expect(page.locator('#question')).toHaveValue('Name? Allergies? Medications? Onset? Pain? Last meal?');await expect(page.locator('#clock')).toHaveText('+00:05');await page.fill('#question','What is your name?');await page.press('#question','Enter');await expect(page.locator('#dialogue')).toContainText('Jordan Hale');await expect(page.locator('#question')).not.toHaveAttribute('aria-invalid','true');
 await page.click('#leaveTalk');await page.click('[data-workspace=bag]');await expect(page.locator('#bagQuickAccess')).toBeVisible();await expect(page.locator('#bagQuickItems button')).toHaveCount(9);
 await page.fill('#bagSearch','oxygen');await expect(page.locator('#bagQuickAccess')).toBeHidden();const result=page.locator('[data-bag-item=Oxygen]');await result.scrollIntoViewIfNeeded();await expect(result).toBeInViewport({ratio:1});
 const hit=await result.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});expect(hit).toBe(true);
 await page.setViewportSize({width:320,height:568});
 const controls=await page.locator('#workspaceDock > button').evaluateAll(bs=>bs.map(b=>({top:b.getBoundingClientRect().top,height:b.getBoundingClientRect().height})));
 expect(new Set(controls.map(b=>b.top)).size).toBe(1);expect(controls.every(b=>b.height>=44)).toBe(true);
});
test('failed observation video keeps the actual patient still and respiratory count waits for decoded footage',async({page})=>{
 await page.route(/\/vitals\/assets\/asthma-.*\.(mp4|webm)/,r=>r.abort());
 await start(page);await expect(page.locator('#patientStill')).toBeVisible();
 await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');
 await expect(page.locator('.observation-visual img')).toBeVisible();await expect(page.getByRole('button',{name:'Retry video',exact:true})).toBeVisible();
 await expect(page.locator('#chartCount')).toHaveText('1 finding');
 await page.route('**/breathing/arrival.webp*',r=>r.abort());await page.locator('[data-assessment-launch=respirations]').click();
 await expect(page.locator('#respClock')).toContainText('Footage unavailable');await expect(page.locator('#respVideo')).toBeHidden();await expect(page.locator('#startExam')).toHaveText('Retry loading');
 await page.unroute('**/breathing/arrival.webp*');await page.click('#startExam');await expect(page.locator('#respVideo')).toBeVisible();
 await expect(page.locator('#respClock')).toHaveText('00:00 / 00:30');const before=await page.locator('#respVideo').evaluate(c=>c.toDataURL());await page.click('#startExam');
 await expect.poll(()=>page.locator('#respVideo').evaluate(c=>c.toDataURL())).not.toBe(before);
 await page.click('#examClose');await expect(page.locator('#clock')).toHaveText('+00:10');await expect(page.locator('#chartCount')).toHaveText('1 finding');
});
