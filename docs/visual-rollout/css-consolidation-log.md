# CSS consolidation: log, 26 Nov 2026

Goal: fewer override layers and no dead CSS, with **zero visual change**. Triggers: the engineering grading (`docs/grading-2026-11/00-SCORECARD.md`) and council finding M6 (`docs/council-2026-11/05-frontend-engineering.md`).

Ground rules followed:
- No commits.
- `dist/`, `:4173`, `:4190` and `local-data/` were not touched. `review-netlify/` was not touched either: the netlify-review copies were built in scratch copies of the repo.
- Admin and partner CSS (`server/admin-assets`, `server/partner-assets`) were not touched. `review-netlify.css` was not touched; it is still appended only in `--netlify-review` mode.
- No template, markup or CSP change. The only non-CSS edits are `cssOrder` in `src/build.mjs` and comments in `ui.js` and `explode.js` that named a file that no longer exists.

## Result

| | Before | After | Change |
|---|---:|---:|---:|
| Built CSS, raw (production `site.*.css`) | 145,781 B | 115,611 B | -30,170 B (-20.7%) |
| Built CSS, Brotli q11 | 23,319 B | 19,469 B | -3,850 B (-16.5%) |
| Built CSS, gzip -9 | 27,643 B | 22,604 B | -5,039 B (-18.2%) |
| Netlify-review CSS (raw / Brotli) | 146,250 / 23,429 B | 116,080 / 19,562 B | -20.6% / -16.5% |
| Source files in `cssOrder` | 19 | 13 | -6 |
| Source bytes (`cssOrder` files, with comments) | 200,039 B | 164,969 B | -17.5% |
| Style rules (outside `@keyframes`) | 1,580 | 1,271 | -309 (-19.6%) |
| Selectors | 1,801 | 1,432 | -369 |
| Declarations | 4,719 | 3,704 | -1,015 (-21.5%) |
| Declarations that override the same selector in an **earlier file** | 132 (2.8%) | 2 (0.1%) | -130 |
| Shadowed declarations (same selector, overridden later, so they never apply) | 166 (3.5%) | 0 | -166 |
| Override-layer files (`v3` onwards: v3, blueprint, v4-*, v5-*) | 12 files, 115,049 B (57.5% of source) | 8 files, 98,087 B (59.5% of source) | -4 files, -16,962 B |

Notes on the table:
- The override-layer byte share went *up* by two points, even though those layers lost 17 KB. The base files lost dead code too (`components.css` lost 13 KB of logo-wall, workflow, matrix, video and card-glass rules).
- What changed is that the layers no longer *override* the base. Same-selector overrides across files went from 132 to 2. The 2 that remain are `.offer__row[data-offer-still] .offer__item` `transition` and `animation`: an intentional `!important` reduced-motion/still-mode stop in the platform file.
- Measured with `docs/visual-rollout/css-scripts/css-metrics.mjs` and `css-overrides.mjs --stats`.

New `cssOrder` (`src/build.mjs`):
- Before: tokens, base, layout, components, pages, pages-services, pages-org, v3, blueprint, v4-offer, v4-services, v4-org, v4-proof, v4-platform, v4-viewport, v4-type, v5-kit, v5-proof, v5-hero
- After: tokens, base, layout, components, **pages**, v3, blueprint, v4-offer, **v4-pages**, **v4-platform**, v5-kit, v5-proof, v5-hero (`review-netlify.css` is still appended in netlify-review mode only)

## Safety net
Scripts are in `docs/visual-rollout/css-scripts/`.

**`style-diff.mjs`** extends the squad A script. It loads the same page from the baseline server and the candidate server, then compares `getComputedStyle` (every longhand, custom properties excluded):
- for `html`, `body` and every element in them;
- for each element's `::before` and `::after` (a pseudo-element without content is recorded as "no content", so losing a `content` rule still shows up).

Runs:
- Every page at 1440x900 and 390x844, with reduced motion, settled.
- 12 page types at 1100, 900 and 600 wide, and at 1440x620 (short-screen offer mode).
- States: mega menu open; header scrolled (1440 and 390); every `<details>` open; mobile drawer open with its groups expanded; invalid form submit on contact and RFP; keyboard focus.
- Motion on: in the offer track at 1.3 steps (home, What we do) and mid-way through the How we work drawing.
- Print (home, case, service) and forced colours (home, contact).

Before each snapshot the page must stop changing: the consent banner's measured `--consent-h`, scroll position, document height and the script state classes must hold for two checks in a row. Without this, identical builds differed by the banner padding.

In motion runs, the hero video and its poster are skipped: the poster fades out whenever the video happens to start, so it differed in both directions on identical builds.

