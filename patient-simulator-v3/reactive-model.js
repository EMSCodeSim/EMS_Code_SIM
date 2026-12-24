'use strict';
// Instructor-preview only. All coefficients are fictional dimensionless
// teaching parameters, not clinical physiology, timing, dose or prognosis.
// A/B/C are reproducible authored variants: responsive, partial/recurrent,
// and refractory. The existing reviewed model remains the default.
const reactiveCases=Object.freeze({
  A:Object.freeze({label:'A',start:.60,growth:.00105,response:.0039,lag:45,wear:900,fatigue:.0016,initialFatigue:.04,alsEta:180}),
  B:Object.freeze({label:'B',start:.64,growth:.00115,response:.0031,lag:55,wear:150,fatigue:.00185,initialFatigue:.08,alsEta:240}),
  C:Object.freeze({label:'C',start:.70,growth:.00135,response:.00070,lag:70,wear:170,fatigue:.0023,initialFatigue:.13,alsEta:300})
});
const reactiveUnit=n=>Math.max(0,Math.min(1,n));
function reactiveProfile(call){return reactiveCases[call.reactiveVariant];}
function reactiveLatent(call,through=call.time){
  const p=reactiveProfile(call);
  if(!p)return null;
  const bvm=call.bvm;
  // Existing manual BVM drill credits only completed effective cycles. In
  // this teaching model supported seconds slow the fatigue trajectory, but
  // never remove obstruction or restore spontaneous breathing by themselves.
  const t=Math.max(0,Math.floor(through-(bvm?.supportedSeconds||0)));
  const start=call.started.bronchodilator??Infinity;
  const oxygenStart=call.started.oxygen??(call.pending?.key==='oxygen'?call.pending.due:Infinity);
  let obstruction=p.start,fatigue=p.initialFatigue,saturation=94-7*p.start-6*fatigue,arrestAt=Infinity;
  let ventilation=reactiveUnit(1-.50*obstruction-.75*fatigue),effort=reactiveUnit(.25+.80*obstruction-.5*fatigue);
  for(let second=1;second<=t;second++){
    const since=second-start-p.lag;
    const onset=since>0?reactiveUnit(since/40):0;
    const wear=since>p.wear?Math.max(.05,1-(since-p.wear)/85):1;
    const medication=onset*wear*p.response;
    obstruction=Math.max(.18,Math.min(1,obstruction+p.growth*(1-.35*obstruction)-medication));
    // Accumulated work, not the act of clicking a treatment, drives fatigue.
    const load=reactiveUnit((obstruction-.36)/.64);
    const recovery=obstruction<.40?.0013*(.40-obstruction)/.22:0;
    fatigue=reactiveUnit(fatigue+p.fatigue*load-recovery);
    ventilation=reactiveUnit(1-.50*obstruction-.75*fatigue);
    effort=reactiveUnit(.25+.80*obstruction-.5*fatigue);
    // Only a recorded equipment interruption affects oxygen delivery. Restored
    // delivery ramps back in; obstruction and fatigue are unchanged.
    const gaps=(call.reactiveOxygenGaps||[]).filter(g=>g.start<=second);
    const lastGap=gaps.at(-1);
    const interrupted=lastGap&&(!Number.isFinite(lastGap.end)||second<lastGap.end);
    const deliveryStart=lastGap&&Number.isFinite(lastGap.end)?Math.max(oxygenStart,lastGap.end):oxygenStart;
    const oxygen=interrupted?0:reactiveUnit((second-deliveryStart)/50);
    // Oxygenation can improve without improving spontaneous ventilation or
    // fatigue. This is a scripted teaching curve, not a treatment target.
    const target=95-9*obstruction-13*fatigue-13*reactiveUnit((.30-ventilation)/.30)+7*oxygen;
    saturation+=(target-saturation)*.028;
    if(ventilation<.095&&arrestAt===Infinity)arrestAt=second;
  }
  const arrested=arrestAt<=t;
  const supported=Boolean(bvm?.rise);
  const supportEffect=reactiveUnit((bvm?.effective||0)/8);
  if(supported)saturation+=supportEffect*(88-saturation)+5*reactiveUnit((bvm?.oxygenBreaths||0)/8);
  const mental=reactiveUnit(1-1.4*reactiveUnit((.40-ventilation)/.40)-.4*reactiveUnit((78-saturation)/20));
  return {obstruction,fatigue,ventilation,effort,mental,saturation:Math.max(45,Math.min(99,saturation)),arrestAt,arrested,supported};
}
function reactiveCondition(call){
  const r=reactiveLatent(call),p=reactiveProfile(call);
  const {obstruction,fatigue,ventilation,effort,mental,arrested,supported}=r;
  const critical=fatigue>.42||ventilation<.36,exhausted=ventilation<.24||mental<.55;
  const failing=ventilation<.17||arrested;
  const improved=obstruction<p.start-.14&&!critical;
  const partial=obstruction<p.start-.045&&!improved&&!critical;
  const stage=supported?'Assisted ventilation':arrested?'Respiratory arrest':failing?'Respiratory failure':exhausted?'Exhaustion':critical?'Fatigue':improved?'Improving':partial?'Partial response':obstruction>p.start+.13?'Increasing distress':'Respiratory distress';
  const cot=Boolean(call.trip||call.started.transport!==undefined);
  const appearance=supported?(arrested?'No spontaneous breathing. Chest rises with assistance.':'Spontaneous effort remains inadequate. Chest rises with assistance.'):
    arrested?'Unresponsive. No chest rise or spontaneous breaths. A pulse is present.':
    failing?'Barely responds to voice. Very shallow, irregular breaths. Unable to speak.':
    exhausted?'Drowsy. Chest rise is smaller and breaths are slowing. No verbal response.':
    critical?'Struggling for each breath. Increasingly tired, one word at a time.':
    improved?'Speaking in longer sentences. Less effort, still short of breath.':
    obstruction>p.start+.13?(cot?'Visibly anxious on the stretcher. Only a few words at a time.':'Leaning forward, visibly anxious. Only a few words at a time.'):
      (cot?'Reclined on the stretcher, using accessory muscles. Speaking in short phrases.':'Upright, using accessory muscles. Speaking in short phrases.');
  const rr=arrested?0:Math.max(3,Math.round((20+20*obstruction)*(1-.84*fatigue)));
  return {supported,stage,appearance,critical,exhausted,failing,arrest:arrested,
    pose:failing?'slumped':exhausted?'tired':critical||obstruction>p.start+.13?'strained':improved?(obstruction<.30?'calmer':'easing'):'initial',
    sys:Math.round(122+18*effort-30*fatigue),dia:Math.round(76+11*effort-20*fatigue),
    co2:arrested?null:Math.round(34-5*effort+26*reactiveUnit((.48-ventilation)/.48)),
    obstructed:obstruction>.35,rr,pulse:Math.max(45,Math.round(96+36*effort-38*fatigue)),sat:Math.round(r.saturation),
    sounds:supported?'Air entry with bagging. Expiration remains prolonged.':arrested?'No spontaneous breath sounds.':
      exhausted?'Almost no air entry on either side. Wheezing is barely audible.':critical?'Markedly reduced air entry on both sides, faint wheezing.':
      improved?'Air movement improved, residual bilateral wheezes.':'Bilateral expiratory wheezes with prolonged expiration.',
    clip:critical||obstruction>p.start+.13?'worsening':improved?'improved':'arrival',
    // Internal teaching variables are not shown during the learner's call.
    latent:{obstruction:Math.round(obstruction*100),fatigue:Math.round(fatigue*100),ventilation:Math.round(ventilation*100),effort:Math.round(effort*100),mental:Math.round(mental*100)}
  };
}
function reactiveArrestTime(call,until=call.time+120){
  const r=reactiveLatent(call,until);
  return r.arrestAt===Infinity?Infinity:r.arrestAt+(call.bvm?.supportedSeconds||0);
}
