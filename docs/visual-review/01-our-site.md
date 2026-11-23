# Visual review 01: our site as it stands

Reviewer: visual and brand design · Date: 23 Nov 2026 · Scope: review only, no code, content or data changed.
Source: local build at http://127.0.0.1:4173, captured with headless Chrome at 1440 × 900 (`--d--`) and 390 × 844 (`--m--`). Scripts: `scripts/shoot-ours.mjs`, `scripts/shoot-extras.mjs`. Raw counts: `ours/inventory.json`.

File naming: `ours/<page>--<d|m>--full.png` is the full page; `--fig1` is the drawing; `--fold` is the first screen with the cookie banner hidden; `--frameN` is a viewport frame of a scroll-driven section. The full-page shots show the cookie banner part-way down and a large empty band on Home and What we do. That band is the sticky scroll track of the offer accordion: it is a capture artefact, not a layout bug (see `ours/home-offer--d--frame2.png` for the real state).

---

## 0. Top findings

1. **The diagrams look primitive because the spec told them to.** `docs/blueprint/02-visual-language.md` bans gradients, shadows, glows, 3D, icons inside drawings, logos and magenta in graphics. It also allows only three line weights and one drawing per page. `blueprint.css` then strips the icon tiles and card accent bars on top of that. Every node in seven of the eight drawings is the same `box()`: a white rectangle, `rx=1`, with a 1.5 px slate stroke. What the owner is reacting to is the "minimal, no AI slop" brief applied too hard, not a rendering bug.

   ![](ours/svc-media--d--fig1.png)

2. **There is almost no imagery on the site.** Across the 18 pages, the only raster image or video in page content is the home hero video, and that is desktop only. There are 0 photographs, 0 illustrations and 0 people. The 14 photographs in `docs/IMAGE-BRIEF.md` (IMG-02 to IMG-15) were never produced, so the offer accordion reserves a strip for a photo that never arrives (`ours/home-offer--d--frame2.png`).

   ![](ours/home-offer--d--frame2.png)

3. **On a phone, the "What we do" pages have no visuals at all.** Every drawing is hidden below 64em (`blueprint.css`: `.bp__draw { display: none }`) and replaced by a numbered list (`ours/svc-campaign-operations--m--fig1.png`). On mobile, every page except How we work is text, cards and two gradients.

   ![](ours/svc-campaign-operations--m--fig1.png)

4. **There is one strong visual: the How we work assembly** (`ours/how-we-work-assembly--d--frame3.png`). It is dark, axonometric, colour-coded by phase and scroll-driven, which proves the system can produce richness. The other seven drawings use none of that vocabulary.

   ![](ours/how-we-work-assembly--d--frame3.png)

5. **The diagrams carry almost none of the brand.** They use slate `#3D4A63`, flow blue `#004E9D` and cyan-700 `#007FA3`. Brand cyan `#00C0F3` appears only in the dark assembly. Brand blue `#0047AB` appears only on buttons. Magenta `#ED0677` is banned from graphics. Without the caption, a diagram could belong to anyone.
6. **The light drawings never move.** No call in `drawings.mjs` passes `draw`, so the draw-on motion grammar in `blueprint.css` never runs on any service, EventOps or AI drawing.
7. **The home hero video undercuts the brief.** It is generic stock "fintech dashboard" footage, with glowing floating UI and fake axis numbers (`src/assets/media/hero-poster.webp`). That is exactly what `IMAGE-BRIEF.md` forbids ("floating UI, light trails… invented numbers"), and nothing in it says life sciences.

   ![](ours/home--d--fold.png)


---

## 1. Screenshot index

