'use strict';
function createWorld(){
  const people={alex:"Alex Rivera",morgan:"Morgan Chen",sam:"Sam Brooks",jordan:"Jordan Ellis",tj:"T.J. Brooks",mac:"Mac Sullivan"};
  const events=[
    {title:"Snow on the waterfront",place:"West · Alder Senior Center",person:"morgan",story:"Snow is settling over Harbor City. Morgan hears the senior center is organizing a winter readiness check. Station 24 has a little discretionary time before the next shift.",choices:[
      {label:"Coordinate a community readiness visit",delta:[8,0,3],person:"morgan",bond:8,news:"Alder Senior Center thanks Station 24 for coordinating with its staff.",landmark:"west"},
      {label:"Review the station's storm readiness",delta:[2,9,2],person:"alex",bond:8,news:"Alex adds the completed readiness review to the station noticeboard.",landmark:"west"},
      {label:"Protect scheduled crew recovery time",delta:[1,2,9],person:"morgan",bond:7,news:"Morgan returns rested and volunteers to help at the next planning meeting.",landmark:"west"}]},
    {title:"A familiar face",place:"North · Willow Court",person:"tj",story:"T.J. Brooks and his mentor Mac Sullivan, from a neighboring shift, stop by the dayroom. T.J. wonders how to remember the human side of a busy week.",choices:[
      {label:"Invite T.J. to a peer conversation",delta:[3,2,8],person:"tj",bond:12,news:"T.J. remembers that there is room to ask for help at Station 24.",landmark:"north"},
      {label:"Plan a joint communication practice",delta:[2,9,4],person:"mac",bond:9,news:"Mac and Alex arrange an optional joint practice session.",landmark:"north"},
      {label:"Organize a neighborhood listening session",delta:[9,1,3],person:"tj",bond:8,news:"Willow Court residents share ideas about communicating with local crews.",landmark:"north"}]},
    {title:"The market's reopening",place:"Market · Pine Plaza",person:"sam",story:"Pine Plaza is preparing a winter market. Sam wants organizers, dispatch and responders to share the same access information.",choices:[
      {label:"Host a coordination meeting",delta:[6,8,1],person:"sam",bond:10,news:"Dispatch and the market team agree on clear access information.",landmark:"market"},
      {label:"Invite community volunteers to an open house",delta:[10,2,4],person:"morgan",bond:6,news:"The market association starts a regular community open house.",landmark:"market"},
      {label:"Create an optional radio practice session",delta:[2,8,5],person:"sam",bond:8,news:"Sam prepares a communication practice session for the next shift.",landmark:"market"}]},
    {title:"A place to learn",place:"East · Juniper Recreation Center",person:"alex",story:"The recreation center offers a room for a community project. The station can support one initiative without changing its emergency response coverage.",choices:[
      {label:"Develop a responder learning club",delta:[3,10,4],person:"alex",bond:10,news:"Juniper opens a learning room for fictional crew development.",landmark:"east"},
      {label:"Support a community information evening",delta:[11,2,2],person:"tj",bond:8,news:"T.J. helps welcome residents at the information evening.",landmark:"east"},
      {label:"Create a crew wellness gathering",delta:[2,2,11],person:"mac",bond:9,news:"Mac helps establish a recurring crew wellness gathering.",landmark:"east"}]},
    {title:"Bridges between teams",place:"Docks · Beacon Warehouse",person:"jordan",story:"Harbor General and several waterfront businesses invite Station 24 to discuss communication. Jordan would like responders to hear what happens after a handoff.",choices:[
      {label:"Arrange a hospital feedback session",delta:[5,9,3],person:"jordan",bond:12,news:"Jordan establishes a fictional cross-team learning session.",landmark:"docks"},
      {label:"Meet the waterfront community partners",delta:[10,3,3],person:"sam",bond:7,news:"Waterfront partners share updates at a community meeting.",landmark:"docks"},
      {label:"Thank the crews and recognize teamwork",delta:[4,2,10],person:"morgan",bond:10,news:"The station noticeboard fills with messages recognizing colleagues.",landmark:"docks"}]},
    {title:"The harbor lights",place:"Harbor · Lighthouse Hotel",person:"tj",story:"The harbor association is preparing a season-end gathering. T.J. asks what Station 24 should carry forward into the next chapter.",choices:[
      {label:"Share lessons from the season",delta:[5,8,4],person:"alex",bond:9,news:"The crew publishes its fictional season lessons for future recruits.",landmark:"harbor"},
      {label:"Celebrate community partnerships",delta:[10,2,5],person:"tj",bond:10,news:"T.J. joins residents at a celebration of their shared work.",landmark:"harbor"},
      {label:"Make crew support a lasting tradition",delta:[3,3,10],person:"mac",bond:10,news:"Mac adds a crew support tradition to the next season's calendar.",landmark:"harbor"}]}
  ];
  const fresh=()=>({version:1,history:[],metrics:[72,85,78],bonds:Object.fromEntries(Object.keys(people).map(k=>[k,40])),districts:{}});
  const clamp=n=>Math.max(0,Math.min(100,n));
  function apply(s,choice){const e=events[s.history.length];if(!e||!Number.isInteger(choice)||!e.choices[choice])return s;const c=e.choices[choice];return {version:1,history:[...s.history,choice],metrics:s.metrics.map((n,i)=>clamp(n+c.delta[i])),bonds:{...s.bonds,[c.person]:clamp(s.bonds[c.person]+c.bond)},districts:{...s.districts,[c.landmark]:c.news}};}
  function restore(raw){let s=fresh();if(raw?.version!==1||!Array.isArray(raw.history))return s;for(const choice of raw.history.slice(0,events.length)){const next=apply(s,choice);if(next===s)break;s=next;}return s;}
  function memory(s,person){const n=s.bonds[person];return n>=60?"A trusted collaborator":n>=48?"Growing connection":"Getting acquainted";}
  return {people,events,fresh,apply,restore,memory};
}
if(typeof module==='object'&&module.exports)module.exports=createWorld();
if(typeof document==='object')(function mount(model){
 const root=document.getElementById("living-world");if(!root)return;
 const key="emscodesim.harbor-city.living.v1";let saved=true,state=model.fresh();
 function read(){try{const raw=localStorage.getItem(key);return model.restore(JSON.parse(raw||"null"));}catch(e){saved=false;return state;}}
 state=read();
 function save(){try{localStorage.setItem(key,JSON.stringify({version:1,history:state.history}));saved=true;}catch(e){saved=false;}}
 const el=(tag,str,cls)=>{const x=document.createElement(tag);if(str)x.textContent=str;if(cls)x.className=cls;return x;};
 const section=(id)=>root.querySelector("#"+id);
 function render(focus=false){
 const day=state.history.length,e=model.events[day];
 section("world-day").textContent=e?"Chapter "+(day+1)+" of "+model.events.length:"Season one · complete";
 const metrics=section("world-metrics");metrics.replaceChildren();["Community trust","Station readiness","Crew morale"].forEach((name,i)=>{const card=el("div",null,"stat");card.append(el("small",name),el("b",state.metrics[i]+"%"));const bar=el("progress");bar.max=100;bar.value=state.metrics[i];bar.setAttribute("aria-label",name);card.append(bar);metrics.append(card);});
 const event=section("world-event");event.replaceChildren();const title=el("h3",e?e.title:"The city remembers");title.tabIndex=-1;event.append(title);
 if(e){event.append(el("p",e.place,"eyebrow"),el("p",e.story));if(day){const previous=model.events[day-1].choices[state.history[day-1]];event.append(el("p",previous.news,"muted"));}const actions=el("div",null,"answers");e.choices.forEach((c,i)=>{const b=el("button",c.label);b.type="button";b.addEventListener("click",()=>{if(state.history.length!==day)return;state=model.apply(state,i);save();render(true);});actions.append(b);});event.append(actions);}else{event.append(el("p","All six districts have a new chapter in their history. Your decisions are saved for future seasons."));}
 const bonds=section("world-bonds");bonds.replaceChildren();for(const [id,name] of Object.entries(model.people)){const card=el("div",null,"crew-card");card.append(el("h3",name),el("p",model.memory(state,id)+" · "+state.bonds[id]+"/100","muted"));bonds.append(card);}
 const journal=section("world-journal");journal.replaceChildren();if(!day)journal.append(el("li","Your story begins here."));else state.history.forEach((choice,i)=>{const event=model.events[i];journal.append(el("li",event.place+" — "+event.choices[choice].news));});
 section("world-storage").textContent=saved?"Saved on this browser only. This is your personal, fictional timeline.":"Browser storage unavailable. Decisions may be lost when leaving.";
 if(focus)title.focus();
 }
 section("world-reset").addEventListener("click",()=>{section("world-confirm").hidden=false;section("world-reset-yes").focus();});
 section("world-reset-no").addEventListener("click",()=>{section("world-confirm").hidden=true;section("world-reset").focus();});
 section("world-reset-yes").addEventListener("click",()=>{state=model.fresh();save();section("world-confirm").hidden=true;render(true);});
 window.addEventListener("storage",e=>{if(e.key===key){state=read();render();}});
 render();
})(createWorld());
