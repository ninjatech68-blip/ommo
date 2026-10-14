# Build log: platform squad (repositioning)

Owner: platform (tech lead and QA) · 8 Oct 2026.

How I checked the work:
- Built with `OCO_OUT=plat node src/build.mjs`, which builds into `.out-plat/` (47 pages, review mode). The build passes, including the strict link and anchor check.
- Unit tests: `node --test tests/unit.test.mjs` passes **24/24** (it was 16).
- QA suite, run after both other squads reported: `QA_SITE_DIR=.out-plat QA_PORT=4186 node tests/qa.mjs` passes **91/91 checks**. axe-core finds no violations.

I did not touch `dist/`, `docs/QA-REPORT.md`, `docs/CONTENT-STATUS.md`, port :4173, git or the Indegene_website repo. The :4184 server is stopped.

## Changes

### 1. Redirects (`content/redirects.json`, `src/build.mjs`, `server/server.mjs`)

The five 301s from §1.6:

| Retired URL | Target |
|---|---|
| audience-journey-strategy | omnichannel-strategy-orchestration |
| measurement-analytics | omnichannel-strategy-orchestration `#measurement` |
| content-mlr-operations | campaign-operations `#content-review` |
| field-virtual-engagement | omnichannel-activation `#field` |
| platform-integration-automation | marketing-operations |

The six old source-site `.html` pages (strategy, planning, orchestration, execution, measurement, analytics) now point at the matching offering. They no longer point at `/how-we-work/#workflow`.

**Build:** a new redirect-target check fails the build in three cases:
- the target page is not built;
- the target is itself redirected (a chain);
- a `#fragment` in the target has no matching `id` on the target page.

The nginx `return 301` targets are now quoted, so a `#fragment` stays part of the target.

**Server:** new exported helpers `findRedirect()` and `redirectLocation()`. With them:
- a retired URL redirects even without its trailing slash;
- the visitor's query string is kept and placed before the fragment, for example `…/?utm_source=x#measurement`.

### 2. Navigation and footer (`layout.mjs`, `components.mjs`, `site.json`, `v4-platform.css`)

**Mega menu:** a new exported `offerings(c)` builds the menu from `c.offer.groups`. Proof and context cells are skipped.
- "What we do" has four group columns, each titled "01 Campaign & Event Operations" and so on.
- Each group title links to `/what-we-do/#wwd-<id>`, as asked in the offerings handoff.
- Each item shows its `menuDesc`.
- The AI & Cortex tile stays.
- The "I want to" links follow copy deck §8.2.
- The menu description reads "Eight offerings in four groups".

**Drawer:** "What we do" shows the same four group titles as labelled lists, the eight links, then "All services". I used labelled lists rather than nested `<details>` so it takes fewer taps on a phone.

**Footer:** the four columns from copy deck §8.3 (What we do, Who we serve, Practice, Indegene). The Indegene links are external. Removed: the EventOps column, the AI column and the Partner portal link. The positioning line now appears under the endorsement.

**`site.json`:** new `positioning` and `positioningLong` fields, and the new `descriptor` (copy deck §1).

**Icons:** new `megaphone`, `trend` and `search` icons.

**Image slots:** the IMG-03 and IMG-05 slot labels no longer describe MLR review or a virtual rep.

### 3. Forms and lead routing (`form-schema.mjs`, `forms.mjs`, `forms.js`, `leads.mjs`, `crm-adapter.mjs`)

**Options:**
- `SOLUTION_OPTIONS` is now the eight offerings plus AI and Indegene Cortex.
- The contact topics are the same, plus "Something else".
- The RFP scope checkboxes are the same as `SOLUTION_OPTIONS`.

**Old values as aliases (risk R5):** `LEGACY_TOPIC_ALIASES` maps the five old values to their new offerings.
- **Server:** validation maps an old topic or scope value to the new one, removes duplicates, and keeps the value that was sent in `data.legacy`. `route()` also resolves aliases. `LEGACY_TOPICS_REVIEW_BY` (2027-01-06) is recorded for when the aliases can be reviewed.
- **Contact page:** an old `?topic=` link preselects the new topic. The page reads `data-aliases` to do this.
- **Case-study filter:** an old `?service=` link maps to the new value. `filter.js` holds the same alias table, and a unit test checks that the two tables match. This was the core squad's handoff.

**Routing table:** `PRACTICE_GROUPS` maps each topic to its offer group (`record.practiceGroup`), and the mock CRM notifies a placeholder practice lead for each group.

