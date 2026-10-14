# 01 · Web performance audit (13 Oct 2026)

**Auditor role:** web performance engineer. **Target:** public site at http://127.0.0.1:4173 (read-only) and the admin, which ran on a private copy (port 4527, temporary `DATA_DIR`).

**Benchmarks:**
- Core Web Vitals "good" at p75: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1.
- Lighthouse "good" bands: FCP ≤ 1.8 s mobile / 0.9 s desktop; TBT ≤ 200 ms mobile / 150 ms desktop; Speed Index ≤ 3.4 s mobile / 1.3 s desktop.
- HTTP Archive Web Almanac 2024 medians: about 2.3 MB and about 70 requests per mobile page, about 2.65 MB per desktop page.

## How this was measured (read this before reading the numbers)

**Lab setup**
- **Browser:** Chrome stable, driven by playwright-core with CDP throttling.
- **Desktop:** 1350×940 viewport, DPR 1, 4× CPU slowdown.
- **Mobile:** 412×823 viewport, DPR 1.75, touch, 6× CPU slowdown.
- **Networks:** DevTools presets.
  - Fast 4G: 9 Mbps down, 1.5 Mbps up, 165 ms RTT.
  - Slow 4G: 1.6 Mbps down, 750 kbps up, 562.5 ms RTT. This is harsher than Lighthouse's simulated mobile setting of 150 ms RTT.
- **Cache:** cold for every run.
- **Coverage:** 8 pages × 4 configs × 3 runs, giving 96 loads. Each cell also had one Speed Index pass with the screencast running separately.
- **Interactions:** measured with the Event Timing API (durationThreshold 16 ms). Each interaction was repeated 5×.
- **Form submit:** `/api/leads` and `/api/events` were intercepted in the browser, so nothing was written to the live server.

**These are local lab numbers, not field data.**
- The server is on loopback, so TTFB is about 15–25 ms before throttling.
- The machine was shared with other audit agents. CPU load was 17–74%, with under 1 GB of RAM free.
- As a result, run-to-run spread is wide. For example, `/eventops/` desktop Fast 4G LCP ranged from 1.14 s to 6.81 s.
- The tables give the **median (min–max)**.
- The diagnostic traces (see "Root causes") were run separately at 1× and 4× CPU. They tie each cost to a specific line of code, so the conclusions do not depend only on the noisy medians.

**Scripts** are in `docs/audit-2026-10/scripts/`:

| Script | What it does |
|---|---|
| `perf-lab.mjs` | Run matrix; output in `out/perf-runs.jsonl` |
| `perf-summarize.mjs` | Builds the tables; output in `out/perf-summary.txt` |
| `perf-trace-load.mjs` | Load trace |
| `perf-trace-layout.mjs` | Forced-layout stacks |
| `perf-trace-interaction.mjs` | Interaction traces |
| `perf-coverage.mjs` | CSS/JS coverage |
| `perf-admin.mjs` | Admin measurements |
| `perf-ab-textwrap.mjs` | Ruled out `text-wrap` as the layout cost; the result was inconclusive within the noise |
| `offer-click.mjs` | Helper that clicks an offer group |

## 1. Scorecard