| Page | Desktop | Mobile | Drawing |
|---|---|---|---|
| Home | `ours/home--d--full.png`, `ours/home--d--fold.png`, `ours/home-offer--d--frame1..4.png` | `ours/home--m--full.png`, `ours/home--m--fold.png` | none (hero video) |
| What we do | `ours/wwd--d--full.png`, `ours/wwd-offer--d--frame1..4.png` | `ours/wwd--m--full.png` | none |
| Campaign Operations | `ours/svc-campaign-operations--d--full.png` | `ours/svc-campaign-operations--m--full.png` | `ours/svc-campaign-operations--d--fig1.png` (Release gates) · mobile text equivalent `ours/svc-campaign-operations--m--fig1.png` |
| Omnichannel Strategy & Orchestration | `ours/svc-strategy-orchestration--d--full.png` | `…--m--full.png` | `ours/svc-strategy-orchestration--d--fig1.png` (Three ways we measure) |
| Omnichannel Activation | `ours/svc-activation--d--full.png` | `…--m--full.png` | `ours/svc-activation--d--fig1.png` (Each response decides the next touch) |
| Media Planning & Operations | `ours/svc-media--d--full.png` | `…--m--full.png` | `ours/svc-media--d--fig1.png` (Media planning and operations) |
| Marketing Operations | `ours/svc-marketing-operations--d--full.png` | `…--m--full.png` | `ours/svc-marketing-operations--d--fig1.png` (System context) |
| Lifecycle Optimization | `ours/svc-lifecycle--d--full.png` | `ours/svc-lifecycle--m--full.png` | none |
| AI Search Optimization | `ours/svc-ai-search--d--full.png` | `ours/svc-ai-search--m--full.png` | none |
| How we work | `ours/how-we-work--d--full.png`, `ours/how-we-work-assembly--d--frame1..6.png` | `ours/how-we-work--m--full.png`, `ours/how-we-work-assembly--m--frame1..3.png` | `ours/how-we-work--d--fig1.png` (campaign assembly) |
| EventOps | `ours/eventops--d--full.png` | `ours/eventops--m--full.png` | `ours/eventops--d--fig1.png` |
| AI & Cortex | `ours/ai--d--full.png` | `ours/ai--m--full.png` | `ours/ai--d--fig1.png` (AI layers) |
| Who we serve | `ours/who-we-serve--d--full.png` | `ours/who-we-serve--m--full.png` | none |
| Pharmaceuticals | `ours/industry-pharma--d--full.png` | `ours/industry-pharma--m--full.png` | none |
| Case studies | `ours/case-studies--d--full.png` | `ours/case-studies--m--full.png` | none |
| Case: Cardiovascular digital-first | `ours/case-cardio--d--full.png` | `ours/case-cardio--m--full.png` | none |
| About | `ours/about--d--full.png` | `ours/about--m--full.png` | none |
| Trust | `ours/trust--d--full.png` | `ours/trust--m--full.png` | none |
| Icon set (all 53) | `ours/icon-set--sheet.png` | | |

---

## 2. Inventory of the visual language

### 2.1 What it is made of

![](ours/icon-set--sheet.png)

| Element | Where it comes from | Where it appears | Notes |
|---|---|---|---|
| **Line drawings ("Technical Blueprint")** | `src/templates/drawings.mjs` (7 functions) built on `src/templates/bp.mjs` (primitives: `box`, `gate`, `hold`, `span`, `zone`, `tie`, `path`). Styling in `src/assets/css/blueprint.css` | 5 service pages, EventOps, AI. At most one per page | Server-rendered SVG, viewBox 1216 wide, rendered at ~1090 px on a 1440 screen. Hidden below 1024 px |
| **Exploded campaign assembly** | `workflow()` in `components.mjs` + `.xp` CSS, scroll-driven via CSS (`v3.css`) | How we work only | Axonometric, dark ground, phase tints (plan blue, build cyan, run magenta-pink) |
| **Icons** | `ICONS` in `src/templates/components.mjs`: 53 line icons, 24 px grid, 1.5 px stroke, round caps (`ours/icon-set--sheet.png`) | Cards, check lists, card headers | Clean and consistent but generic (Lucide/Feather register). `blueprint.css` strips their tiles: "Bare line icons: no filled tiles". At 26 px in blue-600 they read as bullet points, not as visuals |
| **Stat treatments** | `stat()`, `proof-feature`, case cards | Case studies, case pages, About, service proof blocks, Home proof | Large numerals in Outfit, blue or white, with a 1 px × 32 px rule under the value. The `.stat__value::after` bar was reduced to a hairline. This is the strongest recurring device the site has |
| **Cards** | `.card` (white, 1 px border, soft radius) | Every page | `.card::before { content: none !important }` removed the accent bars. Cards are visually identical everywhere: service, role, pressure, proof |
| **Gradients** | `tokens.css`: `--grad-hero` (navy 140°), `--grad-text-light` (cyan to magenta text), `--grad-signature` | Every hero, every CTA band, the last word of each H2 | The only use of the brand cyan-to-magenta pairing is a gradient on single words in headlines. Heroes are all the same navy panel with no image |
| **Video** | `src/assets/media/hero*.mp4/webm` + `hero-poster.webp` | Home hero, desktop only (poster `<source media="(min-width: 64em)">`) | Stock data-dashboard footage, see finding 7 |
| **Photographs / illustrations** | none | none | `IMAGE_SLOTS` / `renderFrame()` exist in `components.mjs` as placeholders. No page renders them and `content/offer.json` sets no `image` |
| **Charts** | none real | Channel-effectiveness "stack" inside the measurement drawing is the only chart-like form | Labelled "illustrative" |
| **Textures / patterns** | 8/64 px grid (dark assembly only), 45° hatch pattern defined but unused on screen | How we work | |
| **Partner logos** | `src/assets/img/partners/*.svg` (Adobe, Cvent, Infobip, Jira, Microsoft, Salesforce, SpotMe) | Not on any public page (`logoWall()` is unused). Platforms appear as grey "Salesforce · Adobe · …" text lines | |

