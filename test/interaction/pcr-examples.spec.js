const { test, expect } = require('@playwright/test');

test('public report examples link to the same case and only count a real writing start', async ({ page }) => {
  await page.route('https://www.googletagmanager.com/**', route => route.abort());
  await page.addInitScript(() => {
    window.testEvents = [];
    window.gtag = (...args) => window.testEvents.push(args);
  });
  await page.goto('/ems-report-writing-class.html');
  await page.getByRole('link', { name: 'Compare PCR examples' }).click();
  await expect(page.locator('#pcr-examples')).toBeVisible();
  for (const title of ['SOAP', 'CHART', 'Chronological']) {
    await expect(page.getByRole('heading', { name: title + ' narrative example', exact: true })).toBeVisible();
  }
  await expect(page.locator('#courseStartForm')).toHaveCount(1);
  await page.evaluate(() => localStorage.setItem('emscode_narrative_lab_draft_v1',
    JSON.stringify({ scenarioId: 'stroke', narrative: 'An existing draft', format: 'soap' })));
  await page.getByRole('link', { name: 'Write your own report for this call' }).click();
  await expect(page.locator('#caseTitle')).toHaveText('Fall with hip injury');
  await expect(page.locator('#narrativeText')).toBeEmpty();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('emscode_narrative_lab_draft_v1')).scenarioId)).toBe('stroke');
  const starts = () => page.evaluate(() => window.testEvents.filter(event => event[1] === 'pcr_example_writing_start'));
  expect(await starts()).toEqual([]);
  await page.locator('#narrativeText').fill('    ');
  expect(await starts()).toEqual([]);
  await page.locator('#narrativeText').fill('Fictional practice: the patient reports left hip pain after tripping.');
  await page.locator('#narrativeText').press('End');
  await page.locator('#narrativeText').press('Period');
  expect(await starts()).toEqual([['event', 'pcr_example_writing_start', { case_id: 'fall' }]]);
  await page.goto('/narrative-writing-lab.html?scenario=fall');
  await expect(page.locator('#caseTitle')).toHaveText('Fall with hip injury');
  await page.locator('#narrativeText').fill('Ordinary lab edits do not count as an example referral.');
  expect(await starts()).toEqual([]);
});

test('standalone worksheet offers print and a working link back to the examples', async ({ page }, testInfo) => {
  await page.route('https://www.googletagmanager.com/**', route => route.abort());
  await page.goto('/ems-report-writing-class.html');
  await page.getByRole('link', { name: 'Open the printable worksheet' }).click();
  await expect(page.getByRole('heading', { name: 'EMS PCR practice worksheet' })).toBeVisible();
  await page.evaluate(() => { window.print = () => { window.printInvoked = true; }; });
  await page.getByRole('button', { name: 'Print or save as PDF' }).click();
  expect(await page.evaluate(() => window.printInvoked)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (testInfo.project.name === 'desktop-chromium') {
    await page.pdf({ path: testInfo.outputPath('pcr-worksheet.pdf'), preferCSSPageSize: true });
  }
  await page.getByRole('link', { name: 'Back to the worked reports' }).click();
  await expect(page.locator('#pcr-examples')).toBeVisible();
});
