'use strict';
const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const root=path.resolve(__dirname,'..',process.argv.includes('--dist')?'dist':'.');
const pages=[
  "index.html",
  "emt-prep.html",
  "quiz/index.html",
  "emt-flashcards.html",
  "vitals/index.html",
  "vitals/scenario-launcher.html",
  "ems-training-library.html",
  "ems-training-tools.html",
  "nremt-cognitive-prep.html",
  "stories/station-24/index.html",
  "harbor-city.html",
  "jobs/index.html",
  "ems-career-growth.html",
  "ems-wellness.html",
  "ems-retirement.html"
];
for(const p of pages){const h=fs.readFileSync(path.join(root,p),'utf8');assert.equal((h.match(/class="emsc-crew-note"/g)||[]).length,1,p);assert.equal((h.match(/href="\/styles\/emscodesim-crew\.css"/g)||[]).length,1,p);assert.match(h,/src="\/images\/mascots\/(rookie|crew)\.webp" alt="" width="\d+" height="\d+" loading="lazy"/,p);}
for(const p of ['rookie','crew']){const b=fs.readFileSync(path.join(root,'images','mascots',p+'.webp'));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.readUInt32LE(4)+8,b.length);}
assert.ok(fs.readFileSync(path.join(root,'styles','emscodesim-crew.css'),'utf8').includes('.emsc-crew-note'));console.log('Verified EMSCodeSim Crew assets and '+pages.length+' page integrations.');