The servers:
- Baseline: copies of the pre-change builds. `.out-cssbase` (production, :4183), `.out-cssbase-review` (review = the admin preview mode, :4185), `.out-cssbase-netlify` (:4187) and `.out-cssbase-prev` (`--allow-placeholders`, :4191).
- Candidate: `.out-css` (:4184), `.out-css-review` (:4186), the netlify copy (:4188) and `.out-css-prev` (:4192).
- Every server has its own throwaway `DATA_DIR` in the scratchpad.
- Self-check: the baseline against an identical copy gave 0 differences once the settle step was added.

**Screenshots** (`shots.mjs`) are in `docs/visual-rollout/shots-css/`: `before-*` and `after-*` for home, a service page (Campaign Operations), How we work, a case page and contact, at 1440 and 390, full page. `shots.mjs --compare before after` pixel-compares them in the browser.

## Steps (each one rebuilt and diffed before the next)

### 1. Dead rules (`css-audit.mjs --level=html --remove`)
A selector was treated as dead when it requires a class, id or attribute that is in none of:
- the HTML of the four build modes: production, review/admin preview (including `/__review/`), production preview and netlify-review;
- the words of `src/assets/js/*.js`, so classes that `classList` or `className` add (`is-open`, `k-armed`, `has-consent-banner`, `offer__trigger` and the rest) count as used.

Tokens inside `:not()` are not counted as required. An `:is()`/`:where()` counts as dead only when all of its alternatives are dead.

Removed: 319 dead selectors. 275 rules went whole; the others were taken out of selector lists that stay. Of these, 77 rules and 98 selectors use classes that are also gone from the templates. They include:
- the old D-01 exploded drawing (`.xp__head/inner/steps/sheet`, `.xp-svg *`, `.xp-face`), `.org-tree*`, `.phero__media/panel`;
- `.proof-feature*`, `.run-lines`, `.run-plat*`, `.home-narrow`, `.band--midnight` and `.band--deep`, `.plat`, `.org-gov__card`, `.org-plat`;
- `.ledger__n/src`, `.logos*`, `.logo-text/cap`, `.tool-logos`, `.matrix`, `.bp__notes/src`, `.footer__recog`.

The other 198 rules only match markup from template code that no page reaches:
- uncalled functions: `workflow()` (`.wf*`, `.wf-m*`, `.proof-chip`), `personCard`, `insightCard`, `videoCard`/`videoDialog` (`.video__*`, `.storyboard`), `logoWall`/`platformList` (`.logo-wall*`, `.platforms`, `.tm-note`), `stageList` and `teamSection` in pages-org (`.org-stages*`, `.org-stage*`, `.org-team*`);
- pages retired by redirects: `/insights/` (`.proof-insight*`, `.insight-card*`, `.proof-draft*`) and `/case-studies/outcomes/` (`.band--navy`);
- options no caller passes: `card--glass`, `band-head--center`, the dark diagram variant `bp--dark`/`k-fig--dark`/`k-svg--dark`, and `.choice-grid*`/`.field--group` (no form in `form-schema.mjs` has choice fields);
- classes that exist only as ids (`.model(s)`, `.formats`, `.scenario`, `.principles`, `.phase`, `.render`, `.article`).

**Kept on purpose**, although no build shows them today, because a content or admin edit can bring the markup back:
- placeholders (`.ph*`), verify flags (`.vf*`, `.svc-faq__vf`), image slots (`.img-slot*`, `.offer__strip`, `[data-placeholder]`, `[data-owner]`), uploaded case images (`.case-image`);
- offer group ledes and external offer links (`.offer__lede`, `.offer-card__arrow--ext`);
- industry empty and one-case states (`.org-empty`, `.org-proof__more`), the hero without a ledger (`.org-hero--solo`), role links (`.org-role__more`), and the `/__review/` status list (`.link-list`).

The dead template functions themselves are left in place: this pass is CSS only (see follow-ups).

Diff: 0 differences in production and in the review build.

### 2. Shadowed declarations, and automatic folds (`css-overrides.mjs --fold`, then `--remove-shadowed`)
- **Fold:** where a later file overrides a declaration of an identical selector list, under the same conditions, the later value moves up into the earlier rule and the later declaration goes. This is done only when no declaration in between, for the same property, has a rightmost compound that shares a class, id or element with it. Three passes made 35 folds. Examples:
  - `.link-arrow` font family into components;
  - `.review-bar` static position into components;
  - `.case-tile__metric` gap and padding into components;
  - `.phero .kicker`, `.phero .crumbs` and `.phero .phero__inner` from v5-hero into the type section;
  - `.ai-hero::before` into pages;
  - `.stat__value::after` into components;
  - `.org-case__metric` into the org file.
- **Shadowed removal:** 90 declarations that a later declaration of the same selector always overrides were deleted, including `.icon-tile` and `.footer__cols` in components that blueprint and v4-platform replaced. A fallback pair inside one rule is never touched.
- Diff: 0 differences in production and in the review build. Two motion-run differences turned out to be noise: the hero poster opacity, which differed in both directions on identical builds. They were removed from the measurement (see Safety net).

