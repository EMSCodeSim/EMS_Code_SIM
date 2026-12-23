'use strict';

const { test, expect } = require('@playwright/test');
const { blockThirdPartyNoise, watchPageErrors } = require('./helpers');

test('personal Roadmap link is accessible and the independent skill tracker still saves locally', async ({ page }) => {
  await blockThirdPartyNoise(page);
  const assertNoPageErrors = watchPageErrors(page);
  // No request is made to production analytics or the external site during this test.
  await page.route('https://responderbusinesscenter.netlify.app/**', route => route.abort());
  const destination = 'https://responderroadmap.com/ems-career-log-app';
  let followed = false;
  await page.route(destination, route => {
    followed = true;
    return route.fulfill({contentType:'text/html',body:'<h1>Personal career log</h1>'});
  });
  await page.goto('/ems-progress-tracker.html');
  const region = page.getByRole('region', {name:'Take your skills with you'});
  const link = region.getByRole('link', {name:'Explore Responder Roadmap'});
  await expect(region).toBeVisible();
  await expect(region).toContainText('No department enrollment required');
  await expect(region).toContainText('not transferred to the app');
  await expect(link).toHaveAttribute('href', destination);
  await expect(link).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
  expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await region.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);

  // Adding the callout does not disable or replace the local log.
  await page.getByRole('button',{name:'Log a skill'}).click();
  await expect(page.locator('#skillForm')).toBeVisible();
  await page.locator('#skillName').selectOption({index:0});
  await page.locator('#skillAttempts').fill('2');
  await page.locator('#skillForm').getByRole('button',{name:'Save skill'}).click();
  await expect(page.locator('#statAttempts')).toHaveText('2');
  await page.reload();
  await expect(page.locator('#statAttempts')).toHaveText('2');
  await page.getByRole('button',{name:'Log a skill'}).click();
  await expect(page.locator('#skillForm')).toBeVisible();
  await page.emulateMedia({media:'print'});
  await expect(region).toBeHidden();
  await page.emulateMedia({media:'screen'});
  await assertNoPageErrors();
  await link.click();
  await expect(page).toHaveURL(destination);
  expect(followed).toBe(true);
});
