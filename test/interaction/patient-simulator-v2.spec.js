'use strict';

const { test, expect } = require('@playwright/test');

async function startFieldCall(page) {
  await page.locator('#psv2StartBtn').click();
  await page.getByRole('button', { name: 'Respond to call' }).click();
  await page.getByRole('button', { name: 'Arrive on scene' }).click();
  await page.getByRole('button', { name: 'Make patient contact' }).click();
}

test('adult asthma runs from field care through handoff, PCR, and debrief without AI', async ({ page }) => {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/api/**', route => route.fulfill({ status: 503, body: 'Offline' }));
  await page.route('**/vitals/assets/asthma-*.mp4', route => route.abort());
  await page.goto('/patient-simulator-v2/?training=learning&scenario=adult-asthma', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#psv2Mode')).toHaveText(/guided practice/i);
  await startFieldCall(page);
  await expect(page.locator('#psv2VideoFallback')).toBeVisible();
  await page.locator('[data-action="talk"]').click();
  await page.locator('#psv2ChatInput').fill('When did this start?');
  await page.locator('#psv2ChatForm button').click();
  await expect(page.locator('#psv2ChatLog .patient')).toContainText(/20 minutes/);

  await page.locator('[data-action="assess"]').click();
  await page.locator('#psv2ShowMonitor').click();
  await expect(page.locator('[data-vital="spo2"] .value')).toHaveText('—');
  await page.locator('[data-monitor="standard"]').click();
  await expect(page.locator('[data-vital="spo2"] .value')).toHaveText(/^\d+$/);
  await page.locator('[data-assess="lung_sounds"]').click();
  await expect(page.locator('#psv2AssessFinding')).toContainText(/wheez/i);
  await page.locator('[data-action="treat"]').click();
  await page.locator('[data-treat="albuterol"]').click();
  await expect(page.locator('#psv2TreatNote')).toContainText(/recorded/i);
  await page.locator('[data-action="assess"]').click();
  await page.locator('#psv2ReassessBtn').click();
  await page.locator('[data-assess="lung_sounds"]').click();

  await page.locator('[data-action="transport"]').click();
  for (const [action, note] of [['continue_scene', /continue care and reassess/i], ['als_intercept', /does not start transport/i]]) {
    await page.locator('#psv2TransportAction').selectOption(action);
    await page.locator('#psv2TransportSubmit').click();
    await expect(page.locator('#psv2TransportStatus')).toHaveText(note);
    await expect(page.locator('[data-panel="handoff"]')).toBeHidden();
  }
  await page.locator('#psv2TransportAction').selectOption('transport');
  await page.locator('#psv2TransportSubmit').click();
  await expect(page.locator('[data-panel="handoff"]')).toBeVisible();
  await page.locator('#psv2HandoffSubmit').click();
  await expect(page.locator('#psv2HandoffReply')).toContainText(/enter a hospital report/i);
  await page.locator('#psv2HandoffReport').fill('Adult with asthma and difficulty breathing. Treated and reassessed. ETA six minutes.');
  await page.locator('#psv2HandoffSubmit').click();
  await expect(page.locator('#psv2HandoffReply')).toContainText(/report received/i);
  await expect(page.locator('#psv2PauseBtn')).toBeDisabled();
  await expect(page.locator('[data-panel="pcr"]')).toBeHidden();
  await page.locator('#psv2OpenPcr').click();
  await page.locator('#psv2PcrSubmit').click();
  await expect(page.locator('#psv2PcrResult')).toContainText(/enter a narrative/i);
  await page.locator('#pcr_narrative').fill('Patient reported shortness of breath. Lung sounds were checked before and after treatment.');
  await page.locator('#psv2PcrSubmit').click();
  await expect(page.locator('#psv2PcrResult')).toContainText(/PCR submitted/i);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#psv2ResumeSaved').click();
  await expect(page.locator('#pcr_narrative')).toHaveValue(/shortness of breath/);
  await expect(page.locator('#psv2PcrResult')).toContainText(/PCR submitted/i);
  await page.locator('#psv2FinishCall').click();
  await expect(page.locator('#psv2GradePanel')).toContainText(/domain score/i);
  await page.locator('[data-tab="timeline"]').click();
  await expect(page.locator('#psv2Timeline')).toContainText(/Requested ALS intercept/i);
  await expect(page.locator('#psv2Timeline')).toContainText(/Reassessment marker/i);
  await expect(page.locator('#psv2Timeline')).toContainText(/Scenario ended/i);
  await page.locator('[data-tab="debrief"]').click();
  await page.locator('#psv2DebriefStart').click();
  await expect(page.locator('#psv2DebriefPrompt')).not.toBeEmpty();
  await page.locator('#psv2DebriefAnswer').fill('I reassessed lung sounds to compare the response after treatment.');
  await page.locator('#psv2DebriefForm button').click();
  await expect(page.locator('#psv2DebriefReply')).toContainText(/grade unchanged/i);
  expect(errors).toEqual([]);
});

test('assessment mode hides hints without displacing actions and supports an early end and restart', async ({ page }) => {
  await page.goto('/patient-simulator-v2/?training=assessment&scenario=adult-asthma', { waitUntil: 'domcontentloaded' });
  await startFieldCall(page);
  await expect(page.locator('#psv2NextStep')).toBeHidden();
  await expect(page.locator('[data-action="scene"]')).toBeInViewport();
  await page.locator('[data-action="assess"]').click();
  await expect(page.locator('[data-assess="airway"]')).toBeInViewport();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#psv2EndBtn').click();
  await expect(page.locator('#psv2GradePanel')).toContainText(/domain score/i);
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#psv2RestartBtn').click();
  await expect(page.locator('#psv2NextStep')).toBeHidden();
  await expect(page.locator('#psv2DispatchIntro')).toBeVisible();
  await expect(page.locator('#psv2Video')).toBeHidden();
  await expect(page.locator('#psv2ToolTabs')).toBeHidden();
});

test('Lead EMT is the only learner role and older non-lead saves cannot switch roles', async ({ page }) => {
  const url = '/patient-simulator-v2/?scenario=adult-asthma&role=dispatcher';
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-role]')).toHaveCount(0);
  await expect(page.locator('#psv2StartBtn')).toHaveText('Start as Lead EMT');
  await startFieldCall(page);
  await expect(page.locator('#psv2RoleBadge')).toHaveText('Lead EMT');
  await expect(page.locator('#psv2DispatcherConsole')).toBeHidden();
  await page.locator('[data-action="talk"]').click();
  await expect(page.locator('#psv2OpenCrewTasks')).toBeVisible();

  const key = 'psv2.adult-asthma.progress.v1';
  await page.evaluate(key => {
    window.dispatchEvent(new Event('pagehide'));
    window.oldLeadRun = JSON.parse(localStorage.getItem(key));
  }, key);
  const saved = await page.evaluate(() => window.oldLeadRun);
  expect(saved.role).toBe('lead_emt');
  await page.addInitScript(({ key, saved }) => {
    localStorage.setItem(key, JSON.stringify({ ...saved, role: 'dispatcher' }));
  }, { key, saved });
  await page.goto(url + '&resume=1', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#psv2ResumeSaved')).toBeHidden();
  await expect(page.locator('#psv2StartBtn')).toHaveText('Start as Lead EMT');
  await page.locator('#psv2StartBtn').click();
  await expect(page.locator('#psv2RoleBadge')).toHaveText('Lead EMT');
  await expect(page.locator('#psv2DispatchIntro')).toBeVisible();
  await expect(page.locator('#psv2DispatcherConsole')).toBeHidden();
});

test('desktop workspace keeps commonly used actions visible at 1024×768', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes('mobile'), 'Desktop geometry only');
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/patient-simulator-v2/?training=learning&scenario=adult-asthma', { waitUntil: 'domcontentloaded' });
  await startFieldCall(page);
  await expect(page.locator('[data-monitor="standard"]')).toBeInViewport();
  await page.locator('[data-action="assess"]').click();
  await expect(page.locator('#psv2WorkspaceTitle')).toHaveText('Assessment');
  await expect(page.locator('#psv2ReassessBtn')).toBeInViewport();
  await expect(page.locator('[data-assess="lung_sounds"]')).toBeInViewport();
  await expect(page.getByText('Manual vital signs', { exact: true })).toBeInViewport();
  await page.locator('[data-action="treat"]').click();
  await expect(page.locator('#psv2WorkspaceTitle')).toHaveText('Treatment');
  await expect(page.locator('[data-treat="coach_breathing"]')).toBeInViewport();
  await page.locator('[data-treat="albuterol"]').click();
  await expect(page.locator('#psv2TreatNote')).toBeInViewport();
  await page.locator('#psv2TreatReassess').click();
  await expect(page.locator('#psv2WorkspaceTitle')).toHaveText('Reassessment');
  await expect(page.locator('#psv2ReassessBtn')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#psv2Condition')).toBeInViewport();
});

