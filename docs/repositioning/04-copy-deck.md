# 04 · Copy deck: repositioned practice site

Written 8 Oct 2026 by Brand & Content.

**Governing inputs, in priority order:**
1. `00-client-decisions.md`
2. `03-architecture.md` (revision of 8 Oct, 12:19: 8 offerings in 4 groups of 2)
3. `01-source-research.md` (the only sources cited)
4. `docs/product-review/02-brand-copy.md` (voice and style sheet) and `07-compliance.md`

**Scope:** visible copy only. Routes, redirects, data model and case remapping are in `03-architecture.md`. This deck changes no other file.

---

## 0. How to read this deck

| Convention | Meaning |
|---|---|
| `key.path` | Target JSON key. Unless stated, service keys live in `content/services.json [slug=…]`. Group keys go in the new `content/offer-groups.json`. |
| **verify:** | Put the text in the item's `verify` field (or pass it to `verify()`). It stays until someone signs it off. |
| **needs proof:** | A known gap. It is **not rendered**, and nothing fills it. It goes in `CONTENT-STATUS`. |
| ⚑ | The case already has flags in `content/case-studies.json`. All 15 cases carry the `flags.publicity` note. Cases marked V also get the new `flags.virtual` note (architecture §4.1). |
| Limits | Base `<title>` ≤ 48 characters (the template appends " \| Indegene"). Meta description ≤ 155. Group label ≤ 32. Card eyebrow ≤ 28. Card title ≤ 34 (02-offer-component-spec §3.1, tighter than the 60 in the brief). `menuDesc` ≤ 8 words. H1 ≤ 8 words. |
| Never in visible copy | OCO, OSO, OA, Tandem, virtual rep, virtual MSL, medical liaison, "liaison" for anyone who talks to HCPs, seamless, unlock, leverage, robust, end-to-end / end to end, holistic, best-in-class, hyper-, truly, honestly, materially. No em dashes. |

Each offering page is about 550 to 650 visible words (AI Search Optimization ≤ 350). The template adds the kicker, stage strip, sibling row and buttons.

---

## 1. Practice positioning

| Key | Copy |
|---|---|
| `site.positioning` (one line) | We run the campaigns, events and media behind life sciences brands, for HCP and patient audiences, inside the platforms you already use. |
| `site.positioningLong` (About, RFP, press boilerplate) | Omnichannel Campaign Operations, a practice of Indegene, runs the campaigns, events and media behind life sciences brands, from the plan to the measured result, inside the platforms you already use. |
| `site.descriptor` (was "Omnichannel campaign and event operations for life sciences") | Omnichannel campaign, event and media operations for life sciences |

---

## 2. What we offer (offer-groups.json)

Section heading on `/what-we-do/`: **What we offer**. The homepage keeps its H2 "One team runs the whole operation." and puts the component under it.

### 2.1 Groups

| `id` / `anchor` | `n` | `name` (panel label) | `short` (mega-menu column) | `intro` (one-line value) |
|---|---|---|---|---|
| `operations` / `#operations` | 01 | Campaign & Event Operations | Campaign & Event Operations | Every campaign and every event, built, checked, released and followed up the same way. |
| `strategy-activation` / `#strategy-activation` | 02 | Omnichannel Strategy & Activation ¹ | Strategy & Activation | Decide who to reach and how, run every channel as one plan with your field team, and measure what it adds. |
| `marketing-media` / `#marketing-media` | 03 | Marketing & Media Operations | Marketing & Media Operations | The media, platforms and workflows your programs run on. |
| `growth` / `#growth` | 04 | Growth & Visibility | Growth & Visibility | Growth for mature brands, and accurate answers in AI search. ² |

¹ "Omnichannel Strategy & Activation" is 33 characters, one over the 32-character label limit. Two options: keep it and let the designer confirm it fits at 1024 (the spec says it truncates only as a safety net), or use `short` "Strategy & Activation" on the rotated pill and keep the full name in the open title and the page kickers. **Designer to decide.**
² This replaces the architecture's "second growth curve" wording, which is the parent page's subhead ("The Second Growth Curve"). Risk R1 says practice pages don't reuse parent copy.

### 2.2 Offering cards

The card's accessible name is the eyebrow plus the title. No "Explore" suffix.

| Group | `slug` | `card.eyebrow` (≤ 28) | `card.title` (≤ 34) | `menuDesc` (≤ 8 words) |
|---|---|---|---|---|
| 01 | campaign-operations | Campaign Operations | Every release built and checked | Build, QA and release across channels |
| 01 | event-operations | EventOps | Events, run and followed up | Webinars, congresses and speaker programs |
| 02 | omnichannel-strategy-orchestration | Strategy & Orchestration | One plan across every channel | Audiences, journeys, next best action, measurement |
| 02 | omnichannel-activation | Omnichannel Activation | Channels live with your field team | Every channel live, with your field team |
| 03 | media-planning-operations | Media Planning & Operations | Media planned, bought and run | Media planned, bought and optimized |
| 03 | marketing-operations | Marketing Operations | Platforms, data and workflows | Platforms, data, intake and SLAs |
| 04 | lifecycle-optimization | Lifecycle Optimization | New growth for mature brands | Growth for mature and pre-LOE brands |
| 04 | ai-search-optimization | AI Search Optimization | Accurate answers in AI search | Accurate brand answers in AI search |

`card.title` replaces the architecture's `tagline` column wherever the tagline is longer than 34 characters. Use `card.title` on the homepage, `/what-we-do/` and the mega menu.

### 2.3 One-liners (`oneLiner`: index cards, meta fallback)

| `slug` | `oneLiner` |
|---|---|
| campaign-operations | We brief, build, check and release HCP and patient campaigns inside your platforms, with the same quality gates on each release. |
| event-operations | Webinars, congresses, speaker programs and HCP meetings, planned, run and followed up, with engaged HCPs handed to your field team. |
| omnichannel-strategy-orchestration | Decide which HCPs matter, what each should hear next and through which channel, and measure the result against a control group. |
| omnichannel-activation | Take the plan live across email, rep-triggered email, web, HCP portals, social and events, sequenced by response and coordinated with your field team. |
| media-planning-operations | Plan, buy, traffic and optimize programmatic, EHR, search, social and endemic HCP media, in full or alongside your media agency. |
| marketing-operations | CRM and marketing automation integration, consent-aware data, intake and workflow, and an operations hub with SLAs, inside the platforms you license. |
| lifecycle-optimization | Keep mature brands growing after the field moves to new launches. We reactivate lapsed writers, reach whitespace and measure against control. |
| ai-search-optimization | With Indegene's AI search specialists, we check how AI assistants answer HCP and patient questions and improve the approved content they draw on. |

Changed from the architecture: Media drops "end to end", a banned phrase, for "in full". Lifecycle drops a colon reveal and becomes two sentences.

### 2.4 Grid cells 3 and 4 (proof card and context card)

