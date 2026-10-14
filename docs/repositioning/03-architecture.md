# 03 · Target architecture: repositioning

Practice site: Omnichannel Campaign Operations, a practice of Indegene. Written 8 Oct 2026 by the product strategy and IA lead.

**Inputs:**
- `00-client-decisions.md` (final, governs)
- `01-source-research.md`
- `docs/product-review/00-SUMMARY.md` and `01-product-ia.md`
- `content/*.json`, `src/build.mjs`, `src/templates/layout.mjs`, `src/lib/form-schema.mjs`
- The indegene.com "What We Offer" capture in `proto/`

**Companion:** `02-offer-component-spec.md` (designer) specifies the expanding-panel component. This document supplies its content and every route, menu and redirect around it.

**Headline.** We are moving from 7 lifecycle-phase services to **8 offerings in 4 numbered groups of 2**. The structure follows what the practice owns: Campaign & Event Operations, Omnichannel Strategy & Activation, Marketing & Media Operations, and Growth & Visibility.
- **Retired:** Content & MLR (it becomes a supporting capability inside Campaign Operations), Field & Virtual Engagement (field coordination moves into Omnichannel Activation), and Measurement & Analytics as a separate line (it folds into Omnichannel Strategy & Orchestration).
- **Redirects:** 5 service URLs get a 301.
- **New pages:** 4.
- **Unchanged:** EventOps, AI & Cortex and the 9-stage lifecycle stay.
- **People model:** liaisons, engagement managers and omnichannel orchestrators are all client-facing roles. They get one canonical section on How we work and are named on every offering. They are not an offering.

**Copy rules carried into every row below:** no OCO, OSO or OA in visible copy; no "Tandem"; US English; "Talk to our team"; never promise placement in AI answers.

---

## 1. Service architecture

### 1.1 The four groups (What We Offer content)

| # | Group (panel label) | Panel intro (one line) | Offerings (cards) | Default |
|---|---|---|---|---|
| 01 | **Campaign & Event Operations** | Every campaign and every event built, checked, released and followed up the same way. | Campaign Operations · EventOps | **Open** |
| 02 | **Omnichannel Strategy & Activation** | Decide who to reach and how, run every channel as one plan with your field team, and measure what it adds. | Omnichannel Strategy & Orchestration · Omnichannel Activation | Closed |
| 03 | **Marketing & Media Operations** | Run the media, platforms and workflows your programs depend on. | Media Planning & Operations · Marketing Operations | Closed |
| 04 | **Growth & Visibility** | Programs for brands that need a second growth curve, or accurate presence in AI answers. | Lifecycle Optimization · AI Search Optimization | Closed |

Why 01 is open: Campaign Operations is the practice's namesake and the one offering it owns completely. The plan-to-measure order is still told in full on How we work. Alternative: D1.

**Grid fill**, to confirm against 02-offer-component-spec. Each expanded panel has 2 offering cards plus 2 context cells, so the 2×2 grid is always full:

| Group | Cell 3: proof card (§4.3) | Cell 4: context card (link) |
|---|---|---|
| 01 | ppi-mature-brand-revitalization | "Content adaptation and review, with Indegene's Content team" → https://www.indegene.com/solutions/ai-content-operations (external) |
| 02 | urology-whitespace-primary-care | "Who runs your program" → `/how-we-work/#team` |
| 03 | dlbcl-launch-360-customer-view | "AI & Indegene Cortex" → `/ai/` |
| 04 | oncology-dormant-writer-reactivation | "Indegene's view: AI Search Optimization" → https://www.indegene.com/solutions/ai-search-optimization-pharma (external) |

### 1.2 Offerings

The card tagline follows the indegene.com pattern (name + short line + "Explore"). The one-liner is for the mega menu, the index and the meta description.

