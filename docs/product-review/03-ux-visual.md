# 03 · UX and visual review: Omnichannel Campaign Operations site

Reviewed 7 Oct 2026 against the running build at http://127.0.0.1:4173. The baseline is indegene.com's solution pages: dark gradient hero with imagery or motion, Nunito Sans 800 section heads, a few elements per section, blue pill buttons, a light footer, and cards that carry imagery.

**Method.** I took full-page Chrome screenshots of 22 pages at 1440×900 (`d-*.png`, plus `d-*-first.png` for the first view) and at 390×844 (`m-*.png`, `m-*-first.png`). I also captured interaction states (`d-state-*`, `m-state-*`) and evidence crops (`crop-*`). Everything is in `docs/product-review/shots/`. A DOM probe on every page checked unloaded images, placeholder nodes, grid last-row orphans, horizontal overflow, section backgrounds and padding, the heading type scale, and blueprint label size in rendered pixels.

**Capture notes.**
- Mobile full-page shots were taken at DPR 1. At DPR 2, pages taller than 8,192 CSS px (service, AI and RFP pages run 10.4k to 13.5k px) wrap and repeat inside Chrome's capture. That is a capture limit, not a site bug.
- `pages-home.mjs` changed while I was reviewing: a hero video was added. The home shots were retaken afterwards.
- The yellow "Review build" bar and the mobile sticky CTA show up mid-page in full-page captures. Ignore both.

**Overall verdict.** The system is coherent:
- One hero gradient, one CTA band and one footer across all pages.
- Pill buttons and a consistent kicker → H2 → lede pattern.
- Good focus rings, and a solid mobile drawer.

The problems are about finish, not foundations:
1. Placeholder and dev scaffolding is visible on every page.
2. Logo walls render empty.
3. There are no real images anywhere below the home hero.
4. Several half-empty sections and grid orphans make it look like a template.
5. The service, industry and how-we-work pages repeat the same lifecycle content 2–3 times, which makes them long. Mobile pages run 10–13.5k px.

---

## P0: fix before anyone outside the team sees it

### P0-1 · Placeholder scaffolding is visible on every page
- **Pages and shots:** every page footer (`d-home.png`, bottom). Hero image slots on all service, AI, how-we-work, EventOps and industry pages (`d-svc-campaign-ops-first.png`, `d-ai-first.png`, `m-svc-campaign-ops-first.png`). Trust has 11 hatched boxes (`d-trust.png`). About has 6 team cards plus the delivery footprint (`d-about.png`). Also partner access (`d-partner-access-first.png`), the article byline (`d-article.png`), RFP (`d-rfp.png`), the contact media line (`d-contact.png`), the outcomes methodology (`d-outcomes.png`) and the EventOps proof strip (`d-eventops.png`).
- **Problem:**
  - Purple hatched `.ph` boxes ("Placeholder · Indegene brand Official Indegene logo…") and dashed `.img-slot` heroes ("IMG-04 · Photograph to be produced · see docs/IMAGE-SPECS.md") read as unfinished work.
  - Insight cards end with "Draft for expert review" (`d-insights.png`). That is the `status` field in `content/insights.json` rendered as the CTA.
  - On mobile, the hero image slot adds about 300px of dashed box under the CTAs.
- **Fix:**
  1. Add a "presentation" build flag that sets `.ph, .ph--block { display:none }` and drops the `.img-slot` figure from `.phero__media` (in `pages-services.mjs` / `pages-org.mjs`). Without the media column the hero falls back to its single-column layout.
  2. Replace the footer brand `.ph` (`layout.mjs`, footer brand block; `blueprint.css:390 .footer .ph`) with the Indegene wordmark SVG, or with text "Indegene" set in Nunito Sans 800.
  3. Map insight `status` so it renders as "Read →".
  4. Until photography arrives, swap `.img-slot` for an abstract brand visual: a cyan→magenta mesh, or a cropped frame from the home hero video. A spec box is not an acceptable stand-in.