| # | Criterion (benchmark) | Result | Evidence |
|---|---|---|---|
| 1 | **LCP ≤ 2.5 s** | **Fail** | Home on desktop: LCP is the **decorative hero video**, at 5.84 s (Fast 4G) and 6.15 s (Slow 4G). Mobile Slow 4G: 3.20–5.59 s on all 8 pages (0/8 pass). Mobile Fast 4G: 5/8 pass (1.44–1.88 s); `/how-we-work/` 3.02 s, `/case-studies/` 2.76 s and `/contact/` 2.54 s fail. Desktop Fast 4G: 2/8 pass. On every page except home-desktop, the LCP element is text (`p.lead` or `h1`). Network is finished by about 600 ms, so the gap is main-thread work before first paint (see R2). |
| 2 | **INP ≤ 200 ms** (lab approximation) | **Partial** | Desktop menu open: medians 24–192 ms. The worst sample is 352–648 ms, almost all *presentation delay* on `pointerdown`. Desktop offer-panel click: medians 16–56 ms, worst 64 ms (Pass). Contact form submit: medians 40–72 ms on Fast 4G. On mobile Slow 4G, the submit had one invalid sample of 1,040 ms, and the valid submit was 160 ms. **Mobile drawer open (6× CPU, Slow 4G): median above 200 ms on 4/8 pages** (304–368 ms), worst 912 ms, dominated by the `click` handler (`processing` 110–725 ms) that calls `dialog.showModal()` (`src/assets/js/ui.js:5-12`). |
| 3 | **CLS ≤ 0.1** (during load and during scroll) | **Pass** | Load: worst 0.043 on `/eventops/` desktop Slow 4G (`section#why.band`, `div.phero__media`) and 0.025 on mobile. Scroll through the offer track: 0.020–0.026 on desktop `/` and `/what-we-do/` (sources `span.offer__label` and `span.offer__num`). Scroll through the GSAP pin on `/how-we-work/`: 0.000. |
| 4 | **FCP** (≤ 1.8 s mobile / 0.9 s desktop) | **Fail** | Mobile Fast 4G median FCP 1.44–3.02 s (4/8 ≤ 1.8 s). Desktop: 1.87–5.25 s, and no page reaches 0.9 s. On every page, FCP is held back by 0.4–4.3 s of long tasks *before* first paint (the "pre-FCP blocking" column). |
| 5 | **TBT** (≤ 200 / 150 ms) | **Fail** | `/how-we-work/` desktop: **2,021 ms** (Fast 4G) and **5,436 ms** (Slow 4G). Mobile Slow 4G: 391–1,587 ms on every page. Mobile Fast 4G: 0–21 ms. |
| 6 | **Speed Index** (≤ 3.4 s / 1.3 s) | **Partial** | Mobile Fast 4G: 0.99–2.85 s (Pass). Mobile Slow 4G: 3.12–7.16 s (1/8 pass). Desktop: 1.68–7.38 s. |
| 7 | **Page weight and requests** (HTTP Archive medians) | **Pass** | 147–196 KB and 7–10 requests per page with Brotli, about 6–8% of the median page weight. The one exception is home on desktop, at **2,174 KB**, because 2,026 KB of it is the hero WebM. That is still below the desktop median. |
| 8 | **Compression** (Brotli) | **Pass** (Node) / **Partial** (nginx) | The Node server serves pre-built `.br` for HTML, CSS, JS and SVG (`server/server.mjs:233-251`). Measured: `content-encoding: br` on every document, stylesheet and script. CSS 126.7 KB becomes 20.5 KB, and `site.js` 59.3 KB becomes 15.8 KB. The nginx snippet ships with `# brotli_static on;` commented out (`docs/nginx-snippet.conf:15`), so an nginx deploy falls back to gzip, which is 10–18% larger. Admin HTML is **not compressed** (`/admin/featured` is 158 KB of raw HTML). |
| 9 | **Caching** (immutable hashed assets, revalidation) | **Partial** | Hashed CSS, JS, fonts and media get `public, max-age=31536000, immutable` (`server/server.mjs:217,249`; `dist/_headers`). HTML gets `no-cache`, but there is **no ETag or Last-Modified**, so every revalidation re-downloads the whole page and a 304 is impossible. Unhashed `logo.webp`, partner SVGs and the favicon get `max-age=3600`. |
| 10 | **HTTP/2/3 readiness** | **Partial** | The Node server is `node:http`, so HTTP/1.1 only (`server/server.mjs:20,400`). With 7–10 same-origin requests this costs little, but the nginx snippet does not set `http2`/`http3`, and the deploy docs do not mention it. Netlify `_headers` would get HTTP/2 and Brotli automatically. Compressed responses go out chunked, without Content-Length. |
| 11 | **Fonts** (preload, font-display, subsetting) | **Partial** | 2 self-hosted variable WOFF2 files, Latin subset: Outfit 32 KB and Nunito Sans 50 KB. Both are preloaded (`src/templates/layout.mjs:104`) and use `font-display: swap` (`src/assets/css/tokens.css:3-4`). Fonts are **82 KB, 55% of every page's bytes**, and both preloads compete with the only stylesheet on Slow 4G. There are no metric-matched fallbacks (`size-adjust`/`ascent-override`). |
| 12 | **Images** (responsive, sized, modern formats) | **Partial** | Only 1 image per page. `logo.webp` is **1154×205 px (12.4 KB) displayed at 150×27**; a 300 px WebP or an SVG would be about 1–2 KB. Width and height are set, so the logo causes no CLS. Case pages carry no content images. The template already supports lazy `<img>` with dimensions (`src/templates/pages-proof.mjs:9`). The favicon is a 7 KB PNG. |
| 13 | **Video** (hero) | **Partial** | Good: desktop-only, starts after `load` plus idle, skipped for reduced motion, `saveData` and 2G, and picks the 1080p file (2.07 MB) or 1440p (3.9 MB) by device pixels (`src/assets/js/ui.js:118-163`). Bad: it **becomes the LCP element** on home (5.8–6.2 s). It still downloads on desktop Slow 4G (only `2g` is excluded). There is no early poster to anchor LCP. |
| 14 | **JavaScript cost** | **Partial** | `site.js` is 15.8 KB Brotli, and every script is `defer`. GSAP plus ScrollTrigger plus explode (43.7 KB Brotli) load only on `/how-we-work/`, but they load **on mobile too**, where the animation is disabled by `matchMedia(min-width: 64em)` (`src/assets/js/explode.js:27`). Startup code forces synchronous layout before first paint (R2). |
| 15 | **CSS cost** | **Partial** | One render-blocking stylesheet (20.5 KB Brotli), the right shape for HTTP/1.1. Coverage shows **73–86% of it unused** on any one page (desktop `/`: 26.9% used; `/contact/`: 14.3%). |
| 16 | **Scroll-driven sections** (jank) | **Pass** (GSAP) / **Partial** (offer track) | `/how-we-work/` pinned GSAP scrub: frame p95 16.8–18.2 ms, 0–4 frames over 50 ms. Offer track on desktop `/` (4× CPU, Fast 4G): 12/188 frames over 50 ms, p95 50.9 ms, longest task 279 ms. `/what-we-do/`: 7/219 frames over 50 ms. |
| 17 | **Third-party cost** | **Pass** | Zero third-party requests on every page. CSP is `default-src 'self'`. Analytics is first-party (`/api/events`) and consent-gated. |
| 18 | **DOM size** | **Pass** | 662–1,010 elements and depth 14–16. Lighthouse warns above about 800 and fails above 1,400. `/how-we-work/` has 265 SVG nodes. |
| 19 | **Admin page performance** | **Pass** (speed) / **Partial** (delivery) | With 5,004 leads seeded into a copy of the database, server time (median of 5) was 4–24 ms per page, 41 ms for a search (`LIKE` scan), and 12.6 ms for page 50. Under 4× CPU and Fast 4G, LCP was 0.54–1.10 s and CLS ≤ 0.015. Gaps: no HTML compression; `admin.css` and `admin.js` use `no-cache` and fonts `max-age=86400` (`server/admin.mjs:180-182`), so every visit refetches about 105 KB; the CSV export of 5,004 leads (1.7 MB) is built in memory in 390 ms, with a 50,000-row cap (`server/admin-leads.mjs:164`). |

