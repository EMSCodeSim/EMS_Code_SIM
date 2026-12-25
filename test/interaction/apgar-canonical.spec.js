'use strict';

const { test, expect } = require('@playwright/test');
const { blockThirdPartyNoise } = require('./helpers');

test('APGAR canonical route is listed and its simulator remains usable', async ({ page, request }) => {
  await blockThirdPartyNoise(page);
  const response = await page.goto('/apgar/');
  expect(response.status()).toBe(200);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://emscodesim.com/apgar/');
  const sitemapResponse = await request.get('/sitemap.xml');
  expect(sitemapResponse.ok()).toBeTruthy();
  const sitemap = await sitemapResponse.text();
  expect(sitemap).toContain('<loc>https://emscodesim.com/apgar/</loc>');
  expect(sitemap).not.toContain('<loc>https://emscodesim.com/APGAR/</loc>');
  await expect(page.locator('#baby')).toBeVisible();
  await expect.poll(() => page.locator('#baby').evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(page.locator('#totalScore')).toHaveText('10');
  await page.locator('[data-cat="pulse"] [data-val="1"]').click();
  await expect(page.locator('#totalScore')).toHaveText('9');
  await page.locator('[data-cat="pulse"] [data-val="2"]').click();
  await expect(page.locator('#totalScore')).toHaveText('10');
});
