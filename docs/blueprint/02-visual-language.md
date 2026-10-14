# Technical Blueprint: visual language

Owner: Art direction · Date: 6 Oct 2026 · Status: draft for review
Applies to: every diagram, illustration, icon and motion graphic on the Indegene Omnichannel Campaign Operations website.
Reads with: `src/assets/css/tokens.css`, `src/assets/css/v3.css`, `docs/V3-NOTES.md`, `docs/IMAGE-BRIEF.md`.

Owner's brief: "use the Technical Blueprint style for all the graphics or motion graphics on this website… should be relevant." Earlier feedback still holds: minimal, clean, sharp, no overselling, no AI slop, no agency look.

**Naming rule.** In labels, alt text, `<title>`, `<desc>`, file names and class names, write "Indegene Omnichannel Campaign Operations" or "Indegene". Never write "OCO".

---

## 0. Decisions at a glance

| Topic | Decision |
|---|---|
| Default ground | White and mist. Most drawings are dark lines on light, like an engineering drawing printed on paper. |
| Dark ground | Midnight `#050B1F` only, in **one** section per page at most. Today that is the "One campaign, taken apart" exploded lifecycle on the homepage. |
| Classic cyanotype (cyan lines on bright blue) | **Not used.** It is the costume version of the idea. Midnight with pale lines plays the "true blueprint" role. |
| Grid | 8 px minor, 64 px major, aligned to the 76 rem (1216 px) container. Shown only inside a figure frame, on at most one figure per page. |
| Line weights | Three weights only: 1, 1.5 and 2 px, with non-scaling strokes. No 0.75 px (too faint on 1× screens). |
| Callouts | Circles. Two-digit numerals (01–10) always mean the ten lifecycle stages. Any other callout uses letters (A, B, C). |
| Dimensions | Mean stage ranges, phases and sequence. Durations and counts appear only with a source. No invented measurements. |
| Title block | Dropped as a drawn box. Its useful parts become the HTML `<figcaption>`: title, one-line scope, source. No drawing numbers, scales or revision triangles. |
| Colour roles | Slate = structure, blue-600 = flow, cyan-700 = Indegene Cortex layer, ink square = human checkpoint, blue-600 fill = active. |
| Magenta | **Never in graphics.** It stays the action colour for buttons and links to act. |
| Fills | One hatch pattern (45°), used only for the regulated review (MLR) zone. No gradients, shadows, glows or 3D renders. |
| Axonometric | Allowed for one exploded assembly per page, at 1024 px and wider only. Everything else is orthographic. |
| Icons | Redrawn on a 24 px grid, 1.5 px stroke, as plan-view pictograms. |
| Photos | No callout overlays on photographs. Drawings sit beside photos on a shared grid edge. |
| Motion | Lines draw on once, parts assemble or separate along one axis, then stop. No infinite loops. Reduced motion shows the finished drawing. |

---

## 1. Concept

### 1.1 What "technical blueprint" means here

We borrow the conventions of engineering and architectural drawing, the documents people use to build something exactly right the first time:

| Drawing convention | What it is on paper | What it becomes on this site |
|---|---|---|
| Construction grid | Light guide lines the drawing is set out on | A quiet 8/64 px grid inside a figure frame, showing that the work is laid out to a system |
| Orthographic view (plan, elevation) | A flat, true-scale view from one side | The default view for every diagram: the lifecycle as a plan (ring) or an elevation (strip) |
| Exploded / axonometric view | An assembly drawn with its parts pulled apart along one axis | One campaign pulled apart into its stages, the Indegene Cortex layer and the client's platforms |
| Section cut (A–A) | A slice through an object to show what is inside | A look inside one stage, for example who touches a piece of content in MLR review |
| Dimension line | Measured distance between two points | A stage range ("Stages 06–08"), a phase span, or a sourced duration |
| Leader and callout | A thin line from a part to its number or note | A line from a part of the drawing to a stage number or a short label |
| Title block | Box with drawing title, scope, author, revision | The `<figcaption>`: title, scope and source. Nothing else |
| Revision marks | Triangles and clouds marking changes | Dropped |
| Hatching | Line patterns marking a material or a zone | One pattern only: the regulated review zone |
| General notes / tolerances | Numbered notes about limits and allowances | Short "Notes" under a figure for real caveats, for example "Stages can be bought on their own" |

### 1.2 How it maps to operations

A campaign or an event is drawn as an **engineered assembly**:

- **Parts** are stages (the ten lifecycle stages), services (the seven service lines) and systems (Salesforce, Adobe, Veeva, Cvent, ON24 and others, drawn as plain labelled blocks, never logos inside a drawing).
- **Joints** are hand-offs between stages and integrations between systems.
- **Hold points** are human checkpoints: MLR approval, release sign-off, brand approval. In inspection plans a hold point is a step work cannot pass without sign-off. That is exactly how human review works here, so the convention is meaningful, not decorative.
- **The Cortex layer** is drawn as a separate layer beneath the parts (a rail), connected to only the stages where AI actually applies. That keeps the claim honest: AI supports specific steps, people approve.
- **The assembly is the client's campaign**, built on the client's platforms. Platforms are the base plate everything mounts on.