## 2. Overall score: **62 / 100**

**Verdict:** delivery is excellent: about 150 KB, 7 requests, Brotli, immutable assets and no third parties. But first paint is held back by main-thread work (synchronous layout in startup JS, GSAP refreshes, `showModal`). The home LCP is captured by the decorative video. As a result, mobile on slow networks and `/how-we-work/` miss Core Web Vitals in the lab.

## 3. Lab results

Medians of 3 runs on a cold cache; Speed Index from 1 run.

| Config | Page | LCP s (min–max) | FCP s | SI s | TBT ms (all blocking incl. pre-FCP) | CLS load / scroll | KB / req | LCP element |
|---|---|---|---|---|---|---|---|---|
| Desktop · Fast 4G | `/` | **5.84** (4.82–6.77) | 4.60 | 4.29 | 35 (3,974) | 0.000 / 0.020 | **2,174** / 8 | `video.hero__video` (hero-1080 WebM) |
| | `/what-we-do/` | 1.87 (1.80–4.66) | 1.87 | 1.68 | 0 (1,539) | 0.006 / 0.022 | 148 / 7 | `p.lead` |
| | offering `/what-we-do/campaign-operations/` | 4.04 (3.19–4.16) | 4.04 | 6.75 | 0 (385) | 0.000 / 0.000 | 150 / 7 | `p.lead` |
| | `/eventops/` | 2.02 (1.14–6.81) | 2.02 | 2.10 | 0 (1,204) | 0.000 / 0.000 | 149 / 7 | `p.lead` |
| | `/how-we-work/` | 3.56 (1.40–3.95) | 3.56 | 7.38 | **2,021** (3,024) | 0.000 / 0.000 | 196 / 10 | `p.xp__lede` |
| | `/case-studies/` | 3.70 (2.81–4.40) | 3.70 | 2.73 | 11 (2,787) | 0.000 / 0.000 | 150 / 7 | `p.lead` |
| | case `/case-studies/oncology-co-commercialized-launch/` | 3.13 (1.94–4.19) | 3.13 | 3.05 | 0 (1,401) | 0.000 / 0.000 | 147 / 7 | `h1` |
| | `/contact/` | 5.25 (2.56–6.22) | 5.25 | 3.32 | 0 (4,277) | 0.000 / 0.000 | 147 / 7 | `p.lead` |
| Desktop · Slow 4G | `/` | **6.15** (5.56–6.25) | 3.85 | 5.28 | 174 (769) | 0.000 / 0.026 | 148 + video in flight | `video.hero__video` |
| | `/what-we-do/` | 4.06 (3.99–8.49) | 4.06 | 2.69 | 594 | 0.006 / 0.021 | 148 / 7 | `p.lead` |
| | offering | 3.09 (2.80–5.00) | 3.09 | 4.63 | 101 | 0.001 / 0 | 150 / 7 | `p.lead` |
| | `/eventops/` | 5.44 (5.10–5.67) | 5.44 | 3.48 | 1,169 | **0.043** / 0 | 149 / 7 | `p.lead` |
| | `/how-we-work/` | 4.53 (4.19–5.78) | 4.53 | 3.86 | **5,436** | 0 / 0 | 196 / 10 | `p.xp__lede` |
| | `/case-studies/` | 2.87 (2.08–4.76) | 2.87 | 4.30 | 538 | 0.010 / 0 | 150 / 7 | `p.lead` |
| | case | 3.52 (2.87–5.00) | 3.52 | 3.61 | 550 | 0 / 0 | 147 / 7 | `h1` |
| | `/contact/` | 2.38 (2.35–2.44) | 2.30 | 2.14 | 102 | 0.005 / 0 | 147 / 7 | consent banner `p` |
| Mobile · Fast 4G | `/` | 1.47 (1.09–2.88) | 1.47 | 0.99 | 0 | 0 / 0 | 148 / 7 | `p.lead` |
| | `/what-we-do/` | 1.52 (1.42–3.09) | 1.52 | 1.11 | 21 | 0 / 0 | 148 / 7 | `p.lead` |
| | offering | 1.52 (1.40–1.82) | 1.52 | 2.14 | 0 | 0 / 0 | 150 / 7 | `p.lead` |
| | `/eventops/` | 1.88 (1.48–2.74) | 1.88 | 1.47 | 0 | 0.025 / 0 | 149 / 7 | `p.lead` |
| | `/how-we-work/` | **3.02** (1.76–3.06) | 3.02 | 2.85 | 0 (2,023) | 0 / 0 | 196 / 10 | `p.xp__lede` |
| | `/case-studies/` | **2.76** (1.68–3.10) | 2.76 | 2.29 | 0 (2,152) | 0 / 0 | 150 / 7 | `p.lead` |
| | case | 1.44 (0.88–1.62) | 1.44 | 1.55 | 0 | 0 / 0 | 147 / 7 | `h1` |
| | `/contact/` | **2.54** (1.04–2.66) | 2.54 | 1.92 | 0 (1,750) | 0 / 0 | 147 / 7 | `p.lead` |
| Mobile · Slow 4G | `/` | 3.20 (2.60–3.72) | 3.20 | 3.12 | 536 | 0 / 0 | 148 / 7 | `p.lead` |
| | `/what-we-do/` | 5.01 (3.08–5.91) | 5.01 | 4.78 | 534 | 0 / 0 | 148 / 7 | `p.lead` |
| | offering | 4.75 (4.35–4.84) | 4.75 | 7.16 | 831 | 0 / 0 | 150 / 7 | `p.lead` |
| | `/eventops/` | 4.74 (4.04–5.62) | 4.74 | 4.16 | 922 | 0.025 / 0 | 149 / 7 | `p.lead` |
| | `/how-we-work/` | 4.38 (3.92–4.92) | 4.38 | 5.20 | **1,587** | 0 / 0 | 196 / 10 | `p.xp__lede` |
| | `/case-studies/` | 5.58 (5.38–6.82) | 5.58 | 4.36 | 391 (2,303) | 0 / 0 | 150 / 7 | `p.lead` |
| | case | 4.66 (4.54–5.77) | 4.66 | 5.83 | 853 | 0 / 0 | 147 / 7 | `h1` |
| | `/contact/` | 5.59 (4.47–28.85*) | 5.59 | 5.22 | 480 | 0 / 0 | 147 / 7 | `p.lead` |