### 3. Typography fold (by hand): the heading weights and tracking
The final heading roles used to be set three times: in `base.css`, then in `v4-type.css` (`h2, h3, h4 { font-weight: 500 }`, which made h2 500), then reset in `v5-hero.css` (`h2 400 / -0.022em`, `h3, h4 500 / -0.01em`, `h1 strong 600`, ...). They are now set once:
- `base.css`:
  - `h1, h2, h3, h4` 500, `h1` 300, `h2` 400 / -0.022em, `h3` and `h4` -0.01em;
  - `h1 strong, h1 b, h2 strong, h2 b` 600.
- Type section (now in `v4-platform.css`):
  - `main h2, .home-h2, .band-head h2, .offer h2` 400 / -0.022em;
  - `main h3, main h4` 500 / -0.01em.
- Owning rules, back where each component is defined:
  - `.shift__t` and `.lite__t` 500 (blueprint), `.nf-links a` 500 (platform), `.offer__label` 500 (offer);
  - `.k-svg .k-cp` and `.k-gate` 700 (kit), the `.svp__body > h3` group 500 (proof), `.footer__col h2` 600 (components).
- The whole "One type family" override block at the end of `v5-hero.css` and the `h2, h3, h4` rule in `v4-type.css` are gone.
- `--font-display`, `--font-body` and `--font-hero` are defined once, in `tokens.css`. No later file redefines them; the `--sh-*` shadows are in `tokens.css` only, as the council asked.

The moves were checked by hand: between the old and new positions there is no rule of equal or lower specificity that sets font-weight or letter-spacing on these elements.

Diff: 0 differences in production and in the review build.

### 4. Fewer files (adjacent merges only)
Files were merged only with their neighbours in `cssOrder`, so concatenating them cannot change the cascade:
- `pages.css` = pages + pages-services + pages-org;
- `v4-pages.css` = v4-services + v4-org + v4-proof;
- `v4-platform.css` = v4-platform + v4-viewport + v4-type.

Proof: after removing comments and whitespace, the token stream of the 13 new files is identical to that of the 19 old ones. The built `site.*.css` came out **byte-identical**, with the same hash (`site.4f76f0b56b.css`). Comments that named the old files were updated.

### 5. Dead `:is()` alternatives (`css-audit.mjs --prune-is`)
90 dead alternatives were removed from `:is()` lists: `.band--midnight`, `.band--navy` and `.band--deep` in the 30 "on dark" selectors in base, components and blueprint. An alternative is dropped only when it is no more specific than one that stays, so specificity cannot change.
- `.case-results` stays: unlike the council note, it is still rendered on every case page.

## Final verification
Run on 26 Nov 2026 against freshly rebuilt candidate builds. The agent stalled before this step, so the lead ran it.

**Size**
- Built stylesheet: 145,781 B → 115,611 B (−20.7%).
- Source files: 19 → 13.

**Production, every page** (45 pages, 177 runs)
- 1 difference: the phone drawer close button, with its hover colour caught mid-transition.
- Two reruns of /, /contact/ and /how-we-work/ gave 0 differences, so this is timing, not a style change.
- The first full pass stopped on a 30 s page-load timeout while listing pages, because the server was under load. The rerun completed.

**Other build modes**
- Review build (47 runs over 8 pages): 0 differences.
- Netlify review copy (30 runs over 5 pages): 0 differences.
- Production preview, `--allow-placeholders` (30 runs over 3 pages): 0 differences.

**CI** (`node scripts/ci.mjs --qa`)
- 10 of 11 steps pass, and qa.mjs passes 151/151.
- The admin a11y step hit its known session-expiry timeout under load. Rerun alone, it passed: 191 passed, 0 failed.

## Follow-ups (not done here)
- **Dead template code.** These functions have no caller and could be deleted together with their tests, if any:
  - `workflow`, `proofChip`, `personCard`, `insightCard`, `videoCard`, `videoDialog`, `logoWall` and `platformList` (`components.mjs`);
  - `stageList` and `teamSection` (`pages-org.mjs`), `insightTile` and `outcomesPage` (`pages-proof.mjs`; their routes are redirected).
  - With them, the classes kept "for templates" go too.
- **Structural near-misses.** `css-unmatched.mjs` lists selectors whose tokens all exist but whose combination matched no page. It was not used for removal, because it cannot see markup inside `<template>` and content can add `h2 strong` or ledger links. Candidates: `.svx--v4 ul.phero__meta`, `.cortex-quote cite a`, `.band--mist .svc-note`, `.svc-support .link-arrow .icon`, `.review-bar > span`. They total a few hundred bytes.
- **`@layer`.** Order is still the override mechanism inside the layers. A next step is `@layer tokens, base, components, pages, layers` with the remaining v3/blueprint/v4/v5 page rules moved into their page files. Do it with the same style diff.
