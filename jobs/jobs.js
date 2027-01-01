'use strict';
const el=id=>document.getElementById(id);
const fields=['keyword','state','category'];
const rollingDeadlines={
 'open-until-filled':{label:'Open until filled',days:7},
 'until-applicant-identified':{label:'Open until applicant identified',days:7},
 'continuous':{label:'Continuous applications',days:7},
 'not-published':{label:'Deadline not published',days:3}
};
const formatDenverTime=timestamp=>new Date(timestamp).toLocaleString('en-US',{timeZone:'America/Denver',timeZoneName:'short'});
const exactTimestamp=value=>typeof value==='string'&&/T\d{2}:\d{2}(?::\d{2})?(?:[+-]\d{2}:\d{2}|Z)$/.test(value)&&Number.isFinite(Date.parse(value));
let jobs=[];
let listingsLoaded=false;
function normalizeSearch(value){
 return value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim().replace(/\s+/g,' ');
}
function onFilterInput(){
 if(listingsLoaded)render();
}
function clearFilters(){
 for(const id of fields)el(id).value='';
 onFilterInput();
}
function activeDeadline(j,today,now){
 const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 if(j.closesAt!=null)return date(j.closes)&&exactTimestamp(j.closesAt)&&now<Date.parse(j.closesAt);
 if(date(j.closes))return j.closes>=today;
 const policy=Object.hasOwn(rollingDeadlines,j.deadlineType)?rollingDeadlines[j.deadlineType]:null;
 return j.closes==null&&Boolean(policy)&&typeof j.deadlineSource==='string'&&j.deadlineSource.startsWith('https://')&&date(j.verifiedOn)&&j.verifiedOn<=today&&Date.parse(today)-Date.parse(j.verifiedOn)<=policy.days*86400000;
}
function recruitmentGroup(j,today,now){
 if(j.opensAt && !exactTimestamp(j.opensAt))return null;
 const future=j.opensAt && Date.parse(j.opensAt)>now;
 if(future)return j.recruitmentStatus==='upcoming' && j.verifiedOn<=today && Date.parse(today)-Date.parse(j.verifiedOn)<=7*86400000 && (!j.closes&&!j.closesAt||activeDeadline(j,today,now))?'Upcoming Recruitment':null;
 // Announcements must be explicitly reverified after opening.
 if(j.recruitmentStatus==='upcoming'||j.recruitmentStatus==='closed')return null;
 if(j.applicantCap && (!j.verifiedAt || Date.parse(j.verifiedAt)>now || now-Date.parse(j.verifiedAt)>4*3600000 || !Number.isFinite(Date.parse(j.verifiedAt))))return null;
 if(!activeDeadline(j,today,now))return null;
 return j.applicantCap || (j.closes && Date.parse(j.closes)-Date.parse(today)<=7*86400000)?'Closing Soon':'Currently Hiring';
}
function render(){
 const q=normalizeSearch(el('keyword').value),s=normalizeSearch(el('state').value),c=el('category').value;
 const now=Date.now(), today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const visible=jobs.filter(j=>j&&j.approved===true&&typeof j.title==='string'&&typeof j.employer==='string'&&typeof j.state==='string'&&j.state==='Colorado'&&recruitmentGroup(j,today,now)&&typeof j.applyUrl==='string'&&j.applyUrl.startsWith('https://')&&(!c||j.category===c)&&normalizeSearch([j.city,j.state].join(' ')).includes(s)&&normalizeSearch([j.title,j.employer,j.city,j.category].join(' ')).includes(q));
 el('results').replaceChildren();
 el('status').textContent=visible.length?visible.length+' matching '+(visible.length===1?'job':'jobs'):q||s||c?'No listings match these filters. Try clearing the filters.':'No verified active listings are available. Check the career portals below.';
 for(const group of ['Upcoming Recruitment','Closing Soon','Currently Hiring']){
 const heading=document.createElement('h2');heading.textContent=group;el('results').append(heading);
 const subset=visible.filter(j=>recruitmentGroup(j,today,now)===group);
 if(!subset.length){const p=document.createElement('p');p.textContent='No verified listings in this section.';el('results').append(p);}
 for(const j of subset){
 const card=document.createElement('article');
 for(const [tag,value] of [['h3',j.title],['p',[j.employer,j.city,j.state].filter(Boolean).join(' · ')],['p',j.salary||'Salary not published'],['p',j.closes?'Closes: '+(j.closesAt?formatDenverTime(j.closesAt):j.closes):(rollingDeadlines[j.deadlineType]?.label||'Deadline not published')+' · Verified '+j.verifiedOn]]){
 const node=document.createElement(tag);node.textContent=value;card.append(node);}
 if(j.opensAt){const p=document.createElement('p');p.textContent='Opens: '+formatDenverTime(j.opensAt);card.append(p);}
 if(j.applicantCap){const p=document.createElement('p');p.textContent='Applicant limit: '+j.applicantCap+' — check employer for availability';card.append(p);}
 const link=document.createElement('a');link.href=j.applyUrl;link.textContent=group==='Upcoming Recruitment'?'View recruitment announcement':'Apply on employer website';card.append(link);el('results').append(card);
 }
}
}
for(const id of ['keyword','state'])el(id).addEventListener('input',onFilterInput);
el('category').addEventListener('change',onFilterInput);
const clearButton=el('clear-filters');
clearButton.addEventListener('click',clearFilters);
clearButton.hidden=false;
fetch('./jobs.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('load');return r.json()}).then(data=>{if(!Array.isArray(data))throw Error('format');jobs=data;listingsLoaded=true;render()}).catch(()=>{el('status').textContent='Listings temporarily unavailable. Use the career portals below.'});
