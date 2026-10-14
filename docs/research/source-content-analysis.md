# Source Content Analysis: what OCO does, according to the original site

Source: `C:\Users\Piyush.Sharma\Projects\Indegene_website` (read-only). This is a static site plus a CMS seed (`backend/prisma/seed.js`). `site-pages.js` and `case-study-details.js` contain extractors and URL maps, not new copy. Citations use file names; `seed.js:N` means the line number.

Case-study short codes used below:

| Code | File | Topic |
|---|---|---|
| CS-PPI | `indegene revitalizes.html` | Mature PPI brand revitalization |
| CS-URO | `case-study-driving-1-9x-incremental-roi-...urology-b.html` | Urology brand, 1.9x incremental ROI |
| CS-DX | `case-study-omnichannel-lead-generation-...specialty-dia.html` | Lead generation for a specialty diagnostic test |
| CS-CV | `case-study-data-driven-omnichannel-strategies-boost-brand-performance.html` | Cardiovascular, digital-first transition |
| CS-DRE | `case-study-indegene-s-digital-rep-equivalence-model-...mature-drug.html` | DRE model for a mature CV drug near LOE |
| CS-EU | `case-study-a-global-pharma-increases-brand-sales-...analytics.html` | EU omnichannel analytics |
| CS-360 | `case-study-indegene-unlocks-360-customer-insights-...oncology-brand.html` | Oncology launch data unification |
| CS-RARE | `case-study-indegene-raises-awareness-and-diagnoses-rare-diseases-faster.html` | Pediatric rare disease |
| CS-NEURO | `case-study-indegene-drives-specialty-neurology-...whitespace-area.html` | MS launch in whitespace |
| CS-DIAB | `case-study-indegene-drives-new-to-brand-prescriptions-in-whitespace.html` | GLP-1 RA in whitespace |
| CS-ONC-M | `case-study-indegene-reactivates-inactive-hcps-for-a-mature-oncology-drug.html` | Metastatic breast cancer brand |
| CS-ONC-D | `case-study-indegene-reactivates-dormant-and-inactive-hcps-for-an-oncology-brand.html` | Dormant and inactive writers |
| CS-PAIN | `case-study-indegene-helps-to-regain-the-market-share-...pain-relief-portfolio.html` | Three pain brands, gain-share model |
| CS-OPH | `case-study-indegene-exceeds-co-promotion-forecasts-for-3-ophthalmology-brands.html` | Co-promotion takeover |
| CS-RLS | `case-study-indegene-revitalizes-sales-for-a-mature-rls-drug.html` | Mature Parkinson's/RLS drug |

---

## 0. Core diagnosis: why a visitor "could not establish what this business does"

The original site states *how* OCO works (governance, one operating model, accountability) far more often than *what* it does. Capability pages (`strategy.html` through `analytics.html`) and Why-Choose-Us pages (`by_role.html`, `by_function.html`, `by_channel.html`) are written in abstract operating-model language: "decision-ready operating brief", "roles, routing, and escalation logic". The concrete work only appears in the **15 case studies**, which describe real deliverables: HCP segmentation, medical writing, email, programmatic, EHR, VSRs, call-center concierge, CRM/MAP integration, control-group measurement and DRE.

The **older content layer** still sits in the CMS seed and search index. It is concrete: "end-to-end omnichannel campaign services across email, mobile, social media, and programmatic channels" (`seed.js:786`); "campaign management and digital marketing to MAP, QA, project management, and account management" (`seed.js:795`); specialist roles "SEO, SEM, social media, programmatic, QA, MAP, account manager, CESO, project manager" (`oco-navbar.js:46`); channels "SEO SEM PPC social media programmatic email WhatsApp SMS" (`oco-navbar.js:47`).

**Recommendation:** keep the original navigation and vocabulary. Fill each page with the case-study deliverables and the older concrete service lists.

---

## 1. Service taxonomy (in the business's own vocabulary)

### 1a. Taxonomy frames the source already uses

