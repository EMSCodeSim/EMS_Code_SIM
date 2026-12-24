(() => {
  'use strict';
  const KEY = 'emscodeProgressTrackerV1';
  const fields = ['calls', 'skills', 'customSkills', 'goals'];
  const status = document.getElementById('backupStatus');
  const button = document.getElementById('exportData');
  const menu = document.getElementById('mobileMenu');
  menu?.addEventListener('change', () => { if (menu.value) location.href = menu.value; });

  function download(name, contents, type) {
    const url = URL.createObjectURL(new Blob([contents], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function readRecords() {
    button.disabled = true;
    let raw;
    try { raw = localStorage.getItem(KEY); }
    catch {
      status.textContent = 'This browser blocked access to saved records. Allow site storage or return to the original browser and try again.';
      return;
    }
    if (raw === null) {
      status.textContent = 'No old tracker records were found in this browser. Check the original device and browser if you saved records elsewhere.';
      return;
    }
    let records;
    try {
      records = JSON.parse(raw);
      if (!records || typeof records !== 'object' || !fields.every(field => Array.isArray(records[field]))) throw new Error('Unrecognized records');
    } catch {
      status.textContent = 'Saved data was found but could not be read as a full tracker backup. Download the original data for safekeeping.';
      button.textContent = 'Download original saved data';
      button.onclick = () => download('emscode-progress-original.txt', raw, 'text/plain');
      button.disabled = false;
      return;
    }
    status.textContent = `Found ${records.calls.length} calls, ${records.skills.length} skill entries, ${records.customSkills.length} custom skills and ${records.goals.length} goals in this browser.`;
    button.textContent = 'Download your old browser records';
    button.onclick = () => download('emscode-progress-backup.json', JSON.stringify({ version: 1, exported: new Date().toISOString(), data: records }, null, 2), 'application/json');
    button.disabled = false;
  }
  readRecords();
  window.addEventListener('storage', event => { if (event.key === KEY || event.key === null) readRecords(); });
})();
