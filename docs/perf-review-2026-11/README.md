# Performance review: before vs after the visual work (25–26 Nov 2026)

**Question from the owner:** the site feels slower overall since the visual work. Did the updates affect speed, and can it be optimised?

**Versions compared** (both servers were only read; neither was stopped or rebuilt):
- **BEFORE**: the live build on `:4173`. Its CSS bundle, minified, is byte-for-byte the size of the `77a521c` sources (133,872 B before font-URL substitution, 133,943 B served), so it is the tree from before `aa435a9`/`1805348`.
- **AFTER**: the preview on `:4190`, built from `4324635`.
- **Range reviewed:** `1805348` (visual rollout) → `4324635`, which covers 11 commits. `src/` changes: +2,234 / −1,149 lines across 36 files.

**Scope:** review and proposals only. No site code, `dist/`, `local-data/` or `src/` was touched, and nothing was committed. Scripts and raw data are in `scripts/` and `scripts/out/`.

## Method

| Script | What it measures |
|---|---|
| `lab.mjs` | 8 pages × 3 configs × 2 versions × 3 runs = **144 cold loads**. Versions are interleaved and their order alternates every run. Captures FCP, LCP, CLS, TBT (long tasks after FCP), bytes per resource type, requests, DOM size, SVG nodes and fonts. |
| `scroll.mjs` | rAF frame rate while wheel-scrolling through the home offer panels, the How we work assembly, the service diagram and the whole home page. Desktop 1350×940, at 1× and 4× CPU, 3 runs. |
| `paint-sources.mjs` | Paint trace while scrolling 0 → 4,000 px on the service page, with the same range on both versions. Also supports CSS what-ifs. |
| `mainthread.mjs` | Load main-thread cost with the network taken out: mobile, 4× CPU, 5 runs. Reads CDP `Layout`/`RecalcStyle`/`Script`/`Task` durations. |
| `coverage.mjs` | CSS/JS coverage after load plus a full scroll; SVG complexity, fonts, images, layout and style at load. |
| `css-layers.mjs` | Static analysis of the CSS bundle at a git ref: file sizes and selectors defined in several files. |
| `experiments.mjs` | What-if CSS injected into AFTER only: draw-on variants and `content-visibility`. |

**Configurations:**
- **Pages:** `/`, `/what-we-do/`, `/what-we-do/campaign-operations/` (service), `/how-we-work/`, `/who-we-serve/pharmaceuticals/` (industry), `/case-studies/`, `/case-studies/oncology-co-commercialized-launch/` (case) and `/contact/`.
- **Desktop:** 1350×940, DPR 1, no CPU or network throttling (as the brief asks).
- **Mobile:** 412×823, DPR 1.75, **4× CPU** with DevTools Fast 4G (9 Mbps, 165 ms) or Slow 4G (1.6 Mbps, 562 ms).
- Chrome headless (system Chrome, playwright-core), cold cache. POST requests to `/api/*` were answered locally, so nothing was written to either server.

**Machine load: not quiet. Read this before the timings.**
- 14 cores; 34% CPU before the first run, with Edge WebView, the IT agent, VS Code and other Chrome instances active.
- Machine CPU during the work:

| Run set | Machine CPU |
|---|---|
| Lab | 22–84%, median 48% |
| Scroll | 28–76%, median 42% |
| Main-thread runs | 36–86%, median 46% |
| What-if experiments | mostly **80–86%** |

- Timing differences under about 300 ms (FCP/LCP) and about 200 ms (TBT) are within run-to-run noise.
- Deterministic numbers carry the verdict: bytes, requests, DOM and SVG counts, paint counts, layout counts, and the A/B what-ifs run back to back.

**Data that was thrown away (kept for audit, not used):**
- `out/INVALID-csp-blocked-*`: the site CSP (`style-src 'self'`) silently blocked the injected `<style>`, so those what-ifs measured the baseline. They were re-run with `bypassCSP`.
- `out/trace-load.json`: the thread selection in `trace-load.mjs` was wrong and returned near-zero sums. `mainthread.mjs` (CDP metrics) replaces it.

## 1. Before/after tables (median of 3 runs; Δ = after − before)

### Weight and requests: deterministic, the same on every run

| Page | Total KB, desktop | Total KB, mobile | Requests | HTML KB (Brotli) | DOM elements |
|---|---|---|---|---|---|
| home | 2,274.8 → 2,210.8 (−64; video 2,026 both) | 183.5 → 119.5 (**−35%**) | 10 → 8 (desktop), 8 → 6 (mobile) | 8.5 → 9.6 (+1.1) | 736 → **885 (+149)** |
| what we do | 183.4 → 117.2 (−36%) | 183.4 → 117.2 | 8 → 6 | 8.5 → 7.3 | 770 → 681 |
| service | 184.7 → 120.4 (−35%) | same | 8 → 6 | 9.8 → 10.5 (+0.8) | 827 → **955 (+128)** |
| how we work | 185.5 → 120.0 (−35%) | same | 8 → 6 | 10.6 → 10.1 | 891 → **948 (+57)** |
| industry | 182.6 → 116.7 (−36%) | same | 8 → 6 | 7.6 → 6.7 | 595 → 526 |
| case studies | 186.4 → 120.3 (−35%) | same | 8 → 6 | 11.5 → 10.4 | 842 → 799 |
| case | 183.9 → 117.8 (−36%) | same | 8 → 6 | 9.0 → 7.9 | 657 → 599 |
| contact | 132.2 → 115.9 (desktop), 182.4 → 115.9 (mobile) | | 7/8 → 6 | 7.4 → 5.9 | 560 → 450 |

