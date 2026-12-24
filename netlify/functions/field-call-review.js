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
const properties = {review:{type:'string'},practice:{type:'string'},question:{type:'string'}};
exports.handler = async event=>{
  if(event.httpMethod!=='POST') return response(405);
  const headers=event.headers || {};
  if(headers['sec-fetch-site']==='cross-site' || !/^application\/json\b/i.test(headers['content-type']||'')) return response(403);
  if(!event.body || event.body.length>1800 || event.isBase64Encoded) return response(400);
  let input;
  try { input=evidence(JSON.parse(event.body)); } catch { return response(400); }
  if(!input) return response(400);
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
        instructions:`Coach a student after a fictional adult asthma EMS simulation. Only use the supplied record. Times are simulated completion seconds. Null means not recorded, not necessarily omitted. A partner action counts. A change is what the simulator displayed, not proof the student noticed it. Write three brief responses in plain English, each under 300 characters. In review identify a specific strength and how the order of recorded actions relates to an observed change, when available. If no actions were recorded say so. In practice suggest one concrete simulator task to repeat or refine based on a gap, including reassessment or assisted ventilation if relevant. In question ask one reflective question specific to the attempt. Never invent findings, clinical causes, time targets, scores or pass/fail. No treatment instructions, dosing, protocols or judgments about written reports. Use no markup.`,
        input:JSON.stringify(input),max_output_tokens:450,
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
      if(typeof value!=='string'|| !value.trim() || value.length>450) return response(502);
      output[field]=value.trim();
    }
    return response(200,output);
  } catch { return response(502); }
};
