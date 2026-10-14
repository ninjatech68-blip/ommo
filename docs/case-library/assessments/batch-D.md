# Batch D assessment: SFMC email, social/media and Germany C360 (internal)

Reviewer: senior case study analyst. Sources: `txt/<name>.txt` in the extracted folder (see `00-brief.md`). I opened originals where text was missing:
- **SM_Global_All.pptx.** The outcome numbers sit in SmartArt (`ppt/diagrams/data1.xml`, `data2.xml`), not in the txt. Recovered below.
- **SM_EUCAN_Omni.pptx and SM_Global_All_2.pptx.** I checked the images: they are ad creatives and a landing page, with no hidden outcome data.

**What "SM" and "SMSE" mean, from content:**
- **SM = Social Media** (paid social, often bundled with programmatic display). The footer in SM_Global_All reads "Social media case study |2023". Every SM file is paid social, social community or programmatic media. It is not "sales and marketing".
- **SMSE = Social Media + Search Engine.** SMSE_EU_All #1 is "integrated social media, search and programmatic campaigns" with paid-search metrics.

**Batch totals:** 17 files, 19 distinct cases. SMSE_EU_All has 2 cases. SFMC_Global_Email and SFMC_Global_Email_5 each hold 3 mini-cases, and they are the same content (assessed once as D2, with the 3 mini-cases noted). SM_USUK_All's two slides are one case.

Recommendations: **Use 4 · Consider 7 · Do Not Use 8**

Evidence-quality key: Strong = measured with a baseline and timeframe; Medium = measured but missing a baseline or a timeframe; Weak = claims, ranges or unclear attribution.

---

## D1. SFMC_Global_Email_6#1: Mid-year vendor transition (SFMC)

- **Title as written:** "Case Study – Eloqua Migration – Storage Solutions Provider" (slide 1 header) / "Case Study – Transitioning [Mid-Year] from Incumbent Vendor". **Flag:** the "Eloqua Migration – Storage Solutions Provider" header looks like a leftover from a template. The body describes an SFMC/Veeva life-science client.
- **Year:** 2022 (footer "Bayer|2022|").
- **Client (internal):** Bayer.
- **Anonymized descriptor:** "a global life-sciences company (healthcare and nutrition)". Do not keep "healthcare and nutrition" together with a year and a market. Prefer "a top-20 global pharma company".
- **Region:** global (not stated). **TA:** not stated.

**Challenge.** The client was leaving an incumbent vendor that "struggled to deliver quality campaigns consistently". The switch had to happen mid-year without hitting the campaign schedule. There was a "long queue of recurring journeys performing inaccurately" and a high cost of transition.

**What we did**
- Shadowed the existing journeys and automations, onboarded, took over build and QA from the client, and delivered campaigns (the "ACE / ACCELERATE / INNOVATE" model).
- Ran gap analysis with the client; investigated KPI inefficiencies; optimized existing journeys; ran a platform gap analysis.
- Automated Veeva suggestions from HCP actions via SFMC and the Verso suggestion engine.
- Scale: "200+ Emails | 20+ Non-BAU requests | 10+ Improvements implemented | 0 Post-deployment issues".

**Capability → offering:** **campaign-operations** (build/QA/release; transition), plus marketing-operations (intake quality, platform gap analysis) and omnichannel-activation (Veeva suggestions).

**Outcomes** (slide 1)
- "40% improvement in time to market achieved in just 3 months of on-boarding"
- "65% increase in intake quality"
- "100% post go live quality maintained … since transition"
- "optimized / fixed 8 already existing journeys"
- "0 Post-deployment issues"; 200+ emails
- **Evidence: Medium.** There is a timeframe (3 months) but no baseline or definition for "time to market" or "intake quality".

**Relevance: High.** It directly fills the known gap ("Campaign build/QA/release has thin evidence"). Vendor transition is also a common procurement and RFP worry.

**Distinctiveness / overlaps:** Unique in the batch and against case-studies.json. All 15 existing cases are commercial-outcome stories; none covers ops quality or transition.

**Story strength:** Strong. It has a clear before/after and a risk angle (switching vendors mid-year). Visuals: a 3-phase ACE → Accelerate → Innovate timeline; a KPI strip (40% / 65% / 0 issues / 200+ emails).

**Missing info:** how TTM and intake quality were measured (baseline); the period covered by "200+ emails"; markets; confirmation of the title error; client approval.

**Preliminary recommendation: USE.** It is the best campaign-operations proof in this batch. Fix the title, and state the KPIs as the client measured them.

**Website-gap signal:** confirms demand for a "vendor transition / onboarding" story on the Campaign Operations page. No transition proof exists today.

---

## D2. SFMC_Global_Email#1 (= SFMC_Global_Email_5#1): Consent, unsubscribe and message-fatigue management on SFMC

- **Titles:** "Case Study 1 : Continuous Innovation and Value Maximization" (2023, labelled "Generic") / "Case Study: Enabling Next Generation Marketing Maturity Readiness" (2022, labelled "Incyte").
- **Year:** © 2022 (_5) and © 2023 (generic re-issue).
- **Client (internal):** Incyte.
- **Descriptor:** "a global biopharma company in Europe".
- **Region:** EU implied by GDPR (HIPAA is also cited). **TA:** not stated.
- Contains 3 mini-cases:
  - (a) holistic consent management
  - (b) unsubscribe management
  - (c) HCP message fatigue

**Challenge.** Consent and opt-out were spread across platforms, and HCPs were getting message fatigue.

**What we did**
- API to automate the consent process; dedicated infrastructure for GDPR and HIPAA; double opt-in; validation engine.
- Preference-based opt-out, centrally managed on SFMC, synced across platforms, single-click opt-out.
- CRM–SFMC integration with a configurable "experience rules engine" and business-rule validation for HCP communications.

