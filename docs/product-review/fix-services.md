# Fix report: services pages (What we do, six service pages, EventOps, AI & Cortex)

Owner: services page owner. Date: 7 Oct 2026. Build checked with `OCO_OUT=svc node src/build.mjs` (output in `.out-svc/`). Pages checked in Chrome at 1440 and 390 on a private server (port 4181, now stopped).

Files changed: `src/templates/pages-services.mjs` (rewritten), `src/templates/drawings.mjs`, `src/templates/bp.mjs`, `content/services.json`, `content/eventops.json`, `content/ai.json`, `src/assets/css/v4-services.css`.

## Results

"Visible" means words in `<main>` with SVG text, drawing text equivalents (hidden on desktop), image placeholders and verify tooltips removed. "DOM" counts everything in `<main>`, including closed FAQ answers and the drawing text equivalents. Before counts are from the same script run against the build before my changes.

| Page | Visible before → after | DOM before → after | Sections before → after | Drawings before → after | Base title (chars) |
|---|---|---|---|---|---|
| `/what-we-do/` | 929 → 458 | 1,098 → 458 | 6 → 4 | 0 → 0 | Omnichannel campaign services for pharma (40) |
| `/what-we-do/audience-journey-strategy/` | 667 → 679 | 989 → 718 | 8 → 7 | 1 → 0 | HCP segmentation and journey strategy (37) |
| `/what-we-do/content-mlr-operations/` | 634 → 625 | 1,084 → 819 | 9 → 7 | 2 → 1 | MLR content operations for pharma (33) |
| `/what-we-do/campaign-operations/` | 672 → 641 | 1,160 → 822 | 9 → 7 | 2 → 1 | Pharma campaign build, QA and deployment (40) |
| `/what-we-do/field-virtual-engagement/` | 638 → 620 | 1,063 → 783 | 9 → 7 | 2 → 1 | Virtual sales reps and virtual MSLs for pharma (46) |
| `/what-we-do/platform-integration-automation/` | 647 → 577 | 1,155 → 854 | 9 → 7 | 2 → 1 | CRM and marketing automation integration (40) |
| `/what-we-do/measurement-analytics/` | 717 → 621 | 1,211 → 790 | 10 → 7 | 3 → 1 | Omnichannel measurement and ROI analytics (41) |
| `/eventops/` | 697 → 524 | 1,231 → 772 | 8 → 6 | 2 → 1 | EventOps: HCP event operations for pharma (41) |
| `/ai/` | 734 → 641 | 1,021 → 977 | 8 → 6 | 1 → 1 | AI in pharma campaign operations (32) |

Desktop page height is now 4,900 to 5,500 px, close to indegene.com's solution pages (about 5,400 px). Before, it was 8,000 px or more. No page overflows sideways at 390, and there are no console errors. Every meta description is 155 characters or fewer and comes from a new `seo` field, so nothing is clipped. Section counts include the CTA band.

Wording AJS gets 679 visible words, not 600, because it has no drawing and uses a three-step list for "How it runs". The EventOps and AI pages are under their 650-word budgets.

## What changed, by page

### Service pages (`servicePage()`), now seven blocks
1. **Hero.** The kicker is now the phase name only ("Service line 03 of 07" is gone). Then H1, promise line, intro and a one-line **stage strip** ("Stages 06–07 · Build & QA → Go live · See the full lifecycle", linking to `/how-we-work/#workflow`). Stage numbers are derived from `c.stageMap`. Primary CTA: "Talk to our team" (`?topic=&src=`). Secondary CTA: a proof link to the featured case ("See the diabetes program") instead of "What you get". There is one `renderFrame` slot, kept because photography is planned (P-2 to P-7).
2. **Why teams bring us in.** New `problem[]`: three items, each with problem and "What changes", in a native `<details name>` exclusive accordion (reuses `.shift`). The problems come from the industry `pressures` and the case challenge text. No new claims.
3. **How it runs.** One signature drawing. AJS uses a three-step list instead. Below it: platforms and IP as **text only** (logos removed, per compliance P0-3) with the trademark/no-endorsement line; one or two "Where AI helps" bullets; a link to `/trust/#ai`. Campaign Ops also links in the body to indegene.com/solutions/campaign-operations-pharma (SEO §4).
4. **What you get.** `whatWeDo`, with the H2 "What this service delivers". The fifth item spans the row, so there is no 2,2,1 orphan.
5. **Proof.** One curated featured case (cleanest headline figure, a one-line result in `proof.line`), one supporting tile and any service fact that doesn't repeat the featured figure. On Measurement, Content and Audience it adds a featured insight link (SEO P1-4). No case repeats across the six sibling services:

   | Service | Featured | Supporting |
   |---|---|---|
   | Audience & Journey | urology whitespace | PPI revitalization |
   | Content & MLR | oncology dormant writers | pediatric rare disease |
   | Campaign Ops | type 2 diabetes | RLS mature brand |
   | Field & Virtual | specialty diagnostic | ophthalmology co-promotion |
   | Platform | DLBCL 360 view | MS launch |
   | Measurement | cardiovascular DRE | EU channel mix |

   EventOps keeps pain relief and MBC. The flagged duplicate `cardiovascular-digital-first-transition` is no longer used on these pages.
