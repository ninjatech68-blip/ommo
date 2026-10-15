# 01 · Web performance re-audit (15 Oct 2026)

**Auditor role:** web performance engineer. **Code:** commit `bf431c0` (after Sprints 1–4). **Original report:** `docs/audit-2026-10/01-performance.md` (62/100).

**Target:** an isolated **production** build, `.out-reaudit-perf` (`CONTENT_SOURCE=files OCO_OUT=reaudit-perf node src/build.mjs --production`: 45 pages, 0 placeholders, 0 verification flags). It was served by its own Node server on **:4761** (`NODE_ENV=production`, random secrets, a fresh empty throwaway `DATA_DIR`). No copy of `local-data/oco.db` was used, and the live :4173 server was not touched.

**Benchmarks and method:** the same as the first audit.
- **Desktop:** 1350×940, DPR 1, 4× CPU.
- **Mobile:** 412×823, DPR 1.75, 6× CPU.
- **Networks:** DevTools Fast 4G and Slow 4G presets.
- **Pages and runs:** 8 pages × 4 configs × **3 cold runs**, giving 96 loads. Tables show the **median**. Each cell also had one separate Speed Index pass, and Event Timing was measured over 5 repeats per interaction.

**Scripts:** all in `docs/reaudit-2026-10/scripts/`, with output in `out/`.

| Script | What it does |
|---|---|
| `perf-lab.mjs` | The original lab, plus a machine-CPU sample on every run |
| `perf-summarize.mjs` | Builds the tables |
| `perf-hww-pin-ab.mjs` | New: `/how-we-work/` pin A/B |
| `perf-drawer-close.mjs` | New: drawer open/close breakdown |
| `perf-coverage.mjs` | CSS/JS coverage, fonts and images |

## Machine load (read before the numbers)

- **Load was heavier than in the first audit.** Seven other auditors were running at the same time.
  - Before the first run, with nothing of mine running, the machine was at 86% CPU (14 cores) with 1.6 GB of 16.6 GB RAM free.
  - During the 96 lab runs, machine CPU was **42–86%, median 83%**. The first audit saw 17–74%.
- **Run-to-run spread is wide.** For example, `/eventops/` desktop Fast 4G LCP ranged from 4.04 to 9.38 s.
- **Timing medians are therefore pessimistic, and comparisons with the first audit's timings are weak in both directions.** Mobile Fast 4G got *slower* on every page, although nothing on those pages' critical path got heavier. Same document, CSS and fonts, and 0 forced layouts (Sprint 1 trace).
- **The deterministic evidence carries the verdicts:** bytes, requests, LCP element, CLS sources, layout and style counts, and event processing time.

## 1. Scorecard