The source defines three overlapping frames. The new site should keep all three:

1. **Lifecycle capabilities (6):** Strategy, Planning, Orchestration, Execution, Measurement, Analytics. These are the top-nav "Capabilities" and "Journey Stage" items (`index.html` mega menu, `oco-navbar.js:96-106`). Full page titles: *Strategy and Operating Design*, *Planning and Program Design*, *Orchestration and Workflow Control*, *Execution and Activation*, *Measurement and Performance Visibility*, *Analytics and Optimization*.
2. **Engagement entry points (3):** By Channel, By Function(ality), By Role (`services.html` "Three ways to enter the model"; `seed.js:306-345`). Note that the current pages reuse these URLs for the Why-Choose-Us proofs: `by_role.html` holds Pharma-Native Expertise, `by_function.html` holds Compliance-by-Design, and `by_channel.html` holds Omnichannel Execution at Scale (`oco-navbar.js:108-113`). This double use confuses visitors.
3. **Service lines and case filter tags:** Campaign Operations (seed tag "Orchestration"), Platform Integration, Enablement, Data & Analytics, Automation, Performance Marketing (`casestudy.html:1272-1278`, `seed.js:10-17`). The seed services table defines four: Orchestration / Channel Execution; Platform Integration / Functional Delivery; Analytics & Data / Functional Delivery; Enablement / Role-Based Enablement (`seed.js:1165-1170`).

### 1b. Consolidated taxonomy: service line, services and deliverables, channels and platforms

**A. Audience and Omnichannel Strategy** (Capability: Strategy; tag: Data & Analytics)
- HCP segmentation by Rx/writing potential, digital affinity, payer/managed-care coverage, and specialty (CS-URO, CS-DIAB, CS-RLS, CS-OPH, CS-ONC-M, CS-CV, CS-RARE)
- Whitespace/greyspace HCP identification (21,000 in CS-URO; 150,000 universe in CS-DIAB; 30,000 in CS-RARE; 9,000 in CS-PPI; 1,065 in CS-RLS; 13,300 in CS-ONC-M)
- Personas and customer-journey design; channel orchestration plan (CS-URO "Customer Journey and Channel Orchestration"; CS-360 "personalized engagement journeys to move HCPs across the adoption funnel")
- Channel-mix and call-plan recommendations, frequency and cadence (CS-EU)
- Content strategy built on HCP personas (CS-360)
- Audience architecture, channel-role design, and KPI logic (`strategy.html`)
- Data used: proprietary data on "over 1.8 million HCPs and NPI-level data" (CS-CV, CS-NEURO); Invisage HCP Insights (CS-PPI, CS-URO)

**B. Content and Medical Communications** (Capability: Planning/Execution)
- Medical writing: "medical writers created campaigns on efficacy, safety, early diagnosis, patient profiles" (CS-ONC-D). Medical writers and designers or creative teams also appear in CS-OPH, CS-ONC-M and CS-RLS.
- Repurposing existing brand content into personalized assets (CS-DIAB)
- Content refreshes to combat fatigue (CS-PPI); A/B testing (CS-DX)
- Modular content flow and MLR coordination: "Launch readiness, MLR coordination, Modular content flow, Channel activation, Performance governance" (`index.html` chips; `seed.js:173`)
- Localization: "40+ languages" (`index.html`)
- Patient/caregiver campaigns (CS-RARE)