| Grp | Offering (H1) | URL | Card tagline | One-line value statement | Indegene's view link | Status |
|---|---|---|---|---|---|---|
| 01 | **Campaign Operations** | `/what-we-do/campaign-operations/` | Every release, built and checked the same way | Brief, build, check and release HCP and patient campaigns on time, inside your platforms, with the same quality gates every time. Content adaptation and review routing are handled with Indegene's Content team. | /solutions/campaign-operations-pharma | **Keep**; H1 renamed from "Campaign Operations & Activation"; adds `#content-review` |
| 01 | **EventOps** | `/eventops/` | Events that keep working after the session ends | Webinars, congresses, speaker programs and HCP meetings, planned, run and followed up, with engaged HCPs handed to your field team. | — | **Keep** |
| 02 | **Omnichannel Strategy & Orchestration** | `/what-we-do/omnichannel-strategy-orchestration/` | One plan for every channel, set before anything is built | Decide which HCPs matter, what each should hear next and through which channel, and measure the result against a control group. | — | **Rename + merge**: audience-journey-strategy + measurement-analytics (`#measurement`) |
| 02 | **Omnichannel Activation** | `/what-we-do/omnichannel-activation/` | Every channel live, in step with your field team | Take the plan live across email, rep-triggered email, web, portals, social, programmatic and events, sequenced by response and coordinated with your field team. | — | **New** (channel scope from campaign-operations; field coordination (`#field`) from field-virtual-engagement) |
| 03 | **Media Planning & Operations** | `/what-we-do/media-planning-operations/` | HCP and patient media, planned, bought and run | Plan, buy, traffic and optimize programmatic, EHR, search, social and endemic HCP media, end to end or alongside your media agency. | — | **New**. Owned in full: planning, buying and operations (client decision 3) |
| 03 | **Marketing Operations** | `/what-we-do/marketing-operations/` | The platforms and workflows behind every campaign | CRM and marketing automation integration, consent-aware data, intake and workflow, and an operations hub with SLAs, inside the platforms you license. | — | **Rename + widen** from platform-integration-automation |
| 04 | **Lifecycle Optimization** | `/what-we-do/lifecycle-optimization/` | Growth for mature and pre-LOE brands | Keep mature brands growing when the field moves to new launches: reactivate lapsed writers, reach whitespace and measure against control. | /solutions/lifecycle-optimization-pharma | **New** (strongest proof base, §4) |
| 04 | **AI Search Optimization** | `/what-we-do/ai-search-optimization/` | Accurate answers in AI search | With Indegene's AI search specialists, we check how AI assistants answer your HCP and patient questions and improve the approved content they draw on. | /solutions/ai-search-optimization-pharma | **New**. Indexable, lean (≤ 350 words), delivered with Indegene's AI search (GEO) specialists; no proof block (client decision 5) |

**Boundaries between neighbors.** These must be clear in copy, from 01-source-research §6.3 and §6.4.

| Pair | This offering owns | The other owns |
|---|---|---|
| Strategy & Orchestration vs Activation | The plan, segments, next-best-action rules, measurement plan and reads | Running the plan live: which channels go live, for whom, in what order, reacting to response, with field coordination |
| Activation vs Campaign Operations | Channel sequence and coordination | How each asset is built, checked and released |
| Activation vs Media Planning & Operations | Owned channels, rep-triggered email, events and field coordination; paid media as one input to the plan | The paid media plan, buying, trafficking, pacing and agency coordination |
| Campaign Operations vs Indegene Content | Adapting approved assets to channels and segments, assembling modules, preparing review packs and routing them to the client's review system | New content, medical writing, creative and MLR review operations (link out) |
| AI Search Optimization vs Indegene GEO specialists and Medical Affairs | Visibility baseline, priority questions, owned-channel and structured-data fixes, links into the omnichannel plan, monitoring | GEO method and clinical-layer evidence (with GEO specialists and Medical Affairs). Rewrites go to the Content team and client review |

**AI & Cortex** (`/ai/`) stays top-level and is not an offering card. It is the layer under all 8, shown as the group 03 context card and the mega-menu feature tile.

**AI Search Optimization page guardrails** (decision 5, research §7.3):
- Say "improve the chance that" and "measure whether".
- Never promise inclusion or ranking.
- No reuse of indegene.com market or result statistics.
- No "Share of Algorithm" unless the practice runs that measurement.
- No LLMO.
- The SEO case (organic traffic) is SEO, not proof of AI visibility.

### 1.3 Where retired content goes

| From | Item | To |
|---|---|---|
| content-mlr-operations | Modular reuse, adaptation to channel and segment, review-pack prep and round tracking | Campaign Ops `#content-review`: 2 lines + link to Indegene Content |
| content-mlr-operations | Medical writing, creative, net-new assets, localization as production, "40+ languages" fact | **Removed** (Indegene Content team) |
| campaign-operations | Channel list (email, RTE, web, portals, social, mobile, SMS/WhatsApp) | Omnichannel Activation |
| campaign-operations | Programmatic, EHR, paid search, social (paid) | Media Planning & Operations (Activation references it) |
| campaign-operations | Build, proofing, QA, consent check, release, in-flight pruning and geo-targeting | Stays |
| field-virtual-engagement | Rep-triggered email, field alerts and suggestions, handoff of engaged HCPs | Omnichannel Activation `#field` |
| field-virtual-engagement | Virtual sales reps, concierge, lead qualification, managed sales and marketing | **Removed** from practice offer (client decision 4 + team assumption). Virtual MSLs → Indegene Medical Affairs (link: /solutions/medical-affairs-solutions) |
| audience-journey-strategy | Segmentation, whitespace, journeys, channel mix, KPI logic | Omnichannel Strategy & Orchestration |
| measurement-analytics | Test vs control, DRE, channel effectiveness, reporting | Omnichannel Strategy & Orchestration `#measurement`; closed-loop reads also on Lifecycle Optimization |
| platform-integration-automation | All | Marketing Operations, plus intake, workflow, SLA reporting and the operations hub |

### 1.4 The people model (client-facing; not an offering)

