# 05: Front-end engineering (weight, speed, rendering, code quality)

Reviewer: principal front-end engineer. Scope: the visual rollout, `git diff aa435a9..1805348` (18 files, +1,707 / −276), with :4190 (new) compared against :4173 (live).
Evidence: `docs/council-2026-11/shots-frontend/`. Scripts and raw data: `docs/council-2026-11/scripts/` (`fe-weight.mjs` → `weight.json`, `fe-perf.mjs` → `perf.log`, `fe-lcp-phone.mjs`, `fe-frames.mjs`, `fe-shots.mjs`, `fe-icons.mjs`).

## 1. Score and verdict

**Score: 6.5 / 10. Verdict: SHIP WITH FIXES.**

The new visuals are cheap where it counts. Load metrics don't move, CLS is zero (case pages actually got better), the whole site is still one CSS file and one JS file, the pages are CSP-clean, and every drawing shows complete without JavaScript or with reduced motion. Points are lost for three things:
- **Draw-on has two real defects.** Diagrams print blank, and the animation drops frames on mid-range CPUs.
- **How we work is a separate implementation,** built on a different notation, motion system and mobile strategy.
- **The rollout adds layers without paying down the old ones.** It adds a fifth CSS override generation, a second icon table that draws "the same" icons differently, and leaves dead code behind. It also adds no tests at all.

## 2. In sync? (in the code)

**How we work: no.** It is a parallel implementation, not the kit.
- `/how-we-work/#workflow` is drawn by `motion.mjs → assembly()` with the **legacy blueprint primitives**: `svg`, `text`, `balloon`, `leader`, `span` and `tie` from the top half of `bp.mjs`. It is styled by `blueprint.css`, `v3.css` and `v4-org.css`, which together hold 22 `.xp*` rule blocks. It is animated by CSS scroll-driven animation plus a block in `ui.js`.
- The service pages use `ksvg()` / `kfigure()` from the bottom half of the same file, styled by `v5-kit.css` and animated by `kit.js`.
- So the two notations share no node vocabulary. On How we work, a human approval is a 10 px white square (`bp-hold`). In the kit it is the magenta `K.check()` checkpoint. There are no gradient gates and no step cards with phase edges. Below 64em the drawing is hidden and replaced by the stage list, while kit figures get a designed phone drawing (`blueprint.css` now has to special-case this with `.bp:not(.bp--kit)`).
- The diagram squad's log says this explicitly: "How we work: Untouched".
- Evidence: `shots-frontend/hww-workflow-1440.png` next to `oso-measurement-1440.png` or `mo-kit-1440.png`.

**Home: partly.**
- The Proof section uses the shared `proofCard()` and `caseChart()`, the same components as the case, service and industry pages. That is genuinely shared code.
- Home has no kit diagram. Its "how" band is copy plus buttons, with no visual from the kit.
- `home()` selects the lead figure with a string literal (`h.value === '1.9x'`) and re-declares its own `pad()`.
- The same 99% reach figure appears twice on the page: as a proof-card stat and as a bar in the chart beside it (`shots-frontend/home-proof-1440.png`).

**Across pages:**
- The proof module and charts are one implementation everywhere (good).
- Icons are not. See finding M4.

## 3. Measurements

### Weight (HTML per page; CSS and JS bundles). Raw bytes, plus gzip as an approximation; the server sends Brotli.

| | Live :4173 | New :4190 | Change |
|---|---|---|---|
| CSS bundle | 133.9 KB / 25.0 KB gz | 147.9 KB / 27.7 KB gz | **+14.0 KB raw (+10.4%), +2.8 KB gz** on every page |
| JS bundle | 78.4 KB / 24.2 KB gz | 79.5 KB / 24.6 KB gz | +1.1 KB (kit.js) |
| All 41 sitemap pages, HTML | 1,845 KB / 385 KB gz | 2,040 KB / 418 KB gz | +10.6% raw, +8.6% gz |
| Service pages with a kit figure (6) | 47.7–54.4 KB | 67.9–77.5 KB | **+15 to +25 KB raw (+28% to +53%), +2.3 to +4.2 KB gz** |
| Home | 47.3 KB | 51.1 KB | +3.8 KB |
| Case pages | 42–45 KB | 43–48 KB | +0.7 to +2.7 KB |
| How we work | 55.9 KB | 56.3 KB | +0.5 KB (unchanged drawing) |

