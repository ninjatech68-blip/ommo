# Case library assessment: Batch E, master deck "Case Studies.pptx" (internal)

**Source:** `Case Studies/Case Studies.pptx` (73 slides). Text from `txt/Case Studies.txt`. Image-only slides were checked against the PPTX media (`ppt/media`, slide rels and SmartArt `ppt/diagrams`).

**Method.** For each master slide, every non-empty text line was matched against the candidate individual file in `Case Studies/Individual Case Studies/Individual Case/` (`txt/*.txt`). A spot check against an unrelated file confirmed the method separates matches from non-matches. Media files were compared by byte size across all individual PPTX files to find images that exist only in the master.

**Evidence scale** (same as batches A–D). Strong = a measured result with a baseline or timeframe. Medium = a measured result with no baseline or timeframe. Weak = output or volume counts only, estimates, or no results.

## Summary

- **The master deck adds almost nothing new.** 61 of its 73 slides repeat an individual file word for word: every text line on each mapped slide is in its individual file (0 lines missing). The individual files are slices of this deck. Batches A–D have already assessed them, so they are not reassessed here.
- **Content that exists only in the master deck:**
  - **Slide 58:** a medtech campaign-orchestration transition, tagged "BD". It has an SLA before/after chart and its own metrics.
  - **Slides 59–61:** a "Work We Have Done in Past" gallery of image slides, tagged "Beigene", with no outcomes.
  - **Slide 62:** "Case Study: IP Warming", an image with © 2024 inside it. This is the newest material in the deck.
  - **Slide 63:** "Case Study: Setting up Custom Roles & Permissions in SFMC", an image with © 2021 inside it.
- **Blank slides:** 1 (cover), 7, 8 and 28 hold only a footer and page number. They are probably divider slides whose content was removed. Slides 59 and 60 have speaker notes that read only "58" and "59".
- **Critical attribution conflict (affects batch A).** Master slide 20 is the same as Omni_Global_Email, tagged "Incyte", © 2022. Batch A rated it **Use**. Master slide 58 is tagged "BD", © 2021, and describes "a US headquartered global med device company". **The two slides share the same proof.** Both have "CSAT improved from 3/5 to 4.5/5", "0 issues reported", "Integrated client's internal workflow tool with Indegene tool. Introduced standardized input playbook", "Multipoint quality assurance & governance framework", "Monday-JIRA Request Flow" and "Agile & Transparent Quality Governance". The same waterfall-count image is in both (`image58.png` in the master and `image10.png` in Omni_Global_Email, both 11,492 bytes). One client's results may have been reused under the other client's name. **Confirm which client the CSAT and QA results belong to before publishing either version.**
- **The master's client tags help with other batches:**
  - Slide 2 ("Generic") and slide 21 ("Incyte") are the same case. This confirms SFMC_Global_Email and SFMC_Global_Email_5 are an Incyte case.
  - Slides 9 and 16 are the same slide.
  - Amgen appears on slides 4, 11–14 and 30–32. Never combine their details on the site.

---

## 1. Mapping: master slides → individual files

"Text match" = share of the master slide's non-empty text lines found in the individual file. Slide numbers and footers are excluded.

