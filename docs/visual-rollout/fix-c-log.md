# Fix squad C: What we do offer panels, redesigned (24 Nov 2026)

## What changed
The pinned scroll accordion is gone. In its place is an **operations map** in the diagram kit v2 language, on home (`#home-<group>`) and /what-we-do/ (`#wwd-<group>`):
- **Lanes:** each of the four groups is a tinted kit zone, with a square junction node, "Group 0N", the name and the group intro.
- **Node cards:** each item is a kit node card: an icon tile in the lane tint, eyebrow, title and a blue arrow, with the tint on the card's leading edge. Proof cells keep the approved 1.5 px gradient border. Context cells are flat.
- **Flow connector:** at 1280 px and wider, a flow connector runs from the lane node through the four cards.
- **Nine-stage spine (/what-we-do/ only):** each service card shows nine cells, filled at the stages it runs at. The stages come from `services.json` `stages`, with nothing invented. AI Search Optimization (`stageAll`) says "Alongside every stage". A legend above the map links to the lifecycle, and screen readers get the stage names as text. Home has no spine: pages-home.mjs belongs to Squad B, and the home call passes no stage data.
- **Interaction (CSS only):** hover, focus-within and `:target` light up a lane with a stronger tint edge, soft depth and the gradient indicator on its leading edge. The gradient appears only there and on the proof borders. The section uses no magenta.
- **Everything visible:** every group and service shows at every width, with or without JS. There is nothing to open, pin or clip. The section is about 1,590 px tall on home at 1440 px. The old section took about 2,970 px, including 2,354 px of pinned scroll.
- **Phone design:** below 640 px, lanes stack and each lane's cards hang off a vertical flow rail with square junctions. From 640 px, cards sit in 2 columns. From 1024 px, the lane head sits beside a 2×2 grid. From 1280 px, the four cards sit in a row.
- **Photo strip:** the IMG photo strip and its image slots are removed.
- **Tracking:** `data-track` stays on every card: `solution_tile_click` with `data-solution`, or `outbound_click`. The legend link uses `cta_click`. The old `offer_panel_open` event no longer fires, because nothing opens.
- **JS:** about 430 lines of offer JS are removed from ui.js. The new `src/assets/js/offer.js` (25 lines) maps the older hash forms (`#growth`, `#offer-growth`) to the lane and sets `data-offer-ready`. It adds no scroll listeners. `build.mjs`: only the jsOrder line changed (it adds `offer.js`).
- **Print and forced colours:** both have rules in the stylesheet. Reduced motion turns off every transition and the hover lift.

## Files changed
- `src/templates/offer.mjs` (rewritten)
- `src/assets/css/v4-offer.css` (rewritten)
- `src/assets/js/ui.js` (offer section removed)
- `src/assets/js/offer.js` (new)
- `src/build.mjs` (jsOrder line only)
- `src/templates/pages-services.mjs`: only the `offerPanels(...)` call, which now passes `spine`
- `tests/offer-scroll-e2e.mjs` (rewritten)
- `docs/visual-rollout/shoot-fix-c.mjs` (new, screenshots)
- `docs/visual-rollout/fix-c-qa-patch.mjs` (new, QA handoff)

## Verification
- **Builds:** `OMMO_OUT=fixc` (production) and `OMMO_OUT=fixc-review` (review), both clean.
- **`node --test tests/*.test.mjs`:** 137 pass, 0 fail, 1 skipped.
- **`node tests/offer-scroll-e2e.mjs .out-fixc`:** 86 passed, 0 failed. It covers:
  - layout at 1440, 1024, 390 and 320 px: all lanes and their ids, all 16 cards visible and linked, data-track attributes, no clipped card, no horizontal scroll, nothing sticky, map height
  - anchors: `#home-*` and `#wwd-*`, the older forms, a hash change, and the mega menu link
  - keyboard: Tab order, focus ring and in-view at 1440 and 390 px, and Enter opening a card
  - reduced motion
  - without JS: content and anchors
- **qa.mjs:** see "QA result" below.
- **Screenshots** in `shots-fix-c/`:
  - after: `after-{home,wwd}-{1440,390}[-reduced][-focus].png`
  - before (the council preview build): `before-{home,wwd}-{1440,390}.png`

## Handoffs (for the integrator)
1. **tests/qa.mjs:** its offer checks drive the removed accordion and scroll track: pills, `aria-expanded`, ArrowDown between headers, scroll-unfold geometry, the click-to-scroll band, the double-click guard, reduced-motion click mode, short-screen "unfold with scroll", and 390 px "stack" mode. Run `node docs/visual-rollout/fix-c-qa-patch.mjs` to rewrite those blocks in place. It:
   - replaces them with map checks: lanes, links, nothing pinned, the deep link and the mega menu landing
   - keeps the hero part of the short-screen check
   - removes the scroll-unfold block, which offer-scroll-e2e now covers
   - removes the unused `clickGroup` helper
2. **v4-platform.css lines 121–123** (`.offer__row[data-offer-still] …`): dead now, safe to delete.
3. **pages-services.mjs line 193** (Squad B, heading gradient): "What we `<span class="offer__accent">offer</span>`" still puts the gradient on the last word of the heading. Drop the span. The `.offer__accent` rule in v4-offer.css can go with it.
4. **Optional, pages-home.mjs (Squad B):** to show the stage spine on home too, change the call to `offerPanels(c.offer.groups, { prefix: 'home', spine: { stages: c.lifecycle.stages, map: c.serviceMap } })`. I left it off so home stays compact.
5. **Owner note on tints:** lanes use the kit's build cyan, plan blue and run violet. The fourth group (Growth & Visibility) uses green (#0E7C5A), because the style frame's "measurement" pink would read as the reserved approval magenta.
6. **Docs:** `docs/repositioning/02-offer-component-spec.md` and the handbook mentions of "scroll-driven offer panels" are now out of date.

## QA result
I ran qa.mjs on a review build (`.out-fixc-review`), using a temporary copy with `fix-c-qa-patch.mjs` applied (the copy is now deleted). Result: 125 of 126 checks pass, including the crawl, axe, overflow, console/CSP and the new offer map checks.
- **The one failure** is "Reduced motion: lifecycle shown complete without animation", on How we work. That page is Squad A's, and the failure comes from their `howWeWork` port in the shared tree (`.xp-*` markup is gone), not from the offer map.
- **Skipped in that copy (also Squad A's area):** the `/how-we-work/` deep-link check, the short-screen `.xp__pin` check and the `xp-slide` animation check. They expect the old exploded drawing, and they crash or fail against Squad A's port. The integrator should reconcile them with Squad A's handoffs.