**Capability → offering:** **marketing-operations** (CRM/marketing automation, data, consent), plus lifecycle-optimization (fatigue rules, loosely).

**Outcomes** (single slide, both files)
- "$100,000+ year/country saved"
- "Real-time consent processing"
- "14% Higher marketing ROI"
- "28% increase in open rates"
- "30% reduction in unsubscribe rate"
- "9% Higher Conversion Rate"
- **Evidence: Weak–Medium.** No baseline, timeframe or number of countries. The "14% ROI" is not attributed to a specific mechanism. Unsubscribe management (b) has no metric.

**Relevance: High** for the Marketing Operations page. Consent and fatigue governance is a current, procurement-relevant topic.

**Overlaps**
- _5 and generic are identical. The generic re-issue strips the client name, so the same numbers may be circulating as "generic".
- Same client as the Incyte playbook (SFMC_EU_Email, other batch).
- The 9% conversion figure reappears in D3. "30% unsub reduction" and "28% open" differ from D3/D4. Check that the numbers were not reused across decks.
- No overlap with case-studies.json.

**Story strength:** Medium. It reads as three solutions with numbers rather than a narrative. Visual: a consent-flow diagram (capture → double opt-in → validation → sync across platforms).

**Missing info:** number of countries; baseline and period for 28% and 30%; how the $100K/country saving was calculated; what "marketing ROI" means here.

**Preliminary recommendation: CONSIDER.** It is valuable for Marketing Operations, but only once the baselines and the saving calculation are confirmed. Until then, use it as a capability proof point and keep it out of the headline metrics.

**Gap signal:** Marketing Operations proof currently relies on a CDP/profile case (oncology-co-commercialized-launch). A consent/governance case would round it out.

---

## D3. SFMC_Global_Email_3#1: Data-driven C360 with rep-triggered email and next best action

- **Title:** "Case Study 3: Data Driven C360 Experience Delivered".
- **Year:** © 2023.
- **Client (internal):** Amgen (label on slide).
- **Descriptor:** "a global biotech company".
- **Region / TA:** not stated. Probably the same program as D4 (Germany cardiology): both have Veeva notifications and Amgen as client.

**Challenge:** not stated. It implies connecting sales and marketing channels into one HCP experience.

**What we did**
- Data enablement and integration; lead scoring model; content personalization; intelligent journeys on SFMC; next best actions.
- **Worked flow:** rep sends a rep-triggered email (RTE) → HCP reads key messages on the website (tracked in GA 360) → rep gets a Veeva iRep notification → newsletter auto-triggers, with a reminder after 2 days if unopened → engagement score accumulates (+1, +0.6, +0.8, +0.8, +1 = 4.2) → once the goal of 3 key messages is met, the rep is notified to visit and brief key messages 4–5.