### P0-2 · Logo walls render empty or as tiny alt text
- **Shots:** `crop-svc-empty-logo-wall.png`, `crop-how-logo-wall-alt-text.png`, `d-eventops.png` (platform cards: Cvent and SpotMe blank, and "ON24" appears twice), `m-svc-campaign-ops.png`.
- **Problem:**
  - `base.css:8 img { height:auto }` overrides the `width="120" height="30"` attributes.
  - With `.tool-logos img` / `.logos img` set to `width:auto` and no explicit height, an image with `loading="lazy"` lays out at 0×0. The browser defers loading it, so the cell stays empty. In the probe, the images were still `naturalWidth 0` right after a scroll pass and only appeared about 3s later.
  - On how-we-work, the visible `.logo-cap` captions sit alone in 88px cells.
  - The `.tool-logos` grid uses `auto-fill`, so 3 logos leave a 4th empty bordered cell.
  - The ON24 `.logo-text` fallback is 20px Nunito, while the other captions are 12px.
- **Fix:**
  - `components.css:247` and `pages-services.css:135`: add `height:30px; width:auto` to `.logos img, .tool-logos img`, or drop `loading="lazy"`. These are tiny SVGs.
  - `pages-services.css:133`: change `repeat(auto-fill, …)` to `repeat(auto-fit, …)`.
  - Give `.logos .logo-text` the caption style (or supply an ON24 SVG).
  - On the EventOps platform cards, do not repeat the name as both logo and title.

### P0-3 · Mega-menu feature panel is an empty grey box
- **Shot:** `d-state-mega-open.png`
- **Problem:** `feature(href, img, kicker, title)` in `layout.mjs:73` ignores `img`, so the panel is a 260×480 empty `--bg-mist` card with the text pinned to the bottom. It is the first thing people see when they open "What we do", and it reads as a broken image.
- **Fix:** render `<img src="${img}" alt="" loading="eager">` inside the anchor. `components.css:57` already styles `.mega__feature img`. Or give `.mega__feature` a dark gradient ground (`linear-gradient(140deg,#07091D,#11154B)`, white text) so it works without photography.

---

## P1: visible quality issues

### P1-1 · Pages repeat the same lifecycle content and run too long
- **Shots:** `d-how-we-work.png` (8,475px), `m-how-we-work.png`, `m-ai.png` (12,499px), `m-rfp.png` (13,455px), `d-svc-*.png`
- **Problem:**
  - How-we-work presents the 9 stages three times: the scroll "explode" (about 3,000px of pinned dark section), the interactive lifecycle, and the platforms diagram. On mobile, the explode falls back to a full 9-stage list, then a 9-item index, then the 9 stages again.
  - Every service, industry and EventOps page carries a `.bp--locator` stage strip plus two stage cards plus a "See all nine stages" link.
  - On Pharmaceuticals the locator says "9 of 9 stages in scope", with every box filled, so the drawing carries no information (`d-ind-pharma.png`).
  - Indegene's solution pages run about 5,400px on desktop.
- **Fix:**
  - In the how-we-work mobile layout (`drawings.mjs` explode, mobile `.wf--mob`), drop the stage list from the explode fallback and keep the interactive lifecycle only.
  - On industry pages, hide the locator band when every stage is in scope (`pages-org.mjs`, the "Where we come in" band).
  - On service pages, merge "Stages 06–07…" into the hero chip ("Stages 06–07") and remove the two stage cards.

### P1-2 · Too many blueprint drawings on some pages, with label collisions
- **Shots:** `crop-svc-gates-drawing.png`, `crop-ai-layers-drawing.png`, `crop-measurement-drawing.png`, `crop-how-lifecycle.png`
- **Counts:**
  - Measurement & Analytics: 3 drawings
  - How-we-work: 3 (explode, lifecycle, platform system)
  - Each service page: 2
  - Each industry page: 1
  - AI: 1, plus a stepper that repeats it

  Rendered label sizes are 12.5–16px at 1440, which is legible. At 390 all drawings are hidden and replaced by lists, which is correct.