### 1.3 Why it fits this business

- **Precision.** Life-sciences campaign operations are about getting many small parts right: segments, assets, approvals, builds, launches. A drawing that shows each part and each joint says "we know exactly what we are doing" without a superlative.
- **Compliance.** Blueprints are controlled documents. Hold points, zones and notes map directly onto MLR review, approvals and audit trails.
- **Engineered operations.** The practice sells repeatable process, not creative spectacle. A drawing is the right register: factual, calm, specific.
- **It replaces the rejected 3D renders** (blue consoles, towers, orbiting nodes) with something flat, exact and cheap to maintain in code.

### 1.4 The risk: costume and kitsch

Blueprint style becomes kitsch when the conventions are used as decoration instead of information. Rules to prevent that:

1. **Every mark must mean something.** If a line, number, tick or hatch cannot be explained in one sentence about the operation, delete it.
2. **No fake data.** No random coordinates, fake part numbers, "SCALE 1:1", "DWG NO. 0042", serial numbers or made-up measurements.
3. **No paper props.** No paper texture, folded corners, coffee rings, pins, rulers along the page edge, crosshair cursors or stencil fonts.
4. **No uppercase mono.** Labels are Nunito Sans in sentence case. Space Mono was removed for a reason and does not come back through the drawings.
5. **Budget.** At most one major drawing per page, one dark blueprint section per page, one visible grid per page. Most cards, lists and text sections get no drawing at all.
6. **Content first.** A drawing is added only when it explains a structure the text cannot show as quickly: sequence, layers, hand-offs, scope. If it repeats a bullet list, use the bullet list.
7. **Grid never sits behind body text.** Text paragraphs stay on a plain ground.

---

## 2. Two grounds

### 2.1 Light ground (default)

White `#FFFFFF` or mist `#F4F7FB`. Used for almost every graphic: hero lifecycle ring, service-page lifecycle strip, AI layer diagram, integration schematic, EventOps run-of-show, icons.

- Lines are dark (slate, ink) and blue. It should look like a well-printed technical drawing, not a screen effect.
- Figures sit in a frame: a 1 px `#D5DCE8` border with 0–2 px corners, or no border when the section already has rules above and below.

### 2.2 Dark ground: "true blueprint" (sparing)

Midnight `#050B1F`. Pale lines on a near-black blue ground. This is the site's one dramatic moment.

- **Where:** the homepage "One campaign, taken apart" exploded lifecycle (`.xp`). Optionally, the AI & Cortex overview may use one dark section, but never on the same page as another dark section.
- **Not on:** service pages, case studies, contact, legal, forms.
- The navy `#0A1530` is used only as a part fill inside the dark drawing (card faces), never as a second dark ground.

### 2.3 Classic blue-ground cyan-line look

**Recommendation: do not use it.** Cyan lines on `#0A3D8F` are the cliché everyone recognises as "blueprint". On this site it would read as costume, it fights the cyan accent rule (cyan is sparing), and deep blue is already the CTA band colour. Midnight with slate-pale lines gets the same idea across with more restraint. The deep blue `#0A3D8F` stays a line colour on light ground (for example a phase arc), not a drawing ground.

---

## 3. Grid

| Property | Light ground | Dark ground |
|---|---|---|
| Minor spacing | 8 px | 8 px |
| Major spacing | 64 px (every 8th line) | 64 px |
| Minor line | 1 px, `#D5DCE8` at 50% opacity | 1 px, `#FFFFFF` at 4% opacity |
| Major line | 1 px, `#D5DCE8` at 100% | 1 px, `#FFFFFF` at 8% opacity |
| Contrast | Decorative, exempt from 3:1. Must never carry meaning. | Same |

**Alignment to the CSS layout.**

- The container is 76 rem = 1216 px = 19 major cells. A full-width figure at desktop uses a viewBox width of 1216, so 1 SVG unit = 1 CSS px at the design width.
- Spacing tokens are 4/8 multiples (`--sp-*`). Part edges, card edges and label baselines snap to the 8 px minor grid. Callout centres snap to grid intersections.
- The grid starts at the figure's top-left inner corner, not the page edge.

**When shown.**