**Transfer by resource type, per page** (KB on the wire; the same on every page except where noted):

| Type | Before | After | Δ | Why |
|---|---|---|---|---|
| CSS (1 file, Brotli) | 22.1 | 24.0 | **+1.9** | Raw 133.9 → 146.8 KB (+9.6%) |
| JS (1 file, Brotli) | 21.9 | 22.5 | +0.6 | Raw 78.4 → 81.3 KB (`kit.js`, header scroll listener) |
| Fonts | 82.7 (Outfit + Nunito Sans, 2 preloads) | **32.5** (Outfit only, 1 preload) | **−50.2** | Nunito Sans dropped (`1fbcc6a`, `c908fd4`) |
| Images | 40.2 (logo + logo-on-dark) | 22.8 (logo) | −17.4 | Dark logo no longer requested |
| Home poster (desktop) | 65.9 | 65.9 | 0 | |
| Video (home desktop only) | 2,025.9 | 2,025.9 | 0 | Same 1080p WebM and the same gating |
| Favicon / other | 7.3 | 7.3 | 0 | |

### Lab timings

**Desktop, unthrottled.** FCP = LCP on every page. Machine CPU per cell was 35–78%.

| Page | FCP/LCP ms | Δ | TBT ms | CLS |
|---|---|---|---|---|
| home | 784 → 584 | −200 | 0 → 0 | 0 → 0.002 |
| what we do | 488 → 516 | +28 | 0 → 0 | 0.014 → 0.027 |
| service | 360 → 396 | +36 | 0 → 0 | 0 → 0 |
| how we work | 320 → 368 | +48 | 0 → 0 | 0 → 0 |
| industry | 244 → 288 | +44 | 0 → 0 | 0 → 0 |
| case studies | 340 → 316 | −24 | 0 → 0 | 0 → 0 |
| case | 356 → 344 | −12 | 0 → 0 | 0 → 0 |
| contact | 312 → 412 | +100 | 0 → 0 | 0 → 0 |
| **Pooled median** | **330 → 356** | **+26** | 0 → 0 | ≤ 0.027 |

**Mobile, 4× CPU, Fast 4G.** LCP equals FCP in every cell.

| Page | FCP/LCP ms | TBT ms |
|---|---|---|
| home | 1,936 → 3,372 | 653 → 199 |
| what we do | 2,336 → 2,612 | 208 → 235 |
| service | 3,224 → 3,716 | 257 → 142 |
| how we work | 2,828 → 2,444 | 97 → 266 |
| industry | 2,272 → 3,092 | 182 → 287 |
| case studies | 3,460 → 3,052 | 170 → 133 |
| case | 2,484 → 3,168 | 224 → 124 |
| contact | 2,456 → 2,876 | 174 → 59 |
| **Pooled median** | **2,522 → 3,130 (+608)** | **214 → 138 (−76)** |

**Mobile, 4× CPU, Slow 4G:**

| Page | FCP ms | LCP ms | TBT ms |
|---|---|---|---|
| home | 4,488 → 3,896 | 4,488 → 3,896 | 1,686 → 1,664 |
| what we do | 3,608 → 3,756 | 3,908 → 4,076 | 854 → 984 |
| service | 4,092 → 3,736 | 4,092 → 4,000 | 999 → 1,055 |
| how we work | 4,008 → 4,240 | 4,008 → 4,608 | 1,511 → 1,109 |
| industry | 4,040 → 3,388 | 4,040 → 3,588 | 1,058 → 625 |
| case studies | 3,840 → 3,448 | 4,260 → 3,728 | 1,096 → 963 |
| case | 4,240 → 3,304 | 4,240 → 3,704 | 1,394 → 921 |
| contact | 3,676 → 3,336 | 4,076 → 3,504 | 267 → 576 |
| **Pooled median** | **4,012 → 3,478 (−534)** | **4,070 → 3,836 (−234)** | **1,094 → 924 (−170)** |

CLS was 0.000 on every mobile cell, in both versions.

**How to read the mobile rows: they point in opposite directions, so they are noise, not a regression.**
- Fast 4G FCP got 0.6 s worse, while Slow 4G got 0.5 s better. AFTER sends 64 KB and 2 requests *less*, which should help most on the *slower* network.
- Per-run spreads reach ±1.5 s; for example, home BEFORE ran 1,388 / 1,936 / 2,600 ms.
- The network-free main-thread runs (5 per page, below) show FCP **improving** on 7 of 8 pages: pooled 1,446 → 1,054 ms.
- No mobile cell can be called a regression on this machine.

### Main-thread cost at load (mobile, 4× CPU, no network throttle, median of 5)

