# Case library review: final recommendation (internal)

**For:** practice owner, Omnichannel Campaign Operations, a practice of Indegene
**From:** case study director (content strategy)
**Date:** 8 October 2026
**Inputs:** `00-brief.md`; analyst batches A–E (`assessments/`); `content/case-studies.json` (15 live cases); `content/offer.json`; `content/services.json` and `content/eventops.json` (current proof slots); `docs/repositioning/00-client-decisions.md`; `src/templates/pages-proof.mjs`. Every metric in sections 2 and 4 was re-checked against the extracted source text (`scratchpad/cs/txt/<file>.txt`).

**Client names appear only in "client (internal)" notes. Never publish them.**

## The decision in one paragraph

The library holds about 75 cases in 53 files. Reconciled, that is **63 distinct cases**. **Six earn a place on the site.** The site's 15 live cases are all brand-outcome stories: Rx, revenue, ROI. None proves the thing the practice sells first, which is running operations: intake, build, QA, release, service levels, markets and transitions. The six fill that gap. Four of the live cases repeat stories other live cases tell better, or sit outside the offer, so they retire. **Final site set: 17 cases (11 kept + 6 new).** After this, EventOps and AI Search Optimization still have no proof. Nothing in the library can honestly fill them.

| | Count |
|---|---|
| Library files reviewed | 53 (plus the 73-slide master deck) |
| Distinct library cases after merging duplicates | 63 |
| Library cases recommended: **Use** | 6 |
| Library cases: **Consider** (reserve, enrichment or proof lines) | 18 |
| Library cases: **Do Not Use** | 39 |
| Live site cases kept / retired | 11 / 4 |
| **Final site total** | **17** |

---

## 1. Case Study Assessment

**How to read this table.**
- Evidence uses the analysts' scale. Strong = a measured result with a baseline or timeframe. Medium = measured, but missing one of those. Weak = outputs, targets, ranges or nothing.
- Where analysts disagreed, the recommendation shown is the reconciled one, and the rationale says why.
- "= master n" means the same text is on that slide of `Case Studies.pptx`.
- Offering slugs follow `content/offer.json`.

### 1a. Selected (Use)

| # | Source id(s) | Short title | Anonymized descriptor | Capability (offering) | Evidence | Rec. | Rationale |
|---|---|---|---|---|---|---|---|
| L01 | SFMC_EUCAN_All#1 (= master 45–46) | Centralized campaign operations hub, 25+ markets | a top-10 global pharma company | marketing-operations; campaign-operations | Medium-Strong | **Use** | This is the only consistent multi-market proof with an SLA, a CSAT and a market count. It is from 2023 and matches the Marketing Operations promise almost word for word. |
| L02 | SFMC_Global_Email_6#1 (= master 29) | Mid-year switch from an incumbent vendor | a global life-sciences company | campaign-operations | Medium | **Use** | It is the best build, QA and release proof in the library, and it answers the RFP question "what happens when we switch to you?" It has a 3-month timeframe. |
| L03 | SFMC_Global_All_7 (winner) + _12 + _13 + _3 + _6 (= master 9–10, 15–19, 37, 47) | Marketing operations built and run for a launch portfolio | a mid-size multinational biopharma company | marketing-operations; campaign-operations | Medium | **Use (conditional)** | It is the fullest "built from zero, then run" story, with volumes and speed. Its figures conflict between the tellings, so publish only after they are reconciled (section 4C). |
| L04 | Germany Repatha C360 Case Study (winner) + SFMC_EU_Email_2 (= Segment-wise HCP Engagement) + SFMC_Global_Email_3 (mechanism) | Segment-led HCP journeys, four waves in 12 months | a global biotech company's cardiovascular brand in a major EU market | campaign-operations; omnichannel-activation | Medium | **Use** | It is the only case with a documented release process (waterfall count, seed lists, UAT, sign-off, post-go-live audit), per-wave data and Veeva tasks handed to the field. It is EU proof. Analysts agree. |
| L05 | SM_US_All#1 (= master 57) | NPI-level media for a multi-brand eye care launch | a leading pharma company in the US | media-planning-operations | Medium-Weak | **Use** | It is the only case that shows planning plus data buying (8 data providers negotiated, one chosen). Media Planning & Operations has no proof at all today. The method leads; the metrics support it. |
| L06 | SM_EUCAN_All#1 (= master 66) | HCP consents from a LinkedIn campaign in 7 countries | a non-branded neuroscience education platform for HCPs | media-planning-operations; marketing-operations | Medium | **Use (conditional)** | It runs from media to consent to owned channels, with a 2-month timeframe (2023). The stated CTR does not reconcile, so fix it before publishing. |

### 1b. Reserve, enrichment or proof lines (Consider)

