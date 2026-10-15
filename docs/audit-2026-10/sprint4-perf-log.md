# Sprint 4 log: front-end performance and UI squad

Date: 14 Oct 2026. Plan: `PLAN-TO-95.md` Sprint 4 (public site polish). Audit sources: 01 §5 (R3, R4, fonts, images, offer track), 06 P1-4, P1-5, P2-1, P2-5, 02 #2 and #14.

## Test setup
- **Builds.** Isolated production builds (`--production --allow-placeholders`, `CONTENT_SOURCE=files`):
  - before: `.out-s4-before`, built from the tree as it stood at the start of this sprint;
  - after: `.out-s4-after`.
- **Servers.** Own Node servers on :4641 (before) and :4642 (after), each with a fresh empty `DATA_DIR` in the scratchpad. No copy of `local-data/oco.db` was used. The live :4173 server was never stopped.
- **Lab** (`docs/audit-2026-10/scripts/s4-lab.mjs`): Chrome stable through playwright-core with CDP throttling and a cold cache.
  - Desktop: 1350×940, 4× CPU, Fast 4G.
  - Mobile: 412×823 at DPR 1.75, 6× CPU, Slow 4G.
- **Noise.** The machine was shared with other squads' builds and suites, and the same page varied 2–3× between runs. Before and after runs were therefore **interleaved** (before, after, after, before). The deterministic evidence (bytes, requests, layout counts from traces, CLS sources, event-processing time) carries more weight than the timing medians.
- **Other evidence scripts** in `docs/audit-2026-10/scripts/` (results in `out/s4-*.jsonl`):

  | Script | What it does |
  |---|---|
  | `s4-checks.mjs` | Functional and a11y checks |
  | `s4-trace-load.mjs` | Load trace: long tasks and layouts |
  | `s4-trace-offer.mjs` | Scroll trace of the offer track |
  | `s4-type-census.mjs` | Count of computed font sizes and heading families |
  | `s4-overflow.mjs` | Phone overflow scan |

- **Rules followed.** Zero new dependencies, `node --check` on every edited file, strict CSP unchanged (no inline style or script), nothing committed.

## Results at a glance

| Item | Target | Before | After |
|---|---|---|---|
| `/how-we-work/` on phones and with reduced motion: GSAP, ScrollTrigger and explode | not downloaded | downloaded: 3 scripts, 43.7 KB Brotli | **0 requests** (verified at 390 px and with reduced motion); page **200 → 101 KB**, 10 → 6 requests |
| `/how-we-work/` mobile TBT (6× CPU, Slow 4G) | < 200 ms | 902–1,367 ms (sprint start); 66–608 ms (interleaved) | **30–217 ms** (one outlier at 971 ms on a busy run) |
| `/how-we-work/` desktop: layouts inside long tasks during load (4× CPU trace, 3 runs) | — | 87 / 90 / 92 | **46–50** |
| `/how-we-work/` desktop: measuring passes | one refresh | 3 refreshes: creation, ScrollTrigger refresh-all, fonts/load settle; plus resize refreshes | **2**: creation and ScrollTrigger's own pin refresh-all. ScrollTrigger cannot do fewer for a pinned trigger (see §1). |
| `/how-we-work/` desktop TBT (4× CPU, Fast 4G) | < 200 ms | 89–2,347 ms | 297–1,049 ms. **Not met; see §1.** |
| Mobile drawer: event processing in the tap (6× CPU, Slow 4G) | — | up to 613 ms (`showModal`) | **0–35 ms** |
| Mobile drawer INP, median of 2×5 taps per page | < 200 ms | `/` 260, `/case-studies/` 96, `/how-we-work/` 180, `/contact/` 96. Worst 976. | **`/` 120, `/case-studies/` 124, `/how-we-work/` 104, `/contact/` 108. Worst 360.** |
| Offer track scroll frame p95, 4× CPU | ≤ 33 ms | median 17–25 ms (16.9–33.4) | median 33 ms (16.9–33.4, two outliers at 50.6 and 83.3 ms on loaded runs). In the scroll trace, 1 long task (70 ms) with **no layout and no style work**. |
| Fonts per page | one preload, no font-swap shift | 2 files, 82 KB, 2 preloads | **1 file, 32 KB, 1 preload.** Nunito Sans is no longer used. Metric-matched fallbacks; load CLS **0**. |
| Bytes per page (desktop, excluding the home video) | — | 151–155 KB | **98–102 KB** |
| Logo | SVG or ≤ 300 px WebP | 1154×205, 12.4 KB | **300×53 WebP, 8.1 KB** |
| Images | fingerprinted, immutable | `max-age=3600` | logo, favicon and partner files are hashed and served `public, max-age=31536000, immutable` |
| HTML revalidation | ETag/304 | already shipped | verified: `If-None-Match` returns **304** |
| Consent bar height | ≤ 96 desktop / ≤ 140 mobile | **192** (1366, 1920, 834) / **157** (390, 360); 25% of a 1366×768 screen | **69 / 122**; 9% / 14% of the screen |
| Focus stops hidden at 400% zoom (342×192, banner open, `/what-we-do/`) | 0 | **55 of 60** | **0 of 60** |
| Distinct font sizes per page (1366 / 390) | 7-step scale | 8–13 / 7–11; 20 sizes site-wide | **5–7 / 5–7; exactly 7 site-wide** |
| Heading families | one | Outfit and Nunito Sans | **Outfit** |
| Phone overflow at 320 and 390 (7 pages) | 0 | 0 (only the off-screen honeypot) | 0 |

