# Diagram squad log (23 Nov 2026)

Scope: diagram kit v2 and the seven light drawings, following `00-rules.md` and style frame v1 §02–04.
No commits. No changes to heroes, pages-*.mjs, components.mjs or v5-proof.css.

## Files changed
| File | Change |
|---|---|
| `src/templates/bp.mjs` | Appended **kit v2**: `ksvg()`, `kfigure()`, `KC` colours, line icons, and per-SVG helpers (`step`, `system`, `channel`, `chip`, `team`, `check`, `gate`, `output`, `exit`, `zone`, `flow`, `active`, `ret`, `branch`, `merge`, `junction`, `clabel`, `badge`). The legacy blueprint exports stay unchanged, because `motion.mjs` (the How we work assembly) still imports them. |
| `src/templates/drawings.mjs` | Rewritten. All seven drawings now use kit v2, and each has a desktop SVG plus a designed phone SVG. The exported function names, arguments, captions and text equivalents are unchanged. |
| `src/assets/css/v5-kit.css` | Kit CSS: the white frame card, the desktop/phone switch at 64em, type roles (`.k-t`, `.k-s`, `.k-cp`, `.k-gate`…), the draw-on states and the stagger delays `kd-0…30`, and the reduced-motion still. The text equivalent of kit figures is visually hidden at every width. |
| `src/assets/js/kit.js` | Arms `[data-k-draw]` figures only when motion is allowed and IntersectionObserver exists. Each figure draws on once as it enters view. A figure already in view on load is not armed (no empty flash). |
| `src/assets/css/blueprint.css` | Drawing rules only: the "hide below 64em / show text list" rule now applies only to `.bp:not(.bp--kit)`, i.e. the How we work assembly, which keeps its current mobile behavior. |
| `docs/visual-rollout/shoot-diagrams.mjs` | Screenshot script (figure crops at 1440/390, motion and reduced motion). |

## Kit v2 rules as implemented
- **Colour:** cyan `#007FA3` is flow; the gradient is used only on release gates, the release path and the release-zone edge; magenta is used only by `check()` (human checkpoint or approval); blue `#003EA1` is systems and platforms (stacked plate). Phase edges: plan blue, build cyan, run violet `#6B3FB0`. The run tint is violet, not pink, so magenta stays exclusive.
- **CSP:** no style attributes. Icon colour uses the SVG `color` presentation attribute, and the draw-on delay is a class, not `style="--d"` as in the style frame.
- **Depth:** a two-layer drop-shadow filter defined per SVG (ids from `uid`, so they never clash).
- **Motion:** `.k-in` groups fade and rise, and `.k-draw` paths draw on with `pathLength=1`. With no JS or reduced motion, the drawing is complete at once (the figure is never armed, plus a CSS reduced-motion override).
- **Accessibility:** both SVGs are `aria-hidden` and `focusable=false`. The `.bp__text` equivalent stays in the DOM and is read at every width (the qa.mjs check "Every blueprint drawing has a text equivalent" still applies).

## Drawing by drawing (before → after)
**D-06 Release gates, Campaign Operations (`activation`)**
- Before: 30 px gates on a hairline, a 10 px black approval square, identical boxes, hidden on phones.
- After: a faithful port of the approved style-frame redraw (1260×470). 68 px gradient gates G1–G3 sit in a gradient-edged "Stage 06" release zone on a gradient release path that draws on. The release approval is a 52 px magenta checkpoint. The four outlets are channel cards with icons, Optimize has room for its three actions, and the return loop is dashed slate. The phone version is the style frame's vertical drawing (340×1050).

**D-08 System context, Marketing Operations (`systemContext`)**
- Before: "SpotMe" was clipped at the canvas edge, "Engagement data" collided with the connector, the consent label crossed the zone border, the tall Marketing automation box was empty, and ownership was a near-invisible tint.
- After: three strong ownership planes (Indegene cyan, client blue, third party dashed neutral) with header labels. Systems are blue stacked plates with icons; channels are channel cards (the event platforms list wraps to two lines inside the card, so nothing is clipped). The consent check is a gradient gate "C" sitting on the audience flow, fed from the Consent plate by an elbow connector. Its label sits in the empty gap below, clear of the zone borders. "Engagement data from channels and events" sits to the right of its vertical connector in empty third-party space. Marketing automation now carries "Sends messages and places media". MLR approval gets a small magenta checkpoint on the Client review system plate. On the phone: three stacked planes, with connector strips between them that list each flow.

**D-07 Three ways we measure, Strategy & Orchestration (`measurement`)**
- Before: boxes and arrows for three instruments that are naturally charts.
- After: three cards. Test versus control is a lift chart: a matched band before launch, a launch marker, test diverging from control, and a "Lift" bracket. Digital Rep Equivalence shows channel cards merging into a blue DRE model plate, then a midnight "Rep-call units" output. Channel effectiveness is horizontal contribution bars leading to Scenario analysis. Charts carry an "Illustrative" badge, have **no numbers on any axis**, and keep "Segment sizes are illustrative, not results." The phone version stacks the three cards.

