// Public-page analytics, installed by the deployment build. No form or simulator data.
(function () {
  if (location.protocol !== 'https:' || !['emscodesim.com','www.emscodesim.com'].includes(location.hostname)) return;
  if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;
  if (window.top && window.top !== window.self) return;
  const builtPage = document.currentScript && document.currentScript.dataset && document.currentScript.dataset.rbcPage;
  const privatePath = /^\/(?:department|admin)(?:\/|$)|^\/(?:ems-report-writing-admin|patient-record|vitals\/(?:patient-record|student-assignment|student-rounds|instructor-mode|scenario-history|progress-dashboard|scenario-cache-reset))(?:\.html)?\/?$/i;
  if (privatePath.test(location.pathname) || (builtPage && privatePath.test(builtPage))) return;
  const tagged = new URLSearchParams(location.search).get('rbc_campaign');
  const valid = value => typeof value === 'string' && (/^rbc[.](emt_breathing|emt_classroom|pcr_examples|ems_ce_planner_2027)[.](instagram|facebook|linkedin|newsletter|classroom)$/.test(value) || /^rbc[.]emscodesim[.]c[0-9]{1,16}[.](instagram|facebook|linkedin|youtube|tiktok)$/.test(value));
  let campaign = valid(tagged) ? tagged : null;
  try {
    const key = 'rbc-campaign-'+'emscodesim';
    if (campaign) sessionStorage.setItem(key,campaign);
    else { const saved = sessionStorage.getItem(key); if (valid(saved)) campaign = saved; }
  } catch {}
  const standard = /^\/(?:index\.html)?$|^\/(?:jobs|quiz|stories|ems-training-library|2027-ems-continuing-education-planner)(?:\/|\.html|$)/.test(location.pathname);
  const publicPromotedPage = /^\/(?:emt-scenario-practice|emt-classroom-pack|ems-report-writing-class)(?:\.html)?\/?$/.test(location.pathname);
  if (!(typeof builtPage === 'string' && /^\/[a-zA-Z0-9_./-]*$/.test(builtPage)) && !standard && !(campaign && publicPromotedPage)) return;
  const page = builtPage || location.pathname;
  if (window.__rbcPilotLoaded) return;
  window.__rbcPilotLoaded = true;
  // Retain only fixed campaign values in GA page location, never search/form
  // parameters, fragments, or arbitrary referrer paths.
  const measurementId = 'G-5QLPK4025C';
  const gaUrl = new URL(page, location.origin);
  if (campaign) {
    const parts = campaign.split('.');
    const channel = parts[parts.length-1];
    gaUrl.searchParams.set('utm_source', channel);
    gaUrl.searchParams.set('utm_medium', channel==='newsletter'?'email':channel==='classroom'?'lms':parts.length===4?'social':'organic_social');
    gaUrl.searchParams.set('utm_campaign', parts.length===4?'rbc-'+parts[2].slice(1):parts[1]);
  }
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  let gaReferrer = ''; try { const u = new URL(document.referrer); if (/^https?:$/.test(u.protocol)) gaReferrer = u.origin; } catch {}
  window.gtag('config', measurementId, {
    anonymize_ip:true, allow_google_signals:false, allow_ad_personalization_signals:false,
    send_page_view:true, page_location:gaUrl.href, page_referrer:gaReferrer
  });
  const ga = document.createElement('script');
  ga.async = true;
  ga.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
  document.head.appendChild(ga);
  function freshId() { return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join(''); }
  function getId(key) { try { let id = sessionStorage.getItem(key); if (!id || !/^[a-f0-9-]{16,64}$/i.test(id)) { id = freshId(); sessionStorage.setItem(key,id); } return id; } catch { return freshId(); } }
  const sessionId = getId('rbc-session');
  const visitorId = getId('rbc-visitor-'+new Date().toISOString().slice(0,10));
  let referrer = ''; try { referrer = new URL(document.referrer).origin; } catch {}
  const endpoint = 'https://responderbusinesscenter.netlify.app/api/collect';
  function send(event,eventDetail = null) {
    const payload = JSON.stringify({site:'emscodesim',event,path:page,sessionId,visitorId,referrer,campaign,eventDetail});
    fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',keepalive:true,headers:{'Content-Type':'text/plain;charset=UTF-8'},body:payload})
      .then(r => { if (!r.ok) console.warn('RBC collection status:',r.status); })
      .catch(() => console.warn('RBC collection unavailable'));
  }
  const site = 'emscodesim';
  const kitPath = /^\/2027-department-training-starter-kit(?:\.html)?\/?$/.test(page);
  const plannerPath = /^\/2027-ems-continuing-education-planner(?:\.html)?\/?$/.test(page);
  function trackLink(a,u) {
    if (u.protocol !== 'https:') return;
    const host = u.hostname.replace(/^www\./,'');
    if (host === 'apps.apple.com' || host === 'play.google.com') {
      send('download_click',host === 'apps.apple.com' ? 'app_store_ios' : 'app_store_android');
    } else if (a.hasAttribute('download')) {
      const kitFile = kitPath && u.origin === location.origin && /^\/2027-(training-calendar\.(csv|xlsx|pdf)|instructor-workbook\.(pdf|html)|skills-evaluation\.pdf)$/.test(u.pathname);
      send('download_click',kitFile ? 'starter_kit_download' : 'file_download');
    }
    if (site !== 'responderroadmap' && host === 'responderroadmap.com') {
      const expected = site === 'fireopssim' && kitPath ? 'starter-kit-2027' : site === 'emscodesim' && plannerPath ? 'ems-ce-planner-2027' : null;
      const department = expected && /^\/register\/?$/.test(u.pathname) && u.searchParams.get('source') === expected;
      send('roadmap_referral',department ? 'department_referral' : 'general_roadmap_referral');
    }
  }
  if (site === 'emscodesim' && plannerPath) document.addEventListener('rbc:ce-planner-export',()=>send('download_click','ce_planner_export'));
  send('page_view','classified_page_view');
  // Match the Business Center's existing engagement contract: visible, recently
  // active seconds, at most 15 per event. No text, answers or history is sent.
  if (typeof crypto.randomUUID === 'function' && typeof performance !== 'undefined') {
    let last = performance.now(), activity = last, pending = 0, visible = !document.hidden;
    const optedOut = () => navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true;
    function flushEngagement() {
      const seconds = Math.min(15, Math.floor(pending / 1000));
      pending = 0;
      if (seconds < 1 || optedOut()) return;
      const payload = JSON.stringify({site,event:'engagement',path:page,sessionId,visitorId,eventId:crypto.randomUUID(),seconds});
      fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',keepalive:true,headers:{'Content-Type':'text/plain;charset=UTF-8'},body:payload}).catch(()=>{});
    }
    function tick() {
      const now = performance.now(), elapsed = now - last;
      if (optedOut()) pending = 0;
      else if (visible && elapsed > 0 && elapsed <= 2000) pending += Math.max(0, Math.min(elapsed, activity + 60000 - last));
      last = now;
      if (pending >= 15000) flushEngagement();
    }
    for (const event of ['pointerdown','keydown','scroll','touchstart']) document.addEventListener(event, () => {
      tick(); activity = performance.now();
    }, {passive:true,capture:true});
    setInterval(tick, 1000);
    document.addEventListener('visibilitychange', () => {
      tick(); flushEngagement(); visible = !document.hidden; last = performance.now();
      if (visible) activity = last;
    });
    window.addEventListener('pagehide', () => { tick(); flushEngagement(); visible = false; });
    window.addEventListener('pageshow', () => { last = performance.now(); activity = last; visible = !document.hidden; });
  }
  document.addEventListener('click',e => {
    const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (!a) return;
    let u; try { u = new URL(a.href); } catch { return; }
    trackLink(a,u);
  },true);
})();

