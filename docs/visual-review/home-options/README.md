# Home page: critique and three variations

**Status:** proposal for owner approval. Nothing on the site has been changed.
**Scope:** the home page (`/`, `src/templates/pages-home.mjs`). The inner pages, the header and the footer are out of scope.
**Inputs:**
- the live preview at `:4190` (read only), captured at 1440 and 390 px
- indegene.com's home ([../indegene/home-d-full.png](../indegene/home-d-full.png)) and [02-indegene.md](../02-indegene.md) §3–4
- the approved inner-page language: [hero-a-log.md](../../visual-rollout/hero-a-log.md) (Light ledger), the one-family type rule in `v5-hero.css`, the diagram kit and [20-pare-back-rules.md](../../visual-rollout/20-pare-back-rules.md)

**Binding constraints carried into every variation:**
- The statement "Every campaign, every event, run well." stays, word for word, with its light/bold weight contrast.
- The What we do panels ("One team runs the whole operation.") are drawn exactly as they render today.
- Outfit only, h2 400, h3 500. No charts. Magenta only for the human approval. Gradient only on numbers, release gates, the thin rule and the statement's last words.
- No 01/02/03 section labels.
- Nothing taken from indegene.com's body: no dotted wave, video, photography, nav or copy lines.
- All copy and figures are live: they come from `content/*.json` and the current home template. Nothing is invented and no client is named.

**Files**
- `index.html`, `home-options.css`, `kit.css`: a static mockup of the three variations. Each is shown as a full home page at desktop width and in a 390 px phone frame. It opens over `file://`, and the font, logo and hero poster are local copies. The layout responds to each frame's width through container queries, so the phone frame shows the real phone layout.
- `shots/`: `v1-1440.png`, `v1-390.png`, and the same for `v2` and `v3`.
- `current/`: the live home and four inner pages at 1440 (`-d`) and 390 (`-m`). Each has a full-page shot and a first-viewport shot (`-top`).
- `scripts/`:
  - `shoot-current.mjs` captures the preview.
  - `build-mockup.mjs` writes `index.html` from `content/*.json`. It draws How it runs with the live kit (`src/templates/bp.mjs`) and copies the kit's type roles into `kit.css`.
  - `shoot-options.mjs` captures the mockup and checks for horizontal scroll, console errors and failed requests. All are clean.

---

## 1. The current home, against the new language

The current home: [desktop](current/home-d.png) (7,133 px tall) and [phone](current/home-m.png) (10,633 px tall). It has a hero and eight sections.

| # | Section | What works | What is out of step with the inner pages |
|---|---|---|---|
| 1 | **Video hero**, navy, statement over the stock data-grid loop | The approved statement and its light/bold contrast. One loud gesture, as indegene.com has. | Since the Light ledger rollout, this is the only dark banner on the site. On phones the video is dropped, which leaves a flat navy block (`home-m-top.png`). |
| 2 | **What's changing**: four shifts in an accordion, numbered 01–04 | Short and honest copy. | The numbering, which was dropped elsewhere today. It is a centred single column, while the inner pages put the heading left and the list right ("Why teams bring us in"). As the first thing after the hero, a trends lesson reads as "educational". |
| 3 | **What we do panels** | The owner's favourite. They carry the indegene.com theme. | Nothing. Keep them. |
| 4 | **Why teams choose us**: four icon cards, proof as underlined links | Each claim is tied to a case. | The proof is buried in link text ("3,335 incremental scripts…"), not shown as a number. The icons add little. It does not match the proof cards on the service pages. |
| 5 | **How it runs**: a second dark band, with the kit drawing, three 30 px statement lines, a platform line, a trademark note and two actions | The kit drawing itself. | It is the heaviest band on the page, and the one that reads most like a diagram lesson. It is a second dark band before the closing CTA band, and the kit is shown on midnight, whereas every inner page shows it on white. |
| 6 | **EventOps**: one heading, one line, one link | — | A thin orphan. EventOps is already the second card in panel 01. |
| 7 | **Proof**: one 1.9x card | A real headline figure. | The same result is already a panel card ("1.9x incremental ROI in urology"). A single card is a different proof pattern from the aligned cards inside. |
| 8 | **CTA band** | Matches the inner pages. | — |