| # | Source id(s) | Short title | Anonymized descriptor | Capability | Evidence | Rec. | Rationale |
|---|---|---|---|---|---|---|---|
| L07 | Omni_Global_Email#1 (= master 20, tag "Incyte", © 2022) **and** Master#58 (tag "BD", © 2021) | Intake and QA governance transition (attribution contested) | a global biopharma company **or** a US-headquartered global medical device company | campaign-operations; marketing-operations | Medium (contested) | **Consider: hold** | Both slides carry the same "CSAT improved from 3/5 to 4.5/5", "0 issues reported", "Monday-JIRA Request Flow" and the same waterfall image. Publish neither until the deck owner names the client. If it is BD, Master#58 becomes the first medtech operations case and the reserve for L02. |
| L08 | Marketo_Global_Email#1 + Marketo_Global_All#1 (= master 42–43) | Marketo run hub, 400+ campaigns, 8+ markets | a global pharma company | campaign-operations; marketing-operations | Medium (internal conflicts) | Consider: proof lines | L01 tells the same run-hub story better. This one is from 2021, and its slide gives both ">95%" and ">97%" delivery and both "40%" and "35%" savings. Use "400+ campaigns" and "8+ markets" only as aggregated scale, once confirmed. |
| L09 | SFMC_Global_All_5 (winner) + _4 + SFMC_EU_All (= master 11–14, 31) | Global omnichannel service center, 30+ markets | a top-20 global biopharma company | marketing-operations | Medium-Weak | Consider: reserve | It has the strongest scale, but the scope is content-led (not owned), the results date from 2017–2020, the figures conflict between tellings, and the "$50M" savings are a forecast. Never publish the $200M deal value or the "instead of an RFP" remark. |
| L10 | SFMC_Global_All_11 (= master 34–36) | Media operations for an oncology launch | a mid-size US biopharma company | media-planning-operations | Weak | Consider: obtain KPIs | It is the best written description of media buying decisions ("anchor media buying decisions"), but it has no metrics. Same client as L03, so never publish both. |
| L11 | SFMC_Global_All_8 (= master 23, tag "GenMab", 2023) | Consent and data foundation for a launch | a US mid-size biotech preparing a launch | marketing-operations | Weak | Consider: enrich live case | It is **likely the same engagement as the live `oncology-co-commercialized-launch`**. That is an inference from the Genmab tag, the co-commercialized launch and the retired `dlbcl-launch-…` slug in `redirects.json`; confirm it. If confirmed, add its consent, MDM and GA4/BigQuery detail to that case. |
| L12 | SFMC_Global_Email_5 = SFMC_Global_Email (D2/D18; = master 21, 2) | Consent, opt-out and message-fatigue rules | a global biopharma company in Europe | marketing-operations | Weak-Medium | Consider: capability copy | The capability is relevant, but nothing has a baseline and the "$100,000+ year/country" method is unknown. A "Generic" reissue circulates the same numbers. Use it as capability description only, with no metrics. |
| L13 | Generic_Global_Email#3 (= Different Complexities) | High-complexity medical and commercial HCP journey | a global biotechnology company | omnichannel-activation | Medium | Consider: explainer only | It has a good benchmark (open rate 40% vs 18%), but it is the same brand as L04 in a second market. Publishing both would identify the client. Use it only in an unbranded "complexity tiers" explainer. |
| L14 | Generic_Global_Email#2 (= Different Complexities) | Conference promotion journey (UK) | a global biotechnology company | event-operations (adjacent) | Medium | Consider: obtain attendance | It shows event promotion and follow-up, not running the event. It needs registration and attendance figures. Same client as L04. |
| L15 | EU_HCP_All#1 (= master 22) | EU launch hub across 10 markets | a US biopharma company launching in Europe | marketing-operations | Weak | Consider: obtain actuals | Every metric is labelled "Key Outcomes Expected". Publishing them as results would invent outcomes. |
| L16 | Omni_EU_All#1 (= master 40–41) | Rare-disease awareness, EU paid and owned channels | a rare-disease biotech | media-planning-operations | Medium | Consider: reserve | Reach and frequency only ("110k+ targeted HCPs" sits oddly next to "very small" HCP group). No timeframe. |
| L17 | SFMC_APAC_All#1 + SM_Global_All#1 (= master 32, 49–53) | Osteoporosis disease awareness in 5 APAC markets | a global biotech company | campaign-operations; media-planning-operations | Weak (conflicting) | Consider: reserve | **The same program told twice with different numbers:** 155Mn vs 104M impressions, 7Mn vs 15M video views, 10K vs 2,500+ risk checks. It is patient-facing, reach only, and needs the numbers reconciled. |
| L18 | SM_EU_All#1 (D12; = master 64–65) | HCP community enrolment, 3-phase media (EU5) | a global pharma company's HCP education community | media-planning-operations | Medium | Consider: reserve | It is benchmarked, but the metric-to-platform mapping is ambiguous and "2,700+ registrations" vs "1100 unique reach" contradict each other. The program name identifies the client. |
| L19 | SM_EUUK_All#1 (D10; = master 67) | Paid social geo-targeted around 4 congresses | a specialty pharma company | media-planning-operations (event-adjacent) | Medium-Weak | Consider: proof line | Per-congress figures reconcile. It is congress amplification, **not EventOps proof**. Possible one-line proof on the media page. |
| L20 | SMSE_EU_All#2 (D9; = master 56) | Patient and caregiver social for a rare blood disorder | a rare haematology brand in Europe | media-planning-operations | Medium-Weak | Consider: reserve | Patient direct-to-consumer, no year, no spend. |
| L21 | DigSer_Global_All#8 | Paid search CTR and CPC vs benchmark (US/UK) | a life-sciences brand (TBC) | media-planning-operations | Medium-Strong | Consider: proof line | Timeframe (Apr '23–May '24) and benchmark, but no client, audience or objective. Confirm who delivered it (Indegene digital services, not necessarily the practice). |
| L22 | Search_Global_All#1 (= master 54) | France search and display funnel | TBC | media-planning-operations | Medium | Consider: blocked | No context. If it belongs to the patient-recruitment deck (likely), it becomes Do Not Use. "12%" does not reconcile with 1.9K/18K. |
| L23 | Omni_Global_All#3 (= master 24–27) | Persona playbook for a late-lifecycle brand | a global pharma company | lifecycle-optimization | Weak | Consider: obtain results | The client is unconfirmed ("Sai to Confirm, probably AZ"). It would become a lifecycle story only with in-market results. |
| L24 | Master#62 (image, © 2024) | IP warming: 48,000 to 1,200,000 emails a day in 45 days, 12 brands | a global life-sciences company | marketing-operations | Medium | Consider: proof module | This is the newest material and the only deliverability evidence. "Email performance maintained: 98%" is undefined, and the figures were read from an image (they cannot be checked against text). |

### 1c. Not for the site (Do Not Use)

| # | Source id(s) | Short title | Capability | Evidence | Rec. | Rationale |
|---|---|---|---|---|---|---|
| L25 | SFMC_Dox_Omni#1 (= master 38–39) | Rare-disease awareness channel mix | omnichannel-activation; media | Weak | Do Not Use as a case | It is very likely the live `pediatric-rare-disease-awareness`, and its results slide is missing. Use it to enrich that case's channel detail once confirmed. |
| L26 | Generic_Global_Email#1 | Simple HCP journey (Italy) | campaign-operations | Weak-Medium | Do Not Use | Tiny scale (122 sends). It can only be the "simple" tier in the L13 explainer. |
| L27 | SFMC_Global_All_9 (= master 30) | Japan service activation | campaign-operations | Weak | Do Not Use | Its figures are labelled "Benchmarks Set for Value Creation", not results. The "2 months to activate" detail can feed method copy. |
| L28 | SFMC_Global_All_10 (= master 33) | Eye-care relaunch operations center | marketing-operations | Weak | Do Not Use | Only "Key Outcomes Expected", and slide 2 is missing. |
| L29 | SFMC_Global_All = SFMC_Global_All_2 (= master 5–6) | Advisory-to-operations path | (mostly web/CMS) | Weak | Do Not Use | Web/CMS work is not owned. No outcomes. A brand name runs through it. |
| L30 | SFMC_EU_Email (= IncyteEU_EmailPlaybook) | Interactive email playbook | method | None | Do Not Use | Marked "For limited distribution within Incyte only". Use it internally as a method source only. |
| L31 | SFMC_Global_Email_7 (= Lilly EULAR Journey Design_v2) | Post-congress newsletter design | campaign-operations | None | Do Not Use | A design document for 33 HCPs, with no results. **Not EventOps proof.** |
| L32 | SFMC_Global_Email_2 (D5; = master 3) | SFMC capability map | marketing-operations | Weak | Do Not Use | A generic capability slide. Its ranges are stock figures (D19): the same ranges as SFMC_Global_Email_3. Never cite them. |
| L33 | Multi_Global_All#1 (= master 48) | Martech blueprint | marketing-operations | Weak | Do Not Use | Advisory deliverable with no measured result. |
| L34 | Master#59–61 | "Work We Have Done in Past" gallery | method | Weak | Do Not Use | It mixes clients, shows visible brand names, a third client's proposal screenshot and an employee's name. Rebuild the MAP value-architecture model unbranded (section 5). |
| L35 | Master#63 (image, © 2021) | Custom SFMC roles and permissions | marketing-operations | Weak | Do Not Use as a case | Scope counts only (38 users, 8 brands, 5 roles). Use as an RFP security FAQ line. |
| L36 | Omni_Global_All#1 | Customer-engagement vision workshops | omnichannel-strategy-orchestration | Weak | Do Not Use | Duplicates L37. No result. |
| L37 | Omni_Global_All#2 | Multichannel planning and activation playbook | omnichannel-strategy-orchestration | Weak | Do Not Use | The analyst said Consider; reconciled to Do Not Use because there is no adoption metric and the client is unconfirmed. Revisit if adoption numbers appear. |
| L38 | Omni_Global_All#4 | Brand website content analytics | not owned | Weak | Do Not Use | Content/web strategy, no metrics. |
| L39 | Omni_Global_All_2#1 (= master 44) | "Outside-in" campaign-ops strategy | strategy | Weak | Do Not Use | A possible prequel to L08. No result. |
| L40 | PaRec_Global_All#1 (= master 73) | Clinical-trial patient recruitment | not owned | Medium (inconsistent) | Do Not Use | Off-offer. "67%" vs 50% time saving. Pass to the clinical team. |
| L41 | SM_EUCAN_Omni#1 (D17; = master 72) | Trial recruitment scope | not owned | None | Do Not Use | A scope slide with no results. |
| L42 | SMSE_EU_All#1 (D8; = master 55) | ADHD integrated campaign | media | Weak | Do Not Use | Its numbers and text are reused from L43, and 21K+13K+30K ≠ "70k". |
| L43 | SM_Global_All_2#1 (D15; = master 71) | Copay awareness, direct to consumer (2019) | media | Weak | Do Not Use | 2019, branded creative, no registrations reported. |
| L44 | SM_USUK_All#1 (D16; = master 69–70) | Diabetes patient community | not owned | Medium | Do Not Use | Community management is off-offer. |
| L45 | SM_EU_All_2#1 (D13; = master 68) | Osteoporosis awareness on Meta (Bulgaria) | media | Medium-Weak | Do Not Use | One small market. CTR does not reconcile (141K/5M = 2.8%, not 5.8%). Supporting evidence only for L17. |
| L46 | SEO_Global_All#1 | Corporate-site SEO with schema | ai-search (adjacent) | Medium | Do Not Use (now) | The analyst said Consider. Reconciled: SEO is not an owned offering, and `services.json` bars SEO cases as AI Search proof. Held as input for Indegene's AI search specialists. |
| L47 | SEO_Global_All_2#1 | HCP e-commerce SEO | ai-search (adjacent) | Medium | Do Not Use (now) | Same reason as L46. |
| L48 | SEO_US_All#1 | Consumer vaccine site SEO | ai-search (adjacent) | Medium-low | Do Not Use | Advisory only, consumer audience. |
| L49 | SEO_USEU_All#1 | Off-page link building | not owned | Medium-low | Do Not Use | Off-audience client and a commodity tactic. |
| L50–L63 | DigSer_Global_All #1, #2, #3, #4, #5, #6, #7, #9, #10, #11, #12, #13, #14, #15 (14 cases; #8 is L21) | SEO traffic, rankings, migration recovery, content-optimization process | ai-search (adjacent) | Weak to Strong | Do Not Use (now) | Classic SEO from 2018–2024. These are not AI-search results and must not be relabelled as such. #4, #9 and #10 (dated before/after, rich results, featured snippets 2 → 31) and #15 (the 6-stage content-optimization process) are the reserve set for the AI search specialists. #12 names the client's site, and #10, #11, #13 and #14 name disease sites on the slides. |

