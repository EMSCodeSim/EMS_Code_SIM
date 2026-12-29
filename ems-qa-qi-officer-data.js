'use strict';
const QA_OFFICER_DATA = {
  "sources": [
    [
      "NAEMSP Handbook for EMS Medical Directors, Chapter 3",
      "https://naemsp.org/wp-content/uploads/2023/10/MDC-OTHER-REF-15-Handbook_for_ems_medical_directors.pdf"
    ],
    [
      "NAEMSP: Integrating quality improvement into EMS education",
      "https://naemsp.org/2023-3-13-why-should-quality-improvement-concepts-be-integrated-into-ems-education/"
    ],
    [
      "National EMS Quality Alliance measures and specifications",
      "https://www.nemsqa.org/measures"
    ],
    [
      "Denver Metro EMS Medical Directors – verify agency adoption",
      "https://dmemsmd.org/"
    ],
    [
      "CMS ambulance compliance and documentation",
      "https://www.cms.gov/training-education/medicare-learning-networkr-mln/compliance/medicare-provider-compliance-tips/ambulance-services"
    ]
  ],
  "lessons": [
    {
      "title": "Your first shift as reviewer",
      "sections": [
        [
          "Confirm authority before opening charts",
          "Meet the medical director, chief or EMS supervisor, compliance and billing contacts. Identify your authorized role, scope, review policy, current protocol edition, approved ePCR access and privacy rules. Know who can approve, return, escalate or close each kind of review. Clinical review may be delegated; medical oversight retains its responsibilities."
        ],
        [
          "Review program setup",
          "Identify whether each call requires screening or whether risk-based and random sampling apply. Agree on review windows, selection triggers, exclusions, documented reasons for missed reviews and backup coverage. Do not invent your own mandatory policy."
        ],
        [
          "Use authorized records",
          "Look at the ePCR plus available dispatch, monitor, treatment, transport and approved handoff records. Keep information in authorized systems, restrict access, and share only information justified for the assigned role. No real records belong in EMSCodeSim."
        ]
      ],
      "q": "What should you do before becoming the independent reviewer?",
      "a": [
        "Obtain authority, applicable policies and escalation contacts",
        "Invent a new protocol",
        "Accept every report automatically"
      ],
      "correct": 0,
      "why": "Role scope and authorized standards precede independent review."
    },
    {
      "title": "Build the daily review queue",
      "sections": [
        [
          "Screen before deep review",
          "Identify pending serious safety reports, high-risk calls, routine samples, returned reports and overdue items. Under the exercise policy, a suspected serious safety event is critical; flagged high-risk but not necessarily adverse calls are high; routine documentation and ordinary sampling are routine."
        ],
        [
          "Prioritize and sample",
          "The department's actual medical director-approved policy determines which categories and timelines apply. A complete cardiac arrest report can be sampled at high priority without implying poor care; serious medication discrepancies or unresolved unsafe disposition require prompt escalation."
        ],
        [
          "Track workload",
          "Assign an owner and next review date; do not let returned reports disappear. Maintain a backup for urgent items and include accepted charts to calibrate expectations."
        ]
      ],
      "q": "A verified serious possible medication event and routine spelling correction arrive together. Which is first?",
      "a": [
        "Spelling correction",
        "Potential serious safety concern",
        "Whichever report is shorter"
      ],
      "correct": 1,
      "why": "Prioritize potential patient harm and follow your safety escalation process."
    },
    {
      "title": "Audit facts consistently",
      "sections": [
        [
          "Use three review lanes",
          "Clinical: compare actual assessment, decisions and care to agency-adopted protocols and scope. Documentation: reconcile narrative, times, vitals and procedures. Billing: verify actual transport and supporting evidence; refer claim coding to qualified billing."
        ],
        [
          "Use clear rubric statuses",
          "Meets the displayed criteria, needs factual clarification, potential safety issue (clinical), and not applicable are different. A blank field is not proof an action never happened. A high score cannot erase a critical finding. Do not assume missing values are normal."
        ],
        [
          "Record defensible findings",
          "Use source and timestamp, exact discrepancy or missing evidence, policy or protocol reference when verified, and disposition. Distinguish confirmed errors from possible concerns."
        ]
      ],
      "q": "A reassessment entry is blank. What does this establish?",
      "a": [
        "The reassessment was definitely not done",
        "Care was definitely unsafe",
        "No reassessment is documented in the supplied record"
      ],
      "correct": 2,
      "why": "Distinguish missing documentation from care not performed."
    },
    {
      "title": "Give feedback and protect a just culture",
      "sections": [
        [
          "Specific, neutral and respectful",
          "Recognize good documentation and care. Identify the exact finding and why it matters, ask the author to verify actual facts and allow approved amendments. Do not direct anyone to document a result that did not occur."
        ],
        [
          "Separate education and escalation",
          "Distinguish routine documentation coaching, a potential clinical safety issue, billing discrepancy, and a formal investigation. Use established leadership and medical oversight channels; avoid independently assigning blame or discipline."
        ],
        [
          "Protect the record",
          "Preserve original entries and approved audit trails. Keep feedback and reviewer notes within the agency-approved system; no patient names, screenshots or messages in unapproved apps."
        ]
      ],
      "q": "Which provider message is most useful?",
      "a": [
        "Bad chart, fix it",
        "Please verify whether a reassessment was obtained and clarify actual findings or limitations",
        "Add normal repeat vitals"
      ],
      "correct": 1,
      "why": "Ask factual questions rather than prescribing an answer."
    },
    {
      "title": "Follow up and close the loop",
      "sections": [
        [
          "Set the responsible owner",
          "The simulated queue may need return to author, hold for billing, or clinical escalation, sometimes simultaneously. Record owner, next action and follow-up date per approved policy."
        ],
        [
          "Verify the response",
          "An addendum alone does not mean a concern is resolved. Compare the actual response to the original finding; preserve the audit trail. Close a review only within your authority and after required conditions are addressed. Keep unresolved cases open or assigned to the designated reviewer."
        ],
        [
          "Escalate without delay",
          "Do not wait for routine corrections to address a possible serious safety event. Appropriate medical direction, compliance or leadership owns decisions outside your scope."
        ]
      ],
      "q": "A medical director acknowledges receipt but has not resolved a safety concern. What next?",
      "a": [
        "Close it as resolved",
        "Delete the referral",
        "Keep it tracked with the designated clinical owner and follow-up"
      ],
      "correct": 2,
      "why": "Acknowledgement is not resolution."
    },
    {
      "title": "Turn review into department improvement",
      "sections": [
        [
          "Measure a defined population",
          "Choose measures aligned with agency priorities. Define numerator and denominator, inclusion/exclusion, missing data handling, collection period and baseline. Random and high-risk samples have different selection effects; do not use a targeted queue as the entire department's event rate."
        ],
        [
          "Plan, Do, Study, Act",
          "Set a measurable aim, test a small intervention, examine results and unintended consequences, then adopt, adapt or stop. Repeat with comparable data and medical direction. NEMSQA offers specified measures; use actual specifications rather than calling a local sample an official measure."
        ],
        [
          "Report responsibly",
          "Report aggregate results and action owners, keep coaching details confidential, and recognize improvement. Target recurrent gaps with education; remeasure after intervention. Responder Roadmap training assignment linkage can be a later authorized integration rather than entering real QA records here."
        ]
      ],
      "q": "Which metric is most defensible?",
      "a": [
        "Documented reassessment among eligible reviewed calls using a fixed definition",
        "Number of providers criticized",
        "Assume all targeted charts represent the full department"
      ],
      "correct": 0,
      "why": "Define denominator and sample limitations before interpreting trends."
    }
  ],
  "priorities": [
    "Critical — prompt escalation",
    "High — prioritized review",
    "Routine — approved review window"
  ],
  "lanes": [
    "Meets displayed criteria",
    "Needs factual clarification",
    "Potential clinical safety issue",
    "Not applicable"
  ],
  "actions": [
    "Approve for review scope",
    "Return for factual clarification",
    "Hold for billing review",
    "Escalate for clinical safety review"
  ],
  "followChoices": [
    "Close this review within assigned authority",
    "Keep open with author / routine follow-up",
    "Keep open with billing / compliance owner",
    "Keep open with medical direction / clinical owner"
  ],
  "cases": [
    {
      "title": "Cardiac arrest",
      "shift": "A",
      "queue": "High-risk resuscitation; complete log available",
      "priority": 1,
      "record": [
        "Witnessed collapse; resuscitation and ROSC times documented.",
        "Assessment, interventions, monitor log, post-ROSC reassessment and handoff align.",
        "Origin, destination, mileage and actual services documented; coding referred to billing."
      ],
      "rubric": [
        0,
        0,
        0
      ],
      "action": [
        0
      ],
      "note": "The supplied record documents key resuscitation and reassessment facts. Recognize the complete documentation; do not infer guaranteed clinical outcome or payment.",
      "follow": "The review found no issue in scope; routine high-risk sample noted.",
      "followChoice": 0,
      "status": "Closed"
    },
    {
      "title": "Possible medication error",
      "shift": "B",
      "queue": "Crew self-reported a dosing discrepancy",
      "priority": 0,
      "record": [
        "Actual log and narrative differ on medication dose; reported patient status reviewed.",
        "A possible serious dosing event was reported. The actual dose cannot be confirmed from this record.",
        "Claim services otherwise documented; no direct billing gap identified in the excerpt."
      ],
      "rubric": [
        2,
        1,
        0
      ],
      "action": [
        1,
        3
      ],
      "note": "Preserve the conflicting entries, ask the author to verify the actual dose and escalate the potential safety event promptly through medical direction.",
      "follow": "Medical director acknowledged receipt; event investigation and disposition are still pending.",
      "followChoice": 3,
      "status": "With medical direction"
    },
    {
      "title": "High-risk refusal",
      "shift": "C",
      "queue": "Dizziness with initial low blood pressure; nontransport",
      "priority": 0,
      "record": [
        "Initial BP 88/56; no repeat assessment recorded. Patient signed refusal.",
        "Capacity reasoning, risks, alternatives and instructions are absent from the record.",
        "Nontransport; no routine transport claim considered."
      ],
      "rubric": [
        2,
        1,
        3
      ],
      "action": [
        1,
        3
      ],
      "note": "The documented low BP and incomplete refusal evidence warrant prompt clinical review. Ask for actual reassessment, capacity and disposition facts without adding assumptions.",
      "follow": "Provider supplied an addendum, but clinical reviewer has not yet resolved the disposition concern.",
      "followChoice": 3,
      "status": "With medical direction"
    },
    {
      "title": "Pediatric respiratory distress",
      "shift": "A",
      "queue": "Flagged pediatric encounter; weight documented",
      "priority": 1,
      "record": [
        "Initial respiratory distress; medication given; repeat respiratory findings recorded.",
        "Medication route is not entered; actual dose and estimated weight present.",
        "Transport necessity and mileage supported in the excerpt; claim-level review remains separate."
      ],
      "rubric": [
        1,
        1,
        0
      ],
      "action": [
        1
      ],
      "note": "Verify the actual medication route using the original record or an attributed author amendment. The absent field does not prove the route was incorrect.",
      "follow": "Author and medication record verify the actual route; an attributed amendment reconciles the missing field and no new concern is found.",
      "followChoice": 0,
      "status": "Closed"
    },
    {
      "title": "Routine chest pain",
      "shift": "B",
      "queue": "Ordinary transport sampled",
      "priority": 2,
      "record": [
        "Initial and repeat assessment, symptom history and ECG documented; no conflicting evidence.",
        "Treatment, response and handoff recorded; required report signatures present.",
        "Medical transport rationale, endpoints, mileage and actual services present."
      ],
      "rubric": [
        0,
        0,
        0
      ],
      "action": [
        0
      ],
      "note": "Recognize the clear assessment, response and disposition. Approve within training review scope.",
      "follow": "No discrepancy found in the sampled facts.",
      "followChoice": 0,
      "status": "Closed"
    },
    {
      "title": "Fall with minor injury",
      "shift": "C",
      "queue": "Routine sample; reassessment field blank",
      "priority": 2,
      "record": [
        "Initial injury assessment and stabilization recorded; repeat findings not entered.",
        "Narrative says improved, but no objective reassessment appears in the excerpt.",
        "Transport rationale and mileage are present."
      ],
      "rubric": [
        1,
        1,
        0
      ],
      "action": [
        1
      ],
      "note": "Ask the provider to verify actual repeat findings or why reassessment could not be obtained. Do not ask for normal values.",
      "follow": "Author provided a dated addendum referencing verified repeat findings; no remaining discrepancy in the supplied scope.",
      "followChoice": 0,
      "status": "Closed"
    },
    {
      "title": "Routine lift assist",
      "shift": "A",
      "queue": "Assistance request; no transport",
      "priority": 2,
      "record": [
        "Patient assessment and appropriate disposition documented in the supplied record; no concern apparent.",
        "Assistance, offered care, disposition and applicable instructions documented.",
        "No transport occurred; ordinary transport billing not applicable."
      ],
      "rubric": [
        0,
        0,
        3
      ],
      "action": [
        0
      ],
      "note": "Approve the displayed record; nontransport is not assumed to be a routine ambulance transport claim.",
      "follow": "No discrepancy requiring follow-up.",
      "followChoice": 0,
      "status": "Closed"
    },
    {
      "title": "Transport mileage mismatch",
      "shift": "B",
      "queue": "Routine billing edit; trip record available",
      "priority": 2,
      "record": [
        "Necessary transport and reassessment documented; no clinical concern apparent.",
        "Claim mileage is 18.0; actual verified loaded mileage in the ePCR is 8.0.",
        "Proposed mileage differs from authorized trip data; no indication of intentional inflation in the supplied case."
      ],
      "rubric": [
        0,
        1,
        1
      ],
      "action": [
        2
      ],
      "note": "Refer the verified mileage mismatch to billing; preserve the original chart and correct the proposed claim field by authorized workflow.",
      "follow": "Billing verified actual trip data and corrected its claim worksheet; authorized billing owner confirms hold resolved.",
      "followChoice": 0,
      "status": "Closed"
    },
    {
      "title": "Stroke review",
      "shift": "C",
      "queue": "Flagged time-sensitive condition; destination query",
      "priority": 1,
      "record": [
        "Last known well, stroke assessment and repeat vitals documented.",
        "Destination is farther than a nearby ED; rationale not entered.",
        "Additional mileage/coverage determination requires factual destination evidence."
      ],
      "rubric": [
        1,
        1,
        1
      ],
      "action": [
        1,
        2
      ],
      "note": "Verify actual destination rationale and applicable clinical pathway; keep claim review separate from clinical appropriateness.",
      "follow": "Provider added factual rationale for destination selection. Billing has not yet resolved coverage or mileage.",
      "followChoice": 2,
      "status": "With billing"
    },
    {
      "title": "Scheduled transfer",
      "shift": "A",
      "queue": "Routine nonemergency transport with certification",
      "priority": 2,
      "record": [
        "Certification attached; mobility and alternate-transport limitations not documented.",
        "No objective clinical rationale for ambulance travel supplied.",
        "Transport necessity evidence insufficient for proposed nonemergency claim."
      ],
      "rubric": [
        1,
        1,
        1
      ],
      "action": [
        1,
        2
      ],
      "note": "Request objective functional and clinical transport needs without suggesting findings. Hold proposed claim for billing review.",
      "follow": "Sending facility has not supplied requested evidence; billing reviewer still owns the hold.",
      "followChoice": 2,
      "status": "With billing"
    },
    {
      "title": "Pediatric weight-based medication",
      "shift": "B",
      "queue": "Crew safety report; weight basis not established",
      "priority": 0,
      "record": [
        "Medication dose and times recorded; actual dosing basis cannot be reconciled and a possible dosing concern is reported.",
        "Weight estimate and reconciliation are missing from the record.",
        "Actual transport and services otherwise documented in the excerpt."
      ],
      "rubric": [
        2,
        1,
        0
      ],
      "action": [
        1,
        3
      ],
      "note": "Preserve the record, request verified weight or estimation basis and actual administered dose, and escalate the reported possible medication safety issue.",
      "follow": "Medical director review is pending; the provider has not verified the dosing basis.",
      "followChoice": 3,
      "status": "With medical direction"
    },
    {
      "title": "Routine diabetic emergency",
      "shift": "C",
      "queue": "Returned chart follow-up; response line missing",
      "priority": 2,
      "record": [
        "Initial treatment record and repeat glucose present; mental status response not documented.",
        "Narrative states better; clinical response detail not entered.",
        "Transport needs and actual miles documented."
      ],
      "rubric": [
        1,
        1,
        0
      ],
      "action": [
        1
      ],
      "note": "Request actual mental status response or reason unavailable. A positive glucose trend does not automatically establish the entire clinical response.",
      "follow": "Author acknowledges the request but reports that further verification is still underway; no amendment yet.",
      "followChoice": 1,
      "status": "Awaiting author"
    }
  ],
  "metrics": [
    [
      "Initial assessment complete",
      94,
      100,
      91,
      100
    ],
    [
      "Reassessment documented",
      82,
      100,
      72,
      90
    ],
    [
      "Complete refusal documentation",
      38,
      50,
      30,
      45
    ],
    [
      "Medication documentation",
      97,
      100,
      95,
      100
    ],
    [
      "Billing documentation ready",
      89,
      100,
      92,
      100
    ]
  ],
  "qi": [
    {
      "q": "Which current measure has the lowest documented rate?",
      "a": [
        "Complete refusal documentation",
        "Medication documentation",
        "Initial assessment complete"
      ],
      "correct": 0,
      "why": "38 of 50 eligible sampled refusals = 76%. This is an educational local measure, not an official NEMSQA specification."
    },
    {
      "q": "Reassessment was 72/90 previously and 82/100 now. What is the comparison?",
      "a": [
        "It fell by 10 percentage points",
        "80% to 82%, an increase of 2 percentage points",
        "The department improved by 10 percentage points"
      ],
      "correct": 1,
      "why": "Compare percentages using eligible denominators; samples must be comparable."
    },
    {
      "q": "What is an appropriate improvement aim in this exercise?",
      "a": [
        "Punish the shift with the lowest count",
        "Guarantee every officer will comply",
        "Test a refusal checklist and improve eligible documented completeness from 76% toward an agreed target"
      ],
      "correct": 2,
      "why": "Choose a measurable aim, a small test and an approved follow-up measure."
    },
    {
      "q": "Why should we not calculate a department safety-event rate from the simulated targeted review queue?",
      "a": [
        "It contains intentionally selected high-risk and routine cases, not a representative population",
        "The queue only has one shift",
        "All selected cases are errors"
      ],
      "correct": 0,
      "why": "Targeted selection changes the denominator and cannot support general population estimates."
    }
  ],
  "quiz": [
    {
      "q": "Before starting your first shift, confirm:",
      "a": [
        "The highest-paying claim codes",
        "Role authority, protocol adoption, review policy and escalation contacts",
        "Which crew to criticize"
      ],
      "correct": 1
    },
    {
      "q": "When selecting calls, use:",
      "a": [
        "Only charts with errors",
        "Only calls with transports",
        "Approved high-risk criteria and routine sampling strategy"
      ],
      "correct": 2
    },
    {
      "q": "A high-priority sample is:",
      "a": [
        "Not necessarily an adverse event",
        "Proof of deficient care",
        "Automatically a billing denial"
      ],
      "correct": 0
    },
    {
      "q": "If possible major harm appears, next action:",
      "a": [
        "Wait for monthly summary",
        "Escalate promptly through approved clinical channels",
        "Only correct a grammar error"
      ],
      "correct": 1
    },
    {
      "q": "Missing documentation means:",
      "a": [
        "The care was never given",
        "The finding was normal",
        "The action is not documented in the supplied record"
      ],
      "correct": 2
    },
    {
      "q": "A good reviewer note:",
      "a": [
        "Names the verifiable evidence or gap and neutral next step",
        "Requires an invented result",
        "States a conclusion unsupported by facts"
      ],
      "correct": 0
    },
    {
      "q": "A returned report is ready to close when:",
      "a": [
        "Any addendum arrives",
        "The relevant correction is verified and required conditions are resolved within your authority",
        "It is the end of your shift"
      ],
      "correct": 1
    },
    {
      "q": "A serious clinical referral acknowledged but unresolved:",
      "a": [
        "Is closed automatically",
        "Can be deleted",
        "Remains tracked with the clinical owner"
      ],
      "correct": 2
    },
    {
      "q": "Billing concern with no clinical safety issue:",
      "a": [
        "Route to qualified billing review as appropriate",
        "Approve any higher rate",
        "Rewrite clinical evidence"
      ],
      "correct": 0
    },
    {
      "q": "A quality measure needs:",
      "a": [
        "Only the number of failures",
        "A defined eligible denominator and consistent criteria",
        "Only a chart count"
      ],
      "correct": 1
    },
    {
      "q": "A targeted high-risk sample represents:",
      "a": [
        "All department patients",
        "Guaranteed error rate",
        "The selected sample; generalizations require caution"
      ],
      "correct": 2
    },
    {
      "q": "Patient details should be handled:",
      "a": [
        "In authorized systems and with limited access",
        "In this public training tool",
        "By personal email without approval"
      ],
      "correct": 0
    }
  ]
};
if(typeof module!=='undefined')module.exports=QA_OFFICER_DATA;