test('patient changes stand out and monitor comparisons never reveal unmeasured values', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-02T20:00:00Z') });
  await page.route('**/vitals/assets/asthma-*.mp4', route => route.abort());
  await page.goto('/patient-simulator-v2/?training=learning&scenario=adult-asthma', { waitUntil: 'domcontentloaded' });
  await startFieldCall(page);
  const banner = page.locator('#psv2Condition');
  const spo2 = page.locator('[data-vital="spo2"]');
  await expect(banner).toHaveAttribute('data-state', 'arrival');
  await expect(spo2.locator('.value')).toHaveText('—');
  await expect(spo2.locator('.psv2-delta')).toBeHidden();
  await page.locator('[data-monitor="standard"]').click();
  await expect(spo2.locator('.value')).toHaveText(/^\d+$/);
  const first = await spo2.locator('.value').innerText();

  await page.clock.fastForward(7 * 60 * 1000);
  await expect(banner).toHaveAttribute('data-state', 'worsening');
  await expect(banner).toContainText('Patient change');
  await expect(page.locator('#psv2ConditionTime')).toHaveText(/^\d\d:\d\d$/);
  await expect(spo2.locator('.psv2-delta')).toHaveText(`↓ from ${first}`);
  await expect(page.locator('[data-vital="temp"] .value')).toHaveText('—');

  await page.locator('[data-action="treat"]').click();
  await page.locator('[data-treat="albuterol"]').click();
  await page.locator('[data-treat="nrb"]').click();
  await page.clock.fastForward(8 * 60 * 1000);
  await expect(banner).toHaveAttribute('data-state', 'improving');
  await expect(spo2.locator('.psv2-delta')).toHaveText(`↑ from ${first}`);
  const changeTime = await page.locator('#psv2ConditionTime').innerText();

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#psv2ResumeSaved').click();
  await expect(page.locator('#psv2ConditionTime')).toHaveText(changeTime);
  await expect(spo2.locator('.psv2-delta')).toHaveText(`↑ from ${first}`);
});

