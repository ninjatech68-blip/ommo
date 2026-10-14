# 04 · Blueprint motion grammar

Planning document. No production code here: the only code is pseudo-code and timeline tables.
Scope: every graphic and every piece of motion on the Omnichannel Campaign Operations site, restyled as a "Technical Blueprint" (engineering drawing) system.

What it builds on:

- `src/assets/js/explode.js`: GSAP 3.13 + ScrollTrigger, a pinned and scrubbed "One campaign, taken apart" sequence. Pinned for `+=240%`, scrub 0.6, runs only at `min-width: 64em`, `min-height: 640px` and `prefers-reduced-motion: no-preference`.
- `src/templates/motion.mjs`: `heroRing()` (an SVG ring with a CSS orbit that loops every 20 s) and `explode()` (HTML cards, phase brackets, AI and platform rails, and a loop line drawn with `pathLength="1"`).
- `src/assets/css/v3.css`: ring keyframes, `.xp` styles.
- The CSP in `docs/nginx-snippet.conf` is `style-src 'self'` with no `'unsafe-inline'`, so markup must not carry inline `style=""` attributes.
- `docs/V3-NOTES.md`: the owner wants a calm, minimal site with no overselling, and has said "no grid textures". This matters for the blueprint grid; see section 1.6.

---

## 0. Summary of recommendations

| Topic | Recommendation |
|---|---|
| Where motion goes | **Home only** gets GSAP: a hero that draws once (CSS only, under 1.6 s) and one pinned flagship drawing. Up to two secondary pages get small, one-time draw-ons on enter (CSS + IntersectionObserver, about 1 KB, no GSAP). Every other figure is a static drawing. |
| Pinned sequences | **One on the whole site**, on the homepage. No pinning below 64em wide or 640px tall. |
| Hero | Replace the looping orbit (it runs past 5 s, has no pause control and fails WCAG 2.2.2) with a plan-view drawing that **draws once and then stays still**. Static under reduced motion. |
| Flagship | Turn the card explode into an **axonometric exploded assembly**: 10 stage slabs in 3 sub-assemblies, the Cortex and platform plates exploded beneath, numbered balloons tied to a real HTML parts list, an A–A section cut through MLR review, and the loop return line. |
| Library | **Keep GSAP 3.13 + ScrollTrigger** for the flagship only. **Do not add DrawSVG or MotionPath**: `pathLength="1"` plus `strokeDashoffset` covers every primitive, and nothing travels along a path. Treat CSS scroll-driven animations as optional progressive enhancement only (see section 6). |
| Grid | The construction grid lives only inside the drawing frame. It is faint while the drawing is built and **fades to zero in the final frame**, the way construction lines are erased from a finished drawing. This respects the owner's earlier "no grid textures" ask. The owner needs to confirm this. |
| Truthfulness | Dimension lines show **spans and ranges** (for example "Stages 01–03"), never invented quantities. The section cut uses **only checkpoints confirmed by the practice** (content dependency, see section 4a). No fake drawing numbers or pseudo-technical jargon in title blocks. |

---

## 1. Principles

### 1.1 Motion explains structure

Every movement must answer one of four questions, in this order. Anything that answers none of them is cut.

| Verb | Question it answers | Drawing idiom |
|---|---|---|
| **Assemble** | What is the whole? | The object drawn as one closed outline |
| **Explode** | What is it made of, and in what order? | Parts translated along axonometric axes, never rotated or scaled |
| **Annotate** | What is each part called? | Balloons, leaders, dimension spans, parts list |
| **Section** | What happens inside a part? | A cutting-plane line, then a hatched section view |

Rules:

- **No decoration.** No floating particles, glows, parallax, gradient sweeps, idle loops, cursor followers, or 3D tilt on hover.
- **The end frame contains everything.** Every label, line and link in any frame is also present in the final frame. Intermediate frames only *remove* things, which then build up again. Nothing exists only mid-animation.
- **Parts move along axes only.** Explode is a pure translate along the iso X, Y or Z axis. No rotation, no scale, no spring overshoot. Mechanical drawings don't wobble.
- **Text never moves.** Labels fade in place (opacity only, no y-offset, no typewriter effect, no letter stagger, no scramble).
- **One thing at a time.** At most two concurrent tweens in any beat: one line drawing and one label fading.

### 1.2 Draw order (applies to every drawing, pinned or timed)

1. **Frame and title block.** These are already present, static, and never animate.
2. **Construction grid.** Fades in.
3. **Datums and centre lines.** Axis lines, chain lines.
4. **Object lines.** Visible edges, thick weight.
5. **Hidden lines.** Dashed internal edges, revealed by a mask.
6. **Annotations.** Leaders, dimension lines, cutting-plane lines, balloons.
7. **Labels.** Text fades in only after its leader or dimension has finished.
8. **State highlight.** Shows the active part and its parts-list row.
9. **Erase construction.** The grid fades to 0 at the end.

### 1.3 Durations (timed motion)

