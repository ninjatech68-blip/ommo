# 01 · Product and information architecture review

Practice site: Omnichannel Campaign Operations, a practice of Indegene. Local build at http://127.0.0.1:4173. Reviewed 7 Oct 2026.
Method: I read `dist/sitemap.xml`, extracted headings, sections, CTAs and linked cases from every built page in `dist/`, read `src/templates/pages-services.mjs`, `pages-org.mjs`, `layout.mjs` and `content/site.json`, and compared against https://www.indegene.com/solutions/campaign-operations-pharma (about 900 words). Prior work in `docs/indegene-review/03-navigation.md` still stands. This document does not repeat it.

**Headline.** The homepage is now right-sized. The inner pages are dense for one structural reason, not because of copy style. Every template re-explains the whole operating model: the nine stages, the AI rules, the platforms and the engagement models. Choose one canonical home for each of those, link to it, and inner pages drop to about 450 to 700 words without losing substance.

---

## 1. Sitemap inventory and the single job of each page

44 URLs in `dist/sitemap.xml`. Not in the sitemap: `/partner-access/` (noindex, but linked from the footer), `/thanks/` and `/design-system/`. `/terms/` returns 404 and nothing links to it.

| URL | The page's one job | Primary persona | Now (words / sections) | Verdict |
|---|---|---|---|---|
| `/` | Orient, then route to a service, EventOps or a case | All | ~290 / 7 | Keep |
| `/what-we-do/` | Pick the right service line | Brand, omnichannel | 998 / 6 | **Trim** to a service map |
| `/what-we-do/{6 services}/` | "Can they run this for me, and have they done it?" | Brand, omnichannel | ~1,000–1,136 / 9–10 | **Rebuild** to the pattern in §6 |
| `/eventops/` | Prove the practice runs HCP events end to end | Brand, events lead | 1,158 / 8 | **Trim** |
| `/ai/` | Show where AI sits in the work and how it is governed | Omnichannel, IT | 1,036 / 8 | **Trim** |
| `/who-we-serve/` | Route by segment *and by role* | All | 973 / 5 | **Re-scope** (role entry) |
| `/who-we-serve/{pharma, biotech, medtech}/` | "Do they know my segment?" | Brand | ~917–1,017 / 7 | **Rebuild** to the pattern in §6 |
| `/who-we-serve/animal-health/` | Same | Brand | 713 / 7, no cases | **Decide**: keep with an honest empty state, or fold into the hub (P2) |
| `/how-we-work/` | Canonical home for the nine stages and the engagement models | Omnichannel, procurement | 1,196 visible (2,075 in DOM) / 7 | **Rebuild** as the single source |
| `/about/` | Explain practice-to-parent, team, delivery footprint | Procurement | 583 / 8 | Keep. Merge the 8 thin bands into 5 |
| `/case-studies/` | Find a comparable program | All | 688 / 3 | Keep |
| `/case-studies/outcomes/` | Totals and method | Procurement | 335 / 4, **no CTA** | **Merge** into `/case-studies/` as a top band |
| `/case-studies/{15}/` | Evidence for one program | All | ~525 / 8 | Keep. Fix related links and the double CTA |
| `/insights/` + 3 posts | Points of view from the practice | Brand, omnichannel | 123; ~220 per post | Keep. Feed into service pages (P2) |
| `/rfp/` | Give the evaluator everything for a shortlist decision | Procurement | 1,095 / 7 | Keep. Make it canonical for commercial models |
| `/trust/` | Security, privacy, MLR, AI governance | Procurement, IT | 537 / 8 | Keep. Make it canonical for AI governance |
| `/contact/` | Convert | All | 227 / 1 | Keep. Add context capture |
| `/privacy/`, `/cookies/` | — | — | stubs | **Redirect** to the parent policies (the footer already links there) |

---

## 2. The core IA problem: four taxonomies

Buyers currently meet four overlapping ways of dividing the same work:

1. **Three phases**: Plan / Build & release / Run & measure (homepage, menus, service kickers).
2. **Seven service lines** (the menu, `/what-we-do/`, the footer).
3. **Nine lifecycle stages** (every service, industry, EventOps, AI and How we work page).
4. **Six capabilities**: Strategy, Planning, Orchestration, Execution, Measurement, Analytics (`/how-we-work/` hero chips and the `Stage NN · {capability}` kickers from `content/capabilities.json`).

The six capabilities conflict with the phases. Stage 05 is labeled "Planning" but sits in Build & release. The labels also contradict each other. On `/eventops/` the hero chip says "Stage 07", but the H2 says "Events go live at stage 08". In `content/lifecycle.json`, go-live is stage 07.

**Decision to make.** Buyer-facing IA = **3 phases → 7 services**. The nine stages are an operating detail shown in one place (`/how-we-work/#workflow`, with a deep anchor per stage). Retire the six capabilities from visible copy.

---

## 3. Findings

### P0: structural; fix before the copy pass

**P0-1 · Retire the fourth taxonomy and fix the stage contradictions.**
Files: `src/templates/pages-org.mjs` `howWeWork()` hero chips; the stage-card kicker `Stage ${n} · ${st.capability}` in `pages-services.mjs` `servicePage()`; the H2 string in `eventopsPage()`.
Fix: remove the capability chips and the kickers, and use the phase name instead. Correct the EventOps H2 to stages 07–08, matching the hero chip. Add a build check that stage numbers in headings match `lifecycle.json`.

**P0-2 · Give the nine-stage list one canonical home.**
Today the full nine-stage list (about 250 words) is rendered by `locator()` on all 6 service pages, on `/eventops/`, as a matrix on `/what-we-do/` ("Which lifecycle stages each service covers"), as "N of 9 stages in scope" on industry pages, and three to four times inside `/how-we-work/` (scroll sequence list, assembly diagram, tab panels, mobile accordion). That is why `/how-we-work/` holds 2,075 words in the DOM.
Fix: on every page except `/how-we-work/`, replace the locator section with a **one-line stage strip**, for example "Runs at stages 06–07 · Build & release → Go live. See the full lifecycle." It links to `/how-we-work/#stage-06`. On `/how-we-work/`, render the stages from **one** DOM source: tabs on desktop, an accordion on mobile, and the scroll piece as labels only.

**P0-3 · Service pages need a "why", proof up front, and an FAQ. They have none of these.**
`servicePage()` opens with "N things this service delivers", then runs through How it works, Lifecycle, Tools, AI, Proof, Related and CTA (9 sections, ~1,100 words). It never states the buyer's problem, and proof sits in section 7. The indegene.com solution page goes Promise → Problem ("The Calendar Mismatch") → Shifts → Engine → Proof → Insights → Capabilities → **FAQ** → CTA → Explore, in about 900 words.
Fix: adopt the service pattern in §6. Add `problem[]` (3 items) and `faq[]` (3–4 items) to each entry in `content/services.json`. Source the problems from the existing industry `pressures` and case "challenge" text, not from new claims. Emit `FAQPage` JSON-LD.

**P0-4 · The same three cases appear everywhere, which weakens the proof.**
Audience & Journey, Campaign Operations and Measurement all show the same three tiles: cardiovascular digital-first, cardiovascular LOE and urology. So do the "Programs that used the same services" rails on unrelated case pages (oncology, specialty diagnostic). `casesForService(...).slice(0,3)` returns the first matches in file order.
Fix: add a curated `featuredCase` plus `cases[]` per service in `services.json`, with no repeats across sibling services. On case pages, choose related cases by industry or therapy first and service second, and exclude the current case. The specialty diagnostic case should link to medtech, not cardiovascular.

### P1: high value