test('Talk sends to five contacts in one chronological and color-coded conversation', async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ status: 503, body: 'Offline' }));
  await page.goto('/patient-simulator-v2/?training=learning&scenario=adult-asthma', { waitUntil: 'domcontentloaded' });
  await startFieldCall(page);
  await page.locator('[data-action="talk"]').click();
  const log = page.getByRole('log', { name: 'Shared conversation' });
  await expect(log).toBeVisible();
  const exchanges = [
    ['patient', 'Patient', 'When did this start?', /20 minutes/i],
    ['partner', 'EMT partner', 'What equipment is ready?', /airway bag/i],
    ['fire', 'Fire crew', 'What did you find?', /seated upright/i],
    ['dispatch', 'Dispatch', 'Confirm the address please', /Riverside Park.*south pavilion/i],
    ['bystander', 'Bystander', 'What happened before?', /walking near the field/i]
  ];
  for (const [id, label, question, reply] of exchanges) {
    const form = page.locator(`[data-talk-recipient="${id}"]`);
    await form.getByLabel(label, { exact: true }).fill(question);
    await form.getByRole('button', { name: 'Send to ' + label }).click();
    const outgoing = log.locator(`[data-speaker="${id}"][data-direction="out"]`).last();
    await expect(outgoing).toContainText(question);
    const event = await outgoing.getAttribute('data-event');
    await expect(log.locator(`[data-event="${event}"][data-speaker="${id}"][data-direction="in"]`)).toContainText(reply);
  }
  const order = await log.locator('[data-direction="out"]').evaluateAll(nodes => nodes.map(node => node.dataset.speaker));
  expect(order).toEqual(exchanges.map(([id]) => id));
  const colors = await log.locator('[data-direction="out"] .who').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).color));
  expect(new Set(colors).size).toBe(5);
  await expect(log.locator('[data-direction="out"]').last().locator('time')).toHaveText(/^\d\d:\d\d$/);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#psv2ResumeSaved').click();
  await page.locator('[data-action="talk"]').click();
  await expect(log.locator('[data-direction="out"]')).toHaveCount(5);
  await expect(log.locator('[data-speaker="dispatch"][data-direction="in"]').last()).toContainText('Riverside Park');
});

