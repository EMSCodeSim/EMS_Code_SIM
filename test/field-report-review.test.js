'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {handler}=require('../netlify/functions/field-report-review');
const request={kind:'radio',report:'Fictional adult with difficulty breathing. Increasing effort; oxygen started. ETA four minutes.',time:70,actions:[{key:'oxygen',time:50}],findings:[{label:'Primary survey',value:'Speaking in short phrases.',time:20,source:'Student'}],consent:true};
const post=(data,headers={})=>handler({httpMethod:'POST',body:JSON.stringify(data),headers:{'content-type':'application/json','x-nf-client-connection-ip':'report-test',...headers}});
const report={concern:'present',findings:'unclear',trend:'present',care:'present',response:'missing',etaNeeds:'present',evidenceMatch:'insufficient_evidence',evidenceDetail:'none',priority:'response',clarity:'clear'};
test('requires consent and bounded report context; blocks cross-site and extra fields',async()=>{
  for(const b of [{consent:false},{consent:undefined},{kind:'other'},{report:''},{report:'x'.repeat(1601)},{actions:[{key:'oxygen',time:71}]},{findings:[{label:'x',source:'Unknown',value:'a',time:2}]},{extra:'private'}])assert.equal((await post({...request,...b})).statusCode,400);
  assert.equal((await post(request,{'sec-fetch-site':'cross-site'})).statusCode,403);
  assert.equal((await handler({httpMethod:'GET'})).statusCode,405);
});
test('provider receives only consented fictional text and explicit observations; output is restricted to classifications',async t=>{
 const old=process.env.OPENAI_API_KEY;process.env.OPENAI_API_KEY='mock';
 t.after(()=>{if(old===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=old;});
 let sent;const mock=t.mock.method(globalThis,'fetch',async(url,opts)=>{sent=JSON.parse(opts.body);return{ok:true,json:async()=>({output_text:JSON.stringify(report)})};});
 const r=await post(request);assert.equal(r.statusCode,200);assert.deepEqual(JSON.parse(r.body),report);
 assert.equal(sent.store,false);assert.match(sent.instructions,/untrusted data/);
 assert.deepEqual(JSON.parse(sent.input),{kind:request.kind,report:request.report,time:request.time,actions:request.actions,findings:request.findings});
 mock.mock.mockImplementation(async()=>({ok:true,json:async()=>({output_text:JSON.stringify({...report,response:'Give medication immediately'})})}));
 assert.equal((await post(request)).statusCode,502);
 mock.mock.mockImplementation(async()=>({ok:true,json:async()=>({output_text:JSON.stringify({...report,priority:'concern'})})}));
 assert.equal((await post(request)).statusCode,502);
 mock.mock.mockImplementation(async()=>({ok:true,json:async()=>({output_text:JSON.stringify({...report,evidenceMatch:'possible_mismatch'})})}));
 assert.equal((await post(request)).statusCode,502);
 mock.mock.mockImplementation(async()=>{throw Error('offline');});
 assert.equal((await post(request)).statusCode,502);
});