\* A single outlier run during a machine load spike.

**Transfer by type, with Brotli** (identical on every page except where noted):

| Resource | Size |
|---|---|
| Document | 8–11 KB |
| Fonts (2) | 82 KB |
| CSS | 21 KB |
| JS | 16 KB (61 KB on `/how-we-work/`, which adds GSAP) |
| Logo | 13 KB |
| Favicon | 7 KB |
| Hero WebM | +2,026 KB on desktop `/` only |

**Interactions** (Event Timing; median of 5 [worst]; ms):

| Interaction | Desktop Fast 4G | Desktop Slow 4G | Mobile Fast 4G | Mobile Slow 4G |
|---|---|---|---|---|
| Menu (mega / drawer) open, `/` | 192 [616] | 144 [352] | 88 [168] | 120 [312] |
| Menu open, `/case-studies/` | 152 [272] | 72 [184] | 120 [224] | **336** [672] |
| Menu open, case page | 56 [192] | 40 [232] | 72 [176] | **368** [912] |
| Menu open, `/contact/` | 88 [200] | 24 [56] | 56 [80] | **304** [688] |
| Menu open, `/how-we-work/` | 56 [104] | 144 [648] | 120 [304] | **328** [512] |
| Offer panel click, `/` / `/what-we-do/` | 56 [64] / 16 [40] | 32 [48] / 40 [48] | n/a (stack mode) | n/a |
| Form submit, invalid / valid (`/contact/`) | 40 [288] / 352 | 40 [56] / 56 | 48 [72] / 72 | 208 [1,040] / 160 |