test('unprompted clues and distractions notify Talk, survive resume, and respect Pause', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-02T20:00:00Z') });
  await page.route('**/vitals/assets/asthma-*.mp4', route => route.abort());
  await page.goto('/patient-simulator-v2/?training=learning&scenario=adult-asthma', { waitUntil: 'domcontentloaded' });
  await startFieldCall(page);
  await page.locator('#psv2TalkAction').click();
  await page.locator('[data-action="assess"]').click();
  const badge = page.locator('#psv2TalkBadge');
  const talk = page.locator('#psv2TalkAction');
  const thread = page.locator('#psv2ChatLog');

  await page.locator('#psv2PauseBtn').click();
  const clock = await page.locator('#psv2Clock').innerText();
  await page.clock.fastForward(37_000);
  await expect(page.locator('#psv2Clock')).toHaveText(clock);
  await expect(badge).toBeHidden();
  await page.locator('#psv2PauseBtn').click();
  await page.clock.fastForward(37_000);
  await expect(badge).toBeVisible();
  await expect(talk).toHaveAccessibleName(/Talk, \d+ unread/);
  await expect(page.locator('#psv2WorkspaceTitle')).toHaveText('Assessment');
  await expect(thread).toBeHidden();

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#psv2ResumeSaved').click();
  await expect(badge).toBeVisible();
  await talk.click();
  await expect(badge).toBeHidden();
  await expect(thread.getByText(/used her inhaler a few times/)).toHaveCount(1);
  await expect(thread.locator('[data-direction="out"]')).toHaveCount(0);

  await page.locator('[data-action="scene"]').click();
  await page.clock.fastForward(42_000);
  await expect(badge).toBeVisible();
  await talk.click();
  await expect(thread.getByText(/caller reported no hazards/)).toBeVisible();
  await page.clock.fastForward(42_000);
  await expect(thread.getByText(/phone on the bench/)).toBeVisible();
  await expect(thread.getByText(/used her inhaler a few times/)).toHaveCount(1);
  await expect(badge).toBeHidden();
});

test('the main bar has no Team button and crew skills are reachable from Talk', async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ status: 503, body: 'Offline' }));
  await page.goto('/patient-simulator-v2/?training=learning&scenario=adult-asthma', { waitUntil: 'domcontentloaded' });
  await startFieldCall(page);
  const bar = page.getByRole('toolbar', { name: 'Primary simulation actions' });
  await expect(bar.getByRole('button')).toHaveCount(5);
  await expect(bar.getByRole('button', { name: 'Team', exact: true })).toHaveCount(0);
  await page.locator('#psv2TalkAction').click();
  await page.locator('#psv2ChatInput').fill('When did this start?');
  await page.getByRole('button', { name: 'Send to Patient' }).click();
  await page.getByRole('button', { name: 'Crew tasks', exact: true }).click();
  await expect(page.locator('#psv2WorkspaceTitle')).toHaveText('Crew tasks');
  await expect(page.locator('#psv2AssignTask')).toBeVisible();
  await expect(page.locator('#psv2CrewTask')).not.toBeEmpty();
  await page.getByRole('button', { name: 'Back to Talk' }).click();
  await expect(page.locator('#psv2ChatLog')).toContainText('When did this start?');
});

test('reassessment compares recorded findings without counting monitor updates or scoring markers', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-02T20:00:00Z') });
  await page.route('**/vitals/assets/asthma-*.mp4', route => route.abort());
  await page.goto('/patient-simulator-v2/?training=learning&scenario=adult-asthma', { waitUntil: 'domcontentloaded' });
  await startFieldCall(page);
  await page.locator('[data-monitor="standard"]').click();
  await page.locator('[data-action="assess"]').click();
  await page.locator('[data-assess="lung_sounds"]').click();
  await page.locator('#psv2AssessmentComparison summary').click();
  const lungs = page.locator('[data-comparison="lung_sounds"]');
  const spo2 = page.locator('[data-comparison="spo2"]');
  const first = lungs.locator('[data-comparison-first]');
  const latest = lungs.locator('[data-comparison-latest]');
  const firstTime = await first.locator('time').innerText();
  await expect(first).toContainText(/wheez/i);
  await expect(latest).toHaveText('Not reassessed');
  await expect(spo2.locator('[data-comparison-first]')).toHaveText('Not checked');
  await expect(spo2.locator('[data-comparison-latest]')).toHaveText('Not reassessed');

  await page.clock.fastForward(7 * 60 * 1000);
  await page.locator('#psv2ReassessBtn').click();
  await page.locator('[data-assess="lung_sounds"]').click();
  await expect(lungs).toHaveAttribute('data-check-count', '2');
  await expect(first.locator('time')).toHaveText(firstTime);
  await expect(latest.locator('time')).not.toHaveText(firstTime);
  await expect(latest).toHaveClass('psv2-observation-changed');
  await expect(page.locator('#psv2AssessFinding')).toContainText('First check');
  await expect(page.locator('#psv2AssessFinding')).toContainText('Latest recheck');
  await expect(spo2.locator('[data-comparison-latest]')).toHaveText('Not reassessed');

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#psv2ResumeSaved').click();
  await page.locator('[data-action="assess"]').click();
  await page.locator('#psv2AssessmentComparison summary').click();
  await expect(first.locator('time')).toHaveText(firstTime);
  await expect(lungs).toHaveAttribute('data-check-count', '2');
});

