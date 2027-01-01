'use strict';
const { test, expect } = require('@playwright/test');
const { watchPageErrors } = require('./helpers');
const KEY = 'emscodesim:fire-ems-application-readiness-v1';
const PATH = '/fire-ems-application-guide.html';

test('application checklist saves only local booleans, survives refresh, and never submits an application', async ({page}) => {
  const traffic = [];
  await page.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.hostname === 'emscodesim.com' && request.method() === 'GET') {
      const response = await page.request.get('http://127.0.0.1:4173' + url.pathname + url.search);
      return route.fulfill({response});
    }
    if (url.hostname === 'responderbusinesscenter.netlify.app') {
      if (request.method() === 'POST') traffic.push(request.postDataJSON());
      return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'content-type'},body:'{}'});
    }
    return route.abort();
  });
  const assertNoPageErrors = watchPageErrors(page);
  await page.goto('https://emscodesim.com' + PATH, {waitUntil:'domcontentloaded'});
  await expect(page.getByRole('heading', {name:'Be ready when the right fire or EMS job opens.'})).toBeVisible();
  await expect.poll(() => traffic.filter(event => event.event === 'page_view' && event.path === PATH).length).toBeGreaterThan(0);
  const checks = page.locator('[data-save-group] input[type="checkbox"][data-item]');
  await expect(checks).toHaveCount(10);
  await expect(page.locator('[data-save-group] input:not([type="checkbox"]), [data-save-group] textarea, [data-save-group] form')).toHaveCount(0);
  const goal = page.locator('[data-item="goal"]'), docs = page.locator('[data-item="documents"]');
  await expect(goal).not.toBeChecked();
  await goal.check();
  await docs.check();
  const stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY);
  expect(Object.keys(stored)).toHaveLength(10);
  expect(Object.values(stored).every(value => typeof value === 'boolean')).toBe(true);
  expect(stored.goal).toBe(true); expect(stored.documents).toBe(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(goal).toBeChecked(); await expect(docs).toBeChecked();
  await goal.uncheck();
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(goal).not.toBeChecked(); await expect(docs).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  expect(traffic.every(event=>['page_view','engagement','download_click','roadmap_referral'].includes(event.event))).toBe(true);
  expect(traffic.every(event=> !('goal' in event) && !('documents' in event) && !JSON.stringify(event).includes(KEY))).toBe(true);
  expect(traffic.filter(event=>event.event !== 'page_view' && event.event !== 'engagement')).toHaveLength(0);
  await assertNoPageErrors();
});

test('guide is linked from current career and Colorado jobs pages and indexed once', async ({page, request}) => {
  await page.route('**/*', route=>new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.goto('/ems-career-growth.html',{waitUntil:'domcontentloaded'});
  const career = page.getByRole('link',{name:'Open application guide'});
  await expect(career).toHaveAttribute('href',PATH);
  await career.click();
  await expect(page).toHaveURL(new RegExp(PATH.replace('.','\\.')+'$'));
  await page.goto('/jobs/',{waitUntil:'domcontentloaded'});
  await expect(page.getByRole('heading',{name:'Colorado firefighter, EMT and paramedic jobs'})).toBeVisible();
  await expect(page.getByRole('link',{name:'Application readiness',exact:true})).toHaveAttribute('href',PATH);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap.split('https://emscodesim.com'+PATH).length - 1).toBe(1);
  const search = await (await request.get('/search-index-career.js')).text();
  expect(search.split(PATH).length - 1).toBe(1);
});
