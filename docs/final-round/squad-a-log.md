# Squad A log: front-end performance and motion (15 Oct 2026)

**Builds:**
- `.out-squad-a-base`: the baseline, built from the tree when this round started. Served on :4831.
- `.out-squad-a`: the work. Served on :4832.
- `.out-squad-a-pre`: a copy taken before the CSS refactor, used for the style diff. Served on :4834.

All three use `CONTENT_SOURCE=files` and a throwaway DATA_DIR. The live :4173 server, site/ and local-data/ were not touched.

**Scripts** are in `docs/final-round/squad-a-scripts/`: perf-tbt, frames, trace-scroll, trace-load, shots, offer-holds, folds, diff, style-diff, fold-fonts and contact-ctx. Raw outputs are the `*.jsonl` and `*.txt` files next to them.

**Machine load:** every run below recorded machine CPU. It was **53–86 %, mostly 75–86 %**, because other squads were working at the same time. Timing medians are noisy. Deterministic counts (requests, bytes, main-thread time by type, paint) carry the verdicts.

## 1. How we work drawing: CSS scroll-driven (owner approved)

**What changed:**
- `pages-org.mjs`: removed `motion: true`, so the page no longer gets the motion meta and loads no GSAP, ScrollTrigger or explode.js.
- `ui.js`: the motion script loader is gone.
- `v3.css`: new block.
  - `#assembly` becomes a tall track: `320svh` minus the header, which keeps the old 220 %-of-screen pin.
  - The frame is `position: sticky` below the header.
  - The view timeline `--xp` runs over the contain range, the time the frame is stuck.
  - Every beat of the GSAP storyboard is reproduced at the same progress points:
    - grid in and out;
    - slabs slide from packed to exploded (cubic-bezier close to power3.inOut);
    - Cortex and platform plates drop;
    - core title fades;
    - spans, callouts, ties, labels and loop fade in;
    - the 5-beat step list lights up.
  - Slab and plate offsets are read with typed `attr(data-dx px)`. Where that is unsupported, ui.js copies them once into `--dx/--dy`. The header height is written only if it differs from 69px, through a ResizeObserver, so there are no layout reads.
- `v4-viewport.css`: the old `.is-animated` frame rules were removed.

**Fallbacks:**
- Everything is gated by `@supports (animation-timeline: view())` plus `(min-width:64em) and (min-height:520px) and (prefers-reduced-motion: no-preference)`.
- Without support, under reduced motion and on phones, visitors get the static finished drawing that was already in the markup.
- Scroll-linked animations apply only while their timeline is active, so content cannot stay hidden.
- qa.mjs checks reduced motion: no animation, drawing complete.

**Visual check:** before and after at 7 scroll positions (`shots-a/{before,after}-hww-seq0..6.png`). Pixel diff is 2.6–5.1 %, which is a 1px vertical offset plus GSAP's 0.5 s scrub lag. The end state matches.

**Result** (perf-tbt.mjs; median of 3 runs; Fast 4G; desktop 1350×940 at 4× CPU; mobile 412×823 at 6× CPU):

| /how-we-work/ | Before | After |
|---|---|---|
| Desktop TBT, ms | **1,600** (runs 1,224 / 1,600 / 3,144), CPU 84–85 % | **191** (runs 0 / 191 / 236), CPU 53–81 % |
| Desktop requests / KB | 9 / 189 | **6 / 145** |
| Mobile TBT, ms | 431 (154 / 1,967 / 431) | 388 (388 / 643 / 348) |

- Desktop TBT is about 0 on a quieter run. The remaining blocking matches what plain pages show under this load. A load trace (trace-load.mjs) shows long tasks made of whole-page style and layout, with no GSAP or measuring.
- Scroll on the drawing at 4× CPU: p95 52 ms and 6 frames over 50 ms (`after-hww-tbt.jsonl`). The GSAP pin over the same scroll measured p95 100 ms and 16 frames over 50 ms.

## 2. Offer panels (home, /what-we-do/)

