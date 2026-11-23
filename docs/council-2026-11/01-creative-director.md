# 01 · Creative Director review (Nov 2026)

**Reviewer lens:** visual identity, premium feel, consistency across pages, diagram quality, type, colour discipline, rhythm, and the "sibling, not clone" relationship with indegene.com.
**Build:** preview on :4190 (commit 1805348). I captured 19 pages at 1440 px (full pages, cut into chunks) and the key pages at 390 px, all with reduced motion and the cookie banner dismissed (Reject on :4190 only). I took close-ups of the How we work assembly and the AI scenarios.
**Evidence:** `docs/council-2026-11/shots-creative-director/`
- `<page>--1440.png` / `<page>--390.png`: full pages. These were taken before the banner was dismissed, so the banner covers part of them.
- `chunks/<page>-<width>-<n>.png`: readable slices with the banner dismissed. These are the ones cited below.
- `zoom-*.png`: close-ups.
- Scripts are in `docs/council-2026-11/scripts/cd-*.mjs`.

## 1. Score and verdict

**Score: 6.5 / 10. Verdict: SHIP WITH FIXES.**

The new kit is very good where it was applied: the four service diagrams, EventOps, AI, the proof module and the case charts. But it was applied to only about half the site. The two pages the owner asked about are the two that are least in sync. How we work still uses the previous visual language. The homepage has no diagram at all, and its one new element (the proof chart) has a layout fault. None of this breaks trust or the law, so nothing here blocks the release. It is a visible "two sites stitched together" seam, though, and a premium buyer moving from Campaign Operations to How we work will notice it.

## 2. In sync?

**Short answer: no. Service pages and cases are in sync, How we work is not, and the homepage is only partly in sync.**

### How we work: out of sync (the biggest gap)
Evidence: `chunks/hww-1440-0.png`, `zoom-hww-assembly.png`, `chunks/hww-390-0.png`

The campaign assembly is the legacy blueprint drawing (`motion.mjs`). The diagram log says it was deliberately left untouched. Side by side with the service diagrams it uses a different vocabulary:

| Element | Kit v2 (service, EventOps, AI pages) | How we work assembly |
|---|---|---|
| Human approval | 52 px magenta checkpoint with a person icon | 10 px **white square** inside a box |
| Run / measure phase | violet `#6B3FB0`, so magenta stays exclusive | **pink/magenta** boxes and a "Run & measure" label in magenta |
| Release gates | gradient diamonds G1–G3 | none |
| Nodes | typed: step, system plate, channel card with icon, team, output | identical isometric boxes with no icons |
| Ground | white card on mist | dark navy stage |
| Mobile | a designed vertical drawing | **the drawing is hidden** and replaced by a numbered text list. The proposal targeted 3.5 here and promised "no falling back to lists" |

So the page every service diagram links to ("See the full lifecycle") speaks a different visual language from the page you arrive from. Its caption even explains "Squares mark human approvals", while every other page uses magenta checkpoints. The lower half of the page (team cards with v2 icon tiles, governance cards) is in sync. Only the centrepiece is not.

### Home: partly in sync
Evidence: `chunks/home-1440-0.png`, `-1.png`, `-2.png`

- **In sync:** the proof module (gradient 1.9x, channel chips, gradient border) and the v2 icon tiles in "Why teams choose us".
- **Missing:** there is no kit diagram anywhere on the homepage. "How it runs / Always on, with every release approved" is a navy band of three large sentences and a logo strip. It is the obvious place for a compact release-gate strip (G1–G3 plus the magenta approval), and that drawing already exists.
- **Faulty:** the "Reach and engagement" chart card beside the proof card is stretched to the card's height, with about 60% empty white space above two bars. The proof-squad log says the bars were centred, but they render bottom-aligned.
- The "What we do" accordion has a large empty area in the open panel (about 40% of its height) and borrows Indegene's home pattern (see section 3, Major 4).

### Service pages: in sync with the kit, but not with each other
- **Full kit diagram:** Campaign Operations, Omnichannel Activation, Media Planning & Operations and Marketing Operations (`chunks/svc-*-1440-0.png`). These are excellent, and so is the phone version of the Campaign Operations drawing (`chunks/svc-campaign-390-0.png`).
- **Kit chart cards, but "How it runs" is three plain numbered cards:** Strategy & Orchestration and Lifecycle Optimization.
- **No visual at all:** AI Search Optimization (`chunks/svc-aiso-1440-0.png`). The proposal's target was "an AI answer citing approved content versus a wrong answer".

So the seven service pages show three levels of visual richness under the same section name.