Rows L50–L63 group 14 single-slide SEO cases from one deck. Each was assessed individually in batch A, and the reasons apply to every one.

**Analyst disagreements reconciled**
- **Omni_Global_Email:** batch A said Use. Batch E found the attribution conflict, so it is now **Consider: hold** (L07).
- **SEO and DigSer:** batches A and B said Consider. Reconciled to **Do Not Use (now)**. This is a scope decision, not a quality one (see section 5).
- **SFMC_EU_All vs SFMC_EUCAN_All:** batch B preferred EUCAN. Agreed: L09 is held in reserve.
- **SFMC_Dox_Omni:** this is enrichment for the live pediatric case, not a new case. Analysts agree.

---

## 2. Recommended Website Case Studies

### 2a. The six new cases, and why each earns a place

| Rank | Case | Problem → solution → outcome | Evidence | Enterprise and RFP relevance | Differentiation from the 15 live cases |
|---|---|---|---|---|---|
| 1 | **L01: One campaign operations hub for 25+ markets** | Siloed content, campaign and data services → one hub with tool-driven intake, data standards and a consent desk → ">97% SLA Compliance", "> 4/5 CSAT Score Since Start Of Engagement", "25+ Markets Supported", "81% Growth In Project Uptake" (SFMC_EUCAN_All, slide 1) | Medium-Strong. Year 1 framing; "uptake" has no baseline. | Highest in the library: SLA, CSAT, markets and consent governance are what evaluators score. | No live case shows SLAs, CSAT or multi-market operations. |
| 2 | **L02: Mid-year vendor switch** | Incumbent vendor failing → shadow, take over build and QA, then improve → "40% improvement in time to market achieved in just 3 months of on-boarding", "0 Post-deployment issues" (SFMC_Global_Email_6, slide 1) | Medium. Timeframe given; no TTM baseline. | Directly answers transition-risk questions in RFPs. | The only transition story. Proves build, QA and release. |
| 3 | **L04: Segment-led HCP journeys, four waves** | Awareness by segment → branching journeys, Veeva tasks, a documented QA and release process → "60K Send Outs", "28% Open Rate", per-wave data Oct '21–Oct '22 (Germany Repatha C360, slides 2–4) | Medium. Timeframe and per-wave data; no benchmark. | Shows how releases run, in a European market, with field coordination. | The only European activation proof and the only documented release process. |
| 4 | **L03: Launch-ready marketing operations** | Disjointed infrastructure and overloaded marketers → liaison layer, offshore hub, platforms, a 12-month ramp → "75+ Campaign Projects", "50% Faster Time-to-Market", "75% Reduction in Cost per Touchpoint" (SFMC_Global_All_7, slide 3) | Medium. No baselines, and the tellings conflict. | Launch speed and cost per touchpoint matter to procurement. It also proves the delivery-liaison model (owner decision 4). | Live launch cases (MS, oncology co-commercialized) show outcomes, not the operations behind them. |
| 5 | **L05: NPI-level media for an eye care launch** | 62k-HCP launch universe → planning, data-provider negotiation, NPI targeting → "Out of 8 different DMPs we were able to get the match ratio of 99.2%… with lower CPM price" (SM_US_All, slide 1) | Medium-Weak. No period, spend or benchmark. | It is the only proof that the practice plans media and negotiates data buys (owner decision 3). | The first case for Media Planning & Operations. Paid channels in live cases are only tags. |
| 6 | **L06: 2,100 HCP consents in 2 months** | Low visibility for an HCP site → LinkedIn program across 11 HCP profiles in 7 countries → "2.1K Form fills (Consents)" in "2 Months (year 2023)" (SM_EUCAN_All, slide 1) | Medium. CTR does not reconcile. | European consent acquisition under GDPR is a live concern for EU marketing ops. | It links media to consent and owned channels; no live case covers consent. |

**Publish order:** L01 and L02 first (cleanest), then L04 and L05. L03 and L06 go once their flags are resolved.

### 2b. Decision on each of the 15 live cases

The live cases come from Indegene's published case studies (each `sourceFile` is an indegene.com HTML file). They carry the only revenue and Rx proof, so most stay. Four go: they repeat a stronger live case or sit outside the offer.

| Live case (slug) | Decision | Why |
|---|---|---|
| cardiovascular-digital-first-transition | **Keep** (absorbs the next row) | The strongest cardiovascular outcome case: 35% prescribing base, 9% TRx. |
| cardiovascular-loe-digital-rep-equivalence | **Merge into the digital-first case, then retire** | The same "$100M saved" sits in both (existing flag). If analytics confirms one engagement, add "HCP coverage increased by 30%" to the digital-first case as a result. If not, retire it anyway: it is the weaker telling, and its field-resizing detail carries a scope flag. 301 to `/case-studies/cardiovascular-digital-first-transition/`. |
| urology-whitespace-primary-care | **Keep** | 1.9x incremental ROI; Omnichannel Activation featured; offer group 02 card. |
| type-2-diabetes-nbrx-whitespace | **Keep** | $23M in a stated 10 months. |
| multiple-sclerosis-launch-whitespace | **Keep** | The best measurement story (12% vs control). |
| ophthalmology-co-promotion | **Retire** | It repeats RLS and PPI ("field force moved to launches, mature brand, Digital Rep Equivalence"). It measures against forecast only and has an open "took over sales" scope flag. It may also be the same client or portfolio as new L05 (eye care), so retiring it removes that identification risk. 301 to `/what-we-do/lifecycle-optimization/`. |
| pain-relief-portfolio-market-share | **Keep** | $45M over 2 years and the only gain-share model. Interim EventOps proof (live meetings, flag stays). |
| pediatric-rare-disease-awareness | **Keep, enrich** | Add the L25 channel detail (programmatic, Doximity, EHR, dashboards) once same-program status is confirmed. |
| oncology-dormant-writer-reactivation | **Retire** | It repeats the metastatic breast cancer case (mature oncology, reassigned reps, reactivated writers, control group). The MBC case wins: stated period (1 year), larger control lift (20.6%), and it carries the operations-hub and webinar angles the site needs. **Fallback:** if legal will not clear the acquired-brand detail on MBC, swap them (keep this case, retire MBC). 301 to `/case-studies/metastatic-breast-cancer-reactivation/`. |
| metastatic-breast-cancer-reactivation | **Keep** (rename the slug and drop the indication if legal requires) | See the row above. |
| restless-legs-syndrome-mature-brand | **Keep** | Lifecycle featured; offer group 04 card. |
| ppi-mature-brand-revitalization | **Keep, re-home** | It moves from Campaign Operations featured to Lifecycle "also". Its proof is a brand outcome, not build and release. |
| eu-channel-mix-optimization | **Keep** | The only live European case. Strategy featured. |
| oncology-co-commercialized-launch | **Keep, enrich, re-home** | It moves from Marketing Operations featured to Strategy "also". Its result is data unification. If confirmed as the same engagement as L11, add L11's consent and GA4/BigQuery detail. The NEXT data-warehouse flag stays. |
| specialty-diagnostic-lead-generation | **Retire** | Its proof is lead qualification by office outreach, which was retired from the offer ("Lead qualification was retired from the practice offer"). 301 to `/case-studies/`. **Side effect:** the Industry filter is left with one value (see section 3). |

