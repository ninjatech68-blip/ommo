# 03 · SME relevance review for the Technical Blueprint graphics

Reviewer role: life-sciences commercial operations SME (omnichannel HCP marketing, MLR, marketing ops, event ops, CRM/MAP, field and virtual reps, test-vs-control analytics).
Date: 6 Oct 2026. Inputs: `content/lifecycle.json`, `services.json`, `eventops.json`, `ai.json`, `industries.json`, `case-studies.json` (skimmed), `credentials.json`, `trust.json`, `docs/V3-NOTES.md`, `src/templates/*.mjs` (phase and loop labels), and screenshots `xp-100`, `home-first-1440x900`, `d-ai`, `d-eventops`, `d-how`, `d-service`.

Who this is for: brand directors, commercial ops leads and procurement at pharma, biotech and medtech companies. These buyers have run MLR, Veeva or Salesforce, and agency hand-offs themselves. They will spot an unrealistic flow right away, and they trust a drawing that shows the friction (rework loops, checkpoints, client-owned systems) more than a smooth one.

**Ground rules for every drawing**

1. A blueprint drawing looks precise, so any number on it reads as a spec. **Don't put a number on a drawing unless it is already a stage number or comes from a sourced content field.** That rules out cycle times, SLAs, durations, volumes and % uplift unless a field says so.
2. Draw client-owned systems and decisions as client-owned. The practice *operates in* the client's CRM, MAP and review system. It does not own the approval.
3. Name a vendor platform only if it appears in the content JSON (listed below). **Veeva doesn't appear in any content JSON.** It does appear in `docs/research/design-spec.md` and `competitor-research.md`, so don't carry it over from there.
4. Write "Omnichannel Campaign Operations" or "the practice". Never write "OCO".

**Platforms you can name (from content JSON):** Salesforce, Salesforce Agentforce, Adobe, Microsoft, Infobip, Jira, Next Commercial Data Warehouse (`lifecycle.json` stage `platform.tools`, `services.json` `platform-integration-automation.tools`), Cvent, ON24, SpotMe (`eventops.json.partners`), Doximity (as a third-party portal, `services.json` campaign-operations `whatWeDo`). Indegene IP: Invisage™, HCP Smart Profile, Customer Scoring, NEXT HCP Journey Optimization, Digital Rep Equivalence, Channel Effectiveness model, Promotional mix optimizer, Prompt Library, Indegene Cortex (`ai.json`, `lifecycle.json`).
Note that `eventops.json.partners[ON24].verify` flags the ON24 logo as wrong. Use text only.

---

## 1. Core concepts: the real-world model and what the drawing should show

### (a) End-to-end campaign lifecycle (10 stages)

**What's in the content:** 01 Brief, 02 Audience, 03 Journey, 04 Content, 05 MLR, 06 Build/QA/release, 07 Platform setup, 08 Deploy campaigns & events, 09 Field & virtual, 10 Measure. The phases in `src/templates/pages-services.mjs` `PHASES` are Plan 01–03, Build & deploy 04–08, Run & measure 09–10. The loop label is inconsistent: "Stage 10 results feed the next brief" (`motion.mjs`, i.e. stage 01) versus "Measurement feeds back into stage 02" (`components.mjs`).

**How it actually works for a buyer.** Stages overlap. They don't run in a strict line:

| Issue | Real-world practice | Recommendation for the drawing |
|---|---|---|
| **07 Platform setup comes after 06 Build** | Platform readiness has to exist before anyone can build in the MAP or CRM: integration, data capture, audience data feeds, consent and preference sync, tracking set-up. Foundation integration is usually done once per program. Per-campaign readiness happens before build. | Draw 07 as a **foundation layer under 04–10** (a horizontal plate under the exploded assembly), or as a parallel track that starts during Plan. If the numbering can't change, add the callout "Runs in parallel; foundation set-up precedes first build." Ask the owner whether the order in `lifecycle.json` should change. |
| **MLR (05) sits only between content and build** | Most companies review twice. Draft or concept content goes through MLR with annotations, revisions and resubmission. Then the **final rendered piece** (built email, HTML, banner, event deck) goes back for final-form approval before release. Build defects found in QA can trigger re-review. | Show a **rework loop 05 → 04** (revise and resubmit) and a **return path 06 → 05** ("final-form review of built asset") before the release gate. Use dashed return lines, the standard notation. |
| **Modular content fast track** | Pre-approved modules and claims let new combinations be reviewed faster. They are **still reviewed** under client SOP. Policies differ by company. | Use a bypass line labelled "Assembled from approved modules: review path per client SOP". Don't write "skips MLR" or "auto-approved". `services.json` content-mlr `whatWeDo[Modular content]` supports "reusable, approved components". |
| **Phase grouping: "Build & deploy" 04–08 puts go-live with content creation** | Buyers think in plan → create & approve → activate/run → measure. Go-live (08) is the start of Run. | Option: Plan 01–03, Create & approve 04–07, Run 08–09, Measure 10. Otherwise keep the three phases but move the Run boundary to 08. This is an owner decision; flag it, don't change it silently. |
| **09 Field & virtual drawn after 08 Deploy** | Field and virtual engagement runs **at the same time** as digital: rep-triggered email, NBA suggestions, virtual rep calls. | Draw 08 and 09 as **parallel lanes** in the Run section, with handoff arrows between them (see e). |
| **Measurement design appears only at 10** | The control or holdout group and the KPI logic are set **before launch**. Content supports this: stage 01 `role` "set KPI logic before work starts"; `ai.json.scenarios[measure].steps[0]` "Control group defined before launch". | Add a **dimension line from 01 to 10** labelled "Measurement plan set at brief → read at stage 10". |
| **Loop target is inconsistent (01 vs 02)** | Learnings feed both the brief and segmentation. | Pick one. Suggested: "Results feed the next brief (01) and segmentation (02)". Use the same label everywhere. |
| **Events at stage 08 only** | Event work spans planning, MLR of speaker materials, and platform configuration (`eventops.json.phases[plan].items`). | Show the event track as a sub-assembly that maps to 02, 05, 07, 08 and 09 (see d). |

**What the drawing should show:** an exploded assembly of the 10 stages on a baseline. Under it, a platform foundation plate (07) and a Cortex AI layer (as on `xp-100`). Add dashed MLR rework loops, parallel 08/09 lanes, a measurement-plan dimension line from 01 to 10, and the return loop. Gate symbols (diamonds) go at "MLR approval", "QA release" and "Brand go/no-go".

### (b) MLR / PRC review flow

**Real-world model:** brief/claims matrix → content draft with references → **submission** into the client review system (job/document with metadata, references anchored to claims) → routing to **Medical, Legal and Regulatory reviewers** (sometimes also brand, compliance, market/local affiliate) → **annotations** → **revision cycles** (resubmit, often 2 or more rounds) → **approval** (sometimes conditional) → final-form check of the produced piece → release, plus regulatory submission where the market requires it (e.g. US FDA Form 2253 at first use; generic wording only) → **expiry/periodic re-review** → **withdrawal** when claims, label or safety information change → **audit trail** through the whole flow.

**Common system:** Veeva Vault PromoMats leads the market, with others alongside (e.g. Aprimo, client-built systems). **Content lists only "MLR coordination" and "Jira"** (`lifecycle.json` stage `mlr.tools`), and `proof: null` ("No published case study yet"). Don't draw or label any integration with PromoMats. Label the review system box **"Client review system"**. If owner confirmation arrives, add "e.g. Veeva Vault PromoMats" with a source note.

**What the drawing should show:** a section view of the practice's role against the client's review board.
- Practice side: review pack preparation (`services.json` "Review packs, approval paths and checkpoints coordinated before release"), reference anchoring, revision handling, tracking in Jira, localization paths (`lifecycle.json` mlr.role).
- Client side: reviewers M, L, R, decision, expiry/withdrawal.
- A boundary line labelled "Approval authority: client". This matches `ai.json.principles[Human-governed]` and `trust.json` regulatory facts.

### (c) Campaign activation across channels with QA gates