This is the deterministic view of "is the page heavier to render". Times are in throttled ms.

| Page | Task total | Layout | Style | Layouts | FCP |
|---|---|---|---|---|---|
| **home** | 1,456 → **2,548 (+75%)** | 682 → 1,241 | 359 → 494 | 6 → 9 | 1,404 → 1,224 |
| **what we do** | 1,559 → **2,295 (+47%)** | 726 → 755 | 335 → 480 | 5 → 6 | 1,196 → 1,832 |
| **service** | 1,684 → **2,114 (+26%)** | 719 → 996 | 333 → 385 | 4 → 9 | 1,244 → 852 |
| **how we work** | 1,714 → **2,304 (+34%)** | 753 → 1,210 | 480 → 402 | 4 → 9 | 1,540 → 736 |
| industry | 1,380 → 1,063 (−23%) | 586 → 441 | 302 → 231 | 4 → 5 | 1,332 → 756 |
| case studies | 2,036 → 1,850 (−9%) | 854 → 871 | 449 → 347 | 5 → 6 | 1,768 → 1,560 |
| case | 1,944 → 1,616 (−17%) | 746 → 555 | 365 → 350 | 7 → 7 | 1,532 → 1,080 |
| contact | 1,644 → 1,273 (−23%) | 784 → 365 | 314 → 317 | 6 → 4 | 1,356 → 1,060 |

On the four pages that carry the new kit drawing or offer panels, main-thread work after load grew by **26–75%**, and the layout passes roughly doubled (4–6 → 9). Pages without a drawing got lighter. Most of this work lands after FCP, so first paint is not delayed. The page is busier for about 1 s after it appears.

### Scroll smoothness (desktop 1350×940, median of 3)

| Section | CPU | fps | p95 frame | Frames > 33 ms | Long-task ms |
|---|---|---|---|---|---|
| Home offer panels | 1× | 56.7 → 60 | 17 → 17 | 1.5 → 0 | 0 → 0 |
| | 4× | 48.5 → 46.2 | 50 → 42 | 7.5 → 9 | 632 → 767 |
| **How we work assembly** | 4× | 40.1 → **56.1** | 66.8 → 33.3 | 18 → 4 | **1,092 → 37** |
| Service diagram | 1× | 59.1 → 60 | 17 → 17 | 0.5 → 0 | 0 → 0 |
| **Service page, same range (0–4,000 px)** | 4× | **52.5 / 53.2 / 50.4 → 41.2 / 34.4 / 39.1** (−25%) | | 6–8 → 21–30 | |
| Home, whole page | 1× | 60 → 59.6 | 17 → 17 | 0 → 0 | 0 → 0 |
| | 4× | 55.4 → 49.3 | 33 → 33 | 6 → 12 | 420 → 388 |

- **Unthrottled desktop holds 60 fps everywhere in both versions.**
- At 4× CPU (a mid-range laptop or phone), How we work got much smoother. The pin's 1 s of long tasks is gone, because `311046e` replaced the old assembly with a light kit drawing.
- The **service page (and any page with a kit draw-on) got about 25% choppier**: main-thread Paint went from 129–251 ms to 385–563 ms over the same 4,000 px, and document-layer repaints went from 10 to 27–42 (`out/scroll-samerange.txt`, `out/paint-sources.txt`).

### CSS, JS, SVG, fonts, caching

**CSS bundle (`out/css-layers.json`):**

| Measure | Before | After |
|---|---|---|
| Source files | 16 | 19 (+ `v5-kit`, `v5-proof`, `v5-hero`) |
| Rules | 1,470 | 1,627 |
| Selectors defined in 2+ files | 85 | **100** |
| Selectors defined in 3+ files | 14 | 18 |
| `!important` | 35 | 46 |
| `:has(` | 30 | 31 |
| `@keyframes` | 12 | 17 |
| `@media` | 119 | 140 |

- `:root` blocks appear in 3 files (`tokens`, `blueprint`, `v4-viewport`).
- `.band--midnight`, `--navy` and `--deep` are each defined in 5 files.
- `h2`/`h3`/`h4` are restyled in `base`, `v4-type` and `v5-hero`.

**Unused CSS per page:** 74–87% before and 76–89% after (desktop `/contact/` 88.9%, `/` 75.7%). **Unused JS:** 53–76% in both versions (`out/coverage.json`).

**SVG complexity:**

| Page | SVG elements | Hidden SVG nodes (desktop) | Inline SVG |
|---|---|---|---|
| home | 158 → **318** | 112 → 164 | 12.4 → 23.5 KB (41% of HTML) |
| service | 241 → **380** | 80 → 167 | 18.3 → 30.5 KB (48%) |
| how we work | 307 → **459** | 80 → 237 | 20.5 → 34.2 KB (55%) |
| Text pages | 88–116 → 32–60 | | Fewer icons |

- Hidden nodes come mostly from the phone or desktop twin of each kit figure.
- The largest single SVG grew from 8.9 to 15.6 KB.
- AFTER has 10 `<linearGradient>`s per kit page. It has **no** `feDropShadow` filters; those were removed in the pare-back.
- Animated groups: 26 `.k-in` on home, 36 on service and 56 on How we work (static on desktop there, because the scroll timeline drives it).

