# Proof & data squad log (23 Nov 2026)

Scope: proof module, data visuals, icon set v2 and craft layer from style frame v1 (§05–08). No hero markup or CSS touched. No commits.

## Files changed
- `src/templates/components.mjs`: icon set v2 (same 53 names and the same `icon(name, cls)` API, redrawn on a 24 px grid with 2.5 px corners; 11 channel and workflow icons added from the style frame: email, sms, web, paid, events, crm, qa, approval, analytics, audience, stack; `ICON_NAMES` exported). New `proofCard()` (the proof module).
- `src/templates/charts.mjs` (**new file**, not in any squad's list; it holds only this squad's chart code): bar-row primitive, chart card, real-data case charts, the hub results overview and three illustrative charts.
- `src/templates/pages-services.mjs`: the featured proof card on each offering page and EventOps is now the proof module (it keeps `class="card svp__feat" data-case="…"`, which qa.mjs reads). An "Illustrative" band after "How it runs" on Lifecycle Optimization, Omnichannel Strategy & Orchestration, and Media Planning & Operations.
- `src/templates/pages-proof.mjs`: case pages show their headline results as the proof module, with a real-data chart beside it where one applies (this replaces the navy `.case-results` stat strip). The hub has a results-overview chart in "Outcomes at a glance".
- `src/templates/pages-home.mjs`: the home "Proof" section (not the hero) is the proof module for 1.9x with channel chips and the reach and engagement chart.
- `src/templates/pages-org.mjs`: industry pages lead their proof with the proof module (first matched case), with the other cases as tiles beside it.
- `src/assets/css/v5-proof.css`: proof module, gradient numerals (case tiles and light-ground stats too), charts, icon tiles (48 px tile, 28 px icon, 1.5 px non-scaling stroke), soft two-layer shadows (`--sh-1..3` redefined), 4 px hover/focus lift (none under reduced motion), gradient underline on selected tabs and the current nav link, 16 px card radius, 24 px panel radius.
- `pages-evaluate.mjs`: not changed.

## Illustrative charts
All three are labelled "Illustrative" and have no numbers on any axis. Each has a desktop and a designed phone version, and title + desc.
- Lifecycle Optimization: brand lifecycle curve, where the program bends the decline (the style frame's chart).
- Omnichannel Strategy & Orchestration: lift read as test group against control.
- Media Planning & Operations: flight plan by channel across four phases, with planned against delivered pacing.

## Real-data case charts
Every figure is read from the case's own headline or result text at build time. If a pattern stops matching (an editor changes the wording or the figure in the admin), that chart is skipped instead of showing a stale number. Caption: "From the case study", plus the case's measurement method. Bars are to scale from zero (or on a 0–100% scale where stated).

| Case | Chart | Figures used |
|---|---|---|
| cardiovascular-digital-first-transition | growth bars | +35% prescribing base, +9% TRx |
| urology-whitespace-primary-care | reach and engagement (0–100%) | 99%, 94% |
| multiple-sclerosis-launch-whitespace | before/after cost share (0–100%) | 28% → 10.7% |
| pain-relief-portfolio-market-share | sales by year | $16M year one, $29M year two |
| restless-legs-syndrome-mature-brand | diverging share change | +25% whitespace, +15% greyspace, −14% not engaged |
| eu-channel-mix-optimization | diverging | about −20% spend, about +10% sales |
| oncology-co-commercialized-launch | increases | +12% engagement index, +20% NBA adoption |
| mid-year-vendor-transition | improvements | 65%, 40%, 25% (the case says baselines are not stated; the method line carries that) |
| segment-led-hcp-journeys | send-outs by wave | 15,131 / 11,388 / 17,708 / 16,015 |
| integrated-hcp-event-framework | campaign rates (0–100%) | 33% open, 7.5% click, 21% registration, 15% attendance |
| white-space-npp-mature-respiratory | investment against return | $597K, $2.4M |

**Skipped (8), and why:**
- type-2-diabetes-nbrx-whitespace: two figures in different units (revenue, writers).
- pediatric-rare-disease-awareness: HCPs identified and HCPs engaged are not stated as one funnel; revenue and cost of sales are not comparable.
- metastatic-breast-cancer-reactivation: the control comparison is a single figure (20.6% above control); a chart would need an invented baseline.
- ppi-mature-brand-revitalization: prescribers, targets and prescriptions are different units.
- campaign-operations-hub-european-markets: one figure only.
- launch-ready-marketing-operations: volumes of different things.
- npi-level-media-eye-care-launch: data providers and the HCP universe are not comparable.
- hcp-consents-paid-social: impressions, clicks and consents differ by orders of magnitude, so a to-scale funnel would hide consents; conversion rates are not stated.

## Hub results overview
Bars for the incremental revenue and sales of the 5 programs that report it in US dollars (`usdIncremental`, the same figures as the outcomes table), with the total and the caveat that methods differ.

## Accessibility and CSP
- Bars are SVG with width attributes, so there are no inline styles. Each bar chart is `role="img"` with an aria-label listing every value; the illustrative SVGs use title + desc. Every chart has a caption.
- Gradient numerals use #0077B0 → #C5007C (4.9:1 / 4.6:1 on white / mist) at display sizes only, with a forced-colors fallback.
- Reduced motion: no lift, no transitions; the charts are static.

## Verification
- Build: `CONTENT_SOURCE=files OMMO_OUT=proof node src/build.mjs --production`, served on :4391 with a fresh temp DATA_DIR. No CSS warnings.
- Screenshots in `docs/visual-rollout/shots-proof/`: `<page>--1440.png`, `--390.png`, `--rm-390.png` (reduced motion for home, media and a case), and close-ups `zoom-*`. Home is shot from below the hero. Scripts: `shoot.mjs`, `crop.mjs`. No horizontal overflow at 1440 or 390.
- Fixed after review: the chart card left empty space when it was stretched beside the proof card, so the bars are now vertically centered.
- `node --test tests/*.test.mjs`: all pass. `tests/offer-scroll-e2e.mjs .out-proof`: 36/36. `tests/qa.mjs` on the review build `.out-proof-review` (port 4393): 150/150. A first run on the production build failed only on `/design-system/`, a review-only page, as docs/handbook/12 warns.
- Fixed after QA: the Strategy & Orchestration page went over the 850-word cap (873), so I shortened the lift band lede and caption. No test expectations were changed.

## Notes for the diagram squad / coordinator
- `--sh-1/2/3` are redefined in v5-proof.css (loaded last) as the style frame's two-layer shadows, so they apply site-wide.
- The `.icon > *` rule sets `vector-effect: non-scaling-stroke` on icons only; the drawings are unaffected.
- `.case-results` is no longer rendered on case pages. Its selectors remain in base and components CSS (harmless).