**What changed (ui.js, v4-offer.css):**
1. **No repaint while sliding.** Each group was moved with translateX and cut with `clip-path`, which repainted both moving panels (cards with shadows) on every frame. Now the content sits in `.offer__body`, added by ui.js in scroll mode only. The group, a rounded overflow clip, moves so its right edge is at the visible width, and the body moves back by the same amount. Both are compositor transforms.
2. **No layout mid-scroll.** In scroll mode a closed panel keeps its box (`[hidden]` means visibility only), and every panel and title has the open width. A group opening or closing during a slide therefore re-lays out nothing.
3. **No restarted transitions.** The 220 ms smoothing transitions on transform, clip-path and opacity were removed, because every scroll frame restarted them. The slide follows the scroll directly.
4. **Shorter pinned band (UX R-P1-2).**
   - Each step is 56 % of the screen (was 80 %), and the last group holds for 0.4 of a step.
   - Pinned scroll at 900 px: **2,880 → 1,714 px (−40 %)**.
   - Home full page at 1440: **9,378 → 8,212 px**.
   - `--offer-step` is exposed for the tests.

**Main thread while scrolling the home track at 4× CPU** (trace-scroll.mjs):

| | Before | After |
|---|---|---|
| Main-thread task time | 2,111 ms over 3,520 px (0.60 ms/px) | 1,018 ms over 2,354 px (**0.43 ms/px**) |
| Paint | 386 ms | **100 ms** |
| Style | 324 ms | **147 ms** |
| Layouts | 6 | 6 |

**Frame times** (frames.mjs; 5 rounds; 4× CPU; machine at 69–86 %):

| Page | Before p95 | After p95 | Frames over 33 ms, before → after |
|---|---|---|---|
| Home | 50.1 ms (runs 33–67) | 66.6 ms (runs **16.8**–83) | 14 → 7 |
| /what-we-do/ | 83.4 ms | 100 ms (runs 17–150) | 33 → 10 |

The p95 under 20 ms target was reached in 2 of 5 home runs and 1 of 5 /what-we-do/ runs; the baseline never went under 33 ms. The medians are machine noise: the deterministic trace numbers above are the evidence. **Re-measure on an idle machine.**

**Visual check:** each group's resting position is identical (`offer-hold1..4`; the group geometry was probed and its numbers match). The diffs are mid-transition and consent-bar noise.

**Tests:**
- `tests/offer-scroll-e2e.mjs`:
  - widths are now read from the body layer, not clip-path;
  - the step is read from `--offer-step`;
  - new checks: the pinned range is at most 62 % of the old length, and groups slide by transform. **36/36 pass.**
- `tests/qa.mjs`:
  - geo reads `--offer-step`, and the containment sweep uses the real range. The old sweep went 0.6 step past the track, which caused the 4 "pinned below the header" failures;
  - the three How we work checks now test the CSS animation, not `is-animated` or `window.gsap`.

## 3. Fonts

- **Subsetting: not done. No tool is available.**
  - There is no Python or fonttools on this machine, and no font library in node_modules.
  - Both files are variable WOFF2 fonts, and subsetting them needs glyf, gvar and GSUB/GPOS closure.
  - Command for a machine with fonttools: `pyftsubset <font>.woff2 --flavor=woff2 --layout-features='*' --unicodes="U+0020-007E,U+00A0-00FF,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2022,U+2026,U+2192,U+00B7"`, then check the glyph set against the built text. Expected saving: about 82 → 50 KB (sprint4-perf-log §4).
- **Preload.** fold-fonts.mjs shows Nunito Sans text in the first screen on home, /how-we-work/, offering, case and /what-we-do/ pages, at both 1440 and 390. /contact/ is the exception.
  - `layout.mjs` now preloads `assets.fontDisplay` (Nunito Sans) on every page except /contact/, through `preloadFonts()`.
  - **Needs a one-line change in src/build.mjs (not my file):** `const assets = { …, fonts: [fontUrls.OUTFIT], fontDisplay: fontUrls.NUNITO, … }`. Until then only Outfit is preloaded, as before. The logic was checked by calling `preloadFonts` directly.
- The stale v4-type.css comment ("Nunito is no longer downloaded") is fixed.

## 4. CSS

**Method:** a computed-style regression check (style-diff.mjs). It compares every element and its ::before/::after between the pre-refactor build and the new one, on 15 pages at 1440 and 390 with motion settled.

**Result: 0 differences on all 30 static runs.** The motion runs differ only through scroll-timing noise. A probe of the offer geometry is identical in both builds.

