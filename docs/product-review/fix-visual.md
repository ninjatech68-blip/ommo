# Visual design system fixes

**Owner:** visual design system (senior UI designer and CSS engineer) · **Date:** 7 Oct 2026
**Files changed:** `src/assets/css/tokens.css`, `base.css`, `layout.css`, `components.css`, `pages.css`, `pages-services.css`, `pages-org.css`, `v3.css`, `blueprint.css`
**New file:** `tools/css-usage.mjs` (the selector usage check)
**Not touched:** templates, JS, the `v4-*.css` files and `dist/`.
**How it was checked:** `.out-css` build, my own server on :4185, Chrome via playwright-core, and axe-core color-contrast. Before and after full-page shots were taken at 1440 and 390 for home, service, how-we-work, contact, about, pharma, trust, EventOps, RFP, AI, case studies and partner access.

## Results

| Metric | Before | After |
|---|---|---|
| My 9 files, source | 174.5 KB | 113.4 KB |
| My 9 files, minified (build minifier) | 147.4 KB | 93.2 KB |
| My 9 files, gzip / brotli (node:zlib) | 27.5 / 22.9 KB | 18.5 / 15.8 KB |
| Shipped bundle (`site.*.css`, includes the v4 files) | 147.5 KB | 107.2 KB raw, 20.9 KB gzip, 17.7 KB brotli |
| Rules in my files / rules that match nothing | 1,757 / 526 (46.5 KB) | 1,072 / 240 (22.3 KB) |
| Selectors defined in 2+ files (rough count) | 131 | 61 |
| axe color-contrast (home, campaign-operations, how-we-work, contact; 1440 and 390) | 0* | 0 |
| Kickers drawn with `background-clip:text` | all | 0 |
| h2 sizes in use (`main h2`) | 49.6 / 38.4 / 37.44 px; CTA heading at weight 500 | 42 px at 1440, 28 px at 390; all Nunito Sans 800 |
| Partner logo images rendering at 0×0 | several | 0 |
| Horizontal overflow at 390 | /about/ (433 px) | none |

\* The "before" axe result of 0 does not mean the pages passed. axe cannot resolve gradient text, so it put those kickers in "incomplete" rather than "violations". During this work I briefly broke the footer CTA (1.22:1); axe caught it and I fixed it.

The 240 rules that still match nothing all sit in families I was told to keep: `.wf*`, `.smx*`, `.xp*`, `.lite*`, `.bp-*`, `.hero__*`, `.ph*`, `.logos*` and form classes. Some of these (for example `.lite__links`, `.smx*` and the explorer `.wf*`) are no longer in the built HTML after other engineers' changes today. I left them in case the services owner still needs them. Once that is confirmed, run `node tools/css-usage.mjs` and delete them: about 22 KB more.

## Measured contrast