| # | Criterion | Original | Now | Δ | Evidence (re-audit) |
|---|---|---|---|---|---|
| 1 | **LCP ≤ 2.5 s** | Fail | **Fail** (lab) | = (cause fixed) | **R1 fixed:** home desktop LCP is now `img.hero__poster` in 3/3 Fast 4G runs. The video is never a candidate. On Desktop Slow 4G the video is **not downloaded at all** (215 KB, 8 requests, 0 media). **R2 fixed:** Sprint 1 traces show 0 forced layouts by site JS during load. But lab medians under 83% machine load are 3.1–5.3 s desktop and 3.1–6.7 s mobile: **0/32 cells ≤ 2.5 s**. FCP = LCP on almost every page, so the remaining time is main-thread and render delay, not a late resource. |
| 2 | **INP ≤ 200 ms** (lab) | Partial | **Partial** | ▲ | **Drawer open (R4) fixed at source:** event processing is now 0–75 ms (was 110–725 ms with `showModal`). Lab medians are 64–240 ms; 3 of 16 mobile cells are above 200 (216, 224, 240), and all three are input delay or presentation delay under load. Drawer close (new probe, 6× CPU): median 192 ms, worst 1,296 ms, processing ≤ 33 ms, the rest presentation delay. **Desktop mega menu: unchanged.** Medians 56–208 ms, worst 184–456 ms, almost all presentation delay on `pointerdown`. Offer click: 32–56 ms. Form submit: 56–304 ms (desktop), 240–400 ms (mobile). The proof-of-work solver is time-sliced into 12 ms chunks (`src/assets/js/forms.js:52-63`), so it does not block input. |
| 3 | **CLS ≤ 0.1** | Pass | **Pass** | = | Load: worst **0.048**, `/eventops/` mobile Slow 4G (`section#why.band`, `p.lead`, `div.phero__actions`; 0.039 on desktop). This is the same source as in the first audit. Every other page is ≤ 0.014. Scroll: 0.021–0.027 on the offer track (`span.offer__label`/`offer__num`). The GSAP pin is 0.000. The font swap is shift-free: Nunito Sans is back, but metric fallbacks are in place (`tokens.css:14-15`). |
| 4 | **FCP** (≤ 1.8 s / 0.9 s) | Fail | **Fail** (lab) | = | Mobile medians 1.83–6.66 s (1/16 ≤ 1.8 s). Desktop 2.74–5.32 s. Pre-FCP blocking is now 145–740 ms on most desktop pages, against 385–4,277 ms before. But under this load, 0.4–3.3 s of long tasks still land before FCP on mobile (rendering of the 550–890-element DOM, with no site-JS layout). |
| 5 | **TBT** (≤ 200 / 150 ms) | Fail | **Fail** | ▲ | `/how-we-work/` desktop: **1,389 ms** Fast 4G, **2,022 ms** Slow 4G (was 2,021 / 5,436). Other desktop pages: 7–562 ms. Mobile: 1–1,140 ms (Fast 4G) and 78–1,690 ms (Slow 4G). These mobile values are noisy under load: mobile `/how-we-work/` loads no GSAP now, yet its 3 runs gave 684 / 1,690 / 1,802 ms. See §4. |
| 6 | **Speed Index** | Partial | **Partial** | = | Mobile Fast 4G 3.07–6.16 s (4/8 ≤ 3.4 s, was 8/8). Mobile Slow 4G 3.12–12.66 s. Desktop 3.39–6.97 s (0/16 ≤ 1.3 s). The regression tracks machine load, not page bytes (see the load note). |
| 7 | **Page weight / requests** | Pass | **Pass** | = | 148–152 KB and 7 requests per page; `/contact/` desktop is 98 KB and 6 requests; `/how-we-work/` desktop is 198 KB and 10 requests, but **151 KB and 7 requests on mobile** (GSAP is no longer loaded there). Home desktop is 2,240 KB, of which 2,026 KB is the WebM. Against the Web Almanac median of about 2.3 MB and about 70 requests, this is about 7%. Sprint 4's saving of 52 KB/page was undone by the owner decision on Nunito Sans headings: fonts are 82 KB per page again. |
| 8 | **Compression** | Pass / Partial | **Pass / Partial** | = | `content-encoding: br` on every document, CSS and JS: CSS 127.5 KB → 21 KB; `site.js` 73.6 KB → 20 KB (it grew from 59 KB). `deploy/nginx.conf:51` still has `# brotli_static on;` commented out, so nginx serves gzip. Admin HTML is still uncompressed. |
| 9 | **Caching** | Partial | **Pass** | ▲ | HTML: `no-cache` with a weak ETag; `If-None-Match` returns **304** (measured on :4761). Hashed CSS, JS, fonts, media, **logo, favicon and partner images**: `public, max-age=31536000, immutable` (`logo.6ed93851a3.webp`, `favicon.013d7c654e.png`). |
| 10 | **HTTP/2/3 readiness** | Partial | **Pass** | ▲ | The generated and reviewed nginx config listens on `443 ssl http2` (`deploy/nginx.conf:28-29`), with a note for the 1.25.1+ `http2 on;` syntax. The Node server stays HTTP/1.1 behind the proxy, which is fine. No `http3` (optional). |
| 11 | **Fonts** | Partial | **Partial** | ▲ | Metric-matched fallbacks (`size-adjust`/`ascent-override` for both families, `tokens.css:10-15`). 1 preload (Outfit). The consent bar uses `font-display: optional`. Load CLS from fonts: 0. Still open: **Nunito Sans (51 KB) is downloaded on every page but not preloaded.** Both files are full Latin variable fonts, not subset (82 KB = 55% of page bytes). The owner decision fixes the family, not the bytes. |
| 12 | **Images** | Partial | **Pass** | ▲ | Logo 300×53 WebP, 8.1 KB (was 1154×205, 12.4 KB), shown at 150×27 and 120×21 (2× density), with width and height set. Hero poster 1280×720 WebP, 66 KB, `fetchpriority="high"`, desktop-only via `<picture media>`, 0 bytes on mobile. Every image is hashed and immutable. Only a 7 KB PNG favicon remains. |
| 13 | **Video** | Partial | **Pass** | ▲ | The poster anchors LCP (3/3 runs). The video is skipped on Slow 4G (0 media requests), on reduced motion, with `saveData` and on 2G/3G, and is never requested on mobile. The 1080p WebM (2.07 MB) is chosen at DPR 1. |
| 14 | **JavaScript cost** | Partial | **Pass** | ▲ | GSAP, ScrollTrigger and explode (43.7 KB Brotli) are injected only when `(min-width:64em) and (min-height:520px) and (prefers-reduced-motion: no-preference)` matches: **0 requests on mobile** (measured: 7 requests, 151 KB). There are no layout reads in startup code (Sprint 1 trace: 0). Everything is `defer`. The remaining `/how-we-work/` desktop main-thread cost is scored under #5. Watch item: `site.js` grew from 15.8 to 20 KB Brotli (proof of work, consent and drawer code). |
| 15 | **CSS cost** | Partial | **Partial** | = | Still one render-blocking 21 KB Brotli stylesheet. Coverage: **13.5–25.8% used** per page (desktop `/contact/` 13.5%, `/` 25.4%). The split was skipped in Sprint 4 (CSP forbids inline critical CSS). `content-visibility: auto` is used on 0 elements. |
| 16 | **Scroll-driven sections** | Pass / Partial | **Pass / Partial** | = | GSAP pin: 13/190 frames > 50 ms on desktop Fast 4G (5/231 on Slow 4G), p95 33–51 ms, CLS 0. Offer track on desktop `/` Fast 4G: 20/188 frames > 50 ms, p95 100 ms (12/188 and p95 50.9 ms before), under heavier load. Sprint 4's scroll trace shows no layout or style work in the scrub. Mobile `/what-we-do/` Slow 4G had 33/165 frames > 50 ms (one run, stack mode). |
| 17 | **Third-party cost** | Pass | **Pass** | = | Zero third-party requests. CSP is `default-src 'self'`. |
| 18 | **DOM size** | Pass | **Pass** | = | 552–886 elements, depth 14–15. `/how-we-work/` has 261 SVG nodes. |
| 19 | **Admin performance** | Pass / Partial | **Pass / Partial** | = | No admin delivery change was found in the code. HTML has no compression (`/admin/login`: no `content-encoding`). `admin.css`/`admin.js` are `no-cache` and fonts `max-age=86400` (`server/admin.mjs:207-209`). The CSV is built in memory (`server/admin-leads.mjs:214`). The speed results from the first audit (4–41 ms server time with 5,004 leads) were not re-seeded: the code paths for listing are unchanged. |

