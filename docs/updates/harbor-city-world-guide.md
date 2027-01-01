# Harbor City EMS — world continuity
Harbor City is a fictional educational game world within EMSCodeSim, not a real jurisdiction or clinical credentialing system. Keep places and recurring people consistent across future missions.
## Established locations
| District | Landmark |
| --- | --- |
| North | Willow Court apartments |
| Market | Pine Plaza food hall |
| East | Juniper Recreation Center |
| Docks | Beacon Warehouse |
| West | Alder Senior Center |
| Harbor | Lighthouse Hotel |
Station 24 is the crew's home base; Harbor General is the fictional receiving hospital.
## Established crew
- Alex Rivera: paramedic and field training officer; calm, emphasizes accurate communication.
- Morgan Chen: EMT partner on Unit 24; practical, friendly humor.
- Sam Brooks: Channel 01 dispatcher; clear, concise, encourages clarification.
- Jordan Ellis: Harbor General ED charge nurse; appreciates concise reports and honest unknowns.
These characters share the Station 24 fictional world with Tyler (T.J.) Brooks, field training officer Marcus (Mac) Sullivan, Ben Walker and Elena Ramirez. The player belongs to a parallel crew; existing story events remain canonical. Medic 24 and Unit 24 are distinct fictional call signs; Red Mesa Regional (existing story) and Harbor General (game) remain distinct receiving facilities. Do not change published fiction to force continuity.
## Current playable loop
1. Explore the six districts and meet the crew at the hub.
2. Night Shift: Radio Room — four randomly selected dispatches, 12 scored readbacks.
3. Harbor General: Handoff — one of three fictional cases, three report elements, feedback.
4. Unit 24: The Rig Check — inspect six compartments, three randomized issues, classify findings and acknowledge every correction before completion.
5. Record completed missions locally on the device, return to the hub.
## Progress rules
Local key: emscodesim.harbor-city.v1. Counts and best scores for radio, handoff and rig check; previous v1 logs migrate without losing data. Counts and best scores only; no names, real patient data or server-side accounts. A completion is recorded once on the finish screen, never for an abandoned mission. Reset requires confirmation. Graceful session-only fallback if storage is unavailable. Ranks are game achievements, not actual qualifications.
## Interactive story
Episodes 1–7 now have one playable narrative checkpoint with two decisions. Interactive mode gates the next chapter until completion; reading mode preserves all original prose. Episode 1 can alternatively be completed via the full rig check. Episodes 2 and 3 link to optional radio and handoff drills with fixed return routes. Story completion is local game progress only (emscodesim.station24.story.v1), never a qualification. Episode 6 has an optional parallel holiday check-in assignment at Alder Senior Center, returning to its own checkpoint. Future weekly episodes should add a checkpoint based on their own plot, using the same shared story script, and preserve read-only access.
## Living world companion
- Season one consists of six branching chapters, one per established district, with public trust, station readiness, crew morale and six relationship values.
- Choices are replayed deterministically from the separate local key `emscodesim.harbor-city.living.v1`. No account, server data or real clinical assessment. Reset is separate from career progress.
- Each chapter records a district change and a journal entry. Keep these consequences and character roles consistent when expanding. Append future chapters without changing existing event order or choice indices; if a breaking change is essential, introduce an explicit migration.
- Weekly Station 24 updates can add a companion chapter or optional mission after checking story continuity. Do not overwrite the player's previous choices. Published story outcomes are not determined by local game state.
## Expansion direction
- Next: short branching scene communication and partner coordination missions; include uncertainty and respectful patient communication.
- Later: linked story arcs, crew character development, day/night atmosphere and additional fictional facilities. Keep each mission independently playable, phone-friendly, untimed by default, and accessible with written alternatives.
Clinical treatment simulations require separate review against appropriate current EMS education and local protocols before release. Do not award real-world credential claims, incentivize unsafe speed, or store actual patient records.

## Episode 6 — The Holiday Shift (Christmas 2026)
- Canon: Medic 24 responds to Willow Court, where Mara Ortiz reports lightheadedness and worries her college-age grandson Eli will arrive to an empty apartment. Neighbor Luis helps contact Eli and secure the apartment with Mara's permission. She agrees to evaluation at Red Mesa Regional; no hospital outcome is established.
- T.J. is established as 23 in this episode. He follows up on his promise to call his grandmother from Episode 5; Mac protects a moment to do so. Ben's miniature snowman returns, now wearing a knit cap. Elena saves a plate for the crew during the interrupted holiday dinner. T.J. and Mac remain on Medic 24.
- Open threads: Mara's diagnosis and outcome remain unknown; Ruth's outcome remains unknown; T.J.'s evolving confidence and relationship with his family and crew continue. Unit 24 and Medic 24 briefly cross paths at the station.
- Parallel game assignment (not the same incident): Unit 24's Alex Rivera and Morgan Chen respond to a resident's report of feeling unwell at Alder Senior Center. Resident Jo and staff member Pat are fictional newcomers; emphasis is respectful conversation, uncertainty and partner coordination, not clinical treatment. Completion count uses a separate local-only key `emscodesim.harbor-city.holiday.v1`; existing story, career and Living World progress remain unchanged. No real patient information or new tracking.


## Episode 7 — The Morning After (New Year’s Day 2027)
- Canon: Medic 24 responds to Pine Plaza food hall for Martin, who reports dizziness and an uncertain event. An employee found him seated, another person heard a noise, and neither witnessed a fall. No intoxication, diagnosis or hospital outcome is established. T.J. and Mac continue assessment and transport with consent to Red Mesa Regional.
- T.J. starts a habit of checking the source of a detail before repeating it; his grandmother sends a New Year’s message. Ben’s snowman and the station coffee-maker humor recur. Elena, Ben and Mac keep established roles.
- Parallel companion: Alex Rivera and Morgan Chen on Unit 24 respond to Juniper Recreation Center, a different patient and incident. The player practices source clarification, respectful patient communication and an accurate update. Separate local-only key `emscodesim.harbor-city.new-year.v1`; no changes to previously saved progress. The optional fixed return goes to Episode 7, chapter 2; the story decision remains required in interactive mode.