- Shown: on the one lead drawing per page (homepage hero ring or exploded assembly, a service page's lifecycle strip, the AI layer diagram).
- Shown only as major lines below 640 px wide. Minor lines are hidden (they turn to noise on phones).
- Hidden: behind text, inside cards, on icons, on forms, in print.
- In motion, the grid can fade in first (200 ms) as the "construction" step, then the drawing draws on top of it.

**Build.** Use an SVG `<pattern>` with presentation attributes (`stroke`, `stroke-opacity`), or a CSS background in the external stylesheet (`repeating-linear-gradient` of 1 px lines is a flat line pattern, not a gradient fill, and is allowed here only for the grid).

---

## 4. Line system

### 4.1 Weights

| Weight | Use |
|---|---|
| 1 px | Grid, extension lines, dimension lines, leader lines, hatch, secondary outlines |
| 1.5 px | Object lines: part outlines, stage cards, system blocks, icons, the Cortex rail |
| 2 px | Flow lines (the path work takes), active part outline, phase brackets |

No other weights. The existing ring's 3 px arc is reduced to 2 px when redrawn.

Always add `vector-effect="non-scaling-stroke"` on each stroked element (it is not inherited, so setting it on a `<g>` does nothing), so weights stay true when an SVG scales from 1216 to 390 px wide. Icons are the exception (they render at their native 24 px).

### 4.2 Line styles

| Style | `stroke-dasharray` | Meaning |
|---|---|---|
| Solid | none | Object lines: something that exists and is in scope |
| Dashed | `6 4` | Planned, optional or outside our scope (for example a stage the client runs in-house, a system we connect to but do not own) |
| Dash-dot | `12 4 2 4` | Flow or centre line: the path work takes through the assembly, the axis of an exploded view |
| Dotted | not used | Too close to the decorative dotted underline used for abbreviations |

### 4.3 Caps, joins, corners

- Drawings: `stroke-linecap="butt"`, `stroke-linejoin="miter"`, `stroke-miterlimit="4"`. Sharp ends, sharp corners.
- Icons: `stroke-linecap="round"`, `stroke-linejoin="round"`. At 24 px and 1.5 px, butt ends look ragged; round reads cleaner at that size.
- Corner radius on parts: 2 px maximum (`rx="2"`). Stage cards in HTML can keep `--r-xs` (4 px) only where they are real interactive cards; drawn parts are 0–2 px.

### 4.4 Arrowheads and terminators

- **Flow arrows:** open chevron, 6 px long, 2 px stroke, 60° included angle, drawn as a `<marker>` with `markerUnits="userSpaceOnUse"`. One arrow at the end of a flow, never one per segment.
- **Dimension lines:** no arrowheads. Short perpendicular end ticks (6 px) on extension lines, like the phase brackets already on the lifecycle strip.
- **Leaders:** start with a 3 px filled dot on the object, end at the callout or label. No arrowhead.

### 4.5 Connector rules

- Orthogonal routing only: horizontal and vertical segments, with at most two bends. 45° is allowed for leaders only, one segment.
- Connectors never cross a label. If two must cross, the one underneath gets a 4 px gap each side of the crossing (a "bridge gap"), no hop arcs.
- Connectors meet parts at the centre of a side, or on the 8 px grid along that side.
- Minimum 8 px clear space between any line and any text.

---

## 5. Annotation system

### 5.1 Callout numerals

**Shape: circle.** The site already uses circled stage numbers (hero ring, lifecycle strip), so circles are the established system. Hexagons were considered and rejected: they read as "tech", game UI or crypto, which is exactly the AI-slop look the owner rejected. Squares are reserved for the human checkpoint symbol.

| Property | Value |
|---|---|
| Diameter | 24 px (desktop), never smaller than 20 px |
| Stroke | 1.5 px, structure colour; active = 2 px blue-600 |
| Fill | ground colour (white, mist or navy inside dark drawings); active = blue-600 with white numeral |
| Numeral | Nunito Sans 700, 12 px, tabular figures, centred |
| Numbering | `01`–`10` = the ten lifecycle stages, always two digits, always the same meaning on every page. `A`, `B`, `C` = local callouts inside one figure (parts, notes, section marks) |

The ten stages, for reference: 01 Brief & diagnosis, 02 Audience & segmentation, 03 Journey & channel mix, 04 Content & modular assets, 05 MLR review & compliance, 06 Build, QA & release, 07 Platform setup & integration, 08 Deploy campaigns & events, 09 Field & virtual engagement, 10 Measure & optimize. Phases: Plan 01–03, Build & deploy 04–08, Run & measure 09–10.

### 5.2 Leader lines

- 1 px, secondary line colour, 3 px dot on the object.
- One straight segment, or one segment plus a horizontal 16 px shoulder that ends at the label.
- Labels sit at the end of the shoulder, left-aligned when the leader runs right, right-aligned when it runs left.
- Maximum leader length: 120 px at desktop. If it needs to be longer, move the label.

### 5.3 Dimension lines: what "dimensions" mean in this content

| Dimension | Example | Allowed |
|---|---|---|
| Stage range | "Stages 06–08" bracket over the strip | Always |
| Phase span | "Build & deploy · 04–08" | Always |
| Sequence and hand-off | Flow line from 05 to 06 with "Approved assets" | Always |
| Scope | Bracket labelled "This service" | Always |
| Duration | "Typically 4–6 weeks" | Only with a source in content status; otherwise do not draw it |
| Count | "20K+ campaigns delivered" | Only when sourced (as in the published case-study numbers), with the source in the figcaption |
| Percentages, ROI, time saved | "30% higher HCP coverage" | Only from a named case study, and only on proof pages. Never as decoration on a process drawing |

Dimension anatomy: 1 px dimension line, 1 px extension lines with a 4 px gap from the object, 6 px end ticks, label centred above the line in 13 px slate.

### 5.4 Labels

- Font: Nunito Sans. Sentence case. Never uppercase, never letter-spaced, never monospace.
- Sizes (rendered CSS px, not viewBox units): 14 px part names (600), 13 px labels and dimensions (400/600), 12 px secondary notes (400). Nothing below 12 px at any viewport.
- Part titles inside a large drawing may use Outfit 500 at 16 px. Outfit is never used below 16 px.
- Labels are short: two to five words. Sentences go in the HTML around the figure.

### 5.5 Title block, notes, section marks, revisions

| Convention | Decision | Why |
|---|---|---|
| Title block box | **Dropped** as a drawn box | Drawing number, scale, sheet and "drawn by" mean nothing here and are pure costume |
| Figure title, scope, source | **Kept**, in an HTML `<figcaption>` below the figure: "Fig. 2 · Where AI works in this service" / one line of scope / "Source: …" when data appears | Useful, accessible, selectable text |
| "Fig." numbering | Kept, per page, only when a page has two or more figures | Lets text refer to a figure |
| General notes | Kept, sparingly: a short plain list "Notes" under the figure, for real caveats | Engineering notes earn their place when they state a real limit |
| Section cut A–A | Kept, rarely: two letter callouts and a dash-dot cut line, with the section drawn beside it | Good for showing inside one stage |
| Revision triangles, clouds, "Rev B" | **Dropped** | Implies a document control system the reader cannot see. If content date matters, the page already shows it |
| Tolerances (±) | **Dropped** as symbols | No honest numeric tolerances exist for this content |
| North arrow, scale bar | **Dropped** | Meaningless here |

---

## 6. Colour roles

### 6.1 On light ground (white / mist)

Contrast ratios measured against white / mist.

| Role | Colour | Contrast | Use |
|---|---|---|---|
| Grid | `#D5DCE8` | 1.38 / 1.28 (decorative, exempt) | Grid only |
| Structure (object lines) | slate `#3D4A63` | 8.91 / 8.29 | Part outlines, stage cards, system blocks |
| Secondary lines | line-strong `#7A87A1` | 3.62 / 3.37 | Dimension, extension, leader, dashed planned lines, hatch. Graphics only, never text |
| Flow / data | blue-600 `#004E9D` | 8.15 / 7.59 | Flow lines, arrows, phase brackets |
| Phase arc variant | deep blue `#0A3D8F` | 10.11 / 9.41 | Allowed as a second blue for one phase arc in the ring |
| Indegene Cortex (AI layer) | cyan-700 `#007FA3` | 4.60 / 4.28 | The Cortex rail and its ties. Text in this colour only on white (4.60). On mist, Cortex labels are ink |
| Human checkpoint | ink `#0B1630` | 17.92 / 16.68 | Filled 8 px square "hold point" on the flow line, with a label |
| Active / highlight | blue-600 fill, white numeral; or 2 px blue-600 outline with `#EEF4FC` tint | 8.15 | The current stage, "this service", the hovered part |
| Text in graphics | ink `#0B1630` (primary), slate `#3D4A63` (secondary), muted `#5B6780` (12 px notes, 5.68 / 5.29) | ≥ 4.5 | All labels |
| Action | magenta-600 `#D4006F` | — | **Not used in graphics** |

### 6.2 On dark ground (midnight)

Contrast against `#050B1F`.

| Role | Colour | Contrast | Use |
|---|---|---|---|
| Grid | `#FFFFFF` at 4% / 8% | decorative | Grid only |
| Structure | `#6B7FA6` | 4.85 | Part outlines |
| Secondary lines | `#5A7099` | 3.92 | Dimension, extension, leader, dashed, hatch |
| Flow | `#FFFFFF` dash-dot | 19.55 | Flow lines and arrows |
| Indegene Cortex | cyan-500 `#00C0F3` | 9.16 | Cortex rail, ties and Cortex labels. This is the one place bright cyan appears in quantity, and only as thin lines |
| Human checkpoint | `#FFFFFF` filled square | 19.55 | Hold points |
| Active | 2 px `#FFFFFF` outline, numeral in cyan-300 `#7FDCFF` (12.65) | ≥ 3 | Current stage |
| Part fill | navy `#0A1530` | — | Card faces inside the drawing |
| Text | `#FFFFFF`, on-dark-2 `#C3CDE0` (12.22), on-dark-3 `#A9B6CF` (9.57) | ≥ 4.5 | Labels |
| Action | magenta | — | **Not used** |

**Fix needed on the current `.xp` section.** It colours the three phases cyan-300, `#9DBBFF` and magenta-300 `#FF8FC0`. Under this spec, phases are told apart by position, brackets and labels, not by hue. All three phase headings become `#C3CDE0`, with the brackets in the secondary line colour. That frees cyan for Cortex and keeps magenta for action.

### 6.3 Rules

- Colour is never the only signal. Cortex = cyan **and** a rail with ties **and** a label. Human checkpoint = a square **and** a label. Planned = dashed **and** a label.
- Maximum four line colours in any one drawing (structure, secondary, flow, Cortex).
- The existing magenta dot on the hero ring becomes a blue-600 filled 6 px dot (the "you are here" marker).

---

## 7. Fills and depth

- **Fills:** flat only. Ground colour, `#EEF4FC` (active tint on light), navy `#0A1530` (part face on dark). No gradients, no `--grad-*` tokens inside drawings.
- **Hatching:** one pattern. 45° lines, 1 px, 6 px pitch, secondary line colour. Meaning: **regulated review zone**: stage 05 MLR review and any part where medical, legal and regulatory sign-off applies. Always paired with a text label ("MLR review zone"), so the hatch is never the only cue. Built as an SVG `<pattern>` with `patternUnits="userSpaceOnUse"`.
- No second hatch. "Client-owned" or "outside scope" uses a dashed boundary, not a texture.
- **No shadows, no glows, no blur, no 3D renders, no glass, no bevels.** The `--sh-*` and `--glow-*` tokens are never used on drawings.
- **Axonometric / isometric:** allowed only for the single exploded assembly per page, at 1024 px and wider. Use true isometric (30°) with parts separated along the vertical axis and a dash-dot centre line through them. Below 1024 px, the same assembly falls back to an orthographic stack (layers drawn flat, one above another). Never use isometric for icons, cards or small diagrams.
- **Depth through layering only:** a part in front hides the lines behind it (fill with the ground colour), and hidden edges, if shown, are dashed.

---

## 8. Iconography

Redraw the service and UI icon set as plan-view pictograms in the same language.

| Rule | Spec |
|---|---|
| Grid | 24 × 24 px, 2 px safe padding (live area 20 × 20) |
| Stroke | 1.5 px, `currentColor`, round caps and joins, no fill (except the human checkpoint square and small 2 px dots) |
| Geometry | Built from straight lines, right angles, circles and 45° only. Corner radius 0–2 px |
| View | Flat plan or elevation. No perspective, no isometric |
| Detail | Maximum 5 strokes or shapes per icon. One idea each |
| Shared vocabulary | Stage = 2 px-radius rectangle. Flow = line with open chevron. Checkpoint = small filled square. Cortex = short horizontal rail with ties. Platform = base plate (long thin rectangle) |
| Colour | Inherits text colour; blue-600 in lists (as now in `.svc-list__icon`). Never cyan or magenta on light ground |
| Banned | Brains, sparkles, robots, light bulbs, rockets, magic wands, circuit traces, chat bubbles with "AI" |

Suggested set (one per service line): Audience & journey = three nodes on a branching path; Content & MLR = a document with a hatched corner and a check; Campaign operations = stacked stage blocks on a flow line; Event operations = a stage riser with a seat row in plan; Field & virtual engagement = a screen with a person outline in plan; Platform integration = two blocks on a base plate with a connector; Measurement = an axis with a plotted step line.

---

## 9. Typography, numbers and placeholders in graphics

- **Fonts:** Nunito Sans for all labels and numerals; Outfit 500 only for part titles at 16 px and above. Self-hosted via the existing `@font-face` rules.
- **Real text, not outlines.** Labels are live `<text>` (or HTML overlaid on the SVG), so they are selectable, translatable and readable by screen readers.
- **Minimum size is in rendered px.** An SVG that scales from 1216 to 390 px shrinks its text to a third. So either:
  1. use HTML labels positioned over the SVG (preferred for drawings with many labels), or
  2. provide a separate mobile drawing (a stacked layout with its own viewBox) swapped by CSS at the 40 em breakpoint, so no label renders below 12 px.
- **Numbers:** tabular figures (`font-variant-numeric: tabular-nums` in the stylesheet). Stages always two digits (`06`). Ranges with an en dash and no spaces (`06–08`, `4–6 weeks`). Units written out (`weeks`, `days`), no `~` or `≈`. Thousands with a comma or a `K` suffix as in the source (`20K+`).
- **Unsourced values:** do not draw them. If a layout needs a value that is not yet confirmed, use words ("Set per program", "Agreed at kickoff"). In review builds only, an unconfirmed value may appear inside a dashed 1 px box with the label "To confirm", hooked into the existing "Show verify flags" review tool. That box must not ship to production.
- **Proper names:** Indegene Cortex, Salesforce Agentforce, Veeva, Adobe written exactly. Platform names appear as text labels on blocks, never as logos inside a drawing.

---

## 10. Relationship with photography

Recommendation: **no callout overlays on photographs.**

- The image brief asks for documentary photos of real working moments. Leaders and numbers on top of people turn a calm photo into an infographic and imply facts about the scene ("this is our MLR reviewer") that we cannot stand behind.
- Overlays also clash with the brief's "no floating UI, no holograms" rule; a drawn callout over a photo reads as exactly that.

How they coexist instead:

1. **Side by side on one grid.** A photo and a drawing can share a section, aligned to the same 64 px major grid line and the same top edge, with a 32–48 px gap.
2. **Same caption system.** Both use the `<figcaption>` style (13–14 px slate). That one shared detail is enough to make them feel like one system.
3. **One or the other per section.** A section leads with either a photo or a drawing, not both at equal weight.
4. **Hero.** As the image brief recommends, the homepage hero has no photo; the lifecycle drawing is the hero graphic.
5. **Placeholders.** While photos are in production, image placeholders stay as they are (labelled boxes). Do not fill photo slots with blueprint drawings as a stopgap; it trains the owner to expect diagrams there.

---

## 11. Do and don't

| Do | Don't |
|---|---|
| Draw the ten-stage lifecycle as a plan view (ring) or elevation (strip) with circled `01`–`10` | Number arbitrary parts `01, 02, 03` so they collide with stage numbers |
| Use a bracket labelled "Stages 06–08 · This service" | Put "≈ 4.2 wks ±0.5" on a stage with no source |
| Draw Cortex as a cyan-700 rail with ties only to the stages where the content says it applies, each tie labelled (GenAI, Agentforce, Prompt Library…) | Draw Cortex as a glowing core, a brain or a network of particles feeding everything |
| Mark MLR approval and release sign-off with a filled ink square labelled "Hold point: MLR approval" | Imply AI approves content |
| Hatch the stage 05 zone and label it "MLR review zone" | Hatch random areas for texture |
| Show client platforms as a base plate of plain labelled blocks | Put Salesforce or Adobe logos inside a drawing |
| Keep one dark blueprint section per page | Turn every section dark "for the blueprint look" |
| Draw lines on once when the figure enters, then stop | Loop an orbit or pulse forever |
| Use sentence-case Nunito Sans labels | Use uppercase mono, stencil fonts or "DWG NO. 0042" |
| Write the figure title and source in a `<figcaption>` | Draw a fake title block with scale, sheet and revision |
| Keep the grid inside the one lead figure | Lay a grid behind body copy or the whole page |
| Use flat fills and 1/1.5/2 px lines | Add drop shadows, glows, gradients or 3D |

### 11.1 Sketch 1: a stage card in blueprint style

A single stage drawn as a part. Circled stage number, part outline, Cortex rail beneath with one tie, a human hold point on the outgoing flow, and a scope dimension.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200" role="img" aria-labelledby="s1-t s1-d">
  <title id="s1-t">Stage 06, Build, QA and release</title>
  <desc id="s1-d">Stage 06 drawn as a part. Indegene Cortex supports it with execution support. Work leaves the stage only after a human release approval. It sits in the Build and deploy phase, stages 04 to 08.</desc>
  <!-- scope dimension: extension lines, dimension line, end ticks -->
  <g fill="none" stroke="#7A87A1" stroke-width="1">
    <path d="M24 20 V36 M232 20 V36" vector-effect="non-scaling-stroke"/>
    <path d="M24 28 H232" vector-effect="non-scaling-stroke"/>
    <path d="M21 31 L27 25 M229 31 L235 25" vector-effect="non-scaling-stroke"/>
  </g>
  <text x="128" y="20" text-anchor="middle" font-family="Nunito Sans, sans-serif" font-size="13" fill="#3D4A63">Build &amp; deploy · 04–08</text>
  <!-- the part -->
  <rect x="24" y="48" width="208" height="80" rx="2" fill="#FFFFFF" stroke="#3D4A63" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
  <circle cx="48" cy="72" r="12" fill="#004E9D"/>
  <text x="48" y="76" text-anchor="middle" font-family="Nunito Sans, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">06</text>
  <text x="72" y="77" font-family="Nunito Sans, sans-serif" font-size="14" font-weight="600" fill="#0B1630">Build, QA &amp; release</text>
  <text x="40" y="108" font-family="Nunito Sans, sans-serif" font-size="12" fill="#5B6780">Campaign build, proofing, QA</text>
  <!-- outgoing flow with hold point -->
  <path d="M232 88 H300" fill="none" stroke="#004E9D" stroke-width="2" stroke-dasharray="12 4 2 4" vector-effect="non-scaling-stroke"/>
  <path d="M294 83 L300 88 L294 93" fill="none" stroke="#004E9D" stroke-width="2"/>
  <rect x="258" y="84" width="8" height="8" fill="#0B1630"/>
  <text x="262" y="112" text-anchor="middle" font-family="Nunito Sans, sans-serif" font-size="12" fill="#3D4A63">Release approval</text>
  <!-- Cortex rail and tie -->
  <path d="M128 128 V160" fill="none" stroke="#007FA3" stroke-width="1" vector-effect="non-scaling-stroke"/>
  <path d="M8 160 H312" fill="none" stroke="#007FA3" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
  <text x="136" y="152" font-family="Nunito Sans, sans-serif" font-size="12" fill="#007FA3">Execution support</text>
  <text x="8" y="184" font-family="Nunito Sans, sans-serif" font-size="13" font-weight="600" fill="#0B1630">Indegene Cortex</text>
</svg>
```

### 11.2 Sketch 2: a callout with leader

A local letter callout (not a stage number) on a part, with a dot, one 45° segment and a horizontal shoulder.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120" width="320" height="120" role="img" aria-labelledby="s2-t">
  <title id="s2-t">Callout A: modular assets are approved once and reused across channels</title>
  <rect x="24" y="48" width="112" height="48" rx="2" fill="#FFFFFF" stroke="#3D4A63" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
  <text x="40" y="77" font-family="Nunito Sans, sans-serif" font-size="14" font-weight="600" fill="#0B1630">Modular asset</text>
  <!-- leader: dot on object, 45-degree segment, 16px shoulder -->
  <circle cx="120" cy="56" r="3" fill="#7A87A1"/>
  <path d="M120 56 L152 24 H168" fill="none" stroke="#7A87A1" stroke-width="1" vector-effect="non-scaling-stroke"/>
  <circle cx="180" cy="24" r="12" fill="#FFFFFF" stroke="#3D4A63" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
  <text x="180" y="28" text-anchor="middle" font-family="Nunito Sans, sans-serif" font-size="12" font-weight="700" fill="#0B1630">A</text>
  <text x="200" y="22" font-family="Nunito Sans, sans-serif" font-size="13" fill="#0B1630">Approved once,</text>
  <text x="200" y="40" font-family="Nunito Sans, sans-serif" font-size="13" fill="#0B1630">reused by channel</text>
</svg>
```

### 11.3 Sketch 3: exploded assembly fragment

Three layers pulled apart along a dash-dot axis (orthographic stack, the mobile and default form): stages on top, the Cortex layer, the client's platforms as the base plate. The MLR stage carries the hatch.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240" width="360" height="240" role="img" aria-labelledby="s3-t s3-d">
  <title id="s3-t">One campaign, taken apart</title>
  <desc id="s3-d">Three layers. Top: stages 04 content, 05 MLR review, which is a regulated review zone, and 06 build. Middle: the Indegene Cortex layer, connected to stages 04 and 06. Bottom: the client's platforms, Salesforce, Adobe and Veeva, as the base everything runs on.</desc>
  <defs>
    <pattern id="s3-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <path d="M0 0 V6" stroke="#7A87A1" stroke-width="1"/>
    </pattern>
  </defs>
  <!-- explode axis -->
  <path d="M180 8 V232" fill="none" stroke="#7A87A1" stroke-width="1" stroke-dasharray="12 4 2 4" vector-effect="non-scaling-stroke"/>
  <!-- layer 1: stages -->
  <g stroke="#3D4A63" stroke-width="1.5">
    <rect x="24" y="24" width="96" height="48" rx="2" fill="#FFFFFF" vector-effect="non-scaling-stroke"/>
    <rect x="132" y="24" width="96" height="48" rx="2" fill="url(#s3-hatch)" vector-effect="non-scaling-stroke"/>
    <rect x="240" y="24" width="96" height="48" rx="2" fill="#FFFFFF" vector-effect="non-scaling-stroke"/>
  </g>
  <g font-family="Nunito Sans, sans-serif" font-size="13" font-weight="600" fill="#0B1630">
    <text x="36" y="53">04 Content</text>
    <rect x="140" y="38" width="80" height="22" fill="#FFFFFF"/>
    <text x="146" y="53">05 MLR</text>
    <text x="252" y="53">06 Build</text>
  </g>
  <text x="180" y="88" text-anchor="middle" font-family="Nunito Sans, sans-serif" font-size="12" fill="#3D4A63">MLR review zone</text>
  <!-- layer 2: Cortex rail with ties to 04 and 06 only -->
  <path d="M72 72 V128 M288 72 V128" fill="none" stroke="#007FA3" stroke-width="1" vector-effect="non-scaling-stroke"/>
  <path d="M24 128 H336" fill="none" stroke="#007FA3" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
  <text x="24" y="148" font-family="Nunito Sans, sans-serif" font-size="13" font-weight="600" fill="#007FA3">Indegene Cortex</text>
  <!-- layer 3: platforms base plate -->
  <rect x="24" y="176" width="312" height="40" rx="2" fill="#F4F7FB" stroke="#3D4A63" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
  <path d="M128 176 V216 M232 176 V216" fill="none" stroke="#7A87A1" stroke-width="1" vector-effect="non-scaling-stroke"/>
  <g font-family="Nunito Sans, sans-serif" font-size="13" fill="#0B1630" text-anchor="middle">
    <text x="76" y="201">Salesforce</text>
    <text x="180" y="201">Adobe</text>
    <text x="284" y="201">Veeva</text>
  </g>
</svg>
```

Note on Sketch 3: the hatched stage is the one place a human hold point would also appear in a full drawing. Notice that Cortex has no tie to stage 05: the drawing itself states that MLR approval stays with people.

---

## 12. Implementation constraints

### 12.1 Content Security Policy

The site ships `style-src 'self'` and `script-src 'self'` with no `unsafe-inline` (`docs/nginx-snippet.conf`). For drawings this means:

- **No `style="…"` attributes** anywhere, including inside SVG.
- **No `<style>` elements inside inline SVG.** They are inline styles and the CSP blocks them. All drawing CSS lives in the external stylesheet (for example a `blueprint.css` layer, or a section of `v3.css`).
- **Allowed:** SVG presentation attributes (`stroke`, `stroke-width`, `fill`, `stroke-dasharray`, `vector-effect`, `font-size`…) and CSS classes. Preferred pattern: geometry and fallback colours as attributes, theme colours and motion via classes in the stylesheet (classes override presentation attributes).
- **No SMIL** (`<animate>`, `<animateMotion>`): it cannot respect `prefers-reduced-motion` from CSS. Motion is CSS keyframes in the external stylesheet, or a small self-hosted script that toggles classes.
- Scripts may set CSS custom properties through the CSSOM (`el.style.setProperty`), which CSP permits, but toggling classes is preferred.
- `img-src 'self' data:` allows SVG files and `data:` patterns; external SVG files are fine as `<img>` only when they have no interactive or text-alternative needs. Drawings with labels are inline `<svg>` so their text is real.

### 12.2 Self-hosted assets

- Fonts come from the existing self-hosted `@font-face` rules. No Google Fonts, no icon CDNs, no Lottie players from a CDN.
- Any motion library must be self-hosted and justified by size. Default to CSS.
- No raster blueprint textures.

### 12.3 Motion

| Move | Spec |
|---|---|
| Construction | Grid fades in, 200 ms (`--dur-2`) |
| Draw-on | Object lines draw with `stroke-dashoffset`, 520 ms (`--dur-4`), `--ease-out`, staggered 40–80 ms by part, once, on entering the viewport |
| Explode / assemble | Parts move along one axis only (the dash-dot centre line), 320–520 ms, tied to scroll in the `.xp` section |
| Labels | Fade in after their line finishes, 120 ms. Text never moves |
| Active stage | Fill and outline change, 200 ms. No pulsing |
| Loops | None. The hero ring's 20 s infinite orbit is replaced by a single pass that stops on stage 01, or by a pass triggered on hover/focus |
| Duration | Any motion longer than 5 s gets a visible pause control (WCAG 2.2.2) |

**Reduced motion.** All motion sits inside `@media (prefers-reduced-motion: no-preference)`. The default (and reduced-motion) state is the finished, fully assembled drawing with all labels visible. No information is ever only available mid-animation.

### 12.4 Accessibility

- Every informative inline SVG: `role="img"`, a `<title>` and a `<desc>` linked by `aria-labelledby`, written as one or two plain sentences of what the drawing shows (see the sketches).
- Complex drawings (exploded assembly, AI layer diagram) also have the same content as real HTML near the figure: a list of stages, a sentence on where Cortex applies. The current `.xp` cards already do this; keep that pattern.
- Purely decorative drawings (a grid alone, a divider) get `aria-hidden="true"` and no title.
- Contrast: graphical objects that carry meaning ≥ 3:1, text ≥ 4.5:1, per the tables in section 6. Grid and hatch are decorative and always backed by a label.
- Interactive parts (a stage you can click) are real links or buttons in HTML, with visible focus (`--focus`), never click handlers on SVG shapes alone.
- Windows High Contrast / forced colours: use `currentColor` where possible and add a `@media (forced-colors: active)` rule so strokes map to `CanvasText`.

### 12.5 Works at 390 px

- Below 640 px (40 em): minor grid hidden, axonometric replaced by an orthographic stack, horizontal strips become vertical (stages stacked top to bottom with the flow line running down the left edge).
- No label below 12 px rendered; use HTML labels or a mobile-specific drawing (section 9).
- Line weights stay true via `vector-effect="non-scaling-stroke"`.
- Touch targets for interactive stages ≥ 44 × 44 px.
- No horizontal scrolling for drawings. If a drawing cannot fit, it is redrawn for mobile, not shrunk.

---

## 13. Where the language applies first

| Location | Current | Blueprint treatment |
|---|---|---|
| Home hero ring | Circular ring, numbered nodes, infinite orbit, magenta dot | Plan view of the lifecycle on light ground: 1.5 px structure, 2 px phase arcs, circled `01`–`10`, phase dimension arcs, blue-600 marker, single-pass draw-on |
| Home "One campaign, taken apart" | Midnight cards, phase colours incl. magenta-300 | The one dark blueprint: exploded assembly, stages / Cortex rail / platforms base plate, isometric at ≥ 1024 px, phases in one colour |
| Service pages, lifecycle strip | Circled stage row with phase brackets | Elevation strip with dimension brackets ("This service"), hold points, hatch on 05 |
| AI & Cortex | Text lists, dark governance panel | Layer section (people / Cortex / platforms) with ties only where AI applies and hold points for every human approval |
| Platform integration | Logo row | Connector schematic: client systems as labelled blocks, orthogonal connectors, dashed for "connects to, not owned" |
| EventOps | Row list of formats | Run-of-show elevation: before / during / after as a timeline with stage callouts; durations only if sourced |
| Icons | Mixed stroke weights (1.5, 2, 2.5, 3) | Redrawn set, 24 px grid, 1.5 px, per section 8 |
| Case studies, contact, legal | — | No drawings |
