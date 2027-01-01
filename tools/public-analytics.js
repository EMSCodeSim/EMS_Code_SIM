'use strict';

// All published HTML is instrumented in dist, including future pages.
// Do not track redirect documents or private record/administration workflows.
const EXCLUDED = new Set([
  'ems-report-writing-admin.html', 'patient-record.html', 'vitals/patient-record.html',
  'vitals/student-assignment.html', 'vitals/student-rounds.html', 'vitals/instructor-mode.html',
  'vitals/scenario-history.html', 'vitals/progress-dashboard.html', 'vitals/scenario-cache-reset.html'
]);
const loader = /<script\b[^>]*\bsrc\s*=\s*["'](?:[^"']*\/)?privacy-controls\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script\s*>/gi;
const redirect = /<meta\b[^>]*http-equiv\s*=\s*["']refresh["']/i;
function instrumentHtml(html, relative) {
  const excluded = EXCLUDED.has(relative) || redirect.test(html);
  const clean = html.replace(loader, '');
  if (excluded) return {html: clean, tracked:false};
  const page = '/' + relative.replace(/(?:^|\/)index\.html$/i, match => match.startsWith('/') ? '/' : '');
  if (!/^\/[a-zA-Z0-9_./-]*$/.test(page)) throw Error('Unsafe analytics page path: '+relative);
  const tag = '<script defer src="/privacy-controls.js" data-rbc-page="'+page+'"></script>';
  // A few legacy HTML files use an implicit head. Insert after the title there.
  const anchor = /<\/head\s*>/i.test(clean) ? /<\/head\s*>/i : /<\/title\s*>/i;
  if (!anchor.test(clean)) throw Error('No HTML analytics insertion point: '+relative);
  let seen = 0;
  let result = html.replace(loader, () => seen++ === 0 ? tag : '');
  if (!seen) result = clean.replace(anchor, match => /head/i.test(match) ? tag+'\n'+match : match+'\n'+tag);
  if ((result.match(loader)||[]).length!==1) throw Error('Analytics loader count is not one: '+relative);
  return {html:result, tracked:true,page};
}
module.exports={instrumentHtml,EXCLUDED};
