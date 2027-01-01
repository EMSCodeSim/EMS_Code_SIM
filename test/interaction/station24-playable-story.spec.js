'use strict';
const { test, expect } = require('@playwright/test');

const episodes=[{n:1,next:3,choices:[0,1]},{n:2,next:2,choices:[0,2]},{n:3,next:3,choices:[1,2]},{n:4,next:3,choices:[0,1]},{n:5,next:3,choices:[2,0]},{n:6,next:3,choices:[1,2]},{n:7,next:3,choices:[1,0]}];
test('interactive story checkpoints unlock only after the crew decisions, with read-only and replay modes',async({page})=>{
  for(const e of episodes){
    await page.goto('/stories/station-24/episode-'+e.n+'/?play=1');
    const chapter=page.locator('#chapter-'+e.next),mission=page.locator('.s24-mission'),answers=mission.locator('.s24-choice');
    await expect(chapter).toBeHidden();
    await answers.nth((e.choices[0]+1)%3).click();
    await expect(mission.locator('.s24-feedback')).toContainText('Try again');
    await expect(chapter).toBeHidden();
    await answers.nth(e.choices[0]).click();
    await mission.getByRole('button',{name:'Next decision'}).click();
    await answers.nth(e.choices[1]).click();
    await mission.getByRole('button',{name:'Complete assignment'}).click();
    await expect(chapter).toBeVisible();
    await expect(mission.locator('.s24-progress')).toHaveText('Assignment complete');
    await mission.getByRole('button',{name:'Continue the story'}).click();
    await expect(page).toHaveURL(new RegExp('#chapter-'+e.next+'$'));
    await page.reload();
    await expect(chapter).toBeVisible();
    await page.getByRole('button',{name:'Replay this mission'}).click();
    await expect(chapter).toBeHidden();
    await page.getByRole('button',{name:'Read without missions'}).click();
    await expect(chapter).toBeVisible();
  }
});
test('complete full rig check from episode one and return to the unlocked next chapter',async({page})=>{
  await page.goto('/stories/station-24/episode-1/?play=1');
  await expect(page.locator('#chapter-3')).toBeHidden();
  await page.getByRole('link',{name:'Inspect all six compartments with Morgan'}).click();
  await expect(page).toHaveURL(/harbor-rig-check\.html\?story=first-day-rig/);
  await expect(page.locator('#story-return')).toBeHidden();
  await page.locator('#start').click();
  for(let i=0;i<6;i++){
    if(i)await page.locator('#zones button:not(:disabled)').first().click();
    await page.locator('#flag').click();
    await page.locator('#ack').click();
  }
  await page.locator('#finish').click();
  await expect(page.locator('#story-return')).toBeVisible();
  await page.locator('#story-return').click();
  await expect(page).toHaveURL(/episode-1\/\?play=1&completed=first-day-rig#chapter-3/);
  await expect(page.locator('#chapter-3')).toBeVisible();
});
test('reading mode remains available without JavaScript',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false});
  try{const page=await context.newPage();await page.goto('http://127.0.0.1:4173/stories/station-24/episode-1/');await expect(page.locator('#chapter-6')).toBeVisible();}finally{await context.close();}
});

