const {test,expect}=require('@playwright/test');
async function fillFinding(page,label,text){if(label==='Airway finding'){await page.getByRole('button',{name:'Appears patent',exact:true}).click();}if(label==='Airway finding'||label==='Breathing effort finding'){await page.getByRole('button',{name:'Labored / increased effort',exact:true}).click();await page.getByRole('button',{name:'Regular breathing',exact:true}).click();}const details=page.locator('#fieldObservationRows .field-note-entry');if(!await details.evaluate(d=>d.open))await details.locator('summary').click();await page.getByLabel(label,{exact:true}).fill(text);}
async function start(page,mode='learning'){
  await page.goto('/patient-simulator-v3/'+(mode?'?mode='+mode:''));await page.click('#arrive');await page.click('#contactNow');
  if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
}
test('compact workspace and independent assessment record only learner findings',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await start(page,null);await expect(page.locator('#fieldMode')).toHaveValue('independent');await expect(page.locator('#workspaceDock')).toBeVisible();await expect(page.locator('[data-area=contact]')).toHaveCount(1);await expect(page.locator('[data-area=bag]')).toHaveCount(1);await expect(page.locator('[data-area=crew]')).toHaveCount(1);await expect(page.locator('#appearance')).toBeHidden();await expect(page.locator('#patientTextAlternative')).toHaveJSProperty('open',false);
  await expect(page.locator('[data-workspace=assess]')).toBeInViewport();
  await page.click('[data-workspace=assess]');
  await expect(page.locator('#fieldAssessment')).toBeVisible();await expect(page.locator('#chartCount')).toHaveText('0 findings');
  await page.click('[data-field-part=airway]');await expect(page.locator('#fieldObservationRows video')).toHaveAttribute('src',/asthma-arrival\.(mp4|webm)/);
  const video=page.locator('#fieldObservationRows video');if(await video.evaluate(v=>Boolean(v.canPlayType('video/mp4; codecs="avc1.640028"')))){await expect.poll(()=>video.evaluate(v=>v.currentTime>0||v.hidden)).toBe(true);}
  await expect(page.locator('#clock')).toHaveText('+00:05');await expect(page.locator('#fieldObservationRows .observation-visual details')).toHaveJSProperty('open',false);await expect(page.locator('#fieldObservationRows .evidence-cue')).toHaveCount(0);await expect(page.locator('#finding')).not.toContainText('No visible foreign body');await expect(page.locator('#chartCount')).toHaveText('0 findings');
  await fillFinding(page,'Airway finding','Airway open');await page.getByRole('button',{name:'Record finding'}).click();await expect(page.locator('#chartCount')).toHaveText('2 findings');
  await page.click('[data-field-part=breathing]');await expect(page.locator('#fieldObservationRows video')).toHaveCount(1);await expect(page.locator('#fieldObservationRows .observation-visual details')).toHaveJSProperty('open',false);await expect(page.locator('#fieldObservationRows .evidence-cue')).toHaveCount(0);await fillFinding(page,'Breathing effort finding','Increased effort');await page.getByRole('button',{name:'Record finding'}).click();
  await page.click('[data-field-part=circulation]');await fillFinding(page,'Circulation • skin & pulse finding','Radial pulse palpable');await page.getByRole('button',{name:'Record finding'}).click();
  await page.click('#closeFieldAssessment');await expect(page.locator('#clock')).toHaveText('+00:15');await expect(page.locator('#chartCount')).toHaveText('4 findings');
  await page.click('#openTalk');await expect(page.locator('#talkQuestionIdeas')).toBeHidden();await page.click('#leaveTalk');
  page.once('dialog',d=>d.accept());await page.click('#endIncomplete');await expect(page.locator('#fieldModeReview')).toContainText('Airway open');await expect(page.locator('#fieldModeReview')).toContainText('Simulated reference');await expect(page.locator('#feedback')).toContainText('Initial ABC check');await expect(page.locator('#qualityRubric')).toContainText('Recognition & assessment');await expect(page.locator('#qualityRubric select').first()).toBeHidden();await page.locator('#qualityReviewTools > summary').click();await page.locator('#qualityRubric select').first().selectOption('Needs coaching');await expect(page.locator('#qualityRubric .rating-print').first()).toHaveText('Needs coaching');expect(errors).toEqual([]);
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
  await start(page);await page.click('[data-area=bag]');await page.click('#action-oxygen');await page.locator('input[value=cannula]').check();await page.click('#nextTherapy');await page.click('#prepareDevice');await page.click('#prepareDevice');await page.click('#nextTherapy');await page.check('#therapySettingsUnknown');await page.locator('#therapyForm input[type=checkbox]').check();await page.click('#nextTherapy');
  await page.click('#treatmentCheck');await expect(page.locator('#activeEquipment')).toContainText('Nasal cannula');await page.click('#cancelEquipmentReview');await expect(page.locator('#clock')).toHaveText('+00:10');
  await page.click('#treatmentCheck');await page.check('#verifyEquipment');await page.locator('#equipmentReviewForm button[type=submit]').click();await expect(page.locator('#clock')).toHaveText('+00:15');await expect(page.locator('#action-oxygen')).toBeDisabled();
});

