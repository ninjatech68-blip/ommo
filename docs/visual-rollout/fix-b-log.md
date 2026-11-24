# Fix squad B log: proof, charts and colour (council fix round, HEAD f6c6bda)

## What changed

### Must-fix 1: chart honesty (src/templates/charts.mjs)
- **Respiratory chart removed.** The Investment $597K / Total return $2.4M bars (which work out to about 4:1) are gone. The case now shows a **stated-range figure**: one band from 4.7:1 to 7:1 on a scale from zero, read from the headline field "4.7–7:1". Nothing is divided or derived.
- **Each chart has its own measurement line** (`basis` in `CASE_CHARTS`). Captions no longer reuse the case `method`:
  - Urology and home reach chart: "Reach and engagement across the targeted HCPs, as reported in the case. Not a control-group comparison."
  - MS cost chart: "Before and after the program, as reported. Not a control-group comparison."
  - Restless legs: "...as reported. Not a randomized control."
  - Pain relief, cardiovascular, EU channel mix and oncology each have their own line. Charts that mix two different measures (cardiovascular, oncology) say so.
- **Hub overview is no longer a ranked bar chart.** The five revenue figures are tiles in library order, each showing its period and method, plus the "not directly comparable and not ranked" note.
- **Re-audit of all 11 case charts against content/case-studies.json:**

  | Case | Decision |
  |---|---|
  | cardiovascular | kept; caption says these are two different growth measures |
  | urology | kept; new caption |
  | multiple sclerosis | kept; before/after caption |
  | pain relief | kept; $16M + $29M = the $45M headline; gain-share caption |
  | restless legs | kept; "not a randomized control" |
  | EU channel mix | kept; approximate figures, now read from headline fields |
  | oncology | kept; caption says these are two different measures |
  | mid-year vendor transition | **removed** (M6: three measures with no baselines) |
  | segment-led HCP journeys | **removed** (m7: send-outs are activity volume) |
  | integrated HCP event framework | **removed** (M6: rates with different bases read as a funnel) |
  | respiratory | **replaced** by the stated range |

  The three removed charts are listed in `CASE_CHART_SKIPS` with the reason.
- **Robust figures:** each row now reads from a structured headline field (`h:` matches the label and the number is parsed from `value`) wherever one exists. It falls back to a result sentence (`r:`) only where no headline holds the figure (urology engagement, pain-relief years, restless-legs greyspace and not-engaged).
- **Loud failure:** a configured chart that cannot find a figure throws `CaseChartError`, which names the case, the figure and the fix. `build.mjs` has no catch around page rendering, so the build exits non-zero before the output swap, and the live output is untouched.