**Fonts:** 1 file (Outfit variable, 32.3 KB, `swap`, preloaded, metric fallback) against 2 files and 82.7 KB before. Neither file is subset.

**Images and video:** unchanged. Poster: 66 KB WebP, `fetchpriority=high`, desktop only. Video: 2.07 MB 1080p WebM, desktop only, skipped on slow connections. The logo is 22.3 KB in both versions; it was 8 KB in October and grew in `ccf647e`, before this range.

**Caching and compression:** unchanged and correct.
- HTML is `no-cache` with a weak ETag; `If-None-Match` returns **304**.
- Hashed CSS, JS, fonts, images and media are `public, max-age=31536000, immutable`.
- Brotli on HTML, CSS and JS; video has `Accept-Ranges`.

## 2. Verdict

**Load speed did not get worse. It got slightly better.**
- Every page now sends **about 64 KB (35%) less and 2 fewer requests**, because one font family replaced two and the dark logo is gone.
- Desktop FCP/LCP is unchanged within noise (pooled 330 → 356 ms, all well under 1 s). TBT is 0 and CLS is at most 0.027.
- The mobile medians move in opposite directions on Fast and Slow 4G, so they are noise. The network-free runs show FCP improving.

**What did get worse is how much work the new drawings cost after the page appears and while scrolling.**
- **Load main thread:** +26% to +75% after load on the pages with kit drawings or offer panels (home +75%). Layout passes went from 4–6 to 9.
- **Scrolling:** on pages with a draw-on figure (home "How it runs" and the six service pages), scrolling through the drawing at 4× CPU drops from about 52 to about 38 fps (−25%), with 3–4× as many janky frames.
- How we work is the exception: it is much smoother than before (40 → 56 fps, 1.1 s → 0.04 s of long tasks).

**Is it noticeable?**
- On a fast desktop: no. Every case holds 60 fps and loads in under 0.6 s.
- On a mid-range laptop or phone: yes, slightly. The stutter while scrolling past a drawing as it draws on is the most likely source of "it feels slower". So is the home page staying busy for about 1 s after first paint on slower CPUs.
- This is a smoothness regression, not a loading regression.

## 3. Root causes (ranked by measured impact)

| # | Cause | Evidence | Files | Commits |
|---|---|---|---|---|
| 1 | **Kit draw-on animates non-composited SVG children.** 26–36 `<g class="k-in">` fade on opacity over a 1 s, 8-step stagger, and `.k-draw` strokes animate `stroke-dashoffset` for 1.2 s. SVG children are never composited, so every frame repaints the figure and the document layer under it. | Same-range scroll at 4×: 52 → 38 fps; Paint 2–3×. **Disabling only the draw-on brings the service page back to 56.6 fps** (p95 17 ms, 2 frames over 33 ms), against a 41.5 fps baseline in the same session (`out/experiments-raw.jsonl`, `out/paint-whatif.txt`). The header shadow, phone SVG, box-shadow and `vector-effect` were each ruled out by bisect. | `src/assets/css/v5-kit.css:80-90`, `src/assets/js/kit.js:21-41` | `1805348` (added), `15b7316`/`10428ea`/`dd9bb0b` (reworked: opacity only, 8 steps), `4324635` (home figure) |
| 2 | **Bigger DOM from inline kit SVGs, with both the desktop and phone drawing shipped to every device.** One of the two is always `display:none`. | SVG elements +139 to +160 on home, service and How we work; hidden SVG nodes 164–237; inline SVG is 41–55% of HTML. DOM +57 to +149. Load task time +26–75% and layout passes 4–6 → 9 on exactly these pages. | `src/templates/bp.mjs` (`ksvg`/`kfigure`), `src/templates/drawings.mjs` | `1805348`, `dd9bb0b`, `311046e` (How we work kit drawing), `4324635` (home How it runs) |
| 3 | **`kit.js` startup reads layout after writing.** It adds `k-js` and un-hides the list button (writes), then calls `getBoundingClientRect()` per figure (a read), then adds `k-armed` (a write). That forces a synchronous layout on every kit page at startup. | Layout count rises on kit pages only (home, service and How we work 4–6 → 9). This is inferred from the code plus the counts; it could not be isolated in a trace (see the discarded trace above). | `src/assets/js/kit.js:9-40` | `1805348`, `15b7316` |
| 4 | **CSS growth by layering, not replacing.** Three new override files; +12.8 KB raw and +1.9 KB Brotli on every page; 100 selectors defined in several files; 46 `!important`. | Render-blocking cost is small (+1.9 KB is about 2 ms at 9 Mbps). The cost is in style recalc and maintenance: unused CSS is 76–89%, and the `.band--*` and `h2–h4` cascades span 3–5 files. | `v5-kit.css`, `v5-proof.css`, `v5-hero.css`, `components.css`, `v4-type.css`, `blueprint.css` | `1805348`, `2f83c94`, `1fbcc6a`, `c908fd4` |
| 5 | **What we do offer panels: heavier style work at load** (style 335 → 480 ms, task +47%). No drawing is involved. | The panels were restored in `8463eac` after the `15b7316` redesign, and `v4-offer.css` was rewritten twice. Scroll fps there is unchanged. | `src/assets/css/v4-offer.css`, `src/assets/js/ui.js` | `15b7316`, `8463eac` |

