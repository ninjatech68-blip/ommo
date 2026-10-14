# Technical Blueprint: graphics and motion plan

Status: **plan for owner approval. Nothing below has been built.**
Date: 6 October 2026
Inputs from the planning team:
- [01 · Inventory](01-inventory.md): every existing graphic, 48 items, with a verdict for each
- [02 · Visual language](02-visual-language.md): art direction
- [03 · SME relevance review](03-sme-relevance.md): life-sciences commercial operations accuracy
- [04 · Motion grammar](04-motion-grammar.md): motion design

---

## 1. The idea in one paragraph

Every graphic on the site becomes an engineering drawing of how the work runs. A campaign is drawn as an **assembly**: the ten stages are its parts, the client's platforms are the base it sits on, and Indegene Cortex is a layer underneath that connects only where AI actually applies. Human approvals are drawn as **hold points** (filled squares with a label). Drawings use real drawing conventions only where they carry meaning:
- solid, dashed and dash-dot lines
- callout balloons with leader lines
- dimension spans for stage ranges
- one hatch pattern for the regulated MLR zone
- one exploded view, on the homepage

They are dark lines on white, with one midnight section per page at most. There are no gradients, glows, 3D renders, fake drawing numbers or invented measurements. Magenta is never used in a graphic. Motion explains how the parts fit together, then stops.

**Why it fits:** the buyer is a brand or commercial operations lead who has lived through MLR rework, agency handoffs and failed launches. A precise, honest drawing that shows checkpoints, rework loops and who owns which system earns more trust than a smooth marketing graphic.

**The risk is costume.** Blueprint styling with nothing behind it reads as gimmick. Rule: if a mark doesn't encode something true in the content, it isn't drawn.

---

## 2. Decisions needed from you

Each has a recommendation. The build waits on items 1–4. Items 5–8 can follow later.

| # | Decision | Options | Recommendation |
|---|---|---|---|
| 1 | **Stage order.** Platform setup (07) currently comes after Build & QA (06). Any marketing operations buyer reads that as a sequencing error, because platforms must be ready before anything is built in them. | (a) Draw platform setup as the **foundation plate** under all stages and keep 9 stages on top. (b) Move it to 04, before content. (c) Keep the order and add the note "runs in parallel". | **(a)**. It matches how the work really runs, and the flagship already has a platforms plate. Needs a content change in `lifecycle.json`. |
| 2 | **Phase grouping.** "Go live" sits inside "Build & deploy", and field engagement is drawn after go-live, when in practice it runs alongside. | (a) Plan / Create & approve / Run / Measure. (b) Keep three phases, but move go-live into Run and draw go-live and field as parallel lanes. | **(b)**. It's a smaller change and keeps the language already on the site. |
| 3 | **MLR review.** It is drawn today as a single pass. | Show the revise-and-resubmit loop and final-form review of the built asset before release, both labelled "per client SOP", with the client as approval authority. | **Yes**. Needed for credibility with experienced buyers. Practice leads need to confirm the checkpoint list. |
| 4 | **Where results feed back to.** The site says three different things: "next plan", "stage 01" and "stage 02". | One label everywhere. | **"Results feed the next brief and segmentation (01–02)."** |
| 5 | **Construction grid** (you earlier asked for no grid textures). | (a) A faint grid inside a drawing while it builds, fading to nothing in the final frame. (b) No grid at all. | **(a)** on the homepage flagship only. Choose (b) if you'd rather avoid any grid. |
| 6 | **Hero motion.** The current ring loops for ever, which fails WCAG 2.2.2 because it has no pause control. | (a) Draws once in under 1.6 s, then stays still. (b) Fully static. | **(a)**. |
| 7 | **Second animated piece.** | MLR review section on How we work, or the event timeline on EventOps. | **MLR section**. It is the buyer's biggest pain point. Everything else stays static. |
| 8 | **Facts to confirm** before they can appear in any drawing. | See section 6. | Route each to its owner. Until then, drawings use the generic labels shown. |

---

## 3. The drawing set

Today the site has 48 graphic items, and the lifecycle alone is drawn seven different ways. The plan replaces them with **15 drawings**, all built from one shared kit (section 4). In the Motion column, "static" means no animation, "draw once" means lines draw a single time when the drawing scrolls into view, and "pinned" means the drawing stays fixed on screen while scrolling drives the animation. Priority follows the SME ranking of what matters most to a buyer.