## 2. Overall score: **62 → 74 / 100 (+12)**

**Method:** the same as the first audit. Criteria were weighted toward the Core Web Vitals, with Pass = full credit, Partial = half and Fail = 0. On a flat count, the criteria move from 4 Pass, 3 split and 9 Partial to **9 Pass, 3 split, 4 Partial and 3 Fail**.

**What holds the score down:** the three lab Fails (LCP, FCP, TBT) are the heaviest-weighted criteria. They stay Fail because this machine never produced lab medians in the good bands. The page-level causes found in the first audit (R1 video LCP, R2 forced layout, R4 `showModal`, GSAP on mobile) are each fixed and verified deterministically. Only one known cause is still open: R3, the `/how-we-work/` pin.

**Verdict:** delivery is now best-in-class end to end (immutable everything, 304s, poster LCP, no motion JS on phones). But this cannot be shown as Core Web Vitals "good" on a machine at 83% CPU. The one structural cost left is the pinned ScrollTrigger on desktop `/how-we-work/`.

## 3. Lab results (median of 3, cold cache; machine CPU 42–86%, median 83%)

| Config | Page | LCP s (min–max) | FCP s | SI s | TBT ms (all blocking) | CLS load / scroll | KB / req | LCP element |
|---|---|---|---|---|---|---|---|---|
| Desktop Fast 4G | `/` | 3.17 (2.40–4.60) | 2.74 | 4.86 | 232 (660) | 0 / 0.021 | 2,240 / 9 | **`img.hero__poster`** (was video, 5.84 s) |
| | `/what-we-do/` | 3.35 (3.05–3.94) | 3.08 | 3.39 | 498 (686) | 0 / 0.026 | 149 / 7 | `p.lead` |
| | offering | 4.06 (3.70–4.15) | 4.06 | 6.97 | 374 (394) | 0 / 0 | 150 / 7 | `p.lead` |
| | `/eventops/` | 4.95 (4.04–9.38) | 4.95 | 5.41 | 118 (268) | 0 / 0 | 150 / 7 | `p.lead` |
| | `/how-we-work/` | 3.61 (2.26–5.20) | 3.61 | 3.86 | **1,389** (1,448) | 0 / 0 | 198 / 10 | `p.xp__lede` |
| | `/case-studies/` | 3.30 (2.01–4.04) | 3.30 | 3.53 | 103 (301) | 0 / 0 | 152 / 7 | `p.lead` |
| | case | 3.14 (1.98–4.20) | 3.14 | 3.65 | 69 (171) | 0 / 0 | 150 / 7 | `h1` |
| | `/contact/` | 3.35 (2.41–4.20) | 3.18 | 3.75 | 7 (145) | 0.004 / 0 | 98 / 6 | consent bar |
| Desktop Slow 4G | `/` | 4.52 (3.59–4.62) | 4.52 | 4.98 | 562 (720) | 0.002 / 0.027 | **215 / 8, no video** | `p.lead` |
| | `/what-we-do/` | 5.00 (4.90–6.62) | 5.00 | 4.85 | 282 (607) | 0 / 0.022 | 149 / 7 | `p.lead` |
| | offering | 4.32 (4.31–5.33) | 4.32 | 4.54 | 440 (447) | 0 / 0 | 150 / 7 | `p.lead` |
| | `/eventops/` | 5.32 (4.20–5.49) | 5.32 | 5.13 | 146 (198) | **0.039** / 0 | 150 / 7 | `p.lead` |
| | `/how-we-work/` | 5.26 (4.03–5.66) | 5.26 | 4.27 | **2,022** (2,127) | 0 / 0 | 198 / 10 | `p.xp__lede` |
| | `/case-studies/` | 4.69 (4.68–5.06) | 4.69 | 4.00 | 554 (739) | 0.011 / 0 | 152 / 7 | `p.lead` |
| | case | 3.95 (3.84–4.88) | 3.95 | 4.81 | 58 (168) | 0 / 0 | 150 / 7 | `h1` |
| | `/contact/` | 3.71 (3.46–4.51) | 3.63 | 4.16 | 149 (248) | 0.004 / 0 | 98 / 6 | consent bar |
| Mobile Fast 4G | `/` | 3.67 (3.49–5.72) | 3.67 | 4.04 | 1,140 (1,404) | 0 / 0 | 149 / 8 | `p.lead` |
| | `/what-we-do/` | 3.28 (2.61–4.52) | 3.28 | 5.72 | 278 (486) | 0 / 0 | 149 / 7 | `p.lead` |
| | offering | 3.29 (2.42–4.09) | 3.29 | 4.58 | 377 (2,138) | 0 / 0 | 150 / 7 | `p.lead` |
| | `/eventops/` | 4.63 (4.45–4.85) | 4.45 | 3.50 | 453 (3,330) | 0 / 0 | 150 / 7 | `p.lead` |
| | `/how-we-work/` | 3.10 (2.35–3.41) | 3.10 | 3.33 | 114 (2,173) | 0 / 0 | **151 / 7** | `p.xp__lede` |
| | `/case-studies/` | 4.18 (2.66–6.70) | 4.18 | 6.16 | 363 (3,180) | 0 / 0 | 152 / 7 | `p.lead` |
| | case | 3.38 (2.93–5.93) | 3.38 | 3.10 | 139 (2,613) | 0 / 0 | 150 / 7 | `h1` |
| | `/contact/` | 3.55 (1.83–3.74) | 1.83 | 3.07 | 1 (2,241) | 0 / 0 | 148 / 7 | `p.lead` |
| Mobile Slow 4G | `/` | 6.06 (3.96–6.44) | 6.06 | 5.05 | 291 (708) | 0.014 / 0 | 149 / 8 | `p.lead` |
| | `/what-we-do/` | 6.30 (5.42–10.61) | 6.30 | 4.86 | 734 (1,087) | 0 / 0 | 149 / 7 | `p.lead` |
| | offering | 5.71 (4.90–6.35) | 5.71 | 12.66 | 411 (459) | 0 / 0 | 150 / 7 | `p.lead` |
| | `/eventops/` | 6.66 (5.50–6.93) | 6.66 | 5.46 | 688 (1,119) | **0.048** / 0 | 150 / 7 | `p.lead` |
| | `/how-we-work/` | 5.93 (5.01–6.12) | 5.93 | 5.85 | 1,690 (1,690) | 0 / 0 | **151 / 7** | `p.xp__lede` |
| | `/case-studies/` | 6.58 (6.16–6.58) | 6.58 | 5.77 | 468 (1,039) | 0 / 0 | 152 / 7 | `p.lead` |
| | case | 5.64 (5.56–6.08) | 5.64 | 6.13 | 78 (374) | 0 / 0 | 150 / 7 | `h1` |
| | `/contact/` | 5.97 (4.22–6.84) | 5.97 | 3.12 | 463 (723) | 0 / 0 | 148 / 7 | `p.lead` |