| Master slide(s) | Title / topic (as written) | Client tag on slide | © year | Individual file | Text match | Assessed in |
|---|---|---|---|---|---|---|
| 1 | (cover, no text) | – | – | – | – | – |
| 2 | Case Study 1: Continuous Innovation and Value Maximization | Generic | 2023 | SFMC_Global_Email | 32/32 | D2 |
| 3 | Case Study 2: Unlock Full Potential Of SFMC Platform | Generic | 2023 | SFMC_Global_Email_2 | 42/42 | D5 |
| 4 | Case Study 3: Data Driven C360 Experience Delivered | Amgen | 2023 | SFMC_Global_Email_3 | 42/42 | D3 |
| 5–6 | Engagement Journey, From Advisory role To Collaborative Innovation Partner; We Helped Customer Address Challenges… | Ipsen | 2022 | SFMC_Global_All (= SFMC_Global_All_2) | 28/28; 20/20 | C |
| 7, 8 | (blank: footer only) | – | 2023 | – | – | – |
| 9–10 | Engagement Journey, From Operational Excellence To Co-Innovation; challenges | Incyte | 2022 | SFMC_Global_All_3 | 28/28; 16/16 | C |
| 11–12 | Indegene's Strategic Partnership With A Leading Life Sciences (1/2, 2/2) | Amgen | (none) | SFMC_Global_All_4 | 15/15; 21/21 | C |
| 13–14 | Case Study 1: Global Omnichannel Service Center… (1/2, 2/2) | Amgen | 2022 | SFMC_Global_All_5 | 35/35; 9/9 | C |
| 15–16 | Omnichannel & Digital Operations Center, Service Activation; Engagement Journey (16 repeats 9) | Incyte | 2022 | SFMC_Global_All_6 | 27/27; 28/28 | C |
| 17–19 | Success Story: Integrated marketing operations enablement for a midsize biopharma (1/3–3/3) | Incyte | 2022 | SFMC_Global_All_7 | 21/21; 30/30; 29/29 | C |
| 20 | Case Study: Setting Foundation Right for Omnichannel Engagement | Incyte | 2022 | Omni_Global_Email | 43/43 | A (see conflict with slide 58) |
| 21 | Case Study: Enabling Next Generation Marketing Maturity Readiness (same content as slide 2) | Incyte | 2022 | SFMC_Global_Email_5 | 32/32 | D2/D18 |
| 22 | Success Story 3: Integrated Medical & Commercial Operations To Support EU Launch For Cardiovascular Brand | Amarin | 2021 | EU_HCP_All | 43/43 | A |
| 23 | Case Study 2: Omnichannel Activation and Orchestration services for US Based Mid-size Pharma | GenMab | 2023 (tag) | SFMC_Global_All_8 | 34/34 | C |
| 24–27 | Four Omnichannel Strategy & Planning mini-cases | "Sai to Confirm, probably AZ" | 2023 | Omni_Global_All | 10/10 each | A |
| 28 | (blank: footer only) | – | 2023 | – | – | – |
| 29 | Case Study: Eloqua Migration / Transitioning [Mid-Year] from Incumbent Vendor | Bayer | 2022 (tag) | SFMC_Global_Email_6 | 33/33 | D1 |
| 30 | Case In Point 3: Enabling a Pharma Major in Japan… | Amgen Japan | 2022 | SFMC_Global_All_9 | 28/28 | C |
| 31 | Case Study: Global omnichannel service center… for a top biopharma company | Amgen | 2022 | SFMC_EU_All | 23/23 | B |
| 32 | Success Story-2: Global to Local Execution of Disease State Education Campaign in APAC Market | Amgen | 2022 | SFMC_APAC_All | 35/35 | B |
| 33 | Case Study 9: Setup Integrated Marketing Operations Center… US Based Eye Care Leader | Alcon | 2022 | SFMC_Global_All_10 | 42/42 | C |
| 34–36 | Case Study 1: Omnichannel Campaigns & Analytics For Oncology Brand Launch (1/3–3/3) | Incyte | 2021 | SFMC_Global_All_11 | 33/33; 12/12; 4/4 | C |
| 37 | Case Study: Turnkey Omnichannel, Technology, Planning, Operations, Data & Analytics | Incyte | 2022 | SFMC_Global_All_12 | 26/26 | C |
| 38–39 | Case Study 2: Drive Awareness & HCP Conversions For Leading Rare Disease Brand | Novartis (Ilaris, spelled "Illaris" on the slide) | 2021 | SFMC_Dox_Omni | 32/32; 5/5 | B |
| 40–41 | Case Study 3: Drive Awareness & Audience Engagement For Rare Disease Brand | Biomarin | 2021 | Omni_EU_All | 32/32; 42/42 | A |
| 42 | Engagement Journey, Marketo Campaign Operations for a Global Pharma major | Viatris | 2021 | Marketo_Global_Email | 48/48 | A |
| 43 | How Indegene Enabled Advanced Modules on Marketo | Viatris | 2021 | Marketo_Global_All | 30/30 | A |
| 44 | Case In Point 2: "Outside-In" View Driven Strategy Design… | Viatris | 2022 | Omni_Global_All_2 | 21/21 | A |
| 45–46 | Case Study 1: Setting Up A Centralized Campaign Operations Hub For A Global Top 10 Pharma In EUCAN Region | Takeda | 2023 | SFMC_EUCAN_All | 18/18; 31/31 | B |
| 47 | Success Story 3: Next Gen Campaign & Web Solutions For US Based Mid Size Pharma | Incyte | 2022 | SFMC_Global_All_13 | 36/36 | C |
| 48 | Case 1: Design, Define & Enable The Right "Multi-Channel Marketing" Infrastructure | Beigene | 2022 | Multi_Global_All | 21/21 | A |
| 49–53 | Case Study 4: Non branded campaigns for FB & YT (osteoporosis, JAPAC). The SmartArt metrics are also in the individual file. | "Social media case study \|2023" | 2022 | SM_Global_All | 9/9, 4/4, 30/30, 19/19, 4/4 | D14 |
| 54 | 3.2. France: Creatives & Outcomes | none | 2021 | Search_Global_All | 22/22 | A |
| 55–56 | 4. ADHD integrated campaigns; 5. Sickle cell anemia campaigns | none | none | SMSE_EU_All | 28/28; 28/28 | D8, D9 |
| 57 | Case Study 5: Enterprise Level Media Planning and Execution… | none | 2023 | SM_US_All | 24/24 | D7 |
| **58** | **Our Success Stories 2: Consultative Institutionalization Of Operational Excellence & Agility** | **BD** | **2021** | **only in master deck** | – | **this batch** |
| **59–61** | **"Work We Have Done in Past" (MarTech, MAP value architecture, CCC blueprint)** | **Beigene** | **2022** | **only in master deck** | – | **this batch** |
| **62** | **Case Study: IP Warming (image only)** | **none** | **2024 (in image)** | **only in master deck** | – | **this batch** |
| **63** | **Case Study: Setting up Custom Roles & Permissions in SFMC (image only)** | **none** | **2021 (in image)** | **only in master deck** | – | **this batch** |
| 64–65 | Case Study 2: Programmatic, Facebook & LinkedIn Campaigns To Drive Awareness & HCP Enrolment | none | 2023 | SM_EU_All | 34/34; 26/26 | D12 |
| 66 | Case study: Gathering Consent With LinkedIn Campaign For A Neuroscience Institute In The EUCAN Region | none | 2023 (in text) | SM_EUCAN_All | 33/33 | D11 |
| 67 | Case study: Enhancing Nanomedicine Awareness Among HCPs via Geo-Targeted Engagements at Key Congresses | none | none | SM_EUUK_All | match | D10 |
| 68 | Meta Case Study: Osteoporosis DSE Patients Campaigns For Bulgaria | none | none | SM_EU_All_2 | match | D13 |
| 69–70 | Use Case 3: Patient Support Community (Diabetes); Use Case 1.2: Outcomes | none | 2022 | SM_USUK_All | 30/30; 12/12 | D16 |
| 71 | Use Case 3: Direct To Patient Campaigns (Copay Awareness & Lead Gen) | none | 2019 | SM_Global_All_2 | 19/19 | D15 |
| 72 | Use Case 4.1. Clinical Trial Patient Recruitment | none | none | SM_EUCAN_Omni | 13/13 | D17 |
| 73 | 4.2. Optimization levers & Outcomes: 67% Less Time… | none | none | PaRec_Global_All | 21/21 | A |

