# 04 · Accessibility (WCAG 2.2 AA, EN 301 549): council review of the visual rollout

**Date:** 23 Nov 2026. **Role:** accessibility lead. **Build:** preview on :4190 (commit 1805348, the visual rollout).
**Baseline:** `docs/reaudit-2026-10/02-accessibility.md` (15 Oct): area **95**, public site **96**.

**How it was tested.** I used headless Chrome (playwright-core) against :4190 only. I did not submit any forms and did not touch :4173. Chrome blocks port 4190 by default, so every script launches with `--explicitly-allowed-ports=4190`. Scripts are in `docs/council-2026-11/scripts/`, raw output is in `scripts/out/`, and screenshots are in `shots-accessibility/`.

| Script | What it checks |
|---|---|
| `a11y-axe.mjs` | axe-core 4.x (from node_modules) on all 41 sitemap URLs at 1440 and 390: **82 scans** |
| `a11y-visuals.mjs` | Each non-icon SVG: role, aria-hidden, title/desc, whether it is shown, and the effective on-screen size of its labels. Playwright `ariaSnapshot()` of `<main>` at 1440 / 1100 / 390 / 320, to compare what desktop and mobile expose |
| `a11y-contrast.mjs` | Pixel contrast for **944 labels**: 584 SVG `<text>` nodes in kit drawings and charts, plus gradient numerals and proof/chart text. The background comes from a full-page screenshot with the text hidden |
| `a11y-interact.mjs` | Draw-on states, reduced motion, focus walk with indicator and lift detection, forced colours |
| `a11y-reflow.mjs` | All 41 pages: reflow at 320×256 (400 %), the text-spacing override at 390, H1 count and skipped heading levels |
| `a11y-drawon-zoom.mjs`, `-drawon-co.mjs`, `-print.mjs`, `-forced-dark.mjs` | Targeted checks, each cited below |

**Limits.** I used no live screen reader; semantics were judged from the accessibility tree. Forced colours were emulated in Chrome. Admin and partner surfaces were not part of the rollout and were not re-tested. The machine is shared, so timing-based results (draw-on) are noisy, and I say so where it matters.

---

## 1. Score and verdict

**Score: 9 / 10. Verdict: SHIP WITH FIXES.**

| | 15 Oct | Now | Note |
|---|---|---|---|
| Public site | 96 | **94** | The rollout cost about **3 points**. Two older items closed by unrelated work gave about **+1** back: `.rfp-team` now has `role="group"`, and the footer links to `/trust/#accessibility` |
| Admin / partner | 95 / 94 | not re-tested | Untouched by the rollout |
| **Area** (60/30/10) | **95** | **≈ 94** | **The rollout lowered the score.** Both causes are cheap CSS fixes (§3, M1 and M2) |

The core of the rollout was built carefully:
- 0 axe violations.
- No duplicate or missing screen-reader content between the desktop and phone drawings.
- Every label passes AA contrast.
- Approvals are never shown by colour alone.
- Reduced motion shows the complete still state.
- Reflow is clean on every page.

The points were lost at the edges: forced colours, label size, and print.

---

## 2. In sync? (the owner's question, from an accessibility angle)

**Service and case pages (kit v2, proof module, charts): consistent with each other.**
- All 7 kit drawings use one pattern. Desktop and phone SVGs are both `aria-hidden="true" focusable="false"`. One `.bp__text` ordered list, visually hidden, is read at every width, and the `<figcaption>` names the figure.
- The accessibility tree is identical at 1440, 1100, 390 and 320 (`scripts/out/aria/*.yml`): no duplicates, nothing missing.
- Charts also expose exactly one `img` per chart at each width. The hidden variant is `display:none`, so it is out of the tree.
  - Illustrative charts are `role="img"` with `aria-labelledby` pointing to `<title>` and `<desc>`.
  - Bar charts are a `div role="img"` whose `aria-label` lists every value.

**Home: in sync.** The home "Proof" section uses the same proof module and the same semantics as the case pages: an `article`, a channel `list "Channels used"`, a `dl` of results, and the bar chart as `img`. It has no kit diagram, which is fine.

**How we work: NOT in sync, and the mismatch confuses meaning, not just looks.**
- It still uses the legacy navy assembly (`hww-assembly-rm-1440.png`):
  - Approvals are small **white squares** with no icon.
  - The **Run & measure** phase is drawn in **pink/magenta**.
