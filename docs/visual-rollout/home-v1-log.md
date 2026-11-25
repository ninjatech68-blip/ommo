# Home Variation 1, "Refined current": build log

**Status:** built on the real home page (not committed). Owner-approved spec: [../visual-review/home-options/README.md](../visual-review/home-options/README.md) §2, Variation 1. Mockup: `../visual-review/home-options/shots/v1-1440.png`, `v1-390.png`.

## What changed

| Section | Before | After |
|---|---|---|
| Hero (video, statement, lede, buttons) | — | Unchanged |
| What's changing | Centred single column of accordion items | Inner-page split (`split split--4-8 split--top`, as "Why teams bring us in"): heading on the left, the same light `.shift` accordion on the right. No numbers. Copy unchanged. |
| What we do (offer panels) | — | Unchanged (offer.mjs, v4-offer.css and ui.js not touched) |
| Why teams choose us | Four icon cards, proof as underlined link text | `bandHead` split with "Clients are not named for confidentiality." Four aligned cards (`.home-why`): big number, label, hairline, difference name (h3 500), its line, the case link. Subgrid keeps the rows aligned across cards. No icons. |
| How it runs | Dark midnight band | Mist band, `bandHead` split with "Every release goes through the same defined checks." `homeRun(c)` on the light kit (white card). The other two lines and the platform line plus trademark note sit in three hairline columns (`.home-run-lines`). "See how we work" button and the team link. |
| EventOps band | One heading, one line, one link | Removed. EventOps stays in panel 01, the nav, the drawer and the footer. |
| Proof (single 1.9x card) | `proof-feature` card | Removed. The 1.9x result stays as a card in panel 02. |
| CTA band | — | Unchanged |

**Figures (nothing invented, no client names).** Each card reads `credentials.json` `whyOmmo` and takes the figure from its case's `headline` that matches the `proof` line the home already cited. This is the same rule the mockup used. The figure's `verify` flag and the case's `publicity` flag are still rendered through `verify()`, so the production gate still applies.
- 3,335 incremental scripts (NBRx) against a holdout control → *Respiratory brand defends share before LOE*
- $23M incremental revenue in 10 months → *Type 2 diabetes brand activates whitespace*
- 25% increase in MAP utilization → *Mid-year switch from the prior vendor*
- 25+ markets supported → *Campaign operations hub across European markets*

Case links keep `data-track="case_card_click"` and `data-case`.

**Links and anchors.** The removed sections had no `id`s. Nothing on the site, in the content or in the tests linked to them (`/#…` searched in src, content, server and tests). The analytics CTAs that went with them (`home_eventops`, `home_case`, `home_cases`) are not asserted anywhere. `hero_expert`, `home_how`, `home_team`, `home_services` and the CTA band tracks are unchanged.

## Files
- `src/templates/pages-home.mjs`: the three sections rebuilt and two removed. It now imports `bandHead`, and `icon` is used only for the case-link arrow.
- `src/templates/drawings.mjs` `homeRun()`: `dark: true` removed from both drawings and from `kfigure`. The phone gradient end changes from `#FF5CAA` (dark ground) to `#ED0677`, as in the mockup. The comments are updated. Geometry is unchanged.
- `src/assets/css/v5-proof.css`: the dead home `.proof-feature` block is replaced by the V1 home rules (`.home-split`, `.home-why*`, `.home-run-lines*`, `.home-run__acts`). The older `.proof-feature`, `.run-lines` and `.run-plat` rules in blueprint.css and v4-*.css are now unused. They were left in place so that this change stays inside the home rules.
- `docs/visual-rollout/shoot-home-v1.mjs` and `shots-home-v1/`: the screenshots.

## Verification
- Isolated production build: `CONTENT_SOURCE=files OMMO_OUT=homev1 node src/build.mjs --production`. It reported 0 placeholders, 0 flags and no CSS warnings. It was served on :4187 with a fresh temp DATA_DIR.
- Screenshots (`shots-home-v1/`): full page at 1440 and 390, with reduced motion and with motion, plus a crop of each rebuilt section. No horizontal scroll and no console or page errors.
  - Reduced-motion heights: 5,600 px at 1440 (the mockup is 5,052 px; the old page was 7,133 px) and 9,457 px at 390.
  - The motion 1440 shot is taller (7,320 px) because of the offer panels' existing scroll-pinned track, which is unchanged.
  - Compared with the mockup: the structure, card alignment, light kit card and three-column run lines match.
  - The element crops show the sticky header over the section top. This comes from the capture only.
- Iteration: the case links in the cards and the team link on phones wrapped into a narrow column with the arrow pushed to the far right. They are now inline links with a trailing arrow.
- `node --test tests/*.test.mjs`: 134 passed, 1 skipped, 0 failed.
- `node tests/offer-scroll-e2e.mjs .out-homev1`: 36 passed, 0 failed.
- `tests/qa.mjs` on a review build (`OMMO_OUT=homev1r`, `QA_SITE_DIR=.out-homev1r QA_PORT=4188 QA_ARTIFACTS_DIR=qa-artifacts-homev1`): **151 / 151 passed**, and no QA checks needed changing.
  - An earlier run reported 149/151. The two failures were the home offer-panel scroll checks at 1024, with no geometry read ("band NaN"). That run overlapped a second QA launch I started by mistake.
  - The same sequence replayed alone on :4187 opened 01 to 04 in turn, with the same track geometry as the live preview. The clean re-run passed.
