const {test,expect} = require('@playwright/test');
const {clearSiteStorage} = require('./helpers');
async function askSuggested(page,topic){await page.locator('#talkExtras').evaluate(el=>el.open=true);await page.locator('#talkQuestionIdeas').evaluate(el=>el.open=true);await page.click('[data-topic='+topic+']');await page.press('#question','Enter');}

test('V3 keeps findings hidden and distinguishes oxygenation from breathing effort', async ({page}) => {
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await expect(page.locator('#message')).toContainText('Riverside Park');
  await page.click('#arrive');
  await page.click('#contactNow');
  await expect(page.locator('#scene')).not.toContainText('89%');
  await page.click('[data-area=bag]');
  await page.click('#action-monitor');
  await page.click('#attach');
  await page.click('#record');
  await expect(page.locator('#finding')).toContainText('89%');
  await page.click('#action-oxygen');
  await prepare(page,'cannula');
  await expect(page.locator('#action-oxygen')).toBeDisabled();
  await page.click('[data-area=crew]');
  for (let i=0;i<4;i++) await page.click('#action-wait');
  await expect(page.locator('#appearance')).toContainText('tired');
  await expect(page.locator('#finding')).not.toContainText('%');
  page.once('dialog', d => d.accept());
  await finishAttempt(page);
  await expect(page.locator('#response')).toContainText('Saturation rose');
  await expect(page.locator('#feedback')).toContainText('Review • Repeat assessment');
});

test('V3 reassessment follows the latest treatment and retry clears findings', async ({page}) => {
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  page.on('dialog', d => d.accept());
  await page.click('#arrive');
  await page.click('#contactNow');
  await skipOpeningVideo(page);
  const area = {primary:'face',monitor:'hand',lungs:'chest',als:'crew',oxygen:'bag',
    transport:'crew',history:'face',reassess:'contact',bronchodilator:'bag',wait:'crew'};
  for (const key of ['primary','monitor','lungs','als','oxygen','transport','history','reassess','bronchodilator','wait','wait','wait','reassess']) {
    await page.click('[data-area=' + area[key] + ']');
    await page.click('#action-' + key);
    if (key === 'transport') await loadAmbulance(page);
    if (key === 'oxygen') await prepare(page,'mask');
    if (key === 'bronchodilator') await prepare(page,'nebulizer');
    if (key === 'history') {
      await expect(page.locator('#askFriend')).toBeDisabled();
      await askSuggested(page,'medical');
      await askSuggested(page,'rescue');
      await page.click('#leaveTalk');
    }
    if (key === 'monitor') {
      await page.click('#attach');
      await page.click('#record');
    }
    if (key === 'lungs') {
      await page.click('#transcript');
      await page.click('#left');
      await expect(page.locator('#record')).toBeDisabled();
      await page.click('#right');
      await page.selectOption('#answer','Bilateral wheezing');
      await page.click('#record');
    }
  }
  await expect(page.locator('#finding')).toContainText('longer sentences');
  await expect(page.locator('#finding')).not.toContainText('SpO₂');
  await page.fill('#handoff','<b>Improving effort</b>');
  await finishAttempt(page);
  await expect(page.locator('#summary')).toContainText('9 of 9');
  await expect(page.locator('#gradeCount')).toContainText('11 of 12');
  await expect(page.locator('#note')).toHaveText('<b>Improving effort</b>');
  await expect(page.locator('#trend tr')).toHaveCount(15);
  await expect(page.locator('#therapyEntries')).toContainText('Nebulizer');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.click('#retry');
  await expect(page.locator('#arrive')).toBeVisible();
  await page.click('#arrive');
  await page.click('#contactNow');
  await expect(page.locator('#handoff')).toHaveValue('');
  await expect(page.locator('#clock')).toHaveText('+00:00');
  await page.click('[data-area=bag]');
  await expect(page.locator('#action-oxygen')).toBeEnabled();
});

test('radial pulse keeps the actual count hidden until debrief', async ({page}) => {
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await page.click('#contactNow');
  await skipOpeningVideo(page);
  await page.clock.install();
  await page.click('[data-area=hand]');
  await page.click('#action-radial');
  await page.click('#count');
  await expect(page.locator('#save')).toBeDisabled();
  await page.clock.fastForward(15500);
  await page.fill('#estimate','116');
  await expect(page.locator('#save')).toBeDisabled();await expect(page.locator('#pulseRhythmGroup button[aria-pressed=true]')).toHaveCount(0);await page.getByRole('button',{name:'Irregular',exact:true}).click();
  await page.click('#save');
  await expect(page.locator('#finding')).toContainText('116 bpm');await expect(page.locator('#finding')).toContainText('Irregular rhythm');await expect(page.locator('#chartLatest [data-finding-key=pulse]')).toContainText('Irregular rhythm');
  await expect(page.locator('#finding')).not.toContainText('120 bpm');
  page.once('dialog', d => d.accept());
  await finishAttempt(page);
  await expect(page.locator('#accuracy')).toContainText('Difference: 4 bpm');await expect(page.locator('#accuracy')).toContainText('Your rhythm finding: Irregular. Simulated rhythm: regular.');
});

test('manual cuff and capnography share one timeline, cancel leaves no result', async ({page}) => {
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await page.click('#contactNow');
  await skipOpeningVideo(page);
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  await page.click('[data-area=arm]');
  await page.click('#action-bp');
  await page.click('#pump');
  await page.click('#release');
  await page.click('#abandon');
  await expect(page.locator('#clock')).toHaveText('+00:00');
  await page.click('[data-area=arm]');
  await page.click('#action-bp');
  await page.click('#pump');
  await page.click('#release');
  await page.clock.fastForward(17000);
  await expect(page.locator('#record')).toBeDisabled();
  await page.clock.fastForward(28000);
  // Let the cuff render the final animation frame after the simulated time jump.
  await page.clock.runFor(100);
  await expect(page.locator('#record')).toBeEnabled();
  await page.fill('#sys','140');
  await page.fill('#dia','84');
  await page.click('#record');
  await expect(page.locator('#finding')).toContainText('140/84');
  await expect(page.locator('#clock')).toHaveText('+01:00');
  await page.click('[data-area=bag]');
  await page.click('#action-capno');
  await page.click('#attach');
  await expect(page.locator('#record')).toBeDisabled();
  await page.clock.fastForward(2000);
  await expect(page.locator('#display')).toContainText('EtCO₂');
  await page.selectOption('#answer','Sloping shark fin');
  await page.click('#record');
  await expect(page.locator('#clock')).toHaveText('+01:20');
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#accuracy')).toContainText('Simulated BP: 140/86');
  await expect(page.locator('#accuracy')).toContainText('Simulated shape: sloping shark fin');
  await expect(page.locator('#trend tr')).toHaveCount(3);
});