## 4. Root causes found in traces

**R1: The hero video becomes the home LCP**
- `ui.js:118-163` attaches `<source>` after `load` plus `requestIdleCallback`.
- `.hero__video` fades in from opacity 0 (`blueprint.css:273-274`).
- When the first frame paints, the video box (54% of the hero) is larger than the text, so Chrome records it as the new LCP candidate at about 5–6 s.
- Field CrUX would show the same pattern for every desktop visitor who is not on reduced motion or data saver.

**R2: Synchronous layout in startup JS before first paint**
- The layout trace (`perf-trace-layout.mjs`, 1× CPU) shows `fit()` in `src/assets/js/analytics.js:68-74` reading `banner.offsetHeight` during `DOMContentLoaded`.
- It runs on every first visit, because the consent banner shows until a choice is made.
- This forces a full style recalc plus layout of the whole document (60–107 ms style + 213–247 ms layout at 1×, before FCP).
- It then writes `--consent-h` and `scroll-padding-bottom` on `<html>`, which invalidates that work, so the browser lays out again for first paint.
- The offer component's `measure()` (`ui.js:290-313`, via `applyMode`) adds a second forced layout.
- At 4× and 6× CPU this is the 0.4–4.3 s of "pre-FCP blocking" in the table, and the reason FCP equals LCP on almost every page.