| Token | Value | Use |
|---|---|---|
| `--bp-t-xs` | 0.15 s | State highlight in or out, hover |
| `--bp-t-s` | 0.25 s | Label fade, balloon appear |
| `--bp-t-m` | 0.4 s | Leader draw, dimension extend, grid fade |
| `--bp-t-l` | 0.7 s | Object outline draw (per path group), section wipe |
| `--bp-t-xl` | 0.9 s | Longest single tween allowed |
| Sequence cap | **1.6 s** | Total length of any timed (non-scrubbed) drawing, start to finish |

### 1.4 Easings (GSAP names, with CSS equivalents for CSS-only primitives)

| Motion | GSAP ease | CSS `cubic-bezier` | Why |
|---|---|---|---|
| Line draw-on (timed) | `power2.inOut` | `(0.65, 0, 0.35, 1)` | Even, pen-like start and stop |
| Line draw-on (scrubbed) | `none` | `linear` | Scroll is the pen. An ease on top of scrub feels laggy. |
| Explode translate (scrubbed) | `power2.inOut` | n/a | Parts ease out of and into position like a mechanism |
| Leader / dimension extend | `power2.out` | `(0.33, 1, 0.68, 1)` | Shoots out and settles |
| Label / grid fade | `sine.out` | `(0.61, 1, 0.88, 1)` | Soft and fast. Never a bounce. |
| Section clip wipe | `power1.inOut` | `(0.45, 0, 0.55, 1)` | Steady cut |
| State highlight | `power1.out` | `(0.5, 1, 0.89, 1)` | Instant-feeling |

Banned: `back.*`, `elastic.*`, `bounce.*`, `expo.*`, and any spring.

### 1.5 Stagger

- Follow **reading and assembly order (01 → 10)**, never `from: 'center'` or random order. The current `explode.js` uses `from: 'center'`; change it.
- Timed: `each: 0.04–0.06 s`. **Total stagger spread ≤ 0.5 s**, whatever the item count (use `amount: 0.5` once there are more than 8 items).
- Scrubbed: express stagger as a share of the beat, so the last item finishes by 85% of the beat and the remaining 15% is a mini-hold.
- Groups stagger by phase first (Plan, Build & deploy, Run & measure), then by part inside the phase, with a 0.08 s gap between groups.

### 1.6 Scrub or timed

| Situation | Mode |
|---|---|
| Large assembly with more than 4 beats (homepage flagship only) | **Scrubbed** (`scrub: 0.5`), pinned, user-controlled, reversible |
| Hero | **Timed, once**, on load, CSS only |
| Secondary figures | **Timed, once**, on enter (IntersectionObserver `threshold: 0.35`). Does not reverse or replay. |
| Hover / focus | **Timed** state highlight only |

Holds in scrubbed sequences (share of total scroll):

- **Opening hold 6%**: the assembled object reads as one thing.
- **Between beats 3–4%**: each beat's labels sit fully legible before the next beat starts.
- **Closing hold 10%**: the final frame is complete before unpinning.
- Timed pieces never loop. They hold their end frame indefinitely.

The grid and the owner's "no grid textures" ask: the grid sits only inside the drawing's frame, never behind page sections. It peaks at a low contrast (stroke at 8–10% of the line colour), fades in during construction and fades to 0 before the closing hold. The finished picture therefore has no grid. If the owner rejects even this, drop the grid primitive entirely. The grammar still works with datums only.

### 1.7 Line weights (for the motion to work, weights must be distinct)

| Line type | Stroke | Dash |
|---|---|---|
| Object (visible edge) | 1.5 px | solid |
| Thin (leader, dimension, extension) | 1 px | solid |
| Hidden | 1 px | `4 3` |
| Centre / cutting plane | 1 px, cutting-plane ends 2 px | `10 3 2 3` |
| Construction grid | 1 px, 8–10% alpha | solid |
| Section hatch | 0.75 px at 45°, 6 px pitch | solid (an SVG `<pattern>`) |

Labels: minimum 13 px at 1280 wide. Use Nunito Sans for labels and Outfit for titles (the existing brand pair). No monospace or "technical" fonts: Space Mono was removed in v3 for good reason.

---

## 2. Primitives

All primitives share four rules:

- **The markup holds the final state.** Hidden initial states are applied only by the script or by the CSS class that the script adds (`.bp-armed`). Without JS, CSS or motion, every drawing shows complete.
- **CSP.** No `style=""` in templates. SVG presentation attributes (`pathLength`, `stroke-dasharray`, `transform`, `clip-path="url(#id)"`) are attributes, not inline styles, and are allowed. GSAP writes through the CSSOM (`el.style.x`) or the SVG `transform` attribute, and both are allowed under `style-src 'self'`. Don't use `setAttribute('style', …)` or `cssText` (blocked).
- **Reduced motion.** Show the static final frame. No crossfade substitutes.
- **Animated properties are limited to** `transform`, `opacity`, `stroke-dashoffset`, and `clip-path` (on small areas only). Never animate width, height, top/left, `d`, or filter.

### P1 · Line draw-on