**C. Campaign Operations and Channel Activation** (Capability: Execution; tags: Campaign Operations, Performance Marketing)
- Email, including rep-triggered email (RTE) and RTF. CS-DIAB and CS-ONC-D cite RTE; CS-DIAB cites RTF. CS-PPI describes gratitude/loyalty waves and re-engagement waves.
- Programmatic media and banners (CS-URO, CS-PPI, CS-DIAB, CS-DX, CS-ONC-M, CS-ONC-D)
- EHR channels and EHR banners (CS-URO, CS-PPI; "HER" in CS-DIAB is likely a typo for EHR)
- Paid search, SEO, SEM/PPC (CS-PPI, CS-ONC-M, `oco-navbar.js:47`)
- Social media (CS-URO, CS-CV, CS-NEURO, CS-PAIN)
- Brand and unbranded microsites (CS-NEURO, CS-PAIN, CS-DIAB)
- Third-party portals, e.g. Doximity (CS-DIAB)
- Mobile, WhatsApp, SMS (`seed.js:786`, `oco-navbar.js:47`; Infobip partner at `seed.js:1143`)
- Retargeting, geo-targeting, target-list pruning (CS-PPI)
- Build, QA, proofing, release control, market deployment (`execution.html`). The industry pages claim "98% QA accuracy".

**D. Field and Virtual Engagement (Enablement)** (tag: Enablement)
- Virtual sales reps (VSRs): CS-DIAB, CS-ONC-D, CS-ONC-M, CS-DX ("avg. of 180 weekly call attempts and detail rate of 150%")
- Virtual medical/science liaisons. The source spells them "VSLs and MLSs" in CS-PAIN and uses MSLs in CS-ONC-M and CS-ONC-D.
- Tele and video detailing pilot; on-demand concierge; Click-to-talk (CS-NEURO)
- Lead qualification with "certified profiling/qualifying questions" and handoff of qualified leads to sales (CS-DX)
- Field insight and Next Best Action adoption by the field force (CS-360, "20% increase in Next Best Action adoption")
- Outsourced sales and marketing: "take over sales and marketing" (CS-OPH); "self-sustaining partner to limit client burden and infrastructure needs" (CS-OPH, CS-ONC-M); "marketing and sales operation hub" (CS-ONC-M)

**E. Events and Live Engagement** (see section 2; evidence is weak)
- Webinars (CS-ONC-M), "live meeting environments" (CS-PAIN), events as a channel (`index.html`, `by_channel.html`), partners Cvent, ON24 and SpotMe (`seed.js:1144-1146`)

**F. Platform Integration and Marketing Automation** (tags: Platform Integration, Automation)
- "Integrated an omnipresence CRM and marketing automation suite that enabled call conversion and automated campaigns" (CS-NEURO)
- "Executed integrated omnichannel campaigns through a marketing automation suite" (CS-PAIN)
- Data capture mechanisms for real-time optimization (CS-DIAB)
- Integration design that "connects CRM, automation, reporting, and workflow systems" (`seed.js:1167`)
- MAP setup (`oco-navbar.js:40` "Marketing Automation Setup"); platform readiness (`planning.html`)
- Partner ecosystem: Salesforce, Jira, Adobe, Microsoft, Infobip (`seed.js:1139-1143`, `index.html:739-746`)

**G. Measurement, Analytics and Optimization** (Capabilities: Measurement and Analytics; tag: Data & Analytics)
- Test-versus-control measurement: CS-NEURO (+12%), CS-ONC-D (+12%), CS-ONC-M (+20.6%)
- Digital Rep Equivalence (DRE): CS-CV, CS-DRE and CS-URO ("TRx per DRE 1.2"). Also called the Rep Equivalence Model (CS-OPH, CS-RLS).
- Customer Scoring, Channel Effectiveness model, promotional mix optimizer and scenario analysis (CS-EU)
- Next Commercial Data Warehouse unifying siloed data ("75K customer profiles unified", CS-360)
- KPI architecture, dashboards and reporting governance (`measurement.html`); next-best-action learning loops (`analytics.html`)
- ROI, NBRx, TRx, new-writer and PDE metrics (CS-URO, CS-DIAB)

**H. GenAI-enabled Operations** (see section 2): Prompt Library, Agentforce, Execution Support Layer (`genai.html`)

**I. Program Management and Governance** (Capabilities: Planning/Orchestration; Why-Choose-Us: Compliance-by-Design)
- Workflow architecture, calendars, approval and localization paths (`planning.html`)
- PMO, routing and escalation (`orchestration.html`)
- Account management, CESO and project management roles (`seed.js:795`, `oco-navbar.js:46`)
- Commercial models: gain-share (CS-PAIN); pilots extended into multi-year programs (CS-NEURO: 6 months to 2 years; CS-OPH: pilot extended to the entire portfolio)