| Role | Visible definition (from research §6.7) | Canonical home | Named on |
|---|---|---|---|
| **Engagement manager** | The accountable lead for your program: delivery, governance, KPIs, SLAs and escalation across every service on your account. | `/how-we-work/#team` | Every offering ("How it runs" line); Lifecycle Optimization (account and commercial model) |
| **Omnichannel orchestrators** | Plan and run your omnichannel program across field, digital and traditional channels. They set tactic KPIs and coordinate your stakeholders, agencies and Indegene teams. | `/how-we-work/#team` | Strategy & Orchestration (lead), Activation, Lifecycle Optimization, AI Search Optimization |
| **Liaisons** | Your single point of contact between brand teams, agencies and Indegene delivery. They turn brand goals into briefs and tasks, and keep assets moving through your review process on time. | `/how-we-work/#team` | Campaign Operations, Marketing Operations, EventOps |

New section on How we work, **"Who runs your program"** (`#team`): 3 cards, about 110 words in total, placed after the lifecycle and before the engagement models. One line underneath: "Supported by build, QA, marketing technology, media, analytics and event specialists, and by Indegene's Content team for content." `/about/#people` links here and does not repeat it. Copy never uses "liaison" for anyone who talks to HCPs.

### 1.5 Disposition of every existing page

| Current URL | Action | New URL |
|---|---|---|
| `/what-we-do/` | Keep; rebuild to the What We Offer pattern (§2.4) | same |
| `/what-we-do/audience-journey-strategy/` | Rename + merge | `/what-we-do/omnichannel-strategy-orchestration/` (301) |
| `/what-we-do/measurement-analytics/` | **Retire** (folded) | `/what-we-do/omnichannel-strategy-orchestration/#measurement` (301) |
| `/what-we-do/content-mlr-operations/` | **Retire** | `/what-we-do/campaign-operations/#content-review` (301) |
| `/what-we-do/field-virtual-engagement/` | **Retire** | `/what-we-do/omnichannel-activation/#field` (301) |
| `/what-we-do/platform-integration-automation/` | Rename + widen | `/what-we-do/marketing-operations/` (301) |
| `/what-we-do/campaign-operations/` | Keep slug; rescope | same |
| `/eventops/`, `/ai/` | Keep | same |
| — | New | `/what-we-do/omnichannel-activation/`, `/what-we-do/media-planning-operations/`, `/what-we-do/lifecycle-optimization/`, `/what-we-do/ai-search-optimization/` |

### 1.6 Redirect map (merge into `content/redirects.json` → `map`)

```json
"/what-we-do/audience-journey-strategy/": "/what-we-do/omnichannel-strategy-orchestration/",
"/what-we-do/measurement-analytics/": "/what-we-do/omnichannel-strategy-orchestration/#measurement",
"/what-we-do/content-mlr-operations/": "/what-we-do/campaign-operations/#content-review",
"/what-we-do/field-virtual-engagement/": "/what-we-do/omnichannel-activation/#field",
"/what-we-do/platform-integration-automation/": "/what-we-do/marketing-operations/",
"/strategy.html": "/what-we-do/omnichannel-strategy-orchestration/",
"/planning.html": "/what-we-do/omnichannel-strategy-orchestration/",
"/orchestration.html": "/what-we-do/omnichannel-strategy-orchestration/",
"/execution.html": "/what-we-do/omnichannel-activation/",
"/measurement.html": "/what-we-do/omnichannel-strategy-orchestration/#measurement",
"/analytics.html": "/what-we-do/omnichannel-strategy-orchestration/#measurement"
```

The six `.html` entries replace the current `→ /how-we-work/#workflow` targets (D6). There are no chains, and every target is a rendered route. All other entries stay.

Build note: `add()` in `src/build.mjs` silently skips any redirect source, and the link check reports internal links to redirected URLs (`toRedirect`). Every reference in §6 must change in the same commit.

---

## 2. Sitemap and navigation

### 2.1 Sitemap (indexable)

```
/
/what-we-do/                                        ← What We Offer component
  01 Campaign & Event Operations
     /what-we-do/campaign-operations/               (#content-review)
     /eventops/
  02 Omnichannel Strategy & Activation
     /what-we-do/omnichannel-strategy-orchestration/ (#measurement)
     /what-we-do/omnichannel-activation/            (#field)
  03 Marketing & Media Operations
     /what-we-do/media-planning-operations/
     /what-we-do/marketing-operations/
  04 Growth & Visibility
     /what-we-do/lifecycle-optimization/
     /what-we-do/ai-search-optimization/
/ai/
/who-we-serve/ + 4 segments
/how-we-work/  (#stage-01…09, #team NEW, #models, #governance)
/case-studies/ + 15 cases
/insights/ + posts
/about/ /rfp/ /trust/ /contact/
```

Group anchors on `/what-we-do/` open the matching panel: `#operations`, `#strategy-activation`, `#marketing-media`, `#growth`.

### 2.2 Top nav (6 items, labels unchanged)