### Cases, EventOps, AI: in sync
The proof module and real-data charts on case pages are well executed, and the results-overview chart on the hub is the best data visual on the site. EventOps and AI use the kit diagram properly. The only slip is the AI page's scenario cards (see Major 3).

### Who we serve, industry pages, About, Trust: not reached by the rollout
- No industry illustration and no pressures visual on the industry pages (`chunks/pharma-1440-0.png`).
- No footprint map on About.
- No governance or data-flow diagram on Trust (`chunks/trust-1440-0.png`). Trust is still a text wall, while it is the page procurement reads most closely.

These were all targets in the proposal (section 4). This may be a phasing choice rather than a defect, but it adds to the sense of an uneven site.

## 3. Top findings

### Blockers
None.

### Major

**M1. The How we work assembly is in the old visual language and has no mobile drawing.**
- **Page:** /how-we-work/
- **Evidence:** `zoom-hww-assembly.png`, `chunks/hww-1440-0.png`, `chunks/hww-390-0.png`
- **Fix:**
  - Rebuild the assembly with kit v2. Replace the white squares with magenta `check()` nodes at stages 03, 06 and 08. Add gradient gates in the 04–06 band. Retint Run & measure from pink to violet. Give the nine nodes typed icons.
  - Keep the dark ground if you want this to stay the one "loud gesture" page. The kit works on dark as well; its colour roles are what matter.
  - Add a designed vertical phone version, as on Campaign Operations.
  - Update the caption: "Magenta marks human approvals."

**M2. Magenta is used outside approvals.**
Kit v2 was built specifically so that magenta stays exclusive (the run phase was moved to violet), and the rest of the site undoes that. Where it appears:
- the How we work Run & measure phase (`zoom-hww-assembly.png`)
- the magenta arrows on every offer card on home and What we do (`v4-offer.css:56`, `.offer-card__arrow` stroke uses `--magenta-600`) and the magenta-pink border on the "Case study" offer card (`chunks/home-1440-0.png`)
- the large pink-magenta area fills in the illustrative lift and lifecycle charts (`chunks/svc-strategy-1440-0.png`, `chunks/svc-lifecycle-1440-0.png`)
- the magenta "Practice" frame in the About hero (a hero, so an owner decision; note only)

**Fix:** set offer arrows and the case-card border to blue-600. Fill the chart areas with a cyan → blue tint (gain = flow). Keep the gradient for numerals, gates and the 1.5 px proof border only. After that, any magenta a visitor sees means "a person approves here".

**M3. One page uses two different human-checkpoint symbols.**
- **Page:** /ai/
- **Evidence:** `zoom-ai-scenario.png` against `chunks/ai-1440-0.png`
- **Problem:** the layer diagram uses magenta person-icon checkpoints. Directly below it, the scenario cards mark "Human checkpoint" with a **black square**. Under the kit's colour meanings, that is the symbol for nothing.
- **Fix:** render `.scn__steps li.is-check` with the kit checkpoint glyph: a 22 px magenta rounded tile with a person icon, replacing the square. `pages-services.css:45` defines a magenta diamond, but something overrides it, so check which later sheet wins.

**M4. "What we do" accordion: Indegene clone pattern and dead space.**
- **Pages:** home and /what-we-do/
- **Evidence:** `chunks/home-1440-0.png`, `chunks/wwd-1440-0.png`
- **Problem 1:** vertical blue pillars with rotated labels and a gradient "01" tile are Indegene's home "What We Offer" module almost exactly (`docs/visual-review/02-indegene.md` §2.3: "Gradient numbered tiles (01, 02…) and vertical blue accordion pillars").
- **Problem 2:** the open panel is about 40% empty.
- **Problem 3:** the proposal's What we do target ("visual map: four groups × eight services along the nine stages") was not delivered.
- **Fix:** replace the accordion on What we do with the stage map: a nine-stage axis with each service drawn as a bar across the stages it covers, tinted by group. That is ours, not Indegene's. On home, use a 2×2 grid of group cards with v2 icons, or a compact version of the same map.

**M5. Gradient on the last word of every heading.**
- **Pages:** site-wide, for example "operations.", "case.", "approved.", "ends.", "gates", "it", "us", "program".
- **Evidence:** any chunk, for example `chunks/home-1440-1.png`, `chunks/svc-campaign-1440-1.png`
- **Problem:** the approved proposal says explicitly that the gradient goes on numbers, gates, active paths and proof borders, "**not on the last word of every heading, which is Indegene's habit**." It appears about 8 to 10 times per page. That makes the site read like an indegene.com sub-page, and it weakens the gradient numerals, which are the real proof device. On short headings it lands on filler words ("shows **it**", "work with **us**").
- **Fix:** drop `.grad-text` from section headings. Keep it on at most one display word per page, or on none. Let the gradient live in numerals, gates and proof borders.

