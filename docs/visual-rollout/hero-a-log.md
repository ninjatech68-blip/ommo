# Inner page banners: Option A, "Light ledger" (build log)

**Status:** built, not committed. The owner approved Option A ([hero-options/README.md](../visual-review/hero-options/README.md) §3), together with the six fixes in §4.
**Scope:** the banner on every inner page. The home video hero (`.hero`) and the Contact page (no banner) are unchanged.
**Screenshots:** [shots-hero-a/](shots-hero-a/), at 1440 and 390 px for every page type, with `metrics.json` (banner height, H1 size, ledger rows shown, visible breadcrumb, what follows the banner).

## What changed

| File | Change |
|---|---|
| `src/assets/css/v5-hero.css` (new, last in `cssOrder`) | The whole Option A skin:<br>- White ground with a `#F5F8FC → #FFF` wash.<br>- Ink H1 at `clamp(2rem, 1.3rem + 2vw, 3rem)`, which gives 32 px at 390 and 48 px at 1440.<br>- Slate lede and the blue pill button.<br>- Copy on the left (7fr) and the ledger on the right (4fr).<br>- The ledger: an ink top rule, label/value rows on hairlines, and a `<dl>`.<br>- The closing 1 px hairline and the 96 px gradient segment at the content edge. Both are pseudo-elements with no content, so they are decorative and never exposed to assistive tech.<br>- The light-ground focus ring (`--focus: #004E9D`).<br>- On phones: the breadcrumb collapses to its parent link, and the ledger shows two rows. Full lists (the What we do groups, the Who we serve industries) keep every row. |
| `base.css`, `components.css`, `v4-platform.css` | Removed `.phero` and `.phero__panel` from the dark-ground `:is(...)` lists (on-dark text, link, kicker, lead, button and crumb colours). |
| `pages.css` | The dark `.phero` block was cut down to structure only. Removed the zigzag split, which put the title on the left and the lede and button on the right (§4 fix 2). |
| `v4-type.css` | Removed the dark breadcrumb, lede and aside colours, including the `!important` crumb pins. |
| `v4-services.css` | Removed the dark stage-strip-in-hero colours. |
| `src/templates/components.mjs` | New `heroLedger(rows, { label, variant })`:<br>- Drops rows with an empty value.<br>- Returns nothing when no rows are left, so a ledger is never padded.<br>- Renders a `<div role="group" aria-labelledby>` holding a `<dl>`. It is not an `<aside>`, because a complementary landmark inside `<main>` is not top level. |
| `pages-proof.mjs` | `phero()` takes an optional ledger. The case studies hub and the case page get ledgers. |
| `pages-services.mjs` | Ledgers on What we do (replacing the boxed jump list), the service pages, EventOps and AI. AI drops `phero--deep`. |
| `pages-org.mjs` | `hero()` takes `ledger` (was `aside`). Ledgers on Who we serve, the industry pages, How we work and About (replacing the parent/practice tree box). Kickers fixed. |
| `pages-evaluate.mjs` | RFP: the stat panel became ledger rows, and its footnotes moved below the banner (`.phero-notes`). Trust: ledger added and the repeated kicker dropped. |

No test needed changing.

## Ledger rows per page type and their sources

The ledger label is "At a glance" on every page, so readers learn one pattern. Every value is read from `content/*.json` or derived data at build time. Nothing is typed into the templates.

