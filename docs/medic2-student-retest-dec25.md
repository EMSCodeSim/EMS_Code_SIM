# Medic 2 V3 — student retest refinements (December 25)

Based on a completed simulated first-time student call on a 390 × 844 viewport.
This is a formative educational simulation, not clinical competency validation.

## What changed
- Keep the existing patient media. While loading or when codecs, autoplay or networking fail, show a clearly labeled animated schematic with the case's existing breathing state and rate. The respiratory count uses the snapshot acquired when counting begins and works without decoding the video. No answer is displayed while counting. Documented equipment appears as a labeled illustration, not an alteration of the patient photo or proof of delivery/flow. Lung sound failures expose the existing written description immediately, without pretending audio played. Dispatch provides playback status.
- SAMPLE medication name is distinct from rescue use/response. Witness baseline belongs with events leading to the call. A current symptom snapshot can be partial quality evidence but cannot establish severity or a time trend. Course and severity require their own supported evidence. Original messages remain in the transcript; repeated identical evidence is not duplicated in the worksheet.
- Radio/handoff review uses only documented history and measurements available at each report's timestamp and documentation sequence. Clear discrepancies in stated onset/activity and explicitly labeled readings/trends are identified separately from objective completion. Uncertain/unsupported claims are not automatically deemed wrong, and absence of a verified patient name is made visible. The local comparison is limited, not a substitute for instructor review. Manual count reference values are consistent in the review; modeled completion snapshots remain separately labeled and never replace student measurements. No change to objective point rules, treatment parameters or patient physiology.
- Common equipment lists oxygen and albuterol directly, removing duplicates from the combined view but keeping all 99 tools and canonical shared state. A completed setup moves directly to review; it still requires selection, explicit preparation actions, documented intended settings or uncertainty, and confirmation. Repeat measurements are available after a partner report; pending tasks and completed treatment explain disabled controls.
- Compact phone headers, partner task placement and evaluation navigation; no new scenario.

## Release gates
- Test original and blocked media paths, canceled counts, recorded measurement timing, treatment illustrations, audio fallback, and replay/recheck.
- Test history questions in either order across conversations, name vs use and deduplication, unasked fields, and explicit comparisons.
- Test reports before/after evidence, correct and contradictory wording, and no real AI requests during automated runs.
- Test 99 unique searchable equipment items, shared state, compact 320/390 px controls and full call paths; check desktop, mobile and production build.
- Keep publication gated by David's review of educational/clinical presentation and exact GitHub and Netlify success. No new clinical protocol, dose calculation, modeled treatment change, or claim of real-device validation.

## Persistent care-screen navigation
Added the existing Assess, Talk, Equipment, Crew, Transport/Handoff and Chart controls within all 13 active care dialogs, plus Patient and Response when available. All shortcuts route to the canonical workspace handlers. Recorded findings and Talk/radio drafts remain intact; switching away from an unfinished instrument/setup cancels it without committing treatment or advancing the call. Open dialogs close in order before another workspace opens; a pending fictional AI reply can finish or be canceled using the existing local-response control. Assisted ventilation and stopped-call locks remain in place. Evaluation/lesson screens keep their own navigation. Tested on desktop and narrow 320/390 CSS-pixel phone layouts, including nested body-map/assessment and instrument/treatment/transport workflows.

## Patient view cleanup
Removed redundant main-screen SAMPLE/OPQRST shortcuts and the extra Open patient assessment button. The shared bottom Assess control opens the assessment workspace, where both dedicated history screens remain reachable. Talk retains its worksheet tabs. Existing observations, chart data, clinical model and simulated time are unchanged.

## Home replaces Crew in the dock
The Home icon now replaces Crew on the main and all 13 in-dialog navigation rows. Home is the existing return-to-current-patient action (not an application reset or a fresh observation); it works on scene and during transport, without advancing the simulated clock, altering chart records, or losing the current bag search. The redundant Patient jump in the status row is removed. The main partner card offers Crew & resources next to Assign task, retaining the actual ALS request, waiting and crew actions, while Talk/Partner tasks and the Transport button remain unchanged. Clinical care and objective rules are unchanged.

## Home command center
Home combines the real patient view and existing call clock/location/ETA with a compact recorded-vitals panel. The strip reads the canonical chart only; unrecorded fields are blank, and prior observations retain their actual source/time. Optional measured glucose, temperature and capnography appear only after recording. Completed treatment setup illustrations show the recorded plan/settings or explicit unknown, never a validated dose or proof of ongoing flow. The partner panel shows real task state, unread Talk messages, direct ALS request and conditional response/equipment-check shortcuts. These dispatch existing actions and preserve their guards, timing, and documentation. No new physiology, hidden vitals, medical advice, or scoring rules were introduced. SAMPLE/OPQRST and detailed tools stay in their own tabs.