### 4. Evaluate pages (`pages-evaluate.mjs`, `trust.json`)

**/rfp/ scope:** grouped by the four offer groups, with AI shown under "Built into every offering". A note says that new content, medical writing and MLR review operations come from Indegene's Content team, and that medical-affairs programs come from Indegene Medical Affairs.

**/rfp/ engagement models:** a new "Who runs your program" block (engagement managers, omnichannel orchestrators, liaisons, per copy deck §6) links to `/how-we-work/#team`.

**Trust:** the regulatory section now says we route assets through your review, not that we run MLR review. The HCP-engagement SOP placeholder is reworded.

**Contact and 404:** new copy, and offering cards built from the offer groups.

### 5. QA (`tests/qa.mjs`)

**How to run it on another build:** set `QA_SITE_DIR` and `QA_PORT`. In that mode the suite only clears `qa-artifacts/`, keeps its lead data in `qa-artifacts/data`, and writes `qa-artifacts/QA-REPORT.md`.

**New checks:**
- **Offer panels on `/` and `/what-we-do/`:**
  - only the first group is open on load;
  - clicking a group opens it and closes the others;
  - ArrowDown, Enter and wrap-around work;
  - every offering is linked;
  - without JavaScript, every group is readable.
- **Deep links:** `#wwd-growth` opens its group, and a mega-menu group title does the same.
- **Mega menu, footer and drawer** match the copy deck.
- **Redirects:**
  - the five retired URLs return 301 to the right target, and the target anchor exists;
  - a retired URL without its trailing slash redirects, and the query string is kept;
  - the old `.html` pages redirect correctly;
  - a redirect with a fragment, followed in a real browser, lands on its section.
- **Case filter:**
  - only current services are offered;
  - filtering by Lifecycle Optimization shows the expected count;
  - an old `?service=` link is mapped.
- **Contact topics:**
  - the new topics are listed;
  - old `?topic=` values are preselected as their new topic;
  - old values are accepted by the API.
- **RFP scope:** the checkboxes are the new offerings.
- **Blueprint drawings:** the page list is campaign-operations, strategy-orchestration, activation, marketing-operations, `/ai/` and `/eventops/`.
- **Every crawled page:**
  - no visible OCO, OSO, OA, Tandem, virtual MSL or virtual rep;
  - no internal link to a redirected or retired URL;
  - offering pages stay at 800 words or fewer.
- **Content:** no featured case repeats across offerings.

**Fixed in the suite:** some `$$eval` calls had been mangled.

**Fixed in `ui.js` and `v4-platform.css`:** the offer panels ran their entry animation and transitions on page load, which made axe report transient contrast failures. Motion now starts only when the visitor opens a group (`data-offer-still`).

### 6. CSS cleanup (conservative)

I ran `tools/css-usage.mjs` on the build from before the repositioning (`dist/`) and on `.out-plat`, then removed only selectors that became dead because of the repositioning and are no longer referenced in any template:
- `pages-services.css`: `.svc-index*`, `.svc-map`, `.svc-lane*`, `.ev-hero-tag`, `.ev-proof`
- `blueprint.css`: `.phase-tabs__svc*`

I kept `.card--glass`, `.band--navy` and `.bp-hatch`, because templates still reference them. The original file is in `archive/v5-pre-reposition/`.

## Handoffs (other owners)

**Offerings (`services.json`):**
- Swap the service icons to `megaphone` (Media), `trend` (Lifecycle) and `search` (AI Search). They exist now. The mega menu already uses them.
- New photo IDs for Activation, Media, Lifecycle and AI Search need to be added to `IMAGE_SLOTS` and `docs/IMAGE-SPECS.md`. These are brand assets, so I added nothing.

**Core (`resources.json`):**
- The "Embedded specialists" engagement model still says "for content, review, analytics or operations capacity". Suggested wording: "campaign build, media, analytics or operations capacity".
- The evaluator checklist row "Technology partners and platforms" already resolves.

**Unassigned:**
- `tools/image-specs.mjs` and `docs/IMAGE-SPECS.md` still list IMG-03 and IMG-05 as the retired pages.
- `docs/product-review/a11y/*.mjs` still reference retired URLs. Those are historical scripts.

**Lead (when building into `dist/`):**
- Run `node tests/qa.mjs` against `dist/` to regenerate `docs/QA-REPORT.md`.
- `docs/nginx-snippet.conf` picks up the quoted fragment targets on that build.
- Sales operations needs to map the CRM queues to `practiceGroup` before `LEGACY_TOPICS_REVIEW_BY`.
