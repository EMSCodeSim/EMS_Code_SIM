'use strict';
// Every report remains local until its own affirmative fictional-data opt-in.
// Automatic call review continues to send only structured timing evidence.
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
function buildReportRequest(kind,text,time,count=call.events.length){
  const events=call.events.slice(0,count);
  const actions=events.flatMap(e=>{
    if(e.time>time)return [];
    const key=e.bvmRecheck||e.bvmProbe?'bvm':e.key;
    return ['primary','lungs','radial','monitor','bp','capno','oxygen','als','bronchodilator','transport','reassess','bvm'].includes(key)?[{key,time:e.time}]:[];
  }).slice(-48);
  // Only explicit observations, never raw condition snapshots, interview
  // questions, patient names, hidden readings or later measurements.
  const findings=observedFindings(events.filter(e=>e.time<=time)).slice(-24).map(f=>({label:f.label.slice(0,80),source:f.source,time:f.time,value:f.value.slice(0,260)}));
  return {kind,report:text,time,actions,findings,consent:true};
}
function renderReportCoaching(){
  const panel=byId('reportCoaching'),zone=byId('reportCards');
  zone.replaceChildren();
  const trip=call.trip;
  const reports=(trip?.reports||[]).map((r,i)=>({kind:'radio',title:'Radio report '+(i+1),text:r.text,time:r.time,count:r.eventCount}));
  const handoff=byId('handoff').value.trim();
  if(handoff)reports.push({kind:'handoff',title:call.handoffComplete?'Bedside handoff':'Bedside draft • transfer incomplete',text:handoff,time:call.time});
  if(!reports.some(r=>r.kind==='radio'))item(zone,'p','Radio report: not recorded. Practice communicating with the receiving facility during transport.');
  if(!handoff)item(zone,'p','Bedside handoff: not recorded. Practice a concise transfer of care after arrival.');
  for(const r of reports){
    const card=item(zone,'article','');card.className='report-coach-card';
    item(card,'h3',r.title+' • '+stamp(r.time));
    const source=item(card,'p',r.text);source.className='report-source';
    const fields=[...['concern','findings','trend','care','response'],r.kind==='radio'?'etaNeeds':'ongoingNeeds'];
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
        const response=await fetch('/.netlify/functions/field-report-review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(buildReportRequest(r.kind,r.text,r.time,r.count)),signal:controller.signal});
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
        if(!improvements.length)item(results,'p','All six communication elements were classified as present. Check accuracy and conciseness with your instructor.');
        item(results,'h4','Compare with recorded findings');
        item(results,'p',data.evidenceMatch==='possible_mismatch'?'Possible mismatch in '+reportCriteria[data.evidenceDetail][0]+'. '+reportCriteria.evidence[1]:data.evidenceMatch==='consistent'?'Comparable statements appear consistent with the recorded simulated evidence; confirm with the chart.':'There was insufficient recorded evidence for a reliable comparison. Do not assume missing measurements.');
        item(results,'p',data.clarity==='clear'?'The report appears organized and concise.':data.clarity==='could_be_clearer'?'Try putting the main concern first, followed by observations, care, response and the receiving-team request.':'The report is too limited to assess clarity confidently.');
        item(results,'h4','Try this next');
        item(results,'p',data.priority==='none'?'Repeat the report using the checklist above and instructor feedback.':reportCriteria[data.priority][1]);
        status.textContent='AI communication feedback only. Verify with your instructor; this does not change your practice score.';
        request.textContent='Review again';
      }catch{
        status.textContent='AI report review unavailable. Your report and private checklist are still available.';
        request.textContent='Retry AI report review';
      }finally{clearTimeout(timer);consent.disabled=false;consent.checked=false;request.disabled=true;}
    };
  }
  panel.hidden=false;
}
