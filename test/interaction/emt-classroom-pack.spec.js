const { test, expect } = require('@playwright/test');

test('classroom handout opens each assigned case and records only one start per case', async ({ page }) => {
  await page.route('https://www.googletagmanager.com/**', route => route.abort());
  await page.addInitScript(() => {
    window.practiceEvents = [];
    window.gtag = (...args) => window.practiceEvents.push(args);
  });
  const cases = [
    ['breathing', 'Severe breathing difficulty'],
    ['trauma-bleeding', 'Fall with severe bleeding'],
    ['pediatric-seizure', 'Child after a seizure'],
  ];
  for (const [id, title] of cases) {
    await page.goto('/emt-classroom-pack.html');
    await expect(page.locator('svg.qr')).toHaveCount(3);
    await page.getByRole('link', { name: title }).click();
    const panel = page.locator('#practicePanel');
    await expect(panel.getByRole('heading', { name: title, exact: true })).toBeVisible();
    expect(await page.evaluate(() => window.practiceEvents.filter(event => event[0] === 'event'))).toEqual([]);
    await panel.locator('#beginCase').click();
    for (let n = 0; n < 3; n++) {
      await panel.locator('#options button').first().click();
      await panel.locator('#next').click();
    }
    await expect(panel.getByRole('heading', { name: title + ' · Review' })).toBeVisible();
    await panel.locator('#again').click();
    await panel.locator('#beginCase').click();
    expect(await page.evaluate(() => window.practiceEvents.filter(event => event[0] === 'event')))
      .toEqual([['event', 'classroom_case_start', { case_id: id }]]);
  }
});