test('independent transport uses current still rather than misleading park video, with written alternative only on request',async({page})=>{
 await start(page,null);await page.click('[data-workspace=transport]');await page.check('#transferForm input[value=crew]');await page.check('#secureCot');await page.click('#depart');await expect(page.locator('#trip')).toBeVisible();
 await page.click('[data-workspace=assess]');await page.click('[data-field-part=breathing]');await expect(page.locator('#fieldObservationRows video')).toHaveCount(0);await expect(page.locator('#fieldObservationRows .observation-visual img')).toHaveAttribute('src',/ambulance\.webp|poses\/cot-/);await expect(page.locator('#fieldObservationRows .observation-visual details')).toHaveJSProperty('open',false);await page.locator('#fieldObservationRows .observation-visual summary').click();await expect(page.locator('#fieldObservationRows .observation-visual details')).toHaveJSProperty('open',true);
});

test('independent physical exam uses direct oral findings and a single visual breathing assessment',async({page})=>{
 await start(page,null);await page.click('[data-workspace=assess]');await page.getByRole('button',{name:'Physical exam / manual vitals'}).click();
 await page.click('[data-zone=head]');await page.click('[data-exam=airway]');await expect(page.locator('#examFinding')).toContainText('No visible foreign body');await expect(page.locator('#examFinding')).not.toContainText('Airway patent');
 await page.click('#allRegions');await page.click('[data-zone=chest]');await expect(page.locator('[data-exam=expansion]')).toHaveCount(0);await page.click('[data-exam=effort]');await expect(page.locator('#fieldAssessment')).toBeVisible();await expect(page.locator('#fieldObservationRows video')).toHaveAttribute('src',/asthma-arrival\.(mp4|webm)/);await expect(page.locator('#fieldObservationRows .observation-visual details')).toHaveJSProperty('open',false);await expect(page.locator('#clock')).toHaveText('+00:10');
});

test('changed patient view is noticeable without revealing findings and clears after visual observation',async({page})=>{
 await start(page,null);await expect(page.locator('#patientViewNotice')).toBeHidden();await page.click('[data-workspace=crew]');
 for(let i=0;i<4;i++){if(await page.locator('#patientViewNotice').isVisible())break;await page.click('#action-wait');}
 await expect(page.locator('#patientViewNotice')).toHaveText('Patient view updated');await expect(page.locator('#patientViewNotice')).toBeVisible();await expect(page.locator('#dockView')).toBeInViewport();await expect(page.locator('[data-workspace=assess]')).toHaveAttribute('data-view-change','true');await expect(page.locator('#chartCount')).toHaveText('0 findings');await expect(page.locator('#appearance')).toBeHidden();
 await page.click('[data-workspace=assess]');await expect(page.locator('[data-workspace=assess]')).toHaveAttribute('data-view-change','true');await page.click('[data-field-part=breathing]');await expect(page.locator('[data-workspace=assess]')).toHaveAttribute('data-view-change','false');await expect(page.locator('#dockView')).toBeHidden();await expect(page.locator('#chartCount')).toHaveText('0 findings');
 await fillFinding(page,'Breathing effort finding','Increased breathing effort observed');await page.getByRole('button',{name:'Record finding'}).click();await expect(page.locator('#chartCount')).toHaveText('1 finding');await expect(page.locator('#finding')).toContainText('Increased breathing effort observed');
});
test('breathing observation opens manual measurements directly and preserves the learner draft',async({page})=>{
 await start(page,null);await page.click('[data-workspace=assess]');await page.click('[data-field-part=breathing]');await fillFinding(page,'Breathing effort finding','Visible increased effort');await page.getByRole('button',{name:'Count respirations',exact:true}).click();await expect(page.locator('#physical')).toBeVisible();await expect(page.locator('#respVideo')).toBeVisible();await expect(page.locator('#startExam')).toBeVisible();await expect(page.locator('#clock')).toHaveText('+00:05');
 await page.click('#examClose');await expect(page.locator('#fieldAssessment')).toBeVisible();await expect(page.getByLabel('Breathing effort finding',{exact:true})).toHaveValue('Visible increased effort');await page.getByRole('button',{name:'Listen to lungs',exact:true}).click();await expect(page.locator('#instrument')).toBeVisible();await expect(page.locator('#clock')).toHaveText('+00:05');
});

