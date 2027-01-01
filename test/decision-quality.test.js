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

test('equipment intentions and recorded waits have truthful time totals but no treatment or grade credit',()=>{
 const q=buildDecisionQuality({contact:{time:30},ended:80,events:[
 {time:30,timeDecision:{label:'Scene safety staging',start:0,elapsed:30}},
 {time:45,equipmentAttempt:{name:'Tourniquet',reason:'Unsure / other',start:30,elapsed:15,completed:true,priorStage:'Respiratory distress'},stage:'Respiratory distress',sat:80},
 {time:50,key:'monitor',partner:true},
 {time:65,equipmentAttempt:{name:'Aspirin',reason:'Treatment / support',start:50,elapsed:15,completed:true},stage:'Respiratory distress'},
 {time:80,timeDecision:{label:'Wait for partner report',start:65,elapsed:15}}
 ],readings:[{key:'pulse',time:50,value:'120/min'},{key:'spo2',time:50,value:'90%'}]});
 assert.equal(q.equipmentSeconds,30);assert.equal(q.waitSeconds,45);assert.equal(q.equipmentAttempts.length,2);assert.equal(q.coverage.find(r=>r.label==='Pulse').time,50);
 assert.equal(q.coverage.find(r=>r.label==='Blood pressure').time,null);
 assert.equal(q.rows.find(r=>r.key==='equipment').status,'review');
 assert.match(q.rows.find(r=>r.key==='equipment').feedback,/not proof/);
 assert.doesNotMatch(q.rows.find(r=>r.key==='equipment').evidence,/80%/);
 assert.ok(!Object.hasOwn(q,'score'));
});

test('bleeding equipment discussion uses only documented observations available before selection',()=>{
 const q=buildDecisionQuality({events:[{time:30,equipmentAttempt:{name:'Tourniquet',reason:'Treatment / support',start:15,elapsed:15,completed:true}}],readings:[
 {key:'survey',time:10,label:'Primary survey',value:'No major external bleeding.'},
 {key:'spo2',time:31,label:'SpO₂',value:'89%'}
 ]});
 assert.match(q.equipmentAttempts[0].contextNote,/recorded primary survey/i);
 assert.equal(q.equipmentAttempts[0].known.length,1);
 assert.equal(q.equipmentAttempts[0].known[0].key,'survey');
});
test('setup evidence respects documentation order when the observation and decision share a clock time',()=>{
 const q=buildDecisionQuality({events:[{time:20,equipmentAttempt:{name:'Tourniquet',start:5,startCount:1,startSequence:1,elapsed:15}}],readings:[
   {key:'airway',time:5,documentedAt:5,documentedAfter:1,documentedSequence:1,value:'Saved earlier'},
   {key:'effort',time:5,documentedAt:5,documentedAfter:1,documentedSequence:2,value:'Saved later'},
   {key:'pulse',time:5,documentedAt:20,documentedAfter:2,documentedSequence:3,value:'Saved after setup'}
 ]});
 assert.deepEqual(q.equipmentAttempts[0].known.map(r=>r.key),['airway']);
});

test('manual-count references are distinct from changing completion snapshots',()=>{
 const {manualCountReference,trendReference}=require('../patient-simulator-v3/decision-quality.js');
 const pulse={key:'radial',time:40,sample:112,pulse:132,estimate:116};
 const resp={examId:'respirations',time:55,measurementReference:34,rr:38,estimate:28};
 const q=buildDecisionQuality({events:[pulse,resp]});
 assert.match(q.rows.find(r=>r.key==='measurement').evidence,/116\/min vs simulated 112\/min \(difference 4\)/);
 assert.match(q.rows.find(r=>r.key==='measurement').evidence,/28\/min vs simulated 34\/min \(difference 6\)/);
 assert.equal(manualCountReference(pulse),112);assert.equal(manualCountReference(resp),34);
 assert.equal(trendReference(pulse,'pulse'),'112 (count reference; 132 at completion)');
 assert.equal(trendReference(resp,'rr'),'34 (count reference; 38 at completion)');
 assert.equal(trendReference({key:'monitor',pulse:130},'pulse'),'130');
});

