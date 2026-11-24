# Fix squad A (diagrams): log, 24 Nov 2026

Base: f6c6bda. Rules: `10-fix-round-rules.md`, `00-rules.md`, the council verdict and reports. No commits, dist/ untouched, :4173 and :4190 untouched, local-data/ untouched.
Build: `OMMO_OUT=fixa node src/build.mjs --production`, served on :4195 with a fresh tmp `DATA_DIR`. Review build `.out-fixa-review` for qa.mjs.

## Files changed (all in squad A ownership, plus one new test file)
| File | Change |
|---|---|
| `src/templates/bp.mjs` | Kit only. The legacy blueprint half (`svg`, `text`, `box`, `hold`, `gate`, `balloon`, `leader`, `span`, `tie`, `zone`, `figure`, `fitCheck`) is deleted: nothing uses it any more. Depth is now a flat two-layer offset shade (`K.shade`) instead of the `feDropShadow` filter. Line heights per role, with tighter ones for phone drawings (`w < 600`). A midnight palette (`ksvg(..., { dark: true })`). `step({ dashed })` for team-run stages. `K.card()`. Two icons added (`brief`, `build`). `kfigure` always has an id and renders a hidden "Show as list" button with `aria-expanded` and `aria-controls` pointing at the text equivalent. |
| `src/templates/motion.mjs` | Rewritten: `assembly()` draws How we work with the kit (see below). |
| `src/templates/drawings.mjs` | Filters replaced with the shade. Re-flow for the larger type (Campaign Operations release zone and outlets, Media chips, DRE plate, EventOps wrap width, AI pill line height). Marketing Operations: the consent "C" gate diamond is now a blue system node ("Consent", fed by the consent plate). New `homeRun(c)`. |
| `src/templates/pages-org.mjs` | `howWeWork` only: the section gets the `hww` class. |
| `src/assets/css/v5-kit.css` | Type roles raised (desktop minimum 14 units = 12.1 px at 1440; phone minimum 12.75 units = 12.4 px at 390). Desktop frame bleeds by its padding so the drawing spans the text column (scale 0.80 to 0.86). "Show as list" button and list reveal on phones. Draw-on is opacity-only, in 8 delay steps. Print reset. Forced-colours rule. Dark variant. |
| `src/assets/css/blueprint.css` | Removed the legacy SVG, draw-once and pink `.xp-ph--run` rules and the "hide drawing below 64em" rule. The AI page scenario checkpoint (`.scn__steps li.is-check`) is now the magenta checkpoint (rounded square, magenta edge, approval mark) instead of the black square. New How we work block: pin, scroll-driven assembly, beat list, violet run phase in the stage list, print reset. |
| `src/assets/js/kit.js` | Shows the list button and toggles it (`aria-expanded`, label). IntersectionObserver uses `threshold: 0` and completes figures scrolled past. A `beforeprint` hook completes every armed figure. |
| `tests/kit.test.mjs` (new) | Every figure: two aria-hidden SVGs, a list button tied to the text equivalent, no filters, no style attributes. Magenta is drawn only by checkpoints. Phone and dark variants. |
| `docs/visual-rollout/shoot-fix-a.mjs`, `fixa-measure.mjs`, `fixa-print-forced.mjs` | Screenshot, label-size and print/forced-colours scripts. |