- **Collisions:**
  - Gates drawing: "In your marketing automation or CRM" sits on the bottom edge of the Build box (`drawings.mjs:95`, `max:18, smax:20`). Give the box height 76 or shorten the sub-label to "In your MAP or CRM".
  - Measurement: "DRE model" overflows its 92px box (`drawings.mjs:190`); widen it to 110. "per program" runs into the dashed column divider. The caption says "at stage 10", but there are 9 stages (`drawings.mjs:184`), which is a content error.
  - AI layers: "Smart Profile · Invisage" wraps to 3 lines and hits the Decide lane border. Dashed drop-lines from 04 and 06 cross the Create lane through its labels.
- **Fix:**
  - Set a budget of one signature drawing per page. Keep the gates flow on Campaign Ops and the three-instrument figure on Measurement; turn the locator strip into a chip in the hero.
  - Fix the three collisions above.
  - In `bp.mjs` `text()`, add a guard that warns when a wrapped label is taller than its parent box.

### P1-3 · Grid orphans
Found by the probe and confirmed in the shots:

| Page | Container | Rows | Shot |
|---|---|---|---|
| Pharma | `.grid.grid--3` (7 services) | 3,3,1 | `d-ind-pharma.png` |
| Pharma, animal health | `.role-tabs__svcs` | 2,2,2,1 | `d-ind-pharma.png` |
| Content MLR, Audience, Measurement, Field, Platform | `.checks--grid.svc-deliv` (5 items) | 2,2,1 | `d-svc-content-mlr.png` |
| About | `.about-does__list` (7 services) | 2,2,2,1 | `d-about.png` |
| RFP | engagement models `.grid--3` (5) | 3,2 | `d-rfp.png` |
| How-we-work | events `.logos` (3 on mobile) | 2,1 | `m-how-we-work.png` |
| Case studies | `.filters` ("Clear filters" wraps alone) | 4,1 | `d-case-studies.png` |
| Mobile case detail and outcomes | `.stats--4` / `.stats--3` | 2,1 | `m-case-detail.png`, `m-outcomes.png` |
| Mobile about | `.stats--5.about-stats` | 2,2,1 | `m-about.png` |

**Fix:**
- For 7 cards, use a 4+3 layout, or make the 7th card span 3 columns as a dark "AI & Cortex" or "All services" tile. The RFP "Scope" grid already does this well: 7 cards plus a dark tile makes 4+4.
- For 5 items in 2 columns, use `grid-column: 1 / -1` on `:last-child:nth-child(odd)`.
- Put "Clear filters" in the filter row (`grid-template-columns: repeat(4,1fr) auto`).
- For mobile stats, use `grid-template-columns: 1fr` below 30em when the count is odd, or let the last item span.

### P1-4 · Half-empty sections leave dead right halves at 1440
- **Shots:** `d-home.png` ("The shifts…" accordion takes 480px; EventOps band is text-only), `d-ai.png` (intro quote, paragraph and drawing all sit left), `d-outcomes.png` and `d-trust.png` (stat or trust band with 2–3 items on the left), `d-about.png` ("Where programs are delivered" is one line plus a placeholder), `d-partner-access-first.png`
- **Problem:** Indegene's "few elements" works because each section is still composed across the full width, usually with image and text side by side. Here many bands are a narrow left column, which reads as unfinished, not as calm.
- **Fix:**
  - Home EventOps band: use `split split--7-5` with an event visual or the EventOps stats on the right.
  - Home "Shifts": use a 2-column layout with the accordion left and a large pull-stat right.
  - `.trust__row` on Trust: when there are 2 items, centre them or show a 4-up cert row.
  - About "Where programs are delivered": remove the band until the content exists.

### P1-5 · Content columns break the hero's left edge
- **Shots:** `d-partner-access-first.png`, `d-outcomes.png` ("How we report outcomes"), `d-article.png`
- **Problem:** `.container--text` centres a 720px column (x=360) under a hero whose text starts at x=176, so the reading line jumps sideways. Indegene keeps one left edge.
- **Fix:** left-align `.container--text` inside the main container: `margin-inline: 0 auto`, or wrap it in `.container` and apply a `max-width` to the child.