**Real-world model:** approved asset → build in MAP/CRM/ad platform → proofing (copy vs approved version, links, ISI/PI and safety information present, unsubscribe, tracking) → test sends/renders across devices → **consent and suppression check on the audience** → QA sign-off → brand/client go-live approval → deploy → in-flight monitoring and optimization (retargeting, list pruning).

Channels (sourced from `services.json` campaign-operations `whatWeDo` and `lifecycle.json` deploy.role): email, rep-triggered email, programmatic display, EHR banners, paid search, SEO, social, microsites/web, third-party portals (Doximity), mobile, SMS, WhatsApp. Messaging via Infobip.

**What the drawing should show:** a flow line from "MLR-approved asset" through build to a series of gate symbols: G1 proof vs approved version, G2 functional/render QA, G3 audience consent and suppression, G4 release approval. Then a manifold that fans out to channel outlets. "Release control" and "QA specialists" are sourced (`lifecycle.json` build.tools/role). The individual gate list is standard industry practice; ask the owner to confirm it reflects their QA checklist.

### (d) Event operations

**Real-world model:**
- **Before:** audience and invitation lists from segmentation, registration build, confirmation journeys, speaker materials through MLR, platform configuration and testing. Speaker programs also involve speaker contracting and training and venue logistics. Content claims "logistics" only.
- **During:** live/virtual delivery, attendee engagement, attendance capture, issue handling.
- **After:** on-demand content, follow-up campaigns, handoff of engaged HCPs to field/virtual reps, reporting, learnings fed back (all in `eventops.json.phases`).

**Compliance annotations (generic, not claims):** a drawing *may* show a neutral box "Client compliance rules applied", with sub-labels that read as typical considerations, not as services delivered:
- attendee eligibility
- fair-market-value speaker fees
- meal and hospitality limits
- transfer-of-value capture for transparency reporting (US Open Payments/Sunshine Act; EFPIA disclosure in Europe)
- adverse event reporting during events

None of these appear in content as practice services. Label the box "per client policy" and **don't attach a practice icon or tick mark to it**. Ask the EventOps lead whether the practice captures spend or attendance data for transparency reporting before saying anything more.

**What the drawing should show:** a three-section view (Before / During / After), as in `eventops.json.phases`. Platform tags: Cvent for registration/event management, ON24 for webinars, SpotMe for event apps. Draw a return loop "Event → On-demand content → Follow-up campaign → Rep or virtual follow-up → Next event" (`eventops.json.loop`). Draw MLR as an inbound pipe into "Before" and the field handoff as an outbound pipe from "After".

### (e) Virtual engagement / field handoff

**Real-world model:** engagement signals (email clicks, event attendance, portal or concierge requests) → **qualification** (profiling questions, criteria agreed with the brand) → routing via CRM to the **virtual sales rep** or **field rep** → rep follow-up (call, rep-triggered email) → outcome logged in CRM → feeds NBA and measurement.

**Medical vs commercial separation (critical for credibility).** Stage 09 groups "virtual MSLs" with "lead qualification" and "next-best-action for the field" (`lifecycle.json` field.role). MSLs are non-promotional medical affairs staff. Pharma buyers expect a firewall: commercial leads go to sales, and unsolicited medical information requests go to medical/MSL. Draw **two separate lanes** (commercial: virtual sales reps, concierge, lead qualification; medical: virtual MSLs, scientific exchange) with a divider labelled "Commercial / medical separation per client SOP". Add an **AE/product complaint intake** branch to "Client pharmacovigilance". The procedure is a placeholder in `trust.json` (owner: Quality/PV), so label it "per client PV procedure" and don't describe the mechanics.

Sourced: "Profiling questions and qualified-lead handoff to sales" and "Concierge and click-to-talk" (`services.json` field-virtual), "Hand-off of engaged HCPs to field and virtual reps" (`eventops.json`).

### (f) Platform and data integration (system context)

A credible system-context diagram puts **systems** around a boundary. The practice team is an actor, not a system. Group them by ownership:

| Zone | Boxes | Status |
|---|---|---|
| Client-owned | CRM (Salesforce, sourced; "Veeva CRM" only if confirmed), marketing automation (Adobe, Salesforce, sourced), client review system (generic), client data warehouse/CDP (generic), consent and preference source (generic), Rx/sales data licensed by the client (generic) | Name only the sourced vendors |
| Indegene | Next Commercial Data Warehouse, 1.8M+ HCP NPI-level dataset, Cortex AI layer, Agentforce workflows, Jira | Sourced (`lifecycle.json`, `services.json`) |
| Third-party channels/platforms | Infobip (SMS/WhatsApp), Cvent, ON24, SpotMe, Doximity, programmatic/EHR/search/social partners (generic) | Sourced names only |

Flows to label (generic nouns, no protocols or latency): audience lists → MAP; engagement events → warehouse; consent status → audience build (a **gate**, not just a line); CRM activity ↔ warehouse; event registration/attendance → CRM/warehouse; Rx data → measurement. Use "near real-time" only where a case uses that phrase (cardiovascular case `approach`). Don't use "real-time", "bi-directional API" or "N integrations".

Gaps to flag: consent management and data residency are **not described** in content (`trust.json` privacy placeholders: owner Legal/Privacy). The drawing can show a consent check but can't say how it's done. Also, the 1.8M+ dataset is US NPI-level, so don't draw it feeding EU programs.

### (g) Measurement: test vs control, incrementality, DRE

These are three different instruments. Don't merge them into one "ROI engine":

1. **Test vs control (incrementality):** a matched control or holdout group is selected **before launch** → baseline (pre-period) → test period → difference between test and control = incremental Rx/NBRx/revenue. Draw two parallel channels (test, control) that split at a "matching" valve before launch. Put a dimension line between their outputs labelled "incremental lift". Leave the value blank or label it "measured per program".
2. **Digital Rep Equivalence:** an ML **valuation model** that expresses digital/virtual touches in rep-call terms (`services.json` measurement `whatWeDo`; `ai.json` decide items). It is modelled, not an experiment. Draw it as a converter box ("digital touches → rep-call equivalents") and label it "modelled".
3. **Channel effectiveness model:** modelled channel contribution with scenario analysis (`services.json`). Label it "modelled contribution".

Then a feedback line to NBA/journeys (stage 03) and the next brief.

Program results with a control comparison exist in content: `metastatic-breast-cancer-reactivation` "20.6% above control", `oncology-dormant-writer-reactivation` "12% above control", `multiple-sclerosis-launch-whitespace` "12% incremental Rx vs control in the 6-month test". Each is a single program result with `method` stated. If you use one, cite the case and show its `method` field. Don't draw any of them as a typical or expected uplift.

### (h) AI layers (Decide / Create / Orchestrate) with human-in-the-loop

Sourced (`ai.json.layers`): Decide (NEXT, Smart Profile, Invisage™, DRE, Customer Scoring), Create (Prompt Library, grounded generation, content adaptation), Orchestrate (Agentforce: task routing, decision support, checkpoints and escalation, execution support). Principles: Grounded, Human-governed, Production-ready.

**Checkpoints the drawing has to show for compliance credibility.** Each is a gate symbol with a role label:

| # | Checkpoint | Where | Source |
|---|---|---|---|
| H1 | Approved-source boundary: generation only from approved material | Input to Create | `ai.json.principles[Grounded]`, `trust.json` ai facts |
| H2 | **Every HCP-facing GenAI output goes through MLR**, like any other content | Create → MLR | `ai.json.scenarios[content].steps[2]` "routes variants to MLR checkpoint" |
| H3 | Brand team approves segments/plans proposed by models | Decide → Plan | `ai.json.scenarios[segment].steps[3]` |
| H4 | Role-based checkpoint before activation (release) | Orchestrate → channels | `ai.json.layers[orchestrate].items[Checkpoints]` |
| H5 | Rep chooses whether to act on NBA suggestions | Decide → field | Industry norm; **confirm with owner** |
| H6 | Human review of AI-drafted reports | Measure → finance | `ai.json.scenarios[measure].steps[3]` |
| H7 | Exception/escalation path to a named role | Orchestrate | `ai.json` "clear exception paths" |

Don't draw AI connected straight to "HCP channels" without passing H2 and H4. `trust.json` lists "model providers and client data handling" as a placeholder, so the drawing can't show which LLM or where data goes.

