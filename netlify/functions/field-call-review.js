'use strict';
const recent = new Map();
const labels = ['ABC check','Baseline pulse and saturation','Lung assessment','History and rescue inhaler use','Oxygen support','ALS request','Bronchodilator','Transport departure','Repeat assessment','Radio report','ED arrival','Bedside report entered','Completed assisted breath with rise'];
const changes = ['Increased effort','Exhaustion','Minimal responsiveness','Improving','Calmer'];
const response = (statusCode,data={})=>({statusCode,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify(data)});
const env = key=>globalThis.Netlify?.env?.get?.(key) || process.env[key];
function evidence(b) {
  if (!b || typeof b!=='object' || Object.keys(b).sort().join()!=='attempts,changes,effective,elapsed,partner,times') return null;
  const count = n=>Number.isSafeInteger(n) && n>=0 && n<=86400;
  const times = a=>Array.isArray(a) && a.every(t=>t===null || (count(t) && t<=b.elapsed));
  if (!count(b.elapsed) || !times(b.times) || ![12,13].includes(b.times.length) ||
      !times(b.changes) || b.changes.length!==5 || !Array.isArray(b.partner) || b.partner.length>4 ||
      !b.partner.every(i=>[1,2,4,5].includes(i) && b.times[i]!==null) ||
      !count(b.attempts) || !count(b.effective) || b.effective>b.attempts) return null;
  return {
    elapsedSeconds:b.elapsed,
    objectives:b.times.map((seconds,i)=>({action:labels[i],seconds,partner:b.partner.includes(i)})),
    firstObserved:b.changes.flatMap((seconds,i)=>seconds===null?[]:[{seconds,change:changes[i]}]),
    assistedBreaths:{attempted:b.attempts,withRise:b.effective}
  };
}
// The model prioritizes evidence and reflection prompts. Only authored text
// reaches the student, even if a provider returns unexpected medical advice.
function choicesFor(input) {
  const stamp = s=>[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':');
  const recorded=input.objectives.filter(o=>o.seconds!==null).sort((a,b)=>a.seconds-b.seconds);
  const review=recorded.map((o,i)=>{
    const previous=recorded[i-1];
    const line=(o.partner?'Partner • ':'')+o.action+' at '+stamp(o.seconds)+'.';
    if(!previous) return 'First recorded objective • '+line;
    return previous.action+' at '+stamp(previous.seconds)+(previous.partner?' (partner)':'')+' → '+line;
  });
  if(!review.length) review.push('No scored objectives were recorded before you ended this attempt.');
  for(const change of input.firstObserved){
    const prior=recorded.filter(o=>o.seconds<=change.seconds).at(-1);
    const next=recorded.find(o=>o.seconds>change.seconds);
    const describe=o=>o.action+' at '+stamp(o.seconds)+(o.partner?' (partner)':'');
    review.push((prior?describe(prior)+' → ':'')+change.change+' first displayed at '+stamp(change.seconds)+
      (next?' → '+describe(next)+'.':'. No later scored action was recorded.'));
  }
  const practice=[
    'Repeat the opening sequence and record the ABC check.',
    'Review which observations you had before treatment and practice recording baseline readings.',
    'Practice the bilateral lung assessment and compare the recorded findings.',
    'Try both history topics and compare the answers with the timeline.',
    'Review the oxygen objective and its timing with your instructor.',
    'Discuss your escalation decision and locate the ALS request in the crew menu.',
    'Review the eligibility and scope questions for the medication objective with your instructor.',
    'Practice initiating transport using the crew menu.',
    'Repeat the assessment after the latest intervention and compare the findings.',
    'Practice giving a radio report during the ride.',
    'Run the scenario through arrival at the ED.',
    'Complete the bedside report at arrival and compare it with the timeline.',
    'Review the assisted ventilation drill and the recorded chest rise with your instructor.'
  ].filter((_,i)=>input.objectives[i]?.seconds===null);
  if(!practice.length) practice.push('All objectives were recorded. Repeat the call and compare your sequence and use of the crew.');
  const question=['Which decision would you revisit first, and what information was available then?'];
  if(recorded.some(o=>o.partner)) question.push('Which partner finding influenced your next decision, if any?');
  if(input.assistedBreaths.attempted) question.push('How did the chest rise observations compare with your attempted breaths?');
  if(input.objectives[7].seconds!==null) question.push('What changed between departure and your last recorded assessment?');
  for(const c of input.firstObserved) question.push('At '+stamp(c.seconds)+' the simulator showed “'+c.change+'”. What did you notice, and how did you check it?');
  const strength=recorded.map(o=>'Recorded '+o.action+' at '+stamp(o.seconds)+(o.partner?' through your partner.':' yourself.')+' Review how this information informed the next action.');
  if(!strength.length)strength.push('You ended the attempt without scored actions. Review the starting screen and try completing the opening assessment.');
  const improvement=[];
  const treatment=input.objectives.filter((o,i)=>[4,6].includes(i)&&o.seconds!==null).sort((a,b)=>a.seconds-b.seconds).at(-1);
  const repeat=input.objectives[8];
  if(treatment&&(repeat.seconds===null||repeat.seconds<=treatment.seconds))improvement.push('After '+treatment.action+' at '+stamp(treatment.seconds)+', no later scored reassessment is recorded. Practice checking and documenting response rather than assuming improvement.');
  if(input.objectives[7].seconds!==null&&input.objectives[9].seconds===null)improvement.push('Transport was recorded, but a radio report was not. Practice a concise receiving-facility update during transport.');
  if(input.objectives[10].seconds!==null&&input.objectives[11].seconds===null)improvement.push('Arrival was recorded without a completed bedside transfer. Practice stating current findings, care, response, and ongoing concerns.');
  if(input.assistedBreaths.attempted>input.assistedBreaths.withRise)improvement.push(input.assistedBreaths.withRise+' of '+input.assistedBreaths.attempted+' assisted breaths had recorded chest rise. Review the observed technique and timing with your instructor.');
  for(const o of input.objectives.filter(o=>o.seconds===null))improvement.push(o===input.objectives[1]?'The combined baseline pulse and saturation objective is incomplete. Review the local chart to identify which finding was already documented; discuss obtaining the missing finding when possible without delaying care.':'The timeline has no recorded '+o.action+'. Discuss whether and when this objective was appropriate; do not add care or measurements that were not performed.');
  if(!improvement.length)improvement.push('Compare your initial observations, interventions and later assessments side by side. Discuss whether the sequence and handoff were appropriate with your instructor.');
  return {review,practice,question,strength,improvement};
}