test('V3 patient regions and equipment share actions and never advance time on navigation', async ({page}) => {
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await page.click('#contactNow');
  await skipOpeningVideo(page);
  for (const [area,keys] of Object.entries({
    face:['primary','history','oxygen','capno','bodytemp'], hand:['radial','monitor','glucose'],
    arm:['radial','bp'], chest:['lungs','primary','bronchodilator','reassess'],
    contact:['primary','history','reassess'], crew:['als','transport','wait'],
    bag:['lungs','bp','monitor','capno','glucose','bodytemp','oxygen','bronchodilator']
  })) {
    const choice=page.locator('[data-area='+area+']');
    expect((await choice.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await choice.click();
    await expect(choice).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#controls button[id^=action-]:visible')).toHaveCount(keys.length);
    for (const key of keys) await expect(page.locator('#action-'+key)).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await expect(page.locator('#clock')).toHaveText('+00:00');
  await page.click('#action-oxygen');
  await prepare(page,'cannula');
  await page.click('[data-area=face]');
  await expect(page.locator('#action-oxygen')).toBeDisabled();
  await expect(page.locator('#notes li')).toHaveCount(2);
  await expect(page.locator('#clock')).toHaveText('+00:10');
});

test('V3 interview reveals one fact at a time and keeps witness replies distinct', async ({page}) => {
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await page.click('#contactNow');
  await page.click('#action-history');
  await expect(page.locator('#dialogue')).toBeEmpty();
  await page.click('#leaveTalk');
  await expect(page.locator('#clock')).toHaveText('+00:00');
  await page.click('#action-history');
  await page.fill('#question','Any medical problems?');
  await page.press('#question','Enter');
  await expect(page.locator('#dialogue')).toContainText('I have asthma');
  await expect(page.locator('#dialogue')).not.toContainText('times today');
  await page.click('#askFriend');
  await askSuggested(page,'rescue');
  await expect(page.locator('#dialogue')).toContainText('Friend: I saw her use');
  await page.click('#leaveTalk');
  await expect(page.locator('#clock')).toHaveText('+00:20');
  await page.click('#action-history');
  await expect(page.locator('#dialogue .friend')).toHaveCount(1);
  await page.fill('#question','What medications do you take?');
  await page.press('#question','Enter');
  await expect(page.locator('#dialogue')).toContainText('albuterol inhaler');
  await page.fill('#question','<b>unknown</b>');
  await page.press('#question','Enter');
  await expect(page.locator('#dialogue b')).toHaveCount(0);
  await expect(page.locator('#dialogue')).toContainText('Could you ask that another way?');
  await page.keyboard.press('Escape');
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#exchanges p')).toHaveCount(8);
  await expect(page.locator('#exchanges')).toContainText('<b>unknown</b>');
  await expect(page.locator('#missed')).toContainText('allergies');
  await expect(page.locator('#feedback')).toContainText('00:20 • History and prior inhaler use');
  await page.click('#retry');
  await page.click('#arrive');
  await page.click('#contactNow');
  await page.click('#action-history');
  await expect(page.locator('#dialogue')).toBeEmpty();
});

test('V3 severely distressed patient cannot supply history or earn credit',async ({page})=>{
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await page.click('#contactNow');
  await page.click('[data-area=crew]');
  for(let i=0;i<4;i++) await page.click('#action-wait');
  await page.click('[data-area=face]');
  await page.click('#action-history');
  await askSuggested(page,'medical');
  await askSuggested(page,'rescue');
  await expect(page.locator('#dialogue')).toContainText("can't... get air");
  await page.click('#leaveTalk');
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#feedback')).toContainText('Review • History and prior inhaler use');
});

test('partner obtains vitals during the interview and reports at the exact completion time', async ({page}) => {
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await page.click('#contactNow');
  await page.click('#manage');
  await page.click('#assign-monitor');
  await expect(page.locator('#clock')).toHaveText('+00:00');
  await page.click('#manage');
  await expect(page.locator('#orders')).toBeHidden();
  await page.click('#closeTeam');
  await page.click('[data-area=hand]');
  await expect(page.locator('#action-monitor')).toBeDisabled();
  await page.click('[data-area=face]');
  await page.click('#action-history');
  for (const topic of ['name','medical','onset']) await askSuggested(page,topic);
  await expect(page.locator('#partnerUpdate')).toContainText('5s left');
  await expect(page.locator('#partnerUpdate')).not.toContainText('SpO₂');
  await askSuggested(page,'rescue');
  await expect(page.locator('#partnerUpdate')).toContainText('00:35 • SpO₂ 89%');
  await page.click('#leaveTalk');
  await expect(page.locator('#clock')).toHaveText('+00:40');
  await expect(page.locator('#notes li').filter({hasText:'SpO₂'})).toHaveCount(1);
  await page.click('[data-area=hand]');
  await expect(page.locator('#action-monitor')).toBeEnabled();
  page.once('dialog', d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#feedback')).toContainText('00:35 • Partner • Baseline');
  await expect(page.locator('#partnerReport')).toContainText('BP 138/84');
  await expect(page.locator('#trend tr').nth(4)).toContainText('00:35');
  await expect(page.locator('#trend tr').last()).toContainText('00:40');
});

test('partner cancellation, oxygen, ALS, unfinished assignment and restart', async ({page}) => {
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await page.click('#contactNow');
  await page.click('[data-area=bag]');
  await page.click('#manage');
  await page.click('#assign-oxygen');
  await prepare(page,'mask',true);
  await expect(page.locator('#action-oxygen')).toBeDisabled();
  await page.click('#manage');
  await page.click('#cancelTask');
  await expect(page.locator('#action-oxygen')).toBeEnabled();
  await page.click('#manage');
  await page.click('#assign-oxygen');
  await prepare(page,'mask',true);
  await page.click('[data-area=crew]');
  await page.click('#action-wait');
  await expect(page.locator('#partnerStatus')).toContainText('00:15');
  await page.click('#manage');
  await expect(page.locator('#assign-oxygen')).toBeDisabled();
  await page.click('#assign-als');
  await expect(page.locator('#action-als')).toBeDisabled();
  await page.click('#manage');
  await page.click('#waitForTask');
  await expect(page.locator('#clock')).toHaveText('+01:10');
  await expect(page.locator('#action-als')).toBeDisabled();
  await page.click('#manage');
  await page.click('#assign-lungs');
  page.once('dialog', d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#partnerReport')).toContainText('Canceled at 00:00');
  await expect(page.locator('#partnerReport')).toContainText('Unfinished at handoff');
  await expect(page.locator('#therapyEntries')).toContainText('Partner • Oxygen • Non-rebreather mask');
  await expect(page.locator('#therapyEntries')).toContainText('No baseline SpO₂');
  await expect(page.locator('#therapyEntries')).toContainText('No repeat assessment recorded');
  await expect(page.locator('#feedback')).toContainText('Review • Lung assessment');
  await expect(page.locator('#trend tr').nth(2)).toContainText('92%');
  await page.click('#retry');
  await page.click('#arrive');
  await page.click('#contactNow');
  await expect(page.locator('#partnerStatus')).toHaveText('Available');
});

test('park inspection reveals clues progressively, preserves clock and records the cleared route', async ({page})=>{
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await expect(page.locator('#scene')).toBeHidden();
  await expect(page.locator('#survey')).not.toContainText(/albuterol/i);
  const pins=page.locator('[data-check]');
  await expect(pins).toHaveCount(6);
  for (const pin of await pins.all()) {
    const box=await pin.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x+box.width).toBeLessThanOrEqual(page.viewportSize().width);
  }
  const inspect = key=>page.click('[data-check='+key+']');
  await inspect('bench');
  await expect(page.locator('#surveyResult')).toContainText('backpack');
  await page.click('#followClue');
  await expect(page.locator('#surveyResult')).toContainText('rescue inhaler');
  await page.click('#followClue');
  await expect(page.locator('#surveyResult')).toContainText('albuterol');
  await inspect('bench');
  await page.click('#followClue');
  await page.click('#followClue');
  await expect(page.locator('#surveyClock')).toHaveText('+00:15');
  await inspect('environment');
  await expect(page.locator('#surveyResult')).toContainText('dusty');
  await inspect('witness');
  await page.click('#followClue');
  await expect(page.locator('#surveyResult')).toContainText('Friend:');
  await inspect('position');
  await inspect('ambulance_resources');
  await inspect('access_route');
  await page.click('#followClue');
  await expect(page.locator('#surveyResult')).toContainText('route is clear');
  await page.click('#contactNow');
  await expect(page.locator('#clock')).toHaveText('+00:50');
  await expect(page.locator('#notes li').filter({hasText:'albuterol'})).toHaveCount(1);
  await page.click('[data-area=crew]');
  await page.click('#action-transport');
  await loadAmbulance(page);
  await expect(page.locator('#returnPark')).toBeHidden();
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#approachTime')).toContainText('+00:50');
  await expect(page.locator('#surveyLog li')).toHaveCount(10);
  await expect(page.locator('#routeReview')).toContainText('cleared');
  await expect(page.locator('#feedback')).toContainText('Review • History');
  await page.click('#retry');
  await page.click('#arrive');
  await expect(page.locator('#surveyClock')).toHaveText('+00:00');
  await expect(page.locator('[data-seen]')).toHaveCount(0);
});

test('immediate patient contact allows later scene work while a partner is busy', async ({page})=>{
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await page.click('#contactNow');
  await page.click('#manage');
  await page.click('#assign-als');
  await page.click('#returnPark');
  await page.click('[data-check=position]');
  await page.click('[data-check=environment]');
  await page.click('#contactNow');
  await expect(page.locator('#clock')).toHaveText('+00:10');
  await expect(page.locator('#partnerStatus')).toContainText('Dispatch confirms');
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#approachTime')).toContainText('+00:00');
  await expect(page.locator('#routeReview')).toContainText('not checked');
});

test('arrival photo reflects cleared path and markers remain usable without labels', async ({page})=>{
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  const photo=page.locator('#parkPhoto');
  await expect(photo).toHaveAttribute('src','park-arrival.webp');
  await photo.evaluate(img=>img.decode());
  await page.click('#toggleLabels');
  await expect(page.locator('#toggleLabels')).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('#surveyClock')).toHaveText('+00:00');
  const path=page.getByRole('button',{name:'Path',exact:true});
  await path.click();
  await page.click('#followClue');
  await expect(photo).toHaveAttribute('src','park-clear.webp');
  await photo.evaluate(img=>img.decode());
  await page.click('#contactNow');
  await page.click('#returnPark');
  await expect(photo).toHaveAttribute('src','park-clear.webp');
  await path.click();
  await expect(page.locator('#surveyResult')).toContainText('route is clear');
  await expect(page.locator('#surveyClock')).toHaveText('+00:10');
});

test('arrival scene has usable controls if photos fail', async ({page})=>{
  await clearSiteStorage(page);
  await page.route('**/park-*.webp',route=>route.abort());
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await expect(page.locator('#toggleLabels')).toBeHidden();
  await expect(page.locator('#park button:visible')).toHaveCount(6);
  await page.click('[data-check=bench]');
  await expect(page.locator('#surveyResult')).toContainText('backpack');
  await page.click('#contactNow');
  await expect(page.locator('#scene')).toBeVisible();
});

test('optional scene audio follows location, pauses for exams and reads only scripted replies',async ({page})=>{
  await clearSiteStorage(page);
  await page.addInitScript(()=>{
    window.spoken=[];
    window.playing=new Set();
    window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
    Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>[], speak:u=>window.spoken.push(u.text), cancel:()=>window.spoken.push('cancel')
    }});
    const start=AudioBufferSourceNode.prototype.start;
    const stop=AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.loop)window.playing.add(this);
      return start.apply(this,args);
    };
    AudioBufferSourceNode.prototype.stop=function(...args){
      window.playing.delete(this);
      return stop.apply(this,args);
    };
  });
  await page.goto('/patient-simulator-v3/?mode=learning');
  const loops=()=>page.evaluate(()=>window.playing.size);
  await expect(page.locator('#sceneSound')).toHaveAttribute('aria-pressed','false');
  expect(await loops()).toBe(0);
  await page.click('#playDispatch');
  expect(await page.evaluate(()=>spoken[0])).toContain('Medic 2');
  await page.click('#arrive');
  await expect.poll(loops).toBe(1);
  await page.click('#contactNow');
  await expect.poll(loops).toBe(2);
  await page.click('#action-history');
  await page.fill('#question','Any medical conditions?');
  await page.press('#question','Enter');
  await expect.poll(()=>page.evaluate(()=>spoken.at(-1))).toBe('I have asthma.');
  await page.locator('#talkExtras').evaluate(el=>el.open=true);await page.click('#repeatVoice');
  expect(await page.evaluate(()=>spoken.filter(t=>t==='I have asthma.').length)).toBe(2);
  expect(await page.evaluate(()=>spoken.join(' '))).not.toContain('Any medical conditions?');
  await page.click('#leaveTalk');
  await expect(page.locator('#clock')).toHaveText('+00:10');
  await page.click('[data-area=chest]');
  await page.click('#action-lungs');
  await expect.poll(loops).toBe(0);
  await page.click('#abandon');
  await expect.poll(loops).toBe(2);
  await page.click('[data-area=crew]');
  await page.click('#action-transport');
  await loadAmbulance(page);
  await expect.poll(loops).toBe(1);
  await page.click('#sceneSound');
  await expect.poll(loops).toBe(0);
  await page.click('#sceneSound');
  await expect.poll(loops).toBe(1);
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect.poll(loops).toBe(0);
  await expect(page.locator('#soundBar')).toBeHidden();
});