Interleaved load runs, desktop then mobile, median of 2 per page:

| Page | LCP before → after (ms) | KB | Requests | CLS max |
|---|---|---|---|---|
| desktop `/` | 1,812 → 2,328 | 2,242 → 2,190 | 9 → 8 | 0.0002 → 0 |
| desktop `/what-we-do/` | 1,404 → 1,860 | 151 → 99 | 7 → 6 | 0.0065 → 0.0064 |
| desktop `/how-we-work/` | 2,314 → **1,262** | 200 → 148 | 10 → 9 | 0 → 0.0009 |
| desktop `/case-studies/` | 1,464 → 1,514 | 155 → 102 | 7 → 6 | 0 → 0.0101 |
| desktop `/contact/` | 1,332 → 1,440 | 151 → 98 | 7 → 6 | 0.0043 → 0.0042 |
| mobile `/` | 2,594 → 2,926 | 151 → 99 | 8 → 7 | 0 → 0 |
| mobile `/what-we-do/` | 2,646 → 2,488 | 151 → 99 | 7 → 6 | 0.0003 → **0** |
| mobile `/how-we-work/` | 2,812 → 2,766 | 200 → **101** | 10 → **6** | 0 → 0 |
| mobile `/case-studies/` | 2,330 → 3,418 | 155 → 102 | 7 → 6 | 0.0003 → 0 |
| mobile `/contact/` | 2,862 → 2,494 | 151 → 98 | 7 → 6 | 0.0012 → **0** |

**About the mobile CLS column.** The interleaved run first showed a new shift of 0.073–0.092 on mobile. It was the docked consent bar re-wrapping when Outfit swapped in. That is fixed (§5), and a re-run of the same throttled pages scored **0.0000** on `/contact/`, `/what-we-do/` and `/case-studies/` (412 px, Slow 4G) and on `/` and `/contact/` at 1350 px.

**Reading the LCP column.**
- The LCP differences are within this machine's run-to-run spread, in both directions.
- The page-weight changes are deterministic: −52 KB, and one fewer request, on every page.

---

## 1. `/how-we-work/` motion (01 R3)

**Before.** `layout.mjs` emitted 3 static `<script defer>` tags (GSAP, ScrollTrigger, explode) on every viewport.

**Loading (`src/build.mjs`, `src/assets/js/ui.js`).**
- `assets.motion` is now an empty list, so `layout.mjs` renders no motion tags. No edit to `layout.mjs` was needed.
- Pages with `motion: true` get `<meta name="oco-motion" content="gsap… ScrollTrigger… explode…">` before `</head>`.
- A small loader at the end of `ui.js` injects the three files (`async = false`, so they keep their order) only when `(min-width: 64em) and (min-height: 520px) and (prefers-reduced-motion: no-preference)` matches. It loads them later if the viewport changes to match.
- Scripts inserted before `load` still run before the load event. QA's check "Exploded lifecycle animates on desktop (GSAP loaded)", run right after `goto`, therefore passes.

