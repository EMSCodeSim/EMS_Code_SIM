'use strict';
const { test, expect } = require('@playwright/test');
const { blockThirdPartyNoise, watchPageErrors } = require('./helpers');
const fs = require('node:fs');
const KEY = 'emscodeProgressTrackerV1';
const fixture = {calls:[{id:1,type:'Medical',note:'Fictional QA note'}],skills:[{id:2,name:'IV access',attempts:2}],customSkills:[{id:3,name:'QA skill'}],goals:[{id:4,skill:'QA skill',target:10}]};
const origin = 'https://emscodesim.com';
const destination = 'https://responderroadmap.com/ems-career-log-app';
async function setup(page) {
  await blockThirdPartyNoise(page);
  const payloads = [];
  await page.route('https://responderbusinesscenter.netlify.app/**', async route => {
    if(route.request().method()==='POST') payloads.push(route.request().postDataJSON());
    await route.fulfill({status:200,headers:{'access-control-allow-origin':'*'},body:'{}'});
  });
  await page.route(destination, route => route.fulfill({contentType:'text/html',body:'<h1>Personal career log</h1>'}));
  return payloads;
}
test('retired tracker preserves full local backup and records one Roadmap referral', async ({page}) => {
  const payloads = await setup(page);
  const assertNoPageErrors = watchPageErrors(page);
  // Exercise the actual production hostname gate with local built assets only.
  await page.route('https://emscodesim.com/**', async route => {
    const url = new URL(route.request().url());
    const response = await page.request.get('http://127.0.0.1:4173' + url.pathname + url.search);
    await route.fulfill({response});
  });
  await page.addInitScript(({key,data})=>{if(location.origin==='https://emscodesim.com'&&!localStorage.getItem(key)) localStorage.setItem(key,data);},{key:KEY,data:JSON.stringify(fixture)});
  await page.goto(origin+'/ems-progress-tracker.html');
  await expect(page.getByRole('heading',{name:'Your skills. Your career. Your Roadmap.'})).toBeVisible();
  await expect(page.getByText('No department enrollment required.',{exact:false})).toBeVisible();
  await expect(page.locator('form,#skillForm,#callForm,#goalForm,#importData,#clearData')).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('1 custom skills and 1 goals');
  const downloadPromise=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download your old browser records'}).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('emscode-progress-backup.json');
  const data=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
  expect(data.version).toBe(1);
  expect(data.data).toEqual(fixture);
  expect(await page.evaluate(key=>localStorage.getItem(key),KEY)).toBe(JSON.stringify(fixture));
  const link=page.getByRole('link',{name:'Explore the free Responder Roadmap app'});
  expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
  await assertNoPageErrors();
  await link.click();
  await expect(page).toHaveURL(destination);
  await expect.poll(()=>payloads.filter(x=>x.event==='roadmap_referral').length).toBe(1);
  const referral=payloads.find(x=>x.event==='roadmap_referral');
  expect(referral.path).toBe('/ems-progress-tracker.html');
  expect(referral.eventDetail).toBe('general_roadmap_referral');
  expect(JSON.stringify(payloads)).not.toContain('Fictional QA note');
});
test('empty and malformed local storage are handled without mutation', async ({page})=>{
  await setup(page);
  await page.goto('/ems-progress-tracker.html');
  await expect(page.getByRole('status')).toContainText('No old tracker records');
  await expect(page.locator('#exportData')).toBeDisabled();
  await page.evaluate(key=>localStorage.setItem(key,'malformed old data'),KEY);
  await page.reload();
  await expect(page.getByRole('status')).toContainText('could not be read');
  const d=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download original saved data'}).click();
  expect(fs.readFileSync(await (await d).path(),'utf8')).toBe('malformed old data');
  expect(await page.evaluate(key=>localStorage.getItem(key),KEY)).toBe('malformed old data');
});
test('blocked storage explains recovery without claiming no records', async ({page})=>{
  await setup(page);
  await page.addInitScript(key=>{
    const getter=Storage.prototype.getItem;
    Storage.prototype.getItem=function(k){if(k===key) throw new DOMException('Denied','SecurityError'); return getter.call(this,k);};
  },KEY);
  await page.goto('/ems-progress-tracker.html');
  await expect(page.getByRole('status')).toContainText('blocked access');
  await expect(page.locator('#exportData')).toBeDisabled();
});