| | |
|---|---|
| Technique | `pathLength="1"` on the path, then `stroke-dasharray: 1 1`, then `stroke-dashoffset` from 1 to 0. Works on `<path>`, `<line>`, `<polyline>`, `<rect>` and `<circle>`. |
| Timed | CSS transition or keyframes, `--bp-t-l`, `power2.inOut` equivalent |
| Scrubbed | GSAP `fromTo(path, {strokeDashoffset: 1}, {strokeDashoffset: 0, ease: 'none'})` |
| Direction | Draws from the datum outward. For closed shapes, start at the top-left vertex and go clockwise (set by path start point at build time). |
| Gotchas | Don't combine with `vector-effect: non-scaling-stroke` (some engines compute dashes in screen units and break the `pathLength` normalisation). **Hidden (dashed) lines can't use this technique**, because their dash array is already taken. Reveal them with P1b. |
| P1b: dashed-line reveal | Put the dashed path inside a `<mask>` whose child is a solid copy drawn with P1. Or, for straight runs, use a `clip-path: inset()` wipe along the line direction. |
| Reduced motion | Dash offset 0, no transition |
| Engine | CSS (timed) or GSAP (scrubbed) |

### P2 · Construction grid fade

| | |
|---|---|
| Technique | **One** `<path>` holding every grid segment (a single `d` string, generated at build), or an SVG `<pattern>` fill on one `<rect>`. Never hundreds of `<line>` nodes. |
| Motion | `opacity` 0 → 1 (peak alpha baked into stroke colour), `--bp-t-m`, `sine.out`. Fades to 0 at the end of the flagship. |
| Reduced motion | Not rendered (final frame has no grid) |
| Engine | CSS or GSAP. Opacity only, so it composites cheaply. |

### P3 · Explode along axonometric axes

| | |
|---|---|
| Projection | Isometric, 30°. Unit vectors in SVG screen space: **X = (0.866, 0.5)**, **Y = (−0.866, 0.5)**, **Z = (0, −1)**. |
| Technique | Each part is a `<g>` drawn at its **exploded** (final) position. GSAP tweens it **from** its assembled offset: `from(part, { x: −d·0.866, y: −d·0.5 })`, where `d` is the part's distance along X, worked out at build time and emitted as `data-ex="…"`. No layout reads at runtime. |
| Order | Sub-assemblies separate first, then parts within each. Plates separate along −Z (downward). |
| Gaps | Equal explode gap between all parts (one value, for example 18 user units) so spacing reads as order, not emphasis. |
| Ease | `power2.inOut` (scrubbed) |
| Never | Rotation, scale, opacity pop on parts. A part is visible the whole time; it only moves. |
| Text | Labels are **flat screen-space text**, not skewed to the iso plane. Skewed text is hard to read and unkind to screen magnifiers. |
| Reduced motion | Parts at their exploded positions (the markup state) |
| Engine | GSAP (scrubbed) |

### P4 · Section cut reveal

| | |
|---|---|
| Step 1 | The cutting-plane line (chain line, thick arrowed ends, letters "A") draws across the part with P1. |
| Step 2 | The section view "Section A–A" appears in its own detail frame through a `clip-path: inset(0 100% 0 0)` → `inset(0 0 0 0)` wipe, travelling in the viewing direction shown by the arrows. `--bp-t-l`, `power1.inOut`. |
| Step 3 | Hatching is static inside the clip (no animated hatch). Labels inside the section fade with P5 rules. |
| CSP | `clip-path` set by GSAP (CSSOM) or by a CSS class. An `inset()` value needs no `<clipPath>` element. |
| Reduced motion | Section view fully visible |
| Engine | GSAP (scrubbed) or CSS class toggle (timed) |

### P5 · Callout pop (balloon + leader + label)

| | |
|---|---|
| Sequence | Dot or arrowhead at the part appears (opacity, `--bp-t-xs`). The leader draws from the part to the balloon with P1 (`--bp-t-m`, `power2.out`). The balloon circle appears, the number fades in, then the label fades in (`--bp-t-s`, `sine.out`, starting at 90% of the leader). |
| Leaders | Straight, or one bend at 0°, 30° or 60°. Never curved. Leaders never cross each other or an object line (resolved at layout time). |
| Label | Real text. In HTML it stays selectable. In SVG it is `<text>`, and its accessible equivalent is the parts list. |
| Reduced motion | Everything visible |
| Engine | CSS (timed) or GSAP (scrubbed) |

### P6 · Dimension line extend

| | |
|---|---|
| Anatomy | Two extension lines, then a dimension line with arrowheads, then the value text. |
| Sequence | Extension lines draw (P1, `--bp-t-xs`). The dimension line scales from its **centre** (`scaleX: 0 → 1`, `transform-origin: center`, `--bp-t-m`, `power2.out`). Arrowheads are separate markers that fade in at the end. The value text fades in. |
| Truthfulness | **Values are spans or ranges taken from content** ("Plan · Stages 01–03", "Pre-event · 6–8 weeks" *only if sourced*). Never decorative numbers. Never invented measurements. |
| Reduced motion | Static |
| Engine | CSS or GSAP |

### P7 · Scan / measurement tick

| | |
|---|---|
| Use | Only where something is genuinely *measured or checked*: the MLR approval checkpoint, or the measurement stage. Optional and used sparingly (at most once per drawing). |
| Motion | A 1 px hairline crosses the target once (`x` translate, `--bp-t-xl`, `ease: none`). Each tick mark it passes switches from thin to object weight (P8). The hairline fades out. **Plays once and never loops.** |
| Reduced motion | No hairline. Ticks shown in their final state. |
| Engine | CSS or GSAP |