| Group | Cell | `eyebrow` | `title` (≤ 34) | Link | Flags |
|---|---|---|---|---|---|
| 01 | Proof | Case study · Mature brand | 1,715 new prescribers activated | `/case-studies/ppi-mature-brand-revitalization/` | ⚑ publicity. Don't use 31,626 (flagged) |
| 01 | Context | With Indegene's Content team | Content adaptation and review | https://www.indegene.com/solutions/ai-content-operations (external, `rel` and icon per the spec) | — |
| 02 | Proof | Case study · Urology | 1.9x incremental ROI in urology | `/case-studies/urology-whitespace-primary-care/` | ⚑ publicity. Never 20.5x (compliance P1-1) |
| 02 | Context | How we work | Who runs your program | `/how-we-work/#team` | — |
| 03 | Proof | Case study · Launch | 75,000 customer profiles unified | `/case-studies/dlbcl-launch-360-customer-view/` | ⚑ publicity |
| 03 | Context | Built on | AI & Indegene Cortex | `/ai/` | — |
| 04 | Proof | Case study · Oncology | $28.4M from lapsed writers | `/case-studies/oncology-dormant-writer-reactivation/` | ⚑ publicity, V |
| 04 | Context | Indegene's view | AI Search Optimization at Indegene | https://www.indegene.com/solutions/ai-search-optimization-pharma (external) | — |

---

## 3. Homepage (`src/templates/pages-home.mjs`)

Only the strings the repositioning forces are listed. Everything else stays as approved by the owner.

| Location | Current | New | Why |
|---|---|---|---|
| `<title>` base | Omnichannel campaign and event operations | Omnichannel campaign, event and media operations | Media is now owned in full |
| Meta description | "…strategy, MLR content, activation, HCP events and measurement." | Indegene runs omnichannel campaign, event and media operations for pharma, biotech and medtech, from strategy and activation to marketing operations. | MLR content is no longer owned |
| Hero kicker | Omnichannel Campaign Operations | unchanged | — |
| Hero H1 | Every campaign, every event, run well. | **unchanged** (owner-approved) | — |
| Hero lead | We run the operations behind life sciences campaigns and events, for HCP and patient audiences. | We run the operations behind life sciences campaigns, events and media, for HCP and patient audiences. | Adds media |

### 3.1 What's changing (`SHIFTS`)

None of the four shifts mention content creation, MLR as a service or virtual reps, so **all four stay as they are**.
- Shift 03 reads "Indegene Cortex helps draft and route the work." That is still accurate, because Cortex supports GenAI adaptation of approved modules (stage 05).

**Optional fifth shift (architecture D5).** Publish it only after the owner signs off the AI Search Optimization page. It uses no market statistics.

| Field | Copy |
|---|---|
| Title | HCPs and patients ask AI first |
| What | Questions about a disease or a treatment now often start in an AI assistant. The answer forms before anyone visits your site. |
| Us | With Indegene's AI search specialists, we check those answers and improve the approved content they draw on. |
| Link | "AI Search Optimization" → `/what-we-do/ai-search-optimization/` |

### 3.2 What we do (replaces the Plan / Build / Run tabs)

- Kicker: **What we do**. H2 stays **One team runs the whole operation.**
- Component: the 4 groups from §2.1, with 01 open. Cards show `card.eyebrow` and `card.title` (§2.2). Cells 3 and 4 come from §2.4.
- Foot link: **Explore what we do** → `/what-we-do/`
- Delete `PHASE_COPY`. Its Build line, "content created", no longer holds.

### 3.3 How it runs

| Element | Copy |
|---|---|
| H2 | Always on. Never out of control. (unchanged) |
| Line 1 | Every release goes through the same defined checks. (unchanged) |
| Line 2 | People approve content and journeys before they reach an HCP or patient. (unchanged) |
| Line 3 | Indegene Cortex helps draft and route the work. Your teams decide. (unchanged) |
| New link (after the lines) | **Who runs your program** → `/how-we-work/#team` |
| Platforms | Salesforce · Adobe · Microsoft · Infobip · Cvent · ON24 · SpotMe (unchanged, text only) |

### 3.4 EventOps band

Unchanged: "Events that keep working after the session ends." / "Webinars, congresses, speaker programs and HCP meetings, with the follow-up that turns attendance into engagement."

### 3.5 Proof (multiple sclerosis tile)

Architecture §2.5: lead with the control-group figure only, and generalize the virtual-rep detail.

| Element | Copy |
|---|---|
| Big figure | **12%** |
| Figure label | incremental Rx growth against a control group in a 6-month pilot, for a multiple sclerosis launch. |
| Body | A new therapy was underperforming with HCPs who had little face-to-face contact. We reached them with coordinated email, microsites, social and on-demand HCP support. |
| Buttons | Read the case · All case studies (unchanged) |

Flags: ⚑ publicity and V (the concierge and tele-detailing detail is generalized). Keep $87M and 9.5x **off the homepage**: both carry the method verify note, and compliance P0-2 applies.

### 3.6 CTA band

Unchanged: "Tell us what you need to run." · Talk to our team · Planning an RFP?

---

## 4. What we do index (`/what-we-do/`, `servicesIndex()`)

| Block | Key | Copy |
|---|---|---|
| Title | `seo.title` | What we do: campaign, event and media operations (48) |
| Meta | `seo.description` | Eight services in four groups: campaign and event operations, strategy and activation, marketing and media operations, and growth for life sciences. |
| Hero | H1 | What we do |
| Hero | intro | Campaign, event, media and marketing operations for life sciences brands, run by one accountable team on your platforms. |
| Hero | CTA | Talk to our team |
| Offer | H2 | What we offer |
| Offer | lede | Four groups, eight services. Bring us in for one, or let one team run them together. |
| Built on | tile 1 | **AI & Indegene Cortex**: AI inside the workflow, with people approving what goes live. → `/ai/` |
| Built on | tile 2 | **Nine stages, one accountable team**: how a program runs, and who runs it. → `/how-we-work/` |
| Proof | H2 | Results from client programs |
| Proof | tile 1 | urology-whitespace-primary-care: "1.9x incremental ROI and 3,767 new writers" ⚑ publicity |
| Proof | tile 2 | pain-relief-portfolio-market-share: "$45M incremental sales over 2 years" ⚑ publicity, V. Don't show 133% (flagged) |
| Proof | tile 3 | oncology-dormant-writer-reactivation: "$28.4M from lapsed writers, 12% above control" ⚑ publicity, V |
| Proof | note | Clients are not named for confidentiality. |
| CTA band | title | Not sure where to start? Talk to our team. |

Remove the old panel note ("Numbers show the lifecycle stages each service covers…"). The component has no stage numbers.

---

## 5. Offering pages

Template blocks, from architecture §2.7: hero (kicker, H1, `problemLine`, promise, stage strip, CTA, optional "Indegene's view") → What changes (`problem[]`, shown as "Why teams bring us in") → How it runs → What you get → Proof → FAQ → CTA band.

**Shared strings:**
- "Why teams bring us in" H2: **Why teams bring us in**
- "What you get" H2: **What this service delivers.**
- Proof H2: **A program that shows it**
- FAQ H2: **Questions buyers ask**
- Proof note: **Clients are not named for confidentiality.**
- Parent link label pattern: **Indegene's view: {name}**
- AI bullets link to `/trust/#ai`.

---

### 5.1 Campaign Operations · `campaign-operations`