**Individual files not in the master deck:** DigSer_Global_All (18-slide "Presales Case Studies", mostly SEO), Generic_Global_Email (= Different Complexities), SFMC_EU_Email (= IncyteEU_EmailPlaybook), SFMC_EU_Email_2 (= Segment-wise HCP Engagement), SFMC_Global_Email_7 (= Lilly EULAR Journey Design), the four SEO PDFs, and Germany Repatha C360 (a top-level deck).

---

## 2. Assessments: cases only in the master deck

### Master#58: Consultative Institutionalization of Operational Excellence & Agility (medtech, EU & EMEA)

- **id:** Master#58 · **title (as written):** "Our Success Stories 2: Consultative Institutionalization Of Operational Excellence & Agility" · **year:** © 2021 (slide 58)
- **client (internal):** BD (slide tag "BD"; read as Becton Dickinson, confirm)
- **anonymized descriptor:** "a US-headquartered global medical device company"
- **region:** EU and EMEA ("centralize and standardize campaign orchestration for EU & EMEA regions")
- **therapy area:** not stated (medtech)

**Challenge.** "A US headquartered global med device company wanted to centralize and standardize campaign orchestration for EU & EMEA regions, leveraging a consultative transition approach, process redesign and adoption best practices implementation." It also involved replacing an incumbent agency.

**What we did** (slide 58)
- "As-is analysis of the current state of orchestration process to design a tailored transition plan"
- "Performed thorough discovery and as-is process mapping"
- "Identified gaps in processes & practices impacting quality & timeliness"
- "Replaced existing agency seamlessly without any turbulence felt by Brand teams"
- "Captured and defined Campaign complexity thoroughly". Labeled "Complexity Definitions & SLA Refinement".
- "Integrated client's internal workflow tool with Indegene tool. Introduced standardized input playbook". Labeled "Input & Workflow Standardization" and "Monday-JIRA Request Flow". The image shows Campaign Brief + Wireframe → monday.com ↔ JIRA → Campaign Setup → QA → JIRA ↔ monday.com → Approval → Campaign Launch.
- "Multipoint quality assurance & governance framework deployed". Labeled "Agile & Transparent Quality Governance". A "Waterfall Count" image shows the audience suppression steps: Source DE → domain violation → opt-out → global exclude → 7-day rule → 48-hour rule → status type → email missing → hard, soft and block bounce → seed list → Target DE.
- Duration: "2 months consultative transition". Project status: "Ongoing Execution".