**R3: GSAP refreshes on `/how-we-work/`**
- `explode.js:69-90` calls `ScrollTrigger.refresh()` after `fonts.ready` and `load`, and again on every body resize of more than 4 px.
- The load trace shows 87 layouts, `TimerFire` up to 2.5 s and `FunctionCall` up to 8.6 s at 4× CPU.
- That is the 2.0–5.4 s TBT.
- On mobile the timeline is never built, but the 43.7 KB of GSAP still downloads and parses.

**R4: The drawer opens with `showModal()` on a 900-element document**
- At 6× CPU the click handler took 64 ms in a clean trace: style recalc of 461 elements at 27.5 ms, plus 31 ms layout.
- Under the measured contention it took 110–725 ms, because `showModal()` makes the whole document inert and restyles it.

**R5: Mega menu presentation delay**
- At 4× CPU the open costs a 61 ms full-page layout (`perf-trace-interaction.mjs`).
- The Event Timing worst cases (300–600 ms) are mostly presentation delay on `pointerdown`, the first paint after input.

## 5. Prioritized gaps

| Pri | Gap | Fix | Effort |
|---|---|---|---|
| **P0** | Home desktop LCP 5.8–6.2 s because the decorative video becomes LCP (R1) | Render the poster (`hero-poster.webp`, 1920×1080; about 40–60 KB as a 1280 px AVIF/WebP) as an `<img fetchpriority="high">` in the same box at first paint, with the video layered over it. LCP then lands on the poster early and the same-size video never replaces it. Also skip the video when `effectiveType` is `3g` or `downlink < 5`, and serve the 1440p file only when `devicePixelRatio > 1.5`. | S |
| **P0** | FCP/LCP held back by forced layout in startup JS (R2): mobile Slow 4G LCP 3.2–5.6 s; desktop pre-FCP blocking up to 4.3 s | In `analytics.js:68-74`, stop reading `offsetHeight` at startup. Use a `ResizeObserver` on the banner, which fires after layout with no forced reflow, or fixed CSS (`--consent-h: calc(…)` per breakpoint). In `ui.js`, defer `applyMode()`/`measure()` for the offer component to `requestAnimationFrame` after first paint or to an `IntersectionObserver` on the track. Rule: no layout reads in `onReady`. | S–M |
| **P1** | `/how-we-work/` TBT 2.0–5.4 s (R3) | Collapse the three refresh paths into one debounced `ScrollTrigger.refresh()` after `fonts.ready && load`. Drop the body `ResizeObserver` or raise its threshold and gate it on `matchMedia`. Do not load `gsap`/`ScrollTrigger`/`explode` below 64em, or for reduced motion: inject the scripts from `site.js` only when the media query matches (`src/build.mjs:100-101`, `layout.mjs:107`). | M |
| **P1** | Mobile drawer INP 304–368 ms median on Slow 4G with 6× CPU (R4) | Pre-render the drawer `display:none` and open it with a class toggle plus a focus trap, or keep `<dialog>` but call `show()` with `inert` on `main` only. Add `content-visibility: auto; contain-intrinsic-size` to below-the-fold `section.band` so restyle and layout skip off-screen content (0 elements use it today). | M |
| **P1** | Fonts are 55% of page bytes, and 2 preloads compete with the CSS | Subset both variable fonts to the glyphs actually used (Latin basic plus punctuation; expect 30–40% less). Keep preload only for the hero/headline face (Outfit). Add metric-matched fallbacks (`size-adjust`, `ascent-override`) so swap stays shift-free. | S |
| **P1** | nginx deploy loses Brotli and has no HTTP/2 | Enable `brotli_static on;` (ngx_brotli) and `listen 443 ssl http2;` (plus `http3` if available) in `docs/nginx-snippet.conf`, or document Netlify as the reference host. | S |
| **P2** | No ETag or Last-Modified, so `no-cache` HTML always re-downloads | Emit a weak ETag (hash or mtime) in `serveFile` (`server/server.mjs:213-251`) and answer `If-None-Match` with 304. nginx does this by default. | S |
| **P2** | 73–86% of CSS unused per page | Split per page type, using the existing `pages-*.css` / `v4-*.css` sources: core plus a page bundle. Or inline critical CSS of about 8 KB and load the rest non-blocking. | M |
| **P2** | Logo is 1154×205 and 12.4 KB for a 150×27 slot. Unhashed images get a 1 h cache | Ship the logo as SVG, or a 300 px WebP of about 2 KB. Fingerprint `logo`, partner SVGs and the favicon so they get `immutable`. | S |
| **P2** | Offer track: 4–7% of frames over 50 ms on desktop 4× CPU; label shift 0.02 CLS during scroll | In `scrub()` (`ui.js:365-392`), only write `hidden`/`inert`/`classList` when the value changes. Animate the label and number with transform, not layout. | S |
| **P2** | `/eventops/` load shift of 0.025–0.043 (`section#why`, `phero__media`) | Reserve the hero media box with `aspect-ratio`, and add fallback font metrics (see the fonts gap). | S |
| **P2** | Admin: uncompressed HTML (up to 158 KB), `no-cache` CSS/JS, unhashed fonts; CSV export built in memory | Reuse the public `.br`/gzip path for admin responses (dynamic gzip is fine at this size). Hash `admin.css`/`admin.js`/fonts and mark them `immutable`. Stream the CSV row by row. | S–M |