### P8 · State highlight

| | |
|---|---|
| Use | Shows the active part during the pinned sequence, hover or focus on a parts-list row, and the matching part in the drawing. |
| Visual | Stroke goes from line colour to accent (`--blue-600`), and stroke width from 1.5 to 2 px. The parts-list row gets the same accent on its number. **No fills, glows or shadows.** |
| Motion | Colour/weight change, `--bp-t-xs`, `power1.out`. In CSS a class toggle is enough (`.is-on`, as `setStep()` already does). |
| Reduced motion | Same change, applied instantly (it is information, not decoration) |
| Engine | CSS class, toggled by GSAP `onUpdate` or a hover/focus listener |

### Primitive engine matrix

| Primitive | CSS-only possible | Used with GSAP in flagship | Reduced-motion frame |
|---|---|---|---|
| P1 draw-on | yes | yes | drawn |
| P1b dashed reveal | yes (mask + P1) | yes | drawn |
| P2 grid | yes | yes | absent |
| P3 explode | no (needs scrub) | yes | exploded |
| P4 section | yes (class) | yes | visible |
| P5 callout | yes | yes | visible |
| P6 dimension | yes | yes | visible |
| P7 scan | yes | optional | final ticks |
| P8 highlight | yes | via class | final active state = none, or last |

---

## 3. Motion budget and placement

### 3.1 Pages