**Final site set: 17 cases.**
- **Kept (11):** cardiovascular-digital-first-transition, urology, type-2-diabetes, multiple-sclerosis, pain-relief, pediatric-rare-disease, metastatic-breast-cancer, restless-legs, ppi, eu-channel-mix, oncology-co-commercialized.
- **New (6):** L01–L06.
- **Retired (4):** cardiovascular-loe, ophthalmology, oncology-dormant, specialty-diagnostic. Keep them in the RFP compendium if the owner wants. Add the 301s to `content/redirects.json`.

**Effect on totals.** Reported incremental revenue and sales falls from $208.8M across 7 programs to **$176.2M across 5**. The ophthalmology $4.2M and oncology-dormant $28.4M leave. The $100M saving is still counted once. Update any homepage or RFP copy that quotes the old totals.

---

## 3. Website Mapping

### 3a. One primary home per case

**Filter values** follow `pages-proof.mjs`:
- `service` is an offering slug.
- `therapy` is free text, shared across cases.
- `stage` must be one of Launch, Growth, In-market, Mature or Pre-LOE.
- `industry` must be a key of `INDUSTRY_LABELS`.

| Case | Status | Primary home (offer group → page → slot) | Cross-placement (reason) | `services` (filter) | `therapyArea` | `stage` | `industry` | Capability demonstrated |
|---|---|---|---|---|---|---|---|---|
| L01 Campaign operations hub, 25+ markets | New | 03 Marketing & Media Ops → `/what-we-do/marketing-operations/` → **featured** | **Offer group 03 card** on the homepage, /what-we-do/ and the mega menu (replaces "75,000 customer profiles"). Reason: it is the group's best operations proof. | marketing-operations, campaign-operations, omnichannel-strategy-orchestration | Multiple therapy areas | In-market | pharma | Intake, SLAs, data standards, consent desk, multi-market hub |
| L02 Mid-year vendor switch | New | 01 Campaign & Event Ops → `/what-we-do/campaign-operations/` → **featured** (replaces PPI) | **Offer group 01 card** (replaces PPI). Reason: the group promises "built, checked, released"; this proves it. RFP page transition section (proof line). | campaign-operations, marketing-operations, omnichannel-activation | Multiple therapy areas (verify) | In-market | pharma | Transition, build/QA takeover, release quality |
| L04 Segment-led HCP journeys | New (2 files + 1 mechanism merged) | 01 → `/what-we-do/campaign-operations/` → **also** | `/what-we-do/omnichannel-activation/` **also**. Reason: the only European proof of Veeva tasks handed to the client's field team. | campaign-operations, omnichannel-activation, omnichannel-strategy-orchestration | Cardiovascular | In-market | pharma | Documented QA and release, wave-by-wave maturity, field coordination |
| L03 Launch-ready marketing operations | New (5 files merged) | 03 → `/what-we-do/marketing-operations/` → **also** | How we work `#team`: the liaison layer plus offshore hub, as a model illustration (no metrics there). Reason: it is the only evidence of the people model. | marketing-operations, campaign-operations, omnichannel-activation | Multiple therapy areas | Launch | pharma | Platform activation, integrations, 12-month ramp, launch speed |
| L05 NPI-level media, eye care launch | New | 03 → `/what-we-do/media-planning-operations/` → **featured** (replaces "Proof in preparation") | None | media-planning-operations | Ophthalmology | Launch | pharma | Planning, data-provider negotiation, NPI targeting, execution |
| L06 HCP consents via LinkedIn | New | 03 → `/what-we-do/media-planning-operations/` → **also** | None. Mention it in Marketing Operations consent copy as text only, without a card. | media-planning-operations, marketing-operations | Neurology | In-market | pharma | Paid social to consent capture, GDPR |
| urology-whitespace-primary-care | Existing | 02 → `/what-we-do/omnichannel-activation/` → featured | Offer group 02 card (unchanged) | unchanged | Urology | In-market | pharma | Four-channel activation, ROI |
| pediatric-rare-disease-awareness | Existing, enriched | 02 → omnichannel-activation → also | None | unchanged | Rare disease | Launch | pharma | Activation for a small population |
| type-2-diabetes-nbrx-whitespace | Existing | 01 → campaign-operations → also | **Homepage featured.** Reason: it has a stated period ($23M in 10 months). | unchanged | Diabetes | In-market | pharma | Multichannel whitespace activation |
| eu-channel-mix-optimization | Existing | 02 → `/what-we-do/omnichannel-strategy-orchestration/` → featured | None | unchanged | Multiple therapy areas | In-market | pharma | Channel effectiveness and mix |
| cardiovascular-digital-first-transition | Existing (merged) | 02 → strategy → also | **Homepage featured** (unchanged) | unchanged | Cardiovascular | Growth | pharma | Digital-first operating model |
| oncology-co-commercialized-launch | Existing, re-homed | 02 → strategy → also | None | unchanged | Oncology | Launch | pharma | Unified HCP view, personas |
| multiple-sclerosis-launch-whitespace | Existing | 03 → marketing-operations → also | **Homepage featured.** Reason: the control-group measurement is the site's best outcome method. | unchanged | Neurology | Launch | pharma | CRM and marketing automation integration, test vs control |
| restless-legs-syndrome-mature-brand | Existing | 04 → `/what-we-do/lifecycle-optimization/` → featured | Offer group 04 card (unchanged) | unchanged | Neurology | Mature | pharma | Mature-brand reversal |
| ppi-mature-brand-revitalization | Existing, re-homed | 04 → lifecycle → also | None (leaves the offer group 01 card and the homepage) | unchanged | Gastroenterology | Mature | pharma | In-flight optimization on a mature brand |
| metastatic-breast-cancer-reactivation | Existing | 04 → lifecycle → also | `/eventops/` **also** (unchanged). Reason: webinars are the only EventOps-adjacent evidence. | unchanged | Oncology | Mature | pharma | Operations hub, reactivation vs control |
| pain-relief-portfolio-market-share | Existing | 01 → `/eventops/` → featured (**interim**, flags stay) | Lifecycle FAQ "managed brand operations" (text) | unchanged | Pain and inflammation | Mature | pharma | Gain-share, live meetings |

**`site.json → featuredCases.home` and `.menu`:** cardiovascular-digital-first-transition, multiple-sclerosis-launch-whitespace, type-2-diabetes-nbrx-whitespace. The four offer-group cards then carry two operations proofs (L02, L01) and two outcome proofs (urology, RLS), so the homepage shows no case twice. Today urology and PPI each appear twice.

### 3b. Offering coverage after the change