test('dispatch stays patient-free through arrival and resume until explicit contact', async ({ page }) => {
  const mediaRequests = [];
  page.on('request', request => {
    if (/\/vitals\/assets\/asthma-.*\.mp4/.test(request.url())) mediaRequests.push(request.url());
  });
  await page.route('**/vitals/assets/asthma-*.mp4', route => route.abort());
  await page.clock.install({ time: new Date('2026-12-02T20:00:00Z') });
  await page.goto('/patient-simulator-v2/?training=learning&scenario=adult-asthma', { waitUntil: 'domcontentloaded' });
  await page.locator('#psv2StartBtn').click();
  await expect(page.locator('#psv2ArrivalTitle')).toHaveText('Dispatch');
  await expect(page.locator('#psv2ArrivalBrief')).toContainText('Riverside Park');
  await expect(page.locator('#psv2Video')).toBeHidden();
  await expect(page.locator('#psv2ActionBar')).toBeHidden();
  await page.clock.fastForward(2 * 60 * 1000);
  await expect(page.locator('#psv2Clock')).toHaveText('00:00');

  await page.getByRole('button', { name: 'Respond to call' }).click();
  await expect(page.locator('#psv2ArrivalTitle')).toHaveText('En route');
  await page.getByRole('button', { name: 'Arrive on scene' }).click();
  await expect(page.locator('#psv2ArrivalTitle')).toHaveText('On scene');
  await expect(page.locator('#psv2Condition')).toBeHidden();
  await expect(page.locator('[aria-label="Patient monitor"]')).toBeHidden();
  expect(mediaRequests).toHaveLength(0);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#psv2ResumeSaved').click();
  await expect(page.locator('#psv2ArrivalTitle')).toHaveText('On scene');
  expect(mediaRequests).toHaveLength(0);
  await page.getByRole('button', { name: 'Make patient contact' }).click();
  await expect(page.locator('#psv2DispatchIntro')).toBeHidden();
  await expect(page.locator('#psv2Condition')).toBeVisible();
  await expect(page.locator('#psv2ActionBar')).toBeVisible();
  await expect.poll(() => mediaRequests.length).toBeGreaterThan(0);
});

test('debrief replays information, decisions and later observations without AI', async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ status: 503, body: 'Offline' }));
  await page.route('**/vitals/assets/asthma-*.mp4', route => route.abort());
  await page.clock.install({ time: new Date('2026-12-02T20:00:00Z') });
  await page.goto('/patient-simulator-v2/?training=assessment&scenario=adult-asthma', { waitUntil: 'domcontentloaded' });
  await startFieldCall(page);
  await expect(page.getByRole('heading', { name: 'Decision replay' })).toBeHidden();
  await page.locator('[data-action="assess"]').click();
  await page.locator('[data-assess="lung_sounds"]').click();
  await page.locator('[data-action="treat"]').click();
  await page.locator('[data-treat="albuterol"]').click();
  await page.clock.fastForward(4 * 60 * 1000);
  await page.locator('[data-action="assess"]').click();
  await page.locator('[data-assess="lung_sounds"]').click();
  await page.locator('[data-action="transport"]').click();
  await page.locator('#psv2TransportSubmit').click();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#psv2EndBtn').click();
  await page.getByRole('button', { name: 'Review decisions' }).click();
  await expect(page.locator('#psv2ReplayDecision')).toContainText('Patient contact');
  await expect(page.locator('#psv2ReplayPrev')).toBeDisabled();
  await page.locator('#psv2ReplayNext').click();
  await expect(page.locator('#psv2ReplayDecision')).toContainText(/albuterol administered/i);
  await expect(page.locator('#psv2ReplayBefore')).toContainText('Lung sounds');
  await expect(page.locator('#psv2ReplayAfter li')).toHaveCount(1);
  await expect(page.locator('#psv2ReplayAfter')).toContainText('Lung sounds');
  await expect(page.locator('#psv2ReplayAfter')).not.toContainText(/transport initiated/i);
  await page.locator('#psv2ReplaySelect').selectOption('3');
  await expect(page.locator('#psv2ReplayDecision')).toContainText('Transport initiated');
  await expect(page.locator('#psv2ReplayAfter')).toContainText('No follow-up observation');
});