6. **FAQ.** Three or four questions per service from the new `faq[]`, covering scope, platforms, governance and handover. Each page emits `FAQPage` JSON-LD. `{stages}` tokens resolve from lifecycle.json.
7. **Related row + one CTA band.** A compact row of three related services and "All services", placed directly above the single CTA band.

Removed: the lifecycle locator, stage cards and capability kickers (`Stage NN · capability`); the standalone Tools band and logo wall; the AI principles block; the separate Related band; the DRE band and the `dreResult` drawing; the "Planning" taxonomy. All jump-bar scaffolding is gone.

### `/what-we-do/`
Hero (H1 "Seven services, run as one operation", lead from 02 §1.92) → service map by phase (lane stage numbers removed) → three proof tiles (the featured cases of Campaign Ops, Field & Virtual and Measurement) → CTA. The stage matrix and the engagement models are removed (the models now live on `/rfp/#models`). The hero CTA is now "Talk to our team" first.

### `/eventops/`, six blocks
Hero: H1 "HCP event operations, from registration to follow-up" (7 words), intro from 02 §0.26, four format chips, "Talk to our team" primary and "Plan an event with us" secondary (02 §2.48). Then: formats, with the platform named inline ("Runs on Cvent and SpotMe") and the trademark line (the separate Platforms band with logos is removed; `#platforms` anchor kept) → before/during/after drawing, with a stage strip showing **stages 07–08** (derived) → proof, with two real cases and the **Placeholder card removed** → FAQ from `eventops.json faq` (casing fixed; the compliance/FMV question added; the follow-up answer derives "stage 08") → a "Services connected to every event" row → CTA. Fixed "set-up" → "setup", "Hand-off" → "Handoff", and the serial comma.

### `/ai/`, six blocks
Hero (intro from 02 §1.9, HCP or patient; secondary CTA to the indegene.com Cortex page) → "One context layer, three jobs" (02 §0.20) with the quote and the layers drawing → **one ARIA tabs section** (`[data-tabs]`) replacing the three layer bands and the duplicate orchestrate stepper and cards (UX P1-11). Tab ids `decide`, `create` and `orchestrate` keep the existing `/ai/#decide` deep links working. Each tool gets one line and one case link labeled "Used alongside other levers in:". Then → scenarios. Checkpoints are now explicit data (`{ text, check: true }`), so the "Human checkpoint" badge only marks a person (02 §0.27, §0.28) → governance: three one-line principles with the compliance P0-4 wording, linking to `/trust/#ai`. `#principles` and `#scenarios` anchors are kept → CTA.

### Drawings (`drawings.mjs`, `bp.mjs`)
- MLR caption: "stages 05 to 07", derived (was "stage 06"). The "Claims and references" and "Expiry and withdrawal" label overflows are fixed.
- Measurement: "at stage 09", derived (was "stage 10"). The DRE box is widened to 112. Test and control moved left so "per program" clears the divider.
- Gates (activation): the Build box is taller, so "In your marketing automation or CRM" sits inside it. The return arrow is realigned.
- AI layers: rail labels wrap to the column and center vertically, so "Smart Profile · Invisage" no longer hits the rail. Ties break around rails they pass through, so they no longer cross the Create lane. Layer sub-labels come from a new `short` field, which fixes the four-line "agentic workflows on Salesforce Agentforce" overflow. Copy now reads "HCP or patient" (02 §1.10). "Stage 01 is people-led" is derived.
- System context: "NEXT Commercial Data Warehouse".
- `bp.mjs`: a build-time guard warns when a box label is taller or wider than its box. The build is currently clean.
- The dead `serviceSchematic` and `dreResult` functions are removed. `locator` and `stageText` are kept, because `pages-org.mjs` and `motion.mjs` still import them.