**P1-1 · Mega menus: six panels and 30 repeated links.**
All six panels in `layout.mjs` (source `site.json` `nav`) carry the same five "I want to…" pills. The How we work panel links `/about/` twice ("About the practice", "Part of Indegene"). EventOps and AI are top-level items *and* appear inside the What we do panel.
Fix: keep mega panels only for **What we do** (phases → services, plus EventOps and AI as featured tiles) and **Who we serve** (segments + roles). Make EventOps, AI & Cortex, How we work and Case studies plain links. Show the "I want to…" row once, in the What we do panel. Keep the six top-level labels.

**P1-2 · Engagement models appear on three pages.**
They are on `/what-we-do/` ("5 ways to work with us"), `/how-we-work/#models` and `/rfp/#models`.
Fix: make `/rfp/#models` canonical, with contract detail for procurement. `/how-we-work/` keeps a compact five-row list (≤120 words) that links to it. Remove the models from `/what-we-do/`.

**P1-3 · The AI governance block appears on nine pages.**
The three principles (Grounded, Human-governed, Production-ready) render on all 6 service pages, on `/ai/` and on `/trust/#ai`.
Fix: canonical on `/trust/#ai`. Summarize them in one line on `/ai/`. On service pages, show the AI use for that service as 1–2 bullets inside "How it runs", plus a link to the governance page.

**P1-4 · Industry pages repeat the generic model instead of showing segment knowledge.**
In `industryPage()`, the role tabs show the identical 7-service list for every role. Pharma's "7 service lines most relevant" means all of them. "9 of 9 lifecycle stages in scope" tells the reader nothing.
Fix: use the industry pattern in §6. Show the 3–4 services that matter most in the segment, with a one-line reason each (needs a `whyHere` field in `industries.json`). Remove the role tabs and the stage section.

**P1-5 · Role personas have no front door.**
Brand leads and omnichannel leads, two of the three target buyers, have no entry point of their own. "By role" in the menu goes to `/who-we-serve/#roles`, which lists generic role blurbs.
Fix: no new pages. Turn `#roles` into four role tiles (Brand & marketing, Omnichannel / marketing ops, Commercial & field, Medical affairs). Each tile names its 2–3 starting services, one case and a CTA with a role parameter. Optionally link the parent's `/brand-marketing-leader` page.

**P1-6 · CTAs lose context.**
Industry, `/who-we-serve/`, `/how-we-work/`, `/about/` and case-page CTAs all go to bare `/contact/` (`pages-org.mjs` lines 160, 208, 213). Service pages pass `?topic=`, but the contact form has no industry or role pre-fill.
Fix: pass `?topic=&industry=&src=` everywhere. Pre-select the matching pill, and carry `src` into the lead record. Case pages should pass the case slug ("Discuss a similar challenge" → `/contact/?case=…`).

**P1-7 · Weak secondary hero CTAs.**
On service pages, the secondary hero CTA is "What you get" (an anchor to the next section). Industry pages use "See services in scope".
Fix: make the secondary CTA a proof link ("See the {therapy} program"), or drop it. One primary CTA, "Talk to our team", stays everywhere. EventOps keeps "Plan an event with us".

**P1-8 · `/what-we-do/` is a second How we work page.**
Fix: hero → service map by phase (7 cards; EventOps and AI cards link out) → 3 proof tiles → "Not sure which service?" CTA. Remove the stage matrix and the models. Target about 450 words.

**P1-9 · `/case-studies/outcomes/` is an orphan.**
It has 335 words and no CTA, and its only entry is through a menu link.
Fix: fold the totals and "How we report outcomes" into a band at the top of `/case-studies/`, and 301 the URL to it. Keep the method note, because procurement uses it.

### P2: polish