test('dispatch and interviews work without a speech reader',async ({page})=>{
  await clearSiteStorage(page);
  await page.addInitScript(()=>Object.defineProperty(window,'speechSynthesis',{value:undefined}));
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#playDispatch');
  await expect(page.locator('#audioStatus')).toContainText('Voice unavailable');
  await page.click('#arrive');
  await page.click('#contactNow');
  await page.click('#action-history');
  await askSuggested(page,'medical');
  await expect(page.locator('#dialogue')).toContainText('I have asthma.');
  await page.locator('#talkExtras').evaluate(el=>el.open=true);await page.click('#voiceControls [data-sound]');
  await page.click('#leaveTalk');
  await expect(page.locator('#sceneSound')).toHaveAttribute('aria-pressed','false');
});

async function prepare(page,device,partner=false) {
  const product = {nebulizer:'vial',spacer:'inhaler'}[device];
  if (product) await page.check('input[value='+product+']');
  await page.check('input[value='+device+']');
  await page.click('#nextTherapy');
  if (partner) {await page.check('input[value=brief]');await page.click('#nextTherapy');}
  else {
    await expect(page.locator('#nextTherapy')).toBeDisabled();
    await page.click('#prepareDevice');
    await page.click('#prepareDevice');
  }
  if (product) await page.check('input[value=verify]');
  await page.check('#therapySettingsUnknown');await page.check('input[value=order]');
  await page.click('#nextTherapy');
  await expect(page.locator('#therapy')).toBeHidden();
}

test('device mismatch and cancel cannot administer medication; repeat assessment reaches report', async ({page})=>{
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await page.click('#contactNow');
  await page.click('[data-area=bag]');
  await page.click('#action-bronchodilator');
  await page.check('input[value=vial]');
  await page.check('input[value=spacer]');
  await page.click('#nextTherapy');
  await expect(page.locator('#prepError')).toContainText('do not match');
  await page.check('input[value=inhaler]');
  await page.click('#nextTherapy');
  await page.click('#prepareDevice');
  await page.click('#prepareDevice');
  await page.click('#nextTherapy');
  await expect(page.locator('#therapy')).toBeVisible();
  await page.click('#cancelTherapy');
  await expect(page.locator('#clock')).toHaveText('+00:00');
  await expect(page.locator('#responsePanel')).toBeHidden();
  await page.click('#action-bronchodilator');
  await prepare(page,'spacer');
  await expect(page.locator('#clock')).toHaveText('+00:20');
  await expect(page.locator('#action-bronchodilator')).toBeDisabled();
  await expect(page.locator('#responsePanel')).toContainText('pending');
  await page.click('[data-area=contact]');
  await page.click('#action-reassess');
  await expect(page.locator('#responsePanel')).toContainText('No baseline SpO₂');
  await page.selectOption('#evaluateResponse','Mixed or unclear');
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#therapyEntries')).toContainText('Mixed or unclear');
  await expect(page.locator('#therapyEntries')).toContainText('spacer');
});

async function observeMinutes(page,n) {
  await page.click('[data-area=crew]');
  for (let i=0;i<n;i++) await page.click('#action-wait');
}

test('declining effort interrupts care at arrest and resets on retry', async ({page})=>{
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await page.click('#contactNow');
  await observeMinutes(page,6);
  await expect(page.locator('#finding')).toContainText('Drowsy');
  await expect(page.locator('#watch')).toBeHidden();
  await page.click('[data-area=face]');
  await page.click('#action-history');
  await askSuggested(page,'medical');
  await expect(page.locator('#dialogue')).toContainText('No verbal response');
  await page.click('#leaveTalk');
  await observeMinutes(page,1);
  await page.click('[data-area=contact]');
  await page.click('#action-reassess');
  await expect(page.locator('#finding')).toContainText('Very shallow');
  await expect(page.locator('#finding')).not.toContainText('RR');
  await page.click('[data-area=bag]');
  await expect(page.locator('#action-bronchodilator')).toBeDisabled();
  // A long disabled-treatment explanation must stay within its equipment tile;
  // horizontal overflow can expand the phone's layout viewport, putting the fixed
  // navigation below the visible viewport exactly when escalation is needed.
  await expect(page.locator('#action-bronchodilator small')).toContainText('Unable to participate');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
  await expect(page.locator('#workspaceDock [data-workspace=home]')).toBeInViewport({ratio:0.9});
  await page.click('#backToPatient');
  await expect(page.locator('#crewResources')).toBeVisible();
  await expect(page.locator('#homeALS')).toBeVisible();
  await observeMinutes(page,2);
  await expect(page.locator('#clock')).toHaveText('+09:00');
  await expect(page.locator('#careView')).toBeHidden();
  await expect(page.locator('#stopCue')).toBeVisible();
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#courseLog')).toContainText('Exhaustion');
  await expect(page.locator('#courseLog')).toContainText('Respiratory failure');
  await expect(page.locator('#courseLog')).toContainText('Respiratory arrest');
  await expect(page.locator('#trend tr').last().locator('td').nth(2)).toHaveText('0');
  await page.click('#retry');
  await page.click('#arrive');
  await page.click('#contactNow');
  await expect(page.locator('#stopCue')).toBeHidden();
  await expect(page.locator('#clock')).toHaveText('+00:00');
});

test('delayed treatment leaves fatigue at first, then restores conversation and air entry', async ({page})=>{
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await page.click('#contactNow');
  await observeMinutes(page,5);
  await page.click('[data-area=bag]');
  await page.click('#action-bronchodilator');
  await prepare(page,'nebulizer');
  await observeMinutes(page,1);
  await expect(page.locator('#appearance')).toContainText('Drowsy');
  await observeMinutes(page,3);
  await expect(page.locator('#watch')).toBeVisible();
  await page.click('[data-area=contact]');
  await page.click('#action-reassess');
  await expect(page.locator('#finding')).toContainText('longer sentences');
  await expect(page.locator('#finding')).not.toContainText('SpO₂');
  await expect(page.locator('#finding')).toContainText('longer sentences');
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#courseLog')).toContainText('Improving');
  await expect(page.locator('#courseLog')).not.toContainText('Respiratory arrest');
});