### Copy and claims applied (02 / 07)
- 02: 0.13 (verify on 1.8M+, worded per 07 P1-4), 0.17, 0.18, 0.20, 0.26, 0.27, 0.28, 1.1 to 1.7, 1.9, 1.10, 1.11, 1.20 (service name "EventOps"), 1.29, 1.31, 1.32, 1.35, 1.36, 1.50, 1.52, 1.53, 1.54 (no `term()` leak, because the DRE band is gone), 1.75 to 1.83, 1.91 to 1.93, 2.1 to 2.4, 2.10 to 2.18, 2.30 to 2.32, 2.48.
- 07: P0-3 (logos removed, text plus trademark line), P0-4 (principles wording), P1-5 ("machine-learning model" softened to "model", plus a verify for AI labels), P1-6 (verify on Agentforce deployment, on both `/ai/` and Platform), P0-5 (verify on the 800 → 300 DRE comparison in the Measurement proof line), P2-10 ("subject to client consent records" on SMS and WhatsApp).
- New verify notes: patient journey scope (AJS), patient-facing content (Content & MLR), NEXT casing, Agentforce deployment, AI capability labels, and DRE 800 → 300 publicity approval. All existing figure flags are kept (40+ languages, 20K+, the Cortex quote, the 1.8M+ figure, and case headline flags, which render through `caseTile` and the featured metric).
- Coordinator handoff from the proof owner: the 1.8M+ service-tool mention renders its verify flag (confirmed in the AJS output). The `dreResult` drawing no longer renders anywhere, so there is nothing left to flag there. The 1.8M+ mention in the lifecycle stage tools is in `lifecycle.json` (org owner).

## Deferred, and why
- **Photograph slots.** One per page is kept because photography is planned (06 P-2 to P-9). UX P0-1 suggests the panel hero instead until photos exist. That needs the platform owner's "presentation" flag or a decision from brand.
- **ON24 logo verify.** No logos are rendered now, so the flag about the wrong ON24 logo file no longer shows. The note stays in `eventops.json` for when logos return.
- **EventOps placeholders** (volume, an EventOps case study and patient event formats, which is new per 02 §1.11). They are kept in `eventops.json` but not rendered, per 01 P2 ("remove placeholder cards from layouts"). Because of this they no longer appear in `CONTENT-STATUS.md`. The EventOps lead still owns them.
- **`/how-we-work/#stage-NN` deep anchors.** They don't exist yet, so the strips link to `#workflow`.
- **SEO title case.** 06 proposes Title Case titles. I used sentence case (house style, 02 §1 rule 7) with the same keywords.

## Handoffs (exact changes in other owners' files)
1. **Platform: `layout.mjs` footer.** Remove the `.actions` buttons from the footer brand block (UX P1-8). Every page still shows the CTA twice at the bottom (cta-band, then footer buttons). My pages now have exactly one CTA band.
2. **Platform: `layout.mjs` title rule.** Always append " | Indegene". My base titles are all 48 characters or fewer.
3. **Platform: `tests/unit.test.mjs`** still expects `nurture:` routing for downloads. It fails now that `server/leads.mjs` routes `download:` (compliance P0-1). Update the assertion.
4. **Platform: `components.mjs`.** Consider moving `stageStrip()` (exported from `pages-services.mjs`) into components so industry pages can use it. `serviceCard` still shows a stage chip on every card, which is fine.
5. **Org: `pages-org.mjs`.** Add `id="stage-01"` to `id="stage-09"` anchors in the `/how-we-work/` lifecycle, so strips can deep-link. Replace the industry-page `locator()` band with `stageStrip(c, ids)` (import from `pages-services.mjs`). `lifecycle.json`: apply 02 §1.33, §1.34 and §1.37, and add `verify` on the stage 02 "1.8M+ HCP data" tool. `stages[id=measure].ai` still says "DRE machine-learning model" (07 P1-5).
6. **Org: `lifecycle.json` `aiShort` for audience** ("Smart Profile · Invisage"). Optionally shorten it to "Smart Profile, Invisage™". It renders acceptably now.
7. **Visual system: `pages-services.css`.** These selectors are now dead and can be deleted: `.smx*`, `.svc-models`/`.svc-model*`, `.stage-cards`/`.stage-card`, `.tool-logos`, `.ai-band`, `.svc-ai`, `.ev-plat*`, `.ev-where`, `.ev-conn*`, `.orch*`, `.ai-lh*`, `.ai-grid*`, `.ai-tool`, `.ai-principle`, `.scn-note`, `.cov-actions`, `.svc-proof*`, `.svc-lane__st`, `.svc-index__st`.
8. **Platform: `form-schema.mjs`.** Apply 02 §1.21 and §1.22 (exact service names, "EventOps" topic). The contact form should pre-select from the `?topic=` I pass and store `src`.

## Needs an Indegene owner decision
- Patient scope: patient journeys (AJS), patient-facing content (Content & MLR) and patient event formats. Each is flagged, not claimed.
- Publicity approval for the 800 → 300 DRE comparison shown as the Measurement featured result.
- Whether agentic workflows on Salesforce Agentforce are a deployed capability, and the trademark attribution (alliances).
- Logo licences for Salesforce, Adobe, Microsoft, Infobip, Cvent, SpotMe, Jira and ON24 before any logo returns.
- An EventOps case study with attendance and follow-up outcomes. `/eventops/` is the "event operations for pharma" page and has only two indirect cases.
- Whether to move `/eventops/` to `/what-we-do/event-operations/` before launch (06).