### Must-fix 3: colour discipline (my part)
- **Magenta removed from chart fills.** The illustrative lifecycle and lift charts now use a hatched, light-cyan area and a solid blue (#0077B0) line. Before, they had a cyan-to-magenta fill and a blue-to-magenta line. Illustrative charts now also look clearly different from solid case-data bars (buyer m4).
- `.proof__sq` changed from the signature gradient to solid cyan-700.
- **Card arrows:** a computed-style scan of 12 pages found no magenta arrow outside `.offer-card` (squad C). `.svc-card__go` and `.link-arrow` are blue or cyan.
- **Heading gradient removed site-wide:**
  - `gradLast()` (components.mjs) now returns plain text, which fixes `bandHead` and both pages-org.mjs callers without editing pages-org.
  - The home `grad()` helper and its inline `grad-text` spans in h2s are removed.
  - CSS safety net in v5-proof.css: `:is(h2…h6) .grad-text.grad-text { background:none; color:inherit }`.
  - The home hero h1 "run well." is unchanged, by owner decision.
  - Scan result: no gradient heading on the 12 pages checked.
- **Remaining magenta, all allowed or owned by others:** kit checkpoints (approvals), the `/ai/` `.scn__flag` "Human checkpoint" label (approval), the gradient on numerals, the 1.5 px proof border, the 1.5 px hover underline, and the drawings' active-path gradients (squad A). `.offer-card` and `.offer__accent` belong to squad C.

### Must-fix 5: print and forced colours (charts)
- **Forced colours:**
  - Bars and the range band become `Highlight`, with the track outlined in `CanvasText`.
  - Illustrative SVGs use `forced-color-adjust:none` on a white plate, so their class-set label fills stay legible on a dark theme.
- **Print:**
  - The desktop chart variant is forced on, with no shadows and `break-inside: avoid`.
  - Bar and range tracks use `print-color-adjust: exact`.
  - Gradient numerals print as solid ink (`background-clip:text` would otherwise print transparent).
- Checked with `shoot-fix-b-modes.mjs`: forced-dark and print captures of 5 pages, no problems.

### Must-fix 6: home proof card (my part)
- **Chart card:** in the home and case pairs it now sizes to its content and is centred against the proof card (`align-self:center`). It no longer stretches into an empty tall card.
- **Home proof card figures:** 1.9x, 3,767 new writers, and 1.2 TRx per Digital Rep Equivalent (read from the results text).
  - 99% reach is dropped from the card because the chart beside it shows it.
  - The ~20.5x cumulative ROI is left to the case page.
  - The card's own method line ("ROI and TRx per DRE") now matches its figures.
- **"How it runs" slot:** pages-home.mjs imports `* as drawings from './drawings.mjs'` and renders `<div class="home-run__fig">${drawings.homeRun(c)}</div>` before `.run-lines` once `homeRun` exists. It renders nothing until then, and no further wiring is needed.

### Tests
- tests/charts.test.mjs has 12 tests covering:
  - coverage: every case is either charted or skipped
  - every chart renders from the seed
  - per-chart captions: none reuses the method, plus the urology, MS and restless-legs wording
  - the respiratory range
  - charts that were removed stay removed
  - headline-first figures
  - CaseChartError on missing figures
  - no magenta in chart output or chart CSS
  - no numbers in illustrative charts, and the hatch
  - unranked hub tiles that show their periods
  - bar widths
  - no gradient headings

## Verify
- `OMMO_OUT=fixb node src/build.mjs --production` (DB content) built 45 pages, no CaseChartError. Served on :4196 with a fresh tmp DATA_DIR.
- Screenshots in shots-fix-b/: home (below the hero), hub, respiratory, urology, MS, pain relief, restless legs, vendor transition and strategy service page, at 1440 and 390 px with reduced motion, plus chart crops, forced-dark and print captures. No page errors and no horizontal scroll.
- `node --test tests/*.test.mjs`: 137 pass, 0 fail (138 listed). An earlier run had one failure in sre.test.mjs, while squad A had bp.mjs and motion.mjs half-edited; it passed on re-run.
- `offer-scroll-e2e .out-fixb`: all ok.
- `qa.mjs` on the review build (.out-fixb-review, :4197): it crashes early in the offer-panel journey ("four groups, only the first open on load", then a TypeError at qa.mjs:60 because there is no `button.offer__trigger`). That comes from squad C's offer-panel redesign, not squad B, and qa.mjs needs updating together with that redesign (handoff to squad C / integrator). The 21 checks before the crash pass.

## Handoffs
- **Content (case-studies.json / DB), integrator or owner:**
  - Respiratory title "Up to 7:1 ROI…": change to "4.7–7:1 ROI…" (buyer M1).
  - Respiratory proof-card stat "$2.4M total return from a $597K investment": it still invites the 4:1 division. Consider dropping it from `headline`, or adding a note on how it relates to the ROI range.
  - Integrated event: change the headline "44% HCP email engagement" to "44% of target HCPs opened at least one email".
  - Urology: headline "20.5x" should be "~20.5x" (buyer m1).
  - Restless legs: card "32% average monthly Rx growth" against the results "32% increase in Rx" (buyer m2).
- **Squad C:** `.offer-card__arrow` magenta stroke and the "Case study" offer-card border (v4-offer.css). `.offer__accent` is gradient text; if it sits in a heading, make it solid.
- **Squad A:** wire nothing else. `homeRun(c)` is picked up automatically from drawings.mjs. Optional: style `.home-run__fig` spacing in the midnight band. The shared tree's build is currently broken by the `bp.mjs`/`motion.mjs` export mismatch.
- **Not in my brief, noted:** components.css `.card::before` is a 3 px signature-gradient top bar on card hover. If the owner wants the gradient strictly at 1.5 px, it needs a change in components.css (unowned).