### 2.2 Imagery assets that exist

- `src/assets/img/`: `logo.webp`, `logo-on-dark.webp`, `logo-square.png`, `favicon.png`, `og-default.png`, plus `partners/` with 7 logo files (not used publicly).
- `src/assets/media/`: `hero.mp4`, `hero.webm`, `hero-1080.mp4`, `hero-1080.webm` (about 2–4 MB each), `hero-poster.webp`.
- `src/assets/fonts/`: Outfit and Nunito Sans variable fonts.
- `archive/v2/img-brand/brand/*.webp`: the earlier 3D renders, rejected by the owner as "old".
- **Specified but not produced:** 14 documentary photographs, IMG-02 to IMG-15 (`docs/IMAGE-BRIEF.md`, `docs/IMAGE-SPECS.md`).

### 2.3 Per page type

| Page type | Drawings | Icons | Photo / video | Stats | Cards | Gradients |
|---|---|---|---|---|---|---|
| Home | 0 | 10 | 1 video (desktop) | 1 big proof number | 4 | hero, H2 words, CTA |
| Hub (What we do, Who we serve) | 0 | 16–18 | 0 | small in proof cards | 5–8 | hero, CTA |
| Service page (7) | 1 on five pages, 0 on Lifecycle and AI Search | 16–28 (mostly check marks) | 0 | 2–4 in proof block | 0–4 | hero, CTA |
| How we work | 1 rich (dark assembly) | 19 | 0 | 0 | 5 | hero, CTA |
| EventOps, AI | 1 each | 9–21 | 0 | 2 (EventOps) | 3–5 | hero, CTA |
| Industry | 0 | 12 | 0 | in proof cards | 10 | hero, CTA |
| Case index / case | 0 | 3–6 | 0 | 19 headline numbers / 3-up strip | 19 / 3 | hero, CTA |
| About / Trust | 0 | 19 | 0 | 4-up strip (About) | 0 | hero, CTA |

Counts are visible elements inside `<main>` at 1440 px (`ours/inventory.json`). At 390 px, **every count of drawings, images and video is 0**.

---

## 3. Why the diagrams read as primitive

### 3.1 Causes common to all seven light drawings

