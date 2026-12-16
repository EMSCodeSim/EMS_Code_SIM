/* Reveal actual patient answers without requiring a fixed interview order. */
window.renderExamInterview=function(kind,detail,onComplete){
 const show=document.getElementById('performAssessment');
 let panel=document.getElementById('examInterview');
 if(!panel){
   panel=document.createElement('div');
   panel.id='examInterview';
   show.before(panel);
 }
 panel.replaceChildren();
 const pat=kind==='pat';
 const prompts={
  sample:['Signs & symptoms','Allergies','Medications','Past history','Last oral intake','Events'],
  pain:['Onset','Provocation / relief','Quality','Region / radiation','Severity','Time course'],
  pat:['Appearance','Work of breathing','Circulation to skin']
 }[kind];
 const letters=kind==='sample'?'SAMPLE':kind==='pain'?'OPQRST':'ABC';
 const parts=String(detail).split(pat?/(?:^|\s)(?:Appearance|Work of breathing|Breathing|Circulation):\s*/i:/(?:^|\s)[A-Z]:\s*/).slice(1);
 show.textContent=pat?'Review all three observations':'Review full interview';
 if(parts.length!==prompts.length)return;
 if(window.studentRound){
   show.disabled=true;
   studentRound.progress(0,prompts.length);
   prompts.splice(0,prompts.length,...{
    sample:['What is bothering you today?','Do you have allergies? What happens?','What medicines do you take?','Any medical conditions?','When did you last eat or drink?','What happened just before this?'],
    pain:['How did it start?','What changes the pain?','What does it feel like?','Where is it? Does it spread?','How bad is it?','How has it changed over time?'],
    pat:['Observe tone and interaction','Watch breathing effort','Inspect skin color']
   }[kind]);
 }
 const count=document.createElement('p');
 count.className='exam-count';
 const strip=document.createElement('div');
 strip.className='exam-strip';
 const response=document.createElement('p');
 response.className='exam-answer';
 response.setAttribute('role','status');
 response.textContent=pat?'Select a side of the triangle to observe the child.':'Select a topic to hear the patient history.';
 const checked=new Set();
 const drawCount=()=>count.textContent=checked.size+' of '+prompts.length+(pat?' observations':' topics covered');
 drawCount();
 if(pat){
   const map=document.createElement('div');
   map.innerHTML='<svg viewBox="0 0 260 145" width="100%" style="max-height:135px" aria-hidden="true"><g fill="none" stroke="#9fb8c6" stroke-width="10" stroke-linecap="round"><path d="M56 115L123 14"/><path d="M137 14L204 115"/><path d="M65 127H195"/></g><circle cx="130" cy="76" r="21" fill="#e5a882"/><path d="M111 72Q110 48 132 54Q151 53 150 73L139 63Q122 73 111 72" fill="#593a32"/><path d="M103 114Q130 78 157 114" fill="#228a97"/><g font-size="16" font-weight="700" fill="#166575"><text x="48" y="55">A</text><text x="200" y="55">B</text><text x="124" y="145">C</text></g></svg>';
   panel.append(map);
 }
 prompts.forEach((label,i)=>{
   const button=document.createElement('button');
   button.type='button';
   const tag=document.createElement('b');
   tag.textContent=letters[i];
   button.append(tag,document.createTextNode(label));
   button.onclick=()=>{
     checked.add(i);window.studentRound?.progress(checked.size,prompts.length);
     button.classList.add('checked');
     strip.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
     if(pat)panel.querySelectorAll('svg g:first-child path')[i].setAttribute('stroke','#137b75');
     response.textContent=parts[i];
     drawCount();
     if(checked.size===prompts.length)onComplete();
   };
   strip.append(button);
 });
 panel.append(count,strip,response);
};