| Key | Copy |
|---|---|
| `seo.title` | Campaign Operations for life sciences brands |
| `seo.description` | Build, QA and release HCP and patient campaigns inside your platforms, with the same gates each time and content adapted with Indegene's Content team. |
| `group` / kicker | 01 · Campaign & Event Operations |
| `name` / H1 | Campaign Operations |
| `problemLine` | Briefs arrive incomplete, each channel needs its own build, and one wrong version can reach an HCP or patient. |
| promise (`oneLiner`) | We brief, build, check and release HCP and patient campaigns inside your platforms, with the same quality gates on each release. |
| `stages` strip | Runs at stages 05–06 · Content adaptation & review → Build, QA & release |
| `parentHref` | Indegene's view: Campaign Operations → https://www.indegene.com/solutions/campaign-operations-pharma |

**Why teams bring us in (`problem[]`)**

| `title` | `text` | `change` |
|---|---|---|
| Briefs arrive incomplete | Requests come in without audiences, assets or approvals, and builds stall. | We check each request at intake, so a build starts with what it needs. |
| Errors reach the audience | A wrong version or a missed suppression list goes out with the send. | Each release passes proof, QA and consent checks, then a named approver on your side. |
| Lists go stale | Lists and content stay fixed while response data says otherwise. | We prune lists, refresh content and geo-target owned channels while campaigns are live. |

**How it runs (`how`)**: drawing `activation()`. Gate labels: Intake → Build → Proof → QA → Consent check → Release.

| Key | Copy |
|---|---|
| `how.title` | Each release passes the same gates |
| `how.lede` | Intake, build, proof, QA, consent check and release approval, in that order, inside your platforms. |
| `tools` | Salesforce · Adobe · Infobip · Jira · your marketing automation platform |
| `how.ai[0]` | Prompt Library prompts support build, QA and deployment tasks. |
| `how.ai[1]` | Execution support gives teams summaries, content lineage and exception visibility. People make the release call. |
| `runBy` | A liaison turns your brand goals into briefs. Build, QA and marketing automation specialists do the work. An engagement manager owns delivery and service levels. |

**Content adaptation & review (`contentReview`, anchor `#content-review`, supporting block after How it runs)**

| Key | Copy |
|---|---|
| `contentReview.eyebrow` | With Indegene's Content team |
| `contentReview.title` (H2) | Content adaptation and review |
| `contentReview.text` | We adapt approved content for each channel and segment and assemble approved modules into builds. Then we route each asset through your review system, to your approvers. New content, medical writing and creative come from Indegene's Content team. |
| `contentReview.items[]` | Channel and segment versions of approved assets · Review packs prepared and routed to your review system · Each review round tracked to approval |
| `contentReview.link` | Content at Indegene → https://www.indegene.com/solutions/ai-content-operations (external) |
| needs proof | Volume or turnaround figures for adaptation and review routing |

**What you get (`whatWeDo[]`)**

| `title` | `text` |
|---|---|
| Intake and brief qualification | Requests checked for audiences, assets and approvals before a build starts. **verify:** Confirm intake qualification is a practice deliverable (research §6.1 cites indegene.com case C4). |
| Campaign build | Email, web, portal and mobile builds in your marketing automation platform or CRM. |
| Proofing and QA | Each build proofed against the approved version and tested before release. |
| Consent and release control | Suppression and consent checks, then sign-off by a named approver on your side. |
| In-flight optimization | List pruning, content refresh and geo-targeting while campaigns are live. |
| Service-level reporting | Turnaround and quality tracked against service levels agreed with you. **verify:** Confirm SLA reporting is practice-delivered (research §6.1, indegene.com C1 and C5). |

**Proof (`proof`)**

| Key | Copy |
|---|---|
| `proof.featured` | ppi-mature-brand-revitalization ⚑ |
| figure | **1,715** new prescribers activated |
| `proof.line` | We ran email, programmatic, paid search and EHR campaigns for a mature brand in a declining PPI market. Non-responders were pruned, content was refreshed against fatigue and weak regions were geo-targeted. 1,715 new prescribers were activated. |
| `proof.also[]` | type-2-diabetes-nbrx-whitespace ⚑ V: "$23M incremental revenue in 10 months" (use this figure only; 130,000 and 101,160 are flagged) · urology-whitespace-primary-care ⚑: "1.9x incremental ROI" |
| `proof.insight` | governed-genai-in-content-operations |
| Flags | publicity on all three. Keep "20-year-old PPI brand" out (compliance P0-5). |
| needs proof | A practice build, QA and release case (stage 06 has none) · "20K+ campaigns delivered" (verify, not rendered) · whether the practice delivered indegene.com cases C1, C3, C4 and C5 |

**FAQ (`faq[]`)**

| `q` | `a` |
|---|---|
| Can we use only this service? | Yes. Bring us in at {stages} for build, QA and release. We work from approved assets that your agency or Indegene's Content team supplies. |
| Which platforms do you build in? | Yours. We build in your marketing automation platform or CRM, for example Salesforce or Adobe, and send through platforms such as Infobip. |
| Do you create or approve content? | No. We adapt approved content and route it to your review system. Your medical, legal and regulatory (MLR) reviewers approve it. New content comes from Indegene's Content team. |
| Who approves a release? | A named person on your side. Each campaign passes proof, QA and consent checks first, following your QA and release SOP. |

**CTA band**: title **Tell us what you need to release.** Line: Bring a recent campaign. We will walk through how it would run with us.

---

### 5.2 EventOps · `/eventops/` (`content/eventops.json`)

EventOps keeps its own page template (formats, phases, loop). This section lists every string that changes, plus the standard blocks.

| Key | Copy |
|---|---|
| `seo.title` | EventOps: event operations for life sciences |
| `seo.description` | EventOps plans, runs and follows up HCP webinars, congresses, speaker programs and meetings, connected to your campaigns and your field team. |
| kicker | 01 · Campaign & Event Operations |
| `headline` / H1 | HCP event operations, from registration to follow-up (unchanged) |
| `problemLine` (new) | HCPs attend a session, then hear nothing until the next invitation. |
| `intro` | We run the operations behind webinars, congresses, speaker programs and HCP meetings. Each event connects to the campaigns around it, and engaged HCPs go to your field team. |
| stage strip | Runs at stages 07–08 · Go live → Field handoff & follow-up |

**Why teams bring us in (`problem[]`, new)**

| `title` | `text` | `change` |
|---|---|---|
| Engagement stops at the session | Attendance is recorded, then nothing happens. | Follow-up campaigns and on-demand content start when the session ends. |
| Events run apart from campaigns | Invitations, reminders and follow-up come from different teams with different lists. | Invitation lists come from your segmentation, and follow-up runs in your campaign platforms. |
| Interested HCPs go cold | Your field team learns too late who engaged. | Engaged HCPs reach your field team in your CRM, with what they attended. |

**How it runs**: the existing phases and loop, with these replacements.