- On every kit page, magenta means "human approval only", and approvals carry a person-and-check icon. Run is violet there precisely so that magenta stays exclusive.
- So a visitor who learns the colour code on a service page gets the opposite signal on How we work. This is a cognitive-accessibility and consistency problem, in the spirit of SC 3.2.4 Consistent Identification.
- How we work also behaves differently on phones: the drawing is hidden and the numbered list is *visible*, whereas kit pages show a designed phone drawing and hide the list. Ironically, the How we work behaviour is the more accessible one for low-vision phone users (see M2).

**Breakpoints differ.** Kit drawings switch to the phone version below 64em; charts switch below 40em (`v5-kit.css:15` vs `v5-proof.css:89`). Between 640 and 1023 px, a page can show a phone diagram next to a desktop chart. There is no accessibility failure here; it is a visual inconsistency.

---

## 3. Findings, ranked

### Blockers
None.

### Major

**M1. Forced colours with a dark theme makes kit and chart labels invisible.** Pages: all 7 kit pages and the 3 illustrative charts (Lifecycle, Strategy & Orchestration, Media).
- **Evidence:**
  - `shots-accessibility/co-kit-forced-dark-1440.png` and `lc-chart-forced-dark-1440.png`, emulated with `forcedColors:'active'` and `colorScheme:'dark'` (the equivalent of Windows "Night sky" or "Aquatic").
  - The `.k-frame` and `.chart-card` backgrounds are forced to Canvas (black), but SVG fills set through CSS classes are not forced. Measured: the first label's fill is `rgb(15,23,42)` on `rgb(0,0,0)`.
  - Text placed outside a white node disappears: "STAGE 07 · GO LIVE", "Changes go back through build and the same gates", and on the lifecycle chart "Program starts", "With the program" and "Decline bent".
  - The text equivalent is visually hidden, so high-contrast users have no fallback.
  - In the last audit EN 301 549 11.7 (user preferences) was **Pass**; it is now **Partial**. Light forced colours are fine (`co-kit-forced-1440.png`, and `case-chart-forced-1440.png`, where the bars become Highlight as designed).
- **Fix (one rule in `v5-kit.css` and `v5-proof.css`):** keep the authored palette on its own white card:

  ```css
  @media (forced-colors: active) {
    .k-frame, .chart-card svg.chart { forced-color-adjust: none; background: #fff; }
  }
  ```

  All authored pairs already pass AA on white, so this is safe. The fuller alternative is to map text fills to `CanvasText` and strokes to `CanvasText`/`Highlight`.

**M2. Diagram labels render at 8–11 px, and sighted users have no visible text alternative.** Pages: all kit pages, desktop and phone.
- **Evidence:** effective on-screen label size, computed as font-size × SVG scale (`scripts/out/visuals.json`):

  | Viewport | Smallest label | Detail |
  |---|---|---|
  | 1440 | 9.6 px | Stage kickers; `.k-s` descriptions about 10.8 px |
  | 1100 | 9.0 px | |
  | 1024 | 8.3 px | `media-kit-1024.png` |
  | 390 | 11.7 px | |
  | 320 | 8.3 px | Media pacing chart axis |

- The white-on-cyan AI layer pills (`.k-ai`) are 10 px at 4.60:1. That passes, but only just.
- Before the rollout, phones showed the drawing's numbered list as real, reflowable HTML text. Now that list is hidden at every width (`v5-kit.css:11`).
- This is not a WCAG failure: browser zoom scales SVG text (1.4.4), and diagrams are exempt from 1.4.10. But users who rely on OS or browser text-size settings rather than zoom, and older readers on laptops, lose legibility.
- **Fix:**
  1. Raise the kit type roles so that no label renders below 12 px at 1280 wide: in viewBox units, `.k-k`/`.k-n` 12→15, `.k-s` 13.5→15.5, `.k-ai` 12.5→14. Then rebalance the 1260-wide layouts.
  2. Add a visible "Show as a list" disclosure (`<details>`) under each kit figure. It reuses `.bp__text` and gives low-vision users the HTML version on demand.

### Minor