**Capability → offering:** campaign-operations (build, QA and release governance; complexity tiers; SLAs) and marketing-operations (intake, workflow-tool integration, SLA refinement).

**Outcomes** (slide 58)
- "30% reduction in expedites/ excursions": **Medium.** No baseline period.
- "40% Faster time to market": **Medium.** No baseline. The SLA chart partly supports it.
- "CSAT improved from 3/5 to 4.5/5" and "0 issues reported": **Medium-Strong** as written (it has a baseline). **This result is contested:** the same wording is on master slide 20 / Omni_Global_Email under the "Incyte" tag.
- **"Average SLA" chart (image, slide 58), values read off the chart (approximate, no data labels).** Weeks W1–W3 "Pre-Indegene", W4–W8 "Onboarding", W9–W11 "Steady State".
  - Simple: about 9 days pre-Indegene → about 4 days steady state.
  - Medium: about 12–13 days → about 5.5–6.
  - Complex: about 24–25 days → about 13.5–14.
  - **Strong as a visual.** It has a baseline and a timeline. Use only if the source data is confirmed, because the numbers are read from bars.

**Relevance:** **High.**
- It is the only medtech case in the library that shows campaign ops. Medtech is a named audience on the site.
- Agency replacement, intake SLAs and QA gates are exactly what procurement and RFP evaluators look for.
- It strengthens the thin "build/QA/release" evidence.

**Distinctiveness / overlaps**
- It overlaps heavily with Omni_Global_Email#1 (batch A, Use): same intake flow, QA framework, CSAT and waterfall image. See the conflict note in the Summary.
- It is similar in transition style to SFMC_Global_Email_6 / slide 29 (Bayer mid-year vendor transition).
- No overlap with `content/case-studies.json`. All 15 site cases are brand-outcome omnichannel cases. None is an ops transition, and none is medtech.

**Story strength & visuals:** Strong arc: incumbent agency replaced → process mapped → complexity tiers and SLAs → intake integration → QA gates → SLA curve flattens. Visuals: the SLA before/onboarding/steady-state bar chart (the best before/after visual in the deck), the brief-to-launch swimlane, and the suppression waterfall.

**Missing info:**
- Platform (SFMC is implied by "DE", meaning data extension; confirm).
- Volume of campaigns or markets.
- Year of the SLA data.
- The baselines for 30% and 40%.
- Which client the CSAT and "0 issues" results belong to.
- Whether the client approves publicity.

**Preliminary: Consider** (it would be Use once the attribution is fixed).
- Rationale: it is high-value ops proof and the only medtech campaign-ops evidence.
- Do not publish this case and Omni_Global_Email#1 together with the same CSAT. Choose one owner after the deck owner confirms. The SLA chart can stand as proof even without the CSAT.

**Website-gap signals:** The site has no published SLA tiers (simple/medium/complex), no agency-transition playbook, no suppression-rule or QA-gate visual, and no medtech proof.

---

### Master#59-61: "Work We Have Done in Past" gallery (MarTech assessment, MAP value architecture, Commercial Competency Center blueprint)

- **id:** Master#59-61 · **title (as written):** "Work We Have Done in Past" (×3) · **year:** © 2022 (slides 60, 61). Embedded images carry © 2021 (`image171`, `image174`, `image178`).
- **client (internal):** Tagged "Beigene |2022|campaign". Brukinsa® and BeiGene are **visible** in images on slides 59 (`image165`, `image168`, `image169`), only partly blurred. The slides also mix in other clients' material:
  - `image170` (slide 60) is titled "Incyte Marketing Technology Ecosystem: As-is-state".
  - `image174` (slide 61) is a **screenshot of PowerPoint** whose title bar reads "Indegene Proposal For Viatris North Star 27Aug2021" and shows an **employee's name**.
  - `image173` (slide 60) is a phased maturity chart that looks like the Amgen centralization program.
- **anonymized descriptor:** "a global biopharmaceutical company" (the MAP Value Architecture image uses this wording)
- **region:** global, US and Europe (CIAM image: "REGIONS ✓ US ✓ Europe")
- **therapy area:** oncology (B-cell malignancies, per the brand-vision image). It must not be published together with the brand, because the combination identifies the client.