SVG count per page:
- Marketing operations goes from 216 to 507 SVG child elements, and from 856 to 1,151 DOM nodes.
- Each kit figure ships **both** the desktop and the phone SVG to every device. One of the two is always `display:none`.
- Marketing operations has 28 `filter="url(#…-dp)"` references, each a two-pass `feDropShadow`.

### Speed (lab, median of 3, Chrome headless; desktop 1440 unthrottled, phone 390 at 4x CPU)

The machine is shared with other reviewers. CPU load was about **60%** during the runs, and 30 Chrome processes were active. The phone numbers are dominated by noise. For example, the unchanged How we work page measured TBT 99 ms on live and 362 ms on new, and live `/case-studies/` hit TBT 1,211 ms in one run. Some phone LCP samples returned 0. Treat differences under about 500 ms (LCP) and 300 ms (TBT) as noise.

| Desktop 1440 | LCP live → new | TBT live → new | CLS live → new (load + full scroll) |
|---|---|---|---|
| / | 832 → 836 ms | 0 → 7 | 0 → 0.0009 |
| /how-we-work/ | 728 → 660 | 0 → 12 | 0.0009 → 0.0009 |
| /what-we-do/marketing-operations/ | 820 → 1,080 | 0 → 0 | 0 → 0.0001 |
| /what-we-do/media-planning-operations/ | 720 → 784 | 10 → 0 | 0.0009 → 0 |
| /case-studies/urology-…/ | 1,340 → 636 | 0 → 0 | **0.0218 → 0** |
| /case-studies/ | 600 → 552 | 0 → 0 | 0 → 0.0001 |

- **No measurable regression.** On every page the LCP element is the hero (a `DIV` or `H1`), never a new visual, because the visuals sit below the fold.
- **CLS:** zero in practice on all pages, including during a full scroll. The draw-on uses `transform` and `opacity` only, so it causes no layout shift.
- **One small improvement:** case pages lost a 0.022 shift that came from the old navy `.case-results` strip.

### Rendering: the draw-on animation (desktop, 4x CPU, 3 s after the figure enters view, 3 runs)

| | Frames in 3 s | p95 frame | Frames over 33 ms |
|---|---|---|---|
| Marketing operations kit figure, motion on | 122–138 (about 43 fps) | 50 ms | 12–15 |
| Same figure, reduced motion | 157–180 (60 fps) | 17 ms | 1–3 |
| /ai/ kit figure, motion on | 121–132 | 33–50 ms | 12–20 |
| /ai/ kit figure, reduced motion | 176–182 | 17 ms | 0–2 |

## 4. Top findings, by severity

No blockers.

### Major

**M1. Kit diagrams print, and save to PDF, as empty frames.** Pages: all 7 service, EventOps and AI pages.
- **Evidence:** `shots-frontend/mo-kit-print-before-scroll.png` and `mo-print.pdf`. In print media, the first `.k-in` group has computed `opacity: 0`.
- **Cause:** `kit.js` adds `k-armed` to every figure below the fold on load, and nothing un-arms it for print. B2B buyers print or save service pages for procurement packs, so this is the moment that matters.
- Any capture that doesn't scroll also gets the empty frame: link-preview and screenshot services, and a reader who jumps to `#measurement`.
- **Fix:** in `v5-kit.css`, add `@media print { .k-armed .k-in, .k-armed .k-draw { opacity:1; transform:none; stroke-dashoffset:0; transition:none } }`. Also add `addEventListener('beforeprint', …)` in `kit.js` to add `is-in` to every armed figure.

