(function(){
  'use strict';
  const tools=[
    ['Blood Pressure Simulator','/vitals/bp.html'],['Pulse Trainer','/vitals/pulse.html'],['Pulse Oximeter Simulator','/vitals/pulse-ox.html'],['Blood Glucose Simulator','/vitals/bgl.html'],['Breath Sound Simulator','/vitals/breath-sound-simulator.html'],['GCS Trainer','/vitals/gcs.html'],['Stroke Assessment Trainer','/vitals/stroke.html'],['Pupil Simulator','/vitals/pupil.html']
  ];
  function dayIndex(){const d=new Date(),s=new Date(d.getFullYear(),0,0);return Math.floor((d-s)/86400000);}
  document.addEventListener('DOMContentLoaded',function(){
    if(document.querySelector('.practice-next')||document.body.dataset.noEngagement==='true')return;
    const path=location.pathname;let title='',copy='',primary='',primaryUrl='',secondary='',secondaryUrl='';
    if(path.startsWith('/quiz/')){const tool=tools[dayIndex()%tools.length];title='Turn today’s review into hands-on practice';copy='Use one short simulator to reinforce assessment skills after the quiz.';primary='Practice '+tool[0];primaryUrl=tool[1];secondary='Browse all training tools';secondaryUrl='/ems-training-tools.html';}
    else if(path.startsWith('/vitals/')||path.startsWith('/APGAR/')){title='Keep your daily practice streak going';copy='Finish with today’s short EMT or paramedic review, then return tomorrow for a new activity.';primary='Take today’s quiz';primaryUrl='/quiz/';secondary='Browse all training tools';secondaryUrl='/ems-training-tools.html';}
    else return;
    const box=document.createElement('section');box.className='practice-next';box.setAttribute('aria-label','Continue practicing');box.innerHTML='<span class="practice-next-label">Next five-minute step</span><h2>'+title+'</h2><p>'+copy+'</p><div class="practice-next-actions"><a href="'+primaryUrl+'">'+primary+'</a><a class="secondary" href="'+secondaryUrl+'">'+secondary+'</a></div>';
    const footer=document.querySelector('footer,.site-footer');if(footer)footer.parentNode.insertBefore(box,footer);else document.body.appendChild(box);
  });
})();

(function(){
  'use strict';
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  function normalizeBrand(){
    qa('.brand small').forEach(el=>{el.textContent='EMS Career & Training Hub';});
  }

  function enhanceFooter(){
    const footer=q('footer.site-footer, footer');
    if(!footer||q('[data-site-review-trust]',footer))return;
    const trust=document.createElement('div');
    trust.dataset.siteReviewTrust='1';
    trust.className='site-review-trust';
    trust.innerHTML='<div><strong>Built from field and teaching experience.</strong><span>Created and reviewed by a practicing paramedic/firefighter with EMS instruction and quality-improvement experience. Educational support only—follow your approved program, local protocols, and medical direction.</span></div><div class="site-review-trust-links"><a href="/about.html">About & editorial standards</a><a href="/about.html">Corrections & contact</a><a href="/vitals/scenario-launcher.html">Patient scenarios</a><a href="/#daily-practice">5-minute practice</a><a href="/ems-training-tools.html">Training tools</a><a href="https://fireopssim.com/" rel="noopener">FireOpsSim</a></div><small>Last editorial review: September 2026</small>';
    const bottom=q('.footer-bottom',footer);
    if(bottom)footer.insertBefore(trust,bottom);else footer.appendChild(trust);
  }

  function installSharedStyles(){
    if(q('style[data-site-review-polish]'))return;
    const style=document.createElement('style');
    style.dataset.siteReviewPolish='1';
    style.textContent=`
      .site-review-trust{max-width:1120px;margin:18px auto 0;padding:18px 20px;border-top:1px solid rgba(148,163,184,.35);display:grid;gap:10px}
      .site-review-trust>div:first-child{display:grid;gap:4px}.site-review-trust strong{font-size:.92rem}.site-review-trust span,.site-review-trust small{font-size:.78rem;line-height:1.45;opacity:.82}
      .site-review-trust-links{display:flex;gap:12px 18px;flex-wrap:wrap}.site-review-trust-links a{font-size:.8rem;font-weight:700}
    `;
    document.head.appendChild(style);
  }

  function start(){
    normalizeBrand();
    installSharedStyles();
    enhanceFooter();
    document.querySelector('.home-page #weeklyPracticeEntry')?.addEventListener('click',function(){
      if(Array.isArray(window.dataLayer))window.dataLayer.push({event:'ems_weekly_practice_click',source:'homepage'});
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