**Capability → offering:** **omnichannel-activation** (field coordination with the client's own field team), plus marketing-operations (data integration, scoring).

**Outcomes** (slide 1, "DELIVERED RESULTS")
- "25-30% HCP Engagement"
- "7-10% Increased Open Rates"
- "5-7% Unsubscribe Rate"
- "9% Conversion Rate"
- "5% More SQLs Tendered"
- **Evidence: Weak.** Ranges, no baseline or timeframe. "5-7% Unsubscribe Rate" is ambiguous: it could be a reduction or an absolute rate, and an absolute rate would be poor. The same ranges appear in D5 (a generic capability slide), which suggests stock numbers.

**Relevance: Medium–High.** The marketing-to-field orchestration mechanism is exactly the Omnichannel Activation pitch.

**Overlaps**
- D4 (same client; likely the same journeys).
- D5 (identical metric ranges).
- case-studies.json "oncology-co-commercialized-launch" (next best action adoption).

**Story strength:** The mechanism is strong; the proof is weak. Visual: an annotated journey timeline with score accrual and the rep-notification moments. It is one of the clearest field + digital diagrams in the library.

**Missing info:** market, TA, number of HCPs, period, baseline for each metric, definition of "HCP engagement".

**Preliminary recommendation: CONSIDER.** Use the journey as a "how it works" illustration on Omnichannel Activation, ideally merged into D4 as its mechanism. Do not publish the range metrics.

---

## D4. Germany Repatha C360 Case Study#1: Segment-wise HCP email journeys for a cardiology brand in Germany

- **Title:** "Omni-Channel HCP Experience – Cardiology Brand Case Study" (slide 2).
- **Year:** © 2023. Program ran Oct'21 to Oct'22 (slide 4).
- **Client (internal):** Amgen; brand Repatha (PCSK9i), per the file name.
- **Descriptor:** "a global biotech company's cardiovascular brand in a major EU market". Do not combine Germany + hyperlipidemia/PCSK9i + date; that pinpoints the brand.
- **Region:** Germany. **TA:** Cardiovascular (hyperlipidemia).

**Challenge.** "To raise front-of-mind awareness of Cardiology Brand among the Germany HCPs by driving segment-wise messaging" (slide 2).

**What we did**
- **Full model** (slides 2–3): Plan / Build / Execute / Measure.
  - Customer understanding, segmentation, key messages per segment, channel mix.
  - Campaign brief; build and configure the journey; tagging; business rules; channel integration.
  - Feasibility, waterfall count validation, seed-list tests, UAT, marketer sign-off.
  - Scheduling, post-go-live audit, advanced reports.
- **Team:** Brand Team ↔ Campaign Operations Manager ↔ Indegene Offshore Team.
- **Four waves** (slide 4), with features that grew wave by wave:
  - complex journeys, A/B testing, triggered sends, Einstein STO
  - branded vs unbranded content, HCP web journey, PDF downloads, preference centre
  - Veeva tasks (including instantaneous Veeva tasks), personalized content, video tracking, complex webpages
- **Scale:** 2,556–3,704 HCPs per wave; 3–4 segments; 4–6 touchpoints; 18–31 emails and 3–24 webpages per wave.

**Capability → offering:** **campaign-operations** (build/QA/release with a documented process), plus omnichannel-activation (Veeva tasks to the field) and omnichannel-strategy-orchestration (segmentation, messaging).

**Outcomes**
- **Slide 2, key facts:** "60K Send Outs"; "3.2% Click Rate"; "28% Open Rate"; "300+ Lead Generations"; "4.2K+ HCPs Interactions/Wave".
- **Slide 4, per wave:**

| Wave | HCPs | Send-outs | Open rate | Click rate | CTOR |
|---|---|---|---|---|---|
| A | 3,704 | 15,131 | 26% | 2.7% | 10.4% |
| B | 2,556 | 11,388 | 28% | 3.8% | 13.4% |
| C | 3,442 | 17,708 | 28% | 3.4% | 11.8% |
| D | 3,195 | 16,015 | 28% | 3.0% | 10.8% |

- The send-outs sum to 60,242, which is consistent with "60K".
- **Flag:** the slide labels waves "Wave 2, Wave 3, Wave 1 … Wave 4". Which date and stats belong to which wave is unclear in the text export. Confirm in the original.
- **Flag:** "4.2K+ HCP interactions/wave" exceeds the HCPs targeted in every wave. It is probably interactions, not unique HCPs. Clarify.
- **Evidence: Medium.** There is a timeframe and per-wave data, and open rate improves from 26% to 28%. There is no external benchmark or pre-program baseline, and "300+ leads" is not defined.

**Relevance: High.** It is real operational detail (process, waves, feature progression), recent enough (2021–22), and an EU market.

**Overlaps**
- Same program as **SFMC_EU_Email_2 / "Segment-wise HCP Engagement"** (another batch). Slide 2 is identical: same key facts plus segment personas (Holistic / Analyst / Conformist). Merge both into one case.
- Probably also the same client program as D3.
- case-studies.json has two cardiovascular cases (digital-first transition; LOE). Check they are not the same client and brand, to avoid two CV stories that look alike.

**Story strength:** Strong. It shows a program maturing over a year. Visuals: a 4-wave timeline with features added per wave and a KPI per wave; the 6-stage process swimlane (slide 3); the segment persona trio (from SFMC_EU_Email_2).

**Missing info:** lead definition; benchmark open and click rates for German HCP email; any downstream outcome (Rx, Veeva call uptake); correct wave mapping; client approval.

**Preliminary recommendation: USE.** Pair it with SFMC_EU_Email_2 and fold in D3's rep-trigger mechanism. Publish with anonymized geography ("a major EU market").

**Gap signal:** it supports campaign-operations, where build/QA/release evidence is thin. The slide 3 process steps (waterfall count validation, seed lists, UAT, sign-off, post-go-live audit) are publishable as method.

---

## D5. SFMC_Global_Email_2#1: SFMC platform capability ("Unlock Full Potential of SFMC")

- **Title:** "Case Study 2 : Unlock Full Potential Of SFMC Platform".
- **Year:** © 2023. **Client:** none ("Generic"). **Region / TA:** none.

**Challenge:** none stated. This is a capability map of the SFMC modules (Journey Builder, Email Studio, Mobile Studio, Social Studio, Einstein, AMPscript and others).

**What we did:** lists the features used; no program is described.

**Capability → offering:** marketing-operations (platform expertise).

**Outcomes:** "5-7% Subscription Rate"; "7-10% Better HCP Engagement through increased Open Rates"; "5% Unsubscribe Rate".
- **Evidence: Weak.** No client, baseline or timeframe. A "5% unsubscribe rate" reads as a negative unless it is a reduction. The ranges are the same as D3.

**Relevance: Low** as a case study; Medium as capability copy.

**Overlaps:** metrics duplicate D3.

**Story strength:** None. Visual: an SFMC module map (an asset only).

**Missing info:** the underlying client program.

**Preliminary recommendation: DO NOT USE** as a case. The module list could feed Marketing Operations capability copy, without the metrics. Note that Social Studio and Interaction Studio have since been retired or renamed by Salesforce, so the list is dated.

---

## D6. SFMC_Global_Email_7#1: Post-congress (EULAR) newsletter journey design

- **Title:** "EULAR Newsletter Journey Design" / "Lilly Korea: EULAR Newsletter Journey".
- **Year:** © 2023; go-live 7 Aug (2023 implied by the data extension "202307_eular_newsletter").
- **Client (internal):** Lilly Korea.
- **Descriptor:** "a global pharma company in South Korea" (do not pair with congress name + indications).
- **Region:** Korea. **TA:** rheumatology (RA, AxSpA, PsA).

**Challenge.** "To increase the reach of HCPs by sharing the event compilations" after the EULAR congress (slide 2).

**What we did**
- Designed a 3-indication newsletter series (1A/2A/3A).
- Resends to non-openers with a different subject line (1B/2B/3B), plus a consolidated reminder email (Email 4).
- **Timeline** (slide 4): creative handover → HTML development (Indegene SFMC team) → set-up and testing → client MLR on test email → journey creation and SIT → UAT → deployment and smoke test → go-live → out-of-the-box report.
- **Audience:** data extension "Counts : 33" HCPs.

**Capability → offering:** campaign-operations (release workflow). Only tangentially **event-operations**: it distributes congress content after the event, which is post-event follow-up. There is no event delivery (registration, platform, virtual sessions).

**Outcomes:** none. KPIs are listed (delivery, bounce, open, click, unsubscribe rates) but no results are shown.
- **Evidence: Weak/none.** It is a design document, not a case.
- **Flag:** the timeline lists "Journey creation and SIT 6th June to 14th June" before the creative handover on 10 July. Probably a typo.

**Relevance: Low.** The audience is tiny (33 HCPs), there are no results, and it does not prove EventOps capability. It only shows "post-event follow-up email".

**Overlaps:** identical to "Lilly EULAR Journey Design_v2" (a confirmed duplicate).

**Story strength:** Weak. The journey flowchart (resend logic) and RACI timeline are clean visuals, useful as an anonymized "how a release runs" illustration.

**Missing info:** results; whether Indegene also supported the congress itself (virtual booth, symposium, webinar).

**Preliminary recommendation: DO NOT USE** as a case study, and **do not present it as EventOps proof**. Optionally reuse the anonymized timeline or flow as a process graphic on Campaign Operations ("post-event follow-up journey").

**Gap signal:** EventOps still has no proof after this batch. The closest material is D10 (congress-geo-targeted paid social) and D11 (congress promotion inside a LinkedIn campaign). Neither covers event operations.

---

## D7. SM_US_All#1: Enterprise media planning and execution for a multi-brand dry-eye portfolio (US)

- **Title:** "Case Study 5: Enterprise Level Media Planning and Execution For US Based Leading Life-sciences Client".
- **Year:** © 2023.
- **Client (internal):** not named.
- **Descriptor:** "a leading pharma company with a multi-brand ophthalmology portfolio (US)".
- **Region:** US. **TA:** ophthalmology (dry eye).

**Challenge.** Launch "breakthrough products in the dry eye market with a target universe of 62k HCPs". Goals: drive awareness per brand, grow share among writers, activate non-writers and win competitor switches.

**What we did**
- Media planning and competitor benchmarking.
- Negotiated with 8 DMPs on data CPMs; selected one with a "99.2%" match ratio at a lower CPM.
- Ad copy and content (content is not owned; note it).
- Goal-setting, campaign set-up and simulation; execution and monitoring.
- NPI-level targeting on programmatic and social.

**Capability → offering:** **media-planning-operations**, which currently has no proof.

**Outcomes** (slide 1)
- "Achieved 99%+ of the match rate"
- "Average Programmatic CTR% – 0.36%"
- "Average Social CTR% - 1.02%"
- "Average Cost Per Click – $4.25"
- "Brand awareness and visibility across portfolio"; "Achieved individual brand goals and improved perception" (not quantified)
- **Evidence: Medium–Weak.** There is no timeframe, budget, benchmark or business outcome (writers, switches). The match rate is the most concrete figure.

**Relevance: High.** It is the only true planning + buying + operations case in the batch, it is US-based, and it is HCP/NPI-level.

**Overlaps**
- SMSE_EU_All #1 and SM_Global_All_2 (both use the DMP-negotiation narrative).
- case-studies.json "ophthalmology-co-promotion" (3 mature ophthalmology brands, $4.2M). It **may be the same client or portfolio.** Check before publishing both.

**Story strength:** Medium. "8 DMPs evaluated → 99.2% NPI match at a lower CPM" is a good procurement-friendly hook. Visuals: a 5-stage approach strip; a DMP comparison (8 vendors → 1, match rate vs CPM).

**Missing info:** period, spend, impressions and reach of the 62k universe, results against benchmark, any writer or NBRx impact, the CPM saving achieved.

**Preliminary recommendation: USE** as the first Media Planning & Operations proof. Lead with the DMP selection and NPI match. Ask the account team for reach, frequency and writer outcomes to make it stronger.

**Gap signal:** fills the stated Media Planning & Operations gap, with evidence.

---

## D8. SMSE_EU_All#1: Integrated social, search and programmatic ADHD awareness campaign (EU5)

- **Title:** "4. Case study: Delivered 70k patient engagements through Integrated campaigns".
- **Year:** not visible. **Client (internal):** not named.
- **Descriptor:** "a workplace mental-health treatment services provider" (this is not a pharma client).
- **Region:** EU5. **TA:** ADHD.

**Challenge.** Generate disease-state awareness of ADHD among patients and caregivers.

**What we did**
- Personas and behavioural mapping; audience sizing on social and search.
- DMP look-alike audiences and negotiation; precision targeting.
- Programmatic, search (text ads) and social over 6 months.

**Capability → offering:** media-planning-operations.

**Outcomes** (slide 1)
- "FB Engagement – 21K"; "Programmatic – 13K"; "Search engagement: 30k"
- Programmatic: CPC "$3.2 (CPM: $12)"; CTR "0.45% (Market standards: .2%)"
- Facebook: CTR "2.5% (Market standards: .85%)"; CPC "$1.01 (Market standards: $1.32)"
- Paid search: CPC "$1.1 (Market standard: $1.8)"; CTR "4.5% (Market standards: 1.5%)"
- **Evidence: Weak, with integrity flags:**
  1. 21K + 13K + 30K = 64K, not the 70K in the title.
  2. "FB 21K / Programmatic 13K" are **identical** to SM_Global_All_2 (a 2019 US copay case).
  3. The key insights mention "copay registrations" and "copay utilization", which do not fit an ADHD awareness campaign. The text appears copied from SM_Global_All_2.

**Relevance: Low–Medium.** The client is not a pharma/biotech company, and the data is doubtful.

**Overlaps:** SM_Global_All_2 (numbers and text reused).

**Story strength:** Weak once the flags are taken into account.

**Missing info:** source data for each channel; year; reconciliation with SM_Global_All_2.

**Preliminary recommendation: DO NOT USE** until the account team confirms the numbers are original.

---

## D9. SMSE_EU_All#2: Sickle cell disease awareness on Facebook and Instagram (Europe)

- **Title:** "5. Sickle cell anemia patients & caregiver campaigns in EU market: Facebook and Instagram".
- **Year:** not visible. **Client (internal):** not named ("a leading brand in Sickle cell anemia drug").
- **Descriptor:** "a rare haematology brand in Europe". Few products exist in this indication in Europe, so keep it vague.
- **Region:** Europe. **TA:** sickle cell disease.

**Challenge.** Raise SCD awareness among caregivers, patients and the general public.

**What we did**
- Research on SCD communities and organizations; ad copy from existing site content.
- Paid post promotion; persona mapping and patient journey.
- Patient and caregiver survey to form an SCD community.
- FB and IG video ads, plus banner ads.

**Capability → offering:** media-planning-operations (paid social, patient). The community element is not an owned offering.

**Outcomes** (slide 2)
- "Reach – 4.1 Mn. Approx."
- "FB Engagements – 194,786"; "Instagram Engagements – 99,000"
- Facebook: CTR "3.26%"; CPC "$0.65"
- Instagram: CTR "1.23%"; CPC "$0.37"
- **Evidence: Medium–Weak.** No timeframe, budget or benchmark. "Engagements" is not defined. Note that the IG CPC is lower than FB despite the lower CTR, which is plausible.

**Relevance: Medium.** Patient DTC social in a rare disease is relevant to the audience, but it shows channel execution, not orchestration.

**Overlaps:** pattern overlap with D12 and D13 (patient DSA on Meta).

**Story strength:** Medium. Visuals: video ad mock-ups; 3 messaging tracks.

**Missing info:** year, duration, spend, what happened downstream (community sign-ups, survey responses).

**Preliminary recommendation: CONSIDER**, as a secondary media proof once the year and duration are confirmed.

---

## D10. SM_EUUK_All#1: Geo-targeted paid social around hospital-pharmacy congresses

- **Title:** "Case study: Enhancing Nanomedicine Awareness Among HCPs via Geo-Targeted Engagements at Key Congresses".
- **Year:** not visible. **Client (internal):** not named.
- **Descriptor:** "a specialty pharma company (complex injectables)".
- **Region:** Germany, Austria, UK, Switzerland (text says "EUCAN"). **TA:** nanomedicine (not a TA).

**Challenge.** Build awareness of nanomedicine among hospital pharmacists at four congresses: ADKA (DE), ARGE Spring (AT), Clinical Pharmacy Congress (UK) and DIA Europe (Basel).

**What we did:** a 6-step process. Identify the audience → match congresses → choose channels (Meta, LinkedIn) → build a geo-targeted campaign preview for approval → execute and optimize → report.

**Capability → offering**
- **media-planning-operations** (primary).
- Adjacent to **event-operations** (congress support). This is paid promotion *around* congresses, not event delivery.

**Outcomes** (slide 1 table)

| Congress | Impressions | Clicks | CTR | CPC |
|---|---|---|---|---|
| ADKA | 120,897 | 1,140 | 0.95% | $7.02 |
| ARGE Spring | 459,325 | 4,088 | 0.89% | $2.16 |
| Clinical Pharmacy | 310,970 | 2,892 | 0.93% | $6.12 |
| DIA | 121,775 | 1,059 | 0.87% | $2.87 |

- The CTRs reconcile with impressions and clicks.
- **Evidence: Medium–Weak.** There are concrete per-event numbers, but no year, no benchmark and no booth or symposium outcome.

**Relevance: Medium.** It is the nearest thing to congress-related proof in the batch, and the geo-fencing tactic is distinctive.

**Overlaps:** D11 (LinkedIn congress promotion).

**Story strength:** Medium. Visuals: a map of the 4 congress geofences with a KPI per pin.

**Missing info:** year, spend, whether this drove booth visits or symposium attendance (that would make it EventOps-relevant), and the client's congress program.

**Preliminary recommendation: CONSIDER.** Use it on Media Planning, and possibly as a supporting "congress amplification" example on EventOps, framed honestly as paid promotion around congresses.

**Gap signal:** EventOps proof is still missing. This shows congress amplification, not event operations.

---

## D11. SM_EUCAN_All#1: LinkedIn consent-gathering campaign for HCPs (non-branded, Nordics, DACH, Spain and Canada)

- **Title:** "Case study: Gathering Consent With LinkedIn Campaign For A Neuroscience Institute In The EUCAN Region (Non-branded campaign)".
- **Year:** 2023. **Client (internal):** a neuroscience institute (not named; likely a pharma-sponsored non-branded HCP site).
- **Descriptor:** "a neuroscience-focused pharma company's non-branded HCP education platform".
- **Region:** Sweden, Finland, Denmark, Switzerland, Spain, Canada, Austria. **TA:** neuroscience and psychiatry.

**Challenge.** Raise visibility and drive HCP traffic to the HCP website, gathering consents.

**What we did**
- Researched HCP affinities.
- Targeted 11 HCP profiles (psychiatrists, neurologists, GPs, nurses and others).
- Repurposed global content and survey statistics.
- Video, carousel and static ads; promoted congress participation and educational content.
- 2 months; GDPR-compliant.

**Capability → offering**
- media-planning-operations (paid social).
- marketing-operations (consent capture feeding CRM). This is a nice link: media → consent → owned channels.

**Outcomes** (slide 1)
- "1.2M Impressions"; "32K Ad Clicks"; "2.1K Form fills (Consents)"
- "7.8% Engagement %"; "4.2% Avg CTR"; "$3.15 Avg CPC"
- "Garnered over 2,000 subscriptions to the educational content segment"
- **Flag:** 32K / 1.2M = 2.7%, not the 4.2% stated (unless CTR is calculated on a different basis).
- **Note:** the slide states that metrics are restricted by cookie consent.
- **Evidence: Medium.** There is a timeframe (2 months, 2023) but no benchmark or baseline.

**Relevance: High–Medium.** Consent acquisition via paid media is a strong, current need for EU HCP marketing, and it connects media to marketing ops.

**Overlaps:** D10 (congress promotion element); SM_EU_All (HCP enrolment).

**Story strength:** Good. "2,100 new HCP consents in 2 months across 7 countries" is a clear hook. Visual: funnel from 1.2M → 32K → 2.1K consents.

**Missing info:** CTR reconciliation; cost per consent (spend); what happened to the consented HCPs afterwards (email engagement).

**Preliminary recommendation: USE**, after the CTR is reconciled. It is the best HCP paid-social proof in the batch and links to Marketing Operations.

---

## D12. SM_EU_All#1: Programmatic, Facebook and LinkedIn campaign for HCP community enrolment (EU5)

- **Title:** "Case Study 2: Programmatic, Facebook & LinkedIn Campaigns To Drive Awareness & HCP Enrolment".
- **Year:** © 2023. **Client (internal):** not named.
- **Descriptor:** "a global pharma company's HCP pain-education community".
- **Region:** EU, mainly EU5. **TA:** pain.
- **Note:** the program name in the text is a known public pharma initiative. Do not use the name; it identifies the client.

**Challenge.** Promote a new HCP website, drive quality traffic and enrol high-profile HCPs into an online community.

**What we did**
- 3 phases over 90 days: awareness (impressions) → traffic (clicks, site engagement) → enrolment (registrations).
- First-party HCP audiences plus third-party affinity audiences; TA- and affinity-tiered targeting.
- Dynamic creatives; brand-safety blacklisting; retargeting and look-alikes; dynamic budget allocation.

**Capability → offering:** **media-planning-operations**.

**Outcomes** (slide 2)
- "79% Programmatic Viewability (vs. 70% industry standard)"
- CTR and engagement figures: 1.28%, 1.42%, 0.98%, 1.02%, 2.11%, each against an industry standard. The text export does not make clear which figure maps to which platform or creative.
- CPCs "$1.50 (vs. $1.32)", "$2.87 (vs. $5.32)", "$11 (vs. $12)". The first is *worse* than benchmark.
- "Achieved over 1100 unique reach, facilitated 2700+ registrations, generated 20500 aggregated clicks, and garnered a staggering 4 million impressions."
- **Flag:** 2,700+ registrations against "1100 unique reach" is internally inconsistent.
- **Evidence: Medium.** It has a timeframe (90 days) and industry benchmarks, but the mapping is ambiguous and one figure contradicts another.

**Relevance: Medium–High.** It is an HCP-facing, phased, benchmarked media plan.

**Overlaps:** D11 (HCP enrolment/consent); D7 (media method).

**Story strength:** Good structure (a 3-phase funnel against benchmarks). Visuals: a 3-phase timeline; a benchmark comparison bar chart.

**Missing info:** correct metric-to-platform mapping (check the original slide layout); what "unique reach" means; spend; downstream activity of enrolled HCPs.

**Preliminary recommendation: CONSIDER.** It could become a strong media case once the metrics are reconciled. Anonymize the program name.

---

## D13. SM_EU_All_2#1: Osteoporosis disease awareness on Meta for women 45+ (Bulgaria)

- **Title:** "1. Meta Case Study: Osteoporosis DSE Patients Campaigns For Bulgaria (FB & Instagram)".
- **Year:** not visible. **Client (internal):** not named.
- **Descriptor:** "a biotech company in Central and Eastern Europe".
- **Region:** Bulgaria. **TA:** osteoporosis.

**Challenge.** Generate osteoporosis awareness and drive targeted traffic to a disease website.

**What we did**
- Audience research (women 45+); journey mapping; trigger-concern messaging.
- A "fight the fracture" test linking the patient to an HCP discussion.
- Video ads; retargeting of form-fill drop-offs; regular audits.
- 3 months on Meta.

**Capability → offering:** media-planning-operations (patient DTC).

**Outcomes** (slide 1)
- "5M Impressions"; "141K Ad Clicks"; "5K Form filled"
- "35% Engagement rate"; "5.8% Avg CTR"; "$.05 Avg CPC"
- **Flag:** 141K / 5M = 2.8%, not 5.8%.
- **Evidence: Medium–Weak.** There is a timeframe, but no year or benchmark, and the CTR is inconsistent.

**Relevance: Medium–Low.** It is a single small market, patient DTC and channel-only work.

**Overlaps:** D14 (osteoporosis disease awareness, APAC; same "fracture test" mechanic, likely the same client). SEO work on osteoporosis appears in DigSer_Global_All (another batch).

**Story strength:** Medium. Visual: a 3-month click and impression trend.

**Missing info:** year, CTR reconciliation, spend, HCP conversations generated.

**Preliminary recommendation: CONSIDER**, possibly combined with D14 as a multi-market osteoporosis program.

---

## D14. SM_Global_All#1: Osteoporosis disease awareness on YouTube, Google Display, Facebook and programmatic (JAPAC)

- **Title:** "Case Study 4: Non branded campaigns for FB & YT".
- **Year:** © 2022 with the footer "Social media case study |2023".
- **Client (internal):** not named.
- **Descriptor:** "a global biotech company in Asia-Pacific".
- **Region:** Hong Kong, Korea, Singapore, Taiwan, Thailand (from the SmartArt in the original). **TA:** osteoporosis.

**Challenge.** Disease-state awareness of osteoporosis and more risk checks.

**What we did**
- Messaging "Fracture is not an accident, it's a warning sign".
- Google Display, YouTube, Facebook and programmatic.
- Patients 50+ and caregivers 25–50.
- Keyword and custom-intent targeting (osteoporosis, bone density test, FRAX tool).
- Three Facebook audience groups.
- User journey ending in a one-minute risk test.

**Capability → offering:** media-planning-operations ("Agile approach for JAPAC through Paid Search and Social").

**Outcomes** (slide 1 SmartArt, recovered from `ppt/diagrams/data2.xml`)
- "Impressions: 104M"; "Clicks: 882K"; "CTR: 0.77%"
- "Video Views: 15M"; "Risk Checks Taken: 2500+"
- **Flag:** 882K / 104M = 0.85%, a small mismatch.
- **Evidence: Medium–Weak.** No timeframe, spend or benchmark. The conversion is modest: about 0.3% of clicks became risk checks.

**Relevance: Medium.** It shows multi-market APAC execution at scale.

**Overlaps:** D13 (same TA and mechanic).

**Story strength:** Medium. Visuals: user journey flow (slide 2); video and banner creatives (slide 5).

**Missing info:** duration, spend, the cost per risk check, and whether the year is 2022 or 2023.

**Preliminary recommendation: CONSIDER**, ideally merged with D13 into a "multi-market osteoporosis awareness media" story, if it is the same client.

---

## D15. SM_Global_All_2#1: DTC copay-card awareness and lead generation (programmatic and social)

- **Title:** "Use Case 3: Direct To Patient Campaigns (Copay Awareness & Lead Gen Campaigns)".
- **Year:** © 2019.
- **Client (internal):** "One of the leading immunosuppressant drugs makers". The creatives on the slide show the brand name (RA and PsA biologic). The slide has to be redacted if it is ever shown.
- **Descriptor:** "a biologics maker (US)".
- **Region:** US implied. **TA:** immunology.

**Challenge.** Raise awareness of the co-pay card among target patients.

**What we did:** analyzed first-party patient data; DMP look-alikes and negotiation; programmatic and social; conversion-rate optimization; integrated consented email, organic social and analytics.

**Capability → offering:** media-planning-operations.

**Outcomes:** "13K Programmatic Engagements"; "21K Facebook Engagements"; "1% Avg CTR".
- **Evidence: Weak.** No copay registrations or utilization is reported, despite being the goal.

**Relevance: Low.** It is from 2019, has thin metrics and branded creative.

**Overlaps:** its numbers and text are reused in D8.

**Preliminary recommendation: DO NOT USE.**

---

## D16. SM_USUK_All#1: Non-branded diabetes patient community on Facebook (US and UK)

- **Title:** "Use Case 3: Patient Support Community (Non-branded) (Diabetes Segment)" / "Use Case 1.2: Outcomes (Follower Gains, Patient Outreach And Compliance)". **Flag:** the use-case numbering is inconsistent.
- **Year:** © 2022. **Client (internal):** not named.
- **Descriptor:** "a global pharma company's diabetes franchise".
- **Region:** US, UK. **TA:** diabetes.

**Challenge.** Create a Facebook community on diabetes and convert website visitors into community members.

**What we did**
- Research and strategy: content benchmarking, roadmap, calendar, social listening.
- Community set-up and management: posting, comment monitoring, **adverse-event reporting**, MLR approvals.
- Paid social and cross-channel integration; video post-production; reporting.

**Capability → offering:** **not an owned offering.** Organic community management and content production fall outside the offer. The paid element touches media-planning-operations.

**Outcomes** (slide 2)
- "54k followers in 12 months"
- "50 Mn audience outreach through paid campaigns"
- "100% compliance adherence in AR"
- **Evidence: Medium.** There is a timeframe, but no baseline (was it a new community?), and "outreach" is not defined.

**Relevance: Low–Medium.** Pharmacovigilance-compliant social is a credible proof, but community management is not offered.

**Overlaps:** none in the batch. case-studies.json has a type 2 diabetes case (commercial, HCP), a different angle.

**Story strength:** Medium.

**Preliminary recommendation: DO NOT USE** for the practice site; it is off-offer. Pass it to the Indegene social/content team.

---

## D17. SM_EUCAN_Omni#1: Clinical-trial patient recruitment (contraception study)

- **Title:** "Use Case 4.1. Clinical Trial Patient Recruitment (Patient Lead Gen)".
- **Year:** not visible. **Client (internal):** not named. The study brand name is visible in the landing-page image; redact it.
- **Region:** US, Canada, Puerto Rico. **TA:** women's health (contraception).

**Challenge / scope.** Identify and refer randomizable patients for a contraception trial over 6 months.
- "Number of randomizable patients: 450" is ambiguous: a target or an achieved result.
- Deliverables: 3–5 MP4 social ads, 8–12 search ads, 4–6 HTML ads (16–24 sizes), 5–7 landing pages, a screening questionnaire, emailer and SMS, IRB-approved content in English and Spanish.

**Capability → offering:** **not an owned offering.** Clinical-trial recruitment sits outside the commercial practice. Its media mechanics resemble media-planning-operations.

**Outcomes:** none reported.
- **Evidence: Weak/none.** It reads as a scope or proposal slide.

**Relevance: Low.**

**Preliminary recommendation: DO NOT USE.**

---

## D18. SFMC_Global_Email#1 / SFMC_Global_Email_5#1: duplicate pair

Both files are assessed together in D2. I list them here only so the counts reconcile:
- _5 (2022) names the client.
- The generic file (2023) is the same content with the client name removed.

**Preliminary recommendation:** keep one source of truth, _5. **DO NOT USE** the generic re-issue as a separate case.

## D19. SFMC_Global_Email_2 / _3 metric block reuse

Not a separate case. It records that the identical ranges in D3 and D5 ("7-10% … Open Rates", "5-7% … Unsubscribe/Subscription") come from a template. Treat them as **not citable** anywhere.

---

## Summary table

| ID | Case | Offering fit | Evidence | Relevance | Rec |
|---|---|---|---|---|---|
| D1 | Mid-year vendor transition (SFMC_Global_Email_6) | campaign-operations, marketing-operations | Medium | High | **Use** |
| D4 | Germany cardiology segment-wise waves (Repatha C360) | campaign-operations, omnichannel-activation | Medium | High | **Use** (merge with SFMC_EU_Email_2) |
| D7 | US dry-eye multi-brand media planning (SM_US_All) | media-planning-operations | Medium–Weak | High | **Use** |
| D11 | LinkedIn HCP consent campaign, 7 countries (SM_EUCAN_All) | media-planning-operations, marketing-operations | Medium | High–Med | **Use** (reconcile CTR) |
| D2 | Consent / unsub / fatigue management (SFMC_Global_Email_5) | marketing-operations | Weak–Medium | High | Consider |
| D3 | C360 rep-triggered journey (SFMC_Global_Email_3) | omnichannel-activation | Weak | Med–High | Consider (as mechanism within D4) |
| D9 | SCD patient social, Europe (SMSE #2) | media-planning-operations | Medium–Weak | Medium | Consider |
| D10 | Congress geo-targeted paid social (SM_EUUK_All) | media-planning-operations (event-adjacent) | Medium–Weak | Medium | Consider |
| D12 | EU5 HCP enrolment, 3-phase media (SM_EU_All) | media-planning-operations | Medium | Med–High | Consider (reconcile) |
| D13 | Osteoporosis DTC, Bulgaria (SM_EU_All_2) | media-planning-operations | Medium–Weak | Med–Low | Consider (merge with D14) |
| D14 | Osteoporosis DTC, JAPAC (SM_Global_All) | media-planning-operations | Medium–Weak | Medium | Consider (merge with D13) |
| D5 | SFMC capability map (SFMC_Global_Email_2) | marketing-operations (copy only) | Weak | Low | Do Not Use |
| D6 | EULAR post-congress newsletter design (SFMC_Global_Email_7) | campaign-operations (process graphic) | None | Low | Do Not Use (not EventOps proof) |
| D8 | ADHD integrated campaign (SMSE #1) | media-planning-operations | Weak, data reuse | Low–Med | Do Not Use |
| D15 | Copay DTC 2019 (SM_Global_All_2) | media-planning-operations | Weak | Low | Do Not Use |
| D16 | Diabetes FB community (SM_USUK_All) | not owned | Medium | Low–Med | Do Not Use |
| D17 | Clinical-trial recruitment (SM_EUCAN_Omni) | not owned | None | Low | Do Not Use |
| D18 | Generic re-issue of D2 (SFMC_Global_Email) | — | — | — | Do Not Use (duplicate) |
| D19 | Template metric block (_2/_3) | — | — | — | Do Not Use (not citable) |

## Website-gap signals (with evidence)

1. **Media Planning & Operations.** This batch can close the gap: D7 (planning, DMP negotiation, NPI match), D11, D12, plus D10/D13/D14 as secondary. That makes the paid-media material the largest proof pool in the library so far. Note that most of it is **patient DTC paid social**, while the site's audience and offer lean HCP and enterprise. Lead with the HCP cases (D7, D11, D12).
2. **Campaign build/QA/release.** D1 and D4 give real ops evidence: 0 post-deployment issues, 40% faster time to market, waterfall/seed/UAT/post-go-live audit steps, and a feature progression over 4 waves.
3. **EventOps is still unproven.** D6 is post-congress email (33 HCPs, no results). D10 and D11 are paid promotion around congresses. None shows webinar, virtual or hybrid event, or speaker-program operations. Ask the team specifically for Cvent/ON24/Zoom/SpotMe delivery cases.
4. **Consent and governance.** D2 and D11 suggest a "consent growth" story (consent acquisition plus consent management) that the Marketing Operations page could feature. No existing case covers it.
5. **Data integrity risk.** Several SM decks have arithmetic mismatches (D11, D12, D13, D14) and reused numbers (D8/D15, D3/D5). Every media metric needs a source check before publishing.

## Cluster analysis (near-duplicates)

- **SFMC consent/fatigue cluster:** SFMC_Global_Email ≡ SFMC_Global_Email_5. One source (D2). It also links to the Incyte playbook (SFMC_EU_Email, other batch).
- **Amgen C360 cluster:**
  - Germany Repatha C360 ≡ SFMC_EU_Email_2 / "Segment-wise HCP Engagement" (identical slide 2 key facts).
  - SFMC_Global_Email_3 is the same client and probably the same program (Veeva notification mechanism).
  - Publish one merged case (D4 + D3 mechanism).
- **Template-metric cluster:** SFMC_Global_Email_2 and _3 share the same ranges ("7-10% open", "5-7%"). Treat these as stock figures.
- **DTC DMP/programmatic cluster:** SM_Global_All_2 (2019 copay) and SMSE_EU_All #1 (ADHD) share "21K FB / 13K programmatic", the same approach bullets and copay-specific insights. SMSE #1 looks derived from the copay case. SM_US_All uses the same DMP-negotiation narrative but has distinct, HCP-level numbers.
- **Osteoporosis DTC cluster:** SM_EU_All_2 (Bulgaria, Meta) and SM_Global_All (JAPAC, YouTube/Display/FB) share the fracture-test mechanic and are likely the same client. Merge them into one multi-market story if confirmed. Related SEO work sits in DigSer_Global_All (other batch).
- **HCP social with congress angle:** SM_EUCAN_All (LinkedIn consents, congress promotion) and SM_EUUK_All (congress geo-targeting) are distinct tactics and are complementary, not duplicates.
- **Congress email:** SFMC_Global_Email_7 ≡ Lilly EULAR Journey Design_v2 (confirmed duplicate).