| Dimension | What we do now | Why it reads as primitive |
|---|---|---|
| **Node vocabulary** | One primitive, `box()`: a white rect, `rx=1`, 1.5 px slate stroke, bold title and grey sub-line. The only variants are "dashed" and an almost invisible `#F4F7FB` "client" tint | Every step, system, channel, team and output looks the same, so nothing tells the eye what kind of thing each node is. This is Visio/Lucidchart default output |
| **Line weight** | 1 / 1.5 / 2 px, `non-scaling-stroke`. The figure renders at about 0.9× (1090 px for a 1216 viewBox) | Strokes stay hairline while 16 px bold type sits inside them, so the type outweighs the drawing. The 1 px grey "bus" lines (`--bp-sec #7A87A1`) look unfinished (`ours/svc-activation--d--fig1.png`, left) |
| **Colour** | Structure in slate, flow in `#004E9D`, AI in `#007FA3`, checkpoint squares in ink. White fills. Brand cyan, brand blue and magenta absent | It reads as monochrome. The phase colours (plan / build / run) already exist in `blueprint.css` (`--ph-plan`, `--ph-build`, `--ph-run`) and on How we work, but are not used in any light drawing, so the colour coding across pages breaks |
| **Labelling** | Labels are sentences ("Changes go back through build and the same gates", "Against rules your brand approved"), 14–16 px, wrapped by a character-count heuristic | The drawings are text in boxes. Roughly 60–120 words sit inside each SVG, so the drawing repeats the copy instead of compressing it. The wrap heuristic gives ragged 3-line sub-labels in narrow boxes ("Optimize", "Rep-call units") |
| **Hierarchy and scale** | Every node is about the same size. The key concept is often the smallest mark: the gate diamonds are 30 px with 12 px codes, and the human checkpoints are 10 px squares | The idea the practice sells (controlled release, human approval) is visually the quietest thing on the canvas |
| **Composition** | Left-to-right chains or three columns. Rigid but not balanced: empty lower-left corners, orphan notes, edges cut off at the canvas boundary | Large dead areas and flush edges make the drawings look dropped in, not designed for the space |
| **Depth** | Flat, no fills, no layers, no shadow, no planes (banned by spec §0) | Nothing separates foreground from background, ownership zones or lanes. The dark assembly shows how much a little depth adds |
| **Motion** | None. The draw-on system exists (`.bp-armed`, `data-bp-draw`) but no light drawing opts in | Static diagrams on a site where the hero video and the How we work assembly both move |
| **Iconography** | No icons inside drawings, although the 53-icon set has `send`, `globe`, `app`, `megaphone`, `monitor`, `users`, `shield` and more | Channels (email, web, SMS, paid, events) are typed out instead of shown |
| **Brand consistency** | No logos (rule), no brand colour, no signature gradient, no Indegene mark | The drawings don't feel like the rest of the brand (logo, CTA bands, gradient headline words) |
| **Mobile** | Hidden below 1024 px, replaced by a numbered list | On phones, the five service pages that have a drawing show no visual at all |

### 3.2 Diagram by diagram

**D-06 Release gates, Campaign Operations** (`ours/svc-campaign-operations--d--fig1.png`)

![](ours/svc-campaign-operations--d--fig1.png)
- Meaning: high. Intake → build → three gates → release approval → four outlets → optimize, with a return loop. It is a real process.
- Primitive because:
  - The three gates are the point of the page, yet they are 30 px diamonds on a hairline, smaller than the "Intake" box.
  - The four outlets are a stacked list of identical boxes on a bracket bus, with no channel icons.
  - "Optimize" is squeezed into 110 px with a 3-line wrapped sub-label.
  - The left half below the flow is empty.
  - There is no colour shift between build (stage 06) and go-live (stage 07), although the phase tints exist.
- Decoration vs meaning: almost no decoration. The meaning is buried by equal weighting.

**D-07 Three ways we measure, Omnichannel Strategy & Orchestration** (`ours/svc-strategy-orchestration--d--fig1.png`)

![](ours/svc-strategy-orchestration--d--fig1.png)
- Meaning: medium. It shows three instruments, but each one is drawn as boxes and arrows, although each is naturally a chart.
- Primitive because:
  - "Test versus control" draws two boxes and a dimension tick. It is the one concept every marketer pictures as two diverging lines, with lift as the gap between them.
  - "DRE" is four boxes → box → box.
  - "Channel effectiveness" is a stack of unfilled white rectangles with a disclaimer.
  - The three panels are divided by dashed rules, like a slide with three text columns.
- Opportunity: three small, branded chart illustrations (lift curve, conversion to rep-call units, contribution bar), clearly marked illustrative.

**D-12 Each response decides the next touch, Omnichannel Activation** (`ours/svc-activation--d--fig1.png`)

![](ours/svc-activation--d--fig1.png)
- Meaning: high, and the densest diagram. It shows the digital lane, the field lane and the safety exit.
- Primitive because:
  - The lanes are only text labels ("Digital", "Your field team") separated by a faint dashed line. There is no lane fill.
  - The three inputs join on a 1 px grey bus.
  - The pharmacovigilance exit, a critical compliance path, is drawn as a dashed box, and dashed means "out of scope" in this notation. It reads as optional.
  - The lower-left is empty apart from the orphan note "Any channel can receive one."
- Fix direction: two tinted swim-lanes, channel icons on the inputs, and a solid, distinct safety exit.