| Key | Current | New |
|---|---|---|
| `phases[plan].items[2]` | Content and speaker materials through MLR | Speaker materials routed through your review |
| `phases[measure].items[1]` | Handoff of engaged HCPs to field and virtual reps | Handoff of engaged HCPs to your field team |
| `loop[3]` | Rep or virtual follow-up | Field team follow-up |
| `runBy` (new) | — | An event operations team runs each event. A liaison coordinates your brand, compliance and agency teams. An engagement manager owns delivery. |
| platforms | Cvent · ON24 · SpotMe | unchanged (ON24 logo verify stays) |

**What you get**: the 4 `formats` (unchanged text), plus 2 new items.

| `title` | `text` |
|---|---|
| Field handoff | Engaged HCPs passed to your field team, with their event history. |
| Attendance and engagement reporting | Reported after each event and fed into the next plan. |

**Proof**

| Key | Copy |
|---|---|
| `proof[0]` (featured) | pain-relief-portfolio-market-share ⚑ V |
| figure | **$45M** incremental sales over 2 years |
| line | Live meeting environments ran alongside email, microsites and social for three mature brands, with HCP follow-up coordinated alongside the client's field force. The portfolio reported $45M in incremental sales over 2 years. |
| `proof[1]` | metastatic-breast-cancer-reactivation ⚑ V: "$14.2M incremental sales in one year" |
| `proofNote` | Live meeting environments and webinars were part of these programs. Clients are not named for confidentiality. |
| Flags | publicity; V; don't show 133% (flagged); legal to confirm the public gain-share description (compliance P2-11) |
| needs proof | A dedicated EventOps case with attendance and follow-up outcomes · events per year · patient event formats (existing placeholders) |

**FAQ** (items 1–3 unchanged)

| `q` | `a` |
|---|---|
| What happens after an event ends? | We run follow-up campaigns and publish on-demand content. Engaged HCPs go to your field team at stage {stage:field}. We report attendance and engagement, and feed what we learn into the next event. |

**`connected[]`**

| `service` | `why` |
|---|---|
| omnichannel-strategy-orchestration | Invitation lists from HCP segmentation, results read against the plan |
| campaign-operations | Speaker materials routed through your review |
| omnichannel-activation | Follow-up with your field team |

**CTA band**: title **Tell us about your next event.** Line: We will show how it connects to your campaigns and your field team. Buttons: Talk to our team (primary) · See formats (secondary).

---

### 5.3 Omnichannel Strategy & Orchestration · `omnichannel-strategy-orchestration`

| Key | Copy |
|---|---|
| `seo.title` | HCP omnichannel strategy and orchestration |
| `seo.description` | HCP segmentation, whitespace, journeys, channel mix and next best action, with the measurement plan and control group set before anything is built. |
| kicker | 02 · Omnichannel Strategy & Activation |
| H1 | Omnichannel Strategy & Orchestration |
| `problemLine` | Target lists are sized for the field, channel teams plan in silos, and nobody can say what each channel added. |
| promise | We decide which HCPs matter, what each should hear next and through which channel. We also set how the result will be measured before anything is built. |
| stage strip | Runs at stages 01–03 and 09 · Plan → Measure & optimize |

**Why teams bring us in**

| `title` | `text` | `change` |
|---|---|---|
| Whitespace goes unreached | Target lists are sized for field capacity, so HCPs with potential outside the call plan hear nothing. | We rank HCPs outside the call plan by prescribing potential, digital affinity and access. |
| Channels plan in silos | Email, media and field plans are made separately, so messages drift apart. | Each segment gets one journey, channel mix and set of next best action rules, agreed before any asset is built. |
| Spend is hard to defend | Without a control group, nobody can show what the program added. | Test and control groups are matched before launch, and each channel's contribution is modeled. |

**How it runs**: the 3 plan steps as text, then `measurement()` in `#measurement`.

| Key | Copy |
|---|---|
| `how.title` | Plan first, then measure against it |
| `how.steps[0]` | **Brief and diagnosis.** Objectives, constraints and the success model, with the control group set. |
| `how.steps[1]` | **Segment and size.** HCP segments and whitespace, ranked by potential and affinity. |
| `how.steps[2]` | **Design journeys and rules.** Journeys, channel roles, cadence, call plans and next best action rules for each segment. |
| `measurement.title` (H2, `#measurement`) | How we measure |
| `measurement.lede` | Three instruments, kept separate. |
| `measurement.items[]` | **Test versus control.** Incremental Rx and revenue against a matched holdout group. · **Digital Rep Equivalence (DRE).** A model that values each digital touch in rep-call terms. · **Channel effectiveness.** Each channel's contribution, with scenarios for where to reallocate. |
| `measurement.note` | Results are reported in new writers, NBRx, TRx, revenue and ROI. Each result states its method. |
| `tools` | Invisage™ HCP Insights · HCP Smart Profile · Customer Scoring · NEXT HCP Journey Optimization · Digital Rep Equivalence · Channel Effectiveness model · Promotional mix optimizer |
| `how.ai[0]` | AI/ML micro-segmentation and HCP Smart Profile insights shape the segments. |
| `how.ai[1]` | NEXT HCP Journey Optimization proposes channel mix and next best action. Your brand team approves the plan. |
| `runBy` | An omnichannel orchestrator leads, with strategists and analysts. An engagement manager owns governance and KPIs. |
| verify | Product team to confirm the AI/ML labels (compliance P1-5). Confirm that DRE, Channel Effectiveness and the mix optimizer stay practice tools (research §5.2). Drop the "1.8M+ HCP profiles" tool line (conflicts with 3.5M+, research §9). |

**What you get**

| `title` | `text` |
|---|---|
| HCP segmentation | Segments built on Rx potential, digital affinity, specialty and payer access. |
| Whitespace identification | HCPs with prescribing potential outside your current target list. |
| Journeys and channel mix | HCP journeys, channel roles, cadence and call plans for each segment, and patient journeys where the brand runs them. **verify:** Confirm patient journey scope (existing note; evidence: pediatric rare-disease case). |
| Next best action rules | Rules and guardrails for what each HCP receives next, approved by your brand team. |
| Measurement plan | KPIs and a matched control group, set at the brief. |
| Results and reads | Test-versus-control, DRE and channel effectiveness reads that feed the next plan. |

**Proof**

| Key | Copy |
|---|---|
| `proof.featured` | eu-channel-mix-optimization ⚑ |
| figure | **20%** lower marketing spend · **10%** higher brand sales |
| `proof.line` | We scored HCP channel affinity, modeled each channel's contribution and reallocated spend through scenario analysis across EU markets. Marketing spend fell 20% and brand sales rose 10% across three brands. |
| `proof.also[]` | cardiovascular-digital-first-transition ⚑: "9% TRx growth year on year" (lead with this; $100M is flagged) · dlbcl-launch-360-customer-view ⚑: "20% increase in next best action adoption" |
| `proof.insight` | whitespace-is-where-growth-hides · digital-rep-equivalence-explained (keep its own 20.5x flag, compliance P1-1) |
| Flags | publicity on all three |

**FAQ**

