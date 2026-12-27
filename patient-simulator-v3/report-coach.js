'use strict';
// Every report remains local until its own affirmative fictional-data opt-in.
// Optional call review sends only structured timing evidence.
const reportCriteria={
  concern:['Patient & concern','Lead with the fictional patient context and main concern.'],
  findings:['Assessment findings','Include specific readings or observations that you actually recorded; identify unmeasured findings as unknown.'],
  trend:['Changes / severity','Describe how observed findings changed over the call, or explicitly note if the trend is unknown.'],
  care:['Care provided','State what you and the crew actually did, including relevant timing. Do not add an intervention you did not perform.'],
  response:['Response to care','Describe the observed response or explain that it was not yet reassessed.'],
  etaNeeds:['ETA / receiving-team request','Communicate your ETA and relevant receiving-team needs, if known.'],
  ongoingNeeds:['Ongoing care / transfer needs','Close with current condition, ongoing support or concerns relevant to the receiving team.'],
  evidence:['Evidence match','Compare your report with the chart at this moment. Correct any conflicting claim rather than adding unmeasured findings.']
};
// Local evidence comparisons are deliberately narrow, explain their source,
// and never infer absent history or treat a completion mark as accuracy.
// All comparisons use only history actually answered and findings documented
// before this particular report (not the final chart or the hidden model).
const reportDurationWords={a:1,an:1,one:1,two:2,three:3,four:4,five:5,ten:10,fifteen:15,twenty:20,thirty:30,forty:40,fifty:50,sixty:60};
const reportDurationPattern='(\\d+|an?|one|two|three|four|five|ten|fifteen|twenty|thirty|forty|fifty|sixty)\\s*(minutes?|mins?|hours?|hrs?)';
function durationMinutes(match){
  const number=/^\d+$/.test(match[1])?Number(match[1]):reportDurationWords[match[1].toLowerCase()];
  return Number.isFinite(number)?number*(/^h/i.test(match[2])?60:1):null;
}
function compareRecordedReport({text='',time=0,count=Infinity,sequence=Infinity},events=[],readings=[]){
  const result={checks:0,discrepancies:[]};
  const prefix=events.slice(0,count).filter(e=>e.time<=time&&(e.documentedAt??e.time)<=time&&(e.documentedAfter??0)<=count&&(e.documentedSequence??0)<=sequence);
  const history=prefix.filter(e=>e.key==='history'&&['Patient','Friend'].includes(e.speaker)&&e.topic&&typeof e.reply==='string').sort((a,b)=>(a.documentedAt??a.time)-(b.documentedAt??b.time)||(a.documentedSequence??0)-(b.documentedSequence??0)||a.time-b.time);
  result.nameEstablished=history.some(e=>e.topic==='name'&&e.speaker==='Patient'&&e.reply.trim());
  const rows=readings.filter(r=>r.time<=time&&(r.documentedAt??r.time)<=time&&(r.documentedAfter??0)<=count&&(r.documentedSequence??0)<=sequence);
  const note=(label,claim,evidence,source)=>result.discrepancies.push({label,claim,evidence,source});
  const norm=text.toLowerCase().replace(/[–—→]/g,' to ').replace(/[’]/g,"'");
  // Phrases with uncertainty, alternatives, negation, quoted questions, or
  // conditional plans are not assertions. Skip those clauses, not the report.
  const assertions=(norm.match(/[^•;.!?\n]+[.!?]?/g)||[]).map(c=>c.trim()).filter(c=>c&&!c.endsWith('?')&&!/\b(?:not|no|denies|denied|unknown|unsure|maybe|might|may|possibly|uncertain|unclear|whether|if|or|rather than)\b/.test(c));
  const historySource=e=>e.speaker+' • +'+formatReportTime(e.documentedAt??e.time)+((e.documentedAt??e.time)!==e.time?' (question at +'+formatReportTime(e.time)+')':'');
  const onset=history.filter(e=>e.topic==='onset'&&/before (?:you (?:arrived|came)|arrival)/i.test(e.reply)).at(-1);
  const onsetReference=onset&&onset.reply.match(new RegExp(reportDurationPattern,'i'));
  if(onsetReference){
    const minutes=durationMinutes(onsetReference);
    for(const c of assertions){
      const claimed=c.match(new RegExp('\\b(?:onset(?:\\s+(?:was|is|of symptoms))?|began|started|for)\\s*[:=]?\\s*(?:(?:about|around|approximately|roughly|~)\\s*)?'+reportDurationPattern+'\\b','i'));
      // "for" is meaningful only when the clause states a symptom duration.
      if(!claimed||(/^for\b/.test(claimed[0])&&!/\b(?:shortness of breath|difficulty breathing|breathing difficulty|dyspnea|symptoms)\s+for\s/.test(c)))continue;
      const reported=durationMinutes(claimed);
      if(!Number.isFinite(reported)||!Number.isFinite(minutes))continue;
      result.checks++;
      const anchored=/before (?:our |ems |you |we )?(?:arrival|arrived|came)/i.test(c);
      // A broad tolerance permits rounded times. An unanchored claim could
      // be measured relative to arrival or now, so accept either interpretation
      // plus elapsed simulation time; do not insist on an exact minute.
      const upper=minutes+(anchored?0:time/60);
      if(reported<minutes-10||reported>upper+10){
        note('Symptom onset',claimed[0]+' in report',onset.reply,historySource(onset));
        break;
      }
    }
  }
  // This asthma case's authored activity at onset is walking. Only check
  // clearly asserted onset activity, not references to equipment "running,"
  // prior exercise, a question, denial, or general patient history.
  const activity=history.filter(e=>['trigger','orientationEvent'].includes(e.topic)&&/\bwalking\b/i.test(e.reply)).at(-1);
  if(activity){
    for(const c of assertions){
      if(/\b(?:was|while|when|had been)\s+running\b|\brunning\s+(?:in|at|through)\s+(?:the\s+)?park\b|\bonset\s+(?:while\s+)?running\b|\bonset[^;.!?]*,\s*running(?:[.!]?$| in the park)|^running[.!]?$/.test(c)&&!/\brunning\s+(?:oxygen|iv|nebulizer|albuterol|at\s+\d)/.test(c)){
        result.checks++;note('Activity at onset',c,activity.reply,historySource(activity));break;
      }
      if(/\bwalking\b/.test(c))result.checks++;
    }
  }
  // Compare clearly labeled baseline/current readings or explicit directional
  // numeric pairs. A report may cite any earlier measured pair (in order);
  // unqualified numbers and unsupported values are not declared incorrect.
  const vitalSpecs=[
    ['spo2','SpO₂','(?:spo[₂2]|o[₂2]\\s*sat(?:uration)?|oxygen\\s+sat(?:uration)?)','(\\d{1,3})\\s*%?'],
    ['pulse','Pulse','(?:pulse(?:\\s+rate)?|hr|heart\\s+rate)','(\\d{1,3})\\s*(?:bpm|/min)?'],
    ['rr','Respiratory rate','(?:rr|respiratory\\s+rate|respirations)','(\\d{1,3})\\s*(?:bpm|/min|breaths(?:/| per )min(?:ute)?)?']
  ];
  const valueOf=r=>Number(String(r?.value??'').match(/^\s*(\d+)\b/)?.[1]??NaN);
  for(const [key,label,term,num] of vitalSpecs){
    const known=rows.filter(r=>r.key===key&&Number.isFinite(valueOf(r))).sort((a,b)=>a.time-b.time);
    if(!known.length)continue;
    const pairExpression=new RegExp('\\b'+term+'\\s*(?:rose|fell|increased|decreased|changed|improved)?\\s*(?:from\\s*)?[:=]?\\s*'+num+'\\s*to\\s*'+num+'\\b','i');
    const explicitExpression=new RegExp('\\b(initial|baseline|first|latest|current|last|now)\\s+'+term+'\\s*(?:was|is|of|at|:|=)?\\s*'+num+'\\b|\\b'+term+'\\s+(initially|at baseline|now|currently|latest|last)\\s*(?:was|is|of|at|:|=)?\\s*'+num+'\\b','i');
    const describe=r=>r.label+' '+r.value+' • +'+formatReportTime(r.time)+' ('+r.source+')';
    for(const c of assertions){
      const pair=c.match(pairExpression);
      if(pair){
        const first=Number(pair[1]),last=Number(pair[2]);
        if(known.some(r=>valueOf(r)===first)&&known.some(r=>valueOf(r)===last)){
          result.checks++;
          const ordered=known.some((r,i)=>valueOf(r)===first&&known.slice(i+1).some(next=>valueOf(next)===last));
          const reversed=known.some((r,i)=>valueOf(r)===last&&known.slice(i+1).some(next=>valueOf(next)===first));
          if(!ordered&&reversed)note(label+' trend',pair[0],describe(known.find(r=>valueOf(r)===last))+'; '+describe(known.find(r=>valueOf(r)===first)),'Recorded chart');
        }
        continue;
      }
      // If the statement names an earlier/later time outside these simple
      // labels, abstain rather than confuse a historical report with current.
      if(/\bbefore|\bafter|\bprior to|\ben route|\bat \d|\(\+/.test(c))continue;
      const explicit=c.match(explicitExpression);
      if(!explicit)continue;
      const qualifier=explicit[1]||explicit[3],claim=Number(explicit[2]||explicit[4]);
      const earliest=/initial|baseline|first/.test(qualifier);
      const reference=earliest?known[0]:known.at(-1);
      result.checks++;
      if(claim!==valueOf(reference))note(label+' '+(earliest?'earliest recorded reading':'latest recorded reading'),explicit[0],describe(reference),'Recorded chart');
    }
  }
  // Avoid repeated alerts when the same claim appears more than once.
  result.discrepancies=result.discrepancies.filter((entry,index,all)=>all.findIndex(x=>x.label===entry.label&&x.claim===entry.claim)===index);
  return result;
}
function formatReportTime(time){return String(Math.floor(time/60)).padStart(2,'0')+':'+String(time%60).padStart(2,'0');}
function reportsForReview(){
  const reports=(call.trip?.reports||[]).map((r,i)=>({kind:'radio',title:'Radio report '+(i+1),text:r.text,time:r.time,count:r.eventCount,sequence:r.documentationSequence}));
  const handoff=byId('handoff').value.trim();
  if(handoff)reports.push({kind:'handoff',title:call.handoffComplete?'Bedside handoff':'Bedside draft • transfer incomplete',text:handoff,time:call.time,count:call.events.length,sequence:call.documentationSequence||0});
  return reports;
}
function recordedReportReview(reports=reportsForReview()){
  const findings=observedFindings(call.events);
  return reports.map(report=>({report,...compareRecordedReport(report,call.events,findings)}));
}
function buildReportRequest(kind,text,time,count=call.events.length,sequence=call.documentationSequence||0){
  const events=call.events.slice(0,count);
  const actions=events.flatMap(e=>{
    if(e.time>time)return [];
    const key=e.bvmRecheck||e.bvmProbe?'bvm':e.key;
    return ['primary','lungs','radial','monitor','bp','capno','oxygen','als','bronchodilator','transport','reassess','bvm'].includes(key)?[{key,time:e.time}]:[];
  }).slice(-48);
  // Only explicit observations, never raw condition snapshots, interview
  // questions, patient names, hidden readings or later measurements.
  const findings=findingsThrough(observedFindings(call.events),{count,sequence,time}).slice(-24).map(f=>({label:f.label.slice(0,80),source:f.source,time:f.time,value:f.value.slice(0,260)}));
  return {kind,report:text,time,actions,findings,consent:true};
}
function addRecordedReportExample(card,r){
  const events=call.events.slice(0,r.count??call.events.length).filter(e=>e.time<=r.time);
  const rows=findingsThrough(observedFindings(call.events),{count:r.count??call.events.length,sequence:r.sequence??(call.documentationSequence||0),time:r.time});
  const example=item(card,'div','');example.className='eval-example';
  item(example,'h4','Example using your recorded evidence');
  item(example,'p','This is a structured practice example, not a completed PCR. Verify every statement before sharing.');
  item(example,'p','Concern: Medic 2, dispatched for breathing difficulty at Riverside Park.');
  const latest=new Map();for(const row of rows)latest.set(row.key,row);
  const chosen=['rr','pulse','spo2','bp','lungs','survey','airway','effort','field-circulation','capno','bvmRecheck'].flatMap(k=>latest.has(k)?[latest.get(k)]:[]);
  item(example,'p','Findings: '+(chosen.length?chosen.map(f=>f.label+' '+f.value+' at +'+stamp(f.time)+' ('+f.source.toLowerCase()+')').join('; '):'No assessment findings recorded at this report time.'));
  const interventions=events.filter(e=>['oxygen','bronchodilator','als','transport'].includes(e.key));
  const care=interventions.map(e=>({'oxygen':'oxygen support recorded','bronchodilator':'bronchodilator recorded','als':'ALS requested','transport':'transport departure recorded'})[e.key]+' at +'+stamp(e.time)+(e.partner?' (partner)':''));
  if(events.some(e=>e.bvmOxygen!==undefined&&e.supported))care.push('assisted breath with chest rise recorded');
  item(example,'p','Care: '+(care.length?care.join('; '):'No listed intervention or transport action recorded.'));
  const lastCare=interventions.filter(e=>['oxygen','bronchodilator'].includes(e.key)).at(-1);
  const repeat=lastCare?rows.filter(f=>f.time>lastCare.time):[];
  const repeatLast=repeat.at(-1);
  item(example,'p','Response: '+(repeatLast?'Later recorded observation: '+repeatLast.label+' '+repeatLast.value+' at +'+stamp(repeatLast.time)+'. Review the trend; does not establish effect of a single treatment.':lastCare?'No later findings recorded after the most recent listed treatment.':'No recorded treatment response available.'));
  item(example,'p',r.kind==='radio'&&call.trip?'ETA at report: '+stamp(Math.max(0,call.trip.due-r.time))+'. Receiving team needs: state only what you identified.':'Transfer: '+(call.handoffComplete?'Bedside report entered.':'Draft only; transfer incomplete.')+' State actual ongoing concerns and support needs; if unknown, say so.');
}
function renderReportCoaching(){
  const panel=byId('reportCoaching'),zone=byId('reportCards');
  zone.replaceChildren();
  const reviews=recordedReportReview();
  const reports=reviews.map(review=>review.report);
  const handoff=byId('handoff').value.trim();
  if(!reports.some(r=>r.kind==='radio'))item(zone,'p','Radio report: not recorded. Practice communicating with the receiving facility during transport.');
  if(!handoff)item(zone,'p','Bedside handoff: not recorded. Practice a concise transfer of care after arrival.');
  for(const {report:r,checks,discrepancies,nameEstablished} of reviews){
    const card=item(zone,'article','');card.className='report-coach-card';
    item(card,'h3',r.title+' • '+stamp(r.time));
    const source=item(card,'p',r.text);source.className='report-source';
    const fields=[...['concern','findings','trend','care','response'],r.kind==='radio'?'etaNeeds':'ongoingNeeds'];
    const local=item(card,'div','');local.className='report-evidence-check';
    item(local,'h4','Recorded-evidence check • separate from completion');
    item(local,'p',discrepancies.length?discrepancies.length+' statement'+(discrepancies.length===1?'':'s')+' to verify against your recorded evidence. Your communication objective counts submitting a report, not its accuracy.':checks?'No clear discrepancies in the limited comparable statements. Other claims still require review.':'No comparable explicit claims found by the limited local check. Review the recorded evidence below.');
    for(const d of discrepancies){const row=item(local,'div','');row.className='report-discrepancy';item(row,'strong',d.label);item(row,'p','Report: '+d.claim);item(row,'p','Recorded evidence: '+d.evidence+' ('+d.source+'). Check your wording and correct the report if needed.');}
    if(!nameEstablished)item(local,'small','Patient name not established through recorded conversation before this report. Use confirmed identification if available; if the patient cannot answer, report the identifying details you actually have. This is not a scored omission.');
    addRecordedReportExample(card,r);
    const checklist=item(card,'details','');item(checklist,'summary','Private self-review checklist');
    for(const key of fields)item(checklist,'p',reportCriteria[key][0]+' — '+reportCriteria[key][1]);
    const consentLabel=item(card,'label','');consentLabel.className='report-consent';
    const consent=item(consentLabel,'input','');consent.type='checkbox';
    item(consentLabel,'span','This contains only fictional training details, no real patient or identifying information. I agree to send this report and its simulated recorded context for AI review.');
    const request=item(card,'button','Review this report with AI');request.type='button';request.disabled=true;
    const status=item(card,'p','');status.setAttribute('role','status');
    const results=item(card,'div','');results.className='report-coach-results';
    consent.onchange=()=>{request.disabled=!consent.checked;};
    request.onclick=async()=>{
      if(!consent.checked||request.disabled)return;
      consent.disabled=request.disabled=true;results.replaceChildren();
      status.textContent='Reviewing communication…';
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
      try{
        const response=await fetch('/.netlify/functions/field-report-review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(buildReportRequest(r.kind,r.text,r.time,r.count,r.sequence)),signal:controller.signal});
        if(!response.ok)throw Error();
        const data=await response.json();
        const states=['present','missing','unclear'];
        if(!fields.every(key=>states.includes(data[key]))||!['consistent','possible_mismatch','insufficient_evidence'].includes(data.evidenceMatch)||!['findings','trend','care','response','none'].includes(data.evidenceDetail)||!['clear','could_be_clearer','insufficient_text'].includes(data.clarity)||![...fields,'evidence','none'].includes(data.priority))throw Error();
        if(fields.includes(data.priority)&&data[data.priority]==='present')throw Error();
        if(data.priority==='evidence'&&data.evidenceMatch!=='possible_mismatch')throw Error();
        if((data.evidenceMatch==='possible_mismatch')===(data.evidenceDetail==='none'))throw Error();
        const strengths=fields.filter(key=>data[key]==='present');
        item(results,'h4','What you communicated well');
        item(results,'p',strengths.length?strengths.map(key=>reportCriteria[key][0]).join(' • '):'No communication element was clearly established in this report.');
        item(results,'h4','What to improve');
        const improvements=fields.filter(key=>data[key]!=='present');
        for(const key of improvements)item(results,'p',reportCriteria[key][0]+' ('+data[key]+'): '+reportCriteria[key][1]);
        if(!improvements.length)item(results,'p','All six communication elements were classified as present. Check accuracy and conciseness.');
        item(results,'h4','Compare with recorded findings');
        item(results,'p',data.evidenceMatch==='possible_mismatch'?'Possible mismatch in '+reportCriteria[data.evidenceDetail][0]+'. '+reportCriteria.evidence[1]:data.evidenceMatch==='consistent'?'Comparable statements appear consistent with the recorded simulated evidence; confirm with the chart.':'There was insufficient recorded evidence for a reliable comparison. Do not assume missing measurements.');
        item(results,'p',data.clarity==='clear'?'The report appears organized and concise.':data.clarity==='could_be_clearer'?'Try putting the main concern first, followed by observations, care, response and the receiving-team request.':'The report is too limited to assess clarity confidently.');
        item(results,'h4','Try this next');
        item(results,'p',data.priority==='none'?'Repeat the report using the checklist above.':reportCriteria[data.priority][1]);
        status.textContent='AI communication feedback • verify against your chart. Score unchanged.';
        request.textContent='Review again';
      }catch{
        status.textContent='AI report review unavailable. Your report and private checklist are still available.';
        request.textContent='Retry AI report review';
      }finally{clearTimeout(timer);consent.disabled=false;consent.checked=false;request.disabled=true;}
    };
  }
  panel.hidden=false;
}

if(typeof module!=='undefined'&&module.exports)module.exports={compareRecordedReport};
