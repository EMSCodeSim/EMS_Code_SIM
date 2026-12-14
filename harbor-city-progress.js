'use strict';
(function(root){
const KEY='emscodesim.harbor-city.v1';
const maxima={radio:12,handoff:3,rig:6};
const empty=()=>({radio:{count:0,best:0},handoff:{count:0,best:0},rig:{count:0,best:0}});
let memory=empty(),available=true;
function safeInt(v,max){return Number.isInteger(v)&&v>=0?Math.min(v,max):0;}
function clean(raw){const x=empty();for(const kind of Object.keys(maxima)){const v=raw&&raw[kind];if(v){x[kind]={count:safeInt(v.count,100000),best:safeInt(v.best,maxima[kind])};}}return x;}
function read(){if(!available)return clean(memory);try{memory=clean(JSON.parse(root.localStorage.getItem(KEY)||'null'));available=true;}catch(e){available=false;}return clean(memory);}
function write(x){memory=clean(x);try{root.localStorage.setItem(KEY,JSON.stringify(memory));available=true;}catch(e){available=false;}return clean(memory);}
function record(kind,score){if(!Object.keys(maxima).includes(kind)||!Number.isInteger(score)||score<0||score>(maxima[kind]))return read();const x=read();x[kind].count=Math.min(100000,x[kind].count+1);x[kind].best=Math.max(x[kind].best,score);return write(x);}
function reset(){memory=empty();try{root.localStorage.removeItem(KEY);available=true;}catch(e){available=false;}return clean(memory);}
function rank(x){const total=x.radio.count+x.handoff.count+x.rig.count;if(total>=6&&x.radio.count>=1&&x.handoff.count>=1)return 'Harbor City Veteran';if(total>=3)return 'Crew Regular';if(total>=1)return 'First Shift Complete';return 'Rookie';}
root.HarborCityProgress={read,record,reset,rank,available:()=>available};
})(typeof window==='object'?window:globalThis);