- **Legal stubs.** `/privacy/` and `/cookies/` are in the sitemap with placeholder text, while the footer already links the parent policies. 301 both stubs to the parent and drop them from the sitemap. Make the contact-form consent label say "Privacy Policy", not "Privacy Notice".
- **Partner portal.** Its footer link puts a sign-in page in a marketing footer. Move it to the utility bar's far right, or remove it until the portal exists.
- **Insights.** The 3 posts of about 220 words each are not linked from any service page. Add one "Featured insight" card on the matching service page (whitespace → Audience & Journey; DRE → Measurement; governed GenAI → Content & MLR), as indegene.com does.
- **EventOps.** In the FAQ, the auto-built list renders "speaker programs and hcp meetings" (wrong case). The proof grid contains a visible "Placeholder · EventOps lead" card. Remove placeholder cards from layouts instead of relying on the production gate.
- **Case pages.** "Discuss a similar challenge" and "Talk to our team" both go to `/contact/`. Keep one.
- **Service hero kicker.** "Service line 03 of 07" is internal numbering. Show the phase name only.
- **Animal health.** It has no cases and 3 services. Either keep it with the current honest empty state or fold it into the hub as a "Talk to us" card. This is a business call. Do not invent proof.
- **About.** Its 8 bands of about 70 words each read as fragments. Merge them into: practice → part of Indegene → team → delivery footprint → CTA.

---

## 4. Persona journeys

| Persona | Intended path | Breaks today | Fix |
|---|---|---|---|
| **Brand lead** ("can they run my launch, events and content?") | Home → service or EventOps → matching case → contact | Inner pages lead with deliverables, not the brand's problem. Proof is generic and repeated. There is no role entry. | P0-3, P0-4, P1-5. The homepage case row stays. |
| **Omnichannel / marketing ops lead** ("will they run inside my Salesforce/Adobe stack, and is AI governed?") | How we work → Platform Integration → AI → Trust → contact | Platforms appear in four places (service "What we work with", EventOps platforms, How we work, footer logos). The stage list buries the operating answer. | One "On your platforms" block on `/how-we-work/`. Service pages show logos inline in "How it runs". P0-2, P1-3. |
| **Procurement / RFP** ("shortlist evidence, terms, security") | Utility "Planning an RFP?" → `/rfp/` → Trust → downloads → RFP form | Mostly works. Models are duplicated. Outcomes method is on an orphan page. The RFP desk contact is still a placeholder (`site.json` `contacts.rfpDesk`). | P1-2, P1-9. Fill in the RFP owner before launch. Route "Procurement or sourcing" role submissions from `/contact/` to the RFP desk. |

---

## 5. Conversion system

- **One primary verb everywhere:** "Talk to our team" (it matches the parent). EventOps keeps the named offer "Plan an event with us". The equivalent of the parent's named offer ("Book the Engagement Review") would be a practice offer such as a diagnostic conversation. Add one only if sales will actually staff it.
- **Two conversion routes only:** `/contact/` for buyers and `/rfp/#rfp-form` for evaluators. Every CTA carries context parameters (P1-6).
- **Every page ends on the CTA band.** Related links sit *above* the band or inside it as a compact row, never below it.

---

## 6. Target section patterns

Budgets count visible words in `<main>`, excluding the header, footer and image placeholders. Each pattern follows indegene.com's solution page sequence (promise → problem → engine → proof → FAQ → CTA → explore), scaled down to a single practice.

### Service page (`/what-we-do/{slug}/`): 7 blocks, about 600 words (now ~1,100)

| # | Section | Content | Words |
|---|---|---|---|
| 1 | Hero | Breadcrumb, H1 (service name), promise line, one-sentence intro, a phase + stage chip linking to `/how-we-work/#stage-NN`, primary CTA, optional proof link | 60 |
| 2 | Why teams bring us in | 3 problems, one line each (new `problem[]`) | 70 |
| 3 | What we deliver | 5–6 deliverables, title + one line | 120 |
| 4 | How it runs | The one signature diagram per service (release gates, MLR flow, three instruments), then platform logos inline, then 1–2 AI bullets with a link to `/trust/#ai` | 120 |
| 5 | Proof | 1 featured case (result sentence) + 2 tiles, unique per service. Measurement keeps its DRE result here, not as an extra section | 80 |
| 6 | FAQ | 3–4 questions with `FAQPage` schema (scope: "can we use only this?"; platforms; timelines or handover; governance) | 130 |
| 7 | CTA band + related | CTA with `?topic=`, and a compact row of 3 related services above it | 40 |