| Pair | Ratio | Needed |
|---|---|---|
| `.kicker` blue-600 #003EA1 on white / mist / cloud | 9.53 / 8.97 / 8.17 | 4.5 |
| `.kicker` cyan-300 #7FDCFF on hero #07091D / #11154B / midnight #0A1530 | 12.74 / 11.02 / 11.68 | 4.5 |
| `.kicker` cyan-300 on the brightest text area of the CTA band (#1D32B6) | 6.22 | 4.5 |
| Field border `--line-strong` #7A87A1 on white (was 1.57) | 3.62 | 3.0 |
| Field hover border slate #334155 | 10.35 | 3.0 |
| Selected phase tab: border and 4px bar blue-600, on white / on its cloud fill | 9.53 / 8.17 | 3.0 |
| `.grad-text` light gradient, weakest stop #0077B0, on white / mist (large text only) | 4.92 / 4.64 | 3.0 |
| Placeholder label (muted) / text (slate) on white | 5.49 / 10.35 | 4.5 |
| Footer link slate / footer muted text on #F8F8F8 | 9.75 / 5.17 | 4.5 |
| Focus ring #004E9D on light / #7FDCFF on dark | 8.15 / 11.02 | 3.0 |

## Changes

### Accessibility
- **P1-1, kickers.** Eyebrow labels are now solid colour: blue-600 on light grounds, cyan-300 on dark ones (including `.xp`). The gradient is used only on large `.grad-text` headline words, and its light stops are darker (`#0077B0 → #C5007C`).
- **P1-2, fields.** One field definition in `components.css`. The border is `--line-strong` (3.6:1) and hover darkens it to slate. The overriding rules in `v3.css:163` and `blueprint.css:348` are gone.
- **P2-7, radio pills.** Pill border is now `--line-strong`; the invalid state uses `--error`.
- **P2-6, phase tabs.** The selected tab now has a cloud fill, a 4px blue leading bar, a blue border and a bold blue numeral, so the state no longer depends on a thin gradient line.
- **P1-4 / P1-5 / P1-6, focus obscured.** In `base.css`:
  - `html:has(.jump) { scroll-padding-top: 140px }`
  - `scroll-padding-bottom: 96px` below 70em
  - `scroll-padding-bottom: 220px` while the consent banner is open
  - In `components.css`, the sticky CTA slides away while a form or a footer link has focus.
- **P2-2, reflow.** Added `.prose { overflow-wrap: anywhere }`.
- **Overflow on /about/ at 390.** Fixed with `.badges-wrap { position: relative }`. A visually hidden span was escaping the scroll container.
- Reduced-motion handling is unchanged. The new card lift is a transition, so it is neutralised by the global reduced-motion rule.

### UX
- **P0-2, logo walls.**
  - `.logos img, .tool-logos img` now have `height: 30px; width: auto`, so lazy images get a box and no longer collapse to 0×0.
  - The grids use `auto-fit` with `minmax(min(150px, 100%), 1fr)`, so there are no empty trailing cells.
  - `.logo-text` and `.logo-cap` share one caption style.
  - New text-name variant, `.logos--text` (or `.logo-wall--text`): quiet pills with no grid cells, with a dark-band version.
  - EventOps platform logos also get a fixed height.
- **P0-1, placeholders.**
  - `.ph` is now a thin dashed outline with a small uppercase label and no purple hatching.
  - `.ph--block` has a faint tint, and there is a dark-band version.
  - `.img-slot` keeps the dashed frame with a mist fill and no hatching; in heroes it gets a calm dark frame.
  - Hero image slots drop to a 21:9 ratio below 64em, which removes most of the mobile dead box.
- **P0-3, mega-menu feature panel.** It now sits on the hero gradient with white text and a cyan kicker, so it reads as intentional with or without an image.
- **P1-3, grid orphans.**
  - `.grid--3` now uses six tracks at 64em and up, so remainders fill the row: 4 = 2+2, 5 = 3+2, 7 = 3+2+2, 8 = 3+3+2. Grids with `data-results` (filtered lists) are excluded.
  - In two-column layouts, an odd last item spans the row. This applies to `.grid--2`, and to `.grid--3` / `.grid--4` between 37.5em and 64em.
  - Mobile `.stats`, `.checks--grid` (5 deliverables) and `.role-tabs__svcs` / `.about-does__list` get the same rule. The last two were removed in the final prune because their pages no longer render them.
  - "Clear filters" stays in the filter row: `repeat(4, 1fr) auto` at 64em and up.
- **P1-9, type and grounds.**
  - One h2 scale (`--fs-h2`: 28→42px) at weight 800 in Nunito Sans. `.home-h2` and `.lite__head h2` use the token, and the CTA heading's weight 500 is gone.
  - h1, h2 and h3 roles now live in `base.css` only.
  - Two dark grounds: `--grad-hero` (heroes, `.band--midnight`, `.band--deep`, the mega feature, AI cards) and solid `--bg-midnight` #0A1530 (`.band--navy`, trust strip, drawer, explorer). The old tokens (`--bg-navy`, `--bg-deep`, `--grad-deep`, `--grad-midnight`) are kept as aliases, so the v4 files keep working.
  - About stats are capped at `clamp(2.5rem, 1.4rem + 2.6vw, 4rem)` with no wrapping.
  - Trust strip values don't wrap, and the award row is top-aligned.
- **P1-10, same-colour bands.** Two plain bands in a row, or two mist bands in a row, now get a hairline between them.
- **P1-5, column alignment.** `.container--text` keeps the container's left edge (aligned with the hero) and caps its children at 45rem.
- **P1-6, form rows.** The hint renders under its control (`order` only; DOM order and `aria-describedby` are unchanged), and rows are `align-items: start`. Verified on /rfp/: paired inputs sit on the same y.
- **P2-13, hover.** One 2px lift with a soft shadow at 280ms (`--dur-lift`) on `.card`, `.lite__links a`, `.role-tabs__svcs a` and `.ev-conn a`.
- **P2-10, mobile footer.**
  - The footer is consolidated into one light definition.
  - Below 48em it has tighter padding, gaps and link rows.
  - Footer links no longer override button colours.
- **P2-1, mobile home hero.** Below 48em there is no 640px minimum height, which removes about 130px of empty gradient.
- **P2-3, engagement models.** The "In practice" boxes on engagement models are top-aligned.

### Engineering
- **Retired heroes deleted.** The lens, ops and mark hero blocks (`blueprint.css` 201–317) are gone, including the `ops-*` keyframes. The old `.hero__media` image rules and `.opbar` are gone from `pages.css`.
- **Selector usage check, `tools/css-usage.mjs`.** It scans class and id usage in `.out-css/**/*.html`, plus every identifier in string literals in `src/assets/js/*.js` (`is-open`, `is-ready`, and so on), with template and content tokens as soft evidence. It reports DEAD and partial rules per file.
- **Dead selectors pruned in two passes**, about 487 rules in total. The second pass ran on a fresh build after the org and services owners' template changes. It was conservative: anything still in templates or JS was kept, as were the protected families above and the generic modifiers (`split--`, `stats--`, `stat--`, `grid--`).
- **The `.hero` colour flip now has a single definition**, in `pages.css`. Previously it was midnight in pages.css, white in v3.css and gradient in blueprint.css. `.phero`, `.phero__panel`, the hero tags and chips, the CTA band, buttons, breadcrumbs, the footer, forms and pills each have one definition too. The light-hero and light-phero layers in `v3.css` are removed.
- **Hero video block is byte-identical.** The `Hero video (home)` block at the end of `blueprint.css` was not changed. I compared computed styles and geometry of `.hero`, `.hero__inner`, `.hero__media`, `.hero__video`, `.hero__vbtn` and `.hero__copy` at 1440 and 1024: 0 differences. At 390 only `.hero__inner` changed, from the min-height fix above; the media layer is `display: none` there in both versions.

## Deferred
- **Remaining duplicates.** About 40 real duplicate selectors remain: the `.wf*` explorer pairs in components and blueprint, the header and brand lockup split between components and v3, and the icon-tile chain. There are still 19 `!important` declarations. I deferred these because the explorer may be removed entirely, and folding the header needs a visual pass on the nav.
- **Remaining unused CSS** in the protected families, about 22 KB (see above).
- **Per-page CSS split and critical CSS** (engineering P2-1).

## Handoffs (template changes needed)
1. **Layout owner (`layout.mjs`):**
   - Remove `.actions` from the footer brand block (UX P1-8). It duplicates the CTA band, and on /contact/ and /rfp/ it points to the current page.
   - Wrap the mobile footer columns in `<details>` below 48em. The CSS already tightens them; accordions need markup.
   - Replace the footer brand `.ph` with the Indegene wordmark.
2. **Platform and services owners:**
   - To use the text-name logo wall, add `logo-wall--text` to `.logo-wall` (or `logos--text` to the `ul`). No other change is needed.
   - On EventOps platform cards, stop repeating the name as both logo text and title.
3. **Home owner:** put `poster=` on the hero `<video>` (UX P2-1). This is markup only; the CSS is unchanged.
4. **All page owners:**
   - Use `.kicker` for eyebrows; never add `grad-text` to small text.
   - Use `.band--mist` to alternate adjacent sections. The hairline rule is only a fallback.
   - A grid with 7 items now lays out as 3+2+2; for a 4+4 grid, add a dark eighth tile.
5. **Insights owner:** map the insight `status` field to "Read →" (UX P0-1.3). The CSS can't fix that copy.
6. **QA:** add a gradient-text probe to `tests/qa.mjs`. axe cannot see `background-clip:text`.