**In short:** the hero and the panels are right. The sections around them are three different visual systems: an accordion lesson, icon cards and a dark diagram band. They also show three kinds of numbering (01–04 shifts, 01–04 panels, G1–G3 gates). indegene.com's home runs about seven calm modules with one cinematic moment ([home-d-full.png](../indegene/home-d-full.png)). Ours runs nine, with two dark moments in the middle and the CTA band at the end.

---

## 2. The variations

Mockup heights include the header and footer. The current home is 7,133 px on desktop and 10,633 px on phones.

| | Variation | Hero | Sections after the hero | Desktop / phone height |
|---|---|---|---|---|
| 1 | **Refined current** | current video, kept | 5 | 5,052 / 8,575 px |
| 2 | **Light enterprise** | Light ledger | 3 | 3,400 / 6,269 px |
| 3 | **Statement and proof** | typographic night, with a proof strip | 3 | 3,993 / 6,668 px |

### Variation 1: Refined current (keeps the current hero)
Shots: [v1-1440](shots/v1-1440.png), [v1-390](shots/v1-390.png)

**Structure**
1. **Hero:** unchanged. The video, statement, lede and both buttons. The mockup shows the poster frame.
2. **What's changing:** the same four shifts, with no 01–04 labels. Inner-page split: the heading on the left, the accordion on the right.
3. **What we do:** the panels, unchanged, on mist.
4. **Why teams choose us:** "Four differences, each shown in a published case." Four aligned cards, each holding:
   - the big number (3,335 · $23M · 25% · 25+) and its label
   - a hairline
   - the difference name (h3 500) and its one line
   - the case as a link

   The icons are dropped.
5. **How it runs:** moved to a light mist band.
   - The same kit drawing on a white card, as on the service pages, with white nodes, gradient gates and a magenta approval.
   - The two other lines, the platforms and the trademark note sit in three hairline columns.
   - One button and the team link.
6. **CTA band:** unchanged.

EventOps and the single 1.9x card are dropped. Both are cards in the panels already (panel 01 "Events, run and followed up", panel 02 "1.9x incremental ROI in urology"), and EventOps stays in the nav and footer.

**Rationale:** keep everything the owner has approved and change only what is out of step. This leaves one dark moment (the hero) plus the closing band, the same pattern as indegene.com and our inner pages.

**Pros**
- Lowest risk. The hero, panels, copy and CTA are untouched.
- The page is 29% shorter on desktop and 19% shorter on phones.
- It uses the proof card pattern of the service pages, so the site reads as one system.
- The kit is shown the way it appears everywhere else.

**Cons**
- Still the longest of the three.
- The hero stays the site's only dark banner, and the phone hero is still flat navy.
- "What's changing" is still a trends section near the top. If the owner wants it shorter still, drop it: that gives four sections, close to indegene.com's rhythm.

**Effort: small, about 1 to 1.5 days.**
- `pages-home.mjs`: remove two sections and the shift numbers, and rebuild the why cards.
- `homeRun()` in `drawings.mjs`: `dark: false`, with its light frame. The mobile drawing already exists.
- A small `v5-home.css`.
- `tests/qa.mjs` keeps working, because the `hero_expert` CTA is untouched.
- The panel code and `offer-scroll-e2e` are not touched.

### Variation 2: Light enterprise
Shots: [v2-1440](shots/v2-1440.png), [v2-390](shots/v2-390.png)

**Structure**
1. **Hero, Light ledger:**
   - The pale wash and the kicker.
   - The statement as a large light Outfit title: 76 px on desktop, 46 px on phones. It is ink, with "every event," in muted grey and "run well." in the light-ground gradient.
   - The lede, then the blue pill and an outline button.
   - On the right, the "At a glance" ledger: **What it runs** "Eight services · nine lifecycle stages · three phases" (the About ledger), **Programs** "19 published, each with measured outcomes" (the RFP ledger) and **Parent company** "Indegene, 20 of 20 trusted by top 20 global pharma companies". Phones show the first two rows.
   - The hairline and the 96 px gradient segment close the banner.
2. **What we do:** the panels, unchanged.
3. **Proof:** the same four aligned big-number cards, without the body line, plus "All case studies".
4. **CTA band.**

**Rationale:** the calmest, most "enterprise" reading. The home becomes the first page of the inner-page system: whitespace, one family and very little on the page.

**Pros**
- Shortest page: 52% shorter on desktop, 41% on phones.
- No video to load or maintain, which helps the first viewport, the data cost on phones and accessibility (no pause control).
- One pattern from home to inner pages.