**Transfer per page, with Brotli:**

| Resource | Size |
|---|---|
| Document | 8–12 KB |
| Fonts | 82 KB: Outfit 33 KB, preloaded; Nunito Sans 51 KB, not preloaded. `/contact/` desktop: Outfit only. |
| CSS | 21 KB |
| JS | 21 KB; 67 KB on desktop `/how-we-work/` |
| Logo | 9 KB |
| Favicon | 7 KB |
| Poster | +66 KB, desktop `/` |
| Video | +2,026 KB, desktop `/` on Fast 4G only |

**Interactions** (Event Timing, median of 5 [worst], ms):

| Interaction | Desktop Fast 4G | Desktop Slow 4G | Mobile Fast 4G | Mobile Slow 4G |
|---|---|---|---|---|
| Menu open `/` | 144 [416] | 192 [288] | 104 [136] | 96 [200] |
| Menu open `/case-studies/` | 160 [240] | 56 [256] | 120 [176] | **224** [408] |
| Menu open, case page | 208 [312] | 136 [456] | 184 [584] | 128 [176] |
| Menu open `/contact/` | 104 [448] | 112 [232] | 168 [280] | 104 [120] |
| Menu open `/how-we-work/` | 80 [256] | 112 [288] | **240** [272] | 168 [728] |
| Offer click `/` / `/what-we-do/` | 56 [136] / 48 [56] | 40 [56] / 32 [40] | n/a | n/a |
| Submit invalid / valid (`/contact/`) | 72 [312] / 304 | 56 [88] / 120 | 128 [280] / 400 | 104 [160] / 240 |