| Page type | Rows (label: value) | Source |
|---|---|---|
| What we do | `01`–`04`: each group name, as a jump link to `#wwd-<id>` (variant `jump`, all four rows also on phones) | `offer.json` `groups[].name` |
| Service (×7, at `/what-we-do/<slug>/`) | **Lifecycle stages**: up to two stages, one line each with the full name ("05 Content adaptation & review routing"). Three or more stages: the short names on one line ("01 Brief · 02 Audiences …"). For AI Search Optimization: "Alongside the lifecycle", the site's existing label for `stageAll`.<br>**Runs inside**: the tool names. When there are no tools, the row becomes **Channels** (first four), and when there are no channels either, it is left out.<br>**How it runs**: the section title | `services.json` `stages`, `stageAll`, `tools`, `how.channels`, `how.title`, and `lifecycle.json` `stages[].name/short` |
| EventOps | **Lifecycle stages** ("07 Go live: campaigns, media & events", "08 Field handoff & follow-up").<br>**Runs inside**: the platforms.<br>**How it runs**: "Plan (before) · Run (during) · Measure (after)" | `eventops.json` `stages`, `platforms`, `phases[].name/when` |
| AI & Cortex | **AI layers**: "Decide · Create · Orchestrate".<br>**Where it works**: "Stages 02–09", the stages that have an AI use.<br>**Who decides**: the "Human-governed" principle text | `ai.json` `layers[].name`, `principles[]`, and `lifecycle.json` `stages[].ai` |
| Who we serve | Each industry (linked to its page): its relevant case count, or "No published case study yet" (variant `list`, all four rows also on phones) | `industries.json`, `casesForIndustry()`. Same wording as the hub cards. |
| Industry (×4) | **Relevant programs**: "N case studies, each with a reported result" (left out at 0).<br>**Where we usually start**: the `start` services, one per line.<br>**Pressures we hear**: the pressure titles | `industries.json` `start`, `pressures[].title`, and `casesForIndustry()` |
| How we work | **Stages**: "Nine, from Brief & diagnosis to Measure & optimize".<br>**Phases**: "Plan 01–03 / Build & release 04–06 / Run & measure 07–09".<br>**Your team**: the three role names | `lifecycle.json` `stages`, `phases`, and `company.json` `team.roles[].name` |
| Case studies hub | **Therapy areas**: count.<br>**Brand stages**: Launch · Growth · In-market · Mature · Pre-LOE.<br>**Services used**: "7 of our 8 services" | `totals.therapyAreas` (excludes "Multiple" and "Not stated"), `STAGES` present in cases, and the services used by any case |
| Case (×19) | **Period**, when stated; otherwise **Region**, when present. Values that begin "Not stated…" count as not stated.<br>**Channels**: the first four.<br>**Therapy area**: last, so phones, which show two rows, do not repeat the topic tag | `case-studies.json` `period`, `region`, `channels`, `therapyArea`. No client field is shown. |
| About | **Parent company**: Indegene, with its first two stats and "(indegene.com)".<br>**Practice**: Omnichannel Marketing & Media Operations.<br>**What it runs**: "Eight services · nine lifecycle stages · three phases" | `credentials.json` `stats[0..1]`, and the counts of `services`, `lifecycle.stages` and `phases` |
| Trust Center | **Certifications**: "ISO/IEC 27001:2022 and ISO/IEC 27701:2019 (BSI)" and "CMMI Level 5".<br>**Responsible AI**: "Brand, medical and market teams decide what is released."<br>**Accessibility**: "Partially conformant with WCAG 2.2 level AA" | `credentials.json` `badges` ("Certified" detail before the `;`, and the CMMI title). `trust.json` `ai` facts (the sentence with "decide") and `accessibility` facts (the "Conformance status:" clause). |
| RFP | **Programs**: 19 published, each with measured outcomes.<br>**Reported results**: $X M across N programs\*.<br>**Engagement models**: 5, including gain-share.<br>**Parent company**: 20 of 20 trusted by top 20 global pharma companies.<br>The footnote (\*, methods differ, plus the sources) moved under the banner. | `case-studies.json` count, `totals`, `resources.json` `engagementModels`, and `credentials.json` `stats[0]`. The same figures as the old panel. |
| Cookies, Thank you, Partner portal, 404 | No ledger: there are no good facts, so the ledger is left out rather than padded | — |
| Contact | Unchanged (no banner) | — |

## §4 fixes