**Done:**
- v4-type.css: the type-scale `:root` block was folded into tokens.css. It replaces the old role sizes, which v4-type overrode anyway.
- v4-viewport.css: the offer rules were folded into v4-offer.css. The file went from 7.8 KB to 1.0 KB; it keeps the hero short-screen rules and `--review-h`.
- `.hdr` solid background was folded into the components.css `.hdr` rule.
- tools/css-prune.mjs removed 12 dead rules (0.9 KB): `.footer__recog`, `.split--5-7`, `.svc-hero__intro`, `.org-ext`, `.svc-hero__parent`, and others.
- **Measured:** cross-file selectors went from 91 to 85, and selectors overridden by patch layers from 81 to 75. Total CSS source is 177.4 KB (was 178.5 KB).

**Not done, and why:**
- The **patch-layer share is still about 53 %.**
- I tried folding the rest of v4-type.css (type roles and phero rules) into pages.css. The style diff showed real changes on 8 pages: rules in later files that had lost to v4-type started winning. I reverted it.
- Finishing this needs a planned `@layer` pass and a `cssOrder` change in build.mjs, which is not my file.
- **Integrator:** v4-type.css and v4-viewport.css are now small. They can be merged or dropped from `cssOrder` once their remaining rules are placed.

**Screenshots:** `shots-a/{before,after}-{home,hww,service,case}-{1440,390}-{fold,full}.png`; the diff is in `squad-a-scripts/shots-diff.txt`. Every visible difference comes from an intended change or from another squad's content edit:
- the hero split, the shorter offer band and the HWW track;
- Squad C changed H1s, e.g. Campaign Operations is now "Campaign build, QA and release operations". That is all of the 390 service and case difference.

## 5. Inner page heroes (UX R-P2-1)

**What changed (pages.css only):**
- A hero whose copy has no aside now splits at 64em and wider: breadcrumb and kicker run across, the H1 sits on the left (7fr), and the lede plus actions sit on the right (5fr).
- This applies to offerings, cases, /ai/, /eventops/, industries, How we work, Trust and the case hub, using existing content only.
- Below 64em nothing changes.
- Hero height drops (case 408 px, offering 432 px), so the CTA stays in the first screen (`after-hero-*-1440.png`).

## 6. Handoffs done for Squad C and the coordinator

- **Contact attribution (forms.js):**
  - A capture-phase click or auxclick on `a[href^="/contact/"]` stores `data-contact-{src,case,industry,role}` in `sessionStorage['ommo-contact-ctx']`. Each click on a contact link replaces it.
  - On /contact/, only after a same-site referrer, hidden fields that are still empty are filled from it. The slug check is the same.
  - Old `?src=` links still fill the fields and take precedence.
  - Verified (contact-ctx.mjs, 6/6):
    - How we work hero → src `how-we-work-hero`, URL `/contact/`;
    - the source survives a reload;
    - case hero → `case-hero` plus the case slug, replacing the earlier context;
    - a typed /contact/ gets no stored context;
    - `?src=old-link` still works.
- **How we work CTAs:** both use `contactLink` and render `href="/contact/" data-contact-src="how-we-work-hero|how-we-work-cta"`.
- **Trusted Types sinks in my JS:**
  - forms.js had 3 `innerHTML = ''`. They are now `textContent = ''`.
  - The removed motion loader set `script.src`, a TT sink.
  - None remain in src/assets/js. `ui.js:178` sets `<source>.src`, which is not a TT sink. explode.js is not loaded.

## Tests

- `node --test tests/*.test.mjs`: 126 tests, 125 pass, 0 fail, 1 skipped.
- `tests/offer-scroll-e2e.mjs .out-squad-a`: 36/36.
- `tests/qa.mjs` on a review build (`QA_SITE_DIR=.out-squad-a-qa`; the suite needs /design-system/, which production builds omit): **150/150 pass**, including the 4 offer-panel checks and "No JavaScript console errors or CSP violations".
- contact-ctx.mjs: 6/6. style-diff.mjs: 0 differences on all 30 static runs.

## Left for the integrator

- build.mjs: add `fontDisplay: fontUrls.NUNITO` to `assets` (Nunito preload).
- build.mjs: drop the GSAP/ScrollTrigger/explode `motion` block and `motionMeta`. Nothing uses them now. Keep the vendor files, because the sbom test hashes gsap.min.js, or update the sbom too.
- build.mjs `cssOrder`: v4-type.css and v4-viewport.css can be merged once their remaining rules are placed (style-diff.mjs is the safety net).
- Fonts: subset on a machine with fonttools (command in §3).
- Re-measure frame times and TBT on an idle machine.