**Challenge** (`image166`/`image172`, "Enabling MAP Value Architecture for Global Biopharmaceutical Company"): "Disjointed marketing & data operations" and "Complexity around marketing automation platform".

**What we did** (slide text, 59–61)
- Slide 59: "Aligned Commercial Vision and MarTech Strategy", "MarTech Assessment and Gap Analysis", "Business Use Cases Based Platform Recommendations", "Defined Peripheral Platform Value Architecture", "Integrations Roadmap along with Omnichannel Journey Examples", "Capability Rollout Roadmap (Global to Regional to Local)".
- Slide 60: "Full MarTech Capabilities Assessment", "MarTech Vision Understanding", "Value Architecture", "Multi-Capability Commercial Service Center", "Activation & Global Scale Up", "Future Roadmap".
- Slide 61: "Commercial Competency Center Blueprint Advisory", "Omnichannel Enablement Assessment", "Commercial Data Integration Blueprint Design & Implementation", "Digital Landscape Assessment & Channel Affinity Recommendation", "True Omnichannel Journey Creation".
- Images include:
  - a prioritized MarTech architecture (P0, P1 and P2 areas);
  - CIAM use cases (registration, authentication, profile update, exception alerting; OneKey, DocCheck and OneTrust named);
  - an illustrative omnichannel journey (rep, rep-triggered email, Doximity alert, website, SFMC home-office email);
  - "Omni Target State Archetypes" (Full / Lite / Foundational: "10 Markets", "15 Markets", "32 Markets");
  - a CDP architecture;
  - a "Digital Score 100" CXQ® assessment visual.

**Capability → offering:** omnichannel-strategy-orchestration (assessment, roadmap, journeys) and marketing-operations (MAP value architecture, CIAM and consent, data integration).

**Outcomes:** **None.** No metric is stated. **Evidence: Weak** (scope and deliverables only).

**Relevance:** Medium as method material. Low as a case.

**Distinctiveness / overlaps:**
- It overlaps Multi_Global_All / slide 48 (Beigene, batch A, Do Not Use) and Omni_Global_All_2 / slide 44 (Viatris).
- The archetype table also appears to come from the Viatris proposal.
- No overlap with `content/case-studies.json`.

**Story strength & visuals:**
- No narrative: it is a gallery of deliverable thumbnails.
- The **MAP Value Architecture** image (`image172`) is a strong how-we-work visual, with four columns: Organization, Routine, System, Governance.

**Missing info:** Outcomes, timeline, scope, and which client each image belongs to.

**Preliminary: Do Not Use as a case.**
- No results.
- Identifiable brand names, a third client's proposal screenshot and a named employee.
- Several clients mixed under one tag.
- **Consider** rebuilding the MAP Value Architecture team-and-governance model and the archetype tiers, unbranded, as How-we-work or Marketing Operations method content.

**Website-gap signals:** The site has no visual operating model showing roles, routines, systems and governance KPIs. It has no "target-state archetype" maturity framing, and nothing on CIAM or HCP identity and consent.

---

### Master#62: Case Study: IP Warming

- **id:** Master#62 · **title (as written):** "Case Study: IP Warming" · **year:** © 2024 (inside the image; the image's own page number is 9). This is the newest dated material in the deck.
- **client (internal):** not named
- **anonymized descriptor:** "a global life sciences company"
- **region:** "Geography: Global"
- **therapy area:** not stated. "Brands involved: 12". "Audience: HCP".

**Challenge** (implied, not stated): to move HCP email sending onto a new dedicated sending IP or domain without damaging deliverability.

**What we did** (image, slide 62)
- "Steps Involved":
  1. "Select domain"
  2. "Sender Authentication Package or Private Domain"
  3. "Dedicated IP Address or Shared IP Address"
  4. "SSL Certification"
  5. "IP Address Warming"
- "Our Approach to IP Warming": Preparation (segment the list by engagement; schedule) → Initial Send (a small, engaged segment) → Gradual Volume Increase (monitor deliverability, open rates and spam complaints) → Monitoring and Adjustments ("using SFMC analytics"; adjust to ISP feedback) → Full-Scale Sending.
- A "Domain-wise Recommendation" table of daily caps by ISP. For example, AOL & Yahoo, Microsoft, Comcast and Apple ramp 20,000 (days 1–3) → 40,000 (days 8–14) → 80,000 → 160,000 → 320,000 (day 29+). Gmail starts at 5,000.