## 1. How we work on kit v2 (must-fix 2)
- Same idea and content: one campaign, nine stages in three phases, AI inside the work, on your platforms, and results feed the next brief.
- Desktop (1260 wide): three tinted phase planes with step cards. Each card has a number, an icon and a phase edge (plan blue, build cyan, run **violet**).
- Stage 05 (with Indegene's Content team) and 08 (your field team) are dashed team cards. 08 stacks under 07, as before.
- **Magenta checkpoints:** "Brand approves the plan" sits between Plan and Build, and "Release approval" sits in the release zone.
- **Gradient release gates:** G1 to G3 sit in a gradient-edged "Release gates" zone on a gradient release path.
- Dotted ties run from every AI stage to a blue **Indegene Cortex** system plate. Stage 04 is the blue platform plate, with the platform names.
- The dashed return path runs over the top: "Results feed the next brief and segmentation."
- **Motion:** the owner-approved CSS scroll-driven assembly is kept: same mechanism (sticky pin, `view-timeline`, no GSAP, no JS measuring) and the same beat list. Now the phases slide together, then the approvals and gates drop in, Cortex and the platform plate rise, and the return path appears.
  - Fixed per-group offsets are used, so the `attr()`/`ui.js` offset fallback is no longer needed.
  - Where scroll timelines don't exist, the shared kit draw-on applies.
  - Reduced motion, no JS and print show the finished drawing.
- **Phone:** a designed vertical drawing with the same parts. Phase planes, checkpoints, a vertical release zone with gates and approval, a spark mark on AI stages, the Cortex and platform plates, and the return path on the left edge.
  - The figure has its own text equivalent (phases, approvals, gates, Cortex, platform, return path) and "Show as list". The stage list below stays.
- The stage list's run phase border is now violet.

## 2. Magenta audit (must-fix 3, squad A part)
- AI page black-square scenario checkpoint → magenta checkpoint (blueprint.css).
- In every drawing, magenta is now drawn only by `K.check()` (ring and face, always with the approval mark). The AI "People approve" rail is a checkpoint rail. `tests/kit.test.mjs` asserts this for every figure.
- Gradients (which end in magenta) are used only on gates, the release path and the release-zone edge.
- The pink run tint in the old assembly and its CSS are gone.

## 3. Readability (must-fix 4)
Measured with `fixa-measure.mjs` (font size × SVG scale):

| Width | Smallest label, before | Smallest label, after | Pages |
|---|---|---|---|
| 1440 | 9.6 px | 12.1 px | All 9 drawings, including How we work and home |
| 390 | 11.7 px | 12.4 px | All 9 drawings |

Titles are 14.7 px (desktop) and 15.6 px (phone).

"Show as list" on phones: a `<button aria-expanded aria-controls>` that reveals the existing `.bp__text`.
- Without JS, the button stays `hidden` and the list is visible on phones.
- The list is in the accessibility tree at every width, so it is read once.
- The button is hidden at ≥ 64em and in print.

## 4. Print and forced colours (must-fix 5)
- **Print:** `@media print` completes `.k-in`/`.k-draw`, shows the desktop drawing plus the visible list, drops the pin height on How we work, and keeps the dark frame's ground (`print-color-adjust: exact`). kit.js also completes figures on `beforeprint`.
  - Checked by loading each page without scrolling (figures armed), then print media: hidden groups = 0 on all 5 pages.
  - PDFs: `shots-fix-a/print--*.pdf`. Rendered print media: `print-media-794--*.png`.
- **Forced colours:** `.k-frame { forced-color-adjust: none; background: #fff }`, with the dark variant on `#0A1530`, as in 04-accessibility M1.
  - Checked with dark and light forced colours: the frame keeps its ground and labels keep their authored fills (`forced-dark--*.png`, `forced-light--*.png`).

## 5. Should-fix
- **Marketing Operations:** the Cortex audience flow passes a blue "Consent" system node, not a gate diamond. On the phone, a blue system tile replaces the "C" diamond.
- **Draw-on performance:**
  - No `filter=` anywhere in kit output (the test asserts it).
  - Groups animate opacity only (no transform, no `transform-box`).
  - The stagger is cut from 30 to 8 steps.
  - How we work animates only plain groups (opacity and transform).

## 6. Home "How it runs": `homeRun(c)`
- A dark (midnight) strip, 1260×252.
- Four release lines (Email, Web and portals, Media, Events) merge into Build ("Indegene Cortex helps draft and route").
- They pass G1 Proof, G2 Render and QA and G3 Consent in a gradient "Stage 06 · Same checks, every release" zone, then a magenta "People approve / Your teams decide" checkpoint, then the "HCP and patient channels" output.
- Phone version: 340 wide, vertical.
- It has a text equivalent and "Show as list".
- `pages-home.mjs` already calls `drawings.homeRun(c)` when it exists (inside `.home-run__fig`, after the h2), so the home page renders it with no edit to that file. Previewed on the real home page: `*--home-run*.png`.

## Verification
- `node --test tests/*.test.mjs`:
  - First run: 138 pass, 0 fail.
  - Final run: 147 tests, 145 pass (9 of them the new kit tests), 1 skipped (pre-existing), 1 fail.
  - The failure is `parent alignment … urology '1.9x'` in `tests/unit.test.mjs`, which another squad edited at 15:52, along with `pages-proof.mjs`. It concerns case content, not squad A's files.
- No horizontal scroll at 320 on all 9 pages with drawings. The shoot script reports no console errors.
- `node tests/offer-scroll-e2e.mjs .out-fixa`: 86 passed, 0 failed.
- qa.mjs on the review build `.out-fixa-review`: **130/130** with handoff 0 applied. The unpatched qa.mjs stops at the How we work checks, because they query the old `.xp__pin`/`.xp-slab` markup.
- Screenshots are in `docs/visual-rollout/shots-fix-a/`:
  - `desktop-1440--*`, `mobile-390--*`, `reduced-1440--*`, `reduced-390--*`, and `*-list.png` (list open)
  - `desktop-1440--how-we-work-track{5,30,45,65,100}.png` (scroll-driven frames)
  - `reduced-1440--ai-scenario-checkpoint.png`, plus the print and forced-colours files

## Handoffs (other squads' or the integrator's files)
0. **tests/qa.mjs (integrator, required):** apply `docs/visual-rollout/fix-a-qa-handoff.patch`. It makes 6 selector changes in the How we work checks: `.xp__pin` → `.hw-pin`, `.xp__inner` → `.hw-inner`, `.xp-slab`/`xp-slide` → `.hw-part--plan`/`hw-left`, `.xp-svg *` → `.hw-svg *`, and `.xp-slab, .xp-section` → `.hw-part`. The checks and their intent are unchanged.
1. **v5-proof.css (squad B):** add the forced-colours rule for charts: `@media (forced-colors: active) { .chart-card svg.chart { forced-color-adjust: none; background: #fff; } }` (04-accessibility M1).
2. **Magenta outside approvals, not in my files:** `components.css` `.video__play` (magenta background); `v4-offer.css` `.offer-card__arrow` (squad C); `pages-services.css:45` old `.scn__steps li.is-check` rule (now overridden by blueprint.css, so it can be deleted).
3. **Dead How we work code (integrator):**
   - `v3.css` lines 78–152 (`.xp__pin`, `.xp__steps`, `.xp-svg`, `.xp-*` keyframes), apart from the `.xp`, `.xp__head`, `.xp__title`, `.xp__lede` and `.xp a` rules, which are still used.
   - `v4-org.css` `.xp .xp__pin` (lines 37–40) and `.xp-svg` rules (lines 102–104).
   - The `ui.js` `[data-xp]` block can shrink to the `--hdr-h` ResizeObserver; the offset copying is unused.
   - `explode.js` (not in jsOrder) is dead.
   - Optionally the `.org-stages__phase--run` pink in v4-org.css; it is overridden on the page.
4. **Home:** `.run-lines` stays under the drawing. If the band feels long, the integrator may drop the first two lines, which the drawing now shows.
5. **Kit/chart breakpoint (04 m4):** kit drawings switch at 64em, charts at 40em. Not changed.
