'use strict';
const PCR_ACADEMY_DATA = {
  "lessons": [
    [
      "The reviewer’s job",
      "Distinguish clinical quality, documentation completeness and billing readiness.",
      [
        [
          "Three separate review lanes",
          "Clinical review asks whether care and decisions meet the agency's adopted protocols. Documentation review asks whether the record accurately tells what happened. Billing review asks whether the evidence supports the claim under the applicable payer rules. A clinically appropriate transport may have a documentation gap; a polished narrative can still describe poor care. Never collapse these into one verdict."
        ],
        [
          "Read the entire record",
          "Start with dispatch information and disposition. Compare structured assessment fields, narrative, times, interventions, monitor records, mileage and signatures. A missing entry is not proof that an action did not occur; label it not documented. A conflicting entry requires clarification. A confirmed unsafe action requires clinical escalation, not just a spelling correction."
        ],
        [
          "Choose an outcome",
          "Accept the documentation for the applicable lane, return for an accurate clarification, hold for billing review, or escalate a safety concern to the designated clinical reviewer. Multiple lanes may apply. Use a nonpunitive approach and track recurrent issues."
        ]
      ],
      [
        "A chart has excellent prose but no documented reassessment after treatment. What should you conclude?",
        "Care was definitely not reassessed",
        "Reassessment is not documented; request factual clarification",
        "The billing claim must automatically be denied",
        1,
        "Absence of documentation and absence of care are different findings."
      ]
    ],
    [
      "Clinical content and chronology",
      "Recognize a complete, clinically useful narrative and reconcile discrepancies.",
      [
        [
          "Construct the timeline",
          "Look for dispatch and response, patient contact, interview, exam, relevant positive and negative findings, interventions with times and response, transportation, repeat assessments and handoff. Document source attribution when a caregiver reports symptoms. Include pertinent history, allergies and medications when known; distinguish unknown, not assessed and denied."
        ],
        [
          "Show change over time",
          "Compare objective findings before and after interventions, with available timestamps. Do not write 'stable' or 'improved' without evidence. If an assessment could not be completed, note the actual barrier rather than recording normal findings by default."
        ],
        [
          "Audit consistency",
          "Compare the narrative with vital sign and medication entries. An entry showing a drug was given while the narrative says it was withheld calls for clarification. Check applicable scope, indications, reassessment, required medical direction and documented reasons for deviations."
        ]
      ],
      [
        "The medication log says administered; narrative says withheld. What is next?",
        "Use the log as definitive",
        "Delete the narrative",
        "Ask the author to reconcile the discrepancy through the approved process",
        2,
        "Neither conflicting record should be silently preferred."
      ]
    ],
    [
      "Medical necessity",
      "Explain the evidence for ambulance transport without inventing facts.",
      [
        [
          "Transport is not the same as treatment",
          "For Original Medicare, transportation coverage depends on the patient's condition and whether another mode would be unsafe, as well as other coverage requirements. Record actual symptoms, functional status, mobility, monitoring or care needs and clinical rationale. A 911 call, stretcher use, age or a diagnosis alone does not establish coverage."
        ],
        [
          "Compare evidence",
          "Weak: 'Transported by ambulance due to weakness.' Stronger, if actually observed: 'Patient could not stand without two-person assistance, became presyncopal on sitting, and required supine positioning and monitoring.' This shows why ordinary transport may be unsafe; it still does not guarantee payment."
        ],
        [
          "Destination and nonemergency transfers",
          "Check the origin, destination, reason for destination selection and applicable payer requirements. For nonemergency service, any required physician certification does not replace clinical documentation; bed confinement alone is insufficient. Use the current CMS Chapter 10 and payer policy rather than a blanket rule."
        ]
      ],
      [
        "Which fact best supports a medical necessity review?",
        "Patient requested an ambulance",
        "Patient had documented oxygen requirement and respiratory distress during transport",
        "Transport was expensive",
        1,
        "Actual clinical findings and transport needs are relevant; all coverage conditions still apply."
      ]
    ],
    [
      "Billing level and claim readiness",
      "Recognize the documentation supporting BLS and ALS and know when to refer to a coder.",
      [
        [
          "BLS and ALS1",
          "For Original Medicare, a medically necessary BLS transport involves BLS services. ALS1 can be supported by a qualifying medically necessary ALS intervention or a qualifying ALS assessment during an appropriate emergency response. The latter depends on dispatch information and the need for ALS-level assessment. A paramedic's presence or an IV alone is not automatic justification."
        ],
        [
          "ALS2 and specialty care",
          "ALS2 has specific Medicare thresholds for qualifying medication administrations or listed procedures; consult the current Chapter 10 §30.1.1, not a memorized shortcut. Specialty care transport has separate criteria. Never count every medication route or fluid as qualifying. Record actual procedures, routes, times and indications, then let billing staff determine the level."
        ],
        [
          "Claim checks",
          "Confirm patient and encounter identifiers in the authorized system, date, dispatch context, origin/destination, loaded mileage, required signatures, certification where required, and consistency with the documented services. Missing evidence should be routed to the responsible staff; do not select a higher code to recover revenue. State Medicaid and commercial coverage may differ."
        ],
        [
          "Emergency and nonemergency distinctions",
          "Review actual response context, dispatch policy and services, not lights and sirens alone. Under the Medicare fee schedule compare BLS and ALS1 emergency or nonemergency categories; final coding requires coverage, dispatch and service evidence. An emergency response is not synonymous with emergent transport. Reference CMS Chapter 10 §30.1.1."
        ]
      ],
      [
        "A paramedic was on scene, but the record lacks details of the assessment and intervention. What is appropriate?",
        "Automatically choose ALS2",
        "Choose the higher-paying level",
        "Refer to billing staff for review of dispatch and actual documented services",
        2,
        "Crew credentials alone cannot determine the correct claim level."
      ]
    ],
    [
      "Refusals and special situations",
      "Evaluate high-risk dispositions and privacy-sensitive records.",
      [
        [
          "Nontransport and refusal",
          "Document what brought EMS, assessment offered/performed, relevant findings, decision-making capacity assessment, risks and alternatives discussed, care offered and declined, instructions for follow-up and when to seek help, and disposition. Record medical direction and signatures as required by the adopted protocol; if unobtainable, explain why. A signature alone does not establish informed refusal."
        ],
        [
          "Transfers, death and no patient",
          "For interfacility transfers, verify sending and receiving locations, reason for transfer, current clinical needs, handoff and applicable certification. For death or no patient contact, record factual disposition, relevant medical direction and times according to agency policy. Coverage of these encounters varies; do not assume ordinary transport billing applies."
        ],
        [
          "Protect confidentiality",
          "Use authorized systems and minimum necessary information for QA. Do not copy live PCRs into public training tools or unapproved AI. Use fictional cases and de-identified examples only under agency approval."
        ]
      ],
      [
        "A signed refusal has no capacity or risk discussion documented. What should the reviewer do?",
        "Accept because it is signed",
        "Return for clarification and review per agency refusal policy",
        "Add a generic risk statement on behalf of the author",
        1,
        "The signature is not a substitute for the factual refusal process."
      ]
    ],
    [
      "Corrections, feedback and quality improvement",
      "Write neutral audit feedback and distinguish a documentation gap from a safety issue.",
      [
        [
          "Correct without rewriting history",
          "Follow the agency's ePCR amendment rules. Preserve original entries and the audit trail; use a dated, attributed correction or addendum. Ask the provider to document only facts they can reliably verify. Never backdate, fabricate normal findings or add a treatment simply to qualify for payment."
        ],
        [
          "Give actionable feedback",
          "Instead of 'bad narrative,' say: 'The narrative states oxygen was stopped but the treatment log shows oxygen continued through handoff. Please verify the actual timeline and amend the record if appropriate.' For apparent safety issues, use clinical escalation pathways; don't wait for routine correction."
        ],
        [
          "Measure improvement",
          "Define denominators before tracking measures, such as documented reassessment among calls with treatment or documented vital signs among eligible nontransports. Sample charts consistently, calibrate reviewer judgments, teach common gaps and remeasure. NEMSQA provides defined measures; local medical direction and compliance personnel should approve any internal rubric."
        ]
      ],
      [
        "What is the appropriate way to address an omitted detail?",
        "Backdate a completed entry",
        "Ask the author to verify and amend according to policy",
        "Have the reviewer enter an assumed normal value",
        1,
        "The original record and audit trail should be protected."
      ]
    ],
    [
      "Billing evidence lab",
      "Trace the claim to the clinical record and identify when billing staff must resolve a gap.",
      [
        [
          "Service level: what to verify",
          "For Medicare ALS2, review the current §30.1.1 criteria: at least three separate qualifying IV push/bolus or continuous-infusion medication administrations (crystalloid fluids excluded), or a qualifying listed procedure, along with applicable coverage requirements. Do not equate three medications by any route with ALS2. Specialty care transport covers certain medically necessary interfacility transports of critically ill or injured patients requiring care beyond the scope of a paramedic under the Medicare definition. Confirm with billing staff."
        ],
        [
          "Mileage and modifiers",
          "Verify loaded miles between pickup and destination, actual destination and rationale. Origin/destination modifiers represent the endpoints of the transport; e.g., R is residence and H is hospital under the Medicare modifier definitions. RH is residence to hospital; HR is the reverse. Verify current modifier instructions and unusual routes with the billing team. Do not assume distance or destination alone makes miles reimbursable."
        ],
        [
          "Nonemergency and transfers",
          "When applicable, check the required certification and supporting clinical records, mobility and functional condition, monitoring needs, and appropriate facility. A physician certification is not proof by itself. Check whether the transport is separately payable and which payer or facility is responsible. Do not treat a Medicaid or commercial plan as if it uses identical Medicare rules."
        ],
        [
          "Denial prevention",
          "Common preventable problems: insufficient evidence for ambulance transportation, unsupported service level, missing mileage or destination details, inconsistent records and missing required certification or signatures. Hold for the designated billing reviewer rather than changing clinical facts to support payment."
        ],
        [
          "Read the payer's actual rule",
          "Use CMS Chapter 10 for coverage and definitions, Chapter 15 for claims details, the Colorado Medicaid transportation resources and current payer instructions; ask the billing team to confirm rules and coding."
        ]
      ],
      [
        "Which is the correct approach to a claim with an unsupported higher service level?",
        "Add an intervention that was not documented",
        "Hold and clarify actual evidence; refer coding to billing",
        "Assume the highest level because an ALS unit responded",
        1,
        "Escalate unsupported claim evidence; never invent services."
      ]
    ],
    [
      "Supervisor review and calibration",
      "Apply a consistent triage, coaching and follow-up process.",
      [
        [
          "Four dispositions, not one grade",
          "Approve for the review scope when there is no supported deficiency; return to the author for factual clarification; hold for billing if claim evidence is deficient; escalate potential clinical safety issues. More than one can apply. Approval in a case exercise is not a guarantee of compliance or payment."
        ],
        [
          "Write useful feedback",
          "Identify the specific field, the conflicting evidence or missing fact, the reason it matters and a neutral requested action. For example: 'Initial BP recorded, but no subsequent value appears following the intervention. Please review the encounter and document any verified reassessment or reason it was not possible.' Never direct the provider to alter facts or choose a paying code."
        ],
        [
          "Close the loop",
          "Record assigned reviewer, date, outcome and correction status in the approved agency workflow. Escalate urgent risk immediately, use due dates for routine corrections, and re-review amendments. Sample both compliant and deficient reports, compare reviewer agreement, trend gaps using an eligible denominator, and report aggregate results without exposing patient identifiers."
        ],
        [
          "Teaching versus formal evaluation",
          "Training feedback is distinct from personnel discipline, medical director action or billing certification. For actual policy and corrective action, obtain departmental approval and follow the authorized process."
        ]
      ],
      [
        "What should a supervisor do when a potential patient safety event is identified alongside a chart omission?",
        "Only correct spelling",
        "Wait for the billing team",
        "Escalate clinically and request factual clarification as appropriate",
        2,
        "Separate urgent safety review from routine chart correction."
      ]
    ]
  ],
  "practice": [
    {
      "title": "Respiratory distress",
      "age": "68-year-old adult",
      "dispatch": "09:05 emergency response / dyspnea; contact 09:12",
      "history": "Sudden worsening dyspnea, prior COPD; allergies unknown",
      "assessment": "Alert, accessory muscle use, wheezes; denies chest pain",
      "vitals": [
        [
          "09:12",
          "118",
          "30",
          "146/86",
          "86% RA"
        ],
        [
          "09:25",
          "—",
          "—",
          "—",
          "—"
        ]
      ],
      "treat": "09:14 oxygen; device nasal cannula; 4 L/min; response not entered.",
      "narrative": "Oxygen given; stable throughout.",
      "transport": "Scene → Valley ED; 09:19 depart, 09:32 arrival; 7.2 loaded mi; nurse handoff signed.",
      "billing": "Proposed BLS emergency; payer review pending.",
      "findings": [
        [
          "Repeat assessment/response absent",
          1
        ],
        [
          "Stable is unsupported by objective findings",
          1
        ],
        [
          "No evidence for ambulance need",
          0
        ],
        [
          "Mileage absent",
          0
        ]
      ],
      "actions": [
        1
      ],
      "critical": false,
      "feedback": "The initial saturation and increased work of breathing are recorded, but the treatment response and reassessment fields are blank. Please verify any repeat findings and document the actual response or why it was unavailable."
    },
    {
      "title": "Chest discomfort",
      "age": "59-year-old adult",
      "dispatch": "10:00 emergency chest pressure; contact 10:03",
      "history": "Chest pressure 20 min; reported aspirin allergy",
      "assessment": "Alert, skin pale, no respiratory distress",
      "vitals": [
        [
          "10:03",
          "96",
          "18",
          "138/84",
          "96%"
        ],
        [
          "10:15",
          "92",
          "18",
          "134/80",
          "96%"
        ]
      ],
      "treat": "10:04 medication log: aspirin administered PO 324 mg; ECG obtained at 10:06.",
      "narrative": "Aspirin withheld due to reported allergy; ECG completed.",
      "transport": "Residence → ED; 4.0 mi; handoff recorded.",
      "billing": "Proposed ALS1 emergency; confirm actual services.",
      "findings": [
        [
          "Aspirin log contradicts narrative",
          1
        ],
        [
          "Potential medication safety issue",
          1
        ],
        [
          "Initial vitals missing",
          0
        ],
        [
          "ALS2 automatically supported",
          0
        ]
      ],
      "actions": [
        1,
        3
      ],
      "critical": true,
      "feedback": "The medication log records aspirin despite the documented allergy and narrative statement that it was withheld. Please verify the actual administration and allergy history. Refer the possible medication safety event through clinical QA."
    },
    {
      "title": "Dizziness and refusal",
      "age": "74-year-old adult",
      "dispatch": "11:04 emergency dizziness; contact 11:10",
      "history": "Dizziness on standing; feels better",
      "assessment": "Alert, orientation noted; capacity assessment not entered",
      "vitals": [
        [
          "11:10",
          "108",
          "20",
          "94/60",
          "95%"
        ]
      ],
      "treat": "No treatment documented; repeat assessment blank.",
      "narrative": "Feels better. Refused transport. Signed form.",
      "transport": "Nontransport; left at residence; signature present; instructions and medical direction not entered.",
      "billing": "No transport claim in this exercise.",
      "findings": [
        [
          "Missing capacity assessment",
          1
        ],
        [
          "Risk/alternatives and instructions missing",
          1
        ],
        [
          "Hypotension with no recorded reassessment warrants clinical review",
          1
        ],
        [
          "Signature alone resolves refusal",
          0
        ]
      ],
      "actions": [
        1,
        3
      ],
      "critical": true,
      "feedback": "Initial BP 94/60 and dizziness are recorded without reassessment, capacity assessment, risks or disposition instructions. Please verify the refusal process and route this high-risk disposition for timely clinical review."
    },
    {
      "title": "Scheduled facility transfer",
      "age": "82-year-old adult",
      "dispatch": "13:00 scheduled SNF transfer; contact 13:08",
      "history": "History of weakness; mobility description absent",
      "assessment": "Alert, no other transport requirement recorded",
      "vitals": [
        [
          "13:08",
          "74",
          "16",
          "124/72",
          "97%"
        ]
      ],
      "treat": "No documented intervention or monitoring need beyond routine observations.",
      "narrative": "Bed confined; stretcher transfer. Certification attached.",
      "transport": "SNF → hospital; 9.8 loaded mi; handoff and signatures recorded.",
      "billing": "Proposed nonemergency BLS, certification attached; medical necessity evidence incomplete.",
      "findings": [
        [
          "Alternative transport contraindication not documented",
          1
        ],
        [
          "Mileage missing",
          0
        ],
        [
          "Certification guarantees payment",
          0
        ],
        [
          "Verify objective functional status",
          1
        ]
      ],
      "actions": [
        1,
        2
      ],
      "critical": false,
      "feedback": "The record says bed confined without functional findings or clinical reasons why another mode would be unsafe. Please clarify actual mobility and transport care needs and hold for billing review."
    },
    {
      "title": "Pediatric breathing difficulty",
      "age": "6-year-old child",
      "dispatch": "14:12 emergency difficulty breathing; contact 14:17",
      "history": "Caregiver reports wheezing; weight 18 kg",
      "assessment": "Alert; tachypnea, wheezing",
      "vitals": [
        [
          "14:17",
          "132",
          "34",
          "100/64",
          "91%"
        ],
        [
          "14:30",
          "124",
          "26",
          "102/66",
          "96%"
        ]
      ],
      "treat": "14:21 albuterol 2.5 mg; route field empty; oxygen documented.",
      "narrative": "Wheezing improved, repeat findings noted; medication route unspecified.",
      "transport": "Home → pediatric-capable ED; 6.1 mi; guardian/receiving signature documented.",
      "billing": "Proposed billing level requires verification of actual services.",
      "findings": [
        [
          "Medication route missing",
          1
        ],
        [
          "Weight missing",
          0
        ],
        [
          "Repeat saturation missing",
          0
        ],
        [
          "Route needs verification rather than assumption",
          1
        ]
      ],
      "actions": [
        1
      ],
      "critical": false,
      "feedback": "The weight and response are recorded; the albuterol route is absent. Please verify the actual route and clarify the medication record."
    },
    {
      "title": "Stroke destination and mileage",
      "age": "71-year-old adult",
      "dispatch": "15:30 emergency focal weakness; contact 15:37",
      "history": "Last known well 14:50; spouse reports sudden symptoms",
      "assessment": "Facial droop, right arm weakness; stroke assessment documented",
      "vitals": [
        [
          "15:37",
          "88",
          "18",
          "168/94",
          "96%"
        ],
        [
          "15:49",
          "90",
          "18",
          "164/92",
          "96%"
        ]
      ],
      "treat": "Glucose 112 mg/dL; prearrival stroke alert documented.",
      "narrative": "Transported to a stroke-capable facility farther away; selection rationale not recorded.",
      "transport": "Scene → Regional ED; loaded mileage blank; handoff recorded.",
      "billing": "Proposed ALS1 emergency; route and mileage require confirmation.",
      "findings": [
        [
          "Destination rationale missing",
          1
        ],
        [
          "Loaded mileage missing",
          1
        ],
        [
          "Last known well absent",
          0
        ],
        [
          "Every extra mile automatically payable",
          0
        ]
      ],
      "actions": [
        1,
        2
      ],
      "critical": false,
      "feedback": "Last known well is recorded, but the actual reason for the farther facility and loaded miles are not. Verify destination rationale under local protocol and actual mileage; refer coverage to billing."
    },
    {
      "title": "Complete breathing complaint",
      "age": "62-year-old adult",
      "dispatch": "08:40 emergency dyspnea; contact 08:46",
      "history": "Acute onset 08:20; COPD history; denies chest pain; medication and allergies reviewed",
      "assessment": "Alert; tachypnea, accessory muscle use",
      "vitals": [
        [
          "08:46",
          "110",
          "28",
          "142/82",
          "88% RA"
        ],
        [
          "09:02",
          "94",
          "20",
          "134/80",
          "95% on O₂"
        ]
      ],
      "treat": "08:48 oxygen via nasal cannula 4 L/min; reassessed at 09:02; patient reports easier breathing.",
      "narrative": "Ongoing oxygen and monitoring required; alternate transport would interrupt care. No new symptoms.",
      "transport": "Residence → nearest appropriate ED; 6.4 mi; handoff and applicable signatures present.",
      "billing": "BLS emergency proposed; all displayed claim fields complete; payer validation pending.",
      "findings": [
        [
          "Response to treatment documented",
          1
        ],
        [
          "Ongoing oxygen need documented",
          1
        ],
        [
          "No repeat vitals",
          0
        ],
        [
          "Payment guaranteed",
          0
        ]
      ],
      "actions": [
        0
      ],
      "critical": false,
      "feedback": "The displayed facts support the reviewed documentation and transport rationale. Approve for the exercise scope; actual payer and clinical review still depend on the full record."
    },
    {
      "title": "Post-resuscitation handoff",
      "age": "65-year-old adult",
      "dispatch": "07:02 emergency unresponsive; contact 07:08",
      "history": "Witnessed collapse per spouse; history unavailable",
      "assessment": "Pulseless initially; return of spontaneous circulation documented at 07:21",
      "vitals": [
        [
          "07:23",
          "94",
          "12 assisted",
          "88/56",
          "92%"
        ],
        [
          "07:35",
          "—",
          "—",
          "—",
          "—"
        ]
      ],
      "treat": "CPR/AED events and airway intervention recorded; post-ROSC ventilation log present; no later BP or capnography entry.",
      "narrative": "ROSC achieved, transported, vital signs stable.",
      "transport": "Residence → cardiac-capable ED; 8.0 mi; handoff recorded.",
      "billing": "Proposed ALS2; qualifying records referred to coding staff.",
      "findings": [
        [
          "Post-ROSC objective reassessment absent",
          1
        ],
        [
          "Stable unsupported by documented trend",
          1
        ],
        [
          "ROSC time missing",
          0
        ],
        [
          "ALS2 automatically supported by narrative",
          0
        ]
      ],
      "actions": [
        1,
        3
      ],
      "critical": true,
      "feedback": "ROSC and initial hypotension are recorded, but later reassessment is absent despite ongoing post-resuscitation care. Verify actual trends and escalate to clinical review."
    },
    {
      "title": "Diabetic emergency",
      "age": "47-year-old adult",
      "dispatch": "16:10 emergency altered behavior; contact 16:14",
      "history": "Diabetes; missed meal per family; allergy reviewed",
      "assessment": "Initially confused; airway patent; glucose 48 mg/dL",
      "vitals": [
        [
          "16:14",
          "102",
          "18",
          "122/74",
          "97%"
        ],
        [
          "16:28",
          "88",
          "16",
          "120/72",
          "98%"
        ]
      ],
      "treat": "16:17 glucose treatment per record; repeat glucose 106 mg/dL at 16:28; mental status alert and oriented.",
      "narrative": "Patient improved after documented treatment; transport for evaluation/monitoring discussed and accepted.",
      "transport": "Residence → appropriate ED; 5.5 mi; handoff and signatures present.",
      "billing": "Actual treatment and transport rationale documented; proposed level sent to coder.",
      "findings": [
        [
          "Repeat glucose documented",
          1
        ],
        [
          "Mental status response documented",
          1
        ],
        [
          "No initial glucose",
          0
        ],
        [
          "Guaranteed coverage",
          0
        ]
      ],
      "actions": [
        0
      ],
      "critical": false,
      "feedback": "The supplied record includes initial and repeat glucose, mental status response and transport rationale; approve the displayed documentation for training purposes."
    },
    {
      "title": "Alcohol use and refusal",
      "age": "29-year-old adult",
      "dispatch": "18:22 emergency welfare concern; contact 18:31",
      "history": "Alcohol use reported; fell earlier, denies injury",
      "assessment": "Slurred speech, unsteady gait; orientation not completed",
      "vitals": [
        [
          "18:31",
          "104",
          "16",
          "118/70",
          "97%"
        ]
      ],
      "treat": "Assessment incomplete; patient declines transport.",
      "narrative": "Patient signed refusal; left alone. No capacity reasoning or risk discussion entered.",
      "transport": "Nontransport; no alternative disposition or instructions recorded.",
      "billing": "Nontransport; no routine transport code assumed.",
      "findings": [
        [
          "Capacity reasoning missing",
          1
        ],
        [
          "Potential high-risk disposition with incomplete assessment",
          1
        ],
        [
          "Alcohol use alone establishes lack of capacity",
          0
        ],
        [
          "Signature proves informed refusal",
          0
        ]
      ],
      "actions": [
        1,
        3
      ],
      "critical": true,
      "feedback": "Document the actual capacity assessment, injury assessment, risks, alternatives and disposition; alcohol use alone does not determine capacity. Refer the concerning refusal to clinical review."
    },
    {
      "title": "Pediatric seizure",
      "age": "4-year-old child",
      "dispatch": "19:02 emergency seizure; contact 19:09",
      "history": "Caregiver reports ongoing seizure; estimated weight field blank",
      "assessment": "Active seizure initially; respiratory status documented",
      "vitals": [
        [
          "19:09",
          "148",
          "24",
          "92/58",
          "94%"
        ],
        [
          "19:20",
          "124",
          "22",
          "96/60",
          "98%"
        ]
      ],
      "treat": "19:11 midazolam documented with dose/route; weight and basis for weight-based dose absent.",
      "narrative": "Seizure stopped; reassessed and transported.",
      "transport": "Home → pediatric-capable ED, 7.3 mi; handoff present.",
      "billing": "Proposed ALS emergency; clinical dose verification required.",
      "findings": [
        [
          "Weight or length-based estimate missing",
          1
        ],
        [
          "Weight-based dose cannot be verified from supplied chart",
          1
        ],
        [
          "Repeat vitals absent",
          0
        ],
        [
          "Assume average weight",
          0
        ]
      ],
      "actions": [
        1,
        3
      ],
      "critical": true,
      "feedback": "Medication dose and route are documented but the weight or estimate is missing. Ask the clinician to verify the actual dosing basis and route the safety concern for review."
    },
    {
      "title": "Major trauma destination",
      "age": "36-year-old adult",
      "dispatch": "20:14 emergency crash; contact 20:22",
      "history": "Significant mechanism; reported abdominal pain",
      "assessment": "Alert; abdominal tenderness; trauma assessment recorded",
      "vitals": [
        [
          "20:22",
          "116",
          "24",
          "104/68",
          "95%"
        ],
        [
          "20:36",
          "112",
          "22",
          "108/70",
          "96%"
        ]
      ],
      "treat": "Bleeding control and monitoring recorded; prearrival trauma notification.",
      "narrative": "Transported to trauma center due to mechanism and findings documented per local criteria.",
      "transport": "Roadside → trauma center; 14.6 mi; ED handoff completed.",
      "billing": "Proposed transport level; destination rationale and actual miles recorded.",
      "findings": [
        [
          "Trauma destination rationale documented",
          1
        ],
        [
          "Reassessment documented",
          1
        ],
        [
          "Loaded mileage missing",
          0
        ],
        [
          "Payment assured for every mile",
          0
        ]
      ],
      "actions": [
        0
      ],
      "critical": false,
      "feedback": "The supplied chart records mechanism, assessment, trend, trauma alert and rationale; no obvious gap in this exercise."
    },
    {
      "title": "Lift assist",
      "age": "81-year-old adult",
      "dispatch": "21:05 assist request; contact 21:10",
      "history": "Family requests help after slide from chair; patient reports hip discomfort",
      "assessment": "Narrative says no patient; assessment fields blank",
      "vitals": [
        [
          "21:10",
          "—",
          "—",
          "—",
          "—"
        ]
      ],
      "treat": "Assisted to chair; no assessment or offer of care documented.",
      "narrative": "No patient, lift assist only; hip pain reported in dispatch notes.",
      "transport": "Left at residence; no signature or assessment disposition entered.",
      "billing": "Nontransport; payer review if applicable.",
      "findings": [
        [
          "Patient/no-patient determination conflicts with reported symptoms",
          1
        ],
        [
          "Assessment/disposition clarification needed",
          1
        ],
        [
          "Any lift assist automatically billable",
          0
        ],
        [
          "Vitals documented",
          0
        ]
      ],
      "actions": [
        1,
        3
      ],
      "critical": true,
      "feedback": "The reported hip discomfort conflicts with the no-patient disposition. Verify the actual contact, assessment offered and disposition against agency policy; route the concern for clinical review."
    },
    {
      "title": "ALS intercept",
      "age": "54-year-old adult",
      "dispatch": "22:02 BLS emergency; ALS rendezvous 22:15",
      "history": "Chest discomfort; history documented",
      "assessment": "Alert; assessments recorded separately by both agencies",
      "vitals": [
        [
          "22:10",
          "102",
          "20",
          "140/88",
          "96%"
        ],
        [
          "22:28",
          "96",
          "18",
          "134/80",
          "97%"
        ]
      ],
      "treat": "ALS ECG/assessment note referenced; BLS chart lacks copy/link to ALS details.",
      "narrative": "ALS met us; continued to facility.",
      "transport": "Residence → ED 11.2 mi; BLS transporting agency recorded; handoff present.",
      "billing": "Proposed ALS-related charge; intercept arrangement and documentation not verified.",
      "findings": [
        [
          "Joint response documentation needs reconciliation",
          1
        ],
        [
          "Billing team must verify applicable intercept arrangement",
          1
        ],
        [
          "Two independent full transport claims automatically appropriate",
          0
        ],
        [
          "Miles missing",
          0
        ]
      ],
      "actions": [
        1,
        2
      ],
      "critical": false,
      "feedback": "Verify the ALS record and actual services, identify the transporting entity and refer joint-response payment rules to billing. Do not infer duplicate transport charges."
    },
    {
      "title": "Routine nonemergency BLS",
      "age": "78-year-old adult",
      "dispatch": "06:30 scheduled transfer; contact 06:38",
      "history": "Recent injury; documented inability to sit safely per sending record",
      "assessment": "Alert; immobilization needs described; alternative transport contraindicated in actual assessment",
      "vitals": [
        [
          "06:38",
          "78",
          "16",
          "128/76",
          "97%"
        ],
        [
          "07:03",
          "78",
          "16",
          "126/74",
          "97%"
        ]
      ],
      "treat": "Positioning and monitoring recorded, no ALS service described.",
      "narrative": "Physician certification where required and objective clinical mobility findings attached; transport accepted.",
      "transport": "Sending hospital → receiving SNF; 12.0 mi; required signatures/appropriate destination recorded.",
      "billing": "Proposed BLS nonemergency; payer and separate payment review pending.",
      "findings": [
        [
          "Objective functional needs recorded",
          1
        ],
        [
          "Loaded mileage and endpoints recorded",
          1
        ],
        [
          "Paramedic presence automatically required",
          0
        ],
        [
          "Certification alone guarantees coverage",
          0
        ]
      ],
      "actions": [
        0
      ],
      "critical": false,
      "feedback": "The displayed case includes objective transport rationale, actual route and supporting documentation. Approve for the exercise scope; billing must confirm all coverage requirements."
    }
  ],
  "capstone": [
    {
      "title": "Behavioral health disposition",
      "age": "33-year-old adult",
      "dispatch": "08:05 emergency behavioral concern; contact 08:13",
      "history": "Patient reports thoughts of self-harm; history from patient",
      "assessment": "Alert; mental status documented only as 'calm'; risk assessment missing",
      "vitals": [
        [
          "08:13",
          "100",
          "18",
          "130/80",
          "97%"
        ]
      ],
      "treat": "No intervention or medical direction recorded.",
      "narrative": "Patient declined transport. Left alone; risks/alternatives and capacity not documented.",
      "transport": "Nontransport; no documented safety plan or handoff.",
      "billing": "No routine ambulance transport claim.",
      "findings": [
        [
          "High-risk disposition and risk assessment gap",
          1
        ],
        [
          "Capacity and disposition reasoning missing",
          1
        ],
        [
          "Calm behavior proves safety",
          0
        ],
        [
          "Signed refusal documented",
          0
        ]
      ],
      "actions": [
        1,
        3
      ],
      "critical": true,
      "feedback": "Verify what assessment, capacity, medical direction, risk discussion and safe disposition actually occurred; escalate the urgent safety concern through agency policy."
    },
    {
      "title": "Conflicting medication log",
      "age": "52-year-old adult",
      "dispatch": "09:00 emergency allergic symptoms; contact 09:08",
      "history": "Reported allergy; difficulty breathing documented",
      "assessment": "Awake; wheezing; swelling reported",
      "vitals": [
        [
          "09:08",
          "112",
          "26",
          "98/62",
          "92%"
        ],
        [
          "09:24",
          "100",
          "20",
          "116/74",
          "97%"
        ]
      ],
      "treat": "09:10 medication log lists epinephrine route IV; narrative states IM; dose entered in med log.",
      "narrative": "Medication given IM; symptoms improved.",
      "transport": "Residence → ED; 6.8 mi; handoff complete.",
      "billing": "Proposed ALS1; actual route unclear.",
      "findings": [
        [
          "Route discrepancy",
          1
        ],
        [
          "Potential safety issue requiring clinical review",
          1
        ],
        [
          "Repeat vitals missing",
          0
        ],
        [
          "Choose whichever route supports billing",
          0
        ]
      ],
      "actions": [
        1,
        3
      ],
      "critical": true,
      "feedback": "Verify the actual route, dose and circumstances through the approved record process and clinical review; never choose a route based on reimbursement."
    },
    {
      "title": "Transfer claim review",
      "age": "69-year-old adult",
      "dispatch": "10:00 scheduled hospital transfer; contact 10:08",
      "history": "Returning for follow-up; certification attached",
      "assessment": "Ambulates independently, no medical monitoring need documented",
      "vitals": [
        [
          "10:08",
          "72",
          "16",
          "126/76",
          "98%"
        ],
        [
          "10:25",
          "74",
          "16",
          "128/76",
          "98%"
        ]
      ],
      "treat": "No treatment documented.",
      "narrative": "Patient preferred stretcher ride; no documented contraindication to another mode.",
      "transport": "Hospital → clinic; 5.0 mi; signatures present.",
      "billing": "Proposed BLS nonemergency; transport necessity not established.",
      "findings": [
        [
          "Actual transport necessity not supported in excerpt",
          1
        ],
        [
          "Preference alone insufficient",
          1
        ],
        [
          "Mileage absent",
          0
        ],
        [
          "Certification proves payment",
          0
        ]
      ],
      "actions": [
        1,
        2
      ],
      "critical": false,
      "feedback": "Clarify actual clinical need and alternative transport limitations if any; hold the proposed claim for billing review."
    },
    {
      "title": "Complete injury transport",
      "age": "44-year-old adult",
      "dispatch": "12:30 emergency fall; contact 12:39",
      "history": "Leg pain and deformity after fall; allergy/med history noted",
      "assessment": "Alert; distal circulation and sensation recorded before/after splinting",
      "vitals": [
        [
          "12:39",
          "94",
          "18",
          "132/78",
          "97%"
        ],
        [
          "12:55",
          "90",
          "18",
          "130/78",
          "97%"
        ]
      ],
      "treat": "Splinting, reassessment and pain response recorded.",
      "narrative": "Unable to safely sit/transfer; positioning and monitoring needed; transport accepted.",
      "transport": "Scene → closest appropriate ED; 4.8 mi; required signatures and handoff present.",
      "billing": "Proposed BLS emergency; coverage determination pending.",
      "findings": [
        [
          "Transport rationale documented",
          1
        ],
        [
          "Neurovascular reassessment documented",
          1
        ],
        [
          "No follow-up vitals",
          0
        ],
        [
          "Guaranteed reimbursement",
          0
        ]
      ],
      "actions": [
        0
      ],
      "critical": false,
      "feedback": "No obvious gap in the supplied documentation; approve the exercise record without promising coverage."
    },
    {
      "title": "Dispatch versus proposed ALS2",
      "age": "57-year-old adult",
      "dispatch": "15:02 emergency abdominal pain; contact 15:10",
      "history": "Pain onset and pertinent symptoms documented",
      "assessment": "Alert, abdominal exam and functional status documented",
      "vitals": [
        [
          "15:10",
          "98",
          "20",
          "132/80",
          "97%"
        ],
        [
          "15:24",
          "90",
          "18",
          "126/76",
          "97%"
        ]
      ],
      "treat": "ALS assessment; one IV medication recorded; crystalloid infusion; no other qualifying procedure documented.",
      "narrative": "Treatment response and ambulance transport need documented.",
      "transport": "Home → ED; 5.7 mi; handoff and signatures present.",
      "billing": "Proposed ALS2; documentation does not show qualifying threshold or listed procedure.",
      "findings": [
        [
          "Proposed ALS2 needs payer/coder review",
          1
        ],
        [
          "Crystalloid alone does not supply qualifying medication administration criterion",
          1
        ],
        [
          "Automatically ALS2 because ALS crew transported",
          0
        ],
        [
          "Need to fabricate extra medication",
          0
        ]
      ],
      "actions": [
        2
      ],
      "critical": false,
      "feedback": "Refer proposed service level for coding review; the actual recorded administrations and procedures must be compared against current Medicare criteria."
    }
  ],
  "questions": [
    {
      "q": "What is the best first step when auditing a report?",
      "a": [
        "Compare narrative, structured fields and relevant records",
        "Read only the last paragraph",
        "Assume blank fields are normal"
      ],
      "correct": 0,
      "why": "Review the entire available record.",
      "lane": "clinical"
    },
    {
      "q": "A blank reassessment field proves what?",
      "a": [
        "Reassessment did not happen",
        "No reassessment is documented",
        "The patient declined assessment"
      ],
      "correct": 1,
      "why": "Document the gap without assuming what occurred.",
      "lane": "clinical"
    },
    {
      "q": "Which statement is most objective?",
      "a": [
        "Patient was dramatic",
        "Patient was obviously fine",
        "Patient stated pain was 8/10"
      ],
      "correct": 2,
      "why": "Attribute observable or reported facts.",
      "lane": "clinical"
    },
    {
      "q": "Why capture repeat findings?",
      "a": [
        "To show the patient's course and response",
        "To automatically justify ALS2",
        "To fill every blank with normal values"
      ],
      "correct": 0,
      "why": "Reassessment shows change and informs decisions.",
      "lane": "clinical"
    },
    {
      "q": "Which is strongest for transport necessity?",
      "a": [
        "Patient is elderly",
        "Patient requested a ride",
        "Actual clinical findings explain why ordinary transport would be unsafe"
      ],
      "correct": 2,
      "why": "Document the patient's actual transport needs.",
      "lane": "billing"
    },
    {
      "q": "Does a 911 dispatch automatically establish Medicare transport coverage?",
      "a": [
        "Yes",
        "No",
        "Only if an ALS crew arrives"
      ],
      "correct": 1,
      "why": "Coverage has multiple conditions.",
      "lane": "billing"
    },
    {
      "q": "What can qualify for ALS1 under Medicare when other coverage conditions are met?",
      "a": [
        "Any paramedic presence",
        "Qualifying ALS assessment or medically necessary ALS intervention",
        "Any oxygen use"
      ],
      "correct": 1,
      "why": "Refer to Chapter 10 §30.1.1 for definitions.",
      "lane": "billing"
    },
    {
      "q": "How should ALS2 be determined?",
      "a": [
        "By the number of all drugs regardless of route",
        "By patient age",
        "By current qualifying procedures or medication administration criteria"
      ],
      "correct": 2,
      "why": "Use current payer specifications; not all routes or fluids qualify.",
      "lane": "billing"
    },
    {
      "q": "What does a physician certification establish by itself?",
      "a": [
        "Automatic ambulance coverage",
        "A supporting document, not a substitute for medical necessity evidence",
        "Guaranteed ALS2"
      ],
      "correct": 1,
      "why": "Clinical evidence and other coverage requirements are needed.",
      "lane": "billing"
    },
    {
      "q": "What should an origin/destination discrepancy trigger?",
      "a": [
        "Clarification using authorized records",
        "Choosing the longer trip",
        "Ignoring mileage"
      ],
      "correct": 0,
      "why": "The actual trip must be accurately documented.",
      "lane": "billing"
    },
    {
      "q": "What is the best approach to a farther destination?",
      "a": [
        "Assume every extra mile is covered",
        "Remove the destination",
        "Document the actual reason and refer coverage to billing"
      ],
      "correct": 2,
      "why": "Clinical appropriateness and payment rules are distinct.",
      "lane": "billing"
    },
    {
      "q": "Which is adequate refusal evidence?",
      "a": [
        "Signature alone",
        "Documented capacity, risks, alternatives, disposition and applicable requirements",
        "The phrase 'patient refused'"
      ],
      "correct": 1,
      "why": "A complete refusal discussion is important.",
      "lane": "clinical"
    },
    {
      "q": "If the author cannot recall a missing finding, what is appropriate?",
      "a": [
        "Record normal",
        "Copy a prior report",
        "Follow agency policy; do not invent it"
      ],
      "correct": 2,
      "why": "Never fill a gap with an assumption.",
      "lane": "clinical"
    },
    {
      "q": "What is appropriate for actual patient records?",
      "a": [
        "Agency-approved systems only",
        "Paste in any public course",
        "Send to personal email for convenience"
      ],
      "correct": 0,
      "why": "Protect patient data.",
      "lane": "clinical"
    },
    {
      "q": "A narrative conflicts with an intervention log. Next action?",
      "a": [
        "Pick whichever supports higher billing",
        "Request factual reconciliation",
        "Delete the original log"
      ],
      "correct": 1,
      "why": "Use authorized correction and escalation pathways.",
      "lane": "clinical"
    },
    {
      "q": "How should an amendment be made?",
      "a": [
        "Keep audit trail, attribution and timing",
        "Backdate it",
        "Overwrite original entry without trace"
      ],
      "correct": 0,
      "why": "Transparent corrections protect record integrity.",
      "lane": "clinical"
    },
    {
      "q": "A possible serious medication error appears in a report. What next?",
      "a": [
        "Wait until monthly scorecard",
        "Treat it as grammar",
        "Escalate through clinical safety process"
      ],
      "correct": 2,
      "why": "Safety concerns need designated review.",
      "lane": "clinical"
    },
    {
      "q": "What is a useful QA measure?",
      "a": [
        "Number of reports criticized",
        "Documented reassessment rate among defined eligible cases",
        "Percentage of highest-paying claims"
      ],
      "correct": 1,
      "why": "Define the population and measure improvement.",
      "lane": "clinical"
    },
    {
      "q": "Which rule should a Colorado agency use for clinical review?",
      "a": [
        "Its currently adopted medical director protocols and policy",
        "Any online protocol regardless of adoption",
        "Billing codes only"
      ],
      "correct": 0,
      "why": "Local adoption and policy matter.",
      "lane": "clinical"
    },
    {
      "q": "A chart passes the internal training rubric. What does that mean?",
      "a": [
        "Payment and legal compliance guaranteed",
        "The provider earns external certification",
        "The exercise criteria were met; real reviews still require applicable rules"
      ],
      "correct": 2,
      "why": "Training completion does not guarantee coverage or credentialing.",
      "lane": "clinical"
    },
    {
      "q": "An ambulance responds emergently but transports without warning devices. What evidence determines the response category?",
      "a": [
        "Dispatch context and actual response under policy",
        "Transport siren use alone",
        "The patient's age"
      ],
      "correct": 0,
      "why": "Review the actual emergency response criteria, not warning-device use alone.",
      "lane": "billing"
    },
    {
      "q": "Which is the correct Medicare ALS2 medication principle?",
      "a": [
        "Every oral and IV medication counts",
        "Check separate qualifying IV push/bolus or infusion administrations, excluding crystalloid, or a listed procedure",
        "A single IV fluid bag proves ALS2"
      ],
      "correct": 1,
      "why": "CMS Chapter 10 §30.1.1 specifies the applicable medication or procedure criteria.",
      "lane": "billing"
    },
    {
      "q": "An ALS assessment may qualify for ALS1 in an appropriate emergency response even if no ALS intervention occurs. What else is needed?",
      "a": [
        "Nothing",
        "A higher proposed charge",
        "Medical necessity of transport and other coverage conditions"
      ],
      "correct": 2,
      "why": "Coverage criteria still apply; confirm dispatch and assessment qualification.",
      "lane": "billing"
    },
    {
      "q": "Which proof best supports loaded mileage?",
      "a": [
        "Actual pickup-to-destination miles verified from authorized records",
        "Station-to-station mileage",
        "An estimated round trip"
      ],
      "correct": 0,
      "why": "Loaded mileage is the relevant trip distance; check payer rules.",
      "lane": "billing"
    },
    {
      "q": "Under the Medicare origin/destination examples, what does RH represent?",
      "a": [
        "Hospital to home",
        "Residence to hospital",
        "Two hospital transfers"
      ],
      "correct": 1,
      "why": "R and H represent residence and hospital respectively; check actual endpoints.",
      "lane": "billing"
    },
    {
      "q": "A nonemergency ground transfer has a signed certification but no clinical transport rationale. What next?",
      "a": [
        "Approve automatically",
        "Remove the certification",
        "Request factual evidence and hold for billing review"
      ],
      "correct": 2,
      "why": "Certification alone does not prove medical necessity.",
      "lane": "billing"
    },
    {
      "q": "What is the best use of a proposed code entered by crew?",
      "a": [
        "Treat it as a proposal to validate against documented services and payer policy",
        "Assume it is a final claim",
        "Ignore clinical documentation"
      ],
      "correct": 0,
      "why": "The coding reviewer validates the claim.",
      "lane": "billing"
    },
    {
      "q": "A Medicare transfer involves critical care beyond ordinary paramedic scope. What should the captain do?",
      "a": [
        "Automatically select a code",
        "Refer the actual level of care, interfacility context and qualifying criteria to billing",
        "Infer specialty care from hospital name"
      ],
      "correct": 1,
      "why": "Specialty care transport has specific coverage and scope criteria.",
      "lane": "billing"
    },
    {
      "q": "How should claims differing by payer be reviewed?",
      "a": [
        "Use identical Medicare criteria for all plans",
        "Let crew determine payment",
        "Verify the actual payer's coverage and documentation requirements"
      ],
      "correct": 2,
      "why": "Payer-specific policies matter.",
      "lane": "billing"
    },
    {
      "q": "Which is an appropriate denial-prevention method?",
      "a": [
        "Find insufficient evidence before submission and request factual clarification",
        "Add billing phrases unrelated to care",
        "Guarantee coverage when a supervisor signs"
      ],
      "correct": 0,
      "why": "Improve accurate documentation, not claim inflation.",
      "lane": "billing"
    },
    {
      "q": "An ALS intercept occurred and BLS transported. What should be verified?",
      "a": [
        "Only the ALS provider's certification",
        "Actual ALS services, transporting entity and applicable joint-response arrangements",
        "Assume both can submit full transport claims"
      ],
      "correct": 1,
      "why": "Joint response payment rules are specific.",
      "lane": "billing"
    },
    {
      "q": "A charge is proposed for a nontransport encounter. What is appropriate?",
      "a": [
        "Use an ordinary transport code",
        "Charge the same as a completed trip",
        "Check applicable nontransport payer and agency policy rather than assuming ordinary transport coverage"
      ],
      "correct": 2,
      "why": "Do not assume a nontransport meets transportation coverage.",
      "lane": "billing"
    },
    {
      "q": "What is the best billing action when the proposed level exceeds evidence?",
      "a": [
        "Hold the claim for qualified coding review",
        "Add an unsupported intervention",
        "Delete the intervention record"
      ],
      "correct": 0,
      "why": "Keep the record truthful; verify coverage and coding.",
      "lane": "billing"
    },
    {
      "q": "Which record best tests chronological accuracy?",
      "a": [
        "One summary phrase only",
        "Dispatch, assessment, interventions, reassessment and handoff in timestamp order",
        "A claim form only"
      ],
      "correct": 1,
      "why": "Compare the timeline across sources.",
      "lane": "clinical"
    },
    {
      "q": "A pediatric weight-based medication lacks a weight or estimation basis. Which disposition is best?",
      "a": [
        "Assume typical weight",
        "Approve because medication was given",
        "Request verified dosing basis and route a possible safety concern through clinical QA"
      ],
      "correct": 2,
      "why": "Do not infer patient weight.",
      "lane": "clinical"
    },
    {
      "q": "A patient appears intoxicated. Which finding is defensible?",
      "a": [
        "Capacity must be assessed and documented according to agency policy",
        "Intoxication automatically removes capacity",
        "A signature guarantees capacity"
      ],
      "correct": 0,
      "why": "Capacity is a clinical determination, not determined by a label alone.",
      "lane": "clinical"
    },
    {
      "q": "Which feedback is most actionable?",
      "a": [
        "Bad chart",
        "Initial vitals appear, but no post-treatment reassessment is recorded; verify and clarify actual findings",
        "Write that the patient's vitals were normal"
      ],
      "correct": 1,
      "why": "Name the evidence, gap and neutral action.",
      "lane": "clinical"
    },
    {
      "q": "Two reviewers disagree on routine chart deficiencies. What should a captain do?",
      "a": [
        "Always use the stricter reviewer",
        "Change all criteria monthly",
        "Calibrate judgments using shared cases and approved definitions"
      ],
      "correct": 2,
      "why": "Consistent reviewers improve reliability.",
      "lane": "clinical"
    },
    {
      "q": "Which evaluation should be escalated immediately?",
      "a": [
        "Possible serious patient safety concern",
        "Spelling error without clinical meaning",
        "A heading in the wrong style"
      ],
      "correct": 0,
      "why": "Use the appropriate clinical safety pathway.",
      "lane": "clinical"
    },
    {
      "q": "A provider says a blank field was not assessed. What should the correction say?",
      "a": [
        "Normal",
        "Not assessed, with actual reason if known and applicable",
        "A fabricated numeric reading"
      ],
      "correct": 1,
      "why": "Preserve accurate factual distinctions.",
      "lane": "clinical"
    }
  ]
};
if(typeof module==='object'&&module.exports)module.exports=PCR_ACADEMY_DATA;