**M2. Draw-on drops to about 43 fps on a mid-range CPU.**
- **Evidence:** the table above, from `scripts/fe-frames.mjs`.
- **Cause:** up to 62 `<g class="k-in">` groups animate `opacity` plus `transform: translateY` with `transform-box: fill-box`, staggered over about 2.7 s (30 hard-coded `.kd-N` delays). Many of these groups contain the two-pass `feDropShadow` filter. SVG children are not composited, so every frame repaints the whole SVG and re-runs the filters.
- **Fix, cheapest first:**
  1. Animate `opacity` only, with no `translateY`, on the filtered groups.
  2. Cut the stagger to about 8 steps.
  3. Move depth out of per-node filters: use one shadow on `.k-frame`, or a flat offset rect like the `system()` plate already does.
  4. Optionally fade the whole `<svg>` as one composited layer and keep only the `.k-draw` path stroke animation.

**M3. How we work, the page the owner asked about, is a parallel implementation.**
- **Evidence:** section 2, plus `shots-frontend/hww-workflow-1440.png` against `oso-measurement-1440.png`.
- **Cost:** two diagram notations in one file (`bp.mjs`, lines 1–123 legacy and 124–355 kit). Three motion systems:
  - `v3.css` scroll-driven animation plus a `ui.js` block (How we work)
  - `kit.js` (kit figures)
  - a dead `data-bp-draw` block in `ui.js`
- Two mobile strategies (a hidden drawing with a text list on How we work, a designed phone SVG on kit figures), and three CSS files of `.xp` rules that only this page uses.
- **Fix:** redraw the assembly with `ksvg()`. The parts map directly: stage slabs become `K.step` with phase edges, approvals become `K.check`, the release becomes `K.gate`, Cortex and the platform become `K.system`, and the return path becomes `K.ret`. Give it a phone drawing and keep the stage list as the text equivalent. Then delete the legacy half of `bp.mjs` (`figure`, `box`, `hold`, `gate`, `zone`, `fitCheck` are already unused outside `motion.mjs`), the `.xp`, `.bp-*` and `.bp-armed` rules, and the `ui.js` draw block.

**M4. Two icon tables draw "the same" icon differently.**
- **Evidence:** `scripts/fe-icons.mjs`. `components.mjs` has 64 icons and `bp.mjs` has 26. They share 20 names, and **15 of the 20 have different path data**: approval, shield, calendar, crm, qa, analytics, doc, person, play, search, sms, web, spark, route, target.
- On the AI page, for example, the "approval" or "shield" icon in a card tile is not the one in the diagram beside it. This is exactly the kind of mismatch the owner's "in sync" question is about.
- **Fix:** move to one `src/templates/icons.mjs` that exports the path table. `icon()` (HTML) and `K.icon()` (SVG) both render from it. Add a unit test that every name used in `drawings.mjs` exists in it.

**M5. No tests for the new code, and the real-data charts fail silently.**
- The diff touches no file in `tests/`. Nothing tests:
  - `caseChartData`, which runs 11 regex specs against free text
  - `proofCard`
  - `barRows` scaling and diverging maths
  - `kit.js` arming
  - the mobile/desktop switch
- QA only covers them indirectly (text-equivalent check, word cap, the `svp__feat` class).
- `caseChartData()` returns `null` when a pattern stops matching. That is the right fallback, but it is **silent**: if an admin edits "99% reach and 94% engagement…", the home and case charts disappear with no build warning, no test failure, and nothing in `/readyz`. On home, the layout then changes shape (`home-proof--chart` drops).
- **Fix:**
  1. `console.warn` in the build when a spec in `CASE_CHARTS` yields `null` (the `bp.mjs` `fitCheck` pattern already exists for this).
  2. Add a `charts.test.mjs` asserting that every `CASE_CHARTS` slug renders from the `content/` seed, that `CASE_CHARTS` plus `CASE_CHART_SKIPS` covers every case slug, and that the bar widths are correct for the diverging and `scale:100` cases.
  3. Add a qa.mjs check that print media shows `.k-in` at opacity 1 (guards M1).

**M6. CSS: a fifth override generation, with nothing retired.**
- The bundle concatenates 18 files in order: tokens → base → … → v3 → blueprint → v4-×7 → v5-kit → v5-proof.
- `v5-proof.css` says it is "loaded last, so it overrides earlier card and stat rules". It redefines design tokens in its own `:root` (`--sh-1..3` already exist in `tokens.css`, with different values). Selectors now have rules in several files:
  - `.card`: 3 files
  - `.stat__value`: 5 files
  - `.icon-tile`: 6 files
  - `.phase-tabs__tab`: 2 files