---

## 2. Events and AI: everything the source says, with an evidence rating

### 2a. EventOps: evidence is WEAK

| Statement | Location |
|---|---|
| "Run coordinated activation across email, CRM, paid media, search, **events**, mobile, and field-connected engagement" | `index.html:859`, `seed.js:208` |
| "We coordinate email, CRM, paid media, search, **events**, mobile, and field engagement" | `by_channel.html:556` and meta description |
| "For email, CRM, media, social, search, mobile, and **event-connected programs**" | `services.html` (By channel) |
| Cvent: "Event technology capabilities that strengthen audience management, field engagement, and professional meeting execution" | `seed.js:1144` |
| ON24: "Digital event and webinar delivery that supports scalable education, audience insight, and measurable engagement outcomes" | `seed.js:1145` |
| SpotMe: "Enterprise event engagement technology designed to support premium digital experiences and richer audience interaction" | `seed.js:1146` |
| "Deployed emails, brand microsites, social media outreach, and **live meeting environments**, and fully trained VSLs and MLSs to proactively engage and train HCPs" | CS-PAIN |
| "educated and engaged HCPs through VSRs, MSLs, **webinars**, emails, SEO, programmatic ads" | CS-ONC-M |
| "Pilot test the effectiveness of tele, **video detailing**" | CS-NEURO |

The word "events" never gets a page, a heading, a metric or a description of what OCO actually does. There is no mention of congresses, speaker programs, symposia, registration, audience acquisition or post-event follow-up. **The source does not support any EventOps scale claim.** A defensible framing is "events and live/virtual engagement as an orchestrated channel", supported by the partner stack and two case studies (CS-PAIN and CS-ONC-M, where the business results were $45M and $14.2M incremental). Anything richer, such as the event lifecycle, event counts or congress support, needs input from the business owner. Flag this as an open content request.

### 2b. AI/GenAI: evidence is MODERATE for capability description and STRONG for AI/ML analytics IP

**GenAI page** (`genai.html`; `seed.js:482-740`):
- Positioning: "apply GenAI across content operations, insight generation, review readiness, and workflow support without separating AI from governance". The seed version reads "modular content production, insight generation, medical-review readiness, and workflow orchestration" (`seed.js:488`).
- Pills: compliance-aware operating model; modular content acceleration; insight-led orchestration. Applied layer: content adaptation, audience variants, workflow automation, channel personalisation. Martech Acceleration: "Create more campaign variants in less time / Scale personalised messaging across channels / Speed up optimisation and activation cycles".
- Three principles: **Grounded Generation** (outputs "anchored to approved source material, structured knowledge assets, and reusable components"); **Human-Governed Workflows** (brand, medical, operations and market teams "retain authority over release decisions"); **Production-Ready Deployment** (outputs "connected to content operations, campaign calendars, activation workflows, and delivery platforms").
- **Prompt Library**: "reusable, pre-validated prompts"; applies to "Segmentation, content, QA, deployment, analytics, and reporting across the full campaign lifecycle"; "**already in use across selected clients**". This is the only adoption claim (`seed.js:590`).
- **Agentforce**: "task routing across delivery roles; decision support tied to workflow state; clear escalation and exception paths; role-based checkpoints before activation". The source does not say this is Salesforce Agentforce, although Salesforce is listed as a partner. Confirm with the owner.
- **Interactive demo**: three modes (Prompt Library, Agentforce, Execution Support Layer providing "summaries, content lineage, and exception visibility"). The demo metrics (72/61/54%, 78/64/58%, 69/57/49%, `seed.js:663,680,697`) are unlabeled and illustrative. **Do not publish them as results.**
- Data band: "3 layers" (governed prompts, workflow design, AI-assisted delivery controls), "2" applied capabilities, "1" connected layer.

