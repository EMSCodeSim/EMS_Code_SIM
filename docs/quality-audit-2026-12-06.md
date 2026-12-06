# EMSCodeSim quality inventory — 2026-12-06

Scope: source review on main; public homepage text retrieved. Not a visual or clinical certification. Continue in dated batches; do not mark untested dimensions as passed.

| Page | Content / navigation | Graphics | Functionality / accessibility / mobile | Priority |
|---|---|---|---|---|
| `/` | Practice and Games previously shared a destination; training library was lower on page; mobile menu omitted Station 24. Fixed in 26b933ad25c2e76c4ddaa16ecc90f2524d3ddc7e. | Visual quality not tested | Skip link and labeled mobile select present; actual keyboard, contrast and responsive layout untested | P1 responsive and personalization regression |
| `/ems-training-tools.html` | Arcade title and six-game description confirmed; guided case continuation present | Not tested | Game execution and mobile controls untested | P2 game completion and feedback |
| `/vitals/` | Assessment and scenario hub title, description and canonical confirmed | Not tested | Adult asthma full lifecycle untested | P1 complete asthma before expansion |
| `/ems-training-library.html` | Training library title and description confirmed | Not tested | Links, keyboard and mobile untested | P2 resource inventory |
| `/stories/station-24/` | Original fiction series title and description confirmed | Not tested | Mobile reading and artwork untested | P2 coordinate with weekly publishing |

Navigation patch used six unique exact replacements; all four destination source files exist on main. No clinical text or personalization scripts changed. Browser tests and production deployment not verified. Search Console connector refused access due to inactive subscription. No feedback or completion metrics retrieved. Next: verify homepage at narrow and desktop widths, test keyboard and mobile menu, then audit asthma scenario state transitions and existing telemetry before adding privacy-conscious feedback. Do not count clicks as completions or installs.