### P1-6 · Form fields misalign when one field has a hint
- **Shots:** `d-trust.png` (request form), `d-rfp.png` (RFP desk form: "Work email" and "Markets in scope")
- **Problem:** `.field__hint` sits between the label and the input. The input with a hint drops about 25px below its neighbour in the same `.form__grid` row.
- **Fix:** move the hint below the input (`order:3` on `.field__hint`), or use `.field { grid-template-rows: auto 1fr auto }` with the input in `align-self:end`. Error text then sits under the hint consistently. The contact form error state is clean (`d-state-contact-errors-top.png`): error summary, red borders and inline messages are all correct.

### P1-7 · On mobile, the contact form starts below two screens of preamble
- **Shot:** `m-contact.png` (the form starts at about y=870)
- **Problem:** the 3-step list and the "Other enquiries" list come before the form on mobile, and the media-relations placeholder sits in the middle.
- **Fix:** in `.contact-page`, use `order:-1` on the form card below 64em, or move "Other enquiries" under the form.

### P1-8 · Two CTAs back to back at the bottom of every page
- **Shots:** `d-home.png`, `d-svc-campaign-ops.png`, any page bottom
- **Problem:** the `.cta-band` ("Talk to our team / Planning an RFP?") is followed straight away by the footer brand block with the same two buttons (`layout.mjs:205`). On /contact/ and /rfp/, the footer CTA points to the page you are already on.
- **Fix:** remove the `.actions` from the footer brand block. Indegene's footer has no buttons. At minimum, suppress it on /contact/ and /rfp/.

### P1-9 · Type and spacing scale drift
Measured with `getComputedStyle`:

| Element | Value | Fix |
|---|---|---|
| H2, home | 49.6px | |
| H2, inner pages | 37.44px | |
| H2, how-we-work lower bands | 38.4px | stray value: unify on the inner-page token |
| CTA band H2 | Nunito Sans 500 (`v3.css:111 .cta-band h2 { font-weight:500 }`) | match the system at 800, or deliberately use the Outfit 300/700 hero voice; 500 Nunito matches neither |
| Home band padding | 120px | |
| Inner band padding | 93.44px | |
| `.trust` band padding | 48px | |

- **Darks:** four different dark grounds are in use: `#050B1F` (midnight), `#0A1530` (navy, outcomes stats and trust), `#0A2F6B` (deep blue AI band on services), and the hero gradient `#07091D→#11154B`. Collapse them to two: the hero gradient for heroes and feature bands, and `#0A1530` for stat strips.
- **Stat numerals overflow:** `pages-org.css:210 .about-stats .stat__value` at 76px makes "1.8M+" run past the container edge, and "20K+" nearly touches "35+" (`crop-about-stats-overflow.png`). Cap it at `clamp(2.5rem, 1.4rem + 2.6vw, 4rem)`.
- **Trust band wrap and misalignment:** in the dark trust band, "20 of 20" wraps onto two lines, and the first award column sits 17px higher than the others (`crop-about-trust-band.png`). Use `white-space:nowrap` on `.stat__value` and `align-items:start` on the award row.

### P1-10 · Same-colour bands sit next to each other
- **Pages:**
  - Service: "Stages 06–07" (white) then "What we work with" (white)
  - AI: intro (white) then Layer 01 (white); Layer 03 (white) then Principles (white)
  - EventOps: Formats (white) then Workflow (white)
- **Problem:** the section rhythm disappears, and two very different topics look like one section.
- **Fix:** alternate with `band--mist`, or add a `.band + .band:not([class*=band--]) { border-top:1px solid var(--line) }` rule in `blueprint.css`.

### P1-11 · AI page Layer 03 says the same thing twice
- **Shot:** `d-ai.png`, around y=3,100
- **Problem:** the 5-step stepper (Workflow state, Task routing, Decision support, Human checkpoint, Activation) is followed by 4 cards with the same names and the same one-line descriptions.
- **Fix:** keep the stepper and delete the card row (`pages-services.mjs` AI layer 3 / `content/ai.json`).

---

