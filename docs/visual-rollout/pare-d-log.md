# Pare-back squad D (diagrams): log, 24 Nov 2026

## Brief
The owner says the pages feel "educational", not enterprise. Every diagram had to get quieter and more premium, while keeping the fixes: labels at least 12 px, phone versions, "Show as list", print, forced colours, reduced motion, and magenta only for approvals.

## Files changed (all squad D's)
- `src/templates/bp.mjs`: the kit now has a quiet treatment.
  - White nodes with hairline borders and no depth shades.
  - Systems are white cards with a cooler hairline. The blue plates and icon tiles are gone.
  - Channel and chip icons are small and muted (slate), with no cyan tiles.
  - The result node uses a very light neutral face, not midnight.
  - The exit node is a slate outline.
  - Flow lines are 1.5 units wide, with smaller arrowheads and round junction dots.
  - The release zone has a gradient hairline and no fill.
  - Phase tints are very faint and used only on How we work. Other zones are hairline outlines.
  - Checkpoints and gates are smaller and flatter, with lighter halos.
  - The badge helper and the zone-fill gradients were removed.
- `src/templates/drawings.mjs`: every drawing was redrawn with fewer words and more space.
  - **Campaign Operations (release gates):** Intake, then Build, then G1 Proof, G2 Render and QA, G3 Consent, then Release approval (magenta), then four channels, then Optimize, plus the return path.
  - **Marketing Operations (system context):** three hairline lanes, titles only, one-word connector labels. "Consent checked before each audience" is now a small arrow inside the client lane. The MLR checkpoint stays on the client review system.
  - **Strategy (measurement):** REBUILT. It is now a calm diagram of the three instruments: Program data feeds Test versus control (Experiment), Digital Rep Equivalence (Modeled) and Channel effectiveness (Modeled). Each produces its own output (Incremental Rx or revenue, Rep-call units, Share of incremental sales), and all three feed Next plan. No curves, bars, axes or "Illustrative" badges.
  - **Activation (field handoff):** hairline lanes and shorter labels. The safety exit is kept.
  - **Media:** the flighting bars, pacing chart and channel chips were removed. It is now four steps with Creative approved (magenta) and the return path.
  - **/ai/:** AI blocks are light cyan with dark text (they were solid cyan). The layer bands are hairline outlines. The decorative dots were removed. The "People approve" rail is now a neutral hairline, so it is no longer magenta.
  - **/eventops/:** a hairline timeline with an event-day dot, hairline phase lanes, and small cyan bullets instead of 12 icon tiles. The review item keeps its magenta checkpoint.
  - **homeRun:** quieter labels. This drawing is not rendered on home at present (`pages-home.mjs` does not output it).
  - Every list text kept its detail. Some list entries gained the detail that left the canvas, for example vendor examples and "Field coverage stays with your team".
- `src/templates/motion.mjs` (How we work): kept the kit assembly.
  - Cards keep thin phase edges and faint phase planes, the one richer visual on the site.
  - Stage icons were removed. The spark marks on the phone drawing stay.
  - The Cortex and platform plate copy is shorter.
  - On the phone, the "Release gates" label was moved clear of the spine.
- `src/assets/css/v5-kit.css`:
  - No frame shadow, and a hairline edge.
  - Lighter type weights. Sizes are unchanged, so labels are still at least 12 px.
  - **Motion:** one 0.45 s fade of the whole drawing replaces the per-part draw-on stagger. With reduced motion and in print, the drawing shows complete.
- `src/assets/css/blueprint.css`: the How we work scroll assembly has softer travel (40 / 10 / 24 px instead of 120 / 24 / 70 px). The kit fade stands down there.
- `src/assets/js/kit.js`: comments only. The logic is unchanged.
- `tests/kit.test.mjs`:
  - aiLayers and eventOps are now covered.
  - New guards: no chart furniture or depth shades, the measurement drawing has no curves, every label role is at least 12 px, motion is a single fade, and reduced motion and print show the drawing complete.

## One diagram per service page
- The five service pages with a drawing each have exactly one kit figure, checked in the built HTML.
- lifecycle-optimization and ai-search-optimization have none, as on the previous pages (aa435a9).
- The illustrative chart bands were already removed from `pages-services.mjs` (squad P's file). None render now.

## Verification
- `node --test tests/*.test.mjs`: 140 tests, 139 pass, 0 fail, 1 skipped (pre-existing).
- `node tests/offer-scroll-e2e.mjs .out-pared`: 36 passed, 0 failed.
- qa.mjs on the review build (`.out-pared-review`, :4197): **150/150** checks passed.
- Print emulation: an armed figure prints complete, with the desktop drawing and its list. Forced colours: the frame keeps the authored palette on white.
- Screenshots are in `docs/visual-rollout/shots-pare-d/`. I looked at each one.
  - `new--reduced-1440--*` and `new--reduced-390--*` are every drawing. `*-list.png` shows the list open.
  - `new--motion-1440--*` shows the fade after it completes.
  - `new--motion-1440--how-we-work-track{30,60,100}.png` are frames of the scroll assembly.
  - `live--reduced-{1440,390}--*` are the same pages from :4173 (live, the pre-rollout site), for comparison.
- Scripts: `shoot-pare-d.mjs <base> <prefix>` and `shoot-pare-d-track.mjs <base>`.
