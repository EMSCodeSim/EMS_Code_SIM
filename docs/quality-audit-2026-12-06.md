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

## 2026-12-16 follow-up — connected quiz feedback and Adult Asthma V2

Production readback: Netlify current published deploy and GitHub main match at 9dd336cbfd9de210a3264d13ec1a5c0d9b9d701e; public build-info confirms this SHA. Homepage, robots.txt and sitemap.xml returned HTTP 200; homepage canonical is self-referential. FireOpsSim and Roadmap homepage/robots/sitemap also returned 200; current main matched their published deploys (e78b0eb68b98ab57bcf3d3a61ff5b97c0d3b64b2 and 89f127524cfe69c96ee4a3ddf562f4aa02045be7). This is a sampled production check, not indexing confirmation.

| Page | Verified finding and change | Functional / accessibility result | Next priority |
|---|---|---|---|
| /patient-simulator-v2/ | Existing adult asthma case remains unchanged. | 23 engine checks and 21 desktop/mobile interaction checks passed, 1 desktop geometry case intentionally skipped on mobile. Full dispatch-to-debrief, restart, saved progress, role, assessment, transport and offline AI/video paths exercised. | Actual device/media playback and clinical educator review before new cases. |
| /quiz/emt_quiz.html | Feedback previously only contained rationale; missed-topic paths were broad and included legacy case redirects. Related learning is now directly linked after submission; weak-area links are deduplicated. | Desktop and phone-sized saved-set, score, keyboard activation, touch-target size and popup checks pass. | Review unmatched subtopics and add specific resources only when useful. |
| /quiz/paramedic_quiz.html | Saved sets lacked topic metadata. Existing bank metadata recovered by stem; links appended after feedback. | Legacy saved-set and scoring checks pass on desktop/mobile. | ALS-specific educational resources where available; avoid implying BLS resources are ALS protocols. |
| /quiz/emt_practice_exam.html | Add per-question review links and missed-resource summary; preserve topic quizzes, exam score, timing and retry. | Desktop and phone-sized submission/retry checks pass. | Test on physical devices. |
| /ems-training-library.html | Existing source reviewed; linked learning tools reused. Some legacy mixed-case links remain in the library. Concurrent PR #201 touches the library/home-medication feature, so no overlap was introduced here. | Not independently visually audited in this batch. | Coordinate follow-up link audit with PR #201. |

No question bank content, grading, clinical calculators, authentication, billing or mobile app code changed. No artwork was changed in this pass. Curated links use existing on-site resources: 169 of 236 bank items have specific related learning links, the remaining 67 route to the Training Library without suggesting an irrelevant match. All 19 distinct destinations resolved in the built site browser tests. Links are labeled, keyboard-focusable and open a separate tab to retain quiz results. Question-bank clinical review remains pending as recorded in docs/quiz-clinical-release-review.md; no claim of approval. Native mobile hardware, real AI/video service, full visual contrast audit and feedback/traffic measurement are not verified by these tests.