---

## 2. Annotation candidates

Key: **S** = sourced in content (field cited) · **C** = needs owner confirmation · **X** = don't show unless a source is supplied.

### Lifecycle
- S: "Stages 01–10", phase ranges "Plan 01–03 / Build & deploy 04–08 / Run & measure 09–10" (`pages-services.mjs PHASES`). Stage names and roles (`lifecycle.json stages[].name/role`).
- S: "KPI logic set at brief" (stage 01 role). "Results feed the next plan" (stage 10 role "feed learning back into the plan").
- S: Per-stage AI tags (`stages[].aiShort`). For stage 01, "People-led" (ai: null).
- S: "No published case study yet" for 05 and 06 (`proofNote`). If the drawing shows proof per stage, these two must show an empty or placeholder callout.
- C: "Final-form re-review before release", "Platform foundation runs in parallel", phase regrouping.
- X: Stage durations, "weeks to launch", cycle-time reduction, % of stages with AI (removed in V3, item 10), "20K+ campaigns" next to the lifecycle (`credentials.ocoStats[0].verify` asks to confirm the counting method).

### MLR
- S: "Medical · Legal · Regulatory", "review packs, approval paths and checkpoints", "localization paths", "Jira", "Approval authority: brand, medical, market teams" (`ai.json.principles[Human-governed]`).
- S (generic): "Revise & resubmit" loop, "approval", "audit trail" ("auditability", `credentials.whyOco[compliance].text`).
- C: Use of PromoMats or any named review system. Whether the practice handles 2253 submissions or expiry/withdrawal tracking. "40+ languages" (`services.json` content-mlr facts `verify`).
- X: Review-cycle days, "first-time-right %", number of review rounds, "faster MLR" numbers. Competitor research shows Veeva's "75K+ hours saved"; don't imitate that format.

### Activation and QA
- S: Channel list; "build, proof, test and release with controls"; "retargeting, geo-targeting and target-list pruning" (`services.json`).
- S (generic): Gates labelled "QA", "release approval".
- C: "Consent/suppression check" as a practice-run step; specific QA checklist items.
- X: Defect rates, send volumes, "zero errors", time-to-deploy.

### Event operations
- S: Formats, Before/During/After items, platforms and roles, the loop (`eventops.json`). "Content and speaker materials through MLR".
- C: Any compliance step done by the practice (FMV, spend capture, transparency reporting). Event volumes and markets (`eventops.json.placeholders` owner EventOps lead).
- X: Attendance rates, events per year, registration-to-attendance conversion. The EventOps stat strip currently reuses "20K+ campaigns" (see Red flags).

### Field handoff
- S: "Profiling questions and qualified-lead handoff", "concierge and click-to-talk", "hand-off of engaged HCPs to field and virtual reps", "NBA for the field". "125% of the sales-lead target for a specialty diagnostic" is a single program result (`services.json` field-virtual facts). Cite the case if used.
- C: Medical/commercial separation wording; AE intake handling (`trust.json` placeholder).
- X: Lead conversion %, reps per HCP, call volumes.

### Platform / data
- S: Platform names (listed above); "unify HCP data", "data capture"; "75K customer profiles unified for an oncology launch" (`dlbcl-launch-360-customer-view`); "1.8M+ HCPs in NPI-level data" (`credentials.ocoStats[4]`, no verify flag).
- C: Veeva (CRM or Vault), Salesforce Marketing Cloud by name, CDP vendors, consent tool, data residency.
- X: Number of integrations, uptime, latency, "real-time", data-volume figures.