**Capability → offering:** marketing-operations (platform setup, deliverability) and campaign-operations (release at scale).

**Outcomes** (image, slide 62)
- "Volume handled for client", daily volume: Day 1–7 "48,000"; "8-4" (as printed, probably 8–14) "100,200"; 15–21 "188,500"; 22–28 "356,500"; 29–35 "803,000"; 36+ "1,200,000".
- "Brands involved: 12"; "IP Warming duration: 45 days"; "Email performance maintained: 98%".
- **Evidence: Medium.**
  - The volume ramp and duration are concrete and have a timeframe.
  - "Email performance maintained: 98%" is undefined: it could be delivery rate, inbox placement or something else, and it has no baseline.
  - The day-range label "8-4" is a typo.

**Relevance:** **High** for enterprise marketing-ops buyers. Deliverability during a platform or domain change is a real risk in migrations, and the evidence is recent (2024).

**Distinctiveness / overlaps:**
- No other case in the library shows deliverability engineering at volume.
- It is related to the "IP Warming | BU Config" line in the MAP Value Architecture image (Master#59-61).
- No overlap with `content/case-studies.json`.

**Story strength & visuals:**
- Moderate as a story: method plus volumes, with no problem statement or business impact.
- Strong visuals: a stepped ramp chart from 48,000 to 1,200,000 per day over about 5 weeks, and a 5-step warming flow.

**Missing info:**
- Client and context (a migration? a new business unit?).
- What "98%" measures.
- Whether 1,200,000 is daily volume across all 12 brands.
- Platform: SFMC is implied by "SFMC analytics".
- Inbox-placement or bounce data.
- The deck the image came from (its page number is 9). The source deck is not in this archive.

**Preliminary: Consider.** It is recent, concrete and fills a gap. Use it as a proof module on Marketing Operations or Campaign Operations ("1.2 million HCP emails a day after a 45-day warm-up across 12 brands"), but only after the 98% metric and the client approval are confirmed.

**Website-gap signals:** The site says nothing about deliverability, sender reputation or migration risk control, and it gives no figure for email throughput.

---

### Master#63: Case Study: Setting up Custom Roles & Permissions in SFMC

- **id:** Master#63 · **title (as written):** "Case Study: Setting up Custom Roles & Permissions in SFMC" · **year:** © 2021 (inside the image; the image's own page number is 10)
- **client (internal):** not named
- **anonymized descriptor:** "a global pharma company"
- **region:** "Global"
- **therapy area:** not stated. "8 Brands Supported".

**Challenge** (implied): control access to SFMC features and personal information across brand and agency users.

**What we did** (image, slide 63): five steps.
1. "Understand User Responsibilities"
2. "Access Control" ("Also take into account, access to PI data")
3. "Configure Roles in SFMC" ("create custom roles")
4. "Define Permissions"
5. "Periodically Review and Update"

"Client Example of Roles Definition" lists five roles, each with its responsibilities: Campaign tech lead, Junior Developer, Developer, Senior Developer, Quality Analyst. Litmus testing and seed or test blasts are named.

**Capability → offering:** marketing-operations (platform governance and access control).

**Outcomes:** "38 Users Impacted", "8 Brands Supported", "Global", "5 Custom Roles Created". **Evidence: Weak** (scope counts only; no business result).

**Relevance:** Medium. It is useful detail for RFP security and governance questions, but a thin story.

**Distinctiveness / overlaps:** No other case covers platform access governance. The roles table doubles as a team-model description (see section 3). No overlap with `content/case-studies.json`.

**Story strength & visuals:** Weak as a story. Visuals: a 5-step cycle and a role/responsibility matrix.

**Missing info:** Client, why the setup was needed, and any audit or compliance result.

**Preliminary: Do Not Use as a standalone case.**
- **Consider** it as a one-line proof point or FAQ answer on Marketing Operations ("custom SFMC roles and PI access controls for 38 users across 8 brands").
- Consider the role matrix for the How-we-work team section.

**Website-gap signals:** The site does not cover platform access control, PI (personal information) handling, or roles inside the delivery pod.

---

## 3. Deck-level material usable as website proof points

All quotes are exact. **Client flags apply:** many of these belong to identifiable programs (Amgen, Incyte). Use them only unattributed, and never combine several from one client on one page.

**Scale (markets, assets, volume)**
- Slide 11 (Amgen): "Phased scope expansion to include 28 countries and 6 channels"; "Indegene's Partnership With The Client Since 2017…"
- Slide 12 (Amgen): "With An Industry-defining partnership of over $200 Mn"; "14000+ global digital assets By 2022"; "50+ Mn savings over 3 years"; "OUTCOMES GENERATED 2017-2020: 56% increase in content reuse; 86% decrease in campaign cost/touchpoint; 45%-70% increase in customer engagement".
  - **Do not publish "$200 Mn".** It is a commercial-value claim that identifies the client.
- Slide 13 (Amgen): "30+ markets Activation & setup"; "$50 Million Annual savings by 2025" (a forecast).
- Slide 31 (Amgen): "presence in 20+ European countries"; "Third phase aims to scale globally across 70+ countries" (a goal, not achieved).
- Slide 19 (Incyte): "75+ Campaign Projects"; "10+ Journey Templates"; "35 Reusable Web Blocks"; "4+ Integration"; "18% Marketer's bandwidth freed up".
- Slide 42 (Viatris): "400+ Campaign Executed"; "8+ Markets Onboarded"; "1200K+ Email Sent in last 7 months"; "0 Escalations"; "4.5/5 CSAT Score".
  - **Inconsistency on the same slide:** it gives both ">95%" and ">97%" email delivery rate, and both "40%" and "35%" cost savings through ops efficiency.
- Slide 45 (Takeda): "25+ Markets Supported"; ">97% SLA Compliance"; "> 4/5 CSAT Score Since Start Of Engagement"; "81% Growth In Project Uptake".
- Slide 62: "Volume handled for client … 36+ 1,200,000" daily; "Brands involved: 12"; "IP Warming duration: 45 days".
- Slide 63: "38 Users Impacted"; "8 Brands Supported"; "5 Custom Roles Created".
- Slide 61 image (Viatris proposal, © 2021): archetype tiers "10 Markets", "15 Markets", "32 Markets". These are a client's planned market groupings, **not** Indegene delivery scale. Do not use them as scale.

**Operating and team models**
- Slide 14: "Indegene has setup multiple regional hubs with centralized processes and technology ecosystem"; "Local Studio / High touch service based on market criticality".
- Slide 15: "Standardized services create cost efficiencies and accelerate customer engagements – once available to one brand/team, it's available to all"; "Centralized budget; Operations Center pays for all Infrastructure"; "Bill back for brand specific".
- Slide 17: "Deployed a customer experience success office (CESO) layer to work directly with brand teams"; "Built, owned and managed end-to-end marketing campaigns ops through Scalable marketing ops hub"; Indegene's "In-a-box solution".
- Slide 18: phased activation "Activate 0-3 Months / Accelerate 3-6 Months / Ace 6-12 Months".
- Slide 6: "Omnichannel Campaign Operations services including Demand Management, Advisory & Channel Management, Campaign Build & Execution".
  - **Note:** the deck uses the phrase "Omnichannel Campaign Operations", but the site must not use the acronym.
- Slide 46: "Set up Consent desk to monitor compliance , audit/ validate customer consents impacting Targeting for campaigns"; "DAM librarian services in EUCAN".
- Slide 30: "6 dedicated onsite resources localizing delivery, project management, and change management"; "'True factory' operations, with a Global Service Catalogue".
- Slide 59–61 image (`image172`, MAP Value Architecture):
  - Client Engagement Team: "Engagement Sponsor", "MSDM", "Campaign Lead", "Digital Consultant", "Solution Lead".
  - Delivery Team: "Digital & Tech Lead", "Ops Manager", "Solutions Lead", "MSPM | Campaign & Data Lead", "Data Enablement Lead | Website Lead".
  - Governance KPIs: Channel Operations "% Projects delivered", "% on-time completion", "Cycle time", "First time right", and others.
  - A good basis for a How-we-work "pod and governance" graphic. Rebuild it unbranded.
- Slide 63 image: role matrix "Campaign tech lead / Junior Developer / Developer / Senior Developer / Quality Analyst".

**Proprietary platforms and accelerators**
- Slide 10: "Campendium™-Indegene's proprietary centralized platform for on-demand campaign management".
- Slides 17, 37, 47: "Indegene's technology stack Campendium and MAP"; "EMCE-in-a-Box" (slide 47).
- Slide 20: "Indegene accelerators for QA & proofing".
- Slide 33: "Indegene IDP setup for campaign reporting".
- Slide 59–61 images: "NEXT Campaign Collaboration: MCE Planning, Deployment Calendar, Metadata Capture, Workflow Management, Integrated Reporting"; "CXQ®" digital score.
- **Check whether Campendium, NEXT and CXQ are still current brand names** before using them.

**Third-party platforms named (delivery experience)**
- Marketing automation and email: SFMC (throughout, including Journey Builder, Einstein Engagement Scoring on slide 3, and Web Studio on slide 9); Marketo (42–43); Eloqua (29).
- CRM and engagement: Veeva and Veeva iRep (4, 47); Verso suggestion engine (29).
- Events: Cvent (43).
- Analytics: GA4 + BigQuery (23); GA 360 (4, 9).
- Media and HCP channels: Doximity (38); DV360 (slide 65 image).
- Workflow and testing: monday.com and JIRA (20, 58); Litmus (63 image).
- Consent and identity: OneTrust, OneKey, DocCheck (59 image).
- **EventOps signal:** slide 43 is the only event proof in the deck: "Event platform integration(Cvent) with markets allowed client to scale up & produce more event efficiency". The results quoted next to it ("2% Increase in Conversion Rate", "5% Increase in HCP retention", "12% Increase in Brand Experience", "7% Increase in HCP Engagement") are not clearly tied to the Cvent work. They are Weak/Medium (see batch A).

**Compliance statements**
- Slide 2/21: "Dedicated infra for GDPR & HIPAA compliance"; "Implemented double opt-in features".
- Slide 66: "Ensured 100% compliance with GDPR and Pharma regulations in the content, data, and campaigns".
- Slide 70: "100% compliance adherence in AR" (adverse-event reporting).
- Slide 5: "Ensure infrastructure is compliant with HIPAA ecosystem".

**Certifications:** none in the deck. It has no Salesforce, Marketo, Veeva or ISO certifications, and no partner badges. That proof must come from elsewhere.

---

## 4. Cross-checks for other batches

- **Omni_Global_Email#1 (batch A, Use):** the CSAT, "0 issues", intake and QA content is the same as on Master#58 (BD, © 2021, medtech). Change batch A's status to "Use, pending attribution".
- **SFMC_Global_Email / _5 (batch D):** the master tags slide 2 as "Generic" and slide 21 as "Incyte". The case is Incyte.
- **Incyte cluster (batch C):**
  - The same program appears on slides 9/16, 10, 15, 17–19, 20, 21, 34–37 and 47.
  - The numbers differ between versions: content repurpose is "70%" (slide 19) vs "60% Reuse Of Campaign Material" (slide 37); cost per touchpoint is "75%" (slide 19); improved HCP engagement is "40%" (slide 37); campaign success rates are "28%" (slide 37).
  - Use one version only.
- **Amgen cluster (batches B, C, D):** slides 4, 11–14, 30, 31 and 32 all carry Amgen tags. Their savings numbers differ: "26% AOR savings" (slide 13) vs "40% savings achieved across AOR spends" (slide 31); "$50 Million Annual savings by 2025" (slide 13) vs "50+ Mn savings over 3 years" (slide 12).
- **Slides 24–27** carry the internal note "Sai to Confirm, probably AZ". Client attribution is unconfirmed (batch A).

## 5. Summary table (master-only content)

| id | Offering(s) | Best metric | Evidence | Preliminary |
|---|---|---|---|---|
| Master#58 | campaign-operations, marketing-operations | SLA chart, about 24–25 → about 13.5–14 days (complex); "40% Faster time to market"; "30% reduction in expedites/ excursions" | Medium (chart Strong as a visual) | Consider (Use once the attribution conflict with Omni_Global_Email is resolved) |
| Master#59-61 | omnichannel-strategy-orchestration, marketing-operations | none | Weak | Do Not Use as a case; Consider the MAP Value Architecture model as method content |
| Master#62 | marketing-operations, campaign-operations | 48,000 → 1,200,000 daily emails over a 45-day warm-up, 12 brands | Medium | Consider |
| Master#63 | marketing-operations | 38 users, 8 brands, 5 custom roles | Weak | Do Not Use as a case; Consider as a proof line |

## 6. Website-gap signals from the master deck

1. **Medtech proof:** Master#58 is the only medtech campaign-ops evidence in the archive.
2. **Deliverability and migration safety:** Master#62 (2024) is the only evidence. The site is silent on this topic.
3. **SLA tiers and agency transition:** these are shown as a chart only on Master#58. They support RFP-facing "how we transition" content.
4. **Operating model graphic:** the MAP Value Architecture (Organization / Routine / System / Governance) and the role matrices on slides 59–61 and 63 could become the How-we-work pod visual.
5. **Still no case for Media Planning & Operations, AI Search Optimization or EventOps.**
   - The master's media cases (slides 34–35, 38, 57, 64–65) are already in batch D.
   - Slide 43 (Cvent) is the only event signal.
   - Nothing covers AI search.
6. **Certifications:** none in the deck. Source them separately.