## 6. What is already best-in-class

- **Tiny, first-party-only delivery.** About 150 KB and 7 requests per page with Brotli, against Web Almanac medians of about 2.3 MB and about 70 requests. There are no third-party scripts, tags or fonts, the CSP is `'self'`, and analytics is first-party and consent-gated.
- **A correct asset pipeline.**
  - Every CSS, JS, font and media file is content-hashed and served `immutable` for a year.
  - Brotli and gzip copies are precompressed at build time, with correct `Vary: Accept-Encoding` and q-value parsing (`server/server.mjs:233-247`).
  - Byte-range support makes Safari video work.
- **Disciplined JavaScript.** One 16 KB Brotli bundle, all `defer`, with no framework and no hydration. GSAP is self-hosted and loaded only on the one page that uses it.
- **Font hygiene.** Self-hosted WOFF2 variable fonts, Latin subset, preloaded with `crossorigin`, and `font-display: swap`.
- **Video etiquette.** Desktop only; loads after `load` plus idle; skipped for `prefers-reduced-motion`, `saveData` and 2G; resolution picked by device pixels; paused off-screen and in hidden tabs; has a pause button.
- **Layout stability.** CLS ≤ 0.043 on load and ≤ 0.026 while scrolling through both scroll-driven sections. The GSAP pin scrolls at a frame p95 of about 17 ms, even at 4× CPU.
- **DOM size** of 660–1,010 elements, and an admin that answers in 4–41 ms with 5,000 leads, behind indexed, paginated queries.
