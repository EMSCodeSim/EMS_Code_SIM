/* A short landing screen; preserve hash links and no-script access to every resource. */
(function () {
  'use strict';
  const tiles = Array.from(document.querySelectorAll('nav[aria-label="Training categories"] a.tile'));
  const categories = document.getElementById('categories');
  const entries = tiles.map(tile => ({tile, panel: document.getElementById(tile.hash.slice(1))}));
  if (!categories || !entries.length || entries.some(entry => !entry.panel)) return;

  function update(hash, scroll) {
    const selected = entries.find(({tile}) => tile.hash === hash);
    entries.forEach(({tile, panel}) => {
      const open = selected && selected.panel === panel;
      panel.hidden = !open;
      tile.setAttribute('aria-controls', panel.id);
      tile.setAttribute('aria-expanded', String(Boolean(open)));
    });
    if (!scroll) return;
    if (selected) {
      const heading = selected.panel.querySelector('h2');
      if (heading) heading.focus({preventScroll: true});
      selected.panel.scrollIntoView({block: 'start'});
    } else if (hash === '#categories') {
      categories.focus({preventScroll: true});
      categories.scrollIntoView({block: 'start'});
    }
  }

  // Before the default anchor scroll, expose the matching destination. Keep normal
  // link semantics, modified clicks, back/forward and externally shared hashes.
  entries.forEach(({tile}) => {
    tile.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.defaultPrevented) return;
      update(tile.hash, false);
      if (location.hash === tile.hash) update(tile.hash, true);
    });
  });
  window.addEventListener('hashchange', () => update(location.hash, true));
  update(location.hash, Boolean(location.hash && location.hash !== '#categories'));
})();
