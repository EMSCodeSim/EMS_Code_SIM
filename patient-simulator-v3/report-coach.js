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
  const trip=call.trip;
  const reports=(trip?.reports||[]).map((r,i)=>({kind:'radio',title:'Radio report '+(i+1),text:r.text,time:r.time,count:r.eventCount,sequence:r.documentationSequence}));
  const handoff=byId('handoff').value.trim();
  if(handoff)reports.push({kind:'handoff',title:call.handoffComplete?'Bedside handoff':'Bedside draft • transfer incomplete',text:handoff,time:call.time});
  if(!reports.some(r=>r.kind==='radio'))item(zone,'p','Radio report: not recorded. Practice communicating with the receiving facility during transport.');
  if(!handoff)item(zone,'p','Bedside handoff: not recorded. Practice a concise transfer of care after arrival.');
  for(const r of reports){
    const card=item(zone,'article','');card.className='report-coach-card';
    item(card,'h3',r.title+' • '+stamp(r.time));
    const source=item(card,'p',r.text);source.className='report-source';
    const fields=[...['concern','findings','trend','care','response'],r.kind==='radio'?'etaNeeds':'ongoingNeeds'];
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