**Ruled out:**
- Fonts, images, video and caching are better or unchanged.
- JS weight grew by only 0.6 KB.
- The new sticky-header shadow transition (`2f83c94`, `nav.js`): turning it off made no measurable difference.
- `feDropShadow` filters were already removed.

## 4. Optimisation proposals (ranked by impact against effort; the approved look is kept)

| # | Proposal | Expected gain | Effort | Risk |
|---|---|---|---|---|
| 1 | **Make the draw-on cheap.** (a) Collapse the stagger to one or two steps and shorten the fades to about 0.3 s and the strokes to about 0.6 s (`v5-kit.css:82-90`). Or (b) fade the whole `<svg>` as **one** composited layer (`will-change: opacity` on `.k-svg`) and keep only the `.k-draw` stroke reveal. The end state is identical; only the build-up timing changes. | Measured at 4× CPU on the service page: (a) **41.5 → 49.2 fps**; (b) 41.5 → 48.5 fps. The ceiling with no draw-on is 56.6 fps. Home: 48 → 54.9 fps with (a). Restores about 60–80% of the scroll loss. | S (CSS only) | Low. The motion is a little less elaborate, so the owner should see it once. |
| 2 | **Play the draw-on only where it is cheap:** gate arming in `kit.js` with `matchMedia('(min-width:64em)')`, and optionally `navigator.hardwareConcurrency > 4`. Phones and low-end devices get the finished drawing, which is what they already get with reduced motion. | Removes the scroll jank on phones entirely (no-draw-on ceiling). | S | Low. The phone motion is lost, and phones show the simpler drawing anyway. |
| 3 | **Batch `kit.js` reads before writes:** read every figure's rect first, then add `k-js`/`k-armed` in one pass, or arm from IntersectionObserver alone without `getBoundingClientRect`. | Removes the forced startup layout on every kit page: about 1 of the extra 3–5 layout passes. Estimated −50 to −150 ms of main thread at 4× CPU on home; to be confirmed. | S | Very low. Behaviour stays the same. |
| 4 | **Stop shipping the hidden twin SVG.** Either put the phone drawing in a `<template>` that `kit.js` clones below 64em (no-JS phones keep the existing text list), or apply `content-visibility: hidden` to the hidden twin. | DOM −150 to −240 nodes and HTML −5 to −10 KB raw on home, service and How we work. That is a large part of the +26–75% load main-thread growth (estimated −10 to −25% task time on those pages). | M | Medium. No-JS phones lose the phone drawing (the text list remains). Print styles need checking. |
| 5 | **`content-visibility: auto; contain-intrinsic-size: auto 900px` on below-the-fold `.band`s** (also the October P2 item). | Unproven here: the what-if ran at 80–86% machine CPU and was mixed (home task 5.8 → 2.0 s, How we work worse). Re-measure on a quiet machine before adopting. | S | Low to medium: scrollbar jump and anchor offsets (`scroll-margin`). |
| 6 | **Retire CSS layers** (council M6). Fold the `v5-*` overrides, `.band--*` and `h2–h4` into their base files, then adopt `@layer` (tokens, base, components, pages). After that, consider a core plus per-template split. | −10 to −15 KB raw and −2 to −3 KB Brotli per page; fewer selectors to match. Mostly maintainability; the load gain is small. | M | Medium: cascade regressions, so it needs a screenshot diff. |
| 7 | **Subset Outfit** (Latin, `pyftsubset`). | 32 → about 20 KB per page on a first visit. | S | Low. |
| 8 | Carried over from October: `brotli_static on` in nginx, and a quiet-machine or CI Lighthouse run plus `web-vitals` RUM. | +10–18% bytes saved behind nginx; trustworthy LCP/INP numbers. | S–M | Low. |

**Recommended order:** 1 + 3, which take an afternoon of CSS and a few lines of JS. Then 2. Then 4 if service-page load on phones still matters.

## 5. Score on the October rubric