- Dead rules ship on every page:
  - `.case-results`: 33 selector references; the component is no longer rendered, and the proof log says so
  - `.proof-feature`, `.svp__figs`, `.svp__metric`, `.svp__value`
  - `.bp-armed`, `.bp-d`, `.bp--draw` (no `figure({ draw:true })` caller is left)
- Dead JS ships too: the `ui.js` `data-bp-draw` block, which `kit.js` copies almost line for line. `explode.js` plus GSAP are still built even though "no page sets motion: true".
- **Fix:**
  - Fold `--sh-*`, `--r-card` and `--r-panel` into `tokens.css`.
  - Merge the `.card`, `.stat__value` and `.icon-tile` rules into `components.css`.
  - Delete the dead selectors and JS listed above, and drop the motion vendor files from `build.mjs`.
  - That should more than pay back the +14 KB. Next, consider `@layer` (tokens, base, components, pages, overrides) so that ordering stops being the override mechanism.

### Minor

**m1. The same chart is implemented twice on the same page.**
- Strategy & Orchestration has a lift chart in the kit's measurement drawing (`drawings.mjs`) and another in the Illustrative band (`charts.mjs` `liftChart`). They differ in line treatment, label set and badge wording.
- Media Planning likewise has kit mini flighting and pacing charts plus `flightChart`.
- Evidence: `oso-measurement-1440.png` and `oso-liftchart-1440.png`; `mpo-kit-1440.png` and `mpo-flightchart-1440.png`.
- **Fix:** one illustrative-chart primitive used in both places, or drop the band where the drawing already makes the point.

**m2. The kit lost the label-overflow guard.**
- The legacy `box()` warns at build time when text overruns its box (`fitCheck`). The kit's `step`, `system`, `channel` and the rest don't, so the next copy edit can overflow silently. The squad found and fixed overlaps by eye, according to their log.
- **Fix:** run the same approximate width check inside the kit node helpers.

**m3. Every device pays for both drawings.**
- Each kit figure ships its desktop and phone SVG together (about 20 KB raw of the service-page increase). That is acceptable with Brotli (+2–4 KB on the wire), but it doubles parse and DOM: 1,151 nodes on Marketing operations.
- **Fix, optional:** `content-visibility: auto` with `contain-intrinsic-size` on `.k-frame` and the chart bands. That defers style and layout until needed, at no markup cost.

**m4. Fragile spots in templates.**
- `kfigure` injects classes with `desktop.replace('class="k-svg ', …)`. Pass `cls` through `ksvg` instead.
- `motion.mjs` `faceName` escapes only `&`. Use `escape()` like the rest of `bp.mjs`.
- `r1` is duplicated in `charts.mjs` and `pad` in `pages-home.mjs`.
- Home picks its lead figure by the literal `'1.9x'`.
- The `segment-led-hcp-journeys` spec builds the same 4-group regex four times.
- None of these breaks today, but each breaks quietly on a content edit.

**m5. Home proof shows 99% twice.** It appears as a stat in the card and again as the first bar beside it, and the chart card stretches to the card's height with a lot of empty space (`home-proof-1440.png`). **Fix:** drop the 99% stat from the card's `figures` when the chart renders, or pair the chart with the stats instead.

## 5. What is genuinely strong

- **Progressive enhancement done properly.** Drawings are complete without JS. `kit.js` never arms a figure already in view (so there is no empty flash), and reduced motion is honoured in both JS and CSS.
- **Strict CSP is kept.** Bars use SVG width attributes rather than inline styles, delays are classes, and icon colour uses the `color` attribute.
- **Per-SVG ids from `uid()`,** so defs never collide on pages with several figures.
- **Real-data charts fail safe** rather than showing a stale number, and every skip is documented in `CASE_CHART_SKIPS`.
- **`proofCard()` is one component** used on home, service, industry and case pages.
- **Still one CSS and one JS request.** No load-metric regression, zero CLS, and case pages improved.
