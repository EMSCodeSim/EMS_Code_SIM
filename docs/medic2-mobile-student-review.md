# Medic 2: mobile student workflow reliability

December 25, 2026. Independent adult asthma call; fictional training data only.

Two external student reviewers reported navigation friction, failed observation media,
missing Talk feedback, equipment hunting, and a hard-to-find response impression.
Their reports used the older public release, so reproduce on the approved #227 build
before changing behavior. No new clinical findings, intervention, time costs, scope,
medication, score or patient trajectory are introduced in this change.

## Repeatable phone acceptance run

390 × 844 browser viewport. A scripted student path through scene check, combined ABC
and circulation, baseline SpO2, history, partner assignment, ALS request, oxygen and
bronchodilator setup, repeat ABC and SpO2, transport, radio and bedside handoff reaches
the actual debrief. Network AI is deliberately unavailable in local tests. Counts are
trusted control-click events; typing, scrolling and keyboard Submit are not counted.
This is a comparable scripted workflow, not a claim about real students or physical iOS.

| Run | Control clicks | Simulated elapsed | Recorded objectives | Case events |
|---|---:|---:|---:|---:|
| Approved reconciled #227 baseline | 79 | 06:20 | 11/12 | 23 |
| Mobile reliability revision | 74 | 06:20 | 11/12 | 23 |

The revision uses direct Assess without redundantly skipping the contact video, the
same canonical pulse oximeter via quick access, and explicit Record & return after
circulation. All student actions and simulated treatment checks remain intact.
Do not equate recorded objectives with quality of care.

## Changes and regression checks

- Contact and focused assessment video keep the matching patient still visible until
  a decoded playback frame is presented. Failed/blocked playback returns control to
  the student with a retry or Play option and the matching still. Text alternative
  remains optional. No mismatched media is fabricated.
- Respiratory-count canvas is not presented as usable until the original image
  sequence loads and draws. Failed footage has retry and does not charge time or
  credit a measurement; successful retry renders changing chest frames.
- Talk validation is adjacent to the input, leaves the unsent text intact, and
  explicitly says when nothing was sent. The local/AI distinction and privacy notice
  remain unchanged. No conversation or question is forwarded by this change.
- Compact single-row mobile dock at 320–739px uses six existing tools; call time,
  task status and Patient shortcut stay accessible. Search results and confirmation
  use clearance above the fixed dock.
- Common equipment is a fixed scenario-neutral set drawn from the existing inventory
  and invokes the sole canonical tool handler. Full bag, search and category counts
  remain intact. No search result or tool is removed or preselected.
- Clearer observation labels and a Record & return to care action preserve the
  intentional student record commit, the recorded values, and observation/document
  timestamps. No answer is selected or auto-recorded.

## Remaining validation

The Playwright test checks portrait viewports, a failed media request and recovery,
real canvas frame changes, an attempted six-question message and corrected send,
touch-sized dock buttons, unobscured oxygen search results, and an end-to-end call.
Hardware-specific iPhone playback, keyboard overlap, sound, true touch ergonomics,
and actual novice-student acceptance still need real device/student testing.