| Offer group | Offering | Featured proof | Also | Status |
|---|---|---|---|---|
| 01 Campaign & Event Ops | Campaign Operations | L02 (new) | L04, type-2-diabetes | **Covered**, now with operations proof |
| 01 | **EventOps** | pain-relief (interim proxy) | metastatic-breast-cancer | **Gap remains.** No case shows a webinar, virtual or hybrid event, congress support or speaker program run on Cvent, Zoom, Microsoft Teams, ON24 or SpotMe. L14, L19 and L31 are promotion around events, not delivery. |
| 02 Strategy & Activation | Omnichannel Strategy & Orchestration | eu-channel-mix | cardiovascular-digital-first, oncology-co-commercialized | Covered |
| 02 | Omnichannel Activation | urology | pediatric-rare-disease, L04 (cross) | Covered; first European proof |
| 03 Marketing & Media Ops | **Media Planning & Operations** | L05 (new) | L06 (new) | **Newly covered**, but thin: no spend, period or business outcome yet. Confirm that Indegene bought the media, not only the data. |
| 03 | Marketing Operations | L01 (new) | L03, multiple-sclerosis | **Covered**, now with SLA, CSAT and market proof |
| 04 Growth & Visibility | Lifecycle Optimization | restless-legs | ppi, metastatic-breast-cancer | Covered |
| 04 | **AI Search Optimization** | none ("Proof in preparation" stays) | none | **Gap remains.** The library has classic SEO only (L46–L63). Do not relabel it. |

### 3c. Template and data changes the mapping needs

These are for whoever edits the site. This review changes no other file.
1. **Industry filter.** After the diagnostics case retires, every case is `pharma`. Hide the Industry select when it has fewer than two values. When L07 (medtech) clears, it will matter again.
2. **Library description and hero.** The `proofIndex` description says outcomes are "incremental sales, new writers, NBRx, TRx and ROI". Add "speed to market and service levels" so operations cases fit.
3. **Trademark note.** The `namesPlatform` regex does not match Veeva, Marketo, LinkedIn, Meta or SFMC, so the trademark note would not show on L02, L04 or L06. Extend the regex.
4. **Empty IP list.** The case page always renders "Proprietary IP". New cases may have an empty `ip` list, or "Campendium" only if that name is still current. Hide the block when the list is empty.
5. **New `region` values.** Add "Europe" for L01, L04 and L06, and "United States" for L05. Today 14 of 15 cases have `region: null`.
6. **Redirects.** Add 301s for the 4 retired slugs. Update `services.json` proof blocks (campaign-operations, marketing-operations, media-planning-operations, lifecycle-optimization) and the offer.json cards for groups 01 and 03.

---

## 4. Case Study Transformation Recommendations

Copy is drafted in the site voice. Every figure is quoted from the source and verified against the extracted text. Items marked **[verify]** must be cleared before publishing. Platform names are given only as they appear on the source.

### 4A. L01: One campaign operations hub for 25+ markets

- **Website title (43 chars):** One campaign operations hub for 25+ markets
- **Client (website):** A top-10 global pharma company, across European markets.
  - Do not use "EUCAN", the Nordics, Switzerland or Austria with the year: together they identify the client.
  - Client (internal): Takeda.
- **Challenge:** Content, campaign, data and insight services ran in separate silos. HCPs got a different experience in each channel. The client wanted one partner to set up and run its omnichannel operations across its European markets.
- **Approach:**
  - **Campaign operations:** One tool-driven briefing and intake process. Web operations coordinated across several vendors. Personalized campaigns with dynamic content. New capabilities added as markets asked for them.
  - **Data operations:** One taxonomy and a single source of truth for campaign data. Channel and impact reporting. Compliant web analytics and campaign tracking.
  - **Customer operations:** Global segmentation adapted per market, with digital-affinity scores. A consent desk that audits and validates consents before they drive targeting.
  - **Across markets:** Templates and reuse, one set of standards, quarter-on-quarter volume planning, and an omnichannel strategy role that orchestrates next best actions.
  - Digital asset library services ran alongside as supporting work **[verify who delivered them; the Content team is not owned]**.
- **What we delivered:** A centralized operations hub for campaign build and execution, data and consent, serving 25+ markets.
- **Impact** (SFMC_EUCAN_All.txt, slide 1, under "Engagement Highlights"):
  - ">97% SLA Compliance"
  - "> 4/5 CSAT Score Since Start Of Engagement"
  - "25+ Markets Supported"
  - "81% Growth In Project Uptake"
- **Verify flags:**
  - The highlights sit beside the heading "Post Year 1 Of Engagement". Confirm they are year-1 figures.
  - Define "project uptake" and its baseline.
- **Key capability:** Marketing Operations (intake, SLAs, data, consent).
- **Scale and complexity:** 25+ markets; four towers (channel, data, customer and consent, content support); several vendors.
- **Channels and technologies:** Email, web, dynamic content, web analytics. No platform is named on the source.
- **Visual:** A hub diagram with the four towers around a central intake, plus a KPI row (SLA, CSAT, markets).
- **Needs from the owner:**
  - Client approval.
  - Whether the engagement is still running in 2026.
  - Campaign volume per quarter.
  - SLA definition (turnaround tiers).
  - Team size and locations.
  - Whether "81%" may be published without a baseline. If not, drop it.

### 4B. L02: Mid-year vendor switch, 40% faster in 3 months

- **Website title (56 chars):** Vendor switch mid-year, 40% faster to market in 3 months
- **Client (website):** A global life-sciences company.
  - Drop "healthcare and nutrition".
  - Client (internal): Bayer, 2022.
- **Challenge:** The incumbent vendor was not delivering quality campaigns consistently. The switch had to happen mid-year without moving the campaign calendar. A queue of recurring journeys was running inaccurately, and the transition carried a high cost.
- **Approach** (three phases, as on the source: Ace, Accelerate, Innovate):
  - **Ace:** We shadowed the live journeys and automations before taking over. We completed onboarding, took over build and QA from the client's team, and delivered campaigns while handling urgent requests in parallel.
  - **Accelerate:** With the client, we ran a gap analysis, reported on the inefficiencies in agreed KPIs and fixed them. We optimized existing journeys.
  - **Innovate:** We ran a platform gap analysis. We automated Veeva suggestions from HCP actions through SFMC and the Verso suggestion engine.
- **What we delivered** (slide 1):
  - "200+ Emails"
  - "20+ Non-BAU requests"
  - "10+ Improvements implemented"
  - "optimized / fixed 8 already existing journeys"
- **Impact** (SFMC_Global_Email_6.txt, slide 1):
  - "40% improvement in time to market achieved in just 3 months of on-boarding"
  - "65% increase in intake quality achieved in partnership with client stakeholders"
  - "0 Post-deployment issues"
  - "100% post go live quality maintained by Indegene since transition"
- **Verify flags:**
  - The baseline and definition of "time to market" and "intake quality".
  - The period covered by "200+ Emails".
  - The slide header reads "Eloqua Migration – Storage Solutions Provider". This is template residue; do not use it.
- **Key capability:** Campaign Operations (transition, build/QA takeover, release quality).
- **Scale and complexity:** Mid-year cutover; recurring journeys; Veeva integration. Markets are not stated.
- **Channels and technologies:** Email journeys; SFMC; Veeva; Verso (as on the source).
- **Visual:** A three-phase transition timeline with the handover point marked, plus a KPI strip (40%, 65%, 0 issues).
- **Needs from the owner:**
  - Client approval.
  - The TTM baseline (days before vs after).
  - Markets and brands covered.
  - Confirmation of "Verso" as the engine name.
  - Engagement status.

### 4C. L03: Launch-ready marketing operations for a mid-size biopharma

- **Website title (58 chars):** Launch-ready marketing operations for a mid-size biopharma
- **Client (website):** A mid-size multinational biopharma company with oncology and immunology brands.
  - Do not add the dermatology launch, the JV launch, "$3Bn+" or launch dates.
  - Client (internal): Incyte. Never publish this case alongside L07, L10 or L12.