**Cons**
- The home loses its one cinematic moment. It looks like an inner page with bigger type, and next to indegene.com's video home it is the plainer sibling.
- How it runs, the shifts and the governance message drop off the home. They remain on How we work, AI and the service pages.
- Ledger values are counts, not results. Some readers will find them dry.

**Effort: medium, about 2 days.**
- A new home hero built from the existing `heroLedger()` and `v5-hero.css`.
- Remove the video wiring (`hero__media`, the `data-hero-video` code in `ui.js` and the media files from the build).
- Rebuild the proof cards and remove three sections.
- Re-run the LCP and axe checks.

### Variation 3: Statement and proof
Shots: [v3-1440](shots/v3-1440.png), [v3-390](shots/v3-390.png)

**Structure**
1. **Hero, typographic, on the night ground:**
   - A still hero with no video, image or motif. It uses the existing `--grad-hero`.
   - The statement at its largest (100 px on desktop, 52 px on phones), with the lede and both buttons stacked under it on the left.
   - At its foot, a hairline **proof strip** of four reported results in gradient numerals, each with its label and its case: 1.9x incremental ROI · $23M incremental revenue in 10 months · 3,335 incremental scripts (NBRx) against a holdout control · 25+ markets supported.
   - The note "Reported results from published programs. Clients are not named for confidentiality."
   - The strip is 4 across on desktop and 2 × 2 on phones.
2. **What we do:** the panels, on white.
3. **How it runs:** the light kit strip, as in variation 1.
4. **CTA band.**

**Rationale:** the claim and the evidence arrive together. "Run well." is answered by four numbers before the visitor scrolls. That keeps a single strong, premium first moment, like indegene.com's, but built from our own material (type and results) instead of footage.

**Pros**
- The most distinctive and confident of the three.
- Proof sits in the first viewport on desktop, with the numbers visible above the fold at 1440 × 900.
- No stock video. That avoids the "data-grid stock" look and the video cost.
- It keeps the operating story (How it runs) on the home.

**Cons**
- The hero is 950 px tall on desktop, so the strip's captions sit just below the fold.
- Gradient numerals on navy need a contrast check at small sizes. The labels are white or `#C3CDE0`, which is fine.
- It drops the approved video and the "Why teams choose us" differences, which remain on the service pages and the case pages.
- It still makes the home the one dark banner on the site, by design.

**Effort: medium, about 2 to 2.5 days.**
- The new hero and strip markup and CSS.
- Remove the video wiring, as in variation 2.
- The light `homeRun()`, as in variation 1.
- Choose the four strip figures (each needs its verify flag carried over, as `proof-feature` does today).
- The axe and contrast pass.

---

## 3. Notes that apply to all three
- **The panels' 01–04 tiles are kept.** They are part of the owner-protected component (`offer.mjs`, `v4-offer.css`) and they echo indegene.com's "What We Offer". Today's numbering decision is about section labels. If the owner wants the tiles gone too, that is a one-line change in `offer.mjs`, but it touches the protected files, so it needs the owner's explicit go-ahead.
- **The gate codes G1–G3** inside the kit drawing are diagram labels, as on the service pages, not section numbers. They stay.
- **The proof figures** are the ones the home already shows: the `whyOmmo` proofs and the featured 1.9x. Every figure is a case headline with its anonymised case title. Live builds must keep each figure's `verify` flag.
- **The header and footer** in the mockup are simplified stand-ins for the live ones.

---

## 4. Recommendation

> **Recommended: Variation 1, "Refined current".**
>
> - It keeps the two things the owner has already approved, the hero statement over the video and the What we do panels.
> - It fixes everything that made the home feel "educational":
>   - no numbering
>   - no second dark band
>   - proof as big numbers in aligned cards
>   - the kit shown light, as on every inner page
> - It cuts the page by about a third, and it is the smallest build (about 1 to 1.5 days) with no risk to the protected panel code.
>
> If the owner later wants to drop the stock video, **Variation 3** is the natural next step. Its typographic hero and proof strip can replace the V1 hero on its own, with the V1 sections kept below it (drop the V1 why cards then, as the strip carries the proof). I would not choose Variation 2 for the home: it is the calmest, but it gives up the home's one distinctive moment and makes it read like an inner page.