test('local report evidence checks clear onset/activity/trend discrepancies, retaining source and actual recorded values',()=>{
 const {compareRecordedReport}=require('../patient-simulator-v3/report-coach.js');
 const events=[{key:'history',topic:'onset',speaker:'Patient',time:5,reply:'About 20 minutes before you arrived.'},
 {key:'history',topic:'trigger',speaker:'Friend',time:10,reply:'We were walking near the field.'},
 {key:'history',topic:'name',speaker:'Patient',time:15,reply:'Fictional Name'}];
 const readings=[{key:'spo2',label:'SpO₂',value:'88%',source:'Student',time:20},{key:'spo2',label:'SpO₂',value:'94%',source:'Partner',time:60}];
 const report={title:'Radio report 1',text:'Onset about an hour; she was running in the park • SpO₂ 94% to 88% • Current SpO₂ 85%',time:180,count:3};
 const comparison=compareRecordedReport(report,events,readings);
 assert.equal(comparison.discrepancies.length,4);
 assert.equal(comparison.nameEstablished,true);
 assert.deepEqual(comparison.discrepancies.map(d=>d.label),['Symptom onset','Activity at onset','SpO₂ trend','SpO₂ latest recorded reading']);
 assert.match(comparison.discrepancies[0].evidence,/20 minutes/);
 assert.match(comparison.discrepancies[1].source,/Friend/);
 assert.match(comparison.discrepancies[2].evidence,/88%.*94%/);
 const quality=buildDecisionQuality({trip:{reports:[report]},transferred:true,reportReviews:[{report,...comparison}]});
 assert.equal(quality.mismatchCount,4);
 assert.equal(quality.rows.find(r=>r.key==='communication').status,'review');
 assert.match(quality.rows.find(r=>r.key==='communication').feedback,/completion credit/);
 assert.ok(!Object.hasOwn(quality,'score'));
 assert.equal(quality.coverage.find(r=>r.label==='Mental status / orientation').time,null);
});

test('report comparison abstains on unavailable, ambiguous, uncertain or correctly qualified evidence',()=>{
 const {compareRecordedReport}=require('../patient-simulator-v3/report-coach.js');
 const events=[{key:'history',topic:'onset',speaker:'Patient',time:60,reply:'Twenty minutes… before you came.'},
 {key:'history',topic:'trigger',speaker:'Friend',time:60,reply:'We were walking near the field.'}];
 const readings=[{key:'spo2',label:'SpO₂',value:'88%',source:'Student',time:55,documentedAt:75,documentedAfter:4,documentedSequence:2},
 {key:'spo2',label:'SpO₂',value:'94%',source:'Partner',time:90,documentedAfter:5,documentedSequence:3}];
 const reports=[
 {text:'Onset about an hour; running in park; current SpO₂ 85%',time:60,count:0}, // facts unavailable
 {text:'Current SpO₂ 85%',time:70,count:4,sequence:2}, // reading not yet documented
 {text:'Current SpO₂ 85%',time:90,count:5,sequence:1}, // sequence boundary (same time)
 {text:'Maybe onset an hour; not running; could be unclear; SpO₂ 88%',time:100,count:5,sequence:3},
 {text:'Started approximately 20 minutes before arrival; she was walking; SpO₂ 88% to 94%; current SpO₂ 94%',time:100,count:5,sequence:3},
 {text:'Onset 26 minutes ago; SpO₂ 88% before oxygen; running nebulizer',time:360,count:5,sequence:3},
 {text:'SpO₂ 75 to 85',time:100,count:5,sequence:3}, // not recorded pair; no claim of correctness
 {text:'Difficulty breathing; oxygen for 2 hours',time:100,count:5,sequence:3} // oxygen duration, not onset
 ];
 for(const report of reports)assert.deepEqual(compareRecordedReport(report,events,readings).discrepancies,[],report.text);
});