exports.handler = async event=>{
  if(event.httpMethod!=='POST') return response(405);
  const headers=event.headers || {};
  if(headers['sec-fetch-site']==='cross-site' || !/^application\/json\b/i.test(headers['content-type']||'')) return response(403);
  if(!event.body || event.body.length>1800 || event.isBase64Encoded) return response(400);
  let input;
  try { input=evidence(JSON.parse(event.body)); } catch { return response(400); }
  if(!input) return response(400);
  const choices=choicesFor(input);
  const properties=Object.fromEntries(Object.entries(choices).map(([field,lines])=>
    [field,{type:'string',enum:lines.map((_,i)=>String(i))}]));
  const key=env('OPENAI_API_KEY');
  const base=env('OPENAI_BASE_URL');
  if(!key && !base) return response(503);
  const ip=headers['x-nf-client-connection-ip'] || 'unknown';
  const now=Date.now();
  for(const [id,rate] of recent) if(rate.until<=now) recent.delete(id);
  if(!recent.has(ip)) recent.set(ip,{until:now+60000,count:0});
  if(++recent.get(ip).count>8) return response(429);
  try {
    const url=(base || 'https://api.openai.com/v1').replace(/\/+$/,'')+'/responses';
    const result=await fetch(url,{
      method:'POST',signal:AbortSignal.timeout(16000),
      headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},
      body:JSON.stringify({
        model:env('EMSCODESIM_REVIEW_MODEL') || 'gpt-4.1-mini',store:false,
        instructions:'Review this fictional EMS asthma training attempt. Select the most instructive recorded sequence, one documented strength, one concrete evidence-led improvement, one next practice task and one reflection question. Return each zero-based choice index as a string. Prefer observations around changes, missed reassessment or the assisted breathing drill when relevant. Null means not recorded. Partner actions count. Never infer causality or clinical competence.',
        input:JSON.stringify({record:input,choices}),max_output_tokens:200,
        text:{format:{type:'json_schema',name:'call_review',strict:true,schema:{
          type:'object',properties,required:Object.keys(properties),additionalProperties:false
        }}}
      })
    });
    if(!result.ok) return response(502);
    const data=await result.json();
    const raw=data.output_text || data.output?.flatMap(o=>o.content||[]).find(c=>c.type==='output_text')?.text;
    const parsed=JSON.parse(raw);
    const output={};
    for(const field of Object.keys(properties)){
      const value=parsed[field];
      if(!properties[field].enum.includes(value)) return response(502);
      output[field]=choices[field][Number(value)];
    }
    const prioritize=(items,selected)=>[...new Set([selected,...items])].slice(0,3);
    output.strengths=input.objectives.some(o=>o.seconds!==null)?prioritize(choices.strength,output.strength):[];
    output.improvements=prioritize(choices.improvement,output.improvement);
    return response(200,output);
  } catch { return response(502); }
};
