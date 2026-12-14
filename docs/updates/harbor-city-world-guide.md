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
These characters are fictional. Station 24: The Rookie is now connected through a companion timeline: T.J. Brooks and Mac Sullivan work on a neighboring shift. Their published episodes remain canonical; the player's decisions affect their own local timeline, not the published episode outcomes.
## Current playable loop
1. Explore the six districts and meet the crew at the hub.
2. Night Shift: Radio Room — four randomly selected dispatches, 12 scored readbacks.
3. Harbor General: Handoff — one of three fictional cases, three report elements, feedback.
4. Unit 24: The Rig Check — inspect six compartments, three randomized issues, classify findings and acknowledge every correction before completion.
5. Record completed missions locally on the device, return to the hub.
## Progress rules
Local key: emscodesim.harbor-city.v1. Counts and best scores for radio, handoff and rig check; previous v1 logs migrate without losing data. Counts and best scores only; no names, real patient data or server-side accounts. A completion is recorded once on the finish screen, never for an abandoned mission. Reset requires confirmation. Graceful session-only fallback if storage is unavailable. Ranks are game achievements, not actual qualifications.
## Living world companion
- Season one consists of six branching chapters, one per established district, with public trust, station readiness, crew morale and six relationship values.
- Choices are replayed deterministically from the separate local key `emscodesim.harbor-city.living.v1`. No account, server data or real clinical assessment. Reset is separate from career progress.
- Each chapter records a district change and a journal entry. Keep these consequences and character roles consistent when expanding. Append future chapters without changing existing event order or choice indices; if a breaking change is essential, introduce an explicit migration.
- Weekly Station 24 updates can add a companion chapter or optional mission after checking story continuity. Do not overwrite the player's previous choices. Published story outcomes are not determined by local game state.
## Expansion direction
- Next: short branching scene communication and partner coordination missions; include uncertainty and respectful patient communication.
- Later: linked story arcs, crew character development, day/night atmosphere and additional fictional facilities. Keep each mission independently playable, phone-friendly, untimed by default, and accessible with written alternatives.
Clinical treatment simulations require separate review against appropriate current EMS education and local protocols before release. Do not award real-world credential claims, incentivize unsafe speed, or store actual patient records.