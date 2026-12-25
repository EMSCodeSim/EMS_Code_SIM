'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {buildDecisionQuality}=require('../patient-simulator-v3/decision-quality.js');
test('complete objectives still generate specific decision review with actual time deltas and no competency score',()=>{
 const events=[{time:20,fieldPart:'airway',examId:'field-airway'},{time:25,fieldPart:'breathing',examId:'field-breathing'},{time:55,examId:'respirations',estimate:34,rr:34},{time:60,fieldPart:'circulation',examId:'field-circulation'},{time:75,key:'monitor'},{time:80,key:'als'},{time:90,key:'oxygen'},{time:120,critical:true},{time:185,key:'bronchodilator',critical:true},{time:235,key:'transport',critical:true},{time:250,fieldPart:'breathing',examId:'field-breathing',critical:true},{time:260,fieldPart:'circulation',examId:'field-circulation',impression:'Improving'},{time:270,key:'monitor',partner:true}];
 const readings=[{key:'rr',value:'34/min',time:55},{key:'spo2',value:'88%',time:75},{key:'spo2',value:'94%',time:270},{key:'rr',value:'31/min',time:270}];
 const checks=Array(9).fill(null);checks[0]=['ABC',events[3]];checks[8]=['Repeat',events[11]];
 const quality=buildDecisionQuality({events,readings,contact:{time:15},assignments:[{assigned:75,result:{}}],ended:500,trip:{reports:[{time:300}]},transferred:true,checks});
 const row=k=>quality.rows.find(r=>r.key===k);
 assert.equal(quality.gaps,0);assert.ok(quality.priorities.length>0);
 assert.match(row('priority').feedback,/01:05 after contact/);
 assert.match(row('priority').feedback,/88% at 01:15/);
 assert.match(row('response').evidence,/04:10 \(01:05 later\)/);
 assert.match(row('response').evidence,/04:30 \(01:25 later\)/);
 assert.match(row('change').evidence,/02:00.*04:10 \(02:10 later\)/);
 assert.match(row('change').evidence,/not necessarily recognized/);
 assert.match(row('measurement').evidence,/34\/min vs simulated 34\/min/);
 assert.match(row('crew').evidence,/01:00 after contact/);
 assert.ok(!Object.hasOwn(quality,'score'));
});
test('missing observations are gaps rather than statements of omitted care or fabricated findings',()=>{
 const q=buildDecisionQuality({contact:{time:0},events:[{time:10,key:'oxygen'},{time:30,critical:true}],ended:50});
 const row=k=>q.rows.find(r=>r.key===k);
 assert.equal(row('priority').status,'gap');assert.equal(row('response').status,'gap');
 assert.match(row('response').evidence,/no breathing recheck recorded.*no repeat vital recorded/);
 assert.equal(row('change').status,'gap');assert.equal(row('communication').status,'gap');
 assert.ok(q.priorities.every(r=>r.status==='gap'));
 const noContact=buildDecisionQuality({ended:0});assert.equal(noContact.rows.find(r=>r.key==='change').status,'unobserved');
});
test('recorded measurements after treatment do not establish response impression or give credit for hidden values',()=>{
 const q=buildDecisionQuality({contact:{time:0},events:[{time:10,key:'oxygen',sat:50},{time:15,key:'monitor',sat:99},{time:20,fieldPart:'breathing',examId:'field-breathing'}],readings:[{key:'spo2',time:15,value:'93%'}],ended:25});
 const row=q.rows.find(r=>r.key==='response');assert.equal(row.status,'gap');
 assert.match(row.feedback,/no response impression/);assert.match(row.evidence,/93%/);assert.doesNotMatch(row.evidence,/99%|50%/);
});