| ID | Drawing | Where | What it shows (sources in 03) | Replaces / merges | Motion | Priority |
|---|---|---|---|---|---|---|
| **D-01** | **Exploded campaign assembly** (flagship) | Home | Ten stages in three phases. Platforms foundation and Cortex plate beneath, with ties only to AI stages. Parts list in HTML with real links. Section cut A–A through MLR. Return loop. Caption "Schematic, not to scale". | G-02 (current explode), G-04, G-07 | Pinned, scrubbed, 6 beats, then a hold | 1 |
| **D-02** | **Hero schematic: brief to measured result** | Home hero | Plan view of the lifecycle loop with stage names (today's ring shows numbers only, which carry no meaning) | G-01 ring | Draws once | 1 |
| **D-03** | **Lifecycle detail view** | How we work | The same geometry as D-01 drawn flat (orthographic), with the existing accessible tabs for stage details. MLR loops, parallel go-live and field lanes, a measurement-plan span from 01 to 10. | G-03, G-04 | Static | 1 |
| **D-04** | **Stage locator** ("where this sits") | Every service page, industry pages, EventOps | One strip of the ten stages with this page's stages highlighted, plus labelled hand-offs before and after | G-05, G-06, G-11, G-13 | Static | 1 |
| **D-05** | **MLR review: section view** | Content & MLR service, How we work | Practice side (review packs, references, revisions, Jira tracking, localization) against the client side (medical, legal and regulatory reviewers; approve; expiry and withdrawal). Boundary line "Approval authority: client". Revise-and-resubmit loop. Final-form review. | Gap X-01 | Draws once (if chosen in decision 7) | 2 |
| **D-06** | **Activation with QA gates** | Campaign Operations service | Approved asset → build → gates G1 proof against the approved version, G2 render and function QA, G3 audience consent and suppression, G4 release approval → fan-out to the sourced channels → in-flight optimization | Gap (photo slot IMG-04) | Static | 2 |
| **D-07** | **Measurement: three instruments** | Measurement & Analytics service | (1) Test vs control, with matching before launch and lift = difference ("measured per program"). (2) DRE as a converter labelled "modelled". (3) Channel effectiveness, "modelled contribution". Reads figures only from case data, with the method cited. | G-22, gaps X-04 and X-05; removes the fake video poster G-24 | Static | 2 |
| **D-08** | **System context: who owns what** | Platform Integration service, How we work | Three ownership zones: client-owned (CRM, marketing automation, client review system, data warehouse, consent source), Indegene (Cortex, Agentforce workflows, Next Commercial Data Warehouse, HCP dataset) and third-party channels and events. Flows use plain nouns. Consent is a gate. No "real-time" or integration counts. | Gap X-02; the platform rails | Static | 2 |
| **D-09** | **AI layers with human checkpoints** | AI & Cortex | Decide, Create and Orchestrate as layers over the ten stages, touching only the relevant stages. Hold points H1–H7 (approved sources, all GenAI output through MLR, brand approval, release checkpoint, escalation and others). No path from AI straight to HCPs. | G-17 (replace), G-42 | Static | 2 |
| **D-10** | **Step and checkpoint notation** | AI page (agentic workflow, scenarios) | One shared notation for step flows, with hold points marked | G-18, G-19, G-43 | Static | 3 |
| **D-11** | **Event operations: before, during, after, and the follow-up loop** | EventOps | Three-section view from `eventops.phases`. MLR feeds in before; field hand-off comes out after. Loop: event → on-demand content → follow-up campaign → rep or virtual follow-up → next event. A neutral "client compliance rules apply" box, with no practice tick. | G-14, G-15, G-16, gap X-03 | Static (or draws once if chosen in decision 7) | 3 |
| **D-12** | **Field and virtual hand-off** (detail inside D-03 or D-11) | Field & Virtual service | Separate commercial and medical lanes with a divider "per client SOP". An adverse-event intake branch to "client pharmacovigilance". | Corrects the red flag where virtual MSLs are bundled with sales leads | Static | 3 |
| **D-13** | **Coverage matrix component** | What we do, How we work, Who we serve | One table style for services × stages, capabilities × stages and services × segments. These stay real HTML tables. | G-08, G-09, G-27 | Static | 3 |
| **D-14** | **Service schematics** | Six service page heroes | Inputs → this service's stages → outputs and hand-offs, built from D-04 | The six photo slots (IMG-02 to IMG-07); photos move lower on the page or are dropped | Static | 3 |
| **D-15** | **Icon set redraw** | Site-wide | 34 pictograms on a 24px grid, 1.5px stroke, plan view. Fixes the mega menu using the flask icon for every industry. One AI marker glyph and one checkpoint glyph. | G-40, G-41, G-42 | none | 3 |

**Kept as type or tables, with no drawing:** stat blocks (with a plain rule instead of the gradient underline), the outcomes table, case rows, recognitions, the logo row (merged into one treatment) and the org relationship (simplified to Indegene → practice, without the count children).

**Removed:**
- **Decorative graphics:** ORBIT, the insight-card art, the person silhouettes and the icon tiles.
- **Self-counting stats:** the "at a glance" counts that only count the site's own structure.
- **Decorative gradients:** the signature cyan-to-magenta gradients.
- **Misleading video poster:** the play button for a video that doesn't exist.
- **Unused leftovers:** dead CSS, dead code and the orphan render files.

---

## 4. Shared foundation: build once, before any drawing

1. **One data source for the lifecycle.** Move the phases, the loop target and the stage order (decisions 1–4) into `content/lifecycle.json`. Today they are hard-coded in three files.
2. **Blueprint tokens** in CSS:
   - line weights 1, 1.5 and 2px
   - line roles: structure slate, secondary `#7A87A1`, flow blue-600, Cortex cyan-700 (cyan-500 on midnight), checkpoint ink
   - the 45° MLR hatch, and the 8/64px grid
   - Contrast values are already measured in 02 §6.
3. **SVG kit** of server-rendered building blocks, so each drawing is assembled, not hand-drawn:
   - stage part
   - balloon with leader
   - dimension span
   - hold point
   - gate diamond
   - flow line with arrowhead
   - hidden (dashed) line
   - Cortex rail with ties
   - zone boundary with label
   - section-cut marker

   All are styled by classes, with no inline styles, so they work under the strict security policy. Text is real text, at a minimum of 12px.
4. **Figure frame:** every drawing sits in a `<figure>` whose caption carries the title, a one-line scope and the source. This replaces drawn title blocks.
5. **Accessibility rules:** each drawing has a text equivalent (list or table) in the HTML. Colour is never the only signal. The drawing must work at 390px, where it is redrawn vertically rather than shrunk.

---

## 5. Motion budget

- **Homepage only** loads GSAP: the D-02 hero draws once (CSS only), and D-01 is the **only pinned sequence on the site**. The pin is shortened from 240% to 220% of a screen.
- **D-01 storyboard** (detail in 04 §4a): assemble → explode into phases and stages → balloons and phase spans → Cortex plate with ties → platforms foundation → section A–A through MLR → return loop → grid fades out → closing hold. Equal part sizes, because no stage duration is claimed. No card rotation or "fly-in" flourish.
- **At most one secondary draw-once piece** (decision 7), at about 1 KB of script with no GSAP.
- **Everywhere else the drawings are static.**
- **Reduced motion, no JavaScript, or screens under 1024×640:** the finished drawing, identical to the last frame. No infinite loops anywhere.

---

## 6. Facts to confirm (route to owners)

Until each is confirmed, drawings use the generic wording shown.

| Item | Owner | Generic wording until confirmed |
|---|---|---|
| Stage order and phase grouping (decisions 1–2) | Practice lead | n/a, blocks D-01, D-03, D-04 |
| MLR checkpoints; whether the practice works in Veeva Vault PromoMats or CRM; FDA 2253 submissions; expiry tracking | Content & MLR lead | "Client review system", "per client SOP" |
| QA gate list G1–G4 | Campaign operations lead | Gates labelled "QA" and "Release approval" only |
| Event compliance (transparency reporting, fair-market value, attendance capture); event volumes and markets | EventOps lead | Neutral "client compliance rules apply" box, no counts |
| Adverse event and product complaint procedure for reps, events and digital | Quality / PV | "per client PV procedure" |
| Mapping of practice tools to Cortex; model providers | Product marketing | Layer names only |
| 80+ countries vs 60+ markets; counting method for 20K+ campaigns; whether the two $100M cases are one engagement | Marketing / Finance | Not shown in drawings |
| Medical vs commercial separation wording | Medical affairs / Compliance | "per client SOP" |

**Content fixes the SME found, which aren't graphics:**
- The EventOps stats strip reuses "20K+ campaigns" so it reads as event volume.
- The AI page puts whole-program results under single tools.
- "Rep Equivalence Model" should be "Digital Rep Equivalence".
- A grammar error in the EventOps intro.
- The "every HCP" overclaim.

I'll fix these alongside the build, with your approval.

---

## 7. Sequence and review gates

| Step | Work | Who | Gate before moving on |
|---|---|---|---|
| 0 | Your decisions 1–8. A **style board**: one page with the kit, colour roles, one stage part, one balloon, one hold point and one small exploded fragment, at light and dark, desktop and 390px. | Art director | You approve the look |
| 1 | Foundation: data, tokens, SVG kit, figure frame | Front-end | Kit renders under the security policy; contrast checked |
| 2 | D-01 flagship (storyboard frames first, then build), D-02 hero, D-04 locator | Motion designer, front-end, SME | SME checks accuracy frame by frame; reduced-motion frame matches |
| 3 | D-05 MLR, D-06 activation, D-08 system context, D-09 AI checkpoints | Information designer, SME | SME and owner confirm labels; no unsourced numbers |
| 4 | D-03, D-07, D-10 to D-15; removals | Team | Inventory items all closed |
| 5 | QA: frame captures at each beat (1280×720, 1440×900), reduced motion, no JS, 390px, accessibility checks, performance budget | QA | All checks pass |

Every drawing goes through three reviews before it ships: **accuracy** (SME, using the S/C/X annotation rules in 03 §2), **style** (art director, using the do/don't list in 02 §11) and **accessibility** (text equivalent, contrast, keyboard).

## 8. What we will not do

- Cyanotype costume (cyan lines on bright blue), drawing numbers, revision triangles, scale bars or "REV A" stamps.
- Any duration, cycle time, SLA, volume, percentage uplift or integration count on a drawing unless a content field sources it.
- Vendor names that aren't in the content (for example Veeva) until confirmed.
- AI drawn as reaching HCPs without passing MLR and a release checkpoint.
- Photos with callouts drawn over them.
- More than one pinned animation on the site, or any looping animation.
