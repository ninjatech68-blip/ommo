# Visual review 03: gap analysis, proposition and plan

**Status:** D1, D3, D4, D5 approved (23 Nov 2026). Style frame v1 approved except the hero: **keep the current heroes (home video and navy page heroes) unchanged**, so D2 (signature hero motif, retire the video) is withdrawn. Approved for rollout: diagram kit v2, colour meanings, redrawn diagrams with mobile versions, proof module, data visuals, icon set v2, craft layer.
**Inputs:**
- [01-our-site.md](01-our-site.md): our site, 92 screenshots, page-by-page scores
- [02-indegene.md](02-indegene.md): indegene.com's visual system, about 120 screenshots

## 1. The gap in one paragraph

Indegene.com feels premium because it pairs **restraint with one loud gesture per page**:
- a cinematic dark hero
- the cyan→magenta gradient used *inside* type, numbers and hairlines
- proof designed as a hero moment
- very soft depth

Our site has the same colours and fonts. But apart from the How we work page, its visuals are thin grey line drawings, and every hero is the same navy panel. There is no photography, and the one video is stock footage that reads as fintech. Phones get almost no visuals. On a 0–5 scale for visual richness, most of our pages score **0.5–2.5 on desktop and about 1 on mobile**.

| | indegene.com | Our site today |
|---|---|---|
| Hero | Cinematic: a fibre-optic video on home, an animated gradient mesh on every inner page, a giant gradient title | The same navy panel with text on every page. A stock "dashboard" video on home, desktop only |
| Brand colour in visuals | Gradient in numbers, title words, card borders and tab underlines | Cyan in one drawing. Magenta nowhere in graphics. Blue only on buttons |
| Diagrams | Few, but polished | Eight drawings. Seven use one node type: a white box with a thin grey outline. The key idea is the smallest mark. No motion. Hidden on phones |
| Proof | Gradient numbers and a gradient-bordered "Proof" card | Plain large numbers |
| Imagery | A few well-chosen photos | None. One empty photo slot on home |
| Depth and craft | Soft two-layer shadows, card lift on hover, consistent radii | Flat |
| Mobile | Simplified, but still visual | Drawings swapped for numbered lists |

## 2. Why our diagrams look primitive

It isn't a craft problem. It comes from the rules they were built to. The earlier visual spec (`docs/blueprint/02-visual-language.md` §0) required:
1. no fills, gradients or shadows
2. no magenta in graphics
3. no icons inside drawings
4. one drawing per page
5. drawings hidden on mobile

Those five rules guarantee a thin, grey, wiring-diagram look. The How we work assembly broke them (fills, depth, colour, motion), and it is the only visual that scores well (4/5). **Proposal: replace those five rules** (decision D1 below).

There are also visible defects: on the Marketing Operations drawing, "SpotMe" is clipped and two labels collide with lines.

## 3. The proposition: "sibling, not clone"

The guiding rule is to **share the genes and change the body.** We keep Indegene's brand DNA, so the site is visibly part of the family:
- the palette and the signature gradient
- Outfit + Nunito Sans
- the right-angled geometry of the mark
- the same level of craft

We build our own body, so the site never looks like an indegene.com sub-page. We don't use Indegene's videos, dotted-wave background, photography, product visuals, navigation or page template.

### The practice's own visual signature: "the operations grid"

The practice's subject is *running* things: briefs moving through build, gates, channels and measurement. Its signature visual should show that motion, using geometry taken from our logo mark: stepped rectangles, square dots and right-angled paths.

- **Signature motif.** A field of square nodes and right-angled "signal" paths. Pulses travel through gates and branch out to channels. It runs in the dark hero of every page, rendered with CSS and SVG and no heavy libraries, and it is still under reduced motion. Each offer group gets its own tint: cyan for strategy, blue for activation, violet for media, magenta for measurement. This is our "one loud gesture", and it is clearly different from Indegene's dotted wave.
- **Gradient as material.** The cyan→magenta gradient goes on numbers, gates, active paths and 1.5 px proof borders. It does not go on big colour blocks, and not on the last word of every heading, which is Indegene's habit.
- **One accent rule.** Magenta always means a *human checkpoint or approval*. Cyan means *flow*. That gives colour a meaning across every diagram.