The mobile Slow 4G menu-open medians were 304–368 ms on 4/8 pages in the first audit; now 0/8 pages exceed 224 ms.

**Drawer open and close probe** (`perf-drawer-close.mjs`): 6× CPU, 4 pages × 5 cycles, machine CPU 53–85%.

| | Open | Close (Esc and close button) |
|---|---|---|
| Median | 192 ms | 192 ms |
| Worst | 1,112 ms | 1,296 ms (`/case-studies/`, 85% machine load) |
| Processing | ≤ 75 ms in every sample | ≤ 33 ms in every sample |

The remainder is input delay and presentation delay. On close, `inert = false` on every `body` child (`src/assets/js/ui.js:29`) restyles the whole document in the next frame.

## 4. `/how-we-work/` desktop TBT: the pinned ScrollTrigger, quantified

**Matrix:** TBT median **1,389 ms** on Fast 4G (runs 861 / 1,389 / 1,488) and **2,022 ms** on Slow 4G (1,274 / 2,022 / 4,269). The first audit measured 2,021 / 5,436 ms, so Sprint 4 removed roughly 30–60% of it. The page is still 7–13× over the 150 ms desktop band.

**A/B** (`perf-hww-pin-ab.mjs`): desktop 1350×940, 4× CPU, Fast 4G, cold cache. 5 rounds, with the variant order rotated each round. Only the browser's copy of `explode.js` is rewritten; nothing on disk changes. Machine CPU was 32–85% during the A/B. Values are medians of 5.