**AI/ML commercial IP in the case studies**, which is the strongest AI evidence and is tied to outcomes:
- **NEXT HCP Journey Optimization**, "proprietary AI powered" (CS-DIAB), recommending the "next best action" (CS-RLS). Also cited in CS-OPH, CS-PAIN, CS-RARE and CS-ONC-D.
- **HCP Smart Profile**, "proprietary AI powered", used to develop channel and content mix (CS-RARE)
- **Digital Rep Equivalence**, "a proven machine learning model that predicts the most efficient path for activating a physician to prescribe" (CS-CV)
- "proprietary IP powered by artificial intelligence (AI) and machine learning (ML)", "algorithms are continually learning from HCP engagements", 1.8M HCPs (CS-CV)
- **Invisage HCP Insights platform**, marked as a trademark (CS-PPI, CS-URO)
- **Customer Scoring** solution, Channel Effectiveness model, promotional mix optimizer (CS-EU)
- **Next Commercial Data Warehouse** (CS-360)

**Assessment:** the GenAI page reads as a framework with no outcomes. The AI story becomes concrete when GenAI (operations productivity) is joined with AI/ML targeting IP (NEXT, Smart Profile, DRE, Invisage, Customer Scoring), whose case-study outcomes are measurable. The site never connects the two, and connecting them is the best fix for "AI is bleak".

---

## 3. Credibility and scale statements

| Claim | Location | Reliability |
|---|---|---|
| 20,000+ campaigns executed/delivered | `index.html`, `seed.js:111,227` | Consistent across the source |
| 35+ global pharma clients / life sciences organizations | `index.html`, `seed.js:112,233` | Consistent |
| 300+ certified specialists | `seed.js:113` (hero stats only) | CMS only |
| 80+ countries supported | `index.html`, `seed.js:114,239` | **Conflicts with "60+ markets"** on the industry pages |
| 40+ languages | `index.html`, `seed.js:245` | Consistent |
| 42% average increase in HCP digital engagement; 3x faster launch cycles; 98% QA accuracy; 60+ markets | `biopharmaceuticals.html`, `medical-devices.html`, `animal-health.html`, `emerging-biotech.html` | Repeated without a source; treat as unverified |
| 1.8M HCPs, NPI-level data | CS-CV, CS-NEURO | Case-study backed |
| "10+ specialist roles", "6+ core functional capabilities" | `seed.js:363-364` | Structural, not proof |
| Partners: Salesforce, Jira, Adobe, Microsoft, Infobip, Cvent, ON24, SpotMe | `index.html:739-746`, `seed.js:1139-1146` | Logo strip labeled "Selected platform and delivery ecosystem" |
| Proprietary IP: NEXT HCP Journey Optimization, HCP Smart Profile, DRE, Invisage, Customer Scoring, Next Commercial Data Warehouse, Prompt Library, Agentforce | Case studies, `genai.html` | Strong |
| Testimonials (anonymous role attributions, e.g. "Head of Commercial Operations, Top-10 Global Pharmaceutical Company") | `index.html`, industry pages | Plausible but unverified |
| Seed testimonials "Stevie Wills", "Jack Daniels", "Maria Chen", etc. | `seed.js:1114-1119` | **Placeholders. Do not use.** |
| Contact email oco@indegene.com; footer "Delivering end-to-end omnichannel orchestration for life sciences organisations globally" | `seed.js:969-979` | Useful verbatim |

