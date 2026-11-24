# Pare-back squad P (pages): log, 24 Nov 2026

Rules: docs/visual-rollout/20-pare-back-rules.md. Baseline for the look: aa435a9.

## Removed
- **Charts, all of them:**
  - illustrative bands on Lifecycle, Strategy and Media (`#illustration`, `.svc-illus`)
  - the case charts
  - the case-hub overview tiles and chart (`resultsOverview`)
  - the home proof chart
- **Code:** `src/templates/charts.mjs` and `tests/charts.test.mjs` are deleted, since nothing else imports them.
  - Note: charts.test.mjs also held one non-chart check, "section headings get no gradient last word". It went with the file, so the lead may want to re-home it.
- **`proofCard`** ("Result on record") is gone from components.mjs, along with the unused `ICON_NAMES` export.
- **Home:** the `homeRun` drawing is no longer called. "How it runs" is back to the text-led band. homeRun itself stays in drawings.mjs.

## Restored from aa435a9 (current content and figures)
- **Home proof:** the `proof-feature` again (1.9x, a short line, Read the case and All case studies).
- **Service proof:** `article.card.svp__feat` with the big `svp__value` figures and quiet labels. The `also` tiles are unchanged.
- **Industry proof:** a plain `caseTile` grid, plus the "More proof" card when there is a single case.
- **Case page:** the navy `case-results` stats band (`stat`, "Reported result").
- **Case hub:** the outcome stats, caveat and table, without the chart.

pages-proof.mjs now matches aa435a9 exactly.

## Kept unchanged
- the heroes
- the offer panels and the "What we offer" heading, including the `spine` option
- solid section headings (council fix)
- `howWeWork` in pages-org

## Visual layer (v5-proof.css, from 180 lines down to about 25)
- **Icons:** set v2 is kept with the same names, and the 1.5 px non-scaling stroke stays.
  - Icons are bare, as before, with no filled tiles.
  - In cards they are now left-aligned. They used to be centred on the home "Four differences" cards.
- **Removed CSS:**
  - the proof module and chart CSS
  - the gradient numerals, so figures are back to their previous solid colours
  - the hub tiles
  - the gradient tab and link underlines
  - the 4 px hover lift
- **Craft layer:** cards are flat, with no resting shadow. Link cards lift 2 px with one very soft shadow, and reduced motion and print are covered.

## Verification
- Unit tests (`node --test tests/*.test.mjs`): 134 pass, 0 fail.
- `node tests/offer-scroll-e2e.mjs .out-pare-p`: 36 pass, 0 fail.
- qa.mjs on the review build (.out-pare-p-review, port 4198): 150 of 150 pass.
- Screenshots: docs/visual-rollout/shots-pare-p/ at 1440 and 390 (reduced motion).
  - Script: docs/visual-rollout/shoot-pare-p.mjs.
  - Pages: home below the hero, all 7 service pages, Pharmaceuticals, the case hub, and two cases (urology, EU channel mix).
  - No horizontal scroll and no page errors.
