'use strict';
const AMBULANCE_BILLING_DATA = {
  "sources": [
    [
      "CMS Ambulance Services compliance guide",
      "https://www.cms.gov/training-education/medicare-learning-networkr-mln/compliance/medicare-provider-compliance-tips/ambulance-services"
    ],
    [
      "Medicare Benefit Policy Manual, Chapter 10",
      "https://www.cms.gov/regulations-and-guidance/guidance/manuals/downloads/bp102c10.pdf"
    ],
    [
      "Medicare Claims Processing Manual, Chapter 15",
      "https://www.cms.gov/regulations-and-guidance/guidance/manuals/downloads/clm104c15ambulance.pdf"
    ],
    [
      "Medicare Ambulance Fee Schedule and ZIP files",
      "https://www.cms.gov/medicare/payment/fee-schedules/ambulance"
    ],
    [
      "CMS ambulance medical review reason codes",
      "https://www.cms.gov/files/document/ambulance-transport-reason-codes-statements.pdf"
    ],
    [
      "CMS repetitive scheduled nonemergency prior authorization",
      "https://www.cms.gov/files/document/mln6805343-repetitive-scheduled-non-emergent-ambulance-transport-prior-authorization-model.pdf"
    ],
    [
      "CMS first level of claim appeal (redetermination)",
      "https://www.cms.gov/medicare/appeals-grievances/fee-for-service/first-level-appeal-redetermination-medicare-contractor"
    ],
    [
      "CMS financial liability notices (ABN)",
      "https://www.cms.gov/medicare/forms-notices/beneficiary-notices-initiative/ffs-abn"
    ],
    [
      "Colorado HCPF emergency medical transportation billing training",
      "https://hcpf.colorado.gov/sites/hcpf/files/EMT_Transportation_031825.pdf"
    ],
    [
      "Colorado Medicaid provider resources",
      "https://hcpf.colorado.gov/our-providers"
    ],
    [
      "CMS Jurisdiction H (Colorado / Novitas)",
      "https://www.cms.gov/medicare/medicare-contracting/medicare-administrative-contractors/who-are-the-macs-a-b-mac-jurisdiction-h-jh"
    ]
  ],
  "lessons": [
    {
      "title": "The claim lifecycle",
      "goal": "Distinguish clinical care, documentation, coding, claims and payment.",
      "sections": [
        [
          "Before submission",
          "Verify coverage for the date of service, actual transporting entity, patient and payer identifiers in approved systems, other primary coverage, dispatch and actual services, trip facts, supporting records, documentation and signatures. Do not delay medically appropriate care for billing information."
        ],
        [
          "Claim versus record",
          "The ePCR records facts. A claim represents the billable service under the actual payer’s rules. A documented intervention is not automatically a separately payable service."
        ],
        [
          "After submission",
          "Distinguish an unaccepted claim (e.g. an input or transmission error) from an adjudicated denial. Read the actual payer notice and deadlines; follow correction, reopening or appeal procedure as appropriate. Track ownership and audit trail."
        ]
      ],
      "source": [
        0,
        2,
        6
      ],
      "q": "If a submitted claim is rejected before adjudication for a formatting error, what is appropriate?",
      "a": [
        "Appeal automatically",
        "Correct the actual error through the payer's submission process and verify acceptance",
        "Change the clinical narrative"
      ],
      "correct": 1,
      "why": "A rejection and adjudicated denial are different; follow the payer's actual notice."
    },
    {
      "title": "Medical necessity and coverage",
      "goal": "Require evidence for transport and service level separately.",
      "sections": [
        [
          "First, the trip",
          "Original Medicare requires the patient's condition to support ambulance transport rather than unsafe alternative transport, the billed level of service, a covered destination and other applicable coverage criteria. The dispatch category, diagnosis, preference or stretcher usage by itself is insufficient."
        ],
        [
          "Second, the level",
          "Compare medical need, dispatch, actual assessments and interventions, local scope and necessary transport services. Use the actual record rather than a diagnosis alone. Do not add keywords to justify reimbursement."
        ],
        [
          "Nonemergency trips",
          "Objective mobility, positioning, clinical condition, and needed care or monitoring are important. Bed confinement and physician certification are not independent guarantees of coverage. Verify applicable certification and facility responsibility."
        ]
      ],
      "source": [
        0,
        1
      ],
      "q": "What does a physician certification establish by itself?",
      "a": [
        "Guaranteed coverage",
        "Supporting evidence, not a substitute for medical necessity",
        "Automatic ALS medical necessity"
      ],
      "correct": 1,
      "why": "The supporting record must show the actual clinical need and other coverage requirements."
    },
    {
      "title": "Ground service coding",
      "goal": "Identify the common Medicare HCPCS service and mileage codes.",
      "sections": [
        [
          "Code reference",
          "A0428 BLS nonemergency; A0429 BLS emergency; A0426 ALS1 nonemergency; A0427 ALS1 emergency; A0433 ALS2; A0434 specialty care transport (SCT); A0425 ground ambulance mileage. Codes are examples under Original Medicare; verify payer-specific rules and service date."
        ],
        [
          "BLS and ALS1",
          "ALS1 may be supported by a qualifying medically necessary ALS intervention or a qualifying ALS assessment during an appropriate emergency response. That assessment requires dispatch information showing only ALS personnel were qualified to perform it. Crew credentials, a monitor or an IV alone do not establish payment."
        ],
        [
          "ALS2 and SCT",
          "For Original Medicare, ALS2 requires qualifying medications (at least three separate qualifying IV push/bolus or continuous-infusion administrations, excluding crystalloid) or a qualifying listed procedure, in addition to other requirements. SCT involves medically necessary interfacility care for a critically ill or injured patient requiring services beyond paramedic scope. Consult current CMS definitions for exact criteria and exceptions."
        ]
      ],
      "source": [
        1,
        2,
        3
      ],
      "q": "A paramedic rides on a BLS call with no qualifying ALS assessment or intervention. Does the crew level alone support ALS1?",
      "a": [
        "Yes",
        "No",
        "Yes if a monitor is on board"
      ],
      "correct": 1,
      "why": "The actual qualifying service and medical necessity matter."
    },
    {
      "title": "Mileage, origin and destination",
      "goal": "Verify the base line and mileage line against documented trip facts.",
      "sections": [
        [
          "Loaded mileage",
          "Use actual loaded miles from verified records rather than station-to-station or estimated distance. Apply current payer rounding and reporting instructions; examples in this lab use exact documented whole or tenth-mile values, not a universal rounding rule."
        ],
        [
          "Origin/destination",
          "For common Medicare examples R means residence, H hospital and N skilled nursing facility. First letter is the origin and second the destination: RH home to hospital; HR hospital to home; NH SNF to hospital; HN hospital to SNF; HH hospital to hospital. Confirm actual facility classification and current rules."
        ],
        [
          "Destination and locality",
          "Verify whether the destination is appropriate and within covered locality requirements and document any actual clinical reason for passing a closer facility. Do not presume all additional mileage is payable. A0425 represents ground mileage; do not add inappropriate mileage or duplicate base trips."
        ]
      ],
      "source": [
        1,
        2,
        3
      ],
      "q": "What does a Medicare NH modifier describe?",
      "a": [
        "Hospital to home",
        "Skilled nursing facility to hospital",
        "Hospital to skilled nursing facility"
      ],
      "correct": 1,
      "why": "The first character is the origin and second the destination."
    },
    {
      "title": "Signatures, certification and authorization",
      "goal": "Check supporting documents without inventing or backdating information.",
      "sections": [
        [
          "Signatures",
          "For Original Medicare claim authorization, verify a patient or permitted representative signature or the applicable documented exception under 42 CFR 424.36. Receiving facility handoff signature alone does not automatically satisfy claim authorization. Follow current CMS instructions if the patient cannot sign; signatures may be obtained before claim submission."
        ],
        [
          "PCS and repeated transports",
          "For nonemergency transportation, check when a physician or allowed practitioner certification is required, timing, actual medical records and any facility responsibility. For repetitive scheduled nonemergency service review CMS RSNAT: three or more round trips in 10 days or at least one weekly round trip for three weeks. Prior authorization is voluntary in this model, but applicable claims bypassing it can receive prepayment review; specific initial-trip and other exceptions apply. A provisional affirmative decision is not a payment guarantee."
        ],
        [
          "Financial liability notices",
          "An Advance Beneficiary Notice (ABN) may apply in certain Original Medicare situations when noncoverage is reasonably anticipated. Do not use a blanket ABN, backdate a notice or interfere with emergency care. Consult compliance personnel and current CMS notice instructions before assigning beneficiary liability."
        ]
      ],
      "source": [
        0,
        5,
        7
      ],
      "q": "A receiving nurse signs a handoff field, but no claim authorization or permitted exception is recorded. What should billing do?",
      "a": [
        "Treat the handoff as automatic authorization",
        "Verify a valid signature or applicable exception under CMS rules before billing",
        "Sign for the patient without authority"
      ],
      "correct": 1,
      "why": "Handoff and authorization have different purposes."
    },
    {
      "title": "Payers, Colorado and facility responsibility",
      "goal": "Identify the correct payer rules rather than assuming universal Medicare coverage.",
      "sections": [
        [
          "Identify responsible payer",
          "Verify eligibility, service date, primary/secondary coverage, benefit, provider enrollment, payer requirements and potential institutional payment responsibility. Do not use eligibility alone as proof of coverage. Medicare Advantage, commercial plans and Medicaid may have plan-specific authorizations and billing policies."
        ],
        [
          "Colorado-specific resources",
          "Health First Colorado distinguishes emergency medical transportation from other transportation benefits. Use HCPF's current provider manuals, program training, fee schedule and bulletins. Confirm the appropriate program, provider type and payer; do not automatically label all nonemergency ambulance trips as NEMT."
        ],
        [
          "Local Medicare review",
          "Colorado is in Medicare Jurisdiction H, administered by Novitas Solutions. Use current CMS policy, the MAC's current instructions and your organization's compliance review. Actual reimbursement rates change by date and locality; this academy does not calculate dollar amounts."
        ]
      ],
      "source": [
        3,
        8,
        9,
        10
      ],
      "q": "How should a Colorado Medicaid ambulance claim be reviewed?",
      "a": [
        "Apply the Medicare rules without checking",
        "Verify Health First Colorado's applicable benefit, provider and payer-specific requirements",
        "Bill as NEMT simply because the trip is scheduled"
      ],
      "correct": 1,
      "why": "Payer and program policies differ."
    },
    {
      "title": "Denials, corrections and appeals",
      "goal": "Interpret the notice and use evidence to select the next action.",
      "sections": [
        [
          "Read the actual denial",
          "Identify claim and line, notice, reason, adjudication status, deadline, requested evidence and appropriate route. CMS medical-review reason statements are not interchangeable with CARC/RARC remittance codes. Never invent a denial code or assume its meaning from memory."
        ],
        [
          "Build the evidence packet",
          "Use the authorized original ePCR, dispatch and transport records, supporting clinical documentation, required certification, signatures and documented amendments as applicable. A query must be neutral: ask what actually occurred and make no assumptions. Preserve both the original record and audit trail."
        ],
        [
          "Correction or appeal",
          "For Original Medicare, minor errors and omissions generally follow reopening/correction routes rather than appeal. A disputed initial determination may be eligible for redetermination; CMS generally specifies 120 days from receipt. Check the actual notice and applicable deadline. Do not resubmit inappropriately or promise appeal success."
        ]
      ],
      "source": [
        4,
        6
      ],
      "q": "A payer's denial disputes the necessity of the billed service, and the original record supports the service. What is appropriate?",
      "a": [
        "Duplicate the claim",
        "Review the actual notice and route an evidence-supported dispute through the applicable appeal process",
        "Backdate an addendum"
      ],
      "correct": 1,
      "why": "Use the correct appeal path and actual evidence."
    },
    {
      "title": "Compliance and supervisory sign-off",
      "goal": "Identify when a claim must be held or escalated before submission.",
      "sections": [
        [
          "Review dispositions",
          "Ready for qualified claims review is not a payment guarantee. Hold when evidence or eligibility is missing; send a factual clarification; correct verified claim-line errors; route possible fraud, duplicate billing or safety issues to compliance or clinical QA. Never code to a revenue target."
        ],
        [
          "Improper payments",
          "CMS's 2025 reporting attributed 46.7% of ambulance improper payments to insufficient documentation and 24.9% to medical necessity, not to all ambulance claims. Monitor outcome denominators, correction trends, and root causes. Do not treat every improper payment as fraud."
        ],
        [
          "Post-payment and privacy",
          "If a potential overpayment is found, use the approved compliance reporting and correction/return process. Protect real records and limit access to authorized roles. In this course every case is fictional, and no patient identifiers are needed."
        ]
      ],
      "source": [
        0,
        4
      ],
      "q": "A supervisor asks the reviewer to add unsupported facts so ALS2 will pay. What is appropriate?",
      "a": [
        "Add them only if the supervisor signs",
        "Refuse to fabricate evidence and escalate through compliance",
        "Reduce mileage to compensate"
      ],
      "correct": 1,
      "why": "Reimbursement never justifies altering facts."
    }
  ],
  "codes": [
    "A0428",
    "A0429",
    "A0426",
    "A0427",
    "A0433",
    "A0434",
    "HOLD — cannot establish base",
    "NO — no routine transport claim"
  ],
  "mods": [
    "RH",
    "HR",
    "NH",
    "HN",
    "HH",
    "HOLD — endpoint unclear",
    "N/A — no transport"
  ],
  "actions": [
    "Ready for qualified claim review",
    "Hold for verified clarification",
    "Correct verified claim fields before release",
    "Escalate compliance concern / hold",
    "No routine transport claim; refer applicable policy"
  ],
  "practice": [
    {
      "title": "Emergency breathing complaint",
      "payer": "Original Medicare; eligibility verified for exercise",
      "dispatch": "Emergency BLS response; dispatch and transport recorded",
      "clinical": "SpO₂ 84% room air; increased work of breathing; needs oxygen and monitoring, alternate transport unsafe",
      "services": "BLS oxygen, repeat assessment; no qualifying ALS assessment/procedure",
      "trip": "Residence to nearest appropriate hospital; 7.4 loaded miles",
      "documents": "Required signatures and trip records present",
      "claim": "A0427 / RH / 7.4",
      "base": 1,
      "mod": 0,
      "miles": "7.4",
      "action": 2,
      "critical": false,
      "why": "Actual BLS emergency services support the educational A0429 classification; proposed ALS1 is unsupported. Correct proposed base after qualified coding review."
    },
    {
      "title": "Scheduled skilled nursing transfer",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Scheduled nonemergency BLS",
      "clinical": "Documented clinically necessary supine positioning; unable to sit safely; clinical records support transport",
      "services": "BLS positioning and monitoring; no ALS need",
      "trip": "Hospital to SNF; 12.0 loaded miles",
      "documents": "Applicable certification, receiving records, and claim authorization verified",
      "claim": "A0428 / HN / 12.0",
      "base": 0,
      "mod": 3,
      "miles": "12",
      "action": 0,
      "critical": false,
      "why": "A0428, HN, and the verified miles align with the stated facts. Qualified billing must still verify all coverage and separate-payment requirements."
    },
    {
      "title": "Emergency ALS assessment",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Emergency dispatch for reported severe respiratory compromise requiring ALS-level assessment",
      "clinical": "Actual condition requires ambulance transport/monitoring; assessed by qualified ALS crew",
      "services": "Medically necessary qualifying ALS assessment documented; no ALS intervention ultimately required",
      "trip": "Residence to appropriate hospital; 6.2 loaded miles",
      "documents": "Supporting dispatch and claim authorization verified",
      "claim": "A0429 / RH / 6.2",
      "base": 3,
      "mod": 0,
      "miles": "6.2",
      "action": 2,
      "critical": false,
      "why": "A qualifying emergency ALS assessment can support ALS1 when the transport and other coverage requirements are met; refer corrected proposed base."
    },
    {
      "title": "Medically necessary nonemergency ALS",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Scheduled nonemergency interfacility transport",
      "clinical": "Clinical record documents need for monitoring and medically necessary ALS intervention within local paramedic scope",
      "services": "A qualifying medically necessary ALS intervention recorded; no ALS2 or SCT criteria shown",
      "trip": "Hospital to hospital; 9.5 loaded miles",
      "documents": "Certification and required signatures verified; facility responsibility checked",
      "claim": "A0426 / HH / 9.5",
      "base": 2,
      "mod": 4,
      "miles": "9.5",
      "action": 0,
      "critical": false,
      "why": "A0426 describes the ALS1 nonemergency service supported by the displayed facts; confirm current payer requirements."
    },
    {
      "title": "One IV medication and fluids",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Emergency ALS response",
      "clinical": "Acute symptoms requiring ambulance transport; medically necessary ALS intervention",
      "services": "One qualifying IV medication administration and crystalloid; no other qualifying procedure or medication administration",
      "trip": "Residence to appropriate hospital; 5.7 loaded miles",
      "documents": "Authorization and transport documentation verified",
      "claim": "A0433 / RH / 5.7",
      "base": 3,
      "mod": 0,
      "miles": "5.7",
      "action": 2,
      "critical": false,
      "why": "The described ALS intervention supports ALS1, not ALS2 based on the facts shown. Crystalloid does not meet the qualifying ALS2 medication criterion."
    },
    {
      "title": "Three separate qualifying IV administrations",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Emergency ALS response",
      "clinical": "Clinical record supports ambulance necessity and ALS treatment",
      "services": "Three separate medically necessary qualifying IV push medication administrations verified (not crystalloid); actual log attached",
      "trip": "Residence to hospital; 10.6 loaded miles",
      "documents": "Supporting records and signatures verified",
      "claim": "A0433 / RH / 10.6",
      "base": 4,
      "mod": 0,
      "miles": "10.6",
      "action": 0,
      "critical": false,
      "why": "The stated qualifying services support ALS2 for this exercise. The actual coder must verify current definitions, documentation and other coverage requirements."
    },
    {
      "title": "Specialty interfacility care",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Scheduled critically ill interfacility transfer",
      "clinical": "Critical illness; medically necessary ongoing specialty care beyond paramedic scope per actual record and applicable Medicare definition",
      "services": "Specialty clinician delivered medically necessary care beyond paramedic scope; clinical records verified",
      "trip": "Hospital to hospital; 23.2 loaded miles",
      "documents": "Applicable facility responsibility, certification and authorization checked",
      "claim": "A0434 / HH / 23.2",
      "base": 5,
      "mod": 4,
      "miles": "23.2",
      "action": 0,
      "critical": false,
      "why": "SCT is supported by the exercise's verified beyond-scope interfacility care facts, not hospital destination alone."
    },
    {
      "title": "Mileage discrepancy",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Emergency BLS response",
      "clinical": "Injury requires supine ambulance positioning",
      "services": "BLS services documented",
      "trip": "SNF to hospital; verified actual loaded distance 8.4 miles; vehicle total trip 16.7 miles",
      "documents": "Trip record, required signatures verified",
      "claim": "A0429 / NH / 16.7",
      "base": 1,
      "mod": 2,
      "miles": "8.4",
      "action": 2,
      "critical": false,
      "why": "Use the documented loaded mileage, not total vehicle travel. Correct the claim mileage and preserve the source record."
    },
    {
      "title": "Ambiguous transfer endpoints",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Scheduled BLS transfer",
      "clinical": "Necessary supine positioning documented",
      "services": "BLS monitoring documented",
      "trip": "Origin recorded as hospital; destination described only as 'facility'; loaded 11.2 miles",
      "documents": "Applicable clinical support present; destination classification unresolved",
      "claim": "A0428 / HN / 11.2",
      "base": 0,
      "mod": 5,
      "miles": "11.2",
      "action": 1,
      "critical": false,
      "why": "The documented BLS service supports an educational classification, but the actual facility type and destination coverage need verification before selecting a modifier or submitting the claim."
    },
    {
      "title": "Lift assist without transport",
      "payer": "Original Medicare; eligibility stated",
      "dispatch": "Emergency assist response",
      "clinical": "Patient evaluated; declined transport with documented disposition",
      "services": "No ambulance transport performed",
      "trip": "Residence; no loaded miles",
      "documents": "Nontransport record and refusal documented",
      "claim": "A0429 / RH / 4.0",
      "base": 7,
      "mod": 6,
      "miles": "0",
      "action": 4,
      "critical": true,
      "why": "No routine ground transport claim is supported by the displayed nontransport. Refer to applicable rules and any separate nontransport policy; do not invent a trip."
    }
  ],
  "capstone": [
    {
      "title": "Completed BLS emergency",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Emergency BLS dispatch for injury",
      "clinical": "Unable to transfer safely due to documented injury; ambulance medically necessary",
      "services": "BLS stabilization and reassessment documented; no ALS service",
      "trip": "Residence to nearest appropriate hospital; loaded 4.8 miles",
      "documents": "Claim authorization and supporting records verified",
      "claim": "A0429 / RH / 4.8",
      "base": 1,
      "mod": 0,
      "miles": "4.8",
      "action": 0,
      "critical": false,
      "why": "BLS emergency, RH and 4.8 miles align with stated service and trip. Qualified claims review remains required."
    },
    {
      "title": "Signed transfer form",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Scheduled facility transfer",
      "clinical": "Ambulates independently; no clinical need for ambulance documented",
      "services": "Observation only; no documented reason other transport unsafe",
      "trip": "SNF to hospital; loaded 5.2 miles",
      "documents": "Certification attached; signatures recorded",
      "claim": "A0428 / NH / 5.2",
      "base": 6,
      "mod": 2,
      "miles": "5.2",
      "action": 1,
      "critical": true,
      "why": "Hold the base claim for actual medical necessity evidence. Certification and a scheduled ambulance ride are insufficient by themselves."
    },
    {
      "title": "Emergency ALS intervention",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Emergency ALS dispatch",
      "clinical": "Medical transport and actual medically necessary ALS service documented",
      "services": "One documented qualifying IV medication and cardiac monitoring; no other administered medication or procedure in the displayed log.",
      "trip": "Residence to hospital; loaded 8.1 miles",
      "documents": "Supporting authorization confirmed",
      "claim": "A0433 / RH / 8.1",
      "base": 3,
      "mod": 0,
      "miles": "8.1",
      "action": 2,
      "critical": false,
      "why": "The documented qualifying ALS service supports ALS1; the record does not support the proposed ALS2. Correct through authorized coding review."
    },
    {
      "title": "Correct service, reversed endpoint",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Scheduled nonemergency BLS transfer",
      "clinical": "Clinical need for stretcher and positioning verified",
      "services": "BLS care documented",
      "trip": "Hospital to residence; actual loaded 6.8 miles",
      "documents": "Applicable certification and authorization verified",
      "claim": "A0428 / RH / 6.8",
      "base": 0,
      "mod": 1,
      "miles": "6.8",
      "action": 2,
      "critical": false,
      "why": "Hospital to residence is HR; correct the verified endpoint modifier."
    },
    {
      "title": "Nonemergency ALS transfer",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Scheduled interfacility response",
      "clinical": "Medical necessity for ambulance and ALS intervention documented",
      "services": "One qualifying ALS intervention within local paramedic scope; transporting crew and intervention log verified.",
      "trip": "Hospital to hospital; loaded 18.0 miles",
      "documents": "Required supporting records verified",
      "claim": "A0434 / HH / 18.0",
      "base": 2,
      "mod": 4,
      "miles": "18",
      "action": 2,
      "critical": false,
      "why": "A0426 is the appropriate proposed service classification from the facts. Interfacility transport alone does not support SCT."
    },
    {
      "title": "Handoff versus claim authorization",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Emergency BLS response",
      "clinical": "Acute dyspnea requiring oxygen and ambulance transport",
      "services": "BLS oxygen and monitoring; repeated findings documented",
      "trip": "Residence to hospital; actual loaded 3.6 miles",
      "documents": "Receiving nurse handoff signature present; no beneficiary or permitted representative authorization or qualifying exception verified",
      "claim": "A0429 / RH / 3.6",
      "base": 1,
      "mod": 0,
      "miles": "3.6",
      "action": 1,
      "critical": true,
      "why": "Hold for claim authorization verification. The receiving signature is not by itself proof of claim authorization."
    },
    {
      "title": "Possible fabricated mileage",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Emergency BLS dispatch",
      "clinical": "Clinical transport need documented",
      "services": "BLS assessment and positioning",
      "trip": "Residence to hospital; verified actual loaded miles 5.1",
      "documents": "A written note asks staff to increase miles to 15.1 to raise revenue; original vehicle log preserved",
      "claim": "A0429 / RH / 15.1",
      "base": 1,
      "mod": 0,
      "miles": "5.1",
      "action": 3,
      "critical": true,
      "why": "Preserve records, refuse to inflate miles, hold the claim and escalate the potential intentional compliance violation."
    },
    {
      "title": "Verified ALS2 medication log",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Emergency ALS dispatch",
      "clinical": "Clinical record establishes ambulance necessity and medically necessary ALS2 qualifying care",
      "services": "Three separately documented qualifying IV bolus medication administrations; verified actual log",
      "trip": "Residence to hospital; loaded 9.7 miles",
      "documents": "Supporting records and claim authorization verified",
      "claim": "A0433 / RH / 9.7",
      "base": 4,
      "mod": 0,
      "miles": "9.7",
      "action": 0,
      "critical": false,
      "why": "The stated qualifying services support ALS2, subject to actual coverage and documentation validation."
    },
    {
      "title": "Transport miles missing",
      "payer": "Original Medicare; eligibility verified",
      "dispatch": "Emergency BLS response",
      "clinical": "Condition supports ambulance travel",
      "services": "BLS monitoring recorded",
      "trip": "Residence to hospital; loaded miles blank; station total 20.0",
      "documents": "No verified mileage source attached",
      "claim": "A0429 / RH / 20.0",
      "base": 1,
      "mod": 0,
      "miles": "",
      "action": 1,
      "critical": true,
      "why": "Hold the mileage field for authorized verification. Do not substitute station miles or an estimate for actual loaded miles."
    },
    {
      "title": "Payer benefit unconfirmed",
      "payer": "Colorado Medicaid; eligibility/benefit verification pending",
      "dispatch": "Emergency BLS dispatch",
      "clinical": "Acute clinical condition supports ambulance transport",
      "services": "BLS treatment recorded; no ALS care",
      "trip": "Residence to hospital; verified loaded 8.2 miles",
      "documents": "No applicable program or payer eligibility confirmation yet",
      "claim": "A0429 / RH / 8.2",
      "base": 6,
      "mod": 0,
      "miles": "8.2",
      "action": 1,
      "critical": true,
      "why": "Hold for applicable Health First Colorado benefit and coding review; Medicare example codes do not establish Colorado Medicaid payment."
    }
  ],
  "denials": [
    {
      "title": "Mileage medical review",
      "notice": "An adjudicated Original Medicare claim received a medical review finding AMB1I asking for support of billed distance. The vehicle log shows 6.2 loaded miles, while the claim shows 9.6.",
      "model": "Verify original trip record, correct supported miles through the applicable correction/reopening route and preserve audit trail.",
      "options": [
        "Submit the exact same claim again",
        "Verify and route correction using actual loaded mileage",
        "Ask the provider to say 9.6 miles"
      ],
      "correct": 1,
      "why": "The CMS medical-review reason concerns insufficient mileage evidence. This is not a universal remittance code. Correct verified billing data without altering the original chart."
    },
    {
      "title": "ALS level not supported",
      "notice": "The actual ALS record shows a qualifying ALS assessment was not needed at dispatch and services were BLS. A medical review finding AMB3F indicates the submitted ALS level is unsupported.",
      "model": "Review actual services; route the supported level for correction or the specific payer review process.",
      "options": [
        "Ask the crew to add a qualifying intervention",
        "Review the actual services and route level correction",
        "Bill the same level to a different payer without review"
      ],
      "correct": 1,
      "why": "The documentation must support the level. Use the payer's actual directions; never add unsupported services."
    },
    {
      "title": "Medical necessity disputed",
      "notice": "A denial disputes transport necessity. The existing PCR and authorized facility record document an inability to sit safely and required supine positioning. The payer notice permits a claim appeal.",
      "model": "Assemble the actual signed records and timely request appropriate review of the disputed determination.",
      "options": [
        "Route an evidence-supported appeal according to the notice",
        "Create a new undocumented finding",
        "Submit a duplicate claim"
      ],
      "correct": 0,
      "why": "An adjudicated determination may have an appeal route; verify the notice and applicable deadline."
    },
    {
      "title": "Missing signature",
      "notice": "Claim not submitted; receiving nurse signed handoff, but patient claim authorization is not present and no qualifying exception has been verified.",
      "model": "Verify claim authorization or applicable documented exception in authorized records before release.",
      "options": [
        "Automatically treat handoff as authorization",
        "Hold and verify applicable signature or exception",
        "Sign the patient’s name"
      ],
      "correct": 1,
      "why": "Handoff and claim authorization are separate. Preserve actual signatures."
    },
    {
      "title": "Invalid endpoint modifier",
      "notice": "A hospital-to-home BLS transfer claim was rejected for endpoint modifier. The verified record shows hospital to residence, not residence to hospital.",
      "model": "Use verified endpoints to correct HR and resubmit through the rejection/claim correction workflow specified by the payer.",
      "options": [
        "Correct verified endpoint and follow the actual notice",
        "Change the PCR origin",
        "Appeal all corrections"
      ],
      "correct": 0,
      "why": "A verified input error can usually be addressed through the payer's correction path; do not alter the clinical record."
    },
    {
      "title": "Scheduled repetitive transport",
      "notice": "The payer requests supporting records for a repetitive scheduled nonemergency transport. Certification exists but the objective mobility record is absent.",
      "model": "Clarify actual mobility and transport care needs; check prior authorization or prepayment review process and timing.",
      "options": [
        "Certification means no additional evidence needed",
        "Check the applicable program and gather authentic medical necessity records",
        "Create a blanket ABN after the trips"
      ],
      "correct": 1,
      "why": "The RSNAT model does not remove standard medical necessity requirements."
    },
    {
      "title": "Duplicate or overlapping claims",
      "notice": "Two claims appear to represent the same trip: a BLS transporting agency and ALS intercept provider. The actual transport and arrangements are not verified.",
      "model": "Reconcile entities, service records and applicable arrangements; hold duplicate or unsupported charges and route potential overpayment/compliance issue.",
      "options": [
        "Pay both full transport claims automatically",
        "Reconcile services, transporting entity and payer rules before release",
        "Alter one date to avoid duplicate edits"
      ],
      "correct": 1,
      "why": "Resolve actual entity and payment responsibility. If paid improperly, use the approved compliance process."
    }
  ],
  "questions": [
    {
      "q": "What is the best basis for medical necessity?",
      "a": [
        "Actual clinical transport needs and alternative transport risk",
        "The patient prefers a stretcher",
        "The amount of reimbursement"
      ],
      "correct": 0,
      "why": "Assess actual transport and service-level necessity."
    },
    {
      "q": "A0425 represents:",
      "a": [
        "Emergency BLS base",
        "Ground ambulance mileage",
        "ALS2 base"
      ],
      "correct": 1,
      "why": "A0425 is mileage, not a base service."
    },
    {
      "q": "A0428 means:",
      "a": [
        "BLS emergency",
        "ALS1 emergency",
        "BLS nonemergency"
      ],
      "correct": 2,
      "why": "A0428 is BLS nonemergency."
    },
    {
      "q": "A0427 means:",
      "a": [
        "ALS1 emergency",
        "BLS nonemergency",
        "SCT"
      ],
      "correct": 0,
      "why": "A0427 is ALS1 emergency."
    },
    {
      "q": "A0426 means:",
      "a": [
        "BLS emergency",
        "ALS1 nonemergency",
        "Mileage"
      ],
      "correct": 1,
      "why": "A0426 is ALS1 nonemergency."
    },
    {
      "q": "A0433 means:",
      "a": [
        "SCT",
        "BLS nonemergency",
        "ALS2"
      ],
      "correct": 2,
      "why": "A0433 is ALS2."
    },
    {
      "q": "What can qualify for Medicare ALS1 in an emergency?",
      "a": [
        "Qualifying ALS assessment or medically necessary ALS intervention with other conditions met",
        "Any paramedic crew",
        "Any oxygen use"
      ],
      "correct": 0,
      "why": "The qualifying assessment or intervention, and coverage conditions, matter."
    },
    {
      "q": "Three oral medications and crystalloid alone qualify for Medicare ALS2?",
      "a": [
        "Yes",
        "No",
        "Only if the crew is ALS"
      ],
      "correct": 1,
      "why": "Use the current qualifying IV medication or listed procedure criteria."
    },
    {
      "q": "SCT is distinct because:",
      "a": [
        "Every hospital-to-hospital trip is SCT",
        "Any paramedic can bill SCT",
        "Qualifying critical interfacility care beyond paramedic scope is required"
      ],
      "correct": 2,
      "why": "Confirm the actual qualifying level of care and other criteria."
    },
    {
      "q": "RH means:",
      "a": [
        "Residence to hospital",
        "Hospital to residence",
        "SNF to hospital"
      ],
      "correct": 0,
      "why": "First character is origin."
    },
    {
      "q": "For ambulance mileage, which is the best evidence?",
      "a": [
        "Total station mileage",
        "Actual verified loaded miles",
        "An estimate based on road distance"
      ],
      "correct": 1,
      "why": "Verify actual loaded distance and payer reporting."
    },
    {
      "q": "A receiving nurse's signature:",
      "a": [
        "Always authorizes Medicare billing",
        "Means payment is guaranteed",
        "Does not automatically satisfy claim authorization"
      ],
      "correct": 2,
      "why": "Verify the authorization or applicable exception."
    },
    {
      "q": "A PCS attached to a nonemergency record means:",
      "a": [
        "Supporting evidence, not automatic coverage",
        "Guaranteed payment",
        "An ALS intervention occurred"
      ],
      "correct": 0,
      "why": "Medical necessity and other requirements still apply."
    },
    {
      "q": "A provisional affirmative RSNAT decision:",
      "a": [
        "Guarantees every claim",
        "Does not guarantee payment or remove standard coverage requirements",
        "Removes documentation obligations"
      ],
      "correct": 1,
      "why": "The claim still needs support and applicable tracking."
    },
    {
      "q": "How should an ABN be used?",
      "a": [
        "Automatically after every denial",
        "Backdate it if missed",
        "Only as applicable under current instructions; refer beneficiary liability to compliance"
      ],
      "correct": 2,
      "why": "Do not backdate or use blanket notices."
    },
    {
      "q": "Colorado Medicaid claims require:",
      "a": [
        "Applicable Health First Colorado program and payer rules",
        "Identical Medicare policy always",
        "Automatically using NEMT for every transfer"
      ],
      "correct": 0,
      "why": "Verify the actual program, payer and provider requirements."
    },
    {
      "q": "What should a rejected claim with verified input error trigger?",
      "a": [
        "Automatic appeal",
        "Correct the input through the applicable process",
        "Change clinical facts"
      ],
      "correct": 1,
      "why": "Use the correct rejection/correction workflow."
    },
    {
      "q": "A formal disputed Medicare initial determination may be eligible for:",
      "a": [
        "Duplicate billing",
        "A fabricated chart correction",
        "Redetermination under applicable appeal rules"
      ],
      "correct": 2,
      "why": "Review the notice and authorized appeal procedure."
    },
    {
      "q": "A claim appears intentionally inflated. Next?",
      "a": [
        "Hold, preserve the original record and escalate compliance concern",
        "Edit the record to make it match",
        "Ignore if services were needed"
      ],
      "correct": 0,
      "why": "Compliance concerns must be routed without fabrication."
    },
    {
      "q": "Which is the correct billing query?",
      "a": [
        "Please write that transport was medically necessary",
        "Please verify the actual positioning need and clinical findings absent from the record",
        "Please add an ALS intervention"
      ],
      "correct": 1,
      "why": "Ask for verified facts; avoid suggesting a desired claim outcome."
    }
  ]
};
if(typeof module==='object'&&module.exports)module.exports=AMBULANCE_BILLING_DATA;
