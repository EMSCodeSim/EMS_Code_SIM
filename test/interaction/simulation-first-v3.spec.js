const {test,expect}=require('@playwright/test');
async function start(page){
 await page.goto('/patient-simulator-v3/');await page.click('#arrive');await page.click('#contactNow');
 if((await page.locator('#watch').innerText()).includes('Skip'))await page.click('#watch');
 await page.click('[data-workspace=assess]');await page.getByRole('button',{name:'Physical exam / manual vitals'}).click();
}
test('visual pupil exam requires applying and removing light and records only learner finding',async({page})=>{
 await start(page);await page.click('[data-zone=head]');await page.click('[data-exam=eyeLeft]');
 await expect(page.locator('#examFinding')).toHaveText('');
 await expect(page.locator('#penlight span')).toHaveCount(2);
 await expect(page.locator('#penlight .lit')).toHaveCount(0);
 await expect(page.locator('#examTask details')).toHaveJSProperty('open',false);
 await expect(page.getByRole('button',{name:'Record finding',exact:true})).toBeDisabled();
 await page.getByRole('button',{name:'Only the illuminated pupil constricts',exact:true}).click();
 await page.click('#pupilLight');
 await expect(page.locator('#penlight')).toHaveClass('illuminated');
 await expect(page.locator('#penlight [data-eye=Left]')).toHaveClass('lit');
 await expect(page.locator('#penlight [data-eye=Right]')).not.toHaveClass('lit');
 await expect(page.getByRole('button',{name:'Record finding',exact:true})).toBeDisabled();
 await page.click('#pupilLight');await expect(page.locator('#penlight')).not.toHaveClass('illuminated');
 await expect(page.locator('#clock')).toHaveText('+00:00');await expect(page.locator('#chartCount')).toHaveText('0 findings');
 await page.click('#saveExam');await expect(page.locator('#examFinding')).toHaveText('Your pupil finding • Only the illuminated pupil constricts');
 await expect(page.locator('#clock')).toHaveText('+00:05');await expect(page.locator('#chartCount')).toHaveText('1 finding');
 await page.click('[data-exam=eyeRight]');await page.click('#pupilLight');await page.locator('#examTask details summary').click();
 await expect(page.locator('#examTask details p')).toHaveText('Both pupils constrict while the light is applied.');
 await page.click('#examClose');await page.click('#closeFieldAssessment');await expect(page.locator('#clock')).toHaveText('+00:05');
 await expect(page.locator('#chartCount')).toHaveText('1 finding');
 page.once('dialog',d=>d.accept());await page.click('#endIncomplete');
 await expect(page.locator('#examLog')).toContainText('Your pupil finding • Only the illuminated pupil constricts');
 await expect(page.locator('#examLog')).toContainText('Simulated exam: Left pupil constricts. The opposite pupil constricts with it.');
});
test('skin color body-map opens the actual patient still instead of text findings',async({page})=>{
 await start(page);await page.click('[data-zone=skin]');await page.click('[data-exam=color]');
 await expect(page.locator('#fieldAssessment')).toBeVisible();await expect(page.locator('#fieldObservationRows .observation-visual img')).toBeVisible();
 await expect(page.locator('#fieldObservationRows .observation-visual details')).toHaveJSProperty('open',false);
 await expect(page.locator('#fieldObservationRows .quick-picks button[aria-pressed=true]')).toHaveCount(0);
 await expect(page.locator('#clock')).toHaveText('+00:05');await expect(page.locator('#chartCount')).toHaveText('0 findings');
});
test('successful auscultation does not reveal descriptive sound answers unless requested',async({page})=>{
 // Model successful browser playback without relying on a headless audio device.
 await page.addInitScript(()=>{HTMLMediaElement.prototype.play=function(){return Promise.resolve();};});
 await start(page);await page.click('[data-zone=chest]');await page.click('[data-exam=lungs]');
 await page.click('#left');await expect(page.locator('#description')).toHaveText('Left • Listening…');
 await page.click('#right');await expect(page.locator('#description')).toHaveText('Right • Listening…');
 await expect(page.locator('#display')).toHaveText('2 of 2 sides assessed');
 await page.click('#transcript');await page.click('#left');
 await expect(page.locator('#description')).toContainText('Musical whistle');
 await page.selectOption('#answer','Bilateral wheezing');await page.click('#record');
 await expect(page.locator('#finding')).toContainText('Your lung finding: Bilateral wheezing');
});