### The building blocks

| # | Element | What it is | The job it does |
|---|---|---|---|
| A | **Signature hero** | The operations-grid motif behind every page title. A larger, slower version runs on home in place of the stock video. Each page type sets the tint and density | Instant identity, and different from Indegene |
| B | **Diagram kit v2** | Typed nodes with fills and soft depth:<br>• step<br>• system or platform<br>• channel, with an icon<br>• team<br>• human checkpoint (magenta)<br>• release gate (gradient diamond)<br>• output<br><br>Phase tints, icons inside the nodes, draw-on motion as the drawing scrolls into view, and a designed **vertical mobile version** of every drawing | The diagrams explain at a glance, look premium and work on phones |
| C | **Redrawn diagrams** | All eight service and section drawings rebuilt with the kit, with the key idea made the largest mark. The defects get fixed along the way | Fixes the "primitive" complaint directly |
| D | **Data visuals** | Charts in the subject's own language, as follows. **Illustrative charts:** a brand lifecycle curve (launch → maturity → loss of exclusivity), a media flight and pacing plan, and a lift and contribution chart, each clearly labelled "Illustrative". **Real-data charts:** each case study's headline result as a before/after or trend chart, built only from figures already in the case data | Proves competence visually, without new claims |
| E | **Proof module** | Gradient numbers plus a 1.5 px gradient-bordered proof card with our own label and layout. Used on service, industry and case pages | Gives evidence a premium finish |
| F | **Icon set v2** | Our own consistent line set (1.5 px stroke, rounded), shown at real size inside cards and diagram nodes, with channel icons for email, SMS, web, paid and events | Recognition and rhythm |
| G | **Imagery** | See options below | Human warmth and "this is my world" for each industry |
| H | **Craft layer** | Soft two-layer shadows, card lift on hover, gradient tab underlines and consistent radii | The finish that reads as premium |

### Imagery options (decision D3)

| Option | What it means | Pros | Cons |
|---|---|---|---|
| **1. Illustration and data-led (recommended now)** | No photos. The motif, diagrams, charts and abstract industry illustrations, all drawn in our geometry | No outside dependency or licensing cost. Fully ours. Fast. Light pages | Less human warmth |
| 2. Licensed stock photography | 10–15 images from the existing photo brief (life-sciences settings, warm daylight), with a consistent treatment such as a duotone in brand colours | Human warmth. Industry recognition | Licence cost and selection time. Stock risks looking generic |
| 3. Indegene's brand photo library | Use approved Indegene images | Authentic | Needs Indegene approval, which goes against the no-dependency decision. Risks looking like indegene.com |
| 4. AI-generated imagery | Generated people and scenes | Cheap | Credibility risk in pharma. Possible brand and legal concerns. **Not recommended** |

**Recommendation:** go with option 1 now, and add option 2 later for the home, industry, EventOps and About pages if leadership wants faces. The layouts would keep slots ready, but no empty slots would show.

## 4. Page-by-page targets