**M6. Home proof chart card is mostly empty.**
- **Page:** home (the same pattern appears on the urology case)
- **Evidence:** `chunks/home-1440-1.png` (bottom), `chunks/case-urology-1440-0.png`
- **Problem:** two bars sit at the bottom or middle of a tall card with a large white void.
- **Fix:** let the chart card size to its content (`align-self: start`) and centre it against the proof card. Or add the case's third figure, "1.2 TRx per DRE", as a stat row so the card earns its height.

**M7. Duplicate charts on Strategy & Orchestration and Media Planning.**
- **Pages:** /what-we-do/omnichannel-strategy-orchestration/ and /what-we-do/media-planning-operations/
- **Evidence:** `chunks/svc-strategy-1440-0.png` with `-1.png`, `chunks/svc-media-1440-0.png`
- **Problem:** each page draws the same idea twice in two styles, because the two squads each drew it. Strategy has a test-versus-control lift chart in the "Lift, measured against control" band (magenta fill) and again in the measurement diagram (cyan line). Media has flighting and pacing mini-charts inside the diagram, then the full flight-and-pacing chart below.
- **Fix:** Strategy: remove the separate "The idea" lift band, because the measurement diagram already carries it, and use the space for the missing "How it runs" diagram. Media: remove the mini-charts from the kit drawing and keep the larger chart.

**M8. Service pages are uneven in richness.**
- **Pages:** AI Search Optimization (no visual) and Lifecycle Optimization ("How it runs" is three text cards)
- **Evidence:** `chunks/svc-aiso-1440-0.png`, `chunks/svc-lifecycle-1440-0.png`
- **Fix:** AI Search Optimization: the planned "AI answer: cited approved source versus outdated answer" illustration, as two answer cards with a magenta review checkpoint on the correction route. Lifecycle Optimization: a three-step kit strip (Target → Run with field → Measure against control) with the return loop. Also remove the empty double hairline under the AI Search Optimization step cards, where the empty "Platforms and IP" row collapsed.

### Minor

| # | Page | Evidence | Issue | Fix |
|---|---|---|---|---|
| m1 | EventOps, Media Planning | `chunks/eventops-1440-1.png`, `chunks/svc-media-1440-1.png` | The proof card is half-width with an empty or one-tile right column | When there are no related tiles, run the proof card full width with its stats in a row, or pair it with the case chart |
| m2 | EventOps proof, case hub | `chunks/eventops-1440-1.png` | A "Not stated" therapy chip inside the premium proof module | Hide the chip when the value is "Not stated" |
| m3 | Site-wide | `chunks/pharma-1440-0.png`, `chunks/wws-1440-0.png`, `chunks/cases-1440-0.png` | Four numeral treatments: gradient (proof), cyan-blue (tiles), navy (role cards), blue (pressures 01–04) | Two rules: gradient for result figures, ink for index numbers |
| m4 | Case pages | `chunks/case-rls-1440-0.png` | The mint-green impact rows bring in a colour that is outside the palette | Use a mist fill with a cyan check |
| m5 | How we work | `zoom-hww-assembly.png` | The stage 08 connector runs through the "Go live" box | Route it around the box, or fix as part of M1 |
| m6 | Kit diagrams at 1440 | `chunks/svc-activation-1440-0.png`, `chunks/svc-mops-1440-0.png` | Sub-labels render at about 9–10 px effective size in the 1100 px frame, below a comfortable reading size | Set a 12 px minimum for `.k-s`, or let figures run wider than the text column (about 1200 px) |
| m7 | About | `chunks/about-1440-0.png` | "Independent ratings of Indegene" repeats the award strip directly above it | Merge them into one list |

## 4. What is genuinely strong
- **Kit v2 diagrams** (Campaign Operations, Activation, Marketing Operations, Media, EventOps, AI): clear typed nodes, real hierarchy, and colour that means something. They are clearly ours and not Indegene's, which is what "sibling, not clone" asked for. The **phone versions** are properly designed (`chunks/svc-campaign-390-0.png`).
- **The proof module and case charts** are evidence presented with craft: honest captions, bars to scale and an "Illustrative" badge where the data is not real. The **hub results overview** is the best data visual on the site.
- **The type pairing, the 16/24 px radii and the soft shadows** are applied consistently. The craft layer reads as premium.
- **The illustrative charts** follow the "no numbers on axes" rule. That restraint builds trust.
