'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const route='/games/ambulance-rush/';
const tileMs=245;
const keyFor=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'];

async function start(page, random) {
  // Deterministic game seed and a manually stepped animation clock. Only
  // browser-test contexts are affected; gameplay still uses real animation frames.
  await page.addInitScript(seed=>{
    Math.random=()=>seed;
    let now=1000, serial=0;
    const frames=new Map();
    window.requestAnimationFrame=callback=>{const id=++serial;frames.set(id,callback);return id};
    window.cancelAnimationFrame=id=>frames.delete(id);
    window.stepArcade=ms=>{
      while(ms>0){
        const amount=Math.min(ms,16);now+=amount;ms-=amount;
        const callbacks=[...frames.values()];frames.clear();
        for(const callback of callbacks)callback(now);
      }
    };
  },random);
  await page.goto(route);
  await expect(page.locator('h1')).toContainText('ARCADE 4.0');
  await expect(page.getByText('Fictional arcade exercise only.',{exact:false})).toBeVisible();
  await expect(page.locator('#levels button').nth(0)).toBeEnabled();
  await expect(page.locator('#levels button').nth(1)).toBeDisabled();
  await page.locator('#start').click();
  await expect(page.locator('#dispatch')).toBeVisible();
  await page.locator('#respond').click();
  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#board')).toHaveAttribute('data-position','1,1');
  await page.evaluate(()=>window.stepArcade(1));
}
async function step(page, direction, count=1) {
  // The same keyboard path works when the phone-size canvas has touch input.
  await page.keyboard.press(keyFor[direction]);
  for(let i=0;i<count;i++)await page.evaluate(ms=>window.stepArcade(ms),tileMs);
}
async function pos(page, value){await expect(page.locator('#board')).toHaveAttribute('data-position',value)}
async function fit(page) {
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  for(const id of ['#pause','#drivePad button[data-dir="0"]','#drivePad button[data-dir="3"]']){
    const box=await page.locator(id).boundingBox();expect(box).not.toBeNull();expect(box.height).toBeGreaterThanOrEqual(44);
  }
}

test('Ambulance Rush Arcade: full patient and transport mission, power-ups, pause, level unlock and reload',async({page})=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await start(page,.7);
  await fit(page);
  await expect(page.locator('#dispatchText')).toContainText('Pediatric respiratory distress');
  // Use the actual direction button for the first turn, then exercise the pause.
  await page.getByRole('button',{name:'Drive right'}).click();
  await page.evaluate(ms=>window.stepArcade(ms),tileMs);
  await pos(page,'2,1');
  await expect(page.locator('#power')).toContainText('SIRENS');
  await page.locator('#pause').click();
  await page.evaluate(()=>window.stepArcade(1000));
  await pos(page,'2,1');
  await expect(page.locator('#pause')).toContainText('Resume');
  await page.locator('#pause').click();
  await step(page,1,1);
  await pos(page,'3,1');
  await expect(page.locator('#message')).toContainText('Extra life collected');
  // A heart never grows the maximum beyond four.
  expect((await page.locator('#hits').innerText()).match(/❤️/g)).toHaveLength(4);
  await step(page,1,10);
  await pos(page,'13,1');
  // Exercise swiping over the map (pointer events, not game-state mutation).
  await page.locator('#board').scrollIntoViewIfNeeded();
  const box=await page.locator('#board').boundingBox();
  await page.mouse.move(box.x+30,box.y+30);
  await page.mouse.down();
  await page.mouse.move(box.x+30,box.y+100,{steps:4});
  await page.mouse.up();
  await expect(page.locator('#message')).toContainText('Next turn: DOWN');
  await page.evaluate(ms=>window.stepArcade(ms),tileMs*6);
  await expect(page.locator('#patient')).toBeVisible();
  await expect(page.locator('#patientText')).toContainText('SpO₂ 96%');
  await page.locator('#choose').click();
  await expect(page.locator('#transport')).toBeDisabled();
  await page.getByRole('button',{name:/Riverside Community ED/}).click();
  await expect(page.locator('#transport')).toBeEnabled();
  await page.locator('#transport').click();
  await page.evaluate(()=>window.stepArcade(1));
  await pos(page,'1,1');await expect(page.locator('#board')).toHaveAttribute('data-destination','1,15');
  await step(page,2,14);
  await expect(page.locator('#finish')).toBeVisible();
  await expect(page.locator('#results')).toContainText('Hospital choice: 400/400');
  await expect(page.locator('#results')).toContainText('local protocols and medical control');
  expect(await page.evaluate(()=>localStorage.getItem('ambulanceRushUnlocked'))).toBe('2');
  await page.locator('#cityMenu').click();
  await expect(page.locator('#levels button').nth(1)).toBeEnabled();
  await expect(page.locator('#levels button').nth(2)).toBeDisabled();
  await page.reload();
  await expect(page.locator('#levels button').nth(1)).toBeEnabled();
  await page.locator('#levels button').nth(1).click();
  await expect(page.locator('#levels button').nth(1)).toHaveClass(/selected/);
  expect(errors).toEqual([]);
});