| `q` | `a` |
|---|---|
| Can we use only this service? | Yes. Bring us in for the plan alone and hand it to your own teams or agency, or connect it to Omnichannel Activation. |
| What data do you use for segmentation? | Your CRM and prescribing data, combined with Indegene's HCP data assets and tools such as Invisage™ HCP Insights. Data use follows your policies and licenses. |
| What is Digital Rep Equivalence? | A model that values each digital interaction in rep-call terms. Field and digital can then be planned in one unit. |
| When is the control group set? | At the brief, before launch. Groups are matched first, so lift is the difference between test and control. |

**CTA band**: title **Bring us your brief.** Line: We will show where whitespace sits and how we would measure the result.

---

### 5.4 Omnichannel Activation · `omnichannel-activation`

| Key | Copy |
|---|---|
| `seo.title` | Omnichannel activation for HCP campaigns |
| `seo.description` | Take the plan live across email, rep-triggered email, web, HCP portals, social and events, sequenced by response and coordinated with your field team. |
| kicker | 02 · Omnichannel Strategy & Activation |
| H1 | Omnichannel Activation |
| `problemLine` | The plan is approved, but each channel goes live on its own calendar, and your field team hears about engaged HCPs too late. |
| promise | We take the plan live across your owned channels, change the sequence as HCPs respond and keep your field team in step. |
| stage strip | Runs at stages 07–08 · Go live → Field handoff & follow-up |

**Why teams bring us in**

| `title` | `text` | `change` |
|---|---|---|
| Channels go live out of step | Email, web, portals and events launch on separate calendars. | One team sequences the channels against the plan, segment by segment. |
| Sequences don't react | The next touch stays fixed while response data says otherwise. | We change the next touch as HCPs open, click, attend or go quiet. |
| Interest goes unanswered | HCPs engage with a campaign or event and get no timely follow-up. | Your field team gets rep-triggered email, CRM suggestions and alerts for HCPs who engaged. |

**How it runs**: drawing `fieldHandoff()`, reworked. Labels: Channel response → Next digital touch, or Alert to your field team → Rep-triggered email or CRM suggestion → Response feeds the plan.

| Key | Copy |
|---|---|
| `how.title` | Each response decides the next touch |
| `how.lede` | Responses come back from each channel. Either the next digital touch changes, or your field team gets an alert. |
| `how.channels` (inline list) | Email · Rep-triggered email · Web and microsites · HCP portals such as Doximity · Social · Mobile, SMS and WhatsApp, subject to your consent records · Webinars and live meetings through EventOps · Paid media through Media Planning & Operations |
| `field.title` (H2, `#field`) | Coordinated with your field team |
| `field.text` | Field coverage stays with your team. We set up rep-triggered email, CRM suggestions and alerts, and hand off HCPs who engaged with a campaign or event. Calls and outcomes are logged in your CRM, so field and digital teams see the same history. |
| `tools` | Salesforce · Adobe · Infobip · Cvent · ON24 · SpotMe |
| `how.ai[0]` | Next best action recommendations support your field team. The rep decides. |
| `runBy` | Omnichannel orchestrators run the sequence with channel and activation specialists. An engagement manager owns delivery and KPIs. |

**What you get**

| `title` | `text` |
|---|---|
| Channel activation | Email, web and microsites, HCP portals, social and mobile, live against the plan. |
| Rep-triggered email | Approved emails your field team sends from your CRM, with responses tracked. |
| Field suggestions and alerts | CRM suggestions and alerts when an HCP engages with a campaign or event. |
| Engaged-HCP handoff | HCPs who engaged, passed to your field team with their history. |
| In-flight sequencing | Next touches changed by response, inside guardrails your brand team approved. |
| Patient awareness campaigns | Awareness campaigns for patients and caregivers, where the brand runs them. **verify:** Confirm patient awareness activation scope (research §2.6; pediatric rare-disease case). |

**Proof**

