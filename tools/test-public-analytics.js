'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const {instrumentHtml,EXCLUDED} = require('./public-analytics');
const tracker = fs.readFileSync(path.join(__dirname,'../privacy-controls.js'),'utf8');
const sample = '<!doctype html><html><head><title>Training</title><script defer src="/privacy-controls.js"></script></head><body></body></html>';
for (const [file,expected] of [['index.html','/'],['vitals/index.html','/vitals/'],['quiz/daily_sim.html','/quiz/daily_sim.html'],['patient-simulator-v2/index.html','/patient-simulator-v2/'],['games/ambulance-rush/index.html','/games/ambulance-rush/']]) {
 const html=instrumentHtml(sample,file);
 assert.equal(html.page,expected);
 assert.equal((html.html.match(/privacy-controls\.js/g)||[]).length,1);
 assert.equal(instrumentHtml(html.html,file).html.replace(/\s+/g,' '),html.html.replace(/\s+/g,' '));
}
for(const file of EXCLUDED)assert.equal(instrumentHtml(sample,file).tracked,false);
assert.equal(instrumentHtml('<meta http-equiv="refresh" content="0;url=/"><title>Redirect</title>','redirect.html').tracked,false);
assert.equal(instrumentHtml('<html><title>Implicit head</title><main>Game</main>','game.html').tracked,true);
function run(url,page,settings={}){
 const events=[],ga=[],listeners={},location=new URL(url);
 const ctx={location,URL,URLSearchParams,Uint8Array,Date,crypto:require('node:crypto').webcrypto,
 navigator:{doNotTrack:settings.dnt?'1':'0',globalPrivacyControl:!!settings.gpc},
 sessionStorage:{getItem:()=>null,setItem:()=>{}},
 document:{currentScript:{dataset:{rbcPage:page}},referrer:'https://example.org/private?q=secret',createElement:()=>({}),head:{appendChild(){}},addEventListener:(e,f)=>listeners[e]=f},
 fetch:(url,options)=>{events.push(JSON.parse(options.body));return Promise.resolve({ok:true});},console,gtag:(...args)=>ga.push(args)};
 ctx.window=ctx;ctx.top=ctx;ctx.self=ctx;
 vm.runInNewContext(tracker,ctx);vm.runInNewContext(tracker,ctx);
 return {events,ga};
}
for(const [url,page] of [['https://emscodesim.com/vitals/bp.html?secret=patient-name#private','/vitals/bp.html'],['https://emscodesim.com/skills-session','/skills-session.html'],['https://emscodesim.com/patient-simulator-v2','/patient-simulator-v2/']]){
 const {events,ga}=run(url,page);
 assert.equal(events.length,1);assert.equal(events[0].path,page);
 assert.equal(ga.filter(x=>x[0]==='config').length,1);
 assert(!JSON.stringify([events,ga]).includes('patient-name'));
 assert(!JSON.stringify([events,ga]).includes('/private'));
}
for(const [url,page,opts] of [['https://emscodesim.com/vitals/bp.html','/vitals/bp.html',{dnt:true}],['https://emscodesim.com/vitals/bp.html','/vitals/bp.html',{gpc:true}],['https://preview.netlify.app/vitals/bp.html','/vitals/bp.html',{}],['https://emscodesim.com/ems-report-writing-admin.html','/ems-report-writing-admin.html',{}],['https://emscodesim.com/department/dashboard',undefined,{}]]){
 const {events,ga}=run(url,page,opts);assert.equal(events.length,0);assert.equal(ga.length,0);
}
console.log('PASS: public build coverage, canonical paths, duplicate protection, privacy opt-outs, private pages, no query/referrer leakage, both trackers.');
