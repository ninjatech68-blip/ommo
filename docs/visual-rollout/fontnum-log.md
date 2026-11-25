# Font, numbering and light menus: log (24–25 Nov 2026)

Scope: one type family set like the approved "Light ledger" banners, fewer numbers, and lighter mega menus. Not touched: the diagram kit's look, offer panel structure and behavior, proof grids, contact page, heroes, `docs/visual-review/home-options/`, `dist/`, `:4173`, `:4190`, `local-data/`. The home page has only font and numbering changes; variation 1 ("Refined current") is still to be built.

## 1. Font across the site

**Audit.** `docs/visual-rollout/scripts/font-audit.mjs <base> [out.json]` opens 28 pages at 1440 px (all `<details>` opened), both mega menus and the 390 px drawer. It reads the computed family, weight and letter-spacing of every element with its own text, then lists each element at weight 700 or more, or in a family other than Outfit.

| | Before (:4190) | After (:4188) |
|---|---|---|
| Text elements read | 4,680 | 4,553 |
| Flagged (≥700 or not Outfit) | 1,335 (1,169 outside SVG), 64 distinct selectors | 250 (93 outside SVG), 16 distinct |

Raw lists: `shots-fontnum/audit-before.json` and `audit-after.json`. These flags remain outside SVG, all on purpose:
- The consent bar uses "Outfit UI". This is the same Outfit file with `font-display: optional`, and its title is now 600.
- The home hero's `strong` ("run well.") stays 700, because the heroes are kept as they are.

Inside SVG, the diagram-kit labels (`.k-t`, `.k-cp`, `.k-gate`, `.k-k`, `.k-n`, `.k-ai`) stay 700/800, as the brief allows for small diagram labels.

**Weights, changed at the source rules.** 94 declarations were changed in the CSS files, plus the nav and drawer.
- Headings and titles are now 500. This covers h1–h4 base (h2 400) and these classes: `shift__t`, `lite__t`, `phase-tabs__tab` (was 800), `hww-stage__name`, `org-stage__name`, `hww-team__role h3`, `wwd-list__head`, `offer__label` in every state (was 700/800), `offer-card__title`, `case-tile` / `svp` titles, `faq__item summary`, `alert__title`, `form__summary-title`, `video__title`, `bp__title`, `badge__title`, `trust__endorse`, `nf-links a` and `ds__display`.
- Labels, eyebrows and kickers are now 600 (were 700). This covers `.kicker` and `.phero .kicker`, `ledger__k`, `offer-card__eyebrow` (letter-spacing .12em → .02em), `tag`, `link-arrow`, `bp-list__n` / `bp-phase`, `hww-phase__h`, `org-stages__ph`, table headers, filter labels, `footer__col h2`, `platforms li`, the consent title, `rfp-team__list dt`, `stage-strip__t` (now 500) and `shift__us` (now 500).
- Figures and values are now 500 (were 700): `stat__value`, `stat__label`, `case-tile__value`, `case-tile__label`, `snapshot dd` and `results-count`. `ledger__fig` and `org-case__metric` are 600.
- `strong` is now 600.
- Nav: `nav__btn` and `nav__link` went from 600 to 500. In the drawer, `drawer__title`, `drawer__plain a` and `drawer__sub a` also went from 600 to 500.
- Letter-spacing: headings follow the end block in v5-hero.css (h2 −0.022em, h3/h4 −0.01em). Mixed-case labels are .01–.02em. Uppercase labels keep .05–.08em.

**Nunito Sans.** These references are removed from the public site:
- `tokens.css`: the `@font-face` rule and both fallback faces. `--font-display` is now Outfit directly, so the `:root` override in v5-hero.css is gone.
- `build.mjs`: `FONT_KEYS` is now Outfit only. The build now stops on any unknown `__FONT_*__` placeholder.
- The comments in `layout.mjs`, `base.css`, `v4-type.css` and `v5-hero.css`.
- The design-system page copy.
- Handbook 04 and 06.

The file `src/assets/fonts/nunito-sans-latin-var.woff2` stays, because the admin and partner styles still load it straight from that folder (`server/admin.mjs`, `server/partner.mjs`). Retiring it there is a separate change. The public build output now has one font, Outfit (31.5 KB).

## 2. Numbering

New helper `stageNames(ids, c)` in components.mjs. It turns stage ids into names:
- One stage gives its full name.
- Two or three stages give short names.
- Four or more give a phase name when the whole phase is covered, and short names otherwise.

`stagesLabel` now calls it.