test('oxygen alone does not prevent failure and a completed partner report survives takeover', async ({page})=>{
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await page.click('#contactNow');
  await page.click('[data-area=bag]');
  await page.click('#action-oxygen');
  await prepare(page,'mask');
  await observeMinutes(page,8);
  await expect(page.locator('#appearance')).toContainText('Very shallow');
  await page.click('#manage');
  await page.click('#assign-monitor');
  await page.click('#action-wait');
  await expect(page.locator('#stopCue')).toBeVisible();
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#partnerReport')).toContainText('08:45');
  await expect(page.locator('#trend tr').nth(-2)).toContainText('Partner');
  await expect(page.locator('#trend tr').last()).toContainText('09:00');
  await expect(page.locator('#courseLog')).toContainText('Respiratory arrest');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

async function bvmCase(page,minutes) {
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await page.click('#contactNow');
  await observeMinutes(page,minutes);
}
async function cycleBag(page) {
  await page.click('#squeeze');
  await page.click('#releaseBag');
}

test('BVM after apnea requires pulse check, positioning, seal, exhalation and reassessment',async({page})=>{
  await bvmCase(page,9);
  await page.click('#rescueBvm');
  await expect(page.locator('#squeeze')).toBeDisabled();
  await page.click('#bvmCheck');
  await expect(page.locator('#bvmState')).toContainText('No spontaneous');
  await cycleBag(page);
  await expect(page.locator('#bvmFeedback')).toContainText('Reposition');
  await page.click('#bvmAir');
  await cycleBag(page);
  await expect(page.locator('#bvmFeedback')).toContainText('Air leak');
  await page.click('#bvmSeal');
  await page.click('#bvmOxygen');
  await page.click('#bvmAls');
  await page.click('#squeeze');
  await expect(page.locator('#bvmVisual')).toHaveClass('squeeze rise');
  await expect(page.locator('#finish')).toBeDisabled();
  await page.click('#squeeze');
  await expect(page.locator('#bvmFeedback')).toContainText('Too soon');
  await page.click('#releaseBag');
  await page.click('#bvmRecheck');
  await expect(page.locator('#bvmResult')).toContainText('No spontaneous breathing');
  await expect(page.locator('#bvmResult')).not.toContainText('SpO₂');
  await page.click('#bvmProbe');
  const initial = await page.locator('#bvmResult').innerText();
  await cycleBag(page);
  await page.click('#bvmRecheck');
  await page.click('#bvmProbe');
  const sat = text=>Number(text.match(/(\d+)%/)[1]);
  expect(sat(await page.locator('#bvmResult').innerText())).toBeGreaterThan(sat(initial));
  await expect(page.locator('#clock')).toHaveText('+09:24');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#bvmTotals')).toContainText('2 effective breaths in 4 attempts');
  await expect(page.locator('#bvmTotals')).toContainText('Early squeezes blocked • 1');
  await expect(page.locator('#response')).toContainText('support is still needed');
  await expect(page.locator('#breakdown')).toContainText('Ventilation1 / 1');
  await expect(page.locator('#bvmLog')).toContainText('Air leak');
  await expect(page.locator('#courseLog')).toContainText('Assisted ventilation');
  await page.click('#retry');
  await page.click('#arrive');
  await page.click('#contactNow');
  await expect(page.locator('#assistBvm')).toBeHidden();
  await expect(page.locator('#bvm')).toBeHidden();
});

test('BVM before arrest preserves breathing, cancels partner work only on commitment and prompts pulse check',async({page})=>{
  await bvmCase(page,8);
  await page.click('#manage');
  await page.click('#assign-monitor');
  await page.click('#assistBvm');
  await page.click('#bvmAir');
  await page.click('#bvmBack');
  await expect(page.locator('#clock')).toHaveText('+08:00');
  await page.click('#assistBvm');
  await expect(page.locator('#bvmAir')).toBeEnabled();
  await page.click('#bvmCheck');
  await page.click('#bvmAir');
  await page.click('#bvmSeal');
  for(let i=0;i<20;i++) await cycleBag(page);
  await expect(page.locator('#squeeze')).toBeDisabled();
  await expect(page.locator('#bvmFeedback')).toContainText('Pulse recheck due');
  await page.click('#bvmRecheck');
  await expect(page.locator('#squeeze')).toBeEnabled();
  await expect(page.locator('#bvmResult')).toContainText('Spontaneous effort remains inadequate');
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#partnerReport')).toContainText('Canceled at 08:00');
  await expect(page.locator('#courseLog')).not.toContainText('Respiratory arrest');
});

test('body map reveals only performed exams and records changing findings',async({page})=>{
  await bvmCase(page,0);
  await page.click('#openExam');
  await expect(page.locator('#physical')).not.toContainText('midline');
  for(const [region,action,finding] of [
    ['head','eyeLeft','Your pupil finding'],['head','airway','No visible foreign body'],
    ['neck','trachea','midline'],['neck','veins','No visible jugular'],
    ['chest','effort','Intercostal'],['abdomen','quadrant0','soft'],
    ['limbs','edema','No swelling'],['skin','temperature','warm']
  ]) {
    await page.click('[data-zone='+region+']');
    await page.click('[data-exam='+action+']');
    if(action==='eyeLeft'){await page.click('#pupilLight');await page.click('#pupilLight');await page.getByRole('button',{name:'Both pupils constrict',exact:true}).click();await page.click('#saveExam');}
    await expect(page.locator('#examFinding')).toContainText(finding);
    await page.click('#allRegions');
  }
  await page.click('#examClose');
  await expect(page.locator('#clock')).toHaveText('+00:40');
  await observeMinutes(page,5);
  await page.click('#openExam');
  await page.click('[data-zone=skin]');
  await page.click('[data-exam=temperature]');
  await expect(page.locator('#examFinding')).toContainText('cool');
  await page.click('#examClose');
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#examLog li')).toHaveCount(9);
  await expect(page.locator('#examLog')).toContainText('warm');
  await expect(page.locator('#examLog')).toContainText('cool');
});

test('timed count and capillary refill require observation and save only student findings',async({page})=>{
  await bvmCase(page,0);
  await page.clock.install({time:new Date('2026-01-01T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  await page.click('#openExam');
  await page.click('[data-zone=chest]');
  await page.click('[data-exam=respirations]');
  await page.click('#startExam');
  await page.clock.fastForward(10000);
  await expect(page.locator('#examAnswer')).toHaveCount(0);
  await expect(page.locator('#respVideo')).toBeVisible();
  await expect(page.locator('#examTask')).not.toContainText(/Rise|Fall|33\/min/);
  await page.click('#allRegions');
  await expect(page.locator('#clock')).toHaveText('+00:00');
  for(const [zone,id,time] of [['chest','respirations',30000],['limbs','refill',6500]]) {
    await page.click('[data-zone='+zone+']');
    await page.click('[data-exam='+id+']');
    await page.click('#startExam');
    await page.clock.fastForward(time);
    await page.clock.runFor(100);
    await expect(page.locator('#saveExam')).toBeDisabled();
    if(id==='refill') await page.selectOption('#examAnswer','Under 2 seconds');
    else {
      await page.fill('#examAnswer','28');
      await expect(page.locator('#saveExam')).toBeDisabled();
      await page.selectOption('#respRhythm','Regular');
      await page.selectOption('#respEffort','Labored');
    }
    await page.click('#saveExam');
    await expect(page.locator('#examFinding')).not.toContainText('Simulated');
    await page.click('#allRegions');
  }
  await page.click('#examClose');
  await expect(page.locator('#clock')).toHaveText('+00:40');
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#examLog')).toContainText('28/min • Regular • Labored');
  await expect(page.locator('#examLog')).toContainText('Simulated RR 33/min');
  await expect(page.locator('#examLog')).toContainText('1.4 seconds');
});

test('primary surveys keep numbers and auscultation hidden until the student performs an exam',async({page})=>{
  await bvmCase(page,0);
  await page.click('[data-area=contact]');
  for(const key of ['primary','reassess']) {
    await page.click('#action-'+key);
    await expect(page.locator('#finding')).not.toContainText(/SpO₂|RR |wheez|\/min|mmHg/i);
  }
  await page.click('#openExam');
  await page.click('[data-site=chest]');
  await page.click('[data-exam=lungs]');
  await expect(page.locator('#physical')).toBeVisible();
  await expect(page.locator('#instrument')).toBeVisible();
  await page.click('#transcript');
  await page.click('#left');
  await page.click('#right');
  await page.selectOption('#answer','Bilateral wheezing');
  await page.click('#record');
  await expect(page.locator('#finding')).toContainText('Your lung finding: Bilateral wheezing');
  await expect(page.locator('#clock')).toHaveText('+01:00');
  await expect(page.locator('#regionTitle')).toHaveText('Chest');
  await page.click('#allRegions');
  await page.click('[data-site=head]');
  await page.click('[data-exam=eyeRight]');
  await expect(page.locator('#penlight span')).toHaveCount(2);
  await expect(page.locator('#penlight .lit')).toHaveCount(0);
  await page.click('#pupilLight');
  await expect(page.locator('#penlight .lit')).toHaveCount(1);
  await page.click('#examClose');
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#feedback')).toContainText('Review • Baseline pulse');
  await expect(page.locator('#feedback')).toContainText('01:00 • Lung assessment');
});

test('chest footage failure falls back to countable movement and never loops through arrest',async({page})=>{
  await bvmCase(page,0);
  let loads=0;await page.route('**/breathing/arrival.webp*',route=>{loads++;return loads===1?route.abort():route.continue();});
  await page.click('#openExam');
  await page.click('[data-zone=chest]');
  await page.click('[data-exam=respirations]');
  await expect(page.locator('#respClock')).toHaveText('00:00 / 00:30');
  await expect(page.locator('#respVisualMode')).toContainText('footage unavailable');
  expect(loads).toBeGreaterThanOrEqual(1);
  await expect(page.locator('#respVideo')).toBeVisible();
  expect(await page.locator('#physical').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await page.click('#examClose');
  await expect(page.locator('#clock')).toHaveText('+00:00');
  await observeMinutes(page,8);
  await page.click('[data-area=contact]');
  await page.click('#action-reassess');
  await page.clock.install({time:new Date('2026-01-01T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  await page.click('#openExam');
  await page.click('[data-zone=chest]');
  await page.click('[data-exam=respirations]');
  await page.click('#startExam');
  await page.clock.fastForward(30000);
  await page.clock.runFor(100);
  await expect(page.locator('#physical')).toBeHidden();
  await expect(page.locator('#stopCue')).toBeVisible();
  await expect(page.locator('#clock')).toHaveText('+09:00');
});

test('calibrated patient footage has one cycle per simulated breath at slow and rapid rates',async({page})=>{
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  const counts=await page.evaluate(async()=>{
    const result=[];
    for(const [name,peak,rates] of [
      ['arrival',17,[2,5,10,26,33]],['improved',13,[22,24]],['worsening',21,[36,40]]
    ]) {
      const sheet=new Image();
      sheet.src='breathing/'+name+'.webp';
      await sheet.decode();
      if(sheet.naturalWidth!==2160 || sheet.naturalHeight!==1440) throw Error(name);
      for (const rr of rates) {
        let count=0,prior=0;
        for(let t=0;t<60000;t+=20) {
          const frame=breathFrame(t,rr,rr<=10);
          if(prior<peak && frame>=peak) count++;
          prior=frame;
        }
        result.push([rr,count]);
      }
    }
    return result;
  });
  for(const [rate,count] of counts) expect(count).toBe(rate);
});

for (const inTransit of [false,true]) test((inTransit?'Ambulance ':'Park ')+'the six patient photo pins open the corresponding exams without advancing time',async({page})=>{
  await bvmCase(page,0);
  if(inTransit){
    await page.click('#action-transport');
    await loadAmbulance(page);
    await expect(page.locator('#appearance')).toContainText('Reclined');
    for(const area of ['face','arm','chest','hand']){
      const target=page.locator('[data-area='+area+']');
      await target.click();
      await expect(target).toHaveAttribute('aria-pressed','true');
    }
  }
  await page.click('#openExam');
  await expect(page.locator('#examPatient')).toBeVisible();
  await page.locator('#examPatient').evaluate(img=>img.decode());
  const pins=page.locator('#anatomy circle');
  await expect(pins).toHaveCount(6);
  for(const [index,region] of ['Head','Neck','Chest','Abdomen','Skin','Extremities'].entries()){
    await page.locator('#anatomy').scrollIntoViewIfNeeded();
    const box=await pins.nth(index).boundingBox();
    const x=box.x+box.width/2, y=box.y+box.height/2;
    const site=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.dataset.site,[x,y]);
    expect(site).toBe(region==='Extremities'?'limbs':region.toLowerCase());
    await page.mouse.click(x,y);
    await expect(page.locator('#regionTitle')).toHaveText(region);
    await page.click('#allRegions');
  }
  await expect(page.locator('#clock')).toHaveText(inTransit?'+00:20':'+00:00');
  expect(await page.locator('#physical').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
});

test('physical exam labels remain usable without the patient photo',async({page})=>{
  await page.route('**/exam-patient.webp',route=>route.abort());
  await bvmCase(page,0);
  await page.click('#openExam');
  await expect(page.locator('#anatomy')).toHaveClass('fallback');
  await expect(page.locator('#anatomy button:visible')).toHaveCount(6);
  await page.click('[data-zone=neck]');
  await page.click('[data-exam=trachea]');
  await expect(page.locator('#examFinding')).toContainText('midline');
});

async function skipOpeningVideo(page) {
  // A browser without an MP4 decoder may already have returned to the exam.
  await page.evaluate(()=>{
    if (document.getElementById('regions').hidden) document.getElementById('watch').click();
  });
}

test('approach starts one inline video, supports skip and replay, and keeps the clock paused',async({page})=>{
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');
  await page.click('[data-check=environment]');
  await expect(page.locator('#surveyClock')).toHaveText('+00:05');
  await page.evaluate(()=>{
    window.introStarts=0;
    document.getElementById('clip').addEventListener('play',()=>window.introStarts++);
  });
  await page.click('#contactNow');
  const video=page.locator('#clip');
  await expect(video).toHaveJSProperty('muted',true);
  await expect(video).toHaveJSProperty('playsInline',true);
  await expect(video).toHaveAttribute('src',/asthma-arrival\.(mp4|webm)/);
  await expect.poll(()=>video.evaluate(v=>!v.paused && v.currentTime>0)).toBe(true);
  await expect(page.locator('#regions [data-area=face]')).toBeHidden();
  await expect(page.locator('#watch')).toHaveText('Skip video');
  await page.click('#watch');
  await expect(page.locator('#regions [data-area=face]')).toBeVisible();
  await expect(video).toHaveJSProperty('paused',true);
  await page.click('#returnPark');
  await page.click('#contactNow');
  await expect(page.locator('#regions [data-area=face]')).toBeVisible();
  expect(await page.evaluate(()=>window.introStarts)).toBe(1);
  await page.click('#watch');
  await expect.poll(()=>video.evaluate(v=>!v.paused && v.currentTime>0)).toBe(true);
  await video.evaluate(v=>{v.playbackRate=3;});
  await expect(page.locator('#regions [data-area=face]')).toBeVisible();
  await expect(page.locator('#watch')).toContainText('Watch patient');
  await expect(page.locator('#clock')).toHaveText('+00:05');
  await expect(page.locator('#clip')).toHaveCount(1);
});

test('patient video retries a transient start failure and permits manual recovery without resetting the call',async({page})=>{
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.evaluate(()=>{
    const v=document.getElementById('clip');window.videoAttempts=0;window.failVideo=true;
    v.play=()=>{window.videoAttempts++;return window.failVideo?Promise.reject(new DOMException('transient network error','NetworkError')):Promise.resolve();};
  });
  await page.click('#arrive');await page.click('#contactNow');
  await expect.poll(()=>page.evaluate(()=>window.videoAttempts)).toBe(2);
  await expect(page.locator('#regions [data-area=face]')).toBeVisible();
  await expect(page.locator('#watch')).toBeEnabled();
  await expect(page.locator('#watch')).toContainText('Retry video');
  await page.evaluate(()=>{window.failVideo=false;});
  await page.click('#watch');
  await expect.poll(()=>page.evaluate(()=>window.videoAttempts)).toBeGreaterThanOrEqual(3);
  await expect(page.locator('#regions [data-area=face]')).toBeHidden();
  await page.click('#watch');
  await expect(page.locator('#regions [data-area=face]')).toBeVisible();
  await expect(page.locator('#clock')).toHaveText('+00:00');
  await expect(page.locator('#clip')).toHaveCount(1);
});

test('chest footage failure leaves countable simulated movement without charging canceled time',async({page})=>{
  await bvmCase(page,0);
  await page.route('**/breathing/arrival.webp*',route=>route.abort());
  await page.click('#openExam');await page.click('[data-zone=chest]');await page.click('[data-exam=respirations]');
  await expect(page.locator('#respVisualMode')).toContainText('Animated chest view');
  await expect(page.locator('#startExam')).toHaveText('Start counting');
  await expect(page.locator('#respClock')).toHaveText('00:00 / 00:30');
  await expect(page.locator('#respVideo')).toBeVisible();
  const initial=await page.locator('#respVideo').evaluate(c=>c.toDataURL());
  await page.click('#startExam');
  await expect.poll(()=>page.locator('#respVideo').evaluate(c=>c.toDataURL())).not.toBe(initial);
  await page.click('#examClose');
  await expect(page.locator('#clock')).toHaveText('+00:00');
});

test('a stalled opening video retries once then returns control with clock unchanged',async({page})=>{
  await clearSiteStorage(page);await page.goto('/patient-simulator-v3/?mode=learning');
  await page.evaluate(()=>{const v=document.getElementById('clip');window.stalledAttempts=0;v.play=()=>{window.stalledAttempts++;return new Promise(()=>{});};});
  await page.clock.install();
  await page.click('#arrive');await page.click('#contactNow');
  await page.clock.fastForward(6100);
  await expect.poll(()=>page.evaluate(()=>window.stalledAttempts)).toBe(2);
  await page.clock.fastForward(6100);
  await expect(page.locator('#regions [data-area=face]')).toBeVisible();
  await expect(page.locator('#watch')).toContainText('Retry video');
  await expect(page.locator('#clock')).toHaveText('+00:00');
});

test('browser refusing the opening clip leaves the patient available immediately',async({page})=>{
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await page.evaluate(()=>{
    document.getElementById('clip').play = ()=>Promise.reject(new DOMException('blocked','NotAllowedError'));
  });
  await page.click('#arrive');
  await page.click('#contactNow');
  await expect(page.locator('#regions [data-area=face]')).toBeVisible();
  await expect(page.locator('#watch')).toBeEnabled();
  await page.click('[data-area=face]');
  await expect(page.locator('#action-history')).toBeVisible();
  await expect(page.locator('#clock')).toHaveText('+00:00');
});

async function loadAmbulance(page,crew='crew') {
  await page.check('#transferForm input[value='+crew+']');
  await page.check('#secureCot');
  await page.click('#depart');
  await expect(page.locator('#trip')).toBeVisible();
}

test('transport preserves care, requires a manual exam and records a simulated radio and ED handoff',async({page})=>{
  await bvmCase(page,0);
  await page.click('#action-transport');
  await page.click('#depart');
  await expect(page.locator('#transfer')).toBeVisible();
  await page.click('#cancelMove');
  await expect(page.locator('#clock')).toHaveText('+00:00');
  await page.click('[data-area=bag]');
  await page.click('#action-bronchodilator');
  await prepare(page,'nebulizer');
  await page.click('#manage');
  await page.click('#assign-monitor');
  await page.click('[data-area=crew]');
  await page.click('#action-transport');
  await loadAmbulance(page);
  await expect(page.locator('#clock')).toHaveText('+00:40');
  await expect(page.locator('#eta')).toHaveText('ETA 04:00');
  await expect(page.locator('#clip')).toBeHidden();
  await expect(page.locator('#watch')).toBeHidden();
  await expect(page.locator('#trip')).not.toContainText('SpO₂');
  await page.click('#openExam');
  await expect(page.locator('#examPatient')).toHaveAttribute('src','ambulance.webp');
  await page.click('[data-zone=neck]');
  await page.click('[data-exam=trachea]');
  await page.click('#examClose');
  await expect(page.locator('#eta')).toHaveText('ETA 03:55');
  await page.click('[data-area=chest]');
  await expect(page.locator('#action-bronchodilator')).toBeDisabled();
  await page.click('#action-reassess');
  await expect(page.locator('#partnerStatus')).toContainText('00:55');
  await page.click('#openRadio');
  await page.fill('#concern','<b>Difficulty breathing</b>');
  await page.fill('#observed','Increased effort');
  await page.fill('#careGiven','Nebulizer started');
  await page.click('#radioForm .primary');
  await expect(page.locator('#tripStatus')).toContainText('acknowledged 01:15');
  const photo = page.locator('#handoffPhoto');
  await expect(photo).toBeHidden();
  for(let n=0;n<7;n++) await page.click('#ride');
  await expect(page.locator('#eta')).toHaveText('Arrived 04:40');
  await expect(page.locator('#ride')).toBeHidden();
  await expect(page.locator('#appearance')).toContainText('longer sentences');
  await expect(page.locator('#dockPhase')).toHaveText('At hospital');
  await expect(page.locator('[data-workspace=transport]')).toContainText('Handoff');
  await page.click('[data-workspace=transport]');
  await expect(page.locator('#handoff')).toBeFocused();
  await page.click('#toHandoff');
  await expect(page.locator('#handoff')).toBeFocused();
  await photo.evaluate(img=>img.decode());
  await expect(photo).toBeInViewport({ratio:0.9});
  await expect(page.locator('#handoff')).toBeInViewport();
  if(page.viewportSize().width>=1100){
    const chart=await page.locator('#fieldChart').boundingBox(),box=await page.locator('#handoff').boundingBox(),image=await photo.boundingBox(),dock=await page.locator('#workspaceDock').boundingBox();
    expect(box.x+box.width).toBeLessThanOrEqual(chart.x+1);
    expect(image.x+image.width).toBeLessThanOrEqual(chart.x+1);
    expect(chart.y).toBeGreaterThanOrEqual(dock.y+dock.height-1);
    expect(await page.locator('#handoff').evaluate(e=>{const r=e.getBoundingClientRect();return document.elementFromPoint(r.right-12,r.top+r.height/2)===e;})).toBe(true);
  }
  await page.fill('#handoff','Effort improved after treatment');
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#tripSummary')).toContainText('Care transferred 04:40');
  await expect(page.locator('#tripSummary')).toContainText('Reassessed in transit');
  await expect(page.locator('#radioLog')).toContainText('<b>Difficulty breathing</b>');
  await expect(page.locator('#radioLog b')).toHaveCount(0);
  await expect(page.locator('#note')).toContainText('Effort improved');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.click('#retry');
  await page.click('#arrive');
  await page.click('#contactNow');
  await expect(page.locator('#trip')).toBeHidden();
  await expect(photo).toBeHidden();
  await expect(page.locator('#clip')).toBeVisible();
});

test('arrest during transfer interrupts departure and the extra crew can load during assisted ventilation',async({page})=>{
  await bvmCase(page,8);
  await page.click('[data-area=contact]');
  await page.click('#action-reassess');
  await page.click('[data-area=crew]');
  await page.click('#action-transport');
  await page.check('#transferForm input[value=extra]');
  await page.check('#secureCot');
  await page.click('#depart');
  await expect(page.locator('#stopCue')).toBeVisible();
  await expect(page.locator('#trip')).toBeHidden();
  await page.click('#rescueBvm');
  await page.click('#bvmCheck');
  await page.click('#bvmAir');
  await page.click('#bvmSeal');
  await cycleBag(page);
  await page.click('#bvmMove');
  for(let n=0;n<5;n++) await cycleBag(page);
  await expect(page.locator('#eta')).toHaveText('ETA 04:00');
  await expect(page.locator('#ride')).toBeHidden();
  await cycleBag(page);
  await expect(page.locator('#eta')).toHaveText('ETA 03:54');
  await page.click('#bvmRecheck');
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#tripSummary')).toContainText('ended before arrival');
  await expect(page.locator('#tripSummary')).toContainText('Reassessed in transit');
});

test('deterioration during travel keeps the same trip through ventilation and hospital arrival',async({page})=>{
  await bvmCase(page,6);
  await page.click('#action-transport');
  await loadAmbulance(page,'extra');
  await expect(page.locator('#clock')).toHaveText('+06:50');
  await page.click('#ride');
  await expect(page.locator('#assistBvm')).toBeVisible();
  await expect(page.locator('#eta')).toHaveText('ETA 03:30');
  await page.click('#assistBvm');
  await expect(page.locator('#ride')).toBeHidden();
  await page.click('#bvmBack');
  await expect(page.locator('#ride')).toBeVisible();
  await expect(page.locator('#returnPark')).toBeHidden();
  await page.click('[data-area=crew]');
  await page.click('#action-wait');
  await page.click('#action-wait');
  await expect(page.locator('#stopCue')).toBeVisible();
  await expect(page.locator('#eta')).toHaveText('ETA 01:50');
  await expect(page.locator('#ride')).toBeHidden();
  await page.click('#rescueBvm');
  await page.click('#bvmCheck');
  await page.click('#bvmAir');
  await page.click('#bvmSeal');
  for(let i=0;i<19;i++) await cycleBag(page);
  await expect(page.locator('#eta')).toHaveText('Arrived 10:50');
  await expect(page.locator('#clock')).toHaveText('+10:54');
  await expect(page.locator('#openRadio')).toBeHidden();
  await expect(page.locator('#bvmMove')).toBeHidden();
  await page.click('#toHandoff');
  await page.fill('#handoff','Ventilation support ongoing.');
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#tripSummary')).toContainText('Arrived 10:50. Care transferred 10:54.');
  await expect(page.locator('#tripSummary')).toContainText('No radio report');
  await expect(page.locator('#bvmTotals')).toContainText('19 effective');
});

async function checkPose(page,name,id='#patientStill'){
  const photo=page.locator(id);
  await expect(photo).toHaveAttribute('src','poses/'+name+'.webp');
  await photo.evaluate(img=>img.decode());
  await expect(photo).toBeVisible();
  if(id==='#patientStill'){
    for(const area of ['face','arm','hand','chest']){
      await page.locator('#regions [data-area='+area+']').click({trial:true});
    }
  }
}

test('visible decline follows the call across loading, exhaustion, failure and arrest',async({page})=>{
  await bvmCase(page,0);
  await checkPose(page,'park-initial');
  await observeMinutes(page,2);
  await checkPose(page,'park-strained');
  await page.click('#action-transport');
  await loadAmbulance(page);
  await checkPose(page,'cot-strained');
  await observeMinutes(page,4);
  await checkPose(page,'cot-tired');
  await observeMinutes(page,1);
  await checkPose(page,'cot-slumped');
  await observeMinutes(page,2);
  await checkPose(page,'cot-slumped','#stopPhoto');
});

test('resting portraits follow gradual response without replacing the original replay',async({page})=>{
  await bvmCase(page,0);
  await page.click('[data-area=bag]');
  await page.click('#action-bronchodilator');
  await prepare(page,'nebulizer');
  await checkPose(page,'park-initial');
  await observeMinutes(page,2);
  await checkPose(page,'park-easing');
  await expect(page.locator('#clip')).toHaveAttribute('src',/asthma-improved\.(mp4|webm)/);
  await observeMinutes(page,1);
  await checkPose(page,'park-calmer');
  await page.click('#action-transport');
  await loadAmbulance(page);
  await checkPose(page,'cot-calmer');
  await expect(page.locator('#examPatient')).toHaveAttribute('src','poses/cot-calmer.webp');
});

test('practice grade survives an AI outage and retry sends only structured evidence',async({page})=>{
  const sent=[];
  await page.route('**/.netlify/functions/field-call-review',route=>{
    sent.push(route.request().postDataJSON());
    return sent.length===1 ? route.fulfill({status:503,body:'{}'}) :
      route.fulfill({json:{review:'<b>You checked ABCs.</b>',practice:'Review your sequence.',question:'What did you notice?'}});
  });
  await bvmCase(page,0);
  await page.click('[data-area=face]');
  await page.click('#action-primary');
  await page.click('#openTalk');
  await page.locator('#talkExtras').evaluate(el=>el.open=true);await page.click('#talkLocalOnly');
  await page.fill('#question','PRIVATE TEXT');
  await page.press('#question','Enter');
  await page.click('#leaveTalk');
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#grade')).toHaveText('8%');
  await expect(page.locator('#gradeCount')).toContainText('1 of 12');
  await expect(page.locator('#coachStatus')).toContainText('No AI request has been sent');
  expect(sent).toHaveLength(0);
  await page.click('#retryCoach');
  await expect(page.locator('#coachStatus')).toContainText('unavailable');
  await page.click('#retryCoach');
  await expect(page.locator('#coachText')).toContainText('<b>You checked ABCs.</b>');
  await expect(page.locator('#coachText b')).toHaveCount(0);
  await expect(page.locator('#grade')).toHaveText('8%');
  expect(sent).toHaveLength(2);
  expect(sent[1]).toEqual(sent[0]);
  expect(JSON.stringify(sent)).not.toContain('PRIVATE TEXT');
  expect(sent[0].times[0]).toBe(15);
  expect(sent[0].times[11]).toBeNull();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('unmanaged failure adds a ventilation objective and no free credit',async({page})=>{
  await page.route('**/.netlify/functions/field-call-review',r=>r.abort());
  await bvmCase(page,9);
  page.once('dialog',d=>d.accept());
  await finishAttempt(page);
  await expect(page.locator('#gradeCount')).toContainText('0 of 13');
  await expect(page.locator('#practiceTip')).toContainText('bag-mask');
  await page.click('#retryCoach');
  await expect(page.locator('#coachStatus')).toContainText('unavailable');
  await expect(page.locator('#retry')).toBeEnabled();
});

// Existing regressions that intentionally end before handoff use the explicit
// incomplete-attempt action; transfer tests still use the hospital button.
async function finishAttempt(page){
  if(await page.locator('#finish').isVisible()&&(await page.locator('#handoff').inputValue()).trim()) await page.click('#finish');
  else await page.click('#endIncomplete');
}

test('V3 blind case, chart, unread communication and instructor review remain evidence only',async({page})=>{
  await page.route('**/.netlify/functions/field-call-review',route=>route.fulfill({status:503,body:'{}'}));
  await clearSiteStorage(page);
  await page.goto('/patient-simulator-v3/?mode=learning');
  await expect(page.locator('header')).not.toContainText(/asthma/i);
  await expect(page.locator('#instructorRefs')).toBeHidden();
  await page.click('#arrive');
  await page.click('#contactNow');
  await skipOpeningVideo(page);
  await expect(page.locator('#finish')).toBeHidden();
  await expect(page.locator('#handoff')).toBeHidden();
  await expect(page.locator('#endIncomplete')).toBeVisible();
  if(!(await page.locator('#chartDetails').evaluate(el=>el.open)))await page.locator('#chartDetails > summary').click();
  await expect(page.locator('#chartLatest')).toContainText('No findings recorded');
  await page.click('[data-area=contact]');
  await page.click('#action-primary');
  await expect(page.locator('#chartLatest')).toContainText('Primary survey');
  await expect(page.locator('#chartLatest')).not.toContainText(/SpO₂|mmHg|bpm/);
  await page.click('[data-area=bag]');
  await page.click('#action-monitor');
  await page.click('#attach');
  await page.click('#record');
  await expect(page.locator('#chartLatest')).toContainText('89%');
  await expect(page.locator('#chartLatest')).not.toContainText('Blood pressure');
  await page.click('[data-area=crew]');
  await page.click('#action-wait');
  await expect(page.locator('#talkBadge')).toContainText('new');
  await page.click('#openTalk');
  await expect(page.locator('#dialogue')).toContainText('Dispatch: Medic 2');
  await expect(page.locator('#talkBadge')).toBeHidden();
  for(const id of ['askPartner','askDispatch','askFire']){
    await page.click('#'+id);
    await page.fill('#question','Status?');
    await page.press('#question','Enter');
  }
  await expect(page.locator('#dialogue')).toContainText('Partner: Available');
  await expect(page.locator('#dialogue')).toContainText('Fire crew: Copy.');
  await page.click('#leaveTalk');
  await page.click('[data-area=bag]');
  await page.click('#action-monitor');
  await page.click('#attach');
  await page.click('#record');
  await expect(page.locator('#chartLatest')).toContainText('Previous 00:30');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  page.once('dialog',d=>d.accept());
  await page.click('#endIncomplete');
  await expect(page.locator('#instructorRefs')).toBeVisible();
  await expect(page.locator('#instructorRefs')).toHaveJSProperty('open',false);
  await expect(page.locator('#decisionReviewTools')).toHaveJSProperty('open',false);
  await expect(page.locator('#decisionEvidence select').first()).toBeHidden();
  await page.locator('#decisionReviewTools > summary').click();
  await expect(page.locator('#decisionReview')).toContainText('Not reviewed');
  await expect(page.locator('#decisionReview')).toContainText('Bedside transfer Not completed');
  await page.locator('#decisionEvidence select').first().selectOption('Needs coaching');
  await expect(page.locator('#decisionEvidence')).toContainText('Instructor judgment: Needs coaching');
  await page.click('#retry');
  await page.click('#arrive');
  await page.click('#contactNow');
  await expect(page.locator('#chartCount')).toHaveText('0 findings');
  await expect(page.locator('#talkBadge')).toBeHidden();
});

test('AI report review requires explicit per-report consent, uses only earlier recorded findings, and never changes grade',async({page})=>{
  const calls=[],reportCalls=[];
  await page.route('**/.netlify/functions/field-call-review',route=>{
    calls.push(route.request().postDataJSON());
    return route.fulfill({json:{review:'Recorded sequence',strength:'Recorded opening assessment',improvement:'Practice repeat assessment',practice:'Compare trends',question:'What changed?'}});
  });
  await page.route('**/.netlify/functions/field-report-review',route=>{
    const data=route.request().postDataJSON();reportCalls.push(data);
    if(data.kind==='handoff')return route.fulfill({status:503,body:'{}'});
    return route.fulfill({json:{concern:'present',findings:'unclear',trend:'present',care:'present',response:'missing',etaNeeds:'present',evidenceMatch:'insufficient_evidence',evidenceDetail:'none',priority:'response',clarity:'clear'}});
  });
  await bvmCase(page,0);
  await page.click('[data-area=bag]');
  await page.click('#action-bronchodilator');
  await prepare(page,'nebulizer');
  await page.click('[data-area=contact]');
  await page.click('#action-primary');
  await page.click('[data-area=crew]');
  await page.click('#action-transport');
  await loadAmbulance(page);
  await page.click('#openRadio');
  await page.fill('#concern','Fictional adult breathing difficulty');
  await page.fill('#observed','Increased effort');
  await page.fill('#careGiven','Nebulizer started; ETA 4 minutes');
  await page.click('#radioForm .primary');
  await page.click('[data-area=bag]');
  await page.click('#action-monitor');
  await page.click('#attach');
  await page.click('#record');
  while(await page.locator('#ride').isVisible())await page.click('#ride');
  await page.fill('#handoff','Fictional bedside report: effort improved.');
  page.once('dialog',d=>d.accept());
  await page.click('#finish');
  expect(calls).toHaveLength(0);
  await page.click('#retryCoach');
  await expect(page.locator('#coachText')).toContainText('Priority improvement');
  await expect(page.locator('#reportCoaching')).toBeVisible();
  const cards=page.locator('.report-coach-card');await expect(cards).toHaveCount(2);
  await expect(cards.first().locator('.eval-example')).not.toContainText('SpO₂');
  await expect(cards.last().locator('.eval-example')).toContainText('SpO₂');
  await expect(page.locator('#outcomeStatus')).toContainText('Transferred to ED');
  await expect(page.locator('#measuredTrend')).toContainText('No repeat reading recorded');
  await expect(cards.first().getByRole('button',{name:'Review this report with AI'})).toBeDisabled();
  await expect(cards.last().getByRole('button',{name:'Review this report with AI'})).toBeDisabled();
  expect(reportCalls).toHaveLength(0);
  expect(JSON.stringify(calls)).not.toContain('Fictional adult breathing difficulty');
  expect(JSON.stringify(calls)).not.toContain('Fictional bedside report');
  const grade=await page.locator('#grade').innerText();
  await cards.first().getByRole('checkbox').check();
  await cards.first().getByRole('button',{name:'Review this report with AI'}).click();
  await expect(cards.first()).toContainText('What you communicated well');
  await expect(cards.first()).toContainText('Response to care (missing)');
  expect(reportCalls).toHaveLength(1);
  expect(reportCalls[0].kind).toBe('radio');
  expect(reportCalls[0].consent).toBe(true);
  expect(reportCalls[0].report).toContain('Fictional adult breathing difficulty');
  expect(reportCalls[0].findings.some(f=>f.label==='SpO₂')).toBe(false);
  await expect(cards.first().getByRole('checkbox')).not.toBeChecked();
  await expect(cards.last().getByRole('button',{name:'Review this report with AI'})).toBeDisabled();
  await cards.last().getByRole('checkbox').check();
  await cards.last().getByRole('button',{name:'Review this report with AI'}).click();
  await expect(cards.last()).toContainText('AI report review unavailable');
  expect(reportCalls).toHaveLength(2);
  expect(reportCalls[1].findings.some(f=>f.label==='SpO₂')).toBe(true);
  expect(reportCalls[1].report).not.toContain('Fictional adult breathing difficulty');
  await expect(page.locator('#grade')).toHaveText(grade);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await expect(page.locator('#printSummary')).toBeHidden();
  await page.emulateMedia({media:'print'});
  await expect(page.locator('#printSummary')).toBeVisible();
  await expect(page.locator('#printSummary')).toContainText('Objective completion:');
  await expect(page.locator('#printSummary')).not.toContainText('Fictional bedside report: effort improved.');
  await expect(page.locator('#gradeCard')).toBeHidden();
  const printed=await page.pdf({preferCSSPageSize:true,printBackground:false});
  expect(printed.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  await page.emulateMedia({media:'screen'});
});

test('AI fallback is automatic for unmatched fictional questions, supports scripted-only mode and maps to authored facts',async({page})=>{
  const sent=[],errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/.netlify/functions/field-talk-fallback',route=>{
    const data=route.request().postDataJSON();sent.push(data);
    if(sent.length===1)return route.fulfill({json:{topic:'medical'}});
    if(sent.length===2)return route.fulfill({json:{topic:'invented clinical answer'}});
    if(sent.length===4)return new Promise(resolve=>setTimeout(resolve,2000)).then(()=>route.fulfill({json:{topic:'medical'}})).catch(()=>{});
    return route.fulfill({status:503,body:'{}'});
  });
  await clearSiteStorage(page);await page.goto('/patient-simulator-v3/?mode=learning');
  await page.click('#arrive');await page.click('#contactNow');await skipOpeningVideo(page);
  await page.click('#openTalk');
  await expect(page.locator('#talkAiNotice')).toContainText('AI-assisted replies are on');
  await expect(page.locator('#talkLocalOnly')).toHaveAttribute('aria-pressed','false');
  await askSuggested(page,'onset');
  expect(sent).toHaveLength(0);
  await page.fill('#question','Do you have a long-term illness?');await page.press('#question','Enter');
  await expect(page.locator('#dialogue')).toContainText('I have asthma.');
  await expect(page.locator('#talkAiStatus')).toContainText('matched');
  expect(sent).toEqual([{role:'Patient',question:'Do you have a long-term illness?',consent:true}]);
  await page.fill('#question','What is your favorite color?');await page.press('#question','Enter');
  await expect(page.locator('#talkAiStatus')).toContainText('local response');
  expect(sent).toHaveLength(2);
  await expect(page.locator('#dialogue')).not.toContainText('invented clinical answer');
  await page.fill('#question','What is your favorite song?');await page.press('#question','Enter');
  await expect(page.locator('#talkAiStatus')).toContainText('local response');
  expect(sent).toHaveLength(3);
  await page.fill('#question','Is your email example@example.com?');await page.press('#question','Enter');
  await expect(page.locator('#talkAiStatus')).toContainText('Nothing was sent');
  expect(sent).toHaveLength(3);
  await expect(page.locator('#dialogue')).not.toContainText('example@example.com');
  await page.locator('#talkExtras').evaluate(el=>el.open=true);await page.click('#talkLocalOnly');
  await expect(page.locator('#talkAiNotice')).toContainText('no conversation AI request');
  await expect(page.locator('#talkLocalOnly')).toHaveAttribute('aria-pressed','true');
  await page.fill('#question','Do you have a long-term illness?');await page.press('#question','Enter');
  await expect(page.locator('#dialogue')).toContainText('Could you ask that another way?');
  expect(sent).toHaveLength(3);
  await page.click('#leaveTalk');
  await expect(page.locator('#clock')).toHaveText('+00:50');
  await page.click('#openTalk');
  await expect(page.locator('#talkLocalOnly')).toHaveAttribute('aria-pressed','true');
  await page.locator('#talkExtras').evaluate(el=>el.open=true);await page.click('#talkLocalOnly');
  await page.fill('#question','Any chronic illness?');await page.press('#question','Enter');
  await expect(page.locator('#cancelTalkAi')).toBeVisible();
  await page.click('#cancelTalkAi');
  await expect(page.locator('#talkAiStatus')).toContainText('local response');
  await page.click('#leaveTalk');
  await expect(page.locator('#clock')).toHaveText('+01:00');
  expect(errors).toEqual([]);
});

test('reactive lab is optional, case seed reproducible and instructor scoring is separate from completion',async({page})=>{
  await page.route('**/.netlify/functions/field-call-review',route=>route.fulfill({status:503,body:'{}'}));
  await clearSiteStorage(page);await page.goto('/patient-simulator-v3/?mode=learning');
  await expect(page.locator('#reactiveVariant')).toHaveValue('');
  await expect(page.locator('#standardReviewLabel')).toBeVisible();
  await expect(page.locator('#labReviewLabel')).toBeHidden();
  await expect(page.locator('#labHeader')).toBeHidden();
  await page.locator('#reactiveLab summary').click();
  await page.selectOption('#reactiveVariant','B');
  await expect(page.locator('#reactiveNotice')).toBeVisible();
  await expect(page.locator('#labReviewLabel')).toBeVisible();
  await expect(page.locator('#labHeader')).toBeVisible();
  await expect(page).toHaveURL(/reactive=B/);
  await page.click('#arrive');await page.click('#contactNow');await skipOpeningVideo(page);
  await expect(page.locator('#chartCount')).toHaveText('0 findings');
  await page.click('[data-area=contact]');await page.click('#action-primary');
  await expect(page.locator('#chartLatest')).not.toContainText(/SpO₂|mmHg|bpm/);
  await page.click('[data-area=bag]');await page.click('#action-monitor');
  await page.click('#attach');await page.click('#record');
  await page.click('[data-area=crew]');await page.click('#action-als');
  await page.click('#openTalk');await page.click('#askDispatch');
  await page.fill('#question','Status update?');await page.press('#question','Enter');
  await expect(page.locator('#dialogue')).toContainText('Simulated ALS ETA');
  await page.click('#leaveTalk');
  await expect(page.locator('#modelReview')).toBeHidden();
  page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
  await expect(page.locator('#modelReview')).toBeVisible();await expect(page.locator('#reviewVariant')).toHaveText('B');
  await expect(page.locator('#decisionReplay')).toContainText('Information recorded before this decision');
  await expect(page.locator('#decisionReplay')).toContainText('Reveal simulated reference');
  await expect(page.locator('#rubricScore')).toContainText('Not finalized');
  const grade=await page.locator('#grade').innerText();
  await page.locator('#decisionReviewTools > summary').click();
  const rubric=page.locator('#rubricFields select');await expect(rubric).toHaveCount(5);
  const judgments=['1','.5','0','na','1'];for(let i=0;i<5;i++)await rubric.nth(i).selectOption(judgments[i]);
  await expect(page.locator('#rubricScore')).toContainText('56%');
  await expect(page.locator('#grade')).toHaveText(grade);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.click('#retry');await expect(page.locator('#reactiveVariant')).toHaveValue('B');
});

test('reactive case B exposes a simulated oxygen connection problem during loading and lets the learner repair it',async({page})=>{
  await clearSiteStorage(page);await page.goto('/patient-simulator-v3/?reactive=B&mode=learning');
  await page.click('#arrive');await page.click('#contactNow');await skipOpeningVideo(page);
  await page.click('[data-area=bag]');await page.click('#action-oxygen');await prepare(page,'cannula');
  await page.click('[data-area=crew]');await page.click('#action-transport');await loadAmbulance(page);
  await expect(page.locator('#equipmentWarning')).toBeVisible();
  await expect(page.locator('#talkBadge')).toContainText('new');
  await expect(page.locator('#clock')).toHaveText('+00:30');
  await page.click('#restoreOxygen');
  await expect(page.locator('#clock')).toHaveText('+00:40');
  await expect(page.locator('#equipmentWarning')).toBeHidden();
  await expect(page.locator('#finding')).toContainText('Verified the simulated oxygen connection');
  await expect(page.locator('#chartLatest')).not.toContainText(/SpO₂|mmHg/);
});


test('public navigation promotes only V3, with an honest notice for older case links', async ({page}) => {
  const redirects = require('node:fs').readFileSync('dist/_redirects','utf8');
  for (const old of ['/patient-simulator-v2','/patient-simulator-v2/','/patient-simulator-v2/index.html','/vitals/scenario-launcher.html','/vitals/visual-patient.html','/scenario-launcher.html','/med_sim.html']) {
    const row=redirects.split('\n').map(line=>line.trim().split(/\s+/)).find(parts=>parts[0]===old);
    expect(row).toEqual([old,'/patient-simulator-v3/','301!']);
  }
  expect(redirects).not.toContain('/patient-simulator-v2/*');
  await page.goto('/');
  await expect(page.locator('#heroSecondary')).toHaveAttribute('href','/patient-simulator-v3/');
  await page.goto('/ems-training-library.html');
  await expect(page.getByRole('heading',{name:'Medic 2 • Virtual Field Training'})).toBeVisible();
  await expect(page.locator('a[href="/patient-simulator-v2/"]')).toHaveCount(0);
  await page.goto('/roadmap/');
  await expect(page.getByRole('link',{name:/Run a patient call/})).toHaveAttribute('href','/patient-simulator-v3/');
  await page.goto('/patient-simulator-v3/?case=horse_crush&resume=1');
  await expect(page.locator('#legacyCaseNotice')).toBeVisible();
  await expect(page.locator('#legacyResumeNotice')).toBeVisible();
  await expect(page.locator('#message')).toContainText('Riverside Park');
  await page.goto('/patient-simulator-v3/?scenario=adult-asthma');
  await expect(page.locator('#legacyCaseNotice')).toBeHidden();
  await expect(page.locator('#legacyResumeNotice')).toBeHidden();
  await expect(page.locator('#arrive')).toBeEnabled();
});
