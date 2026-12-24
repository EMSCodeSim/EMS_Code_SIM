'use strict';

// Isolated, reusable practice engine. It deliberately has no access to call,
// physiology, patient chart, grades or transport state. A live-case adapter may
// be selected by the bag only when that action has actually been modeled.
const equipmentPracticeBody=byId('equipmentPracticeBody');
let practiceSession=null;
const practiceTargets={
 face:{face:[50,50,'Face mask interface'],mouth:[50,65,'Oral trainer port'],nose:[50,37,'Nasal trainer port'],eye:[36,30,'Marked eye'],side:[82,67,'Side of head'],chin:[50,88,'Chin']},
 limb:{above:[24,49,'Above wound (marked trainer band)'],wound:[54,49,'Marked injury insert'],forearm:[39,49,'Marked splint fixture'],end:[85,49,'Distal hand'],edge:[52,79,'Outside trainer']},
 torso:{neck:[50,15,'Neck sizing fixture'],chestWound:[66,38,'Marked chest injury'],arm:[21,55,'Arm-support fixture'],pelvicMark:[50,80,'Marked binder band'],abdomen:[50,58,'Abdominal surface'],edge:[88,78,'Outside trainer']},
 leg:{legRail:[51,48,'Marked traction trainer mount'],foot:[51,89,'Foot fixture'],hip:[51,12,'Upper frame']},
 bench:{port:[50,35,'Training connection port'],fabric:[50,60,'Marked fabric seam'],basin:[50,70,'Marked clean test area'],cord:[50,58,'Cord training fixture'],corner:[16,82,'Outside test area'],edge:[84,32,'Unmatched connector']},
 cot:{chairMount:[50,45,'Chair restraint mount'],cotMount:[50,47,'Marked cot fixture'],sheetMount:[50,61,'Sheet handle assembly'],wheel:[84,82,'Wheel assembly'],rail:[15,25,'Unmatched rail']},
 child:{face:[50,19,'Child face mask interface'],mouth:[50,26,'Child airway training port'],arm:[35,43,'Marked upper-arm cuff fixture'],finger:[27,61,'Marked hand sensor site'],length:[50,7,'Head reference mark'],heel:[50,91,'Heel reference mark']},
 newborn:{wrap:[50,50,'Newborn warming trainer'],head:[50,19,'Face / breathing area'],edge:[84,81,'Outside trainer']}
};
const practiceGraphic={
 face:'<ellipse cx="180" cy="109" rx="71" ry="90" fill="#c4a397" stroke="#e1c6b6" stroke-width="3"/><path d="M131 69q16-9 33 0m32 0q16-9 33 0M174 78l-12 24h24M161 141q19 10 38 0" fill="none" stroke="#795f60" stroke-width="5" stroke-linecap="round"/><path d="M117 36Q180 1 243 36" fill="none" stroke="#7995a2" stroke-width="5"/>',
 limb:'<path d="M27 73q-13 36 0 72l236-9 33 19 38-9 10-34-20-15-61 5z" fill="#c4a397" stroke="#e1c6b6" stroke-width="3"/><rect x="152" y="92" width="79" height="36" rx="8" fill="#58363d" stroke="#f0a2a2" stroke-width="2" stroke-dasharray="5 4"/><path d="M35 82v55M88 79v60" stroke="#b3d4dc" stroke-width="3" stroke-dasharray="5 4"/>',
 torso:'<path d="M154 13h52v22l73 20 30 49-45 17-14-25 2 93H108l2-93-14 25-45-17 30-49 73-20z" fill="#b7a195" stroke="#e1c6b6" stroke-width="3"/><path d="M180 38v104M110 88q38 25 70 8 32 17 70-8" fill="none" stroke="#806d69" stroke-width="3"/><rect x="223" y="69" width="31" height="30" rx="6" fill="#58363d" stroke="#f0a2a2" stroke-dasharray="4 4"/><rect x="111" y="164" width="138" height="18" rx="7" fill="none" stroke="#a8d5d2" stroke-dasharray="5 4"/>',
 leg:'<rect x="147" y="11" width="65" height="176" rx="28" fill="#c4a397" stroke="#e1c6b6" stroke-width="3"/><path d="M148 179q-12 31 15 32h58l10-13-22-18" fill="#c4a397" stroke="#e1c6b6" stroke-width="3"/><path d="M111 25v168m138-168v168M111 105h138" fill="none" stroke="#9ab6c2" stroke-width="5" stroke-dasharray="9 7"/>',
 bench:'<rect x="22" y="22" width="316" height="175" rx="16" fill="#304a56" stroke="#60899b" stroke-width="3"/><path d="M40 155h280M180 47v115" stroke="#7193a2" stroke-width="3" stroke-dasharray="7 6"/><circle cx="180" cy="77" r="26" fill="#152d40" stroke="#8bd6c8" stroke-width="3"/><rect x="122" y="111" width="116" height="54" rx="14" fill="#6c8590" stroke="#bad4db" stroke-width="3"/>',
 cot:'<rect x="32" y="37" width="296" height="125" rx="24" fill="#526a75" stroke="#a9c6ce" stroke-width="4"/><rect x="47" y="51" width="266" height="96" rx="17" fill="#849daa"/><path d="M105 51v96M248 51v96" stroke="#212d36" stroke-width="10"/><path d="M55 180h250M77 162v18M283 162v18" stroke="#c5d5dd" stroke-width="7"/><circle cx="77" cy="191" r="13" fill="#142430" stroke="#91a8b1" stroke-width="4"/><circle cx="283" cy="191" r="13" fill="#142430" stroke="#91a8b1" stroke-width="4"/>',
 child:'<circle cx="180" cy="42" r="26" fill="#c4a397" stroke="#e1c6b6" stroke-width="2"/><path d="M154 66q26 14 52 0l26 21 39 45-17 14-30-30v47l-17 45h-20l-7-43-7 43h-20l-17-45v-47l-30 30-17-14 39-45z" fill="#c4a397" stroke="#e1c6b6" stroke-width="2"/><path d="M171 40h3m12 0h3m-15 12h12" stroke="#795f60" stroke-width="3" stroke-linecap="round"/><path d="M180 67v90" stroke="#9d8179" stroke-width="2"/>',
 newborn:'<circle cx="180" cy="44" r="32" fill="#c4a397" stroke="#e1c6b6" stroke-width="3"/><path d="M151 73q29 15 58 0 40 18 23 56l-23 16 11 26-25 19-15-36-15 36-25-19 11-26-23-16q-17-38 23-56z" fill="#c4a397" stroke="#e1c6b6" stroke-width="3"/><path d="M168 44h4m16 0h4m-19 11h14" stroke="#795f60" stroke-width="3" stroke-linecap="round"/>'
};
// Individual vector equipment illustrations: compact schematic views rather than
// proprietary product artwork. The same part is drawn on the practice model.
const practiceArt={
 bag:'<ellipse cx="30" cy="50" rx="23" ry="32" fill="#79c2b9"/><path d="M39 50h21l14-19h14v38H74L60 50" fill="#d0e9f2"/>',opa:'<path d="M23 20h40v26q0 27-23 39" fill="none" stroke="#90ddcf" stroke-width="19" stroke-linecap="round"/><path d="M15 20h20" stroke="#d3eeee" stroke-width="9"/>',npa:'<path d="M19 25q63 0 63 56" fill="none" stroke="#83b8ca" stroke-width="14" stroke-linecap="round"/><ellipse cx="18" cy="25" rx="9" ry="19" fill="#bee2dd"/>',suction:'<rect x="13" y="20" width="63" height="62" rx="9" fill="#9ec7c3"/><rect x="22" y="35" width="35" height="33" rx="4" fill="#193342"/><path d="M76 31h10v54H64" fill="none" stroke="#d0e9f2" stroke-width="5"/>',mask:'<path d="M50 10L91 67q5 19-41 19T9 67z" fill="#9ed7d0" fill-opacity=".8" stroke="#cee9eb" stroke-width="5"/><circle cx="50" cy="54" r="15" fill="#243b49"/><path d="M9 66h-8m90 0h8" stroke="#d0e9f2" stroke-width="7"/>',neb:'<rect x="37" y="25" width="33" height="48" rx="8" fill="#9bd5cb"/><path d="M8 51h29m33 0h20v23H72" fill="none" stroke="#d0e9f2" stroke-width="7"/>',tube:'<path d="M12 22h18q40 0 40 24t-40 24H12m58-24h17" fill="none" stroke="#8cd8d3" stroke-width="10"/><path d="M8 13v18m0 30v18m80-42v18" stroke="#d0e9f2" stroke-width="7"/>',tourniquet:'<rect x="7" y="32" width="86" height="36" rx="9" fill="#26384a" stroke="#9eb6c7" stroke-width="3"/><rect x="28" y="25" width="42" height="50" rx="5" fill="#334c62"/><path d="M21 25h58" stroke="#e2eef1" stroke-width="8" stroke-linecap="round"/>',gauze:'<path d="M26 20h50v63H26z" fill="#e8e7d5"/><path d="M28 27l46 48m0-48L28 75" stroke="#b9bcae" stroke-width="3" stroke-dasharray="4 3"/>',roll:'<rect x="22" y="20" width="52" height="60" fill="#e7e7d9"/><ellipse cx="22" cy="50" rx="12" ry="30" fill="#c6c3b7"/><ellipse cx="74" cy="50" rx="13" ry="30" fill="#e5ebe5"/><ellipse cx="74" cy="50" rx="5" ry="13" fill="#788f94"/>',dressing:'<rect x="14" y="20" width="72" height="60" rx="7" fill="#e8e8dc" stroke="#a7cad3" stroke-width="3"/><path d="M25 34h50m-50 12h50m-50 12h50m-50 12h50" stroke="#bbc4bd" stroke-width="3"/>',pressure:'<rect x="10" y="26" width="80" height="48" rx="7" fill="#dfefe5"/><rect x="31" y="20" width="38" height="60" rx="6" fill="#92bbb7"/><path d="M16 50h68" stroke="#517c82" stroke-width="5"/>',seal:'<rect x="11" y="14" width="78" height="74" rx="12" fill="#85b9cb" stroke="#e2f2f5" stroke-width="3"/><circle cx="50" cy="51" r="18" fill="#e0ece4"/><path d="M40 51h20m-10-10v20" stroke="#50747c" stroke-width="4"/>',shield:'<path d="M11 49Q50 4 89 49Q50 93 11 49z" fill="#b9dce7" stroke="#eef6fa" stroke-width="4"/><circle cx="50" cy="49" r="8" fill="#446571"/>',shears:'<path d="M35 60L86 12 55 64M55 64l30 20" stroke="#d3e9ef" stroke-width="8" stroke-linecap="round"/><circle cx="26" cy="72" r="16" fill="none" stroke="#8ad0c0" stroke-width="8"/><circle cx="60" cy="77" r="15" fill="none" stroke="#8ad0c0" stroke-width="8"/>',tape:'<circle cx="50" cy="50" r="35" fill="#efead6" stroke="#a3b7b5" stroke-width="4"/><circle cx="50" cy="50" r="17" fill="#203744" stroke="#e6dcc2" stroke-width="5"/>',bottle:'<rect x="30" y="26" width="40" height="59" rx="12" fill="#a7d6d2"/><rect x="40" y="10" width="20" height="20" rx="3" fill="#e4eef1"/><rect x="35" y="48" width="30" height="20" fill="#dcebea"/>',splint:'<path d="M11 20h65l13 60H24z" fill="#f5c272" stroke="#ffdf9d" stroke-width="4"/><path d="M22 36h55m-49 14h51M32 65h50" stroke="#a67a46" stroke-width="3"/>',rigid:'<rect x="10" y="20" width="80" height="60" rx="7" fill="#bbc3b9"/><path d="M17 30h66v40H17z" stroke="#72929c" stroke-width="5" fill="none"/><path d="M32 18v64m37-64v64" stroke="#334c62" stroke-width="9"/>',traction:'<path d="M13 14v72m74-72v72M13 20h74M13 80h74" stroke="#b4c8d3" stroke-width="7" fill="none"/><path d="M14 42h72M14 65h72" stroke="#426074" stroke-width="8"/>',sling:'<path d="M10 18l80 63H10z" fill="#d3e8e1" stroke="#adcac8" stroke-width="4"/><path d="M10 18q42-24 80 63" fill="none" stroke="#8bb4b5" stroke-width="5"/>',collar:'<path d="M12 34h23l15 18 15-18h23v35H12z" fill="#e0eee5" stroke="#96b7be" stroke-width="4"/><path d="M15 63h70" stroke="#80b9c2" stroke-width="5"/>',binder:'<rect x="7" y="27" width="86" height="46" rx="5" fill="#9bb3c2"/><rect x="35" y="22" width="30" height="56" rx="5" fill="#243e52"/><path d="M11 50h78" stroke="#587689" stroke-width="4"/>',chair:'<path d="M22 14v43h54l9 28M22 57l-9 28M22 40h53v17" fill="none" stroke="#bdd8db" stroke-width="7"/><rect x="27" y="39" width="48" height="15" fill="#6eb3ad"/><circle cx="14" cy="85" r="8" fill="#365467"/><circle cx="86" cy="85" r="8" fill="#365467"/>',cot:'<rect x="7" y="20" width="86" height="30" rx="8" fill="#a9d1cd"/><path d="M12 50l66 32M88 50L22 82" stroke="#bdd8db" stroke-width="7"/><circle cx="22" cy="84" r="7" fill="#365467"/><circle cx="78" cy="84" r="7" fill="#365467"/>',sheet:'<rect x="15" y="15" width="70" height="70" rx="7" fill="#c9dfd7"/><path d="M15 29H5v13h10m0 16H5v13h10m70-42h10v13H85m0 16h10v13H85" stroke="#8caeaf" stroke-width="6" fill="none"/>',blanket:'<rect x="10" y="16" width="80" height="68" rx="8" fill="#c5b7a7"/><path d="M10 38h80m-80 22h80M30 16v68m40-68v68" stroke="#debfa1" stroke-width="4"/>',ruler:'<rect x="7" y="39" width="86" height="22" rx="3" fill="#f3d18b"/><path d="M16 39v14m12-14v9m12-9v14m12-14v9m12-9v14m12-14v9m12-9v14" stroke="#594e40" stroke-width="3"/>',cuff:'<rect x="5" y="30" width="51" height="40" rx="5" fill="#7b94a5"/><circle cx="76" cy="34" r="18" fill="#e3ede9" stroke="#9abcc4" stroke-width="4"/><path d="M76 34l7-10m-27 28q32 0 32 30" fill="none" stroke="#254254" stroke-width="4"/>',probe:'<path d="M23 28h52v18H45v8h30v18H23q-12-22 0-44z" fill="#bce1df" stroke="#7698a5" stroke-width="3"/><path d="M76 60q18 0 18 22" fill="none" stroke="#8edace" stroke-width="5"/>',restraint:'<path d="M15 16l35 35 35-35M15 85l35-34 35 34" stroke="#a7c6ce" stroke-width="12" fill="none"/><rect x="36" y="38" width="28" height="27" rx="5" fill="#d5e9ed"/>',obkit:'<rect x="10" y="22" width="80" height="60" rx="10" fill="#91c5ba"/><path d="M31 22v-9h38v9" fill="none" stroke="#bdd8db" stroke-width="6"/><path d="M50 35v32m-16-16h32" stroke="#ecf3ec" stroke-width="8"/>',clamp:'<path d="M12 25h79v17H55l-16 8 16 8h36v17H12z" fill="#e1eae4" stroke="#9ebbc3" stroke-width="3"/><path d="M13 50h29" stroke="#8bafae" stroke-width="4"/>',bulb:'<ellipse cx="39" cy="62" rx="30" ry="25" fill="#7bb6cc"/><path d="M45 41l37-31 10 9-27 40" fill="#a8d8e2" stroke="#9bc7d7" stroke-width="3"/>'
};
function practiceSvg(art,cls=''){
 return '<svg class="'+cls+'" viewBox="0 0 100 100" aria-hidden="true">'+practiceArt[art]+'</svg>';
}
function practiceButton(parent,label,fn,cls=''){
 const b=item(parent,'button',label);b.type='button';if(cls)b.className=cls;b.onclick=fn;return b;
}
function practiceDiagram(d,s){
 const map=item(equipmentPracticeBody,'div','');map.className='ep-map';map.dataset.mechanic=d.mechanic;
 map.innerHTML='<svg viewBox="0 0 360 220" role="img" aria-label="Fictional '+d.scene+' equipment training model">'+practiceGraphic[d.scene]+'</svg>';
 const targets=practiceTargets[d.scene],correct=targets[d.target];
 if(s.stage===1){
  // Display the actual training target and two plausible or unmatched physical
  // fixtures. Position selection is a spatial interaction, not an action label.
  const distractors=Object.keys(targets).filter(k=>k!==d.target);
  // Space all interactive targets apart on a narrow phone, including
  // distractors relative to each other (not just relative to the answer).
  const chosen=[d.target];
  for(const key of distractors){
   if(chosen.length===3)break;
   if(chosen.every(other=>Math.hypot((targets[key][0]-targets[other][0])*2.6,(targets[key][1]-targets[other][1])*1.6)>49))chosen.push(key);
  }
  for(const key of chosen){
   const [x,y,label]=targets[key];
   const b=practiceButton(map,'+',()=>{if(key===d.target){s.stage=2;s.feedback='';renderEquipmentPractice();}else{s.feedback='That fixture does not match this trainer. Recheck the marked area and select another.';renderEquipmentPractice();}},'ep-target');
   b.style.left='clamp(23px,'+x+'%,calc(100% - 23px))';b.style.top='clamp(23px,'+y+'%,calc(100% - 23px))';b.dataset.practiceTarget=key;b.setAttribute('aria-label',label);b.title=label;
  }
 }else if(s.stage>=2){
  const overlay=item(map,'div','');overlay.className='ep-overlay';overlay.style.left=correct[0]+'%';overlay.style.top=correct[1]+'%';overlay.innerHTML=practiceSvg(d.art);if(s.operated)overlay.classList.add('ep-operated');
  if(s.operated&&d.mechanic==='measure'){overlay.classList.add('ep-length-strip');overlay.style.top='50%';overlay.innerHTML='<svg viewBox="0 0 48 200" aria-hidden="true"><rect x="8" y="4" width="32" height="192" rx="4" fill="#f4d082"/><path d="M8 15h21m-21 15h13m-13 15h21m-21 15h13m-13 15h21m-21 15h13m-13 15h21m-21 15h13m-13 15h21m-21 15h13m-13 15h21m-21 15h13" stroke="#6b5937" stroke-width="2"/><rect x="10" y="167" width="28" height="27" rx="3" fill="#90c7c2"/><text x="24" y="184" fill="#18333b" text-anchor="middle" font-size="15" font-weight="bold">C</text></svg>';}
  if(d.mechanic==='breath'){
   const rise=item(map,'span',s.operated?'Chest rise':'Chest at rest');rise.className='ep-chest'+(s.operated?' up':'');rise.style.left='50%';rise.style.top=d.scene==='child'?'43%':'83%';
  }
  if(d.mechanic==='bleed'){const indicator=item(map,'span',s.operated?'Trainer flow stopped':'Trainer flow active');indicator.className='ep-flow '+(s.operated?'stopped':'');}
 }
}
function practiceMechanism(d,s){
 const box=item(equipmentPracticeBody,'div','');box.className='ep-mechanism';box.dataset.active=String(s.operated);box.dataset.kind=d.mechanic;
 const active=s.operated, ink=active?'#69dfbe':'#a5bcc5';
 const frames={
 breath:'<path d="M92 12q-22 0-28 24-8 23 0 40h32V12m32 0q22 0 28 24 8 23 0 40h-32V12" fill="'+ink+'" opacity=".65" transform="translate(110 44) scale('+(active?'1.12':'.93')+') translate(-110 -44)"/><path d="M110 4v23m0 0L90 50m20-23l20 23" stroke="#c6e1e3" stroke-width="6" fill="none"/>',
 suction:'<rect x="17" y="26" width="56" height="45" rx="6" fill="#345566" stroke="#86acb8" stroke-width="3"/><rect x="20" y="'+(active?'49':'60')+'" width="50" height="'+(active?'19':'8')+'" fill="#6fd5cc"/><path d="M72 37h55v26h25" fill="none" stroke="'+ink+'" stroke-width="6"/><rect x="152" y="21" width="50" height="60" rx="8" fill="#d6e7e8"/><rect x="156" y="'+(active?'48':'75')+'" width="42" height="'+(active?'28':'0')+'" fill="#6fd5cc"/>',
 flow:'<path d="M10 44h200" stroke="#60889c" stroke-width="18" stroke-linecap="round"/><path d="M10 44h200" stroke="'+ink+'" stroke-width="5" stroke-dasharray="'+(active?'16 7':'2 12')+'"/>',
 bleed:'<path d="M15 45h190" stroke="#c6a296" stroke-width="35" stroke-linecap="round"/><path d="M20 45h'+(active?'80':'177')+'" stroke="#d36b70" stroke-width="10" stroke-linecap="round"/><rect x="91" y="21" width="30" height="48" rx="5" fill="'+ink+'"/><path d="M102 32v26" stroke="#23434b" stroke-width="5"/>',
 lock:'<rect x="37" y="35" width="147" height="40" rx="9" fill="#456675"/><path d="M83 37V23q0-19 28-19t28 19v'+(active?'14':'0')+'" stroke="'+ink+'" stroke-width="10" fill="none" stroke-linecap="round"/><rect x="90" y="35" width="39" height="35" rx="7" fill="'+ink+'"/>',
 cut:'<rect x="35" y="12" width="150" height="66" rx="5" fill="#adbec6"/><path d="M110 12v66" stroke="'+(active?'#132c3b':'#718f9c')+'" stroke-width="'+(active?'14':'2')+'" stroke-dasharray="'+(active?'0':'5 5')+'"/>',
 warm:'<ellipse cx="110" cy="44" rx="61" ry="30" fill="#c6a296"/>'+(active?'<rect x="48" y="26" width="124" height="48" rx="10" fill="#e6c49b"/><path d="M48 42h124m-124 16h124" stroke="#b79b7a" stroke-width="3"/>':'<rect x="144" y="6" width="44" height="18" rx="4" fill="#e6c49b"/>'),
 monitor:'<rect x="28" y="10" width="164" height="68" rx="8" fill="#304955" stroke="#84b1b6" stroke-width="3"/><rect x="37" y="18" width="146" height="52" rx="5" fill="#10262e"/><text x="110" y="41" fill="'+ink+'" text-anchor="middle" font-size="18" font-weight="bold">'+(active?'98% SpO₂':'—')+'</text><text x="110" y="60" text-anchor="middle" font-size="12" fill="'+ink+'">'+(active?'105/min':'Sensor ready')+'</text>',
 open:'<rect x="36" y="32" width="148" height="42" rx="8" fill="#88b9b5"/><path d="'+(active?'M36 32L20 6h164l0 26':'M36 32V16h148v16')+'" stroke="#d6e8e5" fill="#5b8791" stroke-width="4"/>'+(active?'<rect x="46" y="42" width="35" height="22" rx="4" fill="#e4e8d9"/><circle cx="108" cy="53" r="11" fill="#d8e8e8"/><rect x="139" y="42" width="35" height="22" rx="4" fill="#c8d7dc"/>':''),
 seal:'<ellipse cx="110" cy="44" rx="63" ry="30" fill="#c4a397"/><ellipse cx="110" cy="44" rx="48" ry="24" stroke="'+ink+'" stroke-width="8" stroke-dasharray="'+(active?'0':'12 8')+'" fill="#85b9cb" fill-opacity=".35"/>',
 measure:'<rect x="18" y="30" width="'+(active?'184':'62')+'" height="31" rx="5" fill="#efd28f"/><path d="M26 30v17m14-17v10m14-10v17m14-17v10m14-10v17m14-17v10m14-10v17m14-17v10m14-10v17m14-17v10m14-10v17m14-17v10" stroke="#6c5b3d" stroke-width="2"/>'+(active?'<rect x="168" y="32" width="32" height="27" rx="4" fill="#76bfb2"/><text x="184" y="51" text-anchor="middle" fill="#182d36" font-weight="bold">C</text>':''),
 secure:'<rect x="24" y="29" width="172" height="40" rx="18" fill="#c4a397"/><rect x="66" y="22" width="88" height="54" rx="8" fill="#a7c7c5"/><path d="M84 13v'+(active?'70':'27')+'m52-27v'+(active?'70':'27')+'" stroke="'+ink+'" stroke-width="11"/>',
 fit:'<rect x="35" y="22" width="150" height="44" rx="18" fill="#c4a397"/><path d="M82 14v60m56-60v60" stroke="#a4c3c8" stroke-width="14"/><path d="M94 44h32" stroke="'+ink+'" stroke-width="12" stroke-dasharray="'+(active?'0':'5 5')+'"/>'
 };
 if(frames[d.mechanic])box.innerHTML='<svg viewBox="0 0 220 88" aria-hidden="true">'+frames[d.mechanic]+'</svg>';
 else box.hidden=true;
}
function renderEquipmentPractice(){
 const s=practiceSession;if(!s)return;const d=s.definition;
 equipmentPracticeBody.replaceChildren();
 const step=item(equipmentPracticeBody,'div','');step.className='ep-progress';
 ['Select equipment','Place / connect','Operate / verify'].forEach((label,i)=>{const el=item(step,'span',label);if(s.stage===i)el.classList.add('current');if(s.stage>i)el.classList.add('done');});
 if(s.stage===0){
  item(equipmentPracticeBody,'p',d.prompt);
  const choices=item(equipmentPracticeBody,'div','');choices.className='ep-choices';
  // rotate the correct option by name so it is not always the first card
  const offset=d.name.length%3;
  for(let i=0;i<3;i++){const index=(i+offset)%3;
   const b=practiceButton(choices,'',()=>{if(index===0){s.stage=1;s.feedback='';}else{s.feedback='This selection does not match the trainer reference. Try another item.';}renderEquipmentPractice();},'ep-choice');
   b.dataset.practiceChoice=String(index);b.innerHTML=practiceSvg(d.art,'ep-icon ep-choice-'+index);
   item(b,'span',d.options[index]);
  }
 }else if(s.stage===1){
  item(equipmentPracticeBody,'p',d.placement+'. Tap the corresponding location on the model.');
  practiceDiagram(d,s);
  item(equipmentPracticeBody,'small','All targets are on a separate marked training model.');
 }else{
  item(equipmentPracticeBody,'p',s.operated?d.result:d.operation+'.');
  practiceDiagram(d,s);
  practiceMechanism(d,s);
  const screen=item(equipmentPracticeBody,'div','');screen.className='ep-device-status'+(s.operated?' complete':'');screen.setAttribute('role','status');
  screen.textContent=s.operated?({monitor:'SpO₂ 98%  |  Pulse 105/min',gauge:'Gauge released',breath:'Chest rise observed',bleed:'Training flow stopped',flow:'Test flow verified',suction:'Test suction verified',lock:'Locked',warm:'Covered',measure:'Trainer band C',cut:'Fabric opened',open:'Pack open',fit:'Fit checked',seal:'Seal checked',secure:'Secured'}[d.mechanic]||'Trainer check complete'):'Trainer ready • awaiting operation';
  const controls=item(equipmentPracticeBody,'div','');controls.className='ep-controls';
  if(!s.operated){
   if(d.mechanic==='gauge'){
    // Simulated non-calibrated cuff function: tactile gauge animation, not
    // pediatric pressure values or a clinical reading.
    const meter=item(controls,'div','');meter.className='ep-gauge';meter.innerHTML='<svg viewBox="0 0 100 100" aria-label="Training cuff gauge, not a calibrated reading"><circle cx="50" cy="50" r="45" fill="#d4e7e5" stroke="#527c90" stroke-width="4"/><path d="M14 65l7-3m0-31l7 4m22-29v10m29 15l-7 4m14 30l-7-3" stroke="#17394b" stroke-width="3"/><path d="M50 50L50 14" stroke="#b54b47" stroke-width="4" transform="rotate('+(-125+s.pumps*55)+' 50 50)"/><circle cx="50" cy="50" r="4" fill="#17394b"/></svg>';
    const b=practiceButton(controls,s.pumps<3?'Squeeze trainer bulb':'Release trainer valve',()=>{if(s.pumps<3)s.pumps++;else{s.operated=true;s.stage=3;}renderEquipmentPractice();},'primary');b.id='practiceOperate';
   }else{
    const button=practiceButton(controls,d.operation,()=>{s.operated=true;s.stage=3;renderEquipmentPractice();},'primary');button.id='practiceOperate';
   }
  }else{
   const complete=item(controls,'p','Practice complete. This activity did not alter the patient, call time or grade.');complete.className='ep-complete';
   const again=practiceButton(controls,'Practice again',()=>{s.stage=0;s.operated=false;s.pumps=0;s.feedback='';renderEquipmentPractice();});again.id='practiceAgain';
   const done=practiceButton(controls,'Return to equipment',()=>byId('bagItemDialog').close(),'primary');done.id='practiceDone';
  }
 }
 if(s.feedback){const f=item(equipmentPracticeBody,'p',s.feedback);f.className='ep-feedback';f.setAttribute('role','alert');}
 if(s.stage>0&&!s.operated){const b=practiceButton(equipmentPracticeBody,'Start over',()=>{s.stage=0;s.operated=false;s.pumps=0;s.feedback='';renderEquipmentPractice();},'ep-restart');b.id='practiceRestart';}
}
function openEquipmentPractice(name){
 const definition=equipmentPracticeCatalog[name];if(!definition)return false;
 practiceSession={definition,stage:0,operated:false,pumps:0,feedback:''};
 renderEquipmentPractice();return true;
}
byId('bagItemDialog').addEventListener('close',()=>{practiceSession=null;equipmentPracticeBody.replaceChildren();});