| Item | Type | Target |
|---|---|---|
| What we do | Mega panel | `/what-we-do/` |
| EventOps | Plain link (owner brand; also in panel column 01, deliberately) | `/eventops/` |
| AI & Cortex | Plain link | `/ai/` |
| Who we serve | Mega panel (unchanged) | `/who-we-serve/` |
| How we work | Plain link | `/how-we-work/` |
| Case studies | Plain link | `/case-studies/` |
| Utility | Insights · Planning an RFP? · Trust Center · About | unchanged |
| CTA | Talk to our team | `/contact/` |

### 2.3 "What we do" mega panel (replaces `menus().services` in `layout.mjs`)

| Column | Items (icon · name · `menuDesc`) |
|---|---|
| **01 Campaign & Event Operations** | send · Campaign Operations · Build, QA and release across channels / calendar · EventOps · Webinars, congresses and speaker programs |
| **02 Strategy & Activation** | target · Omnichannel Strategy & Orchestration · Audiences, journeys, next best action, measurement / route (new) · Omnichannel Activation · Every channel live, with your field team |
| **03 Marketing & Media Operations** | megaphone (new) · Media Planning & Operations · HCP and patient media, end to end / plug · Marketing Operations · Platforms, data, intake and SLAs |
| **04 Growth & Visibility** | trend (new) · Lifecycle Optimization · Growth for mature and pre-LOE brands / search (new) · AI Search Optimization · Accurate brand answers in AI search |
| Feature tile | AI & Cortex (existing text) |
| Foot "I want to" | scale campaign output → campaign-operations · run a congress → `/eventops/#congress` · find whitespace HCPs → omnichannel-strategy-orchestration · grow a mature brand → lifecycle-optimization · plan and buy HCP media → media-planning-operations |
| All link | View all services → `/what-we-do/` |

The drawer shows the same 4 groups as `<details>` lists: 8 links plus "All services".

### 2.4 `/what-we-do/` index (about 400 words, 5 blocks)

| # | Block | Content |
|---|---|---|
| 1 | Hero | H1 "What we do". "Campaign, event, media and marketing operations for life sciences brands, run by one accountable team on your platforms." CTA "Talk to our team" |
| 2 | What We Offer component | 4 panels, 01 open. Cards show tagline + one-liner. No-JS fallback: all panels expanded as lists |
| 3 | Built on | 2 tiles: "AI & Indegene Cortex" → `/ai/`; "Nine stages, one accountable team" → `/how-we-work/` |
| 4 | Proof | 3 tiles: urology-whitespace-primary-care, pain-relief-portfolio-market-share, oncology-dormant-writer-reactivation |
| 5 | CTA band | "Not sure where to start? Talk to our team." |

### 2.5 Homepage mapping (owner-approved structure kept)

| # | Section | Change |
|---|---|---|
| 1 | Hero with video | None |
| 2 | What's changing (accordion) | None required. Optional (D5): add one shift on AI answers |
| 3 | **What we do** | Replace the Plan / Build / Run phase tabs with the What We Offer component (4 panels, 01 open, card = name + tagline + Explore). Keep the H2 "One team runs the whole operation." Foot link → `/what-we-do/` |
| 4 | How it runs | Keep. Add the link "Who runs your program" → `/how-we-work/#team` |
| 5 | EventOps | Keep. Fix copy that hands HCPs to "field and virtual reps": it becomes "your field team" |
| 6 | Proof | Keep (`featuredCases.home`). The multiple-sclerosis tile uses the 12% vs control line only; its virtual-rep detail is generalized per §4.1 |
| 7 | CTA | Keep |

### 2.6 Footer columns (replaces `footer()` columns)

| Column | Links |
|---|---|
| **What we do** | Campaign Operations · EventOps · Omnichannel Strategy & Orchestration · Omnichannel Activation · Media Planning & Operations · Marketing Operations · Lifecycle Optimization · AI Search Optimization · AI & Cortex |
| **Who we serve** | Overview + 4 segments |
| **Practice** | How we work · Case studies · Insights · About · Trust Center · Planning an RFP? · Contact |
| **Indegene** (external) | Content · Campaign Operations · AI Search Optimization · Medical Affairs · Indegene Cortex · Our story · Careers |

Removed: the EventOps-formats column, the AI column and the Partner portal link.

### 2.7 Offering page template (reuse the lighter `servicePage()`; about 600 words, 800 hard cap)

| # | Block | Content | Data |
|---|---|---|---|
| 1 | Hero | Kicker "02 · Omnichannel Strategy & Activation" (replaces "Service line NN of 07"). H1. **Buyer-problem line**, then promise. Stage strip → `/how-we-work/#stage-NN`. CTA "Talk to our team" (`?topic={slug}&src={slug}`). "Indegene's view" link where one exists | `group`, `problemLine`, `oneLiner`, `stages`, `parentHref` |
| 2 | What changes | 3 problem → change pairs | `problem[]` |
| 3 | How it runs | **≤ 1 drawing**, platforms inline, 1–2 AI bullets → `/trust/#ai`, and a "Run by" line (§1.4) | `how`, `tools`, `runBy` |
| 4 | What you get | 4–6 deliverables (from research §6) | `whatWeDo[]` |
| 5 | Proof | Featured + 2 tiles (§4.2). Not rendered when there is no featured case | `proof` |
| 6 | FAQ | 3–4 Q&As + `FAQPage` JSON-LD | `faq[]` |
| 7 | CTA band | One CTA. The sibling row sits above the band | — |

