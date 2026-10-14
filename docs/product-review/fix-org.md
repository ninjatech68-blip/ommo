# Fix pass: org pages (Who we serve, industries, How we work, About)

Owner: org pages. Date: 7 Oct 2026. Files changed: `src/templates/pages-org.mjs`, `src/templates/motion.mjs`, `content/industries.json`, `content/company.json`, `content/lifecycle.json`, `src/assets/css/v4-org.css`. These were not changed: `src/assets/js/explode.js` (it works unchanged with the new markup) and `content/capabilities.json` (no longer rendered; see "Deferred").

How I measured: Playwright visible words in `<main>` (`innerText`, placeholders excluded) at 1440 px, plus total DOM words. The build ran with `OCO_OUT=org` and was served on :4182. Screenshots at 1440 and 390, including the pinned `/how-we-work/` drawing at eight scroll positions and with reduced motion. No console errors. No horizontal overflow at 390.

## Results

| Page | Visible words before → after | DOM words before → after | Blocks before → after | IA target |
|---|---|---|---|---|
| `/who-we-serve/` | 969 → 468 | 829 → 435 | 5 → 4 | route by industry + role |
| `/who-we-serve/pharmaceuticals/` | 883 → 351 | 899 → 326 | 7 → 5 | ≈450 / 5 |
| `/who-we-serve/emerging-biotech/` | 819 → 346 | 794 → 318 | 7 → 5 | ≈450 / 5 |
| `/who-we-serve/medtech-diagnostics/` | 680 → 276 | 654 → 249 | 7 → 5 | ≈450 / 5 |
| `/who-we-serve/animal-health/` | 650 → 208 | 621 → 183 | 7 → 5 | ≈450 / 5 |
| `/how-we-work/` | 1,145 → 751 | 1,737 → 759 | 7 → 5 | ≈700 / 5 |
| `/about/` | 500 → ~440 | 579 → 561 | 8 → 5 | 5 bands |

Each page now ends with exactly one CTA band. No grid orphans remain. The About figures show a deliberate 2+2+1 layout: the fifth figure spans the full row.

## Changes by page

### `/who-we-serve/`
- H1 changed from "Life sciences teams that need execution to hold" to "Pharma, biotech, medtech and animal health teams" (02 §1.87). "Segments" is now "industries" throughout (1.28).
- Industry cards are lighter. Each shows the intro, the case count and the 3–4 "Where we usually start" services. The role lists and the all-services tags are gone.
- Removed the "Where each service line comes in" matrix. It repeated stage numbers, and the cards now carry the focus services.
- `#roles` is now four role tiles (IA P1-5), with anchors `#role-brand`, `#role-omnichannel`, `#role-medical` and `#role-procurement`:
  - Brand and commercial leaders
  - Omnichannel and marketing operations leads
  - Medical affairs
  - Procurement and sourcing

  Each tile names its starting services or links and one real case (headline figure with its verify flag). It ends with a context CTA:
  - `/contact/?topic=…&role=…&src=who-we-serve-roles`
  - Procurement goes to `/rfp/#rfp-form`.
  - Medical affairs has no case. It links to `/trust/#regulatory` and uses the 0.15 wording "Scientific exchange, kept separate from promotion".

  The data lives in `company.json` `buyerRoles`.
- Title: "Who we serve: life sciences industries". Description: 150 characters.

### Industry pages
- New fields in `industries.json`: `h1`, `teamLabel`, `seo.{title,description}`, `start[]` (service + `whyHere`), and `menuDesc` (for the layout owner, 02 §2.46). Each `whyHere` comes from that industry's existing pressures, intro or case evidence. None makes a new claim.
- New page pattern: hero (descriptive H1, CTA `/contact/?industry=…&src=…`, secondary "See relevant programs" when cases exist), then "What {pharma} teams tell us", then "Where we start with {pharma} teams" (3–4 services, not all seven), then proof, then one CTA band.
- Removed:
  - the role tabs
  - the "N of 9 lifecycle stages" locator band and the stage chip
  - the "N service lines most relevant" grid
  - the hero image slot