- **Challenge:** The marketing and data infrastructure was disjointed. Problems with the marketing automation platform produced ineffective campaigns and a fragmented customer experience. Marketers were overloaded with operational and administrative work.
- **Approach** (SFMC_Global_All_7, slide 2):
  - **Months 0–3:** We activated the platforms (Campendium and the marketing automation platform), an offshore marketing operations hub, and a client-facing success office working directly with brand teams. On the site, call this "delivery liaisons" (owner decision 4).
  - **Months 3–6:** We ran 25 multi-touch journey campaigns for 3 brands, end to end: asset build, journey, deployment, monitoring, reporting and optimization.
  - **Months 6–12:** We integrated Veeva with the marketing automation platform and the data lake. We consolidated web technology and added next-best-action and content-affinity analytics. We onboarded more brands and markets.
- **What we delivered** (slide 3):
  - "75+ Campaign Projects"
  - "10+ Journey Templates"
  - "35 Reusable Web Blocks"
  - "4+ Integration"
- **Impact** (SFMC_Global_All_7.txt, slide 3):
  - "50% Faster Time-to-Market"
  - "75% Reduction in Cost per Touchpoint"
  - "36% Cost Savings compared to agency spend"
  - "18% Marketer's bandwidth freed up"
  - Speed (SFMC_Global_All_13.txt, slide 1): "Supersonic Launch of within 6 Weeks of Engagement Start Date" (garbled on the source). Draft: "The first brand launched within 6 weeks of the engagement start." **[verify]**
- **Verify flags (conflicting figures):**
  - **Launch count:** _13 says "2 Commercial Launch within 6 Months + 1 Legacy brand migration"; _12 says "3 Commercial launch In just 6 months with 1 migration".
  - **Brand count:** 3 brands (slide 2) vs "6+ Brands*".
  - **Reuse:** "70% Content Repurpose" (_7) vs "60% Reuse" (_12). Do not publish reuse at all: it is a content metric.
  - No percentage has a baseline. Confirm the 12-month measurement window.