**m1. Drawings print blank, and a fast scroll can leave one undrawn.** Pages: kit pages.
- **Evidence:** in print media, an armed figure that has not been scrolled into view keeps `.k-in` at `opacity: 0` (`a11y-print.mjs`, `shots-accessibility/ai-print.pdf`). Because the list is visually hidden too, the printout shows an empty frame.
- In one fast-scroll run at 320×256 (25 ms steps), Campaign Operations was skipped by IntersectionObserver and stayed undrawn until scrolled again. Three slower re-runs passed (`a11y-drawon-co.mjs`), so this is timing-noisy on a shared machine.
- The draw-on itself is compliant: it finishes in under 3.5 s (no 2.2.2 issue). Under reduced motion it is never armed: `k-armed` = 0 and 0 running animations on 3 pages × 2 widths. It is never armed when already in view.
- **Fix:**
  - Add `@media print { .k-armed .k-in, .k-armed .k-draw { opacity:1; transform:none; stroke-dashoffset:0; } }`.
  - In `kit.js`, also add `is-in` on `beforeprint`, and use `threshold: 0` with `rootMargin` only. That way, a figure that has passed above the viewport is completed (`if (en.boundingClientRect.top < 0)`).

**m2. How we work's colour code contradicts kit v2** (see §2).
- **Evidence:** `hww-assembly-rm-1440.png` vs `co-kit-rm-1440.png`.
- **Fix:** when How we work is moved to kit v2, use the violet run tint and `check()` checkpoints with the approval icon. Keep its visible phone list, or the M2 disclosure. Until then, change the Run & measure pink to the kit violet `#6B3FB0`.

**m3. Proof module order and repeated figures.**
- In the proof `dl`, the DOM order is term then value ("new writers activated, 3,767"), while the visual order is value then label. That is acceptable, but it differs from what sighted users see.
- On home and the urology case, "99%" is read twice: once in the `dl` and again in the bar chart's label (`scripts/out/aria/_-1440.yml`, lines 114 and 121).
- **Fix (optional):** put `dd` before `dt` in the source if the design allows. When the chart repeats a proof stat, start the chart label with "Same figures as above:" or omit the duplicate.

**m4. Kit and chart breakpoints differ** (64em vs 40em; see §2).
- **Fix:** align both at 64em, or both at 40em.

**m5. Diagram node borders are 1.38:1.** Step and channel cards use a 1 px `#D5DCE8` border on white (`bp.mjs:204`, `:230`). The shadow and the text identify each node, so this is not a 1.4.11 failure.
- **Fix:** if the cards are redrawn for M2, use `--line-strong` `#7A87A1` (3.62:1).

---

## 4. What passed (verified)

- **axe-core:** **0 violations in 82 scans** (41 URLs × 1440/390). The only "incomplete" results are colour-contrast items on the unchanged gradient and video heroes and the header, where axe cannot determine the background.
- **Text equivalents:** every rollout visual has one. Kit drawings use the hidden SVG plus the list plus the caption. Charts use `role="img"` with title/desc or an aria-label, plus a caption.
  - "Illustrative" and "Case data" badges are real text.
  - Illustrative charts say "no numbers on any axis" in their description.
- **Colour-only meaning (1.4.1):** pass.
  - Approvals are magenta **plus** a person-and-check icon **plus** a text label.
  - Gates are diamonds with codes (G1–G3).
  - Planned and delivered pacing is dashed vs solid.
  - Diverging bars show signed values.
- **Contrast:** 944 labels measured; none falls below AA.
  - Weakest values: "RELEASE GATES" gradient text at 4.55:1, `.k-ai` white on `#007FA3` at 4.60:1, and the "Case data" badge (white on `#007FA3`) at 4.60:1.
  - Gradient numerals measure **4.64:1** on mist and **4.92:1** on white, using the worst gradient stop. Checkpoint text `#C5007C` measures 5.20:1 on its tint.
- **Focus and hover lift:**
  - 0 stops without an indicator in walks on 6 changed pages × 2 widths. My script first flagged stretched card links; that was a false positive, because the 3 px `--focus` outline is drawn on the card through `:has(.stretched:focus-visible)` (`focus-card_case-studies_-1440.png`).
  - The lift is 4 px on hover and focus, with no lift under reduced motion (`v5-proof.css:151`). Nothing focusable was added inside the SVGs.
- **Reflow:** `scrollWidth` equals the viewport on **41/41** pages at 320×256. The text-spacing override at 390 gives no overflow or clipping in the proof or chart components. There is one H1 per page and no skipped heading levels.

## 5. What is genuinely strong

- **One text equivalent, read once, at every width.** Moving from separate desktop and phone markup to one shared hidden list is the right pattern: zero duplication by construction.
- **Magenta was made truly exclusive.** It is backed by an icon and a label, and the run phase moved to violet to protect it.
- **Charts written for listeners.** Every value is in the label. Scales are stated ("0 to 100%"), and so is the measurement method.
- **Reduced motion done properly.** The figure is never armed, with a CSS override as a second guard, and it is never empty on load.