**D-13 Media planning and operations, Media Planning & Operations** (`ours/svc-media--d--fig1.png`)

![](ours/svc-media--d--fig1.png)
- Meaning: low to medium. Plan → Buy → Traffic → Optimize is four equal boxes in a row with a return loop, the most generic diagram on the site.
- Primitive because:
  - It uses none of media's own visual language: flighting over time, pacing against budget, channel mix.
  - The hold square floats on the Buy → Traffic arrow with its label below the arrow, away from the square.
  - The programmatic, EHR, search, social and endemic channels are listed as text.
- Fix direction: a flight-plan or Gantt strip with channel rows and a pacing line, or at least channel chips with icons.

**D-08 System context: who owns what, Marketing Operations** (`ours/svc-marketing-operations--d--fig1.png`)

![](ours/svc-marketing-operations--d--fig1.png)
- Meaning: high. Ownership is the message.
- Primitive, plus visible craft defects:
  - "SpotMe" is clipped at the right canvas edge.
  - "Engagement data / from channels and events" collides with the vertical connector.
  - "Consent check before audience build" runs across the Client-owned zone border.
  - The tall "Marketing automation" box is empty.
  - Ownership is signalled by a `#F4F7FB` vs `#FFFFFF` tint (near zero contrast), which is the weakest possible cue for the drawing's main point.
  - No platform marks are allowed, so "Salesforce, Adobe" are grey sub-lines.
- Fix direction: three strongly tinted ownership planes (Indegene / client / third party), stronger connectors, and platform logos outside the drawing where trademark policy allows.

**D-11 Event operations: before, during, after, EventOps** (`ours/eventops--d--fig1.png`)

![](ours/eventops--d--fig1.png)
- Meaning: low as a diagram. The top half is three rectangles holding bulleted lists, a table drawn in SVG. The bottom half is five equal boxes in a chain plus a loop.
- Primitive because:
  - Nothing is visualised: no timeline, no event moment, no audience funnel, no field hand-off moment.
  - The text inside the SVG wraps unevenly and duplicates the cards above it.
- Fix direction: a horizontal timeline centred on the event day, with before / during / after phases, touchpoint icons and a funnel (invited → registered → attended → followed up → field).

**D-09 Where AI works, and where people decide, AI & Cortex** (`ours/ai--d--fig1.png`)

![](ours/ai--d--fig1.png)
- Meaning: high, and the best light diagram conceptually: a stage × layer matrix with a checkpoint rail.
- Primitive because:
  - Each AI rail is a 1050 px white bar holding two or three small labels, so about 70% of the rail is empty.
  - The ties are 1 px dashed `#007FA3`, barely visible.
  - People-led stage 01 differs from the others only by a thinner stroke.
  - The checkpoint squares are 10 px.
  - The Cortex layer, the brand's AI story, has no presence: no cyan glow, no fill, no Cortex mark.
- Fix direction: filled cyan layer bands, lit nodes where AI applies, checkpoint markers at icon scale, and this diagram as a candidate for the dark ground.

**D-01/D-03 Campaign assembly, How we work** (`ours/how-we-work--d--fig1.png`, `ours/how-we-work-assembly--d--frame1..6.png`)

![](ours/how-we-work--d--fig1.png)
- Meaning: high, with real richness: axonometric parts, phase colour, Cortex rail, platform base plate, scroll-driven assembly.
- Weaknesses:
  - The parts fill only about a third of the frame height at mid-scroll (`frame3`), leaving a large empty grid.
  - The stage-08 leader runs through the "Field" label.
  - It is the only drawing in this register, so it looks like it belongs to a different site from the service pages.
  - Mobile gets the list only (`ours/how-we-work-assembly--m--frame1.png`).
- This is the reference for where the other seven should go.

---

## 4. Visual density, page by page

Score: 0 = text only, 5 = rich (imagery, illustration and data visual each doing a job). "D" is desktop, "M" is mobile.