- **Key capability:** Marketing Operations (platform activation, integrations, an operations hub with liaisons).
- **Scale and complexity:** 3+ brands, US then new markets, 4+ integrations, a 12-month ramp.
- **Channels and technologies:** Email journeys, web, Veeva; SFMC (per the file and _12/_13); Campendium (Indegene's).
  - **[verify Campendium is still a current product name]**
- **Visual:** A 12-month ramp (0–3, 3–6 and 6–12 months), plus a team model (liaisons onsite, offshore hub).
- **Needs from the owner:**
  - Client approval.
  - Reconciled launch and brand counts.
  - Baselines for the 50%, 75%, 36% and 18% figures.
  - The method behind "vs agency spend".
  - Team size.
  - Confirmation that the case can run without "Campendium" if that name is retired.

### 4D. L04: Segment-led HCP journeys, four waves in 12 months

- **Website title (49 chars):** Segment-led HCP journeys, four waves in 12 months
- **Client (website):** A global biotech company's cardiovascular brand in a major EU market.
  - Never name Germany, the molecule class, the brand or "hyperlipidemia" together with the dates.
  - Client (internal): Amgen.
- **Challenge:** The brand wanted to stay top of mind with HCPs, with messages matched to how well each segment knew and used the therapy.
- **Approach:**
  - **Segments:** Three HCP segments: regular prescribers, HCPs who were aware but prescribed rarely, and HCPs who were unaware or prescribed competitors.
  - **Branching journeys:** A newsletter journey for each segment. The HCP's choice of topic decides the next email, and non-openers get a different sequence.
  - **Field coordination:** Veeva tasks pass engaged HCPs to the client's field team.
  - **Release process:** Each wave ran the same steps: brief, build and configure, tagging and business rules, waterfall count validation, seed-list tests, user acceptance testing, marketer sign-off, scheduled send, post-go-live audit.
  - **Team:** The brand team worked with a campaign operations manager and an offshore build team.
- **What we delivered** (Germany Repatha C360 Case Study.txt, slide 4):
  - Four waves between Oct '21 and Oct '22.
  - Per wave: 2,556–3,704 HCPs targeted, 3–4 segments, 4–6 touchpoints, 18–31 emails and 3–24 webpages.
  - Features added wave by wave: A/B testing, triggered sends, Einstein STO, preference centre, Veeva tasks, instantaneous Veeva tasks, video tracking.
- **Impact:**
  - Slide 2, "KEY FACTS": "60K Send Outs", "28% Open Rate", "3.2% Click Rate", "300+ Lead Generations", "4.2K+ HCPs Interactions/Wave".
  - Slide 4: wave send-outs of 15,131 + 11,388 + 17,708 + 16,015 = 60,242, which is consistent with "60K".
  - Open rate 26% in one wave and 28% in the other three.
- **Verify flags:**
  - Wave labels are out of order in the export ("Wave 2, Wave 3, Wave 1 … Wave 4"). Confirm the order before showing a 26% → 28% trend.
  - Define "lead generation".
  - "4.2K+ interactions/wave" exceeds HCPs per wave. Present it as interactions, not HCPs.
  - No benchmark exists.
- **Key capability:** Campaign Operations (documented QA and release), with Omnichannel Activation (Veeva tasks).
- **Scale and complexity:** 4 waves, about 60,000 send-outs, up to 31 emails and 24 webpages in a wave.
- **Channels and technologies:** Email, webpages, Veeva tasks, Einstein STO (as on the source).
- **Visual:**
  - A wave timeline with the features added in each wave and the KPIs of each wave.
  - The release swimlane (brief → build → waterfall/seed/UAT → sign-off → send → audit). This is the strongest workflow graphic in the library.
- **Needs from the owner:**
  - Client approval.
  - The confirmed wave order.
  - The lead definition.
  - A German HCP email benchmark or the client's prior rates.
  - Any field or Rx follow-through.
  - Confirmation that L13, L14 and L26 (the same client) stay unpublished.

### 4E. L05: NPI-level media for a multi-brand eye care launch

- **Website title (49 chars):** NPI-level media for a multi-brand eye care launch
- **Client (website):** A leading pharma company launching several eye care brands to US HCPs.
  - Say "eye care", not "dry eye". A dry-eye multi-brand launch with a date can identify the client.
  - Client (internal): not named on the source.
- **Challenge:** Launch several brands to a target universe of 62,000 HCPs. Build awareness for each brand, grow share among current writers, and activate non-writers and competitor switches.
- **Approach:**
  - **Plan:** Media planning and benchmarking against the top competitors.
  - **Data:** We negotiated data CPMs with 8 data management platforms and chose the one with the best match to the HCP list at a lower CPM.
  - **Launch:** Goal-setting, campaign set-up and simulation before launch. Ad copy was finalized before launch **[verify who wrote it; content is with Indegene's Content team]**.
  - **Run:** Execution and monitoring with NPI-level targeting on programmatic and social.
- **What we delivered:** One plan across the portfolio, a selected data partner, and live programmatic and social campaigns targeted at NPI level.
- **Impact** (SM_US_All.txt, slide 1):
  - "match ratio of 99.2% from one of the DMP with lower CPM price"
  - "Achieved 99%+ of the match rate"
  - "Average Programmatic CTR% – 0.36%"
  - "Average Social CTR% - 1.02%"
  - "Average Cost Per Click – $4.25"
  - "Achieved individual brand goals and improved perception" (not quantified; do not use as a headline)
- **Verify flags:**
  - 99.2% vs "99%+": use 99.2% with its context.
  - No period, spend, benchmark or writer outcome.
  - **Confirm that Indegene bought the media (not only the data)** before the page says "planned, bought and run".
- **Key capability:** Media Planning & Operations.
- **Scale and complexity:** A multi-brand portfolio, 62,000 HCPs, 8 data providers evaluated.
- **Channels and technologies:** Programmatic, social. No platform names on the source.
- **Visual:** A five-stage approach strip and a data-provider selection graphic (8 evaluated → 1 chosen; match rate vs CPM).
- **Needs from the owner:**
  - Client approval and the year.
  - Period and spend band.
  - Reach against the 62,000.
  - CTR benchmarks.
  - Any writer or new-to-brand result.
  - The size of the CPM saving.
  - Confirmation it is not the retired ophthalmology client.

### 4F. L06: 2,100 HCP consents in 2 months across 7 countries

- **Website title (49 chars):** 2,100 HCP consents in 2 months across 7 countries
- **Client (website):** A non-branded neuroscience education platform for HCPs, in Europe and Canada.
  - Client (internal): "a Neuroscience Institute"; sponsor unknown.
- **Challenge:** Raise the platform's visibility with targeted HCPs and bring them to its website.
- **Approach:**
  - **Targeting:** We researched HCP interests in neurological disorders and targeted 11 HCP profiles, from psychiatrists and neurologists to GPs and psychiatric nurses.
  - **Content:** Ad copy came from existing website content and repurposed global survey findings.
  - **Formats:** Video, carousel and static ads promoted educational content and congress participation.
  - **Compliance:** The program ran under GDPR.
- **What we delivered:** A 2-month LinkedIn program in 7 countries that fed consented HCPs to the website's educational content.
- **Impact** (SM_EUCAN_All.txt, slide 1):
  - "Duration: 2 Months (year 2023)"
  - "1.2M" impressions, "32K" ad clicks, "2.1K" form fills (consents), "7.8%" engagement, "4.2%" average CTR, "$3.15" average CPC
  - "Garnered over 2,000 subscriptions to the educational content segment on the website."
- **Verify flags:**
  - 32K ÷ 1.2M = 2.7%, not the 4.2% stated. Reconcile, or drop the CTR.
  - The slide notes that metrics are "restricted due to the cookie consent policy". Keep that caveat.
- **Key capability:** Media Planning & Operations, feeding Marketing Operations (consent).
- **Scale and complexity:** 7 countries, 11 HCP profiles, 2 months.
- **Channels and technologies:** LinkedIn (as on the source).
- **Visual:** A funnel: 1.2M impressions → 32K clicks → 2.1K consents.
- **Needs from the owner:**
  - Client type and approval.
  - The CTR fix.
  - Spend, or cost per consent.
  - Whether the consents flowed into CRM or email (this would complete the media-to-operations story).

---

## 5. New Website Knowledge / Content Recommendations

Each item below has evidence in the library. Case ids refer to section 1.

| # | Recommendation | Evidence (case ids) | Where on the site |
|---|---|---|---|
| 1 | **An operations proof band:** SLA compliance, CSAT, markets supported, release quality. Use only approved, single-source figures: ">97% SLA", "> 4/5 CSAT" and "25+ markets" (L01); "0 post-deployment issues" (L02). Do not add CSAT from L07 or L08 until attribution and conflicts are settled. | L01, L02 (L07, L08 pending) | Campaign Operations and Marketing Operations pages; RFP page; How we work |
| 2 | **"How we take over from your current vendor".** A transition method in three phases: shadow, take over build and QA, then improve. Typical windows: "2 months consultative transition" (L07); "3 months of on-boarding" (L02); "0-3 Months" activation (L03); "2 Months - Change Management & Service Activation" (L27). | L02, L03, L07, L08 ("Risk-Free Migration Approach"), L27 | RFP page (transition section); How we work; Campaign Operations FAQ |
| 3 | **"How a release runs".** Brief → build → waterfall count validation → seed-list test → UAT → marketer sign-off → scheduled send → post-go-live audit. The current "Proofing and QA" and "Consent and release control" lines are claims; this makes them concrete. | L04 (slide 3), L07 (seed lists, multipoint QA, suppression waterfall), L31 (release timeline) | Campaign Operations: a process diagram |
| 4 | **Complexity tiers and SLA refinement:** simple, medium and complex builds, each with its own turnaround. | L07 (SLA chart by tier; numbers read off bars, approximate), L13/L14/L26 (tier framing) | Campaign Operations FAQ; RFP. Publish tier names only until the SLA data is confirmed. |
| 5 | **Intake mechanics:** a standard briefing template, tool-driven intake, client workflow tool connected to ours, automated request notifications. | L01, L07 ("Monday-JIRA Request Flow"), L08 ("Campaign Briefing Template", "RPA") | Marketing Operations "Intake and workflow" (replaces the current verify flag) |
| 6 | **Consent operations** as a named capability: a consent desk that audits consents before targeting; capture and validation through MDM with sync to CRM and email; double opt-in; preference-based opt-out; paid consent acquisition. | L01, L11, L12, L06, L33 (gap finding) | Marketing Operations: a new "Consent operations" item; RFP data-protection answers |
| 7 | **Deliverability and safe migration:** IP warming from 48,000 to 1,200,000 emails a day over 45 days across 12 brands. | L24 (© 2024; image only) | Marketing Operations proof module, **after** "98%" is defined and the figures are confirmed in the source deck |
| 8 | **Access and data governance:** custom platform roles and PI access control ("38 Users Impacted", "8 Brands Supported", "5 Custom Roles Created"). | L35 | RFP security FAQ; How we work |
| 9 | **The people model:** delivery liaisons working with brand teams, a campaign operations manager, and an offshore build team. Regional hubs with local studios where a market needs high-touch service. | L03 ("CESO" layer), L04 (Brand Team ↔ Campaign Operations Manager ↔ Indegene Offshore Team), L09 ("multiple regional hubs… Local Studio") | How we work `#team`. This matches owner decision 4. Rebuild the L34 MAP value-architecture model (roles, routines, systems, governance KPIs) unbranded as the graphic. |
| 10 | **A shared operations center with bill-back:** central budget pays for infrastructure, brand-specific work is billed back, and "once available to one brand/team, it's available to all". | L03 cluster (_6 slide 1) | Marketing Operations "Operations hub" explainer; RFP commercial-model note (legal check) |
| 11 | **Platforms we run (delivery experience):** SFMC (Journey Builder, Einstein STO), Marketo, Veeva, GA4 with BigQuery, monday.com and JIRA, Litmus. Eloqua appears only as template residue (L02 header), so do not list it. | L01–L04, L08, L11, L35 | Marketing Operations; RFP. Add the trademark note. |
| 12 | **Recurring client problems to use as solution narratives:** (a) switching vendors without losing a release (L02, L07, L08); (b) siloed content, campaign and data operations across markets (L01, L03, L09); (c) launching with no martech or consent foundation (L03, L11, L15, L28); (d) consent gaps limiting reach (L01, L06, L11, L12, L33); (e) overloaded brand marketers (L03, "18% Marketer's bandwidth freed up"). | as listed | Problem-led intros on offering pages; RFP "situations we handle" |
| 13 | **Media method:** select data partners on match rate and CPM; phase campaigns from awareness to traffic to enrolment; report against benchmarks. | L05, L18, L19 | Media Planning & Operations "How we plan" |
| 14 | **EventOps:** nothing new can be published. Ask the EventOps lead for one case with registrations, attendance and follow-up on Cvent, Zoom, Microsoft Teams, ON24 or SpotMe. Webinar invite, reminder and post-event journeys exist only in the confidential playbook (L30), so use them as internal method notes only. | gap (L14, L19, L31 are adjacent only) | EventOps placeholder stays |
| 15 | **AI Search:** nothing publishable. Indegene has a dated SEO track record (L46–L63, 2018–2024; featured snippets 2 → 31 in DigSer#10). The owner should decide whether a "search foundations" line belongs on the page. If it does, the AI search specialists should own it. Never present SEO results as AI-answer visibility. | gap | AI Search page keeps "Proof in preparation" |
| 16 | **Certifications:** none appear anywhere in the library. RFP evaluators expect Salesforce, Veeva or ISO credentials, so source them separately. | absence (batch E) | RFP page; trust band |
| 17 | **Proprietary names:** check whether Campendium, NEXT Campaign Collaboration, CXQ and EMCE-in-a-Box are still current before any of them appears on the site. | L03, L34 | All pages |

---

## 6. Redundancy Check

| Cluster | Members | Winner | Why it wins | How the others are used |
|---|---|---|---|---|
| Incyte operations program (2020–22) | SFMC_Global_All_3, _6, _7, _11, _12, _13; Omni_Global_Email; SFMC_Global_Email_5 (= SFMC_Global_Email); SFMC_EU_Email (playbook) | **_7 (L03)** | It is the fullest telling with the most volumes. | _12 (effectiveness) and _13 (6-week milestone) are merged in as supporting evidence. _3 (problem → fix table) and _6 (funding model) become method content. _11 is held for media KPIs; Omni_Global_Email is held for attribution; _5 becomes capability copy; the playbook is internal only. **Only one Incyte case on the site.** |
| Amgen cardiovascular journeys | Germany Repatha C360; SFMC_EU_Email_2 (= Segment-wise HCP Engagement); SFMC_Global_Email_3; Generic_Global_Email #1–#3 (= Different Complexities) | **Germany C360 (L04)** | Per-wave data, a 12-month timeframe and a documented process. | SFMC_EU_Email_2 supplies the segment personas and branching logic. _3 supplies the rep-trigger mechanism (its ranges are not citable). The Generic files become an unbranded complexity-tier explainer only. |
| Amgen global hub | SFMC_Global_All_4, _5, _9; SFMC_EU_All; SFMC_APAC_All; master 11–14, 30–32 | none (L09 held) | The scope is content-led, the figures conflict, the data is from 2017–20, and the savings are a forecast. | "30+ markets" can become an aggregated scale point if approved. Never combine Amgen details with L04. |
| Campaign-operations run hubs | SFMC_EUCAN_All; Marketo_Global_Email (+ Marketo_Global_All); SFMC_EU_All | **SFMC_EUCAN_All (L01)** | Newest (2023), internally consistent, with SLA and CSAT. | Marketo supplies aggregated scale ("400+ campaigns", "8+ markets") once its delivery and savings conflicts are fixed. |
| Vendor transitions | SFMC_Global_Email_6; Master#58; Marketo "Risk-Free Migration" | **SFMC_Global_Email_6 (L02)** | Clean attribution and a timeframe. | Master#58 is held. If BD is confirmed, its SLA-tier chart becomes the supporting visual for item 2 in section 5 and the first medtech operations case. |
| Contested QA and CSAT proof | Omni_Global_Email (Incyte, 2022) vs Master#58 (BD, 2021) | **none until resolved** | The same CSAT, "0 issues", intake flow and waterfall image appear under two client names. | Publish neither. Never quote "3/5 to 4.5/5" anywhere until resolved. |
| Media proof | SM_US_All; SM_EUCAN_All; SM_EU_All; SM_EUUK_All; DigSer#8; Search_Global_All; Omni_EU_All; SFMC_Global_All_11 | **SM_US_All (L05)**, with **SM_EUCAN_All (L06)** as the second | L05 is the only case with planning and buying; L06 is the only one ending in consent with a timeframe. | SM_EU_All, SM_EUUK_All and DigSer#8 are reserve proof lines. Omni_EU_All and _11 are held for KPIs. Search_Global_All is blocked. |
| Osteoporosis disease awareness | SFMC_APAC_All; SM_Global_All; SM_EU_All_2; DigSer #10, #11, #13 | none | Patient-facing reach; the two APAC tellings conflict (impressions 155Mn vs 104M). | Held (L17). The rest are not used. |
| Reused paid-social numbers | SMSE_EU_All#1; SM_Global_All_2 | none | "21K FB / 13K programmatic" appear in both. | Both dropped. |
| Stock metric ranges | SFMC_Global_Email_2; SFMC_Global_Email_3 | none | The same "7-10%" and "5-7%" ranges appear in both. | Never cite them. |
| Live cardiovascular "$100M saved" | cardiovascular-digital-first-transition; cardiovascular-loe-digital-rep-equivalence | **digital-first** | Stronger outcomes and growth framing. | The LOE case retires. Its 30% coverage is merged in only if analytics confirms one engagement. |
| Live mature-brand reactivation | oncology-dormant-writer-reactivation; metastatic-breast-cancer-reactivation; ophthalmology-co-promotion; restless-legs; ppi | **restless-legs** (featured), with **ppi** and **metastatic-breast-cancer** as supporting | Clearest comparison method; a stated period; the operations-hub angle. | oncology-dormant and ophthalmology retire (they stay in the compendium). |
| Live rare disease vs library | pediatric-rare-disease-awareness; SFMC_Dox_Omni | **live case** | It has the outcome. | Dox becomes channel detail. |
| Live oncology launch vs library | oncology-co-commercialized-launch; SFMC_Global_All_8 (likely) | **live case** | It has the outcome. | _8 becomes consent and data detail once confirmed. |
| Exact duplicates (brief) | Different Complexities = Generic_Global_Email; IncyteEU playbook = SFMC_EU_Email; Lilly EULAR = SFMC_Global_Email_7; Segment-wise = SFMC_EU_Email_2; SFMC_Global_All = _2; master deck = individual files (61 of 73 slides) | individual file | n/a | Reviewed once. |

---

## Risks & approvals

1. **Client approval for every new case.** The six new cases come from internal sales decks that carry client tags (Takeda, Bayer, Incyte, Amgen) or unnamed clients. The live cases are already public on indegene.com. Treat each new case as unapproved until the account lead confirms written consent.
2. **Client identification.**
   - Do not combine details that point to a client: top-10 + "EUCAN" (L01); Germany + cardiovascular + molecule class + dates (L04); "dry eye" multi-brand launch (L05); the Incyte "$3Bn+", JV launch and dermatology details (L03).
   - Publish only one case per client: one Incyte, one Amgen.
   - The 4 retired live cases also remove one possible same-client overlap (ophthalmology vs L05).
3. **Conflicting figures to resolve before publishing:**
   - L03: launch count (2 + 1 vs 3 + 1), brand count (3 vs 6+), reuse (70% vs 60%).
   - L05: 99.2% vs "99%+".
   - L06: CTR (4.2% stated vs 2.7% derived).
   - L04: wave order.
   - L08: delivery (>95% vs >97%) and savings (40% vs 35%).
   - L09: savings ("$50 Million Annual savings by 2025" vs "50+ Mn savings over 3 years") and AOR savings (26% vs 40%).
   - L17: 155Mn vs 104M impressions.
   - Live cases: the $100M saving in two cases; 1.8M+ vs 3.5M+ HCP profiles.
4. **The slide-58 vs Omni_Global_Email conflict.**
   - Identical proof ("CSAT improved from 3/5 to 4.5/5", "0 issues reported", "Monday-JIRA Request Flow", the same waterfall image) appears under "BD" (© 2021, medtech) and "Incyte" (© 2022).
   - One client's results may have been reused under another client's name.
   - Ask the deck owner. Until answered, publish neither, and audit any proposal that has already used this CSAT.
5. **Limited-distribution material.** SFMC_EU_Email / IncyteEU playbook is marked "For limited distribution within Incyte only". The master gallery (L34) contains a third client's proposal screenshot and an employee's name. Neither may be reproduced; use them as internal method notes only.
6. **Outdated material.**
   - Most library decks are © 2021–2023. Confirm each selected engagement is still representative, or say "in an earlier engagement".
   - L09 data is from 2017–2020; L43 is from 2019; L30 cites a 2018 statistic; L32 lists retired Salesforce modules.
   - L24 is the only 2024 item.
7. **Targets and forecasts presented as results.** L15 and L28 are labelled "Key Outcomes Expected"; L27 is "Benchmarks Set for Value Creation"; L09's "$50M" is a forecast. None may appear as a result anywhere, including the RFP compendium.
8. **Scope.**
   - L05 must not say "bought" until media buying is confirmed.
   - L01's asset-library services and L05's ad copy are content work: credit Indegene's Content team, or leave them out.
   - Pain-relief's "live meetings" must be confirmed as virtual before it stays as EventOps proof.
9. **Commercial confidentiality.** Never publish deal values ("$200 Mn" partnership), the "instead of going for an RFP bid" remark, or gain-share terms without legal review.