| Page | Motion | Engine | Notes |
|---|---|---|---|
| **Home: hero** | Plan-view loop drawing that **draws once** on load (≤ 1.6 s) | CSS only | See 4b. No JS dependency. |
| **Home: "One campaign, taken apart"** | **The one pinned, scrubbed sequence** on the site | GSAP + ScrollTrigger | See 4a |
| How we work | Static final frame of the same assembly, used as the page's map, plus optional on-enter A–A section (4c-1) | CSS + IO | Don't repeat the pin. The vendor README mentions this page, but today only home declares `motion: true`; keep it that way. |
| EventOps | Optional timeline draw-on (4c-2) | CSS + IO | |
| AI & Cortex | Static plate drawing (taken from the flagship's Cortex plate) | none | |
| Service, industry, cases, insights | Static blueprint figures where a figure earns its place | none | |
| Contact, Trust Center, legal | No motion and no decorative drawings | none | |

Rules:

- **At most one pinned sequence per page, and one on the whole site.**
- At most **two** on-enter drawings per page, each ≤ 1.6 s.
- No auto-playing motion longer than 5 s anywhere. No loops anywhere.
- Motion never delays content: headings and body text are never hidden waiting for an animation.

### 3.2 Desktop vs mobile

| Breakpoint | Flagship | Hero | Secondary |
|---|---|---|---|
| ≥ 64em wide **and** ≥ 640px tall, motion OK | Pinned, scrubbed axonometric | Draw once | On-enter draw |
| < 64em or < 640px tall | **No pin, no axonometric.** A vertical *orthographic elevation*: three phase stacks of slabs top to bottom, each stack drawing on enter (P1 + P5, ≤ 1.2 s), Cortex and platform plates as two bands, and the section A–A detail as a static figure. The parts list sits inline under each phase. | Hidden below 40em (as now). 40–64em: draw once. | On-enter draw, simplified (no grid) |
| Reduced motion (any size) | Static final frame of the matching layout | Static | Static |
| No JS | Static final frame (desktop or mobile layout via CSS) | CSS draw still runs (it is CSS) unless reduced motion | Static |

The 640px height gate keeps 1280×720 inside the pinned experience (the viewport inner height there is roughly 650–720px). That is the tightest case, so the storyboard is laid out for it.

### 3.3 Performance budget

| Item | Budget |
|---|---|
| GSAP core + ScrollTrigger | ≈ 45 KB gz (existing). **Home only.** |
| Flagship script (replacing `explode.js`) | ≤ 5 KB gz |
| Secondary draw-on script (`bp-draw.js`: IO adds `.is-drawn`) | ≤ 1 KB gz, loaded `defer` only on pages that use it |
| Motion JS on any non-home page | ≤ 1 KB gz |
| Flagship SVG | ≤ 400 elements, ≤ 25 KB uncompressed. Grid = 1 element. Hatch = 1 `<pattern>`. |
| Scrub frame cost | < 8 ms scripting+paint per frame at 4× CPU throttle (Chrome DevTools) |
| CLS caused by motion | 0 (pin spacer is set before first paint by reserving the section height in CSS) |
| Long tasks from motion | none > 50 ms on load |

Rendering rules:

- **No layout reads during scroll.** Explode offsets come from build-time `data-ex` attributes, not `getBoundingClientRect` (the current `toCore()` reads layout, though only on refresh). Read layout only in `ScrollTrigger.refresh`.
- **`will-change`**: set `will-change: transform` only on the ≤ 15 part groups, only while the trigger is active (`onToggle`), and remove it afterwards. Never set it on paths or text, and never globally in CSS.
- SVG groups use `transform` only. Avoid filters, `mix-blend-mode` and `backdrop-filter` in drawings.
- `ScrollTrigger.config({ ignoreMobileResize: true })`. Use `invalidateOnRefresh: true` (keep it), `anticipatePin: 1` (keep it), `fastScrollEnd: true`.
- IntersectionObserver for every on-enter piece: `threshold: 0.35`, `unobserve` after the first fire. No scroll listeners.

Battery and CPU:

- No infinite animations anywhere. Removing the hero orbit removes the only one.
- Nothing animates while off-screen. ScrollTrigger only runs inside its range, and IO pieces finish once.
- Optional: skip loading GSAP when `navigator.connection.saveData` is true, and show the static frame instead. Cheap win, low risk.

---

## 4. Storyboards

### 4a · Flagship: "One campaign, taken apart", the exploded campaign assembly

**Concept.** A single isometric drawing sheet. The campaign is drawn as one long block, *the assembly*. It separates into three sub-assemblies (phases) and ten slabs (stages). Two plates sit beneath: Indegene Cortex (AI) and Your platforms. The plates are exploded downward to show the stages sit *on* them. Numbered balloons link each slab to a real HTML parts list. A cutting plane through slab 05 opens a section view of MLR review. A return line from 10 to 01 closes the loop.

**Honesty notes.**

- It is a diagram of a process, drawn as an assembly. The title block says "Not to scale. Schematic."
- Slab sizes are equal, because stage length is not being claimed.
- AI marks appear only on stages where `stage.ai` is true in content. There is **no count text** (v3 removed "AI in 9 of 10 stages").
- **Content dependency:** the checkpoints in section A–A must come from the practice. The site currently defines MLR only as "Medical, legal and regulatory review of promotional content." Until confirmed checkpoints exist, section A–A shows only: *Submit → Medical / Legal / Regulatory review → Revise (return path, hidden line) → Approve → Release to Build & QA*. Content owners must confirm even these. If they can't be confirmed, drop beat 6 and keep the sequence at 5 beats.

**Sheet layout at ≥ 1280×720 (pinned viewport).**

```
┌ section head (kicker, H2, lede) - static, not pinned-animated ──────────────┐
├──────────────────── drawing frame (8 cols) ───────────┬── side (4 cols) ─────┤
│  [grid]                                               │ caption (step n/6)   │
│     ⟋ slabs 01–10 in iso, 3 sub-assemblies ⟋          │ PARTS LIST           │
│        balloons ①…⑩ with leaders                      │ 01 Brief       ›     │
│     ⟋ Cortex plate ⟋                                  │ 02 Audiences   ›     │
│     ⟋ Platforms plate ⟋                               │ …              (links)│
│                          ┌ Section A–A detail ┐       │ 10 Measure     ›     │
│                          └────────────────────┘       │                      │
│  return line 10→01                                    │                      │
│                                     ┌ title block ┐   │                      │
└─────────────────────────────────────┴─────────────┴───┴──────────────────────┘
```

- The **parts list is always visible and fully interactive from frame 0.** It is the accessible, linkable content (it replaces today's card links). Rows get P8 highlight as their part is called out. Rows show stage number, short name and AI tool (or "People-led"). The Cortex and platform rails become the last two rows, "A · Indegene Cortex" and "B · Your platforms", with their existing links.
- **Title block** (bottom right of the drawing, about 220×56): "One campaign, taken apart" · "Schematic, not to scale" · "Indegene · Omnichannel Campaign Operations". **No fake drawing numbers or revision letters.** The old core card's line "One brief. Ten stages to a measured result." moves here, so it survives into the final frame.
- **Legibility gate:** if the section A–A detail can't hold 13px labels at 1280×720 without overlapping the plates, remove beat 6 from the flagship and ship it as secondary piece 4c-1 on How we work.

**Pin settings:** `start: 'top top'`, `end: '+=220%'` (down from 240%), `scrub: 0.5`, pin `.xp__pin`. Captions keep the `setStep()` pattern with 6 steps:

1. One campaign
2. Ten stages, three phases
3. AI inside the work
4. On your platforms
5. MLR review, in section
6. Results feed the next plan

**Frame table** (p = ScrollTrigger progress):

| p | Beat | What changes | Primitive | Caption (step) |
|---|---|---|---|---|
| 0.00 | Pin | Frame, title block, parts list visible. Drawing area empty. | none | 01 One campaign |
| 0.00–0.05 | Grid | Construction grid fades to peak | P2 | 01 |
| 0.03–0.08 | Datums | Three short iso axis stubs (X, Y, Z) draw from the origin at bottom left | P1 | 01 |
| 0.06–0.16 | Assemble | Single block outline draws (visible edges, 1.5px), top face then front then side. Then 9 internal partitions appear as **hidden lines** (dashed): the parts are inside, not yet apart. | P1, P1b | 01 |
| 0.14–0.18 | Name it | One callout: leader + label "Your campaign: one brief to a measured result" | P5 | 01 |
| 0.18–0.24 | **Hold** | Assembled block, fully legible | none | 01 |
| 0.24–0.31 | Explode I | Callout fades. Block splits into 3 sub-assemblies along iso X (Plan / Build & deploy / Run & measure), equal gaps. | P3 | 02 Ten stages, three phases |
| 0.29–0.40 | Explode II | Slabs inside each sub-assembly separate along iso X, 01→10. Hidden partitions become visible edges (cross-fade dashed → solid on the same edge: the dashed copy fades out as the solid one draws). | P3, P1 | 02 |
| 0.38–0.46 | Annotate | Balloons ①–⑩ with leaders, 01→10, `amount` spread. Each balloon highlights its parts-list row as it lands (P8, transient; returns to rest after the next one). Phase dimension spans extend above each sub-assembly: "Plan · 01–03", "Build & deploy · 04–08", "Run & measure · 09–10". | P5, P6, P8 | 02 |
| 0.46–0.50 | **Hold** | Ten labelled parts, three spans | none | 02 |
| 0.50–0.58 | Cortex plate | Plate outline draws beneath the slabs, then translates down along −Z by one gap. Thin dashed **projection lines** drop from each AI-supported slab to the plate, with a small node at each landing. Plate callout: "A · Indegene Cortex: AI drafts and orchestrates; people approve each release." | P1, P3, P1b, P5 | 03 AI inside the work |
| 0.58–0.61 | **Hold** | | none | 03 |
| 0.61–0.68 | Platform plate | Second plate draws below Cortex, translates −Z. Callout "B · Your platforms" with names in the label: Salesforce · Adobe · Microsoft · Infobip · Cvent · ON24 · SpotMe | P1, P3, P5 | 04 On your platforms |
| 0.68–0.71 | **Hold** | | none | 04 |
| 0.71–0.76 | Cut | Cutting-plane line A–A draws across slab 05 (MLR review). Slab 05 gets P8 highlight. | P1, P8 | 05 MLR review, in section |
| 0.76–0.83 | Section | Detail frame "Section A–A" wipes open in the arrow direction. Inside: hatched slab profile; checkpoints along a datum line (confirmed list only); the revise path as a hidden line returning to Submit; Approve marked with a single P7 scan tick. | P4, P5, P7 | 05 |
| 0.83–0.86 | **Hold** | | none | 05 |
| 0.86–0.92 | Loop | Return line draws from slab 10 under the plates back to slab 01, with an arrowhead at 01. Label: "Stage 10 results feed the next brief." | P1, P5 | 06 Results feed the next plan |
| 0.90–0.94 | Erase | Grid fades to 0. P8 highlights clear. | P2 | 06 |
| 0.94–1.00 | **Closing hold** | Final frame = the static fallback frame, pixel for pixel | none | 06 |

**Sketch of the timeline structure (pseudo-code):**

```
mm.add(DESKTOP_MOTION_OK, () => {
  arm(root)                                   // adds .bp-armed → CSS hides draw-on paths (dashoffset 1)
  tl = timeline({ defaults:{ease:'none'}, scrollTrigger:{ trigger, pin, start:'top top', end:'+=220%',
        scrub:0.5, fastScrollEnd:true, invalidateOnRefresh:true,
        onUpdate: p => setStep(p), onToggle: s => willChange(parts, s.isActive) } })
  tl.addLabel('assemble', 0.06) … .addLabel('explode', 0.24) … .addLabel('loop', 0.86)
  // explode uses build-time vectors, never runtime layout reads
  tl.from(subAssemblies, { x: i => -ex(i)*0.866, y: i => -ex(i)*0.5, ease:'power2.inOut' }, 'explode')
  …
  return () => disarm(root)                   // matchMedia revert → static final frame
})
```

### 4b · Hero

**Should the hero animate at all?** Recommendation: **yes, but only once, briefly, with CSS, and nothing after.**

- The owner asked for "minimal". A drawing that draws itself once in 1.5 s and then sits still is minimal, and it introduces the blueprint grammar before the flagship.
- The current 20 s infinite orbit is the opposite: it is perpetual motion beside the H1, and it fails WCAG 2.2.2 because there is no pause control.
- If the owner wants the hero still, the same drawing shipped static is a fully valid result. The CSS keyframes simply aren't included.

**Drawing:** a *plan view* of the lifecycle. It is the same ring, redrawn as an engineering drawing:

- crossed centre lines (chain)
- datum circle (object line)
- ten station marks with small numbered balloons
- three phase spans as **dimension arcs** outside the circle, labelled Plan / Build & deploy / Run & measure
- centre label "Your campaign" / "brief to measured result"
- a tiny return arrowhead at station 01

No grid in the hero: it sits beside page copy, and that is where "no grid textures" applies. No orbit dot.

| t (ms) | What draws | Primitive | Ease |
|---|---|---|---|
| 0–200 | Nothing. Waits for H1 and LCP to settle (`animation-delay: 200ms`). | none | none |
| 200–450 | Centre lines draw outward from the centre | P1 | power2.out |
| 350–950 | Datum circle draws clockwise from 12 o'clock | P1 | power2.inOut |
| 800–1150 | Station marks + balloons 01→10 appear (40 ms stagger, opacity) | P5 (no leader) | sine.out |
| 1000–1400 | Three dimension arcs extend from their centres, arrowheads at the end | P6 | power2.out |
| 1250–1550 | Phase labels and centre label fade in | P5 label | sine.out |
| 1550+ | Static forever | none | none |

- Engine: CSS `@keyframes` with `animation-fill-mode: backwards`, inside `@media (prefers-reduced-motion: no-preference)`. Without the media query, everything is in its final state. No JS, so no flash and no dependency. Station delays use class-based nth rules, as v3.css does now.
- The H1, lede and buttons **never animate**.

### 4c · Secondary pieces (optional)

Pick **at most one** for the first build. 4c-1 is preferred if the legibility gate removes the section beat from the flagship. Otherwise 4c-2.

#### 4c-1 · MLR review loop, section view (OPTIONAL). How we work, stage 05 panel.

Timed, on enter, ≤ 1.4 s, CSS + IO. Uses only confirmed checkpoints (see the 4a content dependency).

| t (ms) | Change | Primitive |
|---|---|---|
| 0–300 | Section frame + "Section A–A · MLR review" title; datum line draws L→R | P1 |
| 250–700 | Checkpoint ticks along the datum, with label balloons (stagger 60 ms) | P5 |
| 650–1000 | Revise return path draws as a **hidden line** (dashed) from review back to submit, labelled "Revise and resubmit" | P1b, P5 |
| 950–1300 | Approve tick: a single scan pass (P7), then the "Release to Build & QA" leader | P7, P5 |
| 1300+ | Static | none |

Accessible equivalent: an ordered list of the same checkpoints, visible in the panel text.

#### 4c-2 · Event timeline: pre, during, post (OPTIONAL). EventOps page.

Timed, on enter, ≤ 1.5 s.

| t (ms) | Change | Primitive |
|---|---|---|
| 0–400 | Horizontal datum (time axis) draws L→R, with "Event day" centre mark | P1 |
| 300–800 | Three dimension spans extend: Pre-event, During, Post-event | P6 |
| 700–1200 | Callouts drop to activity groups (registration and invites; venue, virtual platform and live support; follow-up, content on demand, reporting). Real service content only. | P5 |
| 1200–1500 | Labels settle. No duration numbers unless sourced. | P5 label |

#### 4c-3 · Measurement: test vs control (OPTIONAL, LOW PRIORITY)

Build this only if a real, approved case figure exists. Without real data, it becomes a schematic that implies results we can't show, which breaks the no-overselling rule. **Recommend: don't build now.**

---

## 5. Accessibility

| Requirement | Plan |
|---|---|
| `prefers-reduced-motion: reduce` | No GSAP timeline is created (`matchMedia` gate). No CSS keyframes. Every drawing renders its final frame. The hero is static. |
| WCAG 2.2.2 Pause, Stop, Hide | **No auto-playing motion over 5 s exists**: the hero is ≤ 1.6 s, and on-enter pieces are ≤ 1.6 s. The pinned flagship is driven by the user's scroll, so it isn't auto-play. **No pause control is needed under this plan.** If a loop is ever added, it must have a visible pause button. Removing the current 20 s orbit fixes today's failure. |
| Skip the sequence | A visible-on-focus "Skip the animated drawing" link before the pinned section, jumping to the next section's heading. It saves keyboard and switch users 220% of scrolling. |
| Focus inside the pin | Every focusable element (parts-list links, rail links) is **visible from frame 0** and never hidden or moved by the timeline. The drawing itself has no focusable elements: balloons are not links (the parts-list rows are). If focus enters the section while progress < 1, nothing needs to change, because the focused item is already visible. |
| Hover/focus link-up | Focus or hover on a parts-list row applies P8 to the matching slab in the drawing. This is decorative reinforcement, not required. |
| Screen readers | The drawing SVG is `aria-hidden="true"`. Its content lives in real HTML: section heading, lede, parts list (`<ol>` of 10 stages with AI tool or "People-led"), the two plates as list items, the section A–A checkpoints as an `<ol>`, and the loop sentence as a `<p>`. The step captions stay `aria-hidden` (they repeat headings). No `aria-live` on scroll progress. |
| Hero SVG | `role="img"` + `<title>` (as now, revised to describe the plan view). The text equivalent already exists in the current `<title>`. |
| No mid-animation-only content | Rule 1.1: the end frame is a superset. The "Your campaign" core text moves to the title block so it survives. QA checks this by diffing text present at p=0.15 against text at p=1. |
| Contrast | Lines ≥ 3:1 against the ground (non-text contrast, WCAG 1.4.11) for object and annotation lines. Grid and hatch are exempt as decorative. Labels ≥ 4.5:1 **at every hold frame**, not just the end. |
| Zoom / reflow | At 200% zoom the viewport crosses below 64em, so the static elevation layout is used automatically. At 400% / 320px, the static elevation reflows with no horizontal scroll. |
| Vestibular | No zoom-into-drawing, no camera moves, no parallax. Explode distances ≤ 120px on screen. |

---

## 6. Library check

| Option | Verdict for this grammar |
|---|---|
| **GSAP 3.13 core + ScrollTrigger** | **Keep, for the homepage flagship only.** Pinning, scrubbing, labels, `matchMedia` revert-to-final and `invalidateOnRefresh` are exactly what P3 and P4 under scrub need. It is CSP-safe and already self-hosted. All GSAP plugins became free in 3.13 under the Standard "No Charge" licence. Legal still needs to confirm the licence (as the V3 notes say). |
| **DrawSVGPlugin** (free since 3.13, about 4 KB gz) | **Don't add.** `pathLength="1"` + `strokeDashoffset` gives the same result for every path here, with zero bytes, and it works in plain CSS for the hero and secondary pieces. DrawSVG's real advantage is drawing partial segments (`"20% 80%"`) or from the middle out. Revisit only if a beat needs that, for example the loop line drawing from both ends at once. Like the manual method, it also can't draw dashed hidden lines, so P1b's mask is needed either way. |
| **MotionPathPlugin** | **Don't add.** Nothing travels along a path in this grammar: the orbit dot is retired and parts move only along straight axes. |
| **CSS scroll-driven animations** (`animation-timeline: view()/scroll()`) | **Optional progressive enhancement only, not the main path.** Chromium has supported it since 115 and Safari since 26. Firefox still keeps it behind a flag at the time of writing; re-check before relying on it. (This corrects the V3 notes, which say Safari doesn't support it.) It doesn't pin, and view-timeline animations reverse on scroll-up, while this grammar wants on-enter pieces to draw once and stay. If used, keep it inside `@supports (animation-timeline: view())` for the *mobile elevation* draw-ons, with IO as the fallback. Not worth the extra code path for the first build. |
| **IntersectionObserver + CSS transitions** | **Use for all non-pinned motion.** It is about 1 KB, needs no library, works in every target browser, plays once, and is easy to make reduced-motion safe. |
| Lottie / Rive / video | Rejected: text isn't real, there are CSP and runtime costs, and the drawing can't be regenerated from content. |

**Net result:** GSAP stays on one page, the rest of the site carries about 1 KB of motion JS, and no new vendor files are added.

---

## 7. QA plan for motion

Extend `tools/shots.mjs`. These are the planned checks; the tool code isn't part of this document.

### 7.1 Frame captures (flagship)

- Scroll to `st.start + p × (st.end − st.start)` for **p = 0, 0.10, 0.20, 0.30, 0.42, 0.48, 0.55, 0.65, 0.75, 0.82, 0.90, 1.0**. Wait 700 ms for the scrub to settle (`scrub: 0.5`), then capture. Name the files `bp-xp-<p>-<w>x<h>.png`, the same idea as the existing `xp-000…xp-100`.
- Viewports: **1280×720** (tightest, primary), **1440×900**, 1366×768, 1920×1080.
- Boundary checks: **1280×639** (must show the static frame, no pin), **1023×800** (static elevation), **1024×640** (pinned, smallest allowed).

### 7.2 Hero captures

- At t = 0, 300, 700, 1100, 1600 and 3000 ms after load, using Playwright's `page.clock` to control time. At 1440×900, 1280×720 and 1366×768. Confirm the drawing is still at 1600 ms and 3000 ms (pixel diff = 0).

### 7.3 Reduced motion, no JS, Save-Data

- `reducedMotion: 'reduce'`: one capture per page. The flagship must be **pixel-identical** to the p=1.0 frame (layout aside). The hero must be identical to its 3000 ms frame.
- JS disabled: the flagship shows the static final frame, and the parts-list links work.
- Optional Save-Data emulation: GSAP not requested, static frame shown.

### 7.4 Mobile

- 390×844, 360×740, 820×1180 (tablet portrait, below 64em). Confirm: no pin, elevation layout, each phase stack draws once on enter, no horizontal overflow (`tools/overflow.mjs`), labels ≥ 13px.

### 7.5 Behaviour checks

| Check | Pass condition |
|---|---|
| End-frame superset | All text nodes visible at any captured p are also visible at p = 1 |
| Hold legibility | At p = 0.20, 0.48, 0.60, 0.70, 0.85 and 1.0: no overlapping labels, contrast ≥ 4.5:1 on labels (`tools/contrast.mjs`) |
| Keyboard | Tab from the skip link through the parts list. Focus ring is always visible and never under the drawing. The skip link lands on the next section heading. |
| Screen reader smoke test | NVDA + Firefox, VoiceOver + Safari: heading, parts list (10 items + 2 plates), section A–A list and loop sentence are read in order. The drawing is silent. |
| Anchors | `/#workflow` and links into the section scroll correctly with the pin spacer present |
| Performance | DevTools trace at 4× CPU throttle while scrubbing: no frame > 16.7 ms in scripting+rendering, no layout events during scrub, CLS 0 |
| Resize | Resize 1440 → 900 → 1440 mid-sequence: the timeline reverts to the static frame and re-arms cleanly with no stuck transforms |
| Copy | The string "OCO" appears nowhere in drawings, `<title>`s, captions or title blocks (the existing QA check covers the new SVG text) |
| Licence | The vendor README is updated and Legal sign-off is recorded before production |

---

## Open decisions for the owner

1. Grid: is a construction grid acceptable inside drawings, given that it fades to zero in the final frame? Or should it be dropped entirely?
2. Hero: draw once (recommended) or fully static?
3. Section A–A: which MLR checkpoints can we show truthfully? If none are confirmed, the flagship ships with 5 beats.
4. Secondary piece: MLR section view (How we work) or event timeline (EventOps)? Recommend one, not both.