**D-12 Each response decides the next touch, Omnichannel Activation (`fieldHandoff`)**
- Before: lanes were text labels only, inputs joined on a grey bus, the safety exit was dashed (read as optional), and there was an orphan note.
- After: tinted Digital and dashed "Your field team" swim lanes, and inputs with channel icons on a cyan merge. The rep's decision is now a **magenta checkpoint "Rep decides"** (the key human control). Logged in CRM is a system plate that feeds the plan. The safety exit is a solid slate path into a solid, shield-marked exit card, with "Any channel can receive one." placed on that path. On the phone, the lanes stack and both lanes feed the plan at the bottom. The field branch crosses the digital connector with a white bridge, and the exit runs down the left edge.

**D-13 Media planning and operations (`mediaFlow`)**
- Before: four equal boxes in a row, the hold square floating with its label away from it, channels as text.
- After: phase-coloured stage spans (03 plan, 06 build, 07 run) and numbered step cards with icons. "Creative approved in your review system" is a magenta checkpoint with its label directly beneath it. Buy has five channel chips (programmatic, EHR, search, social, endemic HCP), Traffic has a check list, and Plan and Optimize get small **illustrative** flighting and pacing-against-budget charts (badged, no axis numbers). The return loop runs under everything. The phone version is a vertical chain with chips and a pacing chart.

**D-09 Where AI works, and where people decide, AI & Cortex (`aiLayers`)**
- Before: empty white rails, 1 px ties, 10 px checkpoints, no Cortex presence.
- After: filled cyan layer bands. Lit cyan pills mark each stage where a layer applies, and faint dots mark where it does not. Ties break naturally behind the bands. Stage cards carry phase edges, and stage 01 is a dashed "People-led" card. The "People approve" rail has 36 px magenta checkpoints at the five approval stages. "Approved sources only" and "Exceptions escalate to a named role" are magenta checkpoints inside their layers. The release approval connects to a midnight "HCP and patient channels" output. On the phone: one row per stage (stage card, then layer pill), with checkpoints under the rows they belong to.

**D-11 Event operations, EventOps (`eventOps`)**
- Before: three rectangles of bulleted SVG text, plus a five-box chain.
- After: a time axis with an "Event day" marker over three tinted phase planes (before, during, after). Each item has an icon. "Speaker materials routed through your review" is marked with a magenta checkpoint ("Approved before the event"), and the field-team handoff gets a people icon and "Stage 08 · Field". The follow-up loop has typed nodes: an Event output, channel cards, a dashed team node and a Next event step, with a dashed return. On the phone, a vertical timeline spine with the event-day marker runs beside the stacked planes, then the loop.

## How we work
Untouched (`motion.mjs`, `.xp` CSS). The assembly still renders and animates, and its mobile list still applies, because the 64em hide rule now excludes only kit figures. Checked in screenshots and by qa.mjs.

## Verification
- Isolated build: `CONTENT_SOURCE=files OMMO_OUT=diagrams node src/build.mjs --production`, served on :4191.
- Screenshots: `docs/visual-rollout/shots-diagrams/` (desktop-1440, mobile-390, reduced-1440, reduced-390) for campaign-operations, marketing-operations, strategy-orchestration, activation, media, ai, eventops and how-we-work. Overlaps found and fixed: the field note crossed the CRM→plan arrow; the "Programmatic" chip was too tight; phone strip text ran into the third-party plane; the phone badge collided with the title; unlit dots sat under checkpoint labels; there was no phone connector into the field lane. The script also reports horizontal scroll: none.
- Tests (final code):
  - `node --test tests/*.test.mjs`: 125 pass, 0 fail, 1 skipped.
  - `node tests/offer-scroll-e2e.mjs .out-diagrams`: 36 passed, 0 failed.
  - `tests/qa.mjs` on a review build (`OMMO_OUT=diagrams-review`, `QA_PORT=4193`, `CONTENT_SOURCE=files`): **150/150**. The report is in `.out-diagrams-qa-artifacts/QA-REPORT.md`.
    - A first run against the production build fails "sitemap 200" and the `/design-system/` tooltip check, because production builds have no `/design-system/`. That is expected; use the review build.
    - That first run also showed the 850-word cap on `/what-we-do/omnichannel-strategy-orchestration/` (858), because `innerText` counts SVG labels. I trimmed redundant words in the measurement drawing ("Matched", legend wording, a duplicate "Modeled", "per program"), and the caption is back to its original wording. The page is now under the cap.
- Watch-out for future edits: any new words inside a drawing count toward that page's 850-word cap.

## Notes for the other squad or the owner
- None of the proof squad's files are needed. The kit uses its own inline icon paths (the same shapes as style-frame §07), so it does not depend on the icon v2 work in components.mjs.