Cut: the full lifecycle locator, the standalone Tools band, the AI principles block, the separate Related band and the DRE band.

### EventOps (`/eventops/`): 6 blocks, about 650 words (now 1,158)

| # | Section | Words |
|---|---|---|
| 1 | Hero: H1, promise, 4 format chips, "Plan an event with us" | 60 |
| 2 | Four formats: card per format with its platform named inline (removes the separate Platforms band) | 140 |
| 3 | Before, during, after: keep the follow-up loop diagram and the compliance line. Add a one-line stage strip (07–08, fixed) | 170 |
| 4 | Proof: real event-relevant cases only, no placeholder card | 70 |
| 5 | FAQ: 4 questions (formats, platforms, compliance/FMV, handoff to field) with casing fixed | 160 |
| 6 | CTA band + "Services connected to every event" row | 50 |

### AI & Cortex (`/ai/`): 6 blocks, about 650 words (now 1,036)

| # | Section | Words |
|---|---|---|
| 1 | Hero: H1, intro, CTA, link to parent Cortex page | 60 |
| 2 | One layer, three jobs: keep the Decide / Create / Orchestrate diagram with human checkpoints | 120 |
| 3 | Tools by layer: **one** tabbed section replacing the three separate layer bands. Each tool gets 1 line + 1 linked case | 200 |
| 4 | AI at work: 3 scenarios | 150 |
| 5 | Governance: the three principles in one line each, linking to `/trust/#ai` (canonical) | 60 |
| 6 | CTA band | 40 |

### Industry page (`/who-we-serve/{slug}/`): 5 blocks, about 450 words (now ~917)

| # | Section | Words |
|---|---|---|
| 1 | Hero: H1 (segment), intro, CTA with `?industry=` | 50 |
| 2 | Pressures we hear: 3–4 items (exist already) | 100 |
| 3 | Where we start in {segment}: 3–4 services with a segment-specific reason (`whyHere`), not all seven | 150 |
| 4 | Proof: 3 segment-filtered cases + "See all N" filtered link, or the honest empty state | 90 |
| 5 | CTA band | 40 |

Cut: the role tabs (moved to `/who-we-serve/#roles` per P1-5) and the "N of 9 stages" section.

### How we work (`/how-we-work/`): 5 blocks, about 700 words (now 1,196 visible, 2,075 in DOM)

| # | Section | Words |
|---|---|---|
| 1 | Hero: H1, one-line model, CTA. No capability chips | 50 |
| 2 | The lifecycle: the canonical nine stages, rendered once (tabs on desktop, accordion on mobile). Each stage: what we do, services, platforms/IP, one proof link. Deep anchors `#stage-01`–`#stage-09` | 380 |
| 3 | Ways to work with us: 5 compact rows linking to `/rfp/#models` | 110 |
| 4 | Governed, on your platforms: approvals + platform logos (merges "Governed by design" and the platforms band) | 120 |
| 5 | CTA band | 40 |

Keep "One campaign, taken apart" only as the visual for block 2, labels only, without a second copy of the stage text.

---

## 7. Implementation order

1. Content model: add `problem[]`, `faq[]`, `featuredCase` and `cases[]` to `services.json`, and `whyHere` to `industries.json`. Fix the stage label and capability data (P0-1).
2. Templates: build a shared `stageStrip()` to replace `locator()` outside `/how-we-work/`. Then rebuild `servicePage()`, `industryPage()`, `eventopsPage()`, `aiPage()` and `howWeWork()` to §6.
3. Nav: slim the panels in `layout.mjs` and `site.json` (P1-1).
4. Routing: add the CTA parameters, merge Outcomes into `/case-studies/` with a 301, and redirect the legal stubs.
5. Re-measure: target ≤700 visible words and ≤7 sections on every inner page. The QA script should fail the build above 800 words.
