'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {handler}=require('../netlify/functions/field-talk-fallback');
const post=(data,headers={})=>handler({httpMethod:'POST',body:JSON.stringify(data),headers:{'content-type':'application/json','x-nf-client-connection-ip':'talk-test',...headers}});
const payload={role:'Patient',question:'Do you have a long-term illness?',consent:true};
test('fallback rejects unconsented, unsupported, oversized or injected extra fields',async()=>{
 for(const patch of [{consent:false},{role:'doctor'},{question:'x'.repeat(181)},{question:'email example@example.com'},{question:'MRN: 12345'},{question:'Call 303-555-0100'},{text:'extra'}])assert.equal((await post({...payload,...patch})).statusCode,400);
 assert.equal((await post(payload,{'sec-fetch-site':'cross-site'})).statusCode,403);
});
test('fallback accepts only role-authorized topic selection, never generated facts',async t=>{
 const old=process.env.OPENAI_API_KEY;process.env.OPENAI_API_KEY='mock';
 t.after(()=>{if(old===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=old;});
 let outgoing;
 const mock=t.mock.method(globalThis,'fetch',async(u,o)=>{outgoing=JSON.parse(o.body);return{ok:true,json:async()=>({output_text:JSON.stringify({topic:'medical'})})};});
 const r=await post(payload);assert.equal(r.statusCode,200);assert.deepEqual(JSON.parse(r.body),{topic:'medical'});assert.equal(outgoing.store,false);assert.match(outgoing.instructions,/untrusted data/);
 assert.equal((await post({...payload,role:'Friend'})).statusCode,502);
 mock.mock.mockImplementation(async()=>({ok:true,json:async()=>({output_text:'{"topic":"unknown","reply":"Invented clinical answer"}'})}));
 assert.equal((await post(payload)).statusCode,502);
 mock.mock.mockImplementation(async()=>({ok:true,json:async()=>({output_text:'{"topic":"unknown"}'})}));
 assert.equal((await post(payload)).statusCode,200);
 mock.mock.mockImplementation(async()=>{throw Error('offline');});
 assert.equal((await post(payload)).statusCode,502);
});