test('optional companion radio and handoff drills return to their gated episodes',async({page})=>{
  await page.goto('/stories/station-24/episode-2/?play=1');
  await page.getByRole('link',{name:/Optional companion drill: Night Shift/}).click();
  await page.locator('#start').click();
  for(let c=0;c<4;c++){
    await page.locator('#begin').click();
    for(let q=0;q<3;q++){await page.locator('#answers button').first().click();await page.locator('#next').click();}
  }
  await page.locator('#story-return').click();
  await expect(page).toHaveURL(/episode-2\/\?play=1#chapter-1$/);
  await expect(page.locator('#chapter-2')).toBeHidden();
  await page.goto('/stories/station-24/episode-3/?play=1');
  await page.getByRole('link',{name:/Optional companion drill: Harbor General/}).click();
  await page.locator('#startHandoff').click();
  for(let q=0;q<3;q++){await page.locator('#answers button').first().click();await page.locator('#next').click();}
  await page.locator('#story-return').click();
  await expect(page).toHaveURL(/episode-3\/\?play=1#chapter-2$/);
  await expect(page.locator('#chapter-3')).toBeHidden();
});

test('existing story and career progress survive round trips and replay',async({page,context})=>{
  const storyKey='emscodesim.station24.story.v1',careerKey='emscodesim.harbor-city.v1';
  await page.goto('/stories/station-24/episode-1/?play=1');
  await page.evaluate(({storyKey,careerKey})=>{
    localStorage.setItem(storyKey,JSON.stringify(['winter-rescue-coordination','future-episode-id']));
    localStorage.setItem(careerKey,JSON.stringify({radio:{count:4,best:11},handoff:{count:2,best:3},rig:{count:1,best:5}}));
  },{storyKey,careerKey});
  await page.reload();
  const other=await context.newPage();
  await other.goto('/stories/station-24/episode-5/?play=1');
  await other.locator('.s24-choice').nth(2).click();
  await other.getByRole('button',{name:'Next decision'}).click();
  await other.locator('.s24-choice').nth(0).click();
  await other.getByRole('button',{name:'Complete assignment'}).click();
  await page.getByRole('link',{name:'Inspect all six compartments with Morgan'}).click();
  await page.locator('#start').click();
  for(let i=0;i<6;i++){
    if(i)await page.locator('#zones button:not(:disabled)').first().click();
    await page.locator('#flag').click();
    await page.locator('#ack').click();
  }
  await page.locator('#finish').click();
  await page.locator('#story-return').click();
  await expect(page.locator('#chapter-3')).toBeVisible();
  const read=()=>page.evaluate(({storyKey,careerKey})=>({story:JSON.parse(localStorage.getItem(storyKey)),career:JSON.parse(localStorage.getItem(careerKey))}),{storyKey,careerKey});
  const saved=await read();
  expect(saved.story).toEqual(expect.arrayContaining(['winter-rescue-coordination','future-episode-id','quiet-house-observations','first-day-rig']));
  expect(saved.career).toEqual({radio:{count:4,best:11},handoff:{count:2,best:3},rig:{count:2,best:5}});
  await page.getByRole('button',{name:'Replay this mission'}).click();
  await expect(page.locator('#chapter-3')).toBeHidden();
  const replayed=await read();
  expect(replayed.story).toEqual(expect.arrayContaining(['winter-rescue-coordination','future-episode-id','quiet-house-observations']));
  expect(replayed.story).not.toContain('first-day-rig');
  expect(replayed.career).toEqual(saved.career);
  await other.close();
});

test('story hub links, viewport layout and keyboard navigation',async({page})=>{
  await page.goto('/stories/station-24/');
  await page.locator('a[href*="episode-1/?play=1"]').first().click();
  await expect(page).toHaveURL(/episode-1\/\?play=1/);
  const panel=page.locator('.s24-mission');
  await panel.locator('.s24-choice').first().focus();
  await page.keyboard.press('Enter');
  await expect(panel.locator('.s24-feedback')).toContainText('Confirmed');
  await expect(panel.getByRole('button',{name:'Next decision'})).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.goto('/harbor-city.html');
  await expect(page.locator('a[href="/stories/station-24/"]').first()).toBeVisible();
});

test('holiday companion is optional, returns to the exact story checkpoint, and records only completed assignments',async({page})=>{
  await page.goto('/stories/station-24/episode-6/?play=1');
  await expect(page.locator('#chapter-3')).toBeHidden();
  await page.getByRole('link',{name:/Optional parallel assignment: Unit 24/}).click();
  await expect(page).toHaveURL(/harbor-holiday-shift\.html\?story=holiday-shift-listen/);
  await expect(page.locator('#story-return')).toBeHidden();
  await page.locator('#start').click();
  await page.locator('#choices button').nth(0).click();
  await expect(page.locator('#feedback')).toContainText('Try a different response');
  await expect(page.locator('#next')).toBeHidden();
  expect(await page.evaluate(()=>localStorage.getItem('emscodesim.harbor-city.holiday.v1'))).toBeNull();
  for(const i of [1,2,0]){await page.locator('#choices button').nth(i).click();await page.locator('#next').click();}
  await expect(page.locator('#result')).toBeVisible();
  await expect(page.locator('#save-status')).toContainText('Completed 1 time');
  await expect(page.locator('#story-return')).toBeVisible();
  await page.locator('#story-return').click();
  await expect(page).toHaveURL(/episode-6\/\?play=1#chapter-2$/);
  await expect(page.locator('#chapter-3')).toBeHidden();
  await page.locator('.s24-choice').nth(1).click();
  await page.getByRole('button',{name:'Next decision'}).click();
  await page.locator('.s24-choice').nth(2).click();
  await page.getByRole('button',{name:'Complete assignment'}).click();
  await expect(page.locator('#chapter-3')).toBeVisible();
  await page.getByRole('button',{name:'Continue the story'}).click();
  await expect(page).toHaveURL(/#chapter-3$/);
  await page.reload();
  await expect(page.locator('#chapter-6')).toBeVisible();
  for(const image of await page.locator('main img').all()){
    await image.scrollIntoViewIfNeeded();
    await expect.poll(()=>image.evaluate(x=>x.complete && x.naturalWidth>0)).toBe(true);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.goto('/harbor-city.html');
  await page.getByRole('link',{name:'Play holiday check-in'}).click();
  await page.locator('#start').click();
  for(const i of [1,2,0]){await page.locator('#choices button').nth(i).click();await page.locator('#next').click();}
  await expect(page.locator('#story-return')).toBeHidden();
  await expect(page.locator('#save-status')).toContainText('Completed 2 times');
  await page.locator('#replay').click();
  await expect(page.locator('#result')).toBeHidden();
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('emscodesim.harbor-city.holiday.v1')))).toBe(2);
});


test('New Year companion is optional, returns to the exact story checkpoint, and records only completed assignments',async({page})=>{
  await page.goto('/stories/station-24/episode-7/?play=1');
  await expect(page.locator('#chapter-3')).toBeHidden();
  await page.getByRole('link',{name:/Optional parallel assignment: Unit 24/}).click();
  await expect(page).toHaveURL(/harbor-new-year-shift\.html\?story=morning-after-witnesses/);
  await expect(page.locator('#story-return')).toBeHidden();
  await page.locator('#start').click();
  await page.locator('#choices button').nth(0).click();
  await expect(page.locator('#feedback')).toContainText('separate the two accounts');
  await expect(page.locator('#next')).toBeHidden();
  expect(await page.evaluate(()=>localStorage.getItem('emscodesim.harbor-city.new-year.v1'))).toBeNull();
  for(const i of [1,2,0]){await page.locator('#choices button').nth(i).click();await page.locator('#next').click();}
  await expect(page.locator('#result')).toBeVisible();
  await expect(page.locator('#save-status')).toContainText('Completed 1 time');
  await expect(page.locator('#story-return')).toBeVisible();
  await page.locator('#story-return').click();
  await expect(page).toHaveURL(/episode-7\/\?play=1#chapter-2$/);
  await expect(page.locator('#chapter-3')).toBeHidden();
  await page.locator('.s24-choice').nth(1).click();
  await page.getByRole('button',{name:'Next decision'}).click();
  await page.locator('.s24-choice').nth(0).click();
  await page.getByRole('button',{name:'Complete assignment'}).click();
  await expect(page.locator('#chapter-3')).toBeVisible();
  await page.getByRole('button',{name:'Continue the story'}).click();
  await expect(page).toHaveURL(/#chapter-3$/);
  await page.reload();
  await expect(page.locator('#chapter-6')).toBeVisible();
  for(const image of await page.locator('main img').all()){
    await image.scrollIntoViewIfNeeded();
    await expect.poll(()=>image.evaluate(x=>x.complete && x.naturalWidth>0)).toBe(true);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.goto('/harbor-city.html');
  await page.getByRole('link',{name:'Play morning after'}).click();
  await page.locator('#start').click();
  for(const i of [1,2,0]){await page.locator('#choices button').nth(i).click();await page.locator('#next').click();}
  await expect(page.locator('#story-return')).toBeHidden();
  await expect(page.locator('#save-status')).toContainText('Completed 2 times');
  await page.locator('#replay').click();
  await expect(page.locator('#result')).toBeHidden();
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('emscodesim.harbor-city.new-year.v1')))).toBe(2);
});

