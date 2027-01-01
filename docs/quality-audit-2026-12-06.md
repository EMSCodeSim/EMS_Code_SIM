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

## 2026-12-09 follow-up

Training Library PR #171 merged at 94fbff1723cd924367e4b3a2765c1859428436b2. Main source confirms 34 static resource cards, focus-visible styling, reduced-motion support and connected respiratory learning links. Scenario build and preview passed before merge; production retrieval unsuccessful on Dec 9. Visual quality, actual contrast, keyboard and mobile behavior remain untested. Adult asthma PR #155 is merged but full current lifecycle acceptance remains unverified; do not expand cases until tested. No measured feedback or completion data available.


## 2026-12-20 follow-up

| Page | Content and UX | Verification / outstanding |
|---|---|---|
| Homepage | Direct Games, Training Library and Station 24 hero links; descriptive desktop Station 24 label; retain career selector and free access | Responsive acceptance required before release |
| Daily Quiz hub | Replace placeholder future-project FAQ with crawlable existing training resources | Topic-specific feedback remains in open PR #202; do not duplicate |
| Patient Simulator V2 adult asthma | Current baseline full dispatch-to-debrief workflow | 23 engine tests passed; isolated desktop/mobile Chromium 21 interaction checks passed, 1 intentional desktop-only skip on mobile; no synthetic production events; live AI calls and clinical expert review not covered |
| START Triage | Mobile guide centering correction isolated in PR #213 | Existing workflow test regressions being reconciled; hold release until tests pass |

No new artwork or clinical content. No student satisfaction or practice completion metrics measured. Continue visual contrast and keyboard review, technical SEO and reporting validation.
## 2027-01-01 follow-up — quiz learning links

Reconciled PR #202 with current main, preserving the compact Roadmap training navigation and existing quiz question banks, grading, storage and analytics. The topic-specific links are learning aids, not new clinical content or an endorsement of question-bank answers. Publish only after exact-head production build and desktop/mobile interaction checks pass. The retired V2 patient simulator is not restored.
