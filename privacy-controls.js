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

// Responder Business Center pilot: public content only; exclude sensitive workflows.
(function () {
  if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;
  if (!/^\/(?:index\.html)?$|^\/(?:jobs|quiz|stories|ems-training-library|2027-ems-continuing-education-planner)(?:\/|\.html|$)/.test(location.pathname)) return;
  if (document.querySelector('script[data-rbc-site]')) return;
  const tracker = document.createElement('script');
  tracker.async = true;
  tracker.src = 'https://responderbusinesscenter.netlify.app/tracker.js';
  tracker.dataset.rbcSite = 'emscodesim';
  tracker.dataset.rbcEndpoint = 'https://responderbusinesscenter.netlify.app/api/collect';
  document.head.appendChild(tracker);
})();
