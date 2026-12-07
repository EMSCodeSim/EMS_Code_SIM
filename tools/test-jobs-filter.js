'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'jobs','index.html'),'utf8');
const script=fs.readFileSync(path.join(root,'jobs','jobs.js'),'utf8');
assert.match(html,/<button id="clear-filters" type="button" aria-controls="results" hidden>Clear filters<\/button>/);
assert.match(html,/<p id="status" role="status">/);
const element=(tag='')=>({tag,value:'',hidden:true,textContent:'',children:[],listeners:{},
 append(node){this.children.push(node);},
 replaceChildren(){this.children=[];},
 addEventListener(event,listener){this.listeners[event]=listener;}
});
const fields=Object.fromEntries(['keyword','state','category','clear-filters','status','results'].map(id=>[id,element()]));
let now=Date.parse('2026-12-02T16:30:00Z');
class FixedDate extends Date{static now(){return now;}}
const job=(title,city,category,extra={})=>({title,city,category,employer:'Test EMS',state:'Colorado',
 approved:true,closes:'2026-12-31',applyUrl:'https://example.com/job',...extra});
const records=[
 job('Paramedic','Cañon City','Paramedic'),
 job('EMT Basic','Cañon City','EMT'),
 job('Firefighter','Elizabeth','Fire',{closes:'2026-12-04'}),
 job('Expired EMS job','Cañon City','EMT',{closes:'2026-12-01'}),
 job('Unverified EMS job','Cañon City','EMT',{approved:false}),
 job('Other state EMS job','Cañon City','EMT',{state:'Wyoming'}),
 job('Stale rolling EMS job','Cañon City','EMT',{closes:null,deadlineType:'not-published',deadlineSource:'https://example.com/source',verifiedOn:'2026-11-27'}),
 job('Fresh rolling EMS job','Woodland Park','EMT',{closes:null,deadlineType:'not-published',deadlineSource:'https://example.com/source',verifiedOn:'2026-11-30'}),
 job('Continuous EMS job','Denver','EMT',{closes:null,deadlineType:'continuous',deadlineSource:'https://example.com/source',verifiedOn:'2026-11-25'}),
 job('Expired continuous EMS job','Denver','EMT',{closes:null,deadlineType:'continuous',deadlineSource:'https://example.com/source',verifiedOn:'2026-11-24'}),
 job('Exact deadline job','Denver','Fire',{closes:'2026-12-02',closesAt:'2026-12-02T10:00:00-07:00'}),
 job('Bad timestamp job','Denver','Fire',{closes:'2026-12-02',closesAt:'2026-12-02T10:00:00'}),
 job('Upcoming EMS job','Woodland Park','EMT',{opensAt:'2026-12-05T00:00:00-07:00',recruitmentStatus:'upcoming',verifiedOn:'2026-12-01'})
];
const context={document:{getElementById:id=>fields[id],createElement:element},Date:FixedDate,Intl,
 fetch:async url=>{assert.equal(url,'./jobs.json');return {ok:true,json:async()=>records};}};
vm.runInNewContext(script,context);
const status=()=>fields.status.textContent;
const cards=()=>fields.results.children.filter(node=>node.tag==='article');
const type=(id,value,event='input')=>{fields[id].value=value;fields[id].listeners[event]();};
setImmediate(()=>{
 assert.equal(fields['clear-filters'].hidden,false);
 assert.equal(status(),'7 matching jobs');
 for(const spelling of ['Canon City','Cañon City','  CANON   CITY  ','Can\u0303on City']){
  type('state',spelling);
  assert.equal(status(),'2 matching jobs');
  assert.equal(cards().length,2);
 }
 type('keyword','emt  basic');
 type('category','EMT','change');
 assert.equal(status(),'1 matching job');
 assert.equal(cards()[0].children[0].textContent,'EMT Basic');
 type('keyword','does not exist');
 assert.match(status(),/clearing the filters/);
 fields['clear-filters'].listeners.click();
 for(const id of ['keyword','state','category'])assert.equal(fields[id].value,'');
 assert.equal(status(),'7 matching jobs');
 type('keyword','Canon City');
 assert.equal(status(),'2 matching jobs');
 fields['clear-filters'].listeners.click();
 assert.equal(cards().some(c=>c.children[0].textContent==='Exact deadline job'),true);
 assert.match(cards().find(c=>c.children[0].textContent==='Exact deadline job').children[3].textContent,/10:00.*MST/);
 now=Date.parse('2026-12-02T17:00:00Z');
 fields['clear-filters'].listeners.click();
 assert.equal(cards().some(c=>c.children[0].textContent==='Exact deadline job'),false);
 assert.equal(status(),'6 matching jobs');
 console.log('Jobs search, reset, and eligibility regression checks passed.');
});