| Offering | Drawing |
|---|---|
| Campaign Operations | `activation()` (release gates) |
| EventOps | Existing loop |
| Strategy & Orchestration | `measurement()` in `#measurement`, with the 3 plan steps as text |
| Omnichannel Activation | `fieldHandoff()` reworked: channel response → field team / next touch |
| Marketing Operations | `systemContext()` |
| Media Planning & Operations | New 4-step strip: plan → buy → traffic → optimize |
| Lifecycle Optimization, AI Search Optimization | None (text cards) |

Delete `mlrFlow()` from `DRAW`.

---

## 3. Lifecycle fit (How we work keeps 9 stages)

### 3.1 Stage changes (`content/lifecycle.json`)

| # | Name (new where changed) | Services (new) | Other changes |
|---|---|---|---|
| 01 | Brief & diagnosis | omnichannel-strategy-orchestration | Measurement plan wording stays here |
| 02 | Audience & segmentation | omnichannel-strategy-orchestration | — |
| 03 | Journey & channel mix | omnichannel-strategy-orchestration, media-planning-operations | Add "media plan" to the role text |
| 04 | Platform readiness & integration | marketing-operations | — |
| 05 | **Content adaptation & review** (short "Content") | campaign-operations | `"supporting": true`, label "With Indegene's Content team", quiet style. Role: "Adapt approved content for each channel and segment and route it through your review system. New content comes from Indegene's Content team." AI → "GenAI adaptation of approved modules". Proof → type-2-diabetes-nbrx-whitespace (repurposed brand content) |
| 06 | Build, QA & release | campaign-operations, media-planning-operations | Proof stays null (**needs proof**) |
| 07 | **Go live: campaigns, media & events** | omnichannel-activation, media-planning-operations, event-operations | — |
| 08 | **Field handoff & follow-up** (short "Field") | omnichannel-activation, event-operations | Role: "Coordinate with your field team: rep-triggered email, suggestions and alerts, and handoff of HCPs who engaged with a campaign or event. Runs alongside go-live." Tools: remove "Virtual sales reps" and "Virtual MSLs"; use "Rep-triggered email", "CRM suggestions". Proof → oncology-dormant-writer-reactivation (rep-triggered email; reps reassigned) |
| 09 | Measure & optimize | omnichannel-strategy-orchestration, omnichannel-activation | — |

Phases (Plan 01–03, Build & release 04–06, Run & measure 07–09) and the loop are unchanged.

### 3.2 Offering × stage matrix (● primary, ○ contributes)

| Offering | 01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | Hero stage strip |
|---|---|---|---|---|---|---|---|---|---|---|
| Campaign Operations | | | | | ○ | ● | ○ | | | 05–06 |
| EventOps | | | | | | ○ | ● | ● | | 07–08 |
| Strategy & Orchestration | ● | ● | ● | | | | | | ● | 01–03 + 09 |
| Omnichannel Activation | | | ○ | | | | ● | ● | ○ | 07–08 |
| Media Planning & Operations | | | ● | | | ● | ● | | ○ | 03, 06–07 |
| Marketing Operations | | | | ● | | ○ | | | | 04 |
| Lifecycle Optimization | ● | ● | ● | ○ | ○ | ○ | ● | ● | ● | "Uses all nine stages for mature brands" |
| AI Search Optimization | | ○ | | | ○ | | | | ○ | "Runs alongside the lifecycle" |

Lifecycle Optimization and AI Search Optimization are programs, not stages. Don't add a 10th stage.

---

## 4. Case-study mapping (15 cases, no new claims)

### 4.1 Remapped `services[]` (replaces the values in `content/case-studies.json`)

Tags are grounded in each case's own `channels`, `approach` or `stage`. `content-mlr-operations`, `field-virtual-engagement` and `measurement-analytics` disappear from every case. **V** = the program used virtual reps, virtual MSLs or "virtual liaisons", which are now outside the practice offer (client decision 4). No case is dropped. Each V case keeps its program-level result, is retagged to the owned offerings shown, and has its virtual detail **generalized** in `channels`, `approach` and `results`. Each also gets a new verify flag: `"flags.virtual": "Virtual-rep/MSL detail generalized after the 8 Oct 2026 scope decision. Confirm the wording, and whether Indegene delivered that part outside the practice."`