| Page | Today (desktop/mobile) | Target | What changes |
|---|---|---|---|
| Home | 2 / 1 | 4 / 3.5 | The signature hero replaces the stock video. Proof card for 1.9x with a mini chart. The empty photo strip becomes an illustration |
| What we do | 1.5 / 1 | 4 / 3 | A visual map: four groups × eight services along the nine stages |
| Campaign Operations | 2 / 1 | 4 / 3.5 | Release gates redrawn: gradient gate diamonds, a magenta approval checkpoint, channel icons, a mobile version |
| Strategy & Orchestration | 2 / 1 | 4 / 3 | Whitespace segmentation illustration, plus an illustrative lift chart |
| Omnichannel Activation | 2 / 1 | 4 / 3 | Swim-lane response diagram with channel icons |
| Media Planning & Operations | 2 / 1 | 4 / 3 | Illustrative flight and pacing plan |
| Marketing Operations | 2 / 1 | 4 / 3 | Ownership diagram with tinted planes. Defects fixed |
| Lifecycle Optimization | 1 / 1 | 4 / 3 | Lifecycle curve showing where the program bends the decline |
| AI Search Optimization | 0.5 / 0.5 | 3.5 / 3 | Illustration of an AI answer citing approved content versus a wrong answer |
| How we work | 4 / 1.5 | 4.5 / 3.5 | Kept as the reference. Gains a mobile version |
| EventOps | 2 / 1 | 4 / 3 | Event timeline and funnel diagram (before, live, after), plus a proof card |
| AI & Cortex | 2.5 / 1 | 4 / 3 | Our own layer graphic on dark. Not Indegene's Cortex visuals |
| Who we serve and industry pages | 1 / 1 | 3.5 / 3 | An abstract illustration per industry, plus a pressures visual |
| Case studies hub and cases | 1.5 / 1 | 4 / 3.5 | Results overview chart. Each case gets a headline-result chart from its real figures |
| About | 1.5 / 1 | 3.5 / 3 | Practice-in-parent graphic, gradient stat strip, footprint map. Indegene facts are attributed |
| Trust | 0.5 / 0.5 | 3 / 3 | Simple governance and data-flow diagram, with certification marks only where verified |

**Overall target:** an average of **≥ 3.5 on desktop and ≥ 3 on mobile**, up from about 1.7 and 1.

## 5. Delivery plan

| Phase | Scope | Output | Relative effort |
|---|---|---|---|
| **0. Decide** | Owner decisions D1–D5 (below). Approve the direction from a one-page style frame | Signed-off direction | Short (owner review) |
| **1. Foundation** | Design tokens for the motif, kit v2 node types, icon set v2, proof module, craft layer. A static style-frame page for sign-off before rollout | A visual system page, reviewed with you | Medium |
| **2. Heroes and diagrams** | Signature hero on all page types, with the home video replaced. Redraw the eight diagrams with mobile versions. Fix the defects | Every page visibly upgraded | Largest |
| **3. Data visuals and proof** | Illustrative charts on four service pages. Real-data charts on the case studies. Proof cards everywhere | Proof is shown, not just stated | Medium |
| **4. Imagery (optional)** | Industry and About illustrations (option 1). Licensed photos if D3 allows | Human and industry recognition | Small to medium |
| **5. Verify** | Visual QA at 320–1440 px, a re-score against the density table, accessibility checks (contrast, reduced motion, text alternatives for every visual), and a performance check | Before/after report | Short |

Phases 1 → 2 → 3 run in order. Phase 4 can run alongside phase 3. Each phase ends with screenshots for your review before anything goes live.

### Guardrails for every visual
- **Claims:** no new claims. Illustrative charts say "Illustrative", and real-data charts use only figures already in the case data. No client names.
- **Indegene assets:** no Indegene media, backgrounds, product UIs, navigation or page template.
- **Accessibility:** every visual has a text equivalent, motion respects reduced-motion settings, and contrast meets WCAG 2.2 AA.
- **Performance:** CSS and SVG only, no animation libraries. Phones get a lighter version of the motif. Performance must not get worse than the current baseline.
- **Mobile:** every drawing gets a designed mobile version. No falling back to lists.

## 6. Decisions needed from you

| # | Decision | Recommendation |
|---|---|---|
| D1 | Replace the five restrictive rules in `docs/blueprint/02-visual-language.md` §0 (no fills, gradients or shadows; no magenta in graphics; no icons in drawings; one drawing per page; drawings hidden on mobile) | Yes |
| D2 | Adopt "the operations grid" as the practice's own signature motif, and retire the stock home video | Yes |
| D3 | Imagery approach | Option 1 now, option 2 later if wanted |
| D4 | Allow clearly labelled *illustrative* charts on service pages, plus real-data charts from the case figures | Yes |
| D5 | Magenta reserved for human checkpoints and approvals across all diagrams | Yes |

Once D1–D5 are decided, phase 1 starts with a single style-frame page for your sign-off. No live page changes until you approve it.
