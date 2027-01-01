'use strict';
const assert=require('node:assert/strict');
const world=require('../harbor-city-living.js');
let leaves=0;
function walk(state){
 assert(state.metrics.every(n=>Number.isInteger(n)&&n>=0&&n<=100));
 assert(Object.values(state.bonds).every(n=>Number.isInteger(n)&&n>=0&&n<=100));
 assert.deepEqual(world.restore({version:1,history:state.history}),state);
 if(state.history.length===world.events.length){leaves++;assert.equal(world.apply(state,0),state);assert.equal(Object.keys(state.districts).length,6);return;}
 for(let i=0;i<world.events[state.history.length].choices.length;i++)walk(world.apply(state,i));
}
walk(world.fresh());
assert.equal(leaves,729);
assert.equal(world.restore({version:1,history:[0,99,2]}).history.length,1);
assert.deepEqual(world.restore(null),world.fresh());
assert.equal(world.apply(world.fresh(),-1).history.length,0);
console.log('Harbor City living world: '+leaves+' complete paths passed.');