**Method:**
- The same 19 criteria as `docs/reaudit-2026-10/01-performance.md`, with the same thresholds.
- That report doesn't publish its weights, so this review uses equal weights: Pass = 1, Pass/Partial split = 1, Partial = 0.5, Fail = 0, out of 19. Applied to October's statuses, this reproduces **74**, and gives 61 against the original audit's 62.
- **Protocol difference:** the brief asked for unthrottled desktop, where October used 4× CPU desktop, and this machine was quieter (median 42–48% against 83%). Both versions below are scored on **today's** evidence, so the before/after comparison is fair, but neither number compares directly with October's 74.
- Criteria not re-measured are carried over unchanged for both versions: INP (#2), Speed Index (#6), compression and nginx (#8), HTTP/2 (#10) and admin (#19).

| # | Criterion | Before | After | Note |
|---|---|---|---|---|
| 1 | LCP ≤ 2.5 s | Partial | Partial | Desktop 16/16 pass; mobile mostly fails in both (noise either way) |
| 2 | INP | Partial | Partial | Carried |
| 3 | CLS | Pass | Pass | ≤ 0.027 |
| 4 | FCP | Partial | Partial | Desktop pass, mobile above 1.8 s |
| 5 | TBT | Partial | Partial | Desktop 0; mobile 60–650 ms (Fast 4G) and 0.6–1.7 s (Slow 4G) in both |
| 6 | Speed Index | Partial | Partial | Carried |
| 7 | Page weight / requests | Pass | Pass | 183 → 118 KB, 8 → 6 requests |
| 8 | Compression | Pass/Partial | Pass/Partial | Carried |
| 9 | Caching | Pass | Pass | 304 and immutable verified |
| 10 | HTTP/2 | Pass | Pass | Carried |
| 11 | Fonts | Partial (2 files, 82 KB, not subset) | **Pass** (1 file, 32 KB, preloaded, metric fallback) | ▲ |
| 12 | Images | Pass | Pass | |
| 13 | Video | Pass | Pass | Unchanged |
| 14 | JS cost | Pass | Pass | +0.6 KB; forced layout in `kit.js` is a watch item |
| 15 | CSS cost | Partial | Partial | +1.9 KB; 76–89% unused; more layers |
| 16 | Scroll-driven sections | Pass/Partial (How we work 40 fps, 1.1 s of long tasks) | Pass/Partial (How we work fixed; draw-on pages 38 fps) | One regression traded for another |
| 17 | Third parties | Pass | Pass | |
| 18 | DOM size | Pass | Pass | Max 891 → 955; Lighthouse warns at about 800 |
| 19 | Admin | Pass/Partial | Pass/Partial | Carried |

**Score: BEFORE 82 / 100, AFTER 84 / 100 (+2).** The font consolidation earns the gain. The draw-on scroll cost is not yet enough to drop a criterion, but it is the item to fix next. Proposals 1–3 would make #16 a clean Pass. That doesn't change the number under this equal-weight method, because a split already scores 1, but it would on a CWV-weighted one. The next points come from mobile TBT and LCP (#1, #4, #5), and proposals 3–5 are the ones that target those.

## 6. After fixes (27 Nov 2026): proposals 1, 2 and 3 + 4 implemented

The owner approved the top three fixes. The approved look is unchanged: same drawings, layout and colours. Nothing was committed.

### What changed

| Fix | Change | Files |
|---|---|---|
| **1. Cheap draw-on** | The whole `<svg>` now fades in as **one composited layer**: opacity only, 0.3 s, no stagger and no `will-change` (Chrome composites the running fade by itself). kit.js drops `.k-armed` when the fade ends. The 26–56 per-group fades (`.k-in` / `.kd-N`) and the `stroke-dashoffset` reveal (`.k-draw`) are gone, so `K.group` no longer emits a wrapper `<g>`. A Chrome trace (`scripts/anim-composite.mjs`) confirms the fade runs on the compositor, with no `compositeFailed`. Main-thread Paint while a figure fades is 17.8 ms, against 137.7 ms before (1× CPU). I also measured a fade plus a 16 px rise (transform) and dropped it: it cost about 4 fps more at 4× CPU than the plain fade. | `v5-kit.css`, `kit.js`, `bp.mjs`, `blueprint.css` (How we work stand-down) |
| **2. Desktop only** | Figures are armed only when `(max-width: 63.99em)` does not match and reduced motion is off. Phones and small screens show the finished drawing with no animation. | `kit.js` |
| **3. Startup forced layout** | `getBoundingClientRect()` is gone. A first IntersectionObserver report, which Chrome computes during rendering and never forces, decides which figures start wholly below the view. Only those are armed, while they are still off screen, so a figure already in view never flashes. Every other startup write runs in one pass with no read in between. | `kit.js` |
| **4. One drawing in the DOM** | Only the desktop SVG is live markup. The phone SVG ships inert in `<template class="k-tpl">`. Below 64em, kit.js clones it in place of the desktop SVG and swaps back on `beforeprint` / `afterprint` and on a resize across 64em. It stays CSP-safe: no inline script or style. Without JS, phones keep the visible text list, as before. | `bp.mjs` (`kfigure`), `kit.js`, `v5-kit.css` |

**Kept:**
- The "Show as list" text equivalent and the screen-reader output. Accessibility snapshots of every kit figure match the pre-fix build: **18 of 18 identical**, covering 9 pages × 1440/390 px (`scripts/aria-compare.mjs`).
- Print: the desktop drawing plus its list. The print CSS still forces the drawing complete as a second guard.
- Forced colours: unchanged rules.
- Reduced motion: never armed. The CSS fallback also shows the drawing complete.

`scripts/kit-check.mjs` checked the behaviour end to end:
- Desktop: armed, then fades in, then done.
- Phone: the phone SVG is live, and the list button toggles `aria-expanded`.
- Print and resize: `beforeprint` restores the desktop SVG, and resizing to desktop swaps it back.
- A figure in view on load is never armed.

`tests/kit.test.mjs` now also asserts the phone drawing sits in the template and that no per-group animation classes remain.

### Before vs after (median of 3)

**Machine load: heavy.** Another reviewer was grading the site, and machine CPU ran at **62–86%** (one A/B set at 30%). Each A/B set below ran back to back in the same session against a build of the **pre-fix tree** (`.out-perfbase` on :4187). That build matches the review's AFTER: its DOM counts equal the review's 885 / 955 / 948. Absolute fps is depressed by the load; the same-session deltas are the reliable read.

**Scroll at 4× CPU, service page, same range 0–4,000 px** (`paint-sources.mjs`, the review's headline measure; `out/paint-sources-fixed.txt`):

| | fps | Frames > 33 ms | Main-thread Paint |
|---|---|---|---|
| Review: before the visual work | 52.5 / 53.2 / 50.4 | 6–8 | 129–251 ms |
| Review: after the visual work | 41.2 / 34.4 / 39.1 | 21–30 | 385–563 ms |
| Same session: pre-fix build | **38.8** (36.6 / 38.8 / 42.4) | 20 | 432 ms |
| Same session: **fixed** | **51.3** (48.3 / 51.3 / 52.2) | **8** | **123 ms** |
| Same session: ceiling, draw-on disabled | 46–53 | 3–15 | |

- **Target ≥ 48 fps at 4× CPU: met.** The median is 51.3 and the worst run 48.3, which is back to the pre-visual-work level.
- Paint is −72% against the same-session pre-fix build, and below the review's pre-visual-work baseline.

**`scroll.mjs` at 4× CPU** (wheel through the section; `out/scroll-raw-final.jsonl`). Machine CPU was 79–86% on the final build. An earlier run of the same CSS, with only the kit.js read step differing, is in brackets (`out/scroll-raw-fixed.jsonl`).

| Section | Review (before → after) | Pre-fix build → fixed, same session |
|---|---|---|
| Service diagram | (4× not in the review table) | 30.2 → **35.2** [32.6 → **53.7**] |
| How we work assembly | 40.1 → 56.1 | 36.4 → **42.3** [49.7 → 53.1] |
| Home, whole page | 55.4 → 49.3 | 30.2 → **38.5** [42.5 → 50.0] |
| Home offer panels | 48.5 → 46.2 | 34.6 → **26.9** [50.0 → 41.9] |

- **Home offer panels (needs checking):** they read worse in both `scroll.mjs` sets. No draw-on runs in that range; the kit figure sits two sections below.
- That result did not reproduce in trace A/Bs (`scripts/scroll-breakdown.mjs`). There, the *same* build swung 3× between back-to-back runs, and whichever context ran first was usually the heavy one.
- I can't separate it from load noise on this machine. It should be re-run on a quiet one.

**DOM after load** (`scripts/dom-count.mjs`, `out/dom-count-fixed.txt`; the counts are the same on every run):

| Page | DOM elements, desktop 1350 | DOM elements, mobile 412 | SVG elements, desktop | Hidden SVG nodes, desktop |
|---|---|---|---|---|
| home | 885 → **765** (−120) | 863 → **733** | 318 → 197 | 164 → 56 |
| service | 955 → **795** (−160) | 955 → **787** | 380 → 219 | 167 → 24 |
| how we work | 948 → **711** (−237) | 948 → **710** | 459 → 221 | 237 → 24 |
| AI | 1,085 → **837** (−248) | 1,085 → **810** | 520 → 271 | 241 → 24 |
| industry (control) | 526 → 526 | 526 → 526 | 60 → 60 | 24 → 24 |

- Every kit page is now back under the review's 800-element Lighthouse warning line.
- **HTML is still slightly smaller even though both drawings still ship:** Brotli 9.6 → 9.5 KB on home, 10.5 → 10.5 KB on service and 10.1 → 9.9 KB on How we work.
- On phones, CDP's `Nodes` metric rises by about 90–160, because template content and the detached desktop SVG count there. Those nodes take no style or layout work.

**Post-load main thread and forced layouts** (`mainthread.mjs`, mobile, 4× CPU, 3 runs; `scripts/forced-layout.mjs`, `out/forced-layout-fixed.txt`):

| Page | Layout passes (median) | Script-forced layouts at startup | Forced by kit.js |
|---|---|---|---|
| home | 7 → 6 | 2 → 1 | 1 → **0** |
| service | 9 → 5 | 1–3 → 1 | 1 → **0** |
| how we work | 6 → 6 | 1–2 → 1 | 1 → **0** |

- The forced layout that remains is nav.js `syncHeader`, which is outside this fix.
- Task and Layout **durations** were not usable at this load: the industry control page, whose code is unchanged, moved +60% between versions.
- **Re-run `mainthread.mjs` on a quiet machine** for the time figures (raw data: `out/mainthread-raw-fixed.jsonl`).

### Follow-up: the "home whole-page regression" (27 Nov, after commit 88ec765)

**The report.** A coordinator A/B (`out/scroll-raw-quiet.jsonl`; 5 runs, alternating order, machine CPU 77–86%) compared BEFORE `a36a36b` (:4184) with AFTER `88ec765` (:4185). Home, whole page, at 4× CPU: **43.4 → 38.0 fps**, long tasks 907 → 2,028 ms.

**What the traces show** (`scripts/home-full-trace.mjs`, `scripts/fade-cost.mjs`):
- **The home "How it runs" fade is not the cause.** Scrolling the figure into view at 4× CPU costs Paint **1–81 ms on 88ec765 against 521–619 ms on a36a36b**. The fade stays composited, with no `compositeFailed`.
- **`<template>` instantiation is not the cause.** It never runs on desktop.
- **kit.js is not the cause.** IntersectionObserver time is level, at 56–124 ms against 75–107 ms.
- **The whole-page scroll is dominated by other work:** the hero video, the header shadow (which fails compositing, as `box-shadow`) and the offer-panel rAF handler (`ui.js update`). Both builds run all of these identically.
- **Run-to-run swings are larger than the gap:**
  - In the quiet A/B, single runs ranged 35.9–46.4 fps BEFORE and 34.7–40.8 AFTER.
  - In my traces, 88ec765 ran 39.2 fps one run and 30.4 the next.
  - In a 3-way 5-run check (`out/scroll-raw-wc3.jsonl`), 88ec765 *beat* a36a36b: 46.8 against 43.0 fps.

**One real cost found and removed:**
- `will-change: opacity` held the armed home SVG on its own compositor layer from page load until the figure was reached, which is almost the whole home scroll. That shows up as extra Commit and PrePaint on every scroll frame (traces: PrePaint up to 492 ms against 163–259 ms).
- `will-change` is now dropped. Chrome still composites the running fade by itself (re-verified with `anim-composite.mjs`), so nothing is promoted until the fade starts.
- Files: `v5-kit.css` (rule plus comment) and the `kit.js` comment.

**Re-run of the same A/B** (`out/scroll-raw-recheck.jsonl`; 5 runs, alternating order; BEFORE `a36a36b` :4184 against this build :4186; machine CPU 79–86%):

| Section | 1× CPU | 4× CPU fps | 4× p95 | 4× frames > 33 ms | 4× long tasks |
|---|---|---|---|---|---|
| Service diagram | 58.1 → 59.2 | **34.8 → 52.2** | 66.6 → 33.4 | 18 → 4 | 182 → 116 ms |
| Home, whole page | 59.4 → 60 | **44.5 → 48.2** (after ahead in 4 of 5 pairs) | 50 → 49.9 | 18 → 16 | 805 → 822 ms |
| Home offer panels | 60 → 59.1 | 43.9 → 44.1 | 50.1 → 66.6 | 13 → 14 | 887 → 653 ms |

- The service-diagram gain holds.
- The home whole-page scroll is level to slightly better. Long-task time is level, with per-run values spanning 407–2,480 ms in both builds.
- **I couldn't reproduce a home regression on this machine.** If one remains, it is below the noise floor of an 80%+ loaded machine.
- **Still open:** a run on a genuinely quiet machine or in CI would settle it. The hero video should be paused in the harness to remove the biggest noise source.

**Checks on this build:**
- `node --test tests/*.test.mjs`: 134 pass, 0 fail.
- `offer-scroll-e2e .out-perffix`: 36 passed, 0 failed.
- `qa.mjs` on a review build (`.out-perfqa`): 151 of 151 passed.
- The visual design is unchanged: the end state is identical, and only the off-screen compositing hint was removed.

### Visual check

- Screenshots are in `shots-after/`: home, service, How we work and AI, each at 1440 px, 390 px, reduced motion, print and forced colours.
- I looked at them, and pixel-diffed them against the same captures of the pre-fix build (`scripts/pixel-diff.mjs`). **Every pair has the same dimensions.**
  - 17 of 20 differ in under 0.05% of pixels, 8 of them in none.
  - The other 3 differ in 2.9–6.8% of pixels: home forced colours and the service and How we work phone captures. All of these are faint anti-aliasing at text and stroke edges, with a maximum channel delta of 26–162.
- Side by side, the drawings are identical.

### Checks

- `node --test tests/*.test.mjs`: 134 pass, 0 fail.
- `node tests/offer-scroll-e2e.mjs .out-perffix`: 36 passed, 0 failed.
- `qa.mjs` on a review build of the same tree (`.out-perfqa`, built without `--production`; QA_PORT 4188, artifacts outside the repo): **151 of 151 checks passed**, including no console errors or CSP violations.
  - A first run against the production build `.out-perffix` stopped at `/design-system/`, because that page exists only in review builds.

**Scripts:**
- **Review scripts, extended:** `scroll.mjs`, `mainthread.mjs`, `paint-sources.mjs` and `lab.mjs` now accept `PERF_VERSIONS` (a JSON version map). `scroll.mjs` also accepts `PERF_TARGETS` and `PERF_CPUS`, and `mainthread.mjs` accepts `PERF_PAGES`. `PERF_TAG` writes `*-tag.jsonl`. With no env set, they behave as before.
- **New:** `shots.mjs`, `pixel-diff.mjs`, `aria-compare.mjs`, `kit-check.mjs`, `dom-count.mjs`, `forced-layout.mjs`, `anim-composite.mjs` and `scroll-breakdown.mjs`.