1. **The kicker no longer repeats the breadcrumb.**
   - The kicker is dropped on Who we serve, How we work, Trust and About.
   - Industry pages use the industry name, as in the mockup.
   - Service pages keep their group kicker. Case pages keep their topic tags.
2. **Title, lede and button stay together** in the left column. The zigzag split is gone.
3. **No dark-on-dark.** The case banner (followed by the midnight results band), the Trust banner (followed by the certifications band) and the How we work banner (now followed by a mist band) are all light, so each page has at most one dark band.
4. **Phones show only the parent link** ("← Case studies", "← Who we serve", "← What we do", or "← Home"). The arrow is CSS content with empty alt text. `BreadcrumbList` JSON-LD still comes from `page.breadcrumbs`, so it keeps the full trail.
5. **About on phones** shows the Parent company and Practice rows. The old tree box measured 0 × 0 on phones.
6. **Heights and footnotes.** RFP's footnotes moved below the banner. RFP is now 382 / 501 px, down from 672 / 1013.

## Measured banner heights (px, 1440 / 390)

| Page | Height | Page | Height |
|---|---|---|---|
| What we do | 358 / 535 | Case studies | 385 / 533 |
| Service: Campaign Operations | 438 / 597 | Case: oncology launch | 471 / 586 |
| Service: Media Planning | 358 / 527 | Case: segment-led journeys | 448 / 624 |
| Service: Lifecycle Optimization | 394 / 589 | About | 365 / 556 |
| EventOps | 438 / 636 | Trust Center | 380 / 557 |
| AI & Cortex | **517 / 661** | RFP | 382 / 501 |
| Who we serve | 380 / 623 | Cookies, Thank you | 186 / 123 |
| Industry: Pharmaceuticals | 462 / **671** | How we work | 380 / 615 |
| Industry: Emerging biotech | 462 / **693** | | |

Three banners run over the cap:
- **AI**: its title is three lines and its lede is the longest on the site.
- **The two industry pages on phones**: they have a three-line title, a four-line lede, the button and the "See relevant programs" link.

These overruns come from the copy, not the layout. Shortening the AI lede or the industry H1s would bring them under the cap; that is a copy decision for the owner. They were left as they are rather than clipping text or hiding the ledger.

## Accessibility notes

- **Contrast on the wash (`#F5F8FC`):**
  - ink 16.8:1
  - slate 9.7:1
  - muted labels and breadcrumb links (`#5D6A7E`) 5.2:1
  - blue-600 kicker 9.0:1
  - white on the button (`#0047AB`) 8.4:1
  - tag border `#7A87A1` 3.4:1 (non-text)
  - focus ring `#004E9D` 7.7:1
- **Focus ring:** the light-ground `#004E9D` ring is back inside banners. The cyan ring was for dark grounds.
- **Header separation:** the white header keeps its `--line` bottom border above the wash, and the banner closes with its own hairline.
- **Ledger semantics:** a `<dl>` in `role="group"`, named by its "At a glance" label.

## Verification

- `CONTENT_SOURCE=files OMMO_OUT=heroa node src/build.mjs --production`: 45 pages, 0 placeholders, 0 flags. Served on :4199 with a throwaway `DATA_DIR`.
- `node --test tests/*.test.mjs`: 134 pass, 1 skipped, 0 fail.
- `node tests/offer-scroll-e2e.mjs .out-heroa`: 36 / 36.
- `node tests/admin-e2e.mjs`: 125 / 125.
- `qa.mjs` on a review build (`.out-heroa-review`, `QA_PORT=4198`, artifacts in a temp folder): 151 / 151 checks pass, including axe, no console errors or CSP violations, and no client names.

## Left for later

- Dead CSS from the old panels (`.org-tree*` in `pages-org.css`, `.wwd-jump*` in `v4-services.css`, `.phero__panel` padding in `pages-services.css`) is unused now and can be pruned with `tools/css-prune.mjs`.
- The README recommends adding Option C's stage rail inside the ledger on service and case pages later. It is not built here.