test('an older unrecorded observation cannot clear a newer patient view and can be refreshed',async({page})=>{
 await start(page,null);await page.click('[data-workspace=assess]');await page.click('[data-field-part=breathing]');await page.click('#closeFieldAssessment');await page.click('[data-workspace=crew]');for(let i=0;i<4;i++){if(await page.locator('#patientViewNotice').isVisible())break;await page.click('#action-wait');}
 await expect(page.locator('#patientViewNotice')).toBeVisible();await page.click('[data-workspace=assess]');await page.click('[data-field-part=breathing]');await expect(page.locator('[data-workspace=assess]')).toHaveAttribute('data-view-change','true');await expect(page.getByRole('button',{name:'Observe current patient • +5s'})).toBeVisible();await page.getByRole('button',{name:'Observe current patient • +5s'}).click();await expect(page.locator('[data-workspace=assess]')).toHaveAttribute('data-view-change','false');await expect(page.locator('#chartCount')).toHaveText('0 findings');
});

test('quick-pick ABC findings require no typing, no preselection or auto-recording',async({page})=>{
 await start(page,null);await page.click('[data-workspace=assess]');await page.click('[data-field-part=airway]');const save=page.getByRole('button',{name:'Record finding',exact:true});
 await expect(page.locator('.quick-picks button[aria-pressed=true]')).toHaveCount(0);await expect(save).toBeDisabled();await expect(page.locator('.field-note-entry')).toHaveJSProperty('open',false);
 await page.getByRole('button',{name:'Appears patent',exact:true}).click();await expect(save).toBeDisabled();await page.getByRole('button',{name:'Labored / increased effort',exact:true}).click();await page.getByRole('button',{name:'Regular breathing',exact:true}).click();await expect(save).toBeEnabled();await expect(page.locator('#chartCount')).toHaveText('0 findings');await expect(page.locator('#clock')).toHaveText('+00:05');
 await page.getByRole('button',{name:'Appears patent',exact:true}).click();await expect(save).toBeDisabled();await page.getByRole('button',{name:'Possible compromise',exact:true}).click();await page.getByRole('button',{name:'Appears patent',exact:true}).click();await expect(page.getByRole('button',{name:'Possible compromise',exact:true})).toHaveAttribute('aria-pressed','false');await save.click();await expect(page.locator('#chartCount')).toHaveText('2 findings');
 await expect(page.locator('#chartLatest [data-finding-key=airway]')).toContainText('00:05');await expect(page.locator('#chartLatest [data-finding-key=effort]')).toContainText('00:05');await expect(page.locator('#chartLatest [data-finding-key=effort]')).toContainText('Regular breathing');await expect(page.locator('#chartLatest [data-finding-key=rr]')).toHaveCount(0);
 await page.click('[data-field-part=breathing]');await page.getByRole('button',{name:'Labored / increased effort',exact:true}).click();await page.getByRole('button',{name:'Irregular breathing',exact:true}).click();await page.locator('.quick-group summary').click();await page.getByRole('button',{name:'Equal rise',exact:true}).click();await expect(page.locator('.quick-picks button[aria-pressed=true]')).toHaveCount(3);await expect(page.locator('#chartCount')).toHaveText('2 findings');await save.click();
 await page.click('[data-field-part=circulation]');await page.getByRole('button',{name:'Palpable — quality unclear',exact:true}).click();await save.click();await expect(page.locator('#chartCount')).toHaveText('4 findings');await expect(page.locator('#chartLatest')).toContainText('Appears patent');await expect(page.locator('#chartLatest [data-finding-key=effort]')).toContainText('Labored / increased effort • Irregular breathing • Equal rise');await expect(page.locator('#chartLatest [data-finding-key=effort]')).toContainText('Previous 00:05');await expect(page.locator('#chartLatest [data-finding-key=effort]')).toHaveCount(1);await expect(page.locator('#chartLatest')).toContainText('Palpable — quality unclear');await expect(page.locator('#clock')).toHaveText('+00:15');
 await page.click('[data-field-part=airway]');await expect(page.locator('.quick-picks button[aria-pressed=true]')).toHaveCount(0);await expect(save).toBeDisabled();
});