test('baseline evidence distinguishes manual pulse before treatment from later pulse oximetry',()=>{
 const {baselineVitalEvidence,baselineVitalDescription}=require('../patient-simulator-v3/decision-quality.js');
 const readings=[{key:'pulse',time:100,value:'108 /min (manual)',source:'Student'},{key:'pulse',time:180,value:'121/min',source:'Partner'},{key:'spo2',time:180,value:'95%',source:'Partner'}];
 assert.deepEqual(baselineVitalEvidence(readings,140),{pulse:readings[0],spo2:undefined});
 const description=baselineVitalDescription(readings,140);
 assert.match(description,/Pulse recorded 108 \/min \(manual\) at 01:40 \(student\)/);
 assert.match(description,/SpO₂ not recorded before treatment/);
 assert.doesNotMatch(description,/95%/);
 const quality=buildDecisionQuality({events:[{time:100,key:'radial'},{time:140,key:'oxygen'},{time:180,key:'monitor'}],readings,contact:{time:0}});
 assert.match(quality.rows.find(r=>r.key==='priority').feedback,/First recorded SpO₂ 95% at 03:00 \(at or after treatment\)/);
 const both=baselineVitalDescription([{key:'pulse',time:10,value:'124/min',source:'Partner'},{key:'spo2',time:10,value:'89%',source:'Partner'}],140);
 assert.match(both,/Pulse recorded 124\/min.*SpO₂ recorded 89%/);
 const spo2Only=[{key:'spo2',time:10,value:'89%',source:'Student'},{key:'pulse',time:141,value:'123/min',source:'Partner'}];
 assert.deepEqual(baselineVitalEvidence(spo2Only,140),{pulse:undefined,spo2:spo2Only[0]});
 assert.match(baselineVitalDescription(spo2Only,140),/Pulse not recorded before treatment.*SpO₂ recorded 89%/);
 assert.doesNotMatch(baselineVitalDescription(spo2Only,140),/123/);
 assert.deepEqual(baselineVitalEvidence(spo2Only,10),{pulse:undefined,spo2:undefined});
});

test('transit monitoring is not an explicit waiting decision and a view notice is informational',()=>{
 const q=buildDecisionQuality({events:[{time:30,timeDecision:{label:'Scene safety staging',start:0,elapsed:30}}, {time:80,key:'transport'}, {time:140,observeRide:true,timeDecision:{label:'Monitor in transit',start:80,elapsed:60},unreviewedViewBeforeMonitor:true,monitorReason:'new patient view'}, {time:260,observeRide:true,timeDecision:{label:'Monitor in transit',start:140,elapsed:120},monitorReason:'hospital arrival'}]});
 assert.equal(q.waitSeconds,30);assert.equal(q.deliberateWaits.length,1);
 assert.equal(q.transitMonitorSeconds,180);assert.equal(q.transitMonitoring.length,2);
 const notice=q.rows.find(r=>r.key==='monitor-notice');assert.equal(notice.status,'recorded');assert.match(notice.feedback,/not a missed assessment or a penalty/);
 assert.equal(q.rows.find(r=>r.key==='transit-monitoring').status,'recorded');
 assert.ok(q.priorities.every(row=>!['monitor-notice','transit-monitoring'].includes(row.key)));
 assert.match(q.rows.find(r=>r.key==='waiting').evidence,/1 recorded wait took 00:30/);
 const justTravel=buildDecisionQuality({events:[{time:100,observeRide:true,timeDecision:{label:'Monitor in transit',start:0,elapsed:100}}]});
 assert.equal(justTravel.waitSeconds,0);assert.equal(justTravel.rows.find(r=>r.key==='waiting'),undefined);
});

test('report feedback uses received history rather than a pending answer at the question timestamp',()=>{
 const {compareRecordedReport}=require('../patient-simulator-v3/report-coach.js');
 const events=[{key:'history',topic:'onset',speaker:'Patient',time:10,reply:'About 20 minutes before you arrived.',documentedAt:35,documentedAfter:3,documentedSequence:2},
 {key:'history',topic:'name',speaker:'Patient',time:20,reply:'Fictional Name',documentedAt:20,documentedAfter:2,documentedSequence:1},
 {time:35,key:'bp'}];
 const early=compareRecordedReport({text:'Onset about an hour',time:20,count:2,sequence:1},events,[]);
 assert.equal(early.nameEstablished,true);assert.equal(early.discrepancies.length,0);
 const later=compareRecordedReport({text:'Onset about an hour',time:35,count:3,sequence:2},events,[]);
 assert.equal(later.discrepancies.length,1);assert.match(later.discrepancies[0].source,/\+00:35 \(question at \+00:10\)/);
});
