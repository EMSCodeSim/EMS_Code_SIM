'use strict';

const { test, expect } = require('@playwright/test');
const { clearSiteStorage, watchPageErrors } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await clearSiteStorage(page);
});

test('homepage keeps three training starts and seven shortcuts at desktop and phone sizes', async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  const assertNoPageErrors = watchPageErrors(page);
  const sizes = testInfo.project.name === 'mobile-chromium'
    ? [{ width: 375, height: 812, name: '375' }]
    : [
        { width: 1200, height: 800, name: '1200' },
        { width: 768, height: 1024, name: '768' }
      ];

  await page.goto('/');
  await expect(page.locator('.site-header .brand')).toContainText('EMSCodeSim');
  for (const size of sizes) {
    await page.setViewportSize({ width: size.width, height: size.height });
    await expect(page.locator('.site-header')).toBeVisible();
    const headerBg = await page.locator('.site-header').evaluate(el => getComputedStyle(el).backgroundColor);
    expect(headerBg).toMatch(/rgba?\(\s*255,\s*255,\s*255(?:\s*,\s*1)?\s*\)|rgba\(\s*247,\s*250,\s*252\s*,\s*0\.9[0-9]*\s*\)/);
    const brandColor = await page.locator('.site-header .brand').evaluate(el => getComputedStyle(el).color);
    const brandRgb = brandColor.match(/\d+/g).map(Number);
    expect(brandRgb[0] + brandRgb[1] + brandRgb[2]).toBeLessThan(120);

    await expect(page.locator('.header-cta')).toBeVisible();
    await expect(page.locator('.header-cta')).toHaveAttribute('href', '/search.html');
    const starts = page.getByRole('navigation', { name: 'Start training' });
    await expect(starts.getByRole('link')).toHaveCount(3);
    for (const action of await starts.getByRole('link').all()) {
      expect((await action.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    for (const [label, href] of [
      ['Practice a skill', '/vitals/'],
      ['Run a patient call', '/vitals/scenario-launcher.html'],
      ['Prepare for the NREMT', '/nremt-cognitive-prep.html']
    ]) {
      const link = starts.getByRole('link', { name: label });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', href);
    }

    const quick = page.getByRole('navigation', { name: 'More ways to use EMSCodeSim' });
    await expect(quick.getByRole('link')).toHaveCount(7);
    for (const [label, href] of [
      ['Take a quiz', '/quiz/emt_quiz.html'],
      ['Train my crew', '/ems-drills.html'],
      ['Games', '/ems-training-tools.html'],
      ['Training Library', '/ems-training-library.html'],
      ['Station 24', '/stories/station-24/'],
      ['Colorado jobs', '/jobs/'],
      ['FireOpsSim', 'https://fireopssim.com/roadmap/']
    ]) {
      const link = quick.getByRole('link', { name: new RegExp(label) });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', href);
      expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    expect(await quick.evaluate(el =>
      el.compareDocumentPosition(document.querySelector('#daily-practice')) & Node.DOCUMENT_POSITION_FOLLOWING
    )).toBeTruthy();

    const heroCopyColor = await page.locator('#heroCopy').evaluate(el => getComputedStyle(el).color);
    const copyRgb = heroCopyColor.match(/\d+/g).map(Number);
    expect(copyRgb[0] + copyRgb[1] + copyRgb[2]).toBeGreaterThan(400);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(overflow, `horizontal scroll at ${size.name}px`).toBe(false);
  }

  if (testInfo.project.name === 'desktop-chromium') {
    await page.setViewportSize({ width: 1200, height: 800 });
    await expect(page.locator('.main-nav')).toBeVisible();
    await expect(page.locator('.mobile-menu-wrap')).toBeHidden();
    // Brand-first hero is a single composition (block), not a two-column dashboard.
    const heroDisplay = await page.locator('.hero-home-inner').evaluate(el => getComputedStyle(el).display);
    expect(['block', 'grid', 'flex']).toContain(heroDisplay);
    await expect(page.locator('#heroTitle')).toBeVisible();
    const pathCols = await page.locator('#pathCards').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(/\s+/).filter(Boolean).length);
    expect(pathCols).toBeGreaterThanOrEqual(3);
    await page.locator('.stage-button[data-stage="pre"]').click();
    await expect(page.locator('.stage-button[data-stage="pre"]')).toHaveClass(/active/);
    await expect(page.locator('#heroPrimary')).toHaveAttribute('href', '/quiz/emt_quiz.html');
    await expect(page.locator('#heroDrills')).toHaveAttribute('href', '/ems-drills.html');
    const starts = page.getByRole('navigation', { name: 'Start training' });
    await expect(starts.getByRole('link')).toHaveCount(3);
    for (const [label, href] of [
      ['Practice a skill', '/vitals/'],
      ['Run a patient call', '/vitals/scenario-launcher.html'],
      ['Prepare for the NREMT', '/nremt-cognitive-prep.html']
    ]) {
      const link = starts.getByRole('link', { name: label });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', href);
    }
  } else {
    await page.setViewportSize({ width: 390, height: 844 });
    const toggle = page.locator('#openSections');
    await expect(toggle).toBeVisible();
    expect((await toggle.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(page.locator('#heroPrimary')).toBeVisible();
    await toggle.click();
    const dialog = page.getByRole('dialog', { name: 'Explore EMSCodeSim' });
    await expect(dialog).toBeVisible();
    expect(await dialog.locator('a').evaluateAll(links => links.map(link => link.href)))
      .toEqual(await page.locator('#mobileMenu option').evaluateAll(options =>
        options.filter(o => o.value).map(o => new URL(o.value, document.baseURI).href)));
    await dialog.getByText('Practice', { exact: true }).click();
    await expect(dialog.getByRole('link', { name: 'Training Library' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await toggle.click();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(overflow, 'horizontal scroll at 390px').toBe(false);
    const pathCols = await page.locator('#pathCards').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(/\s+/).filter(Boolean).length);
    expect(pathCols, 'path cards should stack in one column on phones').toBe(1);
    const stagePicker = page.getByRole('combobox', { name: 'Career stage', exact: true });
    await expect(stagePicker).toBeVisible();
    await stagePicker.selectOption('student');
    await expect(page.locator('#pathHeading')).toHaveText('Your EMT student study plan');
    const firstTitle = page.locator('#pathCards .path-card h3').first();
    await expect(firstTitle).toBeVisible();
    const titleBox = await firstTitle.boundingBox();
    expect(titleBox?.width || 0).toBeGreaterThan(160);
    await expect(firstTitle).toHaveText(/Explore the Career|Find the Right Program|Review the Lesson|Protect Health and Identity/);
  }

  await expect(page.locator('a[href*="reset=1"]')).toHaveCount(0);
  await expect(page.locator('a[href*="apps.apple.com/us/app/responder-roadmap"]')).toHaveCount(1);
  await expect(page.locator('#daily-practice')).toHaveCount(1);
  await expect(page.locator('#weeklyPracticeEntry')).toHaveAttribute('href', '/weekly-ems-practice.html');
  await expect(page.getByRole('link', { name: 'Get the free 2027 Training Starter Kit' })).toHaveAttribute('href', /source=emscodesim.*utm_campaign=starter_kit_2027/);
  await expect(page.getByRole('link', { name: 'Free 2027 EMS Continuing Education Planner' })).toHaveAttribute('href', '/2027-ems-continuing-education-planner.html');
  await assertNoPageErrors();
});

test('first-time visitors can open skills without selecting a career stage', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Start training' })
    .getByRole('link', { name: 'Practice a skill' }).click();
  await expect(page).toHaveURL(/\/vitals\/$/);
  await expect(page.locator('main').first()).toBeVisible();
});


test('today opens on demand and the topic library comes before career setup', async ({ page }) => {
  await page.goto('/');
  const today = page.getByRole('region', { name: 'Today’s practice' });
  const grid = today.locator('#dailyPracticeGrid');
  await expect(grid).toBeHidden();
  await expect(today.locator('#dailyPracticeStreak')).toBeVisible();
  await today.getByText('Start today’s practice', { exact: true }).click();
  await expect(grid.getByRole('link')).toHaveCount(4);
  await expect(grid.getByRole('link').first()).toBeVisible();
  await today.getByText('Start today’s practice', { exact: true }).click();
  await expect(grid).toBeHidden();

  const library = page.getByRole('navigation', { name: 'Training by topic' });
  await expect(library.getByRole('link')).toHaveCount(6);
  await expect(library.getByRole('link', { name: /Recertification/ })).toHaveAttribute('href', '/nremt-renewal/');
  expect(await library.evaluate(el =>
    el.compareDocumentPosition(document.querySelector('#career-stage')) & Node.DOCUMENT_POSITION_FOLLOWING
  )).toBeTruthy();
});

for (const path of ['/', '/2027-ems-continuing-education-planner.html']) {
  test(`Responder Roadmap store choices are usable on ${path}`, async ({ page }) => {
    await page.goto(path);
    const card = page.getByRole('region', { name: 'Responder Roadmap personal app' });
    await card.scrollIntoViewIfNeeded();
    const android = card.getByRole('link', { name: 'Get it on Google Play', exact: true });
    const iphone = card.getByRole('link', { name: 'Download for iPhone', exact: true });
    for (const [link, href] of [
      [android, 'https://play.google.com/store/apps/details?id=com.responderroadmap.app'],
      [iphone, 'https://apps.apple.com/us/app/responder-roadmap/id6800092347']
    ]) {
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', href);
      const box = await link.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
    }
  });
}