| V case | Source wording | Generalized wording |
|---|---|---|
| cardiovascular-loe | "Virtual representatives" (channel) | "Digital channels alongside a resized field force" |
| type-2-diabetes | "Virtual sales reps" in channel mix | Drop from the visible channel list; approach line: "…a channel mix of programmatic media, rep-triggered email, EHR, HCP portals and unbranded microsites" |
| multiple-sclerosis | "Concierge / click-to-talk", "Tele and video detailing" | "On-demand HCP support" (no tele-detailing claim) |
| pain-relief | "virtual sales and medical liaisons engaging HCPs proactively" | "…with HCP follow-up coordinated alongside the client's field force". Also resolves the existing approach.2 compliance flag |
| oncology-dormant | "Virtual sales reps … MSLs" | "Rep-triggered email and programmatic ads, with follow-up by the client's field and medical teams" |
| metastatic-breast-cancer | "Virtual sales reps, MSLs" | Same pattern as oncology-dormant |
| specialty-diagnostic | Virtual reps generated the qualified leads (the core of the result) | Keep the case, but tag it Activation + Media only and **never feature it**. If generalized wording can't truthfully carry "61% converted to qualified leads", hide the case from offering pages and keep it in the archive (owner call, D4) |

| Case | Stage | New `services[]` | Grounding | V |
|---|---|---|---|---|
| cardiovascular-digital-first-transition ⚑ | Growth | omnichannel-strategy-orchestration, omnichannel-activation, marketing-operations | micro-segmentation; email, social, digital; "unified view"; DRE | |
| cardiovascular-loe-digital-rep-equivalence ⚑ | Pre-LOE | omnichannel-strategy-orchestration, lifecycle-optimization | LOE; DRE; whitespace | V |
| urology-whitespace-primary-care | In-market | omnichannel-strategy-orchestration, omnichannel-activation, media-planning-operations | 21,000 whitespace; email, programmatic, social, EHR; unified messaging | |
| type-2-diabetes-nbrx-whitespace ⚑ | In-market | omnichannel-strategy-orchestration, omnichannel-activation, campaign-operations, media-planning-operations, marketing-operations | NEXT channel mix; RTE; programmatic, EHR, Doximity; repurposed content; data capture | V |
| multiple-sclerosis-launch-whitespace ⚑ | Launch | omnichannel-activation, marketing-operations, omnichannel-strategy-orchestration | email, microsites, social; "integrated CRM and marketing automation"; 12% vs control | V |
| ophthalmology-co-promotion | Mature | omnichannel-strategy-orchestration, lifecycle-optimization | segmentation; DRE channel mix; managed brand operations | |
| pain-relief-portfolio-market-share ⚑ | Mature | omnichannel-activation, campaign-operations, event-operations, marketing-operations, lifecycle-optimization | NEXT journeys; email, microsites, social; live meetings; MA suite; gain-share | V |
| pediatric-rare-disease-awareness ⚑ | Launch | omnichannel-strategy-orchestration, omnichannel-activation | segmentation; Smart Profile; patient and caregiver journeys | |
| oncology-dormant-writer-reactivation | Mature | omnichannel-strategy-orchestration, omnichannel-activation, media-planning-operations, lifecycle-optimization | NEXT; RTE; programmatic; 12% vs control; lapsed writers | V |
| metastatic-breast-cancer-reactivation ⚑ | Mature | omnichannel-strategy-orchestration, omnichannel-activation, event-operations, media-planning-operations, marketing-operations, lifecycle-optimization | webinars; email, SEO, programmatic; ops hub; 20.6% vs control | V |
| restless-legs-syndrome-mature-brand | Mature | omnichannel-strategy-orchestration, omnichannel-activation, lifecycle-optimization | whitespace; DRE; NBA; engaged vs non-engaged | |
| ppi-mature-brand-revitalization ⚑ | Mature | omnichannel-strategy-orchestration, campaign-operations, media-planning-operations, lifecycle-optimization | Invisage; email, programmatic, paid search, EHR; pruning, refresh, geo-targeting; loyalty waves | |
| eu-channel-mix-optimization | In-market | omnichannel-strategy-orchestration, media-planning-operations | Customer Scoring; Channel Effectiveness; mix optimizer; call plans | |
| dlbcl-launch-360-customer-view | Launch | omnichannel-strategy-orchestration, marketing-operations | NEXT CDW; 75K profiles; personas; NBA adoption +20% | |
| specialty-diagnostic-lead-generation | In-market | omnichannel-activation, media-planning-operations | programmatic banners; A/B email (lead generation was by virtual reps) | V |

⚑ = existing verify or publicity flags still apply. Where a case narrative says the practice's medical writers created content (oncology-dormant, ophthalmology, RLS, MBC), the fact stays and is not tagged (D6). Media tags record that paid channels ran in the program. They are **not** evidence that the practice planned or bought the media.

### 4.2 Proof per offering (featured unique across all 8; "also" tiles never repeat within a group)