- Proof:
  - Medtech has one case. It now pairs with a "More proof" card, so the band is not half-empty.
  - Animal health keeps an honest empty state, now one link instead of two buttons (the CTA band does the converting).
  - Case-library links are now link-arrows.
- Copy: 0.14, 0.16, 1.28, 1.38, 1.39, 1.84, 2.34–2.38 and 2.20. The biotech proof note now uses the house confidentiality string.
- Base titles are all ≤48 characters. Every description is ≤155 characters and no longer clipped. JSON-LD `name` uses the H1.

### `/how-we-work/`
- The nine stages now appear once:
  - `#workflow` is a single dark section: head, then the pinned GSAP assembly (labels only, `#assembly` kept), then one written stage list grouped by phase.
  - Each stage gets a deep anchor, `#stage-01` to `#stage-09`, and shows: what we do, its service link(s), its AI support, and one proof link. The proof link names the therapy area, with no figure, so flagged headline figures never appear unflagged here (02 0.10).
  - Removed:
    - the tabbed explorer and its mobile accordion (`workflow()`, two full copies of every stage)
    - the drawing's hidden stage list (`bp__text`)
    - the `xp__parts` stage nav

  The written list is now the drawing's text equivalent at every width. Below 64em the empty pin frame is hidden, so mobile shows the list only.
- Hero:
  - Capability chips removed (IA P0-1).
  - New lede: "Nine stages, run by one accountable team…" (1.89).
  - Primary CTA is "Talk to our team", with `src`.
  - H2: "Nine stages. Use one, or all of them." (1.88). Assembly lede: 2.50, the always-on version.
- Engagement models: a compact five-row list pointing to `/rfp/#models`, which is their canonical home.
- Governance and platforms merged into one band, "Governed, on your platforms.":
  - Approvals card: the ISO/SOC/CMMI line keeps its existing verify flag, and a link points to `/trust/`.
  - Platforms card: platform names as text only, with the trademark/no-endorsement line from 07.
  - The `systemContext` drawing and the logo wall are gone from this page (one signature drawing per page, 03 P1-2; logo licensing, 07).
- Reduced motion is verified: `is-animated` is never set, and the drawing renders complete and unpinned. The pinned scrub was checked from frame 0 to frame 130 at 1440×900.
- Title: "How we work: campaign operating model". Description: 150 characters, with no "six capabilities".

### `/about/`
- Now five bands:
  1. Hero with the org-tree panel. Chips: "Seven services · Nine lifecycle stages · Three phases" (capabilities removed).
  2. "What the practice does". `about[1]` carries the existing `company.verify` flag, and the practice figures sit beside it.
  3. Trust strip.
  4. People, plus the delivery footprint and the indegene.com links merged into one band.
  5. CTA.
- Lede: 1.15. The H2 no longer repeats `about[0]` (2.39). `about[1]` updated per 1.13 (patients; split sentence).
- Stat overflow fixed: values capped at `clamp(2rem…3rem)` inside a bounded panel, `nowrap`, last odd figure spans the row. This fixes the 76 px "1.8M+" overflow and the mobile 2,2,1 orphan.
- Title: "About Omnichannel Campaign Operations" (no more "…at Indegene | Indegene"). Description per 2.19. JSON-LD `mainEntity` now references `#org` instead of redeclaring the practice as an Organization.

### `content/lifecycle.json`
- Each stage's `capability` value is now its phase name (Plan 01–03, Build & release 04–06, Run & measure 07–09). Stage 05 no longer reads "Planning" inside Build & release. Because services, EventOps and other shared templates print `Stage NN · ${capability}`, this fixes those kickers site-wide without touching their files.
- Copy fixes: 1.8 (HCP and patient journeys), 1.33, 1.34, 1.90.
- The "1.8M+ HCP data" tool label is now "Proprietary NPI-level HCP data", so no unflagged figure remains (0.13). "Next Commercial Data Warehouse" is now "NEXT Commercial Data Warehouse" (1.29).
- Still nine stages and three phases. MLR is still not a stage.