## P2: polish

1. **Home hero** (`d-home-first.png`): the video lands well and matches indegene.com's motion hero. The poster is only set by JS (`data-poster`), so the right half is blank before JS runs or on slow connections. Put `poster=` in the markup. On mobile there is no media, and about 120px of empty gradient sits under the CTAs (`m-home-first.png`). Reduce `.hero__inner` `min-height` below 48em.
2. **Hero capability chips** on how-we-work wrap with a dangling "→" at the end of the line ("Execution →", `d-how-we-work-first.png`, `m-how-we-work.png`). Draw the arrow as a `::before` on the following chip, or use a `gap`-separated list with no arrows on mobile.
3. **Engagement-model "In practice" boxes** (`crop-wwd-engagement-models.png`) are bottom-aligned with ragged tops, and one says "No published case study yet." Top-align them with `align-self:start` on `.svc-model__ev`, and hide the box when there is no evidence.
4. **Service "Programs" row** (`d-svc-campaign-ops.png`, about y=3,500): the first card is a lone "20K+ campaigns delivered" stat inside a case-card frame, mostly empty. Give it a different treatment (a dark stat tile) or drop it.
5. **Card imagery**: case-study, insight and related-service cards are text-only (`d-case-studies.png`, `d-insights.png`). Indegene's cards lead with an image or a gradient-tagged thumbnail. Add a 16:9 gradient or therapy-area illustration strip to `.case-card`, using the signature `linear-gradient(135deg,#00C0F3,#ED0677)` at low opacity as a stand-in.
6. **The signature gradient is underused**: it appears only on H2 accent words. Indegene also uses it on eyebrows, "Read more" links and content-type pills. Apply it to `.kicker` (gradient text is already partly done) and to the insight category label.
7. **RFP evaluator checklist** shows raw paths ("/about/", "/rfp/#models") as link text (`d-rfp.png`). Use page names instead.
8. **Who-we-serve role cards**: the "services listed" mini-meters (pink and blue dashes with "4 of 4") are about 6px tall and too small to read (`d-who-we-serve.png`). Replace them with plain text counts, or drop them.
9. **Mega-menu descriptions** run 4–5 lines each (`d-state-mega-open.png`). Trim them to one line, about 60 characters, as indegene.com does.
10. **Mobile footer** is about 1,500px of links (`m-*.png` bottoms). Collapse the columns into `<details>` accordions below 48em.
11. **Mobile drawer**: the logo sits on a white chip inside a dark drawer (`m-state-menu-open.png`). Use the reversed (white) logo instead. Otherwise the drawer is clean: 44px+ targets, descriptions, and a pinned CTA.
12. **Consent banner** (`d-state-consent-banner.png`) is well placed and on-brand. It does not cover the CTAs. No change needed.
13. **Hover and focus**: focus rings are visible on the nav and logo (`d-state-focus-nav.png`). Card hover changes only the border (`d-state-card-hover.png`), with no lift. Indegene uses `translateY(-2px)` plus a shadow at 0.28s. Add that to `.svc-card:hover, .case-card:hover`.
14. **EventOps headline** says "go live at stage 08", but the hero chip says "Stage 07" and the locator highlights 07–08. Align the copy (`d-eventops.png`).
15. **Outcomes page** has no closing CTA band, unlike every other page (`d-outcomes.png`). Add the standard `.cta-band`.

---

## What is working (keep)
- **Hero system:** one gradient, a breadcrumb, a kicker, an Outfit 300 H1, a lede and two pill CTAs, consistent across all 22 pages. The service-page "panel" variant (what-we-do, about, RFP "At a glance") is the strongest hero treatment and should replace the image slot wherever photography is not ready.
- **Blueprint notation** is consistent (one stroke weight, one label style, real SVG text), legible at 1440, and correctly swapped for lists on mobile.
- **Forms:** pill inputs, clear labels, a 2000-character counter, an error summary that links to fields, and a privacy line next to submit.
- **No horizontal overflow** at 390 on any page (the only flagged element was the off-screen honeypot `.hp`). No console errors.