| Page | D | M | What carries it now | Missing visual and the job it should do |
|---|---|---|---|---|
| Home | 2 | 1 | Desktop hero video; 4 cards; one big proof number | **Hero:** life-sciences-specific imagery or a branded motion graphic of the campaign assembly (job: say who we are in 3 seconds; the stock dashboard says "fintech"). **Shifts section:** a small illustration per shift. **What we do:** photography in the reserved strip. **EventOps band:** an event image. **Proof:** a mini chart behind 1.9x |
| What we do | 1.5 | 1 | Offer accordion, cards | A visual map of the four groups and eight services along the nine stages (job: show scope at a glance); service icons at real scale |
| Campaign Operations | 2 | 1 | Release-gates drawing | Upgraded gates diagram with channel icons; photo of a build/QA desk (IMG-04); a mobile version of the drawing |
| Strategy & Orchestration | 2 | 1 | Measurement drawing | Real illustrative charts (lift curve, contribution); a segmentation / journey illustration (job: make "whitespace HCPs" tangible) |
| Omnichannel Activation | 2 | 1 | Response drawing | Swim-lane diagram with channel icons; a field-team photo (IMG-05) |
| Media Planning & Operations | 2 | 1 | Four-box flow | Flight plan / pacing visual (job: prove media competence in media's own language); channel chips |
| Marketing Operations | 2 | 1 | System context drawing (with defects) | Ownership diagram with tinted planes and platform marks; an engineering photo (IMG-06) |
| Lifecycle Optimization | 1 | 1 | Three step cards, proof numbers | A brand-lifecycle curve (launch → maturity → LOE) showing where the program bends the decline (job: explain "second curve", which is literally the page icon) |
| AI Search Optimization | 0.5 | 0.5 | Text, check list | Illustration of an AI assistant answer citing approved content vs a wrong answer (job: make a new, abstract service concrete) |
| How we work | 4 | 1.5 | Dark scroll-driven assembly, team cards | Mobile version of the assembly; team photography (IMG-15) |
| EventOps | 2 | 1 | Event table-diagram, 4 format cards with small icons | Event photography (IMG-08, IMG-09); timeline/funnel diagram; proof chart |
| AI & Cortex | 2.5 | 1 | AI-layer drawing, scenario steps | Cortex brand visual (layer graphic on dark); a specialist-reviewing-AI photo (IMG-10); illustrated scenarios |
| Who we serve | 1 | 1 | Cards with tiny icons | An image per industry (IMG-11 to IMG-14) (job: recognition, "this is my world") |
| Pharmaceuticals (industry) | 1 | 1 | 4 numbered pressure cards, proof cards | Industry hero image; a visual of the four pressures (for example a field-vs-digital coverage chart) |
| Case studies | 1.5 | 1 | 19 cards led by large numbers | Therapy-area colour or illustration per card; a results overview chart (the "$176.2M" strip is crying out to be visual) |
| Case: Cardiovascular | 1.5 | 1 | 3-up stat strip, numbered steps, green impact rows | A before/after or trend chart for the headline result; an approach diagram reusing the blueprint kit; a therapy-area visual |
| About | 1.5 | 1 | Parent/practice card, 4-up stat strip, award row | People and office photography; a global footprint map (5,500+ people, 80+ markets, named offices); award badges |
| Trust | 0.5 | 0.5 | Certification strip, check lists | Certification badges (ISO, CMMI), a simple data-flow / governance diagram (job: reassure procurement visually) |

Typical text-only service page (desktop) and the same page family on mobile:

![](ours/svc-lifecycle--d--full.png) ![](ours/svc-activation--m--full.png)

Pattern: on desktop, no page passes 2.5 except How we work. On mobile, every page except How we work scores 1 or below. Every hero on the site is the same navy gradient panel with text (`ours/*--d--fold.png`), so pages are hard to tell apart at a glance.

---

## 5. What this means for the next step (direction, not a spec)

1. **Re-open the visual-language decisions in `02-visual-language.md` §0** with the owner, specifically: "no fills, gradients, shadows", "magenta never in graphics", "no icons inside drawings", "one drawing per page" and "drawings hidden on mobile". These five rules alone produce the primitive look.
2. **Give the kit node types**: step, system, channel (with icon), team, checkpoint and output, each with its own fill and shape. Use the existing phase tints everywhere, and use brand cyan and blue as fills, not only as strokes.
3. **Turn measurement and media drawings into charts**, clearly marked illustrative.
4. **Produce imagery.** The photo brief exists and the layouts already reserve slots for it. Replace the stock hero video.
5. **Design mobile versions** of the drawings (vertical, simplified) instead of falling back to lists.
6. **Fix the craft defects** in the System context drawing: the clip, the label collisions and the label crossing the zone border.
