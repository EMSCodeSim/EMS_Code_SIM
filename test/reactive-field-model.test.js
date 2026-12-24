'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({});
for(const f of ['reactive-model.js','model.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../patient-simulator-v3',f),'utf8'),ctx);
const run=code=>JSON.parse(vm.runInContext('JSON.stringify('+code+')',ctx));
test('standard reviewed model remains the default and the three lab variants are deterministic',()=>{
 const x=run("(()=>{const base=condition(newCall());const a=newCall('A'),b=newCall('A');a.time=b.time=240;return {base,left:condition(a),right:condition(b),invalid:newCall('not-a-case').reactiveVariant}})()");
 assert.equal(x.base.sat,89);assert.equal(x.base.pulse,120);assert.equal(x.base.rr,32);
 assert.equal(x.invalid,null);assert.deepEqual(x.left,x.right);
});
test('same authorized treatment produces distinct responsive, recurrent and refractory teaching trajectories',()=>{
 const x=run("['A','B','C'].map(id=>{const c=newCall(id);c.started.bronchodilator=20;c.started.oxygen=20;c.time=240;const early=condition(c);c.time=720;const later=condition(c);return {early,later}})");
 assert.equal(x[0].early.stage,'Improving');assert.equal(x[0].later.stage,'Improving');
 assert.equal(x[1].early.stage,'Improving');assert.ok(x[1].later.latent.fatigue>x[1].early.latent.fatigue);
 assert.ok(x[1].later.latent.obstruction>x[1].early.latent.obstruction);
 assert.ok(x[2].early.critical||x[2].early.failing);assert.equal(x[2].later.arrest,true);
});
test('oxygenation alone cannot remove obstruction, fatigue or ventilatory impairment',()=>{
 const x=run("(()=>{const a=newCall('A'),b=newCall('A');b.started.oxygen=30;a.time=b.time=360;return {initial:condition(newCall('A')),without:condition(a),with:condition(b)}})()");
 assert.ok(x.with.sat>x.without.sat);assert.equal(x.with.latent.obstruction,x.without.latent.obstruction);
 assert.equal(x.with.latent.fatigue,x.without.latent.fatigue);assert.equal(x.with.latent.ventilation,x.without.latent.ventilation);
 assert.ok(x.with.latent.ventilation<x.initial.latent.ventilation);
});
test('arrest interrupts unfinished actions and simulated assisted breaths do not restore spontaneous ventilation',()=>{
 const x=run("(()=>{const c=newCall('C');while(advance(c,c.time+60)){};const stop=condition(c);const before=c.time;const action=act(c,'monitor');c.bvm={effective:5,oxygenBreaths:5,supportedSeconds:30,rise:true};c.time+=30;return {stop,supported:condition(c),before,action:action||null,events:c.events.length}})()");
 assert.equal(x.stop.arrest,true);assert.equal(x.stop.rr,0);assert.equal(x.action,null);
 assert.equal(x.supported.arrest,true);assert.equal(x.supported.rr,0);assert.equal(x.supported.supported,true);
 assert.equal(x.stop.latent.obstruction,x.supported.latent.obstruction);assert.ok(x.supported.sat>=x.stop.sat);
});
test('partner oxygen completion overlaps actions; no free credit before completion',()=>{
 const x=run("(()=>{const c=newCall('B');const task=delegate(c,'oxygen');advance(c,10);const early=condition(c);const pending=Boolean(c.pending);advance(c,25);return {early,pending,start:c.started.oxygen,task:task.result,late:condition(c)}})()");
 assert.equal(x.pending,true);assert.equal(x.start,15);assert.equal(x.task.time,15);assert.equal(x.task.partner,true);
 assert.ok(x.late.latent.obstruction>=x.early.latent.obstruction);
});

test('authored equipment interruption changes oxygenation but not airway or fatigue; connection restoration recovers delivery',()=>{
 const x=run("(()=>{const a=newCall('B'),b=newCall('B');a.started.oxygen=b.started.oxygen=20;a.time=b.time=180;b.reactiveOxygenGaps=[{start:90}];const interrupted=condition(b),connected=condition(a);b.reactiveOxygenGaps[0].end=180;a.time=b.time=250;return {interrupted,connected,restored:condition(b),continuous:condition(a)}})()");
 assert.ok(x.interrupted.sat<x.connected.sat);assert.equal(x.interrupted.latent.obstruction,x.connected.latent.obstruction);assert.equal(x.interrupted.latent.fatigue,x.connected.latent.fatigue);
 assert.ok(x.restored.sat>=x.interrupted.sat);assert.equal(x.restored.latent.ventilation,x.continuous.latent.ventilation);
});