**Headline case-study outcomes**, the strongest proof on the site:
- $100M savings; sales force reduced from 800 to ~300 reps while TRx grew 9%; prescribing base +35% (CS-CV and CS-DRE)
- $87M incremental at 9.5x ROI; sales and marketing cost cut from 28% to 10.7% (CS-NEURO)
- $45M incremental over 2 years; 15,900 new HCPs (CS-PAIN)
- $23M in 10 months; 101,160 new writers; 130,000 NBRx (CS-DIAB)
- $28.4M from dormant and inactive writers (CS-ONC-D)
- $14.2M; +20.6% vs control (CS-ONC-M)
- 1.9x incremental and ~20.5x cumulative ROI; 99% reach; 3,767 new writers (CS-URO)
- 20% lower spend with 10% higher sales (CS-EU)
- $7M in 12 months; 13K+ HCPs (CS-RARE)
- 125% of lead goal; email open rates 4x benchmark (CS-DX)
- $4.2M; 3.5M touchpoints (CS-OPH)
- 32% Rx growth (CS-RLS)
- 1,715 new prescribers; 31,626 TRx (CS-PPI)
- 75K profiles unified (CS-360)

Data-quality flags: CS-PPI gives TRx as 7,525 in the body but 31,626 in the stats. CS-CV labels "500" as the sales force reduction from 800 to 300. CS-DIAB says 130,000 NBRx "within the first 6 months" in the body but "in 12 months" in the stats.

---

## 4. Original navigation and page hierarchy

**Utility top bar:** About Us, Leadership, Our Services, Case Studies (`seed.js:982-988`). Brand tagline: "FutureReadyHealthcare".

**Main nav:** Who We Serve | Capabilities | Why Choose Us | Case Studies | GenAI | Insights (external indegene.com blog) | About (external) | **Contact Us** CTA, plus search (`seed.js:38-46`, `index.html`).

**Mega menus** (each has a left list and a right "Explore … priorities" pane with three sub-links):
- **Who We Serve:** Pharmaceuticals (Sales and Commercial Leaders / Marketing and Brand Teams / Medical Affairs); Emerging Biotech (Leadership / Commercial and Brand / Medical and KOL); Medical Devices (Commercial / Marketing and Education / Analytics and Insights); Animal Healthcare (Commercial and Portfolio / Marketing and Veterinary / Analytics and Operations).
- **Capabilities ("Journey Stage"):** Strategy (Operating Brief, Audience Priorities, Investment Focus); Planning (Delivery Design, Workflow Planning, Launch Readiness); Orchestration (Operating Rhythm, Roles and Routing, Execution Control); Execution (Release Discipline, Channel Activation, Launch Assurance); Measurement (Performance Reporting, Outcome Visibility, Decision Cadence); Analytics (Performance Analysis, Decision Support, Optimization Priorities).
- **Why Choose Us ("Proof Points"):** Pharma-Native Expertise (Domain Expertise, Delivery Fluency, Business Impact); Compliance-by-Design (Built-In Governance, Embedded Controls, Business Impact); Omnichannel Execution at Scale (Connected Execution, One Operating Plan, Business Impact).

**Pages:** Home (hero, partner logos, operating reality, Why Choose Us cards, 4 stats, testimonials carousel, CTA); `services.html` (capability model overview: one intake, one delivery layer, one performance loop; by role/function/channel; Diagnose, Design, Govern, Learn); 6 capability pages; 3 proof pages; 4 industry pages; `genai.html`; `casestudy.html` (search, 6 filter tags, 15 cards) with 15 detail pages (Context, Intervention, Outcomes tabs); `contactus.html` (routes: Enterprise Advisory, Launch Readiness, Execution Quality, Careers, Media); `partner-access.html` and `briefing-room.html` (password-gated: corporate overview deck, product walkthrough demo, solution one-pager, `seed.js:1431-1455`).

**Footer** (`index.html`): Company (About Us, Contact, Careers) | Who We Serve (4) | Capabilities (Strategy, Planning, Execution, Analytics; Orchestration and Measurement are missing) | Resources (Case Studies, Insights, GenAI, Privacy). The CMS footer variant (`seed.js:1051-1095`) has a **Services** column: Orchestration, Platform Integration, GenAI Services, Analytics & Data.