**Refreshes (`src/assets/js/explode.js`).**
- The timeline is still built when the script runs, but now inside `gsap.context` with a `window.matchMedia` enter/leave, which reverts on leave.
- ScrollTrigger's own `DOMContentLoaded` and `load` auto-refreshes are off (`autoRefreshEvents: 'visibilitychange,resize'`).
- The script's own refresh at `fonts.ready` + `load` is gone.
- The body `ResizeObserver` refresh fires only for a real height change. The threshold went from 4 px to 24 px, and the last height is recorded on every ScrollTrigger `refresh` event, so a refresh can no longer trigger another one.
- **Layout thrash.** GSAP parses each SVG element's transform, and each read forced a layout after the previous tween's write. All animated elements are now read once, in one batch, before any tween is built (`gsap.getProperty(el, 'x')` caches the parse).

**Why desktop TBT is still above 200 ms.**
- A pinned ScrollTrigger always measures twice: when it is created (`delayedCall(0.01)`) and once more in the next frame (`_queueRefreshAll` whenever `pin` is set, ScrollTrigger 3.13 source).
- I tried building after `fonts.ready` + `load` (one pass in theory). It moved the same two passes after FCP and raised both TBT and total blocking (1,458–2,134 ms versus 651–1,444 ms interleaved). It was reverted.
- The two passes now run early. In the 1× trace, GSAP finishes before FCP: at 558–638 ms, against an FCP of 748 ms.
- Getting below 200 ms at 4× CPU would need one of these:
  - no pin: a CSS `position: sticky` frame with the timeline driven by `ScrollTrigger` without `pin`, or by a scroll-driven CSS animation;
  - a lighter drawing: fewer animated SVG nodes than the 265 today.

  This is recommended for Sprint 6. It changes the motion design, so it needs the owner's eye.

**Kept and verified (`s4-checks.mjs`, after build):**
- `#workflow` and `#team` deep links with the fonts delayed by 2 s. They land 27 px and 107 px below the header, and the drawing is clear of the heading.
- `scroll-behavior` is `auto`: the smooth-scroll override still applies when GSAP runs.
- Desktop at 1440: 3 requests, `is-animated` set at load.
- 390 px and reduced motion: 0 requests, and the finished drawing shows.

## 2. Mobile drawer INP (01 R4)

`src/assets/js/ui.js` and `components.css`. The `<dialog id="drawer">` markup is unchanged.
- **Before.** `showModal()` made the whole document inert and restyled it inside the tap.
- **Pre-rendered.** Below 70em the closed drawer is pre-rendered as `display:block; visibility:hidden; transform:translateX(100%)` (fixed, right edge).
- **Opening.** The tap only sets the `open` attribute: visibility and transform change, with a 200 ms slide that reduced motion turns off.
  - `show()` was tried first. It runs the dialog focusing steps inside the tap, which forces style and layout (processing still 60–150 ms). Setting the attribute brought processing down to **0–35 ms**.
- **Modal behaviour, one frame later** (`requestAnimationFrame` → `setTimeout 0`):
  - every other `body` child becomes `inert` (focus trap, hidden from assistive technology);
  - focus moves to the close button.