### Measurement
- S: "Control group defined before launch", "incremental Rx and revenue vs holdout", "DRE: ML model valuing touches in rep-call terms", "Channel effectiveness: contribution with scenario analysis", KPI vocabulary "new writers, NBRx, TRx, ROI" (`services.json` measurement).
- S, only with a case citation and its `method`: 20.6% / 12% above control.
- X: Generic "+x% uplift", "avg ROI", "300 = 800 reps" as a general rule (it's one modelled case, and the $100M figure is duplicated across two cases; see `case-studies.json[cardiovascular-digital-first-transition].headline[0].verify`).

### AI
- S: Layer names, tool names, checkpoints H1–H4 and H6–H7, "Prompt Library in use across selected clients", "Illustrative workflows… Not client results" (`ai.json.scenariosNote`). This must stay on any scenario drawing.
- C: Mapping of tools to Cortex (`ai.json.cortex.verify`), H5, model providers.
- X: Hours saved, % automation, "autonomous", "agents approve".

---

## 3. Terminology guidance (US English)

**Use:**
- **MLR review** (spell out "medical, legal and regulatory (MLR) review" on first use). "PRC (promotional review committee)" is a recognised synonym; add it once in an FAQ or tooltip so buyers who use PRC feel covered. "Review and approval" is fine. Avoid "compliance sign-off by us".
- **HCP**, **HCO** (accounts), **field force / field reps**, **virtual sales reps**, **MSL** (medical; keep it separate from sales), **KAM** if you need it.
- **NBRx, TRx, new writers, incremental Rx, ROI, holdout / control group, test vs control, incrementality, lift**.
- **Next best action (NBA)**, **rep-triggered email**. Don't use Veeva's "Approved Email" brand term.
- **Omnichannel orchestration, journey, cadence, channel mix, whitespace HCPs, segmentation, digital affinity**.
- **Speaker programs, congress / medical meeting, webinar, HCP meeting, on-demand content**.
- **Modular content, approved claims, final-form review, expiry / re-review, withdrawal**.
- **Consent and preference, suppression, opt-out**.
- **Transparency reporting / transfer of value** (generic). "Sunshine Act / Open Payments" only in a "per client policy" context.
- **Adverse event (AE) reporting**, **pharmacovigilance**.
- **Digital Rep Equivalence (DRE)**: use this exact name everywhere.
- US spelling: optimize, localization, program, center, color, analyze, "go-live" (noun) / "go live" (verb).

**Avoid:**
- "OCO" (anywhere).
- "Rep Equivalence Model" (`lifecycle.json` journey.tools). It's inconsistent with "Digital Rep Equivalence".
- "Auto-approve", "AI-approved", "compliant by default", "guaranteed compliance", "MLR-proof".
- "Real-time" (unless sourced), "seamless", "end-to-end" (overused; use it at most once), "every HCP" (`ai.json` Customer Scoring "for every HCP" is an overclaim).
- "Integration with Veeva/PromoMats" (unsourced). "Sunshine Act compliant" (it's a claim).
- "Detailing" in digital contexts. Say "digital engagement".
- "Leads" for medical inquiries.
- UK spellings (programme, optimise, centre).
- "Practitioners/doctors" when you mean HCPs. Use "physicians" only where it's literally physicians.

---

## 4. Red flags in current graphics and copy

1. **Platform setup (07) drawn after Build (06)** on `xp-100`, the hero ring and `d-how`/`d-service` stage strips. Any marketing ops buyer will read this as a sequencing error. (Sec. 1a)
2. **MLR drawn as a single pass.** There's no rework loop and no final-form review on `xp-100` or the ring. Experienced buyers will see this as naive about how MLR works.
3. **Loop target conflict:** "Stage 10 results feed the next brief" (`motion.mjs:76`) vs "Measurement feeds back into stage 02" (`components.mjs:262`, `:278`).
4. **"Go live" sits in Build & deploy, and Field & virtual comes strictly after it** (`xp-100`). That suggests field engagement starts only after deployment ends.
5. **Virtual MSLs bundled with lead qualification and NBA for the field** (stage 09 role, `d-how`). This blurs the medical/commercial firewall that compliance buyers look for.
6. **EventOps stat strip** (`d-eventops`; `pages-services.mjs:396-398`) shows "20K+ campaigns delivered" with the caption "Campaigns and events run on the same operations". It reads like event volume and uses an unverified figure (`ocoStats[0].verify`). It also shows "80+ markets operational", which is an Indegene-wide figure (`credentials.stats[3]`), on a practice page. That conflicts with `ocoStats[2]` "80+ countries" and its verify note "source said 60+ markets".
7. **AI page "Decide" cards attach whole-program outcomes to single tools** (`d-ai`: 32% Rx, $7M, 1,715, 30%, 20% under NEXT, Smart Profile, Invisage, DRE, Customer Scoring). Those programs used many levers. Relabel as "Program that used this tool" with the case `method`, or drop the numbers.
8. **Duplicate $100M / 800→300 reps** in two cardiovascular cases (flagged in `case-studies.json` verify). On `d-service`, both cardiovascular cases appear side by side under Campaign Ops proof, alongside the unverified "20K+ campaigns" card labelled "Published programs". Proof that rests on a modelled DRE equivalence ("300 reps delivering the impact of 800") should be labelled as modelled.
9. **No proof for MLR (05) and Build (06)**, yet these are the stages the "operations" headline depends on most. Don't fill the gap with a graphic that implies proof. Keep the "No published case study yet" state visible, or keep proof callouts out of the lifecycle drawing entirely.
10. **Consent, data privacy and AE handling are missing from all flow graphics**, while `trust.json` holds them only as placeholders. The blueprint should show consent and AE as generic gates or branches marked "per client SOP". It must not invent the mechanism.
11. **Veeva appears in the design spec's platform lists** (`docs/research/design-spec.md` lines 387 and 452) but not in content. Designers working from the spec may add it. Don't, until it's confirmed. (The owner should confirm soon: most pharma buyers run Veeva CRM or Vault and will ask.)
12. **Copy issues:** `eventops.json.intro` says "We run … and connects" (grammar). `lifecycle.json` stage 02 tool "1.8M+ HCP data" is US-only and unqualified. "Human checkpoints in every AI workflow" (`credentials.whyOco`) is an absolute claim to confirm.
13. **Hero ring** (`home-first-1440x900`) shows a perfectly even cycle. That's acceptable as an icon, but the Blueprint redraw should not present it as a process spec (no dimension lines on it). The detailed exploded drawing is the place for accuracy.
14. **`d-how` capability matrix:** "Measurement" and "Analytics" both show only at stage 10, which is redundant. "Orchestration" covers 05 and 07 but not 06. Check the bars against `lifecycle.json stages[].capability` when redrawing.

---

## 5. Priority ranking: diagrams that matter most to a buyer

1. **End-to-end lifecycle (exploded assembly)**, fixed for platform sequencing, MLR loops and parallel run lanes. It's the master drawing that every service page links to.
2. **MLR review flow with practice/client boundary.** This is the biggest source of operational pain for buyers, and where trust is won or lost. Draw it carefully even though there's no case proof.
3. **Activation with QA gates.** This is the core "can they run my campaigns without errors" question, and covers build, QA, release, consent and channels.
4. **Measurement: test vs control alongside DRE (labelled modelled).** This answers "will I be able to defend the spend", which matters to brand directors and finance.
5. **Platform/data system context (ownership zones).** Procurement and IT ask "do you work in our stack, and what do you touch". Keep it honest, with generic boxes for the unconfirmed parts.
6. **AI layers with human-in-the-loop checkpoints H1–H7.** Required for compliance and procurement credibility. Show where humans decide, not just what AI does.
7. **Event operations Before/During/After with field handoff.** A differentiator, but currently without a volume figure or a dedicated case study. Draw the model and keep the compliance box generic.

(Virtual engagement and field handoff can be a detail view inside #1 or #7 rather than a standalone drawing, but it has to show the medical/commercial lanes and the AE branch.)

### Open questions for the owner
- Can the stage order change (07 before 06, or 07 as a foundation layer)? Can the phase grouping change?
- Does the practice work in Veeva CRM and/or Vault PromoMats? Can that be named?
- Does the practice prepare FDA 2253 submissions and track expiry/withdrawal?
- Does EventOps handle transparency/spend capture, FMV or attendee sign-in? Event volumes and markets?
- What is the AE/PC procedure for virtual reps, events and digital channels? (`trust.json` placeholder)
- Which figure is correct: 80+ countries or 60+ markets? What's the counting method for 20K+ campaigns? Are the two $100M cases one engagement?
- How do the practice tools map to Cortex? (`ai.json.cortex.verify`)