**KEEP as the backbone:**
- The top-nav order and labels: Who We Serve, Capabilities, Why Choose Us, Case Studies, GenAI, Insights, About, Contact.
- The 6-stage capability spine (Strategy, Planning, Orchestration, Execution, Measurement, Analytics). This is the natural skeleton for the exploded lifecycle.
- The three Why-Choose-Us proofs and their names.
- The four segments and the role-based sub-entries.
- The case-study library with its 6 filter tags.
- Context, Intervention and Outcomes on case-study detail pages.
- The 20K / 35+ / 80+ / 40+ stat set.
- GenAI as a top-level nav item.

**IMPROVE:**
1. Add a "What we do / Services" layer under Capabilities that lists concrete services (section 1b, lines A-I), so stages map to deliverables.
2. Separate the Why-Choose-Us proofs from the By Role/Function/Channel URLs, and restore real By Channel, By Function and By Role service content from the older copy (`seed.js:777-795`, `oco-navbar.js:46-48`).
3. Give **Events** a visible home: a channel entry under By Channel and a lifecycle stage.
4. Present AI as one story: GenAI ops plus AI/ML targeting IP, with a link from the GenAI page to the IP case studies.
5. Map each case study to capability stages and show proof on each capability page.
6. Fix the footer gaps (Orchestration, Measurement) and the 60+ vs 80+ conflict.
7. Remove the placeholder testimonials and unlabeled demo metrics.

---

## 5. Proposed "where we come in" exploded workflow

The skeleton is the source's own spine. The home hero visual uses Strategy, Content, Governance, Governed Orchestration, Activation, Measurement (`index.html`), and `services.html` uses Diagnose, Design, Govern, Learn. Ten stages are proposed; each maps to one of the six capabilities.

| # | Stage (capability) | What OCO does | Services / IP / platforms | Evidence |
|---|---|---|---|---|
| 1 | **Brief and diagnosis** (Strategy) | Frame the commercial problem, constraints and success model; set KPI logic | Operating brief, KPI architecture, execution assessment | `strategy.html`, `services.html` 01 Diagnose; CS-OPH/CS-RLS (salesforce reprioritized, revenue decline) |
| 2 | **Audience and segmentation** (Strategy) | Identify whitespace HCPs; segment by Rx potential, digital affinity, payer access; build personas | Invisage, HCP Smart Profile, Customer Scoring, 1.8M HCP NPI data, AI/ML micro-segmentation; Prompt Library (segmentation prompts) | CS-URO, CS-DIAB, CS-RARE, CS-CV, CS-EU, CS-PPI, CS-RLS, CS-ONC-M |
| 3 | **Journey and channel-mix design** (Strategy/Planning) | Design HCP/patient journeys, channel orchestration plan, cadence and call plans | NEXT HCP Journey Optimization, Rep Equivalence Model, promo-mix optimizer | CS-URO, CS-DIAB, CS-PAIN, CS-OPH, CS-RARE, CS-EU, CS-360 |
| 4 | **Content and modular assets** (Planning/Execution) | Medical writing, creative, repurposing, personalization, localization (40+ languages) | Medical writers and designers; GenAI content adaptation and audience variants; grounded generation | CS-ONC-D, CS-ONC-M, CS-OPH, CS-RLS, CS-DIAB; `genai.html` |
| 5 | **MLR review and compliance** (Orchestration) | Coordinate MLR, approval and localization paths; human checkpoints | MLR coordination, Compliance-by-Design, Agentforce role-based checkpoints, Jira | `index.html` chips, `by_function.html`, `planning.html`, `genai.html` (case-study evidence: none explicit) |
| 6 | **Build, QA and release** (Execution) | Channel production, setup, proofing, QA, release control | QA/MAP specialists; Execution Support Layer; "98% QA accuracy" (unverified) | `execution.html`, `seed.js:795` |
| 7 | **Platform setup and integration** (Planning/Orchestration) | CRM and marketing automation integration, data capture, data-warehouse unification | Salesforce, Adobe, Microsoft, Infobip; Next Commercial Data Warehouse | CS-NEURO, CS-PAIN, CS-DIAB, CS-360 |
| 8 | **Omnichannel deployment and events** (Execution) | Activate email/RTE/RTF, programmatic, EHR, paid search/SEO, social, microsites, Doximity, mobile/SMS/WhatsApp; webinars and live meetings | Cvent, ON24, SpotMe (events); Infobip (messaging) | CS-URO, CS-PPI, CS-DIAB, CS-NEURO, CS-PAIN (live meetings), CS-ONC-M (webinars), CS-DX |
| 9 | **Field and virtual engagement** (Execution / Enablement) | VSRs, virtual MSLs, concierge, Click-to-talk, lead qualification, NBA for field | DRE; certified qualifying questions; self-sustaining sales and marketing hub | CS-DX, CS-NEURO, CS-ONC-D, CS-ONC-M, CS-PAIN, CS-OPH, CS-360 |
| 10 | **Measurement, analytics and optimization** (Measurement/Analytics) | Test vs control, DRE, channel effectiveness, ROI; continuous optimization, retargeting, list pruning, NBA | Customer Scoring, Channel Effectiveness, NEXT NBA; dashboards; Prompt Library (analytics/reporting) | CS-NEURO, CS-ONC-D, CS-ONC-M, CS-EU, CS-URO, CS-PPI, CS-RLS |

