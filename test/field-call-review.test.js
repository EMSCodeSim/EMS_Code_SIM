'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {handler} = require('../netlify/functions/field-call-review.js');
const payload={elapsed:60,times:[15,35,null,null,null,null,null,null,null,null,null,null],partner:[1],changes:Array(5).fill(null),attempts:0,effective:0};
const post = (data,ip='sample')=>handler({httpMethod:'POST',body:JSON.stringify(data),headers:{'content-type':'application/json','x-nf-client-connection-ip':ip}});

test('rejects extra fields, invalid timestamps, excessive credit and non-POST requests',async()=>{
  assert.equal((await handler({httpMethod:'GET'})).statusCode,405);
  for(const patch of [{text:'private'},{times:['hello',...payload.times.slice(1)]},{elapsed:1},{effective:1},{partner:[4]}]){
    assert.equal((await post({...payload,...patch})).statusCode,400);
  }
});

test('limits submissions and returns coaching only, never an AI grade',async t=>{
  const old=process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY='mock';
  t.after(()=>{if(old===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=old;});
  const feedback={review:'1',practice:'0',question:'1',strength:'0',improvement:'0'};
  let sent;
  const mock=t.mock.method(globalThis,'fetch',async(url,options)=>{
    sent=JSON.parse(options.body);
    return {ok:true,json:async()=>({output:[{content:[{type:'output_text',text:JSON.stringify({...feedback,grade:100})}]}]})};
  });
  const returned=JSON.parse((await post(payload)).body);
  assert.equal(returned.review,'ABC check at 00:15 → Partner • Baseline pulse and saturation at 00:35.');
  assert.ok(!('grade' in returned));
  assert.equal(returned.strengths.length,2);
  assert.equal(returned.improvements.length,3);
  assert.equal(returned.improvements[0],returned.improvement);
  assert.match(returned.practice,/lung assessment/);
  assert.match(returned.strength,/ABC check at 00:15/);
  assert.match(returned.improvement,/no recorded Lung assessment/);
  assert.equal(sent.store,false);
  assert.deepEqual(JSON.parse(sent.input).record.objectives[1],{action:'Baseline pulse and saturation',seconds:35,partner:true});
  mock.mock.mockImplementation(async()=>({ok:true,json:async()=>({output_text:JSON.stringify({...feedback,practice:'unsupported advice'})})}));
  assert.equal((await post(payload)).statusCode,502);
  mock.mock.mockImplementation(async()=>{throw Error('offline');});
  for(let i=0;i<6;i++)assert.equal((await post(payload)).statusCode,502);
  assert.equal((await post(payload)).statusCode,429);
});