test('Ambulance Rush Arcade: collision removes lives, heart restores only one, game remains playable',async({page})=>{
  await start(page,.75);
  await step(page,2,14);
  await pos(page,'1,15');
  expect((await page.locator('#hits').innerText()).match(/❤️/g)).toHaveLength(3);
  await step(page,0,14);
  await pos(page,'1,1');
  expect((await page.locator('#hits').innerText()).match(/❤️/g)).toHaveLength(1);
  await step(page,1,1);
  await expect(page.locator('#power')).toContainText('SIRENS');
  await step(page,1,1);
  await pos(page,'3,1');
  expect((await page.locator('#hits').innerText()).match(/❤️/g)).toHaveLength(2);
  await expect(page.locator('#message')).toContainText('Extra life collected');
  await expect(page.locator('#game')).toBeVisible();
});

test('Ambulance Rush Arcade: randomized roadblocks preserve all destination routes and accessible power-ups',()=>{
  const file=path.resolve(__dirname,'../../games/ambulance-rush/maze.js');
  const source=fs.readFileSync(file,'utf8').replace(/\}\)\(\);\s*$/,"globalThis.model={begin,drive,road,routeExists,setLevel:n=>level=n,get:()=>({roadblocks:[...roadblocks],powerups:[...powerups]})};})();");
  const marker=()=>({dataset:{},classList:{toggle(){}},replaceChildren(){},appendChild(){},addEventListener(){},textContent:'',querySelectorAll(){return[]}});
  let variations=new Set();
  for(let seed=1;seed<=24;seed++){
    let rng=seed;const math=Object.create(Math);math.random=()=>{rng=(rng*1664525+1013904223)>>>0;return rng/2**32};
    const elements={};const context={Math:math,localStorage:{getItem:()=>null,setItem(){}},document:{getElementById:id=>elements[id]??=marker(),createElement:marker,querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},requestAnimationFrame:()=>1,cancelAnimationFrame(){}};
    vm.createContext(context);vm.runInContext(source,context);
    for(let level=1;level<=5;level++){
      const model=context.model;model.setLevel(level);model.begin();model.drive('scene');
      const {roadblocks,powerups}=model.get();expect(roadblocks.length).toBeGreaterThan(0);expect(roadblocks.length).toBeLessThanOrEqual(Math.min(2+level,7));variations.add(roadblocks.join('|'));
      for(const [x,y] of [[13,7],[1,15],[15,1],[15,15],[9,15],[15,9]])expect(model.routeExists({x:1,y:1},{x,y})).toBe(true);
      expect(powerups).toHaveLength(2);for(const [key,type] of powerups){const[x,y]=key.split(',').map(Number);expect(['siren','heart']).toContain(type);expect(model.routeExists({x:1,y:1},{x,y})).toBe(true)}
    }
  }
  expect(variations.size).toBeGreaterThan(5);
});
