// Original vector assets. All controls, readings and patient state stay with their simulators.
(()=>{
'use strict';
const $=s=>document.querySelector(s);
const all=s=>Array.from(document.querySelectorAll(s));
const path=(d,fill='none',stroke='none',width=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
const circle=(x,y,r,f)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>';
const rect=(x,y,w,h,r,f)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'"/>';
const group=(t,content)=>'<g transform="'+t+'">'+content+'</g>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const teal='#62ecd3',gold='#ffd589',dark='#102a3e',paper='#eaf7ff',coral='#ff9086',metal='url(#alloy)',skin='url(#flesh)',enamel='url(#enamel)',blue='#81cdff';
const gradient=(name,colors)=>'<linearGradient id="'+name+'" x2=".85" y2="1">'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>';
const defs=gradient('alloy',['#849eb0','#fff','#b6cbd5','#608498','#d3e5ed'])+gradient('flesh',['#ffd9b0','#e8a77c','#ad674b'])+gradient('enamel',['#5887a0','#284762','#0b2135'])+gradient('lung',['#ffb9a3','#e57c72','#a04551']);
const line=(d,c=teal,w=3)=>path(d,'none',c,w);
const flip=s=>s+group('translate(120 0) scale(-1 1)',s);
const face=path('M29 82Q30 65 49 59V49H71V59Q90 65 91 82',enamel)+path('M50 51V60L60 69 70 60V51',skin)+path('M39 30C30 24 34 44 40 42Q60 78 80 42C86 44 90 24 81 30Q83 8 60 7Q37 8 39 30',skin)+path('M39 34Q27 7 53 6Q83 -1 83 23L80 34L75 18Q63 25 47 20Z','#372f34')+flip(line('M45 30Q49 27 55 30','#593529',2)+path('M45 34Q50 30 56 34Q51 37 45 34',paper)+circle(51,34,2,dark)+circle(50,33,.6,'white'))+line('M59 34L57 41L61 42','#9d5747',1.3)+line('M53 47Q60 49 67 47','#8f4444',2);
const lungs=flip(path('M53 23C36 10 7 70 25 74L49 66Q57 65 53 23','url(#lung)')+line('M60 34L43 48L33 61M43 48L43 59M43 48L40 35','#ffded2',3))+line('M60 9V34',metal,6)+repeat(5,i=>line('M57 '+(11+i*4)+'h6','#688497',1));
const eye=path('M6 43Q55 -13 114 43Q62 98 6 43',paper)+circle(60,43,26,dark)+circle(60,43,24,'#348a91')+repeat(40,i=>group('rotate('+i*9+' 60 43)',line('M60 21L61 '+(30+i%5),i%3?'#88cbba':'#23636b',1.6)))+circle(60,43,13,'#051520')+circle(53,35,5,'white')+circle(68,49,2,paper)+line('M6 43Q55 -13 114 43',metal,4);
const scope=line('M25 12C-3 66 61 66 40 13M30 53Q32 81 64 71Q86 65 83 38',metal,5)+circle(83,35,20,metal)+circle(83,35,15,enamel)+circle(83,35,11,teal)+circle(83,35,8,dark)+circle(25,12,4,teal)+circle(40,13,4,teal);
const clipboard=rect(29,7,62,72,7,metal)+rect(34,12,52,62,3,'#f3fafb')+rect(47,4,26,13,4,enamel)+repeat(3,i=>group('translate(0 '+i*16+')',line('M39 29l3 3 6-8','#057f7e',3)+line('M54 28h24','#568298',3)));
const dial=circle(60,44,38,metal)+circle(60,44,34,dark)+circle(60,44,31,paper)+repeat(31,i=>group('rotate('+(-150+i*10)+' 60 44)',line('M60 15v'+(i%5?3:7),dark,i%5?1:2)))+line('M60 44L44 26','#c04243',3)+circle(60,44,4,dark);
const monitor=rect(10,10,100,64,10,metal)+rect(14,14,92,55,7,'#081d30')+repeat(5,i=>line('M19 '+(21+i*10)+'H101','#17374b',1));
const drop=path('M60 10C54 24 35 41 39 56A22 22 0 0 0 81 56C85 41 66 24 60 10','url(#lung)')+line('M49 45Q41 59 55 65','#ffe2d9',4);
const chat=group('translate(-12 4) scale(.9)',face)+path('M67 10h40q6 0 6 6v18q0 6-6 6H84L71 51V40Q61 40 61 34V16Q61 10 67 10',teal)+repeat(3,i=>circle(74+i*12,25,3,dark));
const target=(x,y)=>circle(x,y,10,dark)+circle(x,y,7,coral)+circle(x,y,3,paper);
const torso=path('M49 6V16L26 23Q16 29 16 52L32 56L37 45L33 79H87L83 45L88 56L104 52Q104 28 94 23L71 16V6',skin)+flip(line('M31 25L55 30M38 44Q49 48 58 44','#a56851',1.6))+circle(60,63,2,'#95533b');
const icons={
 bp:dial,pulse:circle(60,43,37,enamel)+line('M6 44H35L44 35L53 58L62 12L71 68L80 44H114',coral,4),
 'respiratory-rate':lungs,'pulse-ox':monitor+line('M20 45Q24 5 31 28T44 48L50 43L57 52Q63 6 72 28T84 48L90 43L99 52',blue,3),
 bgl:drop+group('translate(5 0)',rect(65,29,35,50,6,metal)+rect(69,34,27,20,3,'#41777d')+line('M76 43h13',teal,2)+circle(82,64,5,enamel)),
 temperature:group('rotate(39 60 42)',rect(50,4,20,65,9,metal)+circle(60,67,13,metal)+circle(60,67,8,coral)+line('M60 67V23','#d44549',6)+repeat(5,i=>line('M65 '+(15+i*8)+'h6',dark,1.5))),
 trends:monitor+line('M21 51L44 42L67 31L98 22',teal)+line('M21 24L44 37L67 44L98 57',gold)+circle(98,22,4,teal)+circle(98,57,4,gold),
 'full-vitals-set':clipboard,skin:rect(38,5,44,81,22,skin)+rect(45,12,30,36,12,'#ffd5c3')+path('M46 42Q60 31 74 42L70 47H50Z',paper)+line('M47 62Q60 59 73 62','#af715b',2),
 'pupil-lab':eye,pupil:eye+line('M8 14H26M8 14L15 7M8 14L15 21M94 14H112L105 7M112 14L105 21',gold,2),
 avpu:face+repeat(3,i=>line('M'+(87+8*i)+' '+(24-4*i)+'q10 '+(11+4*i)+' 0 '+(22+8*i),teal,2.5)),
 aao:chat,gcs:face+group('translate(65 25) scale(.65)',clipboard),
 'visual-airway-assessment':face+line('M60 48Q65 54 60 74',teal,5),
 'respiratory-assessment-visual':lungs+group('translate(58 32) scale(.58)',scope),
 'breath-sound-simulator':scope,'sample-history':chat+group('translate(57 39) scale(.5)',clipboard),
 'pain-opqrst':torso+target(75,39),chest:torso+group('translate(21 15) scale(.65)',lungs),
 'abdomen-pelvis-visual':torso+line('M60 43V78M35 60H85',paper,2)+target(48,70),
 'distal-csm-assessment':group('rotate(-38 60 42)',rect(43,3,34,86,16,skin)+rect(49,10,22,25,8,'#ffdfce')+target(60,55)),
 'visual-neuro-stroke-assessment':face+line('M60 4V78',teal,1.5)+target(88,50),
 'visual-trauma-body-exam':torso+target(46,32)+target(74,65),
 'pediatric-assessment-triangle':line('M60 5L15 75H105Z',teal,5)+group('translate(25 26) scale(.58)',face),
 stroke:face+group('translate(60 42) scale(.5)',dial),
 'initial-assessment-video':monitor+path('M50 25L80 41L50 57Z',teal),
 capnography:monitor+line('M20 54H27L30 32L48 29L51 54H68L71 32L89 29L92 54H100',gold)
};
let serial=0;
function badge(key){
 const keyId='emscArt'+(++serial)+'-';
 const svg='<svg class="cs-graphic" viewBox="0 0 120 86" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><defs>'+defs+'</defs>'+(icons[key]||clipboard)+'</svg>';
 return svg.replaceAll('id="','id="'+keyId).replaceAll('url(#','url(#'+keyId);
}
const aliases={'airway-assessment':'visual-airway-assessment','breathing-assessment':'respiratory-assessment-visual','chest-assessment':'chest','abdominal-assessment':'abdomen-pelvis-visual','perfusion-assessment':'distal-csm-assessment','motor-sensory-assessment':'visual-neuro-stroke-assessment','trauma-assessment':'visual-trauma-body-exam'};
for(const links of all('.vital-card .sk-links')){
 const key=links.querySelector('a').pathname.split('/').pop().split('.')[0];
 const h=links.parentNode.querySelector('h3');
 h?.insertAdjacentHTML('afterbegin','<span class="cs-icon">'+badge(aliases[key]||key)+'</span>');
}
const id=document.body.dataset.skill;
if(!id)return;
$('#skillRoom h1')?.insertAdjacentHTML('afterbegin',badge(id));
// Enhance the existing artwork in place so gaze, droop, refill, and breathing
// continue to use the original patient data and event handlers.
function add(node,markup,where='beforeend'){
 node?.insertAdjacentHTML(where,'<g aria-hidden="true" pointer-events="none" stroke-linejoin="round" stroke-linecap="round">'+markup+'</g>');
}
function mirror(half,axis){return half+group('translate('+2*axis+' 0) scale(-1 1)',half)}
const hair='#342624',crease='#864831';
const portrait=$('.va-airway svg,.va-stroke-face svg');
if(portrait){
 const cheeks=mirror(path('M61 35Q65 87 92 105Q72 97 61 71L55 63L54 50L61 61Z','#73321e','none')+line('M55 60Q48 44 59 51M73 58Q82 63 90 57M85 71Q80 75 79 82M77 37Q86 36 91 40',crease,1.2),100);
 const details='<defs>'+gradient('cloth',['#254e65','#5e9ab1','#24465d'])+gradient('locks',['#684634','#372827','#1b191e'])+'</defs>'+
 path('M6 180Q6 147 32 136L70 117Q100 151 130 117L171 138Q195 151 195 180Z','url(#cloth)')+
 line('M70 120Q100 159 130 120','#1d4054',6)+line('M70 124Q100 163 130 124','#9fd2d7',1.2)+
 '<g opacity=".26">'+cheeks+mirror(line('M34 139L58 180M80 100L91 125M80 155L39 146','#291714',2),100)+'</g>'+
 path('M59 51L54 27Q57 4 77 6Q94 -1 120 5Q150 8 141 51L132 32Q115 13 85 27Q73 31 69 28Z','url(#locks)')+
 repeat(11,i=>line('M'+(60+i*.8)+' '+(20+i)+'Q'+(73+i)+' '+(2+i*2)+' '+(104+i*2)+' '+(8+i),'#ac78543b',.9))+
 mirror(line('M69 51Q80 42 93 51','#482925',1.5)+line('M71 48Q80 41 92 48','#914c3a88',1)+circle(81,51,3.6,'#624739')+circle(81,51,2.2,'#201b19')+circle(80,50,1,'#fff')+line('M69 44Q79 36 92 44',hair,2.3),100)+
 path('M100 48L94 66Q99 69 105 66Z','#ffdcad')+mirror(line('M93 68l4 1',crease,1.5),100)+line('M94 92Q100 94 106 92','#914b3a66',1.5);
 add($('#lips'),details,'beforebegin');
}
const trauma=$('.va-body svg');
if(trauma){
 add(trauma,mirror(line('M95 24Q100 21 106 24',hair,1.8)+circle(101,29,3,paper)+circle(101,29,2,dark)+line('M76 225Q72 261 84 265M80 277Q88 310 82 332M66 99L47 91M73 161L92 165L97 195L70 192Z','#372e354f',2),110)+
 line('M109 29L107 35H111M104 41Q110 43 116 41',crease,1.8)+
 line('M88 53Q110 83 132 53M66 157H153','#1d3847',5)+
 path('M78 334L61 345Q55 350 58 358H95L93 336Z M142 334L159 345Q165 350 162 358H125L127 336Z',dark,'#8da4b2',2));
}
if($('#person')){
 add($('#person #head'),line('M0 -2L-2 3H1','#ac6448',1.2)+mirror(line('M-16 3Q-11 6 -5 4','#bb735960',1),0));
 add($('#person #arms-down'),path('M83 85L100 105L117 85Z','#d99670')+line('M81 85L100 107L119 85M75 153Q100 159 125 153','#194857',3)+path('M104 111h16v16l-8 4-8-4Z','#294d60','#81a3ad',1),'beforebegin');
}
const ribs=mirror(line('M125 62Q91 39 46 55M124 60Q112 44 108 22','#ffebc4aa',4)+
 line('M91 141L78 125L72 97M92 141L106 154L109 178M92 161L78 183M72 97L80 83M73 110L61 100M78 125L63 127M69 158L61 174M106 155L111 146','#fff3d0a6',2.3)+
 line('M58 104Q56 124 47 157M18 108Q33 75 49 66M64 188Q78 217 117 222','#733f3340',2),130);
add($('.va-chest svg'),ribs+repeat(8,i=>line('M125 '+(41+i*7)+'h10','#fcf2d6bd',2)));
const bodyOutline='M137 27Q130 50 104 55Q49 60 32 94L17 211L48 223L73 147Q72 182 86 239Q94 282 79 327Q160 369 241 327Q226 282 234 239Q248 182 247 147L272 223L303 211L288 94Q271 60 216 55Q190 50 183 27Z';
for(const panel of all('.art-front,.art-back')){
 panel.querySelector('.sv-torso-body')?.setAttribute('d',bodyOutline);
 add(panel,mirror(line('M145 45Q158 84 149 94Q116 82 78 91M74 144Q72 115 52 101M77 173Q72 158 69 139','#753e354d',3)+line('M82 83Q125 82 146 98','#fff4d685',4),160));
}
add($('.art-front'),group('translate(30 29)',ribs));
const abdomen=$('.va-abdomen');
if(abdomen){
 const side=line('M9 32Q35 24 65 54T126 85M18 228Q46 229 80 279M61 88Q40 142 60 202','#6b372c55',4)+line('M23 37Q59 30 89 73M88 115Q69 165 90 200','#fff0d74d',5);
 abdomen.insertAdjacentHTML('afterbegin','<svg class="cs-abd" viewBox="0 0 275 300" aria-hidden="true">'+mirror(side,137.5)+line('M137 86V138M137 167V247','#67382b26',3)+path('M0 258Q138 280 275 258V300H0Z','#2c4c65')+line('M0 268Q138 290 275 268','#96aab7',2)+'</svg>');
}
add($('#heart svg'),line('M3 83Q86 72 154 82T222 74M65 80Q85 95 134 91L163 101M191 61Q203 87 204 121','#2e796f34',2)+line('M8 50Q89 61 143 52M157 118L120 114M251 79Q265 68 285 65','#fff3d872',2.5));
add($('#meter #strip'),'<defs>'+gradient('grip',['#143c46','#457881','#0a303b'])+'</defs>'+
 rect(59,356,302,186,34,'url(#grip)')+repeat(9,i=>line('M89 '+(387+15*i)+'h242','#87c2c559',3))+
 line('M66 65Q66 40 91 40H151M269 40H329Q354 40 354 65','#b9e6ef80',4)+
 line('M210 284V298M199 292A14 14 0 1 0 221 292',teal,3)+
 path('M91 90H275L135 222H91Z','#ffffff21')+
 repeat(4,i=>circle(272+i*12,298,3,'#8ac5cb')),'beforebegin');
for(const side of ['L','R']){
 const svg=$('#svg'+side);
 if(!svg)continue;
 add(svg,repeat(12,i=>line('M'+(30+i*15)+' '+(77-21*Math.sin(i*.27))+'l-4 -6','#57332495',1.4))+
 line('M20 85Q120 32 220 85','#482b26',3.4)+line('M20 85Q120 138 220 85','#a5574a',2.4)+
 line('M32 67Q111 21 209 68M49 109Q121 138 201 106','#873b2f78',2)+
 path('M21 49Q69 5 164 24L209 44Q100 21 21 49','#55392ddd')+
 line('M31 93Q120 140 211 92','#fff1df80',2));
}
for(const svg of all('#eyes figure')){
 const lids=svg.querySelector('.orbit');
 if(lids)lids.classList.add('cs-depth');
}
// Instrument details are decorative. All numeral displays remain live text.
for(const clock of all('.stopwatch-face,[data-skill=respiratory-rate] .stopwatch')){
 clock.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" class="cs-ticks" viewBox="0 0 200 200">'+repeat(60,i=>group('rotate('+i*6+' 100 100)',line('M100 6v'+(i%5?6:10),i%5?'#718895':'#123e49',i%5?1:2)))+'</svg>');
}
const bp=$('#gauge-container');
if(bp){
 const pump=$('#pumpBtn');
 pump.insertAdjacentHTML('afterbegin','<svg class="cs-pump" aria-hidden="true" viewBox="0 0 40 45">'+rect(16,2,8,12,2,dark)+rect(12,6,20,5,1,'#ffffffe0')+path('M19 11Q4 22 7 33C10 47 30 47 33 33Q35 22 21 11',dark)+line('M12 30Q12 23 19 18','#90b7c7',3)+'</svg>');
}
const graphicFor={patient:'full-vitals-set',loc:'avpu',pulse:'pulse',resp:'respiratory-rate',bp:'bp',spo2:'pulse-ox',temperature:'temperature',skin:'skin',pupils:'pupil-lab',bgl:'bgl',trend:'trends'};
for(const card of all('#vitalsForm .card')){
 const input=card.querySelector('input,textarea,select');
 const h=card.querySelector('h2');
 if(h&&input)h.insertAdjacentHTML('afterbegin',badge(graphicFor[input.id]));
}
for(const [selector,key] of Object.entries({'#q-eyes':'pupil-lab','#q-verbal':'aao','#q-motor':'skin','#observeBtn':'pupil-lab','#voiceBtn':'aao','#painBtn':'skin','#airwayBtn':'visual-airway-assessment','#askPerson':'avpu','#askPlace':'initial-assessment-video','#askTime':'bp','#askEvent':'sample-history'})){
 const node=$(selector);
 if(node)node.insertAdjacentHTML('afterbegin',badge(key));
}
if($('#examInterview')){
 const update=()=>{
   const host=$('#examInterview'),buttons=all('.exam-strip button');
   if(!host||!buttons.length)return;
   let track=$('.cs-progress');
   if(!track){
     track=document.createElement('div');track.className='cs-progress';track.setAttribute('aria-hidden','true');
     host.querySelector('.exam-strip').before(track);
   }
   track.replaceChildren(...buttons.map(b=>{
     const tick=document.createElement('i');tick.classList.toggle('is-filled',b.classList.contains('checked'));return tick;
   }));
 };
 update();
 $('#examInterview').addEventListener('click',update);
 new MutationObserver(update).observe($('#examInterview'),{childList:true});
}
const pat=$('#examInterview svg');
if(pat){
 const pic=pat.querySelector('circle');
 if(pic){
   pic.setAttribute('fill','#f4c29f');
   add(pat,group('translate(130 78)',mirror(circle(8,0,2,'#453532')+circle(7.4,-.6,.6,paper)+line('M4 -5Q8 -7 12 -5','#62402f',1.5),0)+line('M-4 9H4','#a65849',2)));
 }
}
const sectionIcons={'sample-history':'aao','pain-opqrst':'pain-opqrst','pediatric-assessment-triangle':'pediatric-assessment-triangle'};
if(sectionIcons[id])$('.patient-card__head')?.insertAdjacentHTML('afterbegin',badge(sectionIcons[id]));
if(id==='trends'){
 const legend=$('#charts');
 const paint=()=>{
   const keys=['pulse','bp','bp','respiratory-rate','pulse-ox','capnography','bgl','temperature'];
   all('#charts .tile').forEach((tile,i)=>{
     if(!tile.querySelector('.cs-graphic'))tile.insertAdjacentHTML('afterbegin',badge(keys[i]));
   });
 };
 paint();
 new MutationObserver(paint).observe(legend,{childList:true,subtree:true});
}
if(id==='initial-assessment-video'){
 const meter=$('#answerMeter');
 const track=document.createElement('div');
 track.className='cs-progress';track.setAttribute('aria-hidden','true');
 const draw=()=>{
   track.replaceChildren(...all('#questionList fieldset').map(f=>{
     const node=document.createElement('i');node.classList.toggle('is-filled',!!f.querySelector('input:checked'));return node;
   }));
 };
 if(meter){meter.after(track);meter.hidden=true;draw();new MutationObserver(draw).observe(meter,{attributes:true})}
}
})();
