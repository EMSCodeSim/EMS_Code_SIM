# EMSCodeSim Crew — first rollout

The small WebP artwork is cropped from the owner's supplied Instagram posts (rookie: 97×110, crew: 160×64). The artwork is intentionally small and retains its illustrated background; do not stretch it or describe it as transparent. Replace with higher-resolution matching artwork when available. No generic stock mascots.

The note pattern uses a decorative image and visible text, no animation or scripts. Clinical content, active scenarios, assessments, score calculations and game logic remain unchanged. The scenario launcher is a selection page only.

## Integrated pages
- index.html
- emt-prep.html
- quiz/index.html
- emt-flashcards.html
- vitals/index.html
- vitals/scenario-launcher.html
- ems-training-library.html
- ems-training-tools.html
- nremt-cognitive-prep.html
- stories/station-24/index.html
- harbor-city.html
- jobs/index.html
- ems-career-growth.html
- ems-wellness.html
- ems-retirement.html

## Validation
Run `node tools/test-emscodesim-crew.js`, `npm run build`, and `node tools/test-emscodesim-crew.js --dist`; inspect mobile/desktop layout and verify existing clinical workflows before publishing. Later work: high-res matching transparent pose set, quiz feedback and story/game events only with targeted tests.