### `motion.mjs`
- Removed the unused `opsView` export (05). Its CSS in `blueprint.css:201-237` is now dead; that is a handoff.
- `assembly()` now returns only the pin block. It must sit inside a `[data-xp]` element, which `explode.js` expects.

## Deferred, with reasons
- Optional pharma pressure "Patients outside the plan" (1.12). It is a soft claim that needs practice-lead confirmation, and a fifth card would create an orphan.
- "Delivered on Indegene's Tandem operating model" (2.51). It must not be published without corporate confirmation.
- `capabilities.json` is now unused in visible copy. I left it in place because `content.mjs` validates it. Delete it, or keep it as internal data (owner call).
- Industry hero photography (IMG-11 to IMG-15). The image slots are dropped from the heroes, but `imageId` stays in the data so they can be restored when photos arrive.
- The industry pages sit below the 450-word budget (208–351 words). That reflects the content we actually have. I did not pad them with new claims.
- AI capability labels in `lifecycle.json` (for example "DRE machine-learning model", 07 §5) are unchanged until the product team confirms them.

## Handoffs
- **Platform (forms.js / form-schema):**
  - The contact form reads only `?topic=`. `industry`, `role` and `src` are passed, but they are recorded only via `sourcePage`. Please pre-fill an industry/role field and store `src` (IA P1-6).
  - "Procurement or sourcing" contact submissions should route to the RFP desk.
- **Platform (unit test):** `tests/unit.test.mjs` "qualification and routing" fails (`download:` vs `nurture:case-study-compendium`). This is in `src/lib` and not caused by this pass.
- **Platform (layout.mjs):**
  - Point the "By role" menu items to `#role-brand`, `#role-omnichannel`, `#role-medical` and `#role-procurement`, and fix the Medical affairs text (0.15).
  - Use `industries[].menuDesc` for the Industries menu descriptions (2.46).
  - Remove "capabilities" from the How we work menu and drawer descriptions.
  - Remove the duplicate `/about/` link.
  - Drop the footer `.actions` (03 P1-8). It is the second CTA block visible under every page band.
- **Visual system:**
  - `blueprint.css:201-237` (`.ops*`) is dead now that `opsView` is gone.
  - `pages-org.css` selectors for the removed markup are dead: `.role-tabs*`, `.role-group*`, `.role-svcs*`, `.org-matrix*`, `.about-does*`, `.about-stats`, `.org-hero__pills`, `.ext-card`.
  - `v3.css` `.xp__parts*` is also dead.
  - Trust strip: "20 of 20" wraps (03 P1-9). Needs `nowrap` on `.trust .stat__value` in a shared file; I did not change a shared component's CSS from v4-org.
- **Services:**
  - Service-page stage kickers now read `Stage NN · {phase}` from `lifecycle.json`. If you remove those kickers (IA P0-1), nothing more is needed.
  - Links that point to `#wfh-tab-*` no longer resolve. None exist today. Use `/how-we-work/#stage-NN` for deep links.
- **Proof:** role tiles and industry proof use `headline[0]` with its verify flag. Reordering the flagged headlines (0.5, 0.7) will flow through.

## Owner decisions needed
1. Role tiles: confirm the four roles and their starting services. Confirm the cases: T2D whitespace (brand), DLBCL 360 view (omnichannel ops) and pain-relief gain-share (procurement).
2. Animal health: keep the page with its honest empty state (current), or fold it into the hub (IA P2).
3. Delete `capabilities.json`, or keep it as internal data.
4. `whyHere` lines: practice-lead sign-off. They restate existing pressures and cases, but they are new sentences.