- **Closing.**
  - Esc closes (handled on the drawer).
  - A click on the scrim (the drawer's `box-shadow`) closes; outside the drawer everything is inert, so the target is `body`.
  - Following a link closes.
  - The existing `close` handler returns focus to the menu button and clears `inert`.
- `nav.js` `closeAll()`, which runs on every page click, now writes only to a menu that is actually open.
- **Verified.**
  - Opening moves focus in, and `main` and the header are inert.
  - 25 Tabs never leave the drawer.
  - Esc closes and returns focus to the menu button, with `inert` cleared.
  - The close button closes it.
  - A click on the scrim at 834 px closes it.
  - QA "Mobile menu opens / shows descriptions / navigates" (`tests/qa.mjs`) still passes.

## 3. Offer scroll scrub (01 P2, 06 P1-5)

`src/assets/js/ui.js` `scrub()`:
- Every write is cached per group (`it._s`): transform, clip-path, `is-open` + `hidden`, `aria-hidden` + `inert`, and the heading, panel and pill opacity. A frame now writes only what changed, normally the two groups in motion.
- `.offer__h` is looked up once, not every frame.
- The cache is cleared whenever `open()`, `clearScrub()` or `addPills()` write the same state.
- Opacity is rounded to 2 decimals, so near-identical values do not re-write.
- Movement remains transform + opacity. The clip-path cut is paint-only.

**Results.**
- `tests/offer-scroll-e2e.mjs` on the after build: **28 passed, 0 failed**.
- The open-panel `pointer-events` rule is untouched.
- Scroll trace at 4× CPU (`s4-trace-offer.mjs`): 1 long task (70 ms) in the whole pass, with no Layout or style work inside it.
- Frame p95 sits at the 33.3 ms vsync bucket (two frames) in most runs of both builds. The outliers (50.6 and 83.3 ms) came from runs that overlapped other squads' suites.

## 4. Fonts, images and caching (01 P1/P2)

**Font subsetting.**
- No subsetter is available offline: no Python or fontTools, no cached npm package (searched the npm cache), no harfbuzz.
- A hand-written subsetter would need a WOFF2 glyf-transform decoder, `gvar` rewriting and a GSUB closure. I judged the risk of invisible glyphs on a client site too high for this sprint.
- **The briefed fallback was applied instead, and it goes further:**
  - **One heading family** (§6) means Nunito Sans is never referenced, so it is never downloaded. That saves 50 KB on every page (82 → 32 KB of fonts). Its `@font-face` stays declared (no request unless used). `--font-display` in `v4-type.css` is the one switch to bring it back.
  - **One preload** (Outfit), set through `assets.fonts` in `build.mjs`.
  - **Metric-matched fallbacks** (`tokens.css`): "Outfit Fallback" and "Nunito Sans Fallback", built from `local("Arial")` / `local("Arial Bold")` (Helvetica and Roboto as later sources). Values were measured in Chrome on a 130-character sample at 400 and 700:

    | Fallback | size-adjust | ascent / descent |
    |---|---|---|
    | Outfit 400 | 99.2% | 100.8% / 26.2% |
    | Outfit 700 | 95.8% | 104.4% / 27.1% |
    | Nunito Sans 400 | 101% | 100% / 34.6% |
    | Nunito Sans 700 | 97.8% | 103.3% / 35.8% |

    `line-gap-override` is 0 for all four. Load CLS is 0–0.01 in every run.
- **Recommendation.** Subset Outfit (about 32 → 20 KB) with `pyftsubset` on a machine with Python, using `--unicodes=U+0000-00FF,U+2013-2014,U+2018-201D,U+2022,U+2026,U+2192,U+20AC` and `--flavor=woff2`, keeping variations. Put the result in `src/assets/fonts/` under the same name; the build fingerprints it.

**Logo.**
- `src/assets/img/logo.webp` is now 300×53 WebP (q 0.85), resized in Chrome's canvas: **8.1 KB**, was 12.4 KB at 1154×205.
- The alpha channel accounts for most of what remains. No vector source exists in the repo for an SVG.
- The original is kept in the scratchpad.

**Fingerprinting (`build.mjs`).**
- Every file in `src/assets/img/` and `img/partners/` is written twice: under its own name (the admin, the partner portal, `og:image` and JSON-LD absolute URLs keep working) and as `name.<hash10>.ext`.
- Rendered pages are rewritten to the hashed URLs. Only quoted site-relative attribute values are rewritten; absolute URLs are left alone.
- `server.mjs` already marks `assets/*.<hash10>.*` as `immutable`; verified `public, max-age=31536000, immutable` on `logo.6ed93851a3.webp`.
- `_headers` lists the hashed image paths.
- `nginx-conf.mjs` and `deploy/nginx.conf`: the immutable location now includes `svg`.

**ETag/304.** Verified: `If-None-Match` with the page's weak ETag returns 304.

**Critical CSS / per-page split: skipped.**
- CSP forbids inline style.
- The single stylesheet is about 21 KB Brotli: one request, the right shape on HTTP/1.1.
- A core + page split adds a second render-blocking request. On this machine's noise no LCP gain could be shown, and the brief says to skip it in that case.

## 5. Cookie consent bar (06 P1-4, 02 #2, #14)

CSS only: `components.css` and `v4-platform.css` (one rewritten block), plus `analytics.js`. Markup, consent logic, reject parity and analytics gating are unchanged.

**Desktop and tablet (≥ 47.5em).**
- A full-width bar docked to the bottom edge: title and text inline on the left, the equal-weight Reject / Accept on the right (44 px targets).
- **69 px tall** at 834, 1366 and 1920 (was a 192 px floating card).

**Phones.**
- The title is visually hidden but kept for `aria-labelledby`.
- Three or four 13 px lines, plus the two buttons side by side: **122 px** at 390 and 360 (was 157).

**Reserved space.**
- Default `--consent-h` / `scroll-padding-bottom` is 120 px (160 on phones). The ResizeObserver in `analytics.js` refines it to the real height.
- The `html:has(.consent…)` 220 px rule in `base.css` was removed. Its higher specificity beat the class rule.

**Short viewports, `@media (max-height: 480px)`: 400% zoom and phone landscape.**
- The banner is `position: static` in the normal flow at the top (it follows the skip link in the DOM).
- The header is `static` and the sticky CTA is hidden. Nothing is reserved at the bottom.
- `analytics.js` skips the inline reservation there.

  Result: 0 of 60 focus stops covered by fixed or sticky chrome at 342×192, against 55 of 60 before. This also fixes 02 #14, since the header no longer covers offer titles at short heights.

**Font swap.**
- The bar's text uses "Outfit UI": the same Outfit file (one request) with `font-display: optional`.
- Outfit is used if it is ready at first paint; otherwise the bar keeps the metric-matched fallback for the visit.
- Without this, a swap re-wrapped the bottom-docked bar and moved its top edge, for a CLS of 0.073–0.092 on phones on Slow 4G. With it, CLS is **0**.
- QA's immediate "banner shown on first visit" check is unaffected, because the bar still shows at once.

**Verified.**
- `s4-checks.mjs` measures 5 sizes plus the 400% zoom case.
- QA's consent checks are in the full QA run below: nothing sent before a choice; events flow after accept; "Cookie settings" reopens the bar; it never obscures the last footer links at desktop or mobile; the sticky CTA is hidden while it shows.

## 6. Type scale, heading family, overflow (06 P2-1, P2-5)

**Scale (`v4-type.css`).** Seven steps:

| Step | Size (390 / 1366 / 1920 px) | Used for |
|---|---|---|
| `--fs-1` | 13 | meta, labels, captions |
| `--fs-2` | 15 | secondary text, cards, buttons, nav, kicker |
| `--fs-3` | 16 | body |
| `--fs-4` | 17 / 18 | lead, h3, h4, card titles |
| `--fs-5` | 26 / 31 / 34 | h2, figures |
| `--fs-6` | 30 / 36 | h1, large figures |
| `--fs-7` | 38 / 56 / 68 | display; the home statement is still capped by `svh` |

- The older role tokens (`--fs-h2`, `--fs-lead`, `--fs-stat-xl` and the rest) are now aliases of these steps.
- A one-off codemod mapped all 230 literal `font-size` values in 14 stylesheets onto the steps.
- SVG drawing text (`.bp-*`, `.xp-*` SVG classes) was left alone, because it scales with its viewBox.
- **Census** (`s4-type-census.mjs`, 10 pages):

  | Width | Before | After |
  |---|---|---|
  | 1366 | 8–13 sizes per page, 20 site-wide | **5–7 per page; exactly 13, 15, 16, 18, 31.5, 36, 62.5 site-wide** |
  | 390 | 7–11 per page | **5–7 per page; exactly 13, 15, 16, 17, 26, 30, 38.5** |

**One heading family.**
- Outfit, because only Outfit has the hero's light 300 (Nunito Sans starts at 400).
- **Lighter look kept.** At the same weight Outfit 700 reads heavier than Nunito Sans 700, so headings, `.shift__t`, drawer titles and the mega-menu feature title are set to 600. Compared by screenshot at 1366: the same visual weight and the same sizes as the owner-approved v4 scale.
- `h1` remains Outfit 300.

**Mobile overflow.**
- The 320 and 390 px scan of `/about/`, `/trust/`, `/case-studies/`, `/rfp/`, `/`, `/contact/` and `/how-we-work/` found **no overflowing element** either before or after; only the deliberately off-screen honeypot is outside the viewport.
- The badges and the case-studies and RFP tables were already in labelled scroll regions (`role="region"`, `tabindex="0"`, `aria-label`, with a "scroll" hint on the badges).
- Added: a CSS-only scroll-shadow hint on every `.table-wrap` (`layout.css`). It shows on the side with more columns and disappears at the end.

## Handoffs done (from the content squad, 14 Oct)
1. **Sitemap `<lastmod>` (`build.mjs`).** It comes from `p.lastmod`, set by `layout()`, and the old "No <lastmod>" comment is gone. The after build has 41 `<lastmod>` entries.
2. **Direct `/404.html` on nginx.**
   - `src/lib/nginx-conf.mjs` now generates `location = /404.html { internal; }`, so `error_page` still serves it and a direct request is a 404.
   - The reviewed copy `deploy/nginx.conf` has the same line, and `svg` in the immutable location.
   - The Node server already returned 404.
3. **Admin suites.**
   - Admin pages do not load the public stylesheet or `site.js`. They use `server/admin-assets/*` and read the font files from `src/assets/fonts/`, which are unchanged; the only shared file is the favicon, still served at its old path.
   - Results of both admin suites in this sprint's CI run are below.

## Handoffs to other owners
- **Content/SEO (`src/templates/layout.mjs`).**
  - The Organization/practice JSON-LD logo says `"width":132,"height":23`. The file is now 300×53; change both values to 300 and 53.
  - The static motion-script line (`${page.motion ? assets.motion.map(...) : ''}`) is now dead, because `assets.motion` is empty. It can be removed when convenient. The motion meta comes from `build.mjs`.
- **Content (`src/lib/seo.mjs` `expandAbbreviations`).** It produces "can reach **an** healthcare professional (HCP)" on `/what-we-do/campaign-operations/`. The article before an expanded abbreviation needs to change ("a healthcare professional").
- **Sprint 6 (motion).** To bring `/how-we-work/` desktop TBT under 200 ms, replace the ScrollTrigger `pin` with a CSS sticky frame (ScrollTrigger without pin, or a scroll-driven animation), or reduce the animated SVG node count. See §1.
- **Ops.** Subset Outfit with `pyftsubset` where Python is available (command in §4).

## Files changed
- **JS:** `src/assets/js/ui.js`, `explode.js`, `nav.js`, `analytics.js`
- **CSS:** `src/assets/css/tokens.css`, `base.css`, `layout.css`, `components.css`, `blueprint.css`, `pages.css`, `pages-org.css`, `pages-services.css`, `v3.css`, `v4-offer.css`, `v4-org.css`, `v4-platform.css`, `v4-proof.css`, `v4-services.css`, `v4-type.css`, `v4-viewport.css`
- **Build and config:** `src/build.mjs`, `src/lib/nginx-conf.mjs`, `deploy/nginx.conf`
- **Image:** `src/assets/img/logo.webp`
- **New scripts:** `docs/audit-2026-10/scripts/s4-lab.mjs`, `s4-checks.mjs`, `s4-trace-load.mjs`, `s4-trace-offer.mjs`, `s4-type-census.mjs`, `s4-overflow.mjs`
- **Not touched:** `layout.mjs`, `pages-*.mjs`, `content/*.json`, `components.mjs` (the banner markup lives in `layout.mjs` and needed no change)

## Final gate
`node scripts/ci.mjs --qa` on the final tree (14 Oct 2026): **CI passed, every step green.**

| Step | Result |
|---|---|
| syntax (`node --check`) | pass, 94 files |
| unit + security tests | pass |
| production build (isolated) | pass |
| restore drill | 16 passed, 0 failed |
| admin + partner e2e | **123 passed, 0 failed** |
| admin + partner accessibility | **183 passed, 0 failed** (the content squad's two admin failures do not reproduce) |
| offer-scroll e2e | **28 passed, 0 failed** |
| public QA suite (`qa.mjs`, Chrome + Edge) | **146 / 146** |
| SBOM | pass |
| npm audit | 0 vulnerabilities |

The sprint's own checks (`s4-checks.mjs`) also all pass on the after build.