| Offering | Featured | Also (2) | Insight | Gap: needs proof |
|---|---|---|---|---|
| Campaign Operations | ppi-mature-brand-revitalization ⚑ (1,715 new prescribers; pruning, refresh, geo-targeting) | type-2-diabetes-nbrx-whitespace ⚑ ($23M / 10 months only), urology-whitespace-primary-care | governed-genai-in-content-operations | A practice build/QA/release case (stage 06 has none); "20K+ campaigns" verify; whether the practice delivered indegene.com cases C1, C3, C4, C5 (if yes, these are the strongest proof) |
| EventOps | pain-relief-portfolio-market-share ⚑ | metastatic-breast-cancer-reactivation ⚑ | — | A dedicated EventOps case (existing placeholder) |
| Strategy & Orchestration | eu-channel-mix-optimization | cardiovascular-digital-first-transition ⚑, dlbcl-launch-360-customer-view | whitespace-is-where-growth-hides; digital-rep-equivalence-explained | — |
| Omnichannel Activation | urology-whitespace-primary-care (99% reach, 3,767 new writers, 1.9x incremental ROI) | pediatric-rare-disease-awareness ⚑, restless-legs-syndrome-mature-brand | — | Operating metrics (channels live, time from approval to live); field-coordination proof without virtual reps; SMS/WhatsApp in delivery |
| Media Planning & Operations | **needs proof** (no featured; proof block hidden) | Context only: eu-channel-mix-optimization (mix optimizer), type-2-diabetes-nbrx-whitespace ⚑ | — | Any case showing the practice planned or bought media; whether BioPharm media work counts as the practice's |
| Marketing Operations | dlbcl-launch-360-customer-view (75K profiles) | multiple-sclerosis-launch-whitespace ⚑ (CRM + MA integration), metastatic-breast-cancer-reactivation ⚑ (ops hub) | — | Whether the practice delivered indegene.com C1–C3 (98% SLA, 99% deliverability) |
| Lifecycle Optimization | oncology-dormant-writer-reactivation ($28.4M; 12% above control) | ophthalmology-co-promotion, restless-legs-syndrome-mature-brand | — | Publicity approvals; 800→300 stays out |
| AI Search Optimization | **needs proof** (proof block hidden) | — | — | Everything. The SEO case and the indegene.com 40% / 30% / 2x figures are not practice GEO proof |

### 4.3 Group proof cards (cell 3, §1.1)

| Group | Case | Line (from existing case text) |
|---|---|---|
| 01 | ppi-mature-brand-revitalization | 1,715 new prescribers for a mature brand in a declining PPI market |
| 02 | urology-whitespace-primary-care | 1.9x incremental ROI and 3,767 new writers |
| 03 | dlbcl-launch-360-customer-view | 75,000 customer profiles unified for an oncology launch |
| 04 | oncology-dormant-writer-reactivation | $28.4M from reactivating lapsed oncology prescribers, 12% above control |

---

## 5. Risks and decisions for the owner

### 5.1 Settled by the client (00-client-decisions.md), applied throughout

| Client decision | How this architecture applies it |
|---|---|
| OA = Omnichannel Activation | Omnichannel Activation is an offering, inside group 02 |
| Content & MLR supporting | `#content-review` inside Campaign Operations + link to /solutions/ai-content-operations; page 301; stage 05 supporting |
| Media owned in full | "Media Planning & Operations" states planning, buying and operations. Only media-specific *results* remain "needs proof" |
| Liaisons client-facing | Virtual Engagement retired (301 → Activation `#field`); people model on `/how-we-work/#team`; virtual reps and MSLs out of all copy; medical liaison work → Indegene Medical Affairs; V cases generalized (§4.1) |
| AI Search Optimization with GEO specialists | Indexable lean page, modest claims, parent link, never promises placement, no case shown |
| No "Tandem" | Not used anywhere; QA regex |
| No OCO / OSO / OA | QA regex |
| Engagement manager = accountable program lead | §1.4 |

### 5.2 Open decisions (recommendation first)