The loop closes back to stage 2 or 3 ("Learning feeds back into strategy, planning, orchestration, and execution", `analytics.html`). For the diagram, show each stage node with three facets: OCO role, IP/platforms, and proof (case-study chips with a headline metric). Mark stage 5 and the events part of stage 8 as needing richer source content.

---

## 6. Draft positioning (grounded in source language)

**One line:**
Indegene OCO runs omnichannel campaign operations for life sciences brands, from HCP strategy and content through MLR, activation and measurement, as one accountable delivery model.
(Sources: "end-to-end omnichannel campaign services", `seed.js:786`; "one accountable delivery model", `index.html`.)

**Expansion (2-3 sentences):**
We help pharma, biotech, medtech and animal health teams improve launch readiness, content flow, approval discipline, channel activation and performance visibility (`index.html`). Proprietary AI/ML IP (NEXT HCP Journey Optimization, HCP Smart Profile, Invisage, Digital Rep Equivalence) shapes who to reach and how. Medical writers, campaign operators, virtual reps and analysts then execute across email, programmatic, EHR, social, search, mobile, events and the field, with GenAI and human checkpoints built into the workflow. Proof: 20,000+ campaigns, 35+ life sciences organizations, 80+ countries, 40+ languages.

**Service pillars:**
1. **Audience and Journey Strategy**: segment HCPs by Rx potential and digital affinity, find whitespace, and design journeys and channel mix with NEXT, Smart Profile and Invisage.
2. **Content and MLR Operations**: medical writing, modular and localized assets, and MLR coordination built in through Compliance-by-Design.
3. **Omnichannel Campaign and Event Activation**: build, QA and deploy across email/RTE, programmatic, EHR, search, social, mobile, webinars and live meetings.
4. **Field and Virtual Engagement**: virtual sales reps, virtual MSLs, concierge and lead qualification that augment or extend the field force.
5. **Platform Integration and Automation**: CRM and marketing automation integration, data capture and unified data warehouses, on Salesforce, Adobe and partner platforms.
6. **Measurement, Analytics and GenAI Optimization**: test vs control, Digital Rep Equivalence, channel effectiveness and next best action, accelerated by Prompt Library and Agentforce.

---

## Open questions for the business owner
1. EventOps scope: congresses, speaker programs, virtual events? Volumes? What is the actual role with Cvent, ON24 and SpotMe?
2. Is Agentforce the Salesforce product, deployed by OCO? Which clients use Prompt Library?
3. Which number is correct: 80+ countries or 60+ markets? What is the source for the 42% / 3x / 98% figures?
4. Can named or attributed testimonials replace the anonymous and placeholder ones?
5. Are there MLR-specific metrics (cycle time, first-pass approval) to support the Compliance-by-Design claims?