| Variant | TBT ms (5 runs) | All blocking ms | Longest task ms | Layouts | Style recalcs | Main-thread task ms | Scroll frames > 50 ms |
|---|---|---|---|---|---|---|---|
| **A: as shipped** (`pin: true`) | **1,573** (0–3,232) | 3,382 | 1,657 | **47** | **449** | 5,849 | 15/306, p95 50 ms |
| **B: no pin** (`pin: false`, same timeline and ScrollTrigger scrub) | 1,729 (782–2,578) | 2,689 | 1,029 | **16** | **229** | 6,837 | 18/213, p95 83 ms |
| **D: no motion JS** (GSAP, ScrollTrigger and explode not loaded; static drawing, as phones get it) | **5** (0–659) | 2,305 | 1,376 (pre-FCP) | **2** | **3** | 3,170 | 1/224, p95 17 ms |
| C: timeline without ScrollTrigger | 2,122 | 3,370 | 1,212 | 77 | 287 | 8,651 | 17/214 |

Variant C is **not a valid proxy**. Without a ScrollTrigger the timeline plays on the clock during load, which adds work. It is listed only for completeness.

**What the pin costs, and what a non-pinned redesign would save:**

- **The motion layer as a whole is the entire TBT.** A versus D: TBT goes from about 1,570 ms to about 0 ms; layouts from 47 to 2; style recalcs from 449 to 3; and about 2.7 s less main-thread work at 4× CPU. It also saves 46 KB of Brotli JS (3 requests).
- **The pin itself accounts for about two-thirds of the measuring work** (A versus B):
  - layouts 47 → 16 (−66%);
  - style recalcs 449 → 229 (−49%);
  - longest task 1,657 → 1,029 ms (−38%).

  This matches Sprint 4's reading: the pin spacer plus ScrollTrigger's queued refresh-all add a second full measure of the page.
- **But removing only the pin did not lower TBT measurably** (1,729 versus 1,573 ms, inside the noise). The remaining 16 layouts and 229 restyles from building and scrubbing 261 SVG nodes still produce 0.8–2.6 s of blocking at 4× CPU. Unpinned, the scrub also janks more while scrolling (p95 83 ms versus 50 ms), because the section moves while its children tween.
- **Estimate:**
  - A non-pinned ScrollTrigger (CSS `position: sticky` frame plus scrub without `pin`) would save roughly **0.5–1.0 s of TBT** at 4× CPU: two-thirds of the layout passes, scaled by the layout share of main-thread time. That leaves TBT around **0.6–1.0 s, still Fail**.
  - Only a design with **no JS measuring** reaches the D floor, and that design saves about **1.4–1.6 s of TBT** plus 46 KB. Two ways to get there:
    - a CSS scroll-driven animation (`animation-timeline: view()`) on a sticky frame, with the static drawing as the fallback; or
    - a non-scrubbed reveal, triggered once by an `IntersectionObserver`, on the 261-node drawing.

## 5. Status of the first audit's gaps

| First-audit gap | Status | Evidence |
|---|---|---|
| P0 Home LCP = video (R1) | **Closed** | Poster is LCP, 3/3 runs; no video on Slow 4G |
| P0 Forced layout at startup (R2) | **Closed** | 0 site-JS layouts in Sprint 1 trace; pre-FCP blocking on desktop 145–740 ms (was up to 4.3 s) |
| P1 `/how-we-work/` TBT (R3) | **Partly closed** | Phones: 0 motion requests. Desktop: 87–92 → 46–50 load layouts (Sprint 4), TBT 2,021 → 1,389 ms. Still Fail (§4) |
| P1 Drawer INP (R4) | **Closed at source** | Processing 0–75 ms; medians ≤ 224 ms under 83% load |
| P1 Fonts 55% of bytes, 2 preloads | **Partly closed** | 1 preload, metric fallbacks, CLS 0. Nunito Sans is back (owner decision), and neither file is subset |
| P1 nginx Brotli / HTTP/2 | **Partly closed** | `http2` on; `brotli_static` still commented |
| P2 ETag/304 | **Closed** | 304 verified |
| P2 Unused CSS 73–86% | **Open** | 74–87% unused |
| P2 Logo, unhashed images | **Closed** | 300 px WebP, 8 KB, immutable |
| P2 Offer track scrub | **Closed in code** | Writes cached (Sprint 4 trace: no layout); lab frames still drop under load |
| P2 `/eventops/` load shift | **Open** | 0.039–0.048, same sources |
| P2 Admin delivery | **Open** | Unchanged |