test('quick-pick draft survives tool switching, and fresh observation resets it only on confirmation',async({page})=>{
 await start(page,null);await page.click('[data-workspace=assess]');await page.click('[data-field-part=breathing]');await page.getByRole('button',{name:'Labored / increased effort',exact:true}).click();await page.getByRole('button',{name:'Count respirations',exact:true}).click();await page.click('#examClose');await expect(page.locator('#fieldAssessment')).toBeVisible();await expect(page.getByRole('button',{name:'Labored / increased effort',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.click('#closeFieldAssessment');await page.click('[data-workspace=crew]');for(let i=0;i<4;i++){if(await page.locator('#patientViewNotice').isVisible())break;await page.click('#action-wait');}await page.click('[data-workspace=assess]');await expect(page.getByRole('button',{name:'Labored / increased effort',exact:true})).toHaveAttribute('aria-pressed','true');
 page.once('dialog',d=>d.dismiss());await page.getByRole('button',{name:'Observe current patient • +5s'}).click();await expect(page.getByRole('button',{name:'Labored / increased effort',exact:true})).toHaveAttribute('aria-pressed','true');
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Observe current patient • +5s'}).click();await expect(page.locator('.quick-picks button[aria-pressed=true]')).toHaveCount(0);await expect(page.getByRole('button',{name:'Record finding',exact:true})).toBeDisabled();await expect(page.locator('#chartCount')).toHaveText('0 findings');
});

test('learner screens are uncluttered, optional review tools remain available',async({page})=>{
 await page.goto('/patient-simulator-v3/');
 await expect(page.locator('#reactiveLab')).toHaveJSProperty('open',false);
 await expect(page.locator('#reactiveVariant')).toBeHidden();
 await expect(page.locator('#copyCaseLink')).toBeHidden();
 await expect(page.locator('#standardReviewLabel')).toHaveText('Training simulation • not for patient care or certification.');
 await expect(page.locator('#reactiveNotice')).toBeHidden();
 await page.click('#arrive');await page.click('#contactNow');
 if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
 await page.click('[data-workspace=assess]');await page.getByRole('button',{name:'Focused assessments',exact:true}).click();
 await page.click('#showStrokeExam');await expect(page.locator('#focusStrokePanel')).not.toContainText(/instructor review/i);
 await page.click('#showMentalExam');await expect(page.locator('#focusMentalPanel')).not.toContainText(/instructor review/i);
 await page.click('#closeFocusedAssessment');await page.click('#closeFieldAssessment');await page.click('#openTalk');
 await expect(page.locator('#talkAiNotice')).toContainText('Do not enter real patient details');
 await page.click('#leaveTalk');
 page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
 await expect(page.locator('#decisionReviewTools')).toHaveJSProperty('open',false);
 await expect(page.locator('#decisionEvidence')).toBeHidden();
 await expect(page.locator('#qualityReviewTools')).toHaveJSProperty('open',false);
 await expect(page.locator('#qualityRubric')).toBeHidden();
 await expect(page.locator('#fieldModeRows')).toBeVisible();
 await expect(page.locator('#coachText')).toBeVisible();
 await page.locator('#decisionReviewTools > summary').click();
 await expect(page.locator('#decisionEvidence')).toBeVisible();
});

test('circulation still and manual tools preserve findings, time and draft picks',async({page})=>{
 await start(page,null);await page.click('[data-workspace=assess]');await page.click('[data-field-part=circulation]');
 const photo=page.locator('#fieldObservationRows .observation-visual img');
 await expect(photo).toBeVisible();await expect(photo).toHaveAttribute('src',/poses\/park-initial\.webp/);await expect.poll(()=>photo.evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);
 await expect(page.locator('#fieldObservationRows video')).toHaveCount(0);
 await expect(page.locator('#fieldObservationRows .observation-visual details')).toHaveJSProperty('open',false);
 await expect(page.locator('#fieldObservationRows .quick-picks button[aria-pressed=true]')).toHaveCount(0);
 await page.getByRole('button',{name:'Pale',exact:true}).click();await page.getByRole('button',{name:'Palpable — strong',exact:true}).click();
 await expect(page.locator('#chartCount')).toHaveText('0 findings');await expect(page.locator('#clock')).toHaveText('+00:05');
 await page.getByRole('button',{name:'Manual blood pressure',exact:true}).click();
 await expect(page.locator('#instrument')).toBeVisible();await page.click('#abandon');await expect(page.locator('#fieldAssessment')).toBeVisible();
 await expect(page.getByRole('button',{name:'Pale',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Count radial pulse',exact:true}).click();await expect(page.locator('#pulseDialog')).toBeVisible();await page.click('#cancel');await expect(page.locator('#fieldAssessment')).toBeVisible();
 await page.getByRole('button',{name:'Pulse oximeter',exact:true}).click();await expect(page.locator('#instrument')).toBeVisible();await page.click('#abandon');await expect(page.locator('#fieldAssessment')).toBeVisible();
 await expect(page.locator('#clock')).toHaveText('+00:05');await expect(page.locator('#chartCount')).toHaveText('0 findings');
 await page.getByRole('button',{name:'Capillary refill',exact:true}).click();await expect(page.locator('#physical')).toBeVisible();await expect(page.locator('#startExam')).toBeVisible();await page.clock.install();await page.click('#startExam');await page.clock.fastForward(8500);await page.selectOption('#examAnswer','Under 2 seconds');await page.click('#saveExam');
 await expect(page.locator('#clock')).toHaveText('+00:15');await page.click('#examClose');await expect(page.locator('#fieldAssessment')).toBeVisible();await expect(page.locator('#chartCount')).toHaveText('1 finding');
 await page.getByRole('button',{name:'Feel skin temperature',exact:true}).click();await expect(page.locator('#examFinding')).toContainText('warm');await page.click('#examClose');await expect(page.locator('#fieldAssessment')).toBeVisible();
 await page.getByRole('button',{name:'Check skin moisture',exact:true}).click();await expect(page.locator('#examFinding')).toContainText('damp');await page.click('#examClose');await expect(page.locator('#fieldAssessment')).toBeVisible();
 await expect(page.locator('#clock')).toHaveText('+00:25');await expect(page.locator('#chartCount')).toHaveText('3 findings');
 await expect(page.getByRole('button',{name:'Pale',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('button',{name:'Palpable — strong',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Record finding',exact:true}).click();await expect(page.locator('#chartCount')).toHaveText('4 findings');await expect(page.locator('#chartLatest')).toContainText('Pale • Palpable — strong');
 await expect(page.locator('#clock')).toHaveText('+00:25');
});
test('circulation during transport shows cot still, not park footage',async({page})=>{
 await start(page,null);await page.click('[data-workspace=transport]');await page.check('#transferForm input[value=crew]');await page.check('#secureCot');await page.click('#depart');
 await page.click('[data-workspace=assess]');await page.click('[data-field-part=circulation]');
 await expect(page.locator('#fieldObservationRows .observation-visual img')).toHaveAttribute('src',/ambulance\.webp|poses\/cot-/);
 await expect(page.locator('#fieldObservationRows video')).toHaveCount(0);
 await expect(page.locator('#fieldObservationRows .observation-visual details')).toHaveJSProperty('open',false);
});