| Key | Copy |
|---|---|
| `proof.featured` | urology-whitespace-primary-care ⚑ |
| figure | **1.9x** incremental ROI · **3,767** new writers activated · **99%** reach across targeted HCPs |
| `proof.line` | We activated a four-channel journey across email, programmatic, social and EHR for a urology brand moving into primary care. Messaging stayed unified across channels. 3,767 new writers were activated, at 1.9x incremental ROI. |
| `proof.also[]` | pediatric-rare-disease-awareness ⚑: "$7M incremental revenue in 12 months" (don't show 15%, flagged; no diagnosis-speed claims, compliance P1-7) · restless-legs-syndrome-mature-brand ⚑: "32% increase in Rx" |
| Flags | publicity on all three; urology 20.5x never shown (compliance P1-1) |
| needs proof | Activation operating metrics (channels live per program, time from approval to live) · field-coordination proof without virtual reps · SMS and WhatsApp in client delivery |

**FAQ**

| `q` | `a` |
|---|---|
| How is this different from Campaign Operations? | Campaign Operations builds, checks and releases each asset. Activation decides which channels go live, for whom and in what order, and changes the sequence as HCPs respond. |
| Do you provide field reps? | No. We coordinate with your field team through rep-triggered email, CRM suggestions, alerts and handoffs. Medical requests go to your medical team, and safety reports go to your pharmacovigilance process. |
| Can you run SMS and WhatsApp? | Yes, where your consent records allow it. You hold the opt-in, under local rules. |
| Do you run paid media too? | Yes, through Media Planning & Operations. Paid media is one input to the activation plan. |

**CTA band**: title **Tell us what needs to go live.** Line: We will show how your channels and your field team would run as one sequence.

---

### 5.5 Media Planning & Operations · `media-planning-operations`

Client decision 3: the practice owns planning, buying and operations. The scope is stated plainly. No media results are shown until a practice media case exists.

| Key | Copy |
|---|---|
| `seo.title` | Pharma media planning, buying and operations |
| `seo.description` | We plan, buy, traffic and optimize programmatic, EHR, search, social and endemic HCP media for life sciences brands, in full or alongside your agency. |
| kicker | 03 · Marketing & Media Operations |
| H1 | Media Planning & Operations |
| `problemLine` | Media is planned in one place, bought in another and trafficked by a third, so spend keeps running after the response has changed. |
| promise | We plan, buy, traffic and optimize your HCP media, and patient media where the brand runs it, in full or alongside your media agency. |
| stage strip | Runs at stages 03 and 06–07 · Journey & channel mix → Build → Go live |
| verify | Confirm that patient media is in scope before publishing "patient media where the brand runs it" (style sheet rule 5). |

**Why teams bring us in**

| `title` | `text` | `change` |
|---|---|---|
| Media sits outside the plan | Paid media is planned apart from email, field and events. | The media plan is built from the same segments and journeys as the rest of the program. |
| Spend runs on a fixed plan | Budgets stay fixed while response data says otherwise. | We pace and reallocate spend while campaigns are live. |
| Too many hands on one campaign | Planning, buying and trafficking sit with different partners. | One team plans, buys and runs the media, or works inside the split you have with your agency. |

**How it runs**: new 4-step strip: Plan → Buy → Traffic → Optimize.

| Key | Copy |
|---|---|
| `how.title` | Four steps, one team |
| `how.steps[0]` | **Plan.** Audiences, channels, budget and flighting, taken from the omnichannel plan. |
| `how.steps[1]` | **Buy.** Inventory bought across programmatic, EHR, search, social and endemic HCP platforms. |
| `how.steps[2]` | **Traffic.** Approved creative trafficked, tagged and checked before launch. |
| `how.steps[3]` | **Optimize.** Pacing, bids and budgets adjusted while campaigns run. |
| `how.channels` | Programmatic display · EHR messaging · Paid search · Paid social · Endemic HCP platforms and portals such as Doximity |
| `how.creative` | Creative comes from your agency or Indegene's Content team and runs only after approval in your review system. |
| `how.ai[0]` | The promotional mix optimizer and channel effectiveness model inform budget splits. Your brand team approves the plan. |
| `runBy` | Media planning and operations specialists run the media with an omnichannel orchestrator. An engagement manager owns delivery and reporting. |

**What you get**

| `title` | `text` |
|---|---|
| Media strategy and plan | Channel mix, budget and flighting by segment, tied to the omnichannel plan. |
| Media buying | Programmatic, EHR, paid search, paid social and endemic HCP media. |
| Trafficking and setup | Approved creative versions trafficked, tagged and quality-checked before launch. |
| Pacing and optimization | Spend paced and reallocated while campaigns run. |
| Agency coordination | We work alongside your media agency of record where you have one. |
| Media reporting | Delivery and response reported against the measurement plan. |

**Proof**: **not rendered** (architecture §4.2).
- needs proof: any case that shows the practice planned or bought media · media-specific results (pacing, cost, reach) · whether BioPharm media work counts as the practice's.
- Case tags for urology, PPI, T2D and others record only that paid channels ran. They are not evidence of planning or buying, so they are not shown as media proof.
- Do not cite the BioPharm release or the Launch Excellence "Media and AOR Services" wording as practice proof.

**FAQ**

| `q` | `a` |
|---|---|
| Do you buy media, or only run it? | Both. We plan, buy, traffic and optimize, in full or alongside your media agency. |
| Can you work with our media agency? | Yes. We can take planning, buying or operations, or coordinate with your agency so all paid media follows one plan. |
| Who approves the creative? | Your reviewers. Creative comes from your agency or Indegene's Content team and runs only after approval in your review system. |
| How do you report results? | Against the measurement plan set at the brief. Media sits next to the other channels, so you can see what each one added. |

**CTA band**: title **Bring us your media plan.** Line: We will show how planning, buying and operations would run with the rest of your program.

---

### 5.6 Marketing Operations · `marketing-operations`

| Key | Copy |
|---|---|
| `seo.title` | Pharma marketing operations and CRM integration |
| `seo.description` | CRM and marketing automation integration, consent-aware data, intake, workflow and SLA reporting, run inside the platforms you already license. |
| kicker | 03 · Marketing & Media Operations |
| H1 | Marketing Operations |
| `problemLine` | Platforms don't talk to each other, HCP data sits in silos, and requests reach the team through email threads. |
| promise | We connect and run the platforms, data and workflows behind your campaigns, inside the systems you license. |
| stage strip | Runs at stage 04 · Platform readiness & integration |

**Why teams bring us in**

| `title` | `text` | `change` |
|---|---|---|
| HCP data sits in silos | CRM, automation and partner data each hold part of the picture. | We unify siloed HCP data into one customer view. |
| Calls and campaigns don't connect | Rep activity and automated campaigns don't inform each other. | CRM and marketing automation are connected, so calls and campaigns share one record. |
| Work arrives in pieces | Requests come through email threads, and nobody can see turnaround. | One intake path, one workflow and service levels you can track. |

**How it runs**: drawing `systemContext()`. Keep its disclaimer.

| Key | Copy |
|---|---|
| `how.title` | We work in your systems |
| `how.lede` | Your CRM, marketing automation, consent and data stay yours. We connect channels, events and media back to them. |
| `tools` | Salesforce · Salesforce Agentforce · Adobe · Microsoft · Infobip · Jira · NEXT Commercial Data Warehouse |
| `tools.note` | Product names are trademarks of their respective owners. Their use does not imply endorsement by, or partnership with, those companies unless stated. |
| `how.ai[0]` | Agentic workflows built on Salesforce Agentforce route tasks and stop at role-based checkpoints. |
| `runBy` | Marketing technology and automation specialists do the work. A liaison coordinates your brand, market and technical teams. An engagement manager owns service levels and escalation. |
| verify | Agentforce in client delivery, not roadmap (existing note) · NEXT casing (existing note) |

**What you get**

| `title` | `text` |
|---|---|
| CRM and automation integration | CRM connected to marketing automation for call follow-up and automated campaigns. |
| Consent and preference setup | Your consent system stays the source of record, and audiences are checked against it before each build. |
| Data capture | Capture that feeds live campaign optimization. |
| Unified HCP view | Siloed systems unified into a single customer view. |
| Intake and workflow | One request path, with tasks routed and tracked in your workflow tools. **verify:** Practice delivery (research §6.4; indegene.com C1–C5). |
| Operations hub and SLAs | Defined roles, a campaign journey and service levels reported to you. **verify:** as above. |

**Proof**

| Key | Copy |
|---|---|
| `proof.featured` | dlbcl-launch-360-customer-view ⚑ |
| figure | **75K** customer profiles unified |
| `proof.line` | We unified siloed systems for two launch partners into one view of 75,000 customer profiles for a co-commercialized oncology launch. Next best action adoption in the field rose 20%. |
| `proof.also[]` | multiple-sclerosis-launch-whitespace ⚑ V: "12% incremental Rx growth vs control in the 6-month pilot" ($87M and 9.5x are flagged; don't show) · metastatic-breast-cancer-reactivation ⚑ V: "$14.2M incremental sales in one year" |
| Flags | publicity on all three; DLBCL descriptor stays generalized (compliance P0-5) |
| needs proof | Whether the practice delivered indegene.com C1–C3 (98% SLA compliance, 99% deliverability). Don't use these figures until confirmed. |

**FAQ**

| `q` | `a` |
|---|---|
| Can we use only this service? | Yes. Platform work at {stages} can be a standalone project, or the base for campaigns we run on top. |
| Do you replace our platforms? | No. We work in the platforms you license, such as Salesforce, Adobe and Microsoft. Your data, consent records and configuration stay yours. |
| How do you handle consent? | Your consent and preference system stays the source of record. Audiences are checked against it before each build. |
| What does the operations hub include? | A defined team and roles, one intake path and a campaign journey, with service levels agreed at the start and reported to you. |

**CTA band**: title **Show us your stack.** Line: We will map where data, consent and requests break down, and what we would connect first.

---

### 5.7 Lifecycle Optimization · `lifecycle-optimization`

| Key | Copy |
|---|---|
| `seo.title` | Lifecycle optimization for mature pharma brands |
| `seo.description` | Keep mature and pre-LOE brands growing after the field moves on. Reactivate lapsed writers, reach whitespace and measure results against control. |
| kicker | 04 · Growth & Visibility |
| H1 | Lifecycle Optimization |
| `problemLine` | Your field team moves to new launches, and a mature brand that still has room to grow loses its support. |
| promise | We keep mature brands growing, including in the years before loss of exclusivity (LOE). We do it with precise targeting, coordinated digital coverage and results measured against control. |
| stage strip | Uses all nine stages for mature brands → `/how-we-work/#workflow` |
| `parentHref` | Indegene's view: Lifecycle Optimization → https://www.indegene.com/solutions/lifecycle-optimization-pharma |

**Why teams bring us in**

| `title` | `text` | `change` |
|---|---|---|
| The field moves on | Reps move to pipeline launches, and mature brands lose support. | Coordinated digital coverage keeps HCP contact going, valued in rep-call terms. |
| Loyal writers lapse | Prescribers drift away, and the same messages stop working. | We find dormant and inactive writers and reach them again with refreshed, approved content. |
| Spend is hard to defend | Budgets shrink as the brand ages. | Results are measured against a matched control group, so you can show what the program added. |

**How it runs**: no drawing; three text cards.

| Key | Copy |
|---|---|
| `how.title` | Target, run, measure, repeat |
| `how.cards[0]` | **Target.** Rank lapsed writers and whitespace HCPs by potential and channel affinity. |
| `how.cards[1]` | **Run.** Email, rep-triggered email, media and events, coordinated with the field support that remains. |
| `how.cards[2]` | **Measure.** Read lift against a matched control and feed it into the next cycle. |
| `tools` | Invisage™ HCP Insights · NEXT HCP Journey Optimization · Digital Rep Equivalence · Customer Scoring |
| `how.ai[0]` | NEXT HCP Journey Optimization proposes the channel mix and next best action. Your brand team approves. |
| `runBy` | Omnichannel orchestrators run the program with activation and campaign teams. An engagement manager owns the account and the commercial model. |

**What you get**

| `title` | `text` |
|---|---|
| Lapsed-writer reactivation | Dormant and inactive prescribers found, prioritized and reached again. |
| Whitespace growth | HCPs with potential outside the current target list, reached through digital channels. |
| Coverage in rep equivalents | Digital and non-personal coverage measured with Digital Rep Equivalence (DRE). |
| Loyalty waves | Gratitude and loyalty campaigns for consistent prescribers. |
| Closed-loop measurement | Lift read against matched controls and fed into the next targeting cycle. |
| Managed brand operations | Where it fits, we run a brand's commercial program, including gain-share models. **verify:** Legal to confirm the public description of gain-share and managed brand operations (compliance P2-11). |

**Proof**

| Key | Copy |
|---|---|
| `proof.featured` | oncology-dormant-writer-reactivation ⚑ V |
| figure | **$28.4M** incremental sales from lapsed writers · **12%** above control group |
| `proof.line` | With field reps reassigned to new launches, a mature oncology brand reached 629 dormant and inactive prescribers. The program used rep-triggered email and programmatic ads, with follow-up by the client's field and medical teams. The target group performed 12% above control, and incremental sales reached $28.4M. |
| `proof.also[]` | ophthalmology-co-promotion ⚑: "$4.2M incremental revenue in 6 months, above forecast" (no per-brand dollar figures, compliance P0-5; "3 → 7" is flagged) · restless-legs-syndrome-mature-brand ⚑: "32% increase in Rx" |
| Flags | publicity on all three; V on oncology (generalized); the medical-writer narrative is a historical fact and not a claim (architecture D3) |
| Keep out | 800 → 300 reps (client-confidential) · $100M (duplicate flag) · indegene.com parent statistics |

**FAQ**

| `q` | `a` |
|---|---|
| When does a brand need this? | When field support moves to new launches, when prescribing plateaus, or in the years before loss of exclusivity. |
| How do you compare digital and field coverage? | Digital Rep Equivalence values each digital touch in rep-call terms. You can then plan coverage in one unit. How much field coverage to keep is your decision. |
| How do you show the result? | Against a matched control group, set before launch. Each result states its method. |
| Can you run a whole brand? | Where it fits, yes. We can run a brand's commercial program, and some programs link fees to results. |

**CTA band**: title **Tell us about your mature brands.** Line: We will show where lapsed writers and whitespace sit, and how we would measure the result.

---

### 5.8 AI Search Optimization · `ai-search-optimization` (lean, ≤ 350 words)

Client decision 5: delivered **with Indegene's AI search specialists**. Claims stay modest. Never promise placement. No proof block.

| Key | Copy |
|---|---|
| `seo.title` | AI search optimization for pharma brands |
| `seo.description` | With Indegene's AI search specialists, we check how AI assistants answer HCP and patient questions and improve the approved content behind them. |
| kicker | 04 · Growth & Visibility |
| H1 | AI Search Optimization |
| `problemLine` | HCPs and patients now ask AI assistants about your disease area. You may not know what those answers say about your brand. |
| promise | With Indegene's AI search specialists, we check those answers and improve the approved content they draw on. |
| stage strip | Runs alongside the lifecycle → `/how-we-work/#workflow` |
| `parentHref` | Indegene's view: AI Search Optimization → https://www.indegene.com/solutions/ai-search-optimization-pharma |

**Why teams bring us in**

| `title` | `text` | `change` |
|---|---|---|
| You can't see the answer | AI answers can leave out your brand or repeat outdated information. | We record whether your brand appears, how accurate the answer is and what it cites. |
| Approved content is hard to read | Owned pages aren't built for AI tools to quote. | We restructure approved content as questions and answers. |
| Findings stay in a report | AI-answer findings rarely reach search or media plans. | We feed them into your omnichannel plan. |

**How it runs**: three text cards.

| Key | Copy |
|---|---|
| `how.cards[0]` | **Baseline.** Run your priority HCP and patient questions and record what the answers say. |
| `how.cards[1]` | **Improve.** Fix approved owned content and structured data, through your review. |
| `how.cards[2]` | **Monitor.** Track accuracy over time and route wrong answers for correction. |
| `runBy` | Delivered with Indegene's AI search specialists. An omnichannel orchestrator connects the work to your plan. |

**What you get**

| `title` | `text` |
|---|---|
| AI visibility baseline | Whether your brand appears, how accurate the answer is and which sources are cited. |
| Priority question set | Real HCP and patient questions mapped to your approved narrative. |
| Owned-content fixes | Question-and-answer structure, structured data and crawlability on your owned sites. |
| Monitoring and correction routing | Wrong or outdated answers routed into your review process. |

**Compliance note (`complianceNote`, shown as a quiet callout)**

> We don't write or approve medical claims. Content changes are made with Indegene's Content team and go through your medical, legal and regulatory (MLR) review. Clinical evidence stays with your Medical Affairs team.

**Proof**: **not rendered**.
- needs proof: everything (a practice GEO case and any metric).
- Do not use the SEO organic-traffic case (C8). It is SEO, not AI visibility.
- Do not use the indegene.com figures 40%, 30% or 2x, or the market statistics (230M+, 81%, 0.6%, 89%).
- Do not use "Share of Algorithm" or LLMO.

**FAQ**

| `q` | `a` |
|---|---|
| Can you guarantee our brand appears in AI answers? | No. No one controls how AI assistants answer. We measure whether your brand appears and is described accurately, and improve the chance that AI tools find your approved content. |
| Who does the work? | Indegene's AI search specialists, with an omnichannel orchestrator from our team. |
| Does this change our content? | Only approved content, and only through your review. Rewrites come from Indegene's Content team. |

**CTA band**: title **Start with a baseline.** Line: We will run your priority HCP and patient questions and show what the answers say today.

---

## 6. How we work · `#team` (new section in `howWeWork()`)

Placement: after the lifecycle, before the engagement models. `/about/#people` links here and doesn't repeat it. "Liaison" never means anyone who talks to HCPs.

| Key | Copy |
|---|---|
| `team.title` (H2) | Who runs your program |
| `team.lede` | One accountable team on your account, working with your brand, market and agency teams. |

| Role (`team.roles[].name`) | `role` (one line) | `responsibilities[]` (3) |
|---|---|---|
| Engagement managers | The accountable lead for your program. | Own delivery, governance and escalation across every service on your account · Set and report KPIs and service levels · Run program reviews with your brand and omnichannel leads |
| Omnichannel orchestrators | Plan and run your omnichannel program day to day. | Run the plan across field, digital and traditional channels · Set tactic KPIs and recommend changes from the data · Coordinate your stakeholders, agencies and Indegene teams |
| Liaisons | Your single point of contact between brand teams, agencies and Indegene delivery. | Turn brand goals into briefs and tasks · Coordinate brand, agency and technical teams in each market · Keep assets moving through your review process on time |

| Key | Copy |
|---|---|
| `team.note` | Supported by build, QA, marketing technology, media, analytics and event specialists, and by Indegene's Content team for content. |
| needs proof | Team sizes and ratios · onshore and offshore wording · any retention or SLA statistic. Publish none of these. |

---

## 7. Lifecycle stages (`content/lifecycle.json`)

Only the changed stages are listed. Stages 01, 02, 04, 06 and 09 keep their names and role text; only their `services` change (architecture §3.1).

| `n` | `name` | `short` | `role` (one-liner) | Other copy |
|---|---|---|---|---|
| 03 | Journey & channel mix (unchanged) | Journeys | Design HCP and patient journeys, channel orchestration, cadence, call plans and the media plan. | — |
| 05 | **Content adaptation & review** | Content | Adapt approved content for each channel and segment and route it through your review system. New content comes from Indegene's Content team. | `supporting: true`; `supportingLabel`: **With Indegene's Content team**; `ai`: GenAI adaptation of approved modules; `aiShort`: GenAI; `tools`: Approved modules · Your review system; `proof`: type-2-diabetes-nbrx-whitespace ⚑ V |
| 06 | Build, QA & release (unchanged) | Build & QA | Build campaigns, event assets and media setups, proof them against the approved version, then test and release with controls. | `proofNote` unchanged: "No published case study yet." (needs proof) |
| 07 | **Go live: campaigns, media & events** | Go live | Take email, rep-triggered email, web, portals, social and mobile live. Run paid media. Run webinars, congresses, speaker programs and HCP meetings. | — |
| 08 | **Field handoff & follow-up** | Field | Coordinate with your field team through rep-triggered email, suggestions and alerts, and hand off HCPs who engaged with a campaign or event. Runs alongside go-live. | `tools`: Rep-triggered email · CRM suggestions; `ai`: Next best action recommendations; `proof`: oncology-dormant-writer-reactivation ⚑ V |

Stage 07 keeps its existing colon form ("Go live: …"). It is a label, not a heading reveal. If the designer wants it colon-free, use "Campaigns, media and events go live".

`/how-we-work/` assembly lede (brand review 2.50, kept): "Every program runs through the same nine stages, on your platforms, with AI inside the work and people approving each release. Results feed the next brief, so engagement stays always-on between campaign waves."

---

## 8. Navigation and footer (`src/templates/layout.mjs`)

### 8.1 Top nav

Labels unchanged: What we do · EventOps · AI & Cortex · Who we serve · How we work · Case studies. Utility: Insights · Planning an RFP? · Trust Center · About. CTA: **Talk to our team**.

### 8.2 "What we do" mega panel (`menus().services`)

| Column title | Items (name · `menuDesc`) |
|---|---|
| 01 Campaign & Event Operations | Campaign Operations · Build, QA and release across channels / EventOps · Webinars, congresses and speaker programs |
| 02 Strategy & Activation | Omnichannel Strategy & Orchestration · Audiences, journeys, next best action, measurement / Omnichannel Activation · Every channel live, with your field team |
| 03 Marketing & Media Operations | Media Planning & Operations · Media planned, bought and optimized / Marketing Operations · Platforms, data, intake and SLAs |
| 04 Growth & Visibility | Lifecycle Optimization · Growth for mature and pre-LOE brands / AI Search Optimization · Accurate brand answers in AI search |
| Feature tile | **AI & Cortex** · AI inside the workflow (existing text) |
| Foot label | I want to |
| Foot links (`WANTS`) | scale campaign output → campaign-operations · run a congress → `/eventops/#congress` · find whitespace HCPs → omnichannel-strategy-orchestration · grow a mature brand → lifecycle-optimization · plan and buy HCP media → media-planning-operations |
| All link | View all services |

Drawer (`drawerSubs`): the same 4 column titles as `<details>` summaries, 8 links, then "All services".

### 8.3 Footer columns (`footer()`)

| Column label | Link labels (in order) |
|---|---|
| What we do | Campaign Operations · EventOps · Omnichannel Strategy & Orchestration · Omnichannel Activation · Media Planning & Operations · Marketing Operations · Lifecycle Optimization · AI Search Optimization · AI & Cortex |
| Who we serve | Overview · Pharmaceuticals · Emerging biotech · Medical devices & diagnostics · Animal health |
| Practice | How we work · Case studies · Insights · About · Trust Center · Planning an RFP? · Contact |
| Indegene | Content at Indegene (/solutions/ai-content-operations) · Campaign Operations at Indegene (/solutions/campaign-operations-pharma) · AI Search Optimization at Indegene (/solutions/ai-search-optimization-pharma) · Medical Affairs at Indegene (/solutions/medical-affairs-solutions) · Indegene Cortex (/platform/cortex) · Our story · Careers |

All "Indegene" links are external, on `https://www.indegene.com`. Our story and Careers keep their current hrefs.

---

## 9. Open items for the owner (copy-side)

| # | Item | Where |
|---|---|---|
| 1 | Group 02 label is 33 characters, one over the limit. Choose: keep it, or use "Strategy & Activation" on the pill | §2.1 |
| 2 | Patient media in scope? | §5.5 |
| 3 | Patient awareness activation and patient journey scope (existing verify) | §5.3, §5.4 |
| 4 | Intake, SLA reporting and the operations hub as practice deliverables (indegene.com C1–C5) | §5.1, §5.6 |
| 5 | Legal sign-off on describing gain-share and managed brand operations | §5.2, §5.7 |
| 6 | Optional AI-answers shift on the homepage, only after the AISO page is signed off | §3.1 |
| 7 | Compliance to approve the generalized V-case wording used in proof lines (pain-relief, oncology-dormant, MS, MBC, T2D) | §3.5, §5 |
| 8 | Needs proof (not rendered): a build/QA/release case, a media case, an EventOps case, any AISO evidence, team sizes | §5, §6 |