| # | Decision | Recommendation | Alternative |
|---|---|---|---|
| D1 | Group order / default panel | 01 Campaign & Event Operations open (namesake, fully owned) | Lifecycle order: Strategy & Activation as 01 |
| D2 | Measurement as a separate line (research Q9) | **Fold** into Strategy & Orchestration (`#measurement`) and Lifecycle (closed loop). Analytics is a role, not an owned line | Keep `/what-we-do/measurement-analytics/` as a 9th offering (5 groups of 2 doesn't fit the pattern, so it would join group 02 as a third card) |
| D3 | Case narratives that say practice medical writers created content | Keep the facts (approved source), don't tag them, add no content claims | Reword to "with Indegene's Content team" (needs source approval) |
| D4 | specialty-diagnostic case after generalization | Keep it on the case index only; never feature it | Hide it until wording is approved |
| D5 | AI-answers shift on the homepage accordion | Optional, only after AISO copy is signed off | Leave unchanged |
| D6 | Old `.html` capability redirects | Re-point to the matching offerings (§1.6) | Keep `/how-we-work/#workflow` |
| D7 | Medical affairs role tile on Who we serve | **Remove.** Add "Medical Affairs at Indegene" to the footer | Keep a tile that only links out |

### 5.2 Risks

| # | Risk | Mitigation |
|---|---|---|
| R1 | Same names as indegene.com pages (Campaign Operations, Lifecycle Optimization, AI Search Optimization): mixed messages and search cannibalization | Practice pages go deeper (operations, proof, FAQ) and never reuse parent copy or statistics. "Indegene's view" link. Different taglines |
| R2 | Overlap with parent offers the practice doesn't own: Launch Excellence (3 launch cases, the biotech page), Patient Services, Enterprise Operations, Data, Analytics & AI | Say "launch campaigns", never "launch excellence"; optional context line "Part of Indegene Launch Excellence". Patient work is awareness activation only. No claims of MLR review operations or GCC |
| R3 | AI Search Optimization overclaims | §1.2 guardrails; production gate; AISO row in CONTENT-STATUS |
| R4 | Losing virtual reps weakens medtech (its only case is virtual-rep lead generation) and Activation proof | Client decision 4 + §4.1 generalization; D4. Medtech page leads with Activation + EventOps; the case stays with neutral wording |
| R5 | Lead routing breaks on new topic values (`form-schema.mjs`) | New slugs; the server accepts the 5 old values as aliases for 90 days; sales ops updates CRM routing |
| R6 | Build fails on links to redirected URLs | Update every reference in §6 in one change |
| R7 | A 301 to an anchor (`#content-review`, `#measurement`, `#field`) depends on the host keeping the fragment | Precedent exists (`#workflow`). Check on the host; fall back to the page URL |
| R8 | Media is owned in full, but there is no practice media case yet | State the scope plainly ("end to end or alongside your media agency"); no spend, volume or performance figures until a media case exists ("needs proof") |
| R9 | Liaison wording drifts back to an HCP-facing meaning | Reserve "liaison" for client-facing delivery roles. The pain-relief source wording is generalized (§4.1) |

---

## 6. Implementation touchpoints

| File | Change |
|---|---|
| `content/services.json` | Remove content-mlr-operations, field-virtual-engagement and measurement-analytics (merge their FAQ, problems and tools into Strategy & Orchestration). Rename audience-journey-strategy → omnichannel-strategy-orchestration and platform-integration-automation → marketing-operations. Add omnichannel-activation, media-planning-operations, lifecycle-optimization and ai-search-optimization (definitions: 01-source-research §6). Add to every entry: `group`, `order`, `tagline`, `menuDesc`, `problemLine`, `runBy`, `parentHref`. Campaign Ops: H1 "Campaign Operations", `contentReview` {text, href}. Proof per §4.2 |
| `content/offer-groups.json` (new) | `[{id, n, name, short, intro, anchor, services[], proofCase, contextCard{label, href, ext}, imageIds[]}]` per §1.1. Single source for the homepage, `/what-we-do/`, the mega menu, the drawer and the footer |
| `content/redirects.json` | §1.6 |
| `content/lifecycle.json` | §3.1 |
| `content/case-studies.json` | `services[]` per §4.1 |
| `content/industries.json` | Pharma `start`: strategy-orchestration (whitespace), lifecycle-optimization (moves the "mature brands" whyHere), omnichannel-activation. Biotech: omnichannel-activation (moves the "launch day" whyHere), marketing-operations, strategy-orchestration, campaign-operations ("Stand up build, QA and release without hiring a team first"). Medtech: omnichannel-activation, event-operations, campaign-operations. Animal health: campaign-operations, event-operations. Update `services[]` to match |
| `content/company.json` | `buyerRoles`: brand → strategy-orchestration, omnichannel-activation, event-operations, lifecycle-optimization; omnichannel → marketing-operations, campaign-operations, strategy-orchestration; remove medical (D9) |
| `content/eventops.json` | `connected`: audience → strategy-orchestration; content-mlr → campaign-operations ("Speaker materials routed through your review"); field-virtual → omnichannel-activation ("Follow-up with your field team"); measurement → strategy-orchestration. Phase item and FAQ: "field and virtual reps" → "your field team" |
| `content/insights.json`, `resources.json` (~line 146), `capabilities.json` | Swap the slugs (capabilities.json is a retired taxonomy: update it, or delete it if unrendered) |
| `src/lib/form-schema.mjs` | New `SOLUTION_OPTIONS` / `TOPIC_OPTIONS` (8 offerings + AI + other); old values as aliases (R5) |
| `src/templates/layout.mjs` | `menus().services` (§2.3), `WANTS`, `drawerSubs`, `footer()` (§2.6) |
| `src/templates/pages-home.mjs` | "What we do" → offer component (§2.5) |
| `src/templates/pages-services.mjs` | `servicesIndex()` (§2.4); `servicePage()` hero and kicker (§2.7); `DRAW`; `WWD_PROOF`; EventOps H2/FAQ field wording |
| `src/templates/pages-org.mjs` | Line ~259 link → marketing-operations; `#team` section in `howWeWork()`; stage 05 supporting style; remove the medical role tile |
| Images | New IDs for Activation, Media, Lifecycle and AISO (IMAGE-SPECS.md) |

QA additions:
- No visible "OCO", "OSO", "OA" or "Tandem" (regex on built HTML).
- No "virtual rep", "virtual MSL" or "medical liaison" in offering copy.
- Every `/what-we-do/*` page ≤ 800 words.
- No featured case repeats across offerings.
- No internal link to a redirect source.