| Where | Before | After |
|---|---|---|
| Service and EventOps kickers | "01 · Campaign & Event Operations" | "Campaign & Event Operations" |
| Mega menu column titles | 01–04 | Group name |
| Drawer group labels | "01 Campaign & …" | Group name |
| Offer panel badges (home and /what-we-do/, all states; owner approved) | 01–04 tiles | Removed. The `offer__num` CSS and the clone step in ui.js were removed too. |
| Stage strip chip | "Runs at stages 05–06" | Removed. The stage names beside it already say it. |
| Banner ledger "Lifecycle stages" | "05 Content · 06 Build & QA" | "Content · Build & QA". Lifecycle Optimization reads "Plan · Run & measure". |
| /what-we-do/ ledger | "01 … 04" rows | Group link plus "2 services" (counted from offer.json) |
| /what-we-do/ "Every service in one line" | Numbered group heads | Names |
| /ai/ ledger "Where it works" | Stage ranges | Names and phases |
| Case page "Lifecycle stages" chip | "Stages 06–08" | e.g. "Build & release · Go live · Field" |
| RFP scope headings | 01–04 | Names |
| Accordions (service "Why teams bring us in", home "What's changing") | 01/02/03 | Removed. The grid is two columns now and the body is no longer indented. |
| Industry "What … teams tell us" cards | 01–04 | Removed |
| Service diagrams | "Stage 06 · Build, QA and release", "Stage 07 · Go live", "Stage 09 · Measure & optimize", "Stage 08 · Field" | The stage name only. "Runs at stages 07 and 08." was dropped from the field-handoff scope line. The measurement note no longer says "at stage 09". |
| /ai/ layers diagram | 01–09 in the stage cards; "Stage 01 is people-led" | Names only; "Brief & diagnosis is people-led" |
| FAQ tokens `{stages}` and `{stage:id}` | "at stages 05–06", "at stage 08" | "at the Content and Build & QA stages", "at the Field handoff & follow-up stage". This needed one wording fix in `content/eventops.json`. |

These are kept on purpose:
- The How we work lifecycle: the assembly drawing, the stage list, the phase ranges, and the `#stage-01`…`#stage-09` anchors. All links to them still work.
- In-sequence step numbers. These are the 01–04 step cards in "How it runs" (`svc-steps`), the step numbers inside the media-flow diagram, and the text-equivalent list numbers (`bp-list__n`). They show order, not stage or group.
- "Scenario 01 · Illustrative" on Lifecycle Optimization.

These are unused and were left as is:
- `workflow()` in components.mjs, which no page renders.
- The `n` field of `groupOf()` and `servicesIndex()`.

## 3. Light mega menus

"What we do":
- Four columns, each with a plain group-name title that still links to `/what-we-do/#wwd-<group>`.
- Service links are plain text at 400, with no icons, no descriptions and no numbers.
- The dark AI tile is replaced by a hairline side column with two short labelled lists:
  - "AI inside the workflow": one line taken from the existing Cortex copy, and an **AI & Cortex** link.
  - "Evaluating us": **Planning an RFP?** and **Trust Center**.
- The "I want to" and "Evaluating us" pill rows are removed. The menu footer now holds only "View all services".

"Who we serve" gets the same treatment:
- Industry and role links are plain text.
- The dark RFP tile and the "Also" pills are replaced by an "Evaluating us" list: Planning an RFP?, Trust Center and About the practice.

All service, industry and role links are kept, and RFP and Trust Center stay two clicks from any page. The markup (disclosure buttons, `aria-controls`, Escape, links that close the menu) is unchanged, so nav.js still works without edits. The drawer keeps its descriptions and loses only the numbers.

## Verification

- Isolated build: `CONTENT_SOURCE=files OMMO_OUT=fontnum node src/build.mjs --production` builds 45 pages with no warnings. It is served on :4188 with a fresh temporary DATA_DIR.
- Screenshots are in `shots-fontnum/`:
  - Before and after (`before-*`, `after-*`): home, a service page, What we do, How we work, a case page, AI, an industry page, both mega menus at 1440, and the drawer at 390.
  - Detail shots: `after-detail-*`.
  - Script: `scripts/shoot-fontnum.mjs`.
- `node --test tests/*.test.mjs`: 134 pass, 0 fail.
- `node tests/offer-scroll-e2e.mjs .out-fontnum`: 36 of 36 pass.
- `node tests/admin-e2e.mjs`: 125 of 125 pass.
- `tests/qa.mjs` on the review build `.out-fontnum-review` (QA_PORT 4189): 151 of 151 pass.
- No test file needed changes.