## 6. Prioritized remaining gaps

For every criterion still below Pass, this is what would close it.

| Pri | Gap (criteria) | Fix | Effort |
|---|---|---|---|
| **P1** | `/how-we-work/` desktop TBT 1.4–2.0 s (#5, #16) | Replace the pinned GSAP scrub with a CSS scroll-driven animation on a `position: sticky` frame (no GSAP; `@supports (animation-timeline: view())`, static finished drawing otherwise), or with a one-shot `IntersectionObserver` reveal. §4 shows this is the only option that reaches about 0 ms TBT; an unpinned ScrollTrigger alone stays around 0.6–1.0 s. It needs the owner's sign-off, because it changes the motion design. | M |
| **P1** | Lab LCP/FCP/TBT cannot be proven "good" on this machine (#1, #4, #5, #6) | Re-measure on a **quiet machine**, or in CI with Lighthouse at its standard simulated throttling, and add RUM: `web-vitals` attribution to `/api/events` (first-party, consent-gated), so the score rests on field p75 rather than on a shared lab. Both page-level causes this audit found (R1, R2) are already fixed; nothing else on the critical path is known to be slow. | S–M |
| **P1** | Fonts: 82 KB per page, Nunito Sans not preloaded (#11) | Subset both variable fonts with `pyftsubset` (command in sprint4-perf-log §4; expect about 82 → 50 KB). Then either preload Nunito Sans as well (it styles every `h2`/`h3`) or keep it swap-only and accept the reflow, which metric fallbacks already make shift-free. Fix the stale comment at `v4-type.css:14-15`, which says Nunito is "no longer downloaded". | S |
| **P2** | Mega-menu and drawer presentation delay; worst 300–1,300 ms under load (#2) | Add `content-visibility: auto; contain-intrinsic-size: auto 800px` to below-the-fold `section.band`, so full-document restyles (mega open, drawer `inert` toggle) skip off-screen content; 0 elements use it today. For the drawer, set `inert` on `main`, `header` and `footer` only, not on every `body` child. | S |
| **P2** | 74–87% unused CSS (#15) | Core + per-template stylesheet (2 requests, both hashed and immutable; under the `'self'` CSP this is the only option). Measure the LCP gain on a quiet machine first. | M |
| **P2** | nginx falls back to gzip (#8) | Ship an image with `ngx_brotli` and uncomment `brotli_static on;` (`deploy/nginx.conf:51`), or document gzip as accepted (+10–18% bytes). | S |
| **P2** | `/eventops/` load CLS 0.039–0.048 (#3, below threshold) | Reserve the `phero__media` box with `aspect-ratio`. Check the `section#why` shift when the fonts swap. | S |
| **P2** | Admin delivery (#19) | Compress admin HTML (dynamic gzip or Brotli). Hash `admin.css`/`admin.js` and fonts, and mark them `immutable`. Stream the CSV export. | S–M |

## 7. What is already best-in-class

- **Delivery:**
  - about 150 KB and 7 requests per page;
  - zero third parties;
  - Brotli on every text response;
  - **every** static file is hashed and `immutable` (now images too);
  - HTML revalidates with a 304;
  - `http2` in the reviewed nginx config.
- **LCP engineering on home:**
  - a desktop-only `<picture>` poster with `fetchpriority="high"` anchors LCP;
  - the decorative video can no longer capture LCP;
  - the video is skipped on slow networks, data saver and reduced motion, and is never sent to phones.
- **Motion budget by device:** GSAP and ScrollTrigger load only when the desktop motion query matches. Phones and reduced-motion visitors get the static drawing with 0 extra requests.
- **Startup hygiene:**
  - no layout reads in startup JS (`ResizeObserver` for the consent bar, batched read-then-write for the offer track);
  - drawer opening done with an attribute flip, not `showModal`;
  - the proof-of-work solver is time-sliced into 12 ms chunks.
- **Stability:** CLS ≤ 0.048 on load and ≤ 0.027 while scrolling, on every page and config, including the font swap (metric-matched fallbacks).

**Cleanup:** the :4761 server was stopped, and `.out-reaudit-perf` and the throwaway `DATA_DIR` were deleted after measurement. No product code, content or database was changed.
