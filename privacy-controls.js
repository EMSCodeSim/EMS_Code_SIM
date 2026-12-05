(function () {
  'use strict';

  const measurementId = 'G-5QLPK4025C';

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };

  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    send_page_view: true
  });

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
  document.head.appendChild(script);
})();

// Responder Business Center pilot: public content only.
(function () {
  if (location.protocol !== 'https:' || !['emscodesim.com','www.emscodesim.com'].includes(location.hostname)) return;
  if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;
  const tagged = new URLSearchParams(location.search).get('rbc_campaign');
  const valid = value => typeof value === 'string' && /^rbc[.](emt_breathing|emt_classroom|pcr_examples)[.](instagram|facebook|linkedin|newsletter|classroom)$/.test(value) || (typeof value === 'string' && new RegExp('^rbc[.]emscodesim[.]c[0-9]{1,16}[.](instagram|facebook|linkedin|youtube|tiktok)
  let campaign = valid(tagged) ? tagged : null;
  try {
    const key = 'rbc-campaign-'+'emscodesim';
    if (campaign) sessionStorage.setItem(key,campaign);
    else { const saved = sessionStorage.getItem(key); if (valid(saved)) campaign = saved; }
  } catch {}
  const standard = /^\/(?:index\.html)?$|^\/(?:jobs|quiz|stories|ems-training-library|2027-ems-continuing-education-planner)(?:\/|\.html|$)/.test(location.pathname);
  const publicPromotedPage = /^\/(?:emt-scenario-practice|emt-classroom-pack|ems-report-writing-class)(?:\.html)?\/?$/.test(location.pathname);
  if (!standard && !(campaign && publicPromotedPage)) return;
  if (window.__rbcPilotLoaded) return;
  window.__rbcPilotLoaded = true;
  function freshId() { return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join(''); }
  function getId(key) { try { let id = sessionStorage.getItem(key); if (!id || !/^[a-f0-9-]{16,64}$/i.test(id)) { id = freshId(); sessionStorage.setItem(key,id); } return id; } catch { return freshId(); } }
  const sessionId = getId('rbc-session');
  const visitorId = getId('rbc-visitor-'+new Date().toISOString().slice(0,10));
  let referrer = ''; try { referrer = new URL(document.referrer).origin; } catch {}
  const endpoint = 'https://responderbusinesscenter.netlify.app/api/collect';
  function send(event) {
    const payload = JSON.stringify({site:'emscodesim',event,path:location.pathname,sessionId,visitorId,referrer,campaign});
    fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',keepalive:true,headers:{'Content-Type':'text/plain;charset=UTF-8'},body:payload})
      .then(r => { if (!r.ok) console.warn('RBC collection status:',r.status); })
      .catch(() => console.warn('RBC collection unavailable'));
  }
  send('page_view');
  document.addEventListener('click',e => {
    const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (!a) return;
    let u; try { u = new URL(a.href); } catch { return; }
    const host = u.hostname.replace(/^www\./,'');
    if (a.hasAttribute('download') || host === 'apps.apple.com' || host === 'play.google.com') send('download_click');
    if (host === 'responderroadmap.com') send('roadmap_referral');
  },true);
})();
).test(value));
  let campaign = valid(tagged) ? tagged : null;
  try {
    const key = 'rbc-campaign-'+'emscodesim';
    if (campaign) sessionStorage.setItem(key,campaign);
    else { const saved = sessionStorage.getItem(key); if (valid(saved)) campaign = saved; }
  } catch {}
  const standard = /^\/(?:index\.html)?$|^\/(?:jobs|quiz|stories|ems-training-library|2027-ems-continuing-education-planner)(?:\/|\.html|$)/.test(location.pathname);
  const publicPromotedPage = /^\/(?:emt-scenario-practice|emt-classroom-pack|ems-report-writing-class)(?:\.html)?\/?$/.test(location.pathname);
  if (!standard && !(campaign && publicPromotedPage)) return;
  if (window.__rbcPilotLoaded) return;
  window.__rbcPilotLoaded = true;
  function freshId() { return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join(''); }
  function getId(key) { try { let id = sessionStorage.getItem(key); if (!id || !/^[a-f0-9-]{16,64}$/i.test(id)) { id = freshId(); sessionStorage.setItem(key,id); } return id; } catch { return freshId(); } }
  const sessionId = getId('rbc-session');
  const visitorId = getId('rbc-visitor-'+new Date().toISOString().slice(0,10));
  let referrer = ''; try { referrer = new URL(document.referrer).origin; } catch {}
  const endpoint = 'https://responderbusinesscenter.netlify.app/api/collect';
  function send(event) {
    const payload = JSON.stringify({site:'emscodesim',event,path:location.pathname,sessionId,visitorId,referrer,campaign});
    fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',keepalive:true,headers:{'Content-Type':'text/plain;charset=UTF-8'},body:payload})
      .then(r => { if (!r.ok) console.warn('RBC collection status:',r.status); })
      .catch(() => console.warn('RBC collection unavailable'));
  }
  send('page_view');
  document.addEventListener('click',e => {
    const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (!a) return;
    let u; try { u = new URL(a.href); } catch { return; }
    const host = u.hostname.replace(/^www\./,'');
    if (a.hasAttribute('download') || host === 'apps.apple.com' || host === 'play.google.com') send('download_click');
    if (host === 'responderroadmap.com') send('roadmap_referral');
  },true);
})();
