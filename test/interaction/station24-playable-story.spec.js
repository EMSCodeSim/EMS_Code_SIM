'use strict';
const { test, expect } = require('@playwright/test');

const episodes=[{n:1,next:3,choices:[0,1]},{n:2,next:2,choices:[0,2]},{n:3,next:3,choices:[1,2]},{n:4,next:3,choices:[0,1]},{n:5,next:3,choices:[2,0]}];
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
