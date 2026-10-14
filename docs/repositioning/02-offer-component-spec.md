# 02 · Offer panels: component spec

The "What we offer" panel row from indegene.com, rebuilt for oco-future-site with the site's tokens, its CSP and its accessibility bar.

Status: spec plus verified prototype. `src/` and `content/` are untouched.
Prototype: `docs/repositioning/proto/offer.html`, `offer.css`, `offer.js` (with `offer-shim.js`, which is prototype-only).
Verification: `node docs/repositioning/proto/verify-offer.mjs` gives 93 pass, 0 fail (report in `proto/verify-offer-report.json`).

---

## 1. Decision summary

| Question | Decision |
|---|---|
| Pattern | **Single-open accordion**: `h3 > button[aria-expanded][aria-controls]` plus `div[role=region][aria-labelledby]`. This is not ARIA tabs. |
| Accessible name of a collapsed panel | The rotated label text. The label rotates with CSS only (`writing-mode`). The number badge is `aria-hidden`. |
| Open header | Stays a button, with `aria-expanded="true"` and `aria-disabled="true"`. A single-open group cannot collapse its open panel (WAI-ARIA APG accordion). |
| Keyboard | Tab / Shift+Tab in DOM order. Enter or Space opens a group. Arrow keys and Home/End move focus between the four headers and do not open anything (optional APG accordion keys). |
| Mobile (< 64em) | A stacked accordion with full-width blue header rows (number, label, "+"). |
| 1024 | Keeps the horizontal row (72px pills, 2-column cards). The image strip is hidden below 74em (1184px). |
| No JS | Every group renders open and stacked, with every card visible. Buttons ship with `aria-expanded="true"`, which is accurate without JS. |
| Deep link | `#offer-<group>` (or the panel or button id) opens that group on load and on `hashchange`. Opening a group updates the hash with `history.replaceState`, so it does not add history entries. |
| Analytics | New event `offer_panel_open {group, position, method: click/key/hash}`, fired only when the open group actually changes. Cards keep the existing `data-track="solution_tile_click"`. |
| Image strip | **Image slots** (`renderFrame` / `IMAGE_SLOTS`), reusing IMG-02, IMG-04, IMG-07 and IMG-15 with a new strip crop. Do not use the hero poster (reasons in §8). |

## 2. Reference teardown (indegene.com, captured 2026-10-08)

Captured with Playwright and Chrome. Screenshots and raw data are in `docs/repositioning/proto/`:
`indegene-offer-1440.png`, `indegene-offer-1440-panel2.png`, `indegene-offer-1024.png`, `indegene-offer-390.png`, `indegene-offer-390-open.png`, `indegene-measurements.json`, `indegene-offer-source.html` (the section's full markup and its scoped `<style>`).

### 2.1 Structure (from their markup)

```html
<div class="oap-row">                                   <!-- flex row; column below 1024 -->
  <div class="oap-item oap-item-open">
    <h3 class="oap-h"><button id="…-btn-advise" aria-expanded="true" aria-controls="…-panel-advise" class="oap-trigger oap-open-head">
      <span class="oap-chip" aria-hidden="true">01</span><span class="oap-open-title">Strategy & Consulting</span></button></h3>
    <div id="…-panel-advise" role="region" aria-labelledby="…-btn-advise" class="oap-panel-body">
      <div class="oap-cards"><a class="oap-card" href="…">category · title · arrow · <span class="oap-sr">Explore</span></a>…</div>
      <div class="oap-panel-media"><img …></div>
    </div>
  </div>
  <div class="oap-item oap-item-closed"> … <button … aria-expanded="false" class="oap-trigger oap-pill"> chip · title · plus svg … <div … hidden> …
```

It is the WAI-ARIA accordion pattern, and the collapsed pill and the open head are the same `<button>` restyled. Our version follows the same choice (§3).

### 2.2 Measurements

| | 1440 × 900 | 1024 × 900 | 390 × 844 |
|---|---|---|---|
| Section padding | 68 / 60px | 51px | 44 / 30px |
| h2 | Nunito Sans 800, 36px / 1.1, -0.02em | 36px | 30px |
| Row | flex row, gap 16, height 620 (min-height `clamp(520px,46vw,620px)`) | row, height 616 | **column**, gap 12 |
| Collapsed pill | **81 × 620**, `#0047AB`, radius 12, shadow `0 1px 2px / 0 8px 24px rgba(15,10,25,.05/.10)` | 72 × 616 | full-width row **330 × 66**, padding 14/16 |
| Pill padding | 33 / 10 / 18px, column, space-between, gap 16 | 24 / 10 / 18 | row, gap 12 |
| Number chip (closed) | 44 × 44, radius 10, white, `#0047AB` text, 17px 800 | same | 38 × 38 |
| Rotated label | `writing-mode: vertical-rl; rotate(180deg)`, 20px 600 white, nowrap and ellipsis | 18px | horizontal, 19px, ellipsis |
| "+" | 24px lucide plus, stroke 1.5, white | same | at right (`margin-left:auto`) |
| Open panel | `flex: 1 1 60%` = 846px, `#F8F8F8`, 1px `rgba(15,23,42,.08)`, radius 12, padding 32 | 456px, padding 23 | padding 20 |
| Open chip | 44px, `linear-gradient(135deg,#00C0F3,#ED0677)`, white 17px 800 | same | 38px |
| Open title | 32px 800, -0.01em, `#0F172A` | 24.6px | 24px |
| Card grid | 2 columns, gap 23 (`clamp(20px,1.6vw,28px)`), `grid-auto-rows:1fr` | 2 columns, gap 20 | 1 column (2 columns at 640–1023) |
| Card | white, radius 12, min-height 106, same shadow as pill, padding 27 / 32 / 27 / 19 | padding 16 / 32 / 16 / 14 | padding 20 / 32 / 20 / 16 |
| Eyebrow | Outfit 700, **10px**, letter-spacing .14em, `#003EA1`, not uppercased | same | same |
| Card title | 15px 700 (display face) | same | same |
| Card arrow | 14px lucide arrow-right, gradient stroke, in the "kicker" row under the title | same | same |
| Image strip | flush to the panel bottom, radius 12, `flex: 1 60 clamp(105px,11.2vh,154px)`, max `clamp(140px,21vh,224px)` = 189px | **hidden** (≤ 1180px) | hidden |

Motion:
- Open and close animate `flex-grow` and `flex-basis` over 600ms `cubic-bezier(.22,1,.36,1)`. Sampled widths of the opening panel every 100ms: 81, 630, 801, 838, 846. Background and shadow change over 500ms.
- On card hover, the card lifts `translateY(-4px)`, its shadow deepens and the arrow nudges 2–3px, over 280ms.
- Under `prefers-reduced-motion` every transition is removed.
- Panel content is not faded. It swaps instantly inside the growing box.

Behaviour:
- Clicking or pressing Enter on a pill opens it and closes the open one. Focus stays on the same button, now restyled as the open head.
- The **arrow keys do nothing**. Tab order is: open header, its cards, then the other headers.
- **No URL or hash state**, so groups cannot be deep linked.
- The focus ring is 2px white inset (-4px) on the pills and 2px `--color-icon` outside elsewhere.
- Mobile is a vertical accordion with horizontal header rows and the same single-open rule. The panel image is never shown below 1181px.
- A `oap-freeze` scroll-pinning variant exists in the CSS, but it is not active on the home page (the scroll test kept panel 01 open throughout).

### 2.3 What we keep and what we change

| Indegene | Ours | Why |
|---|---|---|
| Open chip: white text on `#00C0F3 → #ED0677` | `--grad-text-light` (`#0077B0 → #C5007C`) | White on `#00C0F3` is **2.14:1** at 17px bold, which fails 1.4.3. Ours is 4.92 / 5.73:1 and looks almost identical. |
| 10px eyebrow | 12px (`.75rem`) 700, .12em | Readability and our type floor. 10px also falls below the zoom-reflow comfort level. |
| 15px card title | 16px Nunito Sans 700 | The body size in our scale. |
| Gradient-stroke arrow (needs an SVG `<defs>` id per instance) | `--magenta-600` stroke, 5.21:1 | Simpler markup, passes 1.4.11, still on-brand. |
| 2px focus ring, white and inset | Site ring: 3px `--focus`, 3px offset outside (8.15:1 on white) | One focus style site-wide. The items do not use `overflow:hidden`, so the ring is never clipped. |
| No arrow keys | Arrow keys and Home/End move between headers | APG optional keys. They help with four tall targets laid out horizontally. |
| No hash | `#offer-<group>` deep links | Sales can link straight to a group. |
| Content swaps instantly | 320ms fade and 6px rise, 120ms delay | Hides the card reflow while the box is still growing. |
| Open header button has no `aria-disabled` | `aria-disabled="true"` on the open header | APG: a panel that cannot be collapsed must say so. Without it, Enter on the open header appears to do nothing. |
| Raleway in titles (their font stack falls back) | Nunito Sans 800 / 700 | Our type roles (base.css). |

## 3. Semantics: accordion, not tabs

We use a set of disclosure buttons in a single-open group (the APG accordion). Reasons:

1. **The same semantics work at every width.** Below 64em the component is visibly an accordion, with headers stacked above their own panels. A tablist on phones would place the panels out of their reading position, or need two DOM structures. Here one DOM serves every layout and CSS only restyles it.
2. **Headings carry structure.** Each group is an `h3`, so screen-reader users can jump between groups with heading navigation, and the page outline stays meaningful with or without JS. Tabs replace the headings with a tablist.
3. **Reading order matches visual order.** The DOM goes header 01, panel 01, header 02, and so on, and the horizontal layout keeps panels in place. The open panel's cards come straight after its header, which is where a Tab user expects them. With tabs, focus jumps from the tablist to a panel that sits visually between tabs.
4. **No-JS is natural.** Every button is `aria-expanded="true"` and every region is visible. A tabs fallback still needs JS to make sense of `role=tab`.
5. **It matches indegene.com.** Our markup and their markup map one-to-one, which makes later content parity easier.

Tabs would fit better if the four panels were peers that users compare quickly side by side, with arrow keys switching content. Here each panel is a set of navigation links, so the accordion is the better match.

### 3.1 Markup contract

```html
<section class="offer" aria-labelledby="offer-title">
  <div class="offer__shell">
    <h2 id="offer-title">What we <span class="offer__accent">offer</span></h2>
    <p class="offer__lead">…</p>
    <div class="offer__row" data-offer data-track-open="offer_panel_open">
      <div class="offer__item is-open" id="offer-strategy">                 <!-- hash target -->
        <h3 class="offer__h">
          <button type="button" class="offer__trigger" id="offer-strategy-btn"
                  aria-expanded="true" aria-controls="offer-strategy-panel" data-group="strategy">
            <span class="offer__num" aria-hidden="true">01</span>
            <span class="offer__label">Strategy &amp; orchestration</span>          <!-- the accessible name -->
            <svg class="offer__plus" aria-hidden="true" focusable="false" …/>
          </button>
        </h3>
        <div class="offer__panel" id="offer-strategy-panel" role="region" aria-labelledby="offer-strategy-btn">
          <ul class="offer__cards">
            <li><a class="offer-card" href="/what-we-do/…/" data-track="solution_tile_click" data-solution="…">
              <span class="offer-card__eyebrow">Omnichannel strategy</span>
              <span class="offer-card__title">Plan the channel mix by segment</span>
              <svg class="offer-card__arrow" aria-hidden="true" focusable="false" …/></a></li>
            …
          </ul>
          ${renderFrame('IMG-02', { strip: true })}   <!-- figure.img-slot.offer__strip -->
        </div>
      </div>
      … three more items, server-rendered with aria-expanded="true", no is-open, no hidden …
    </div>
  </div>
</section>
```

Rules:
- The server renders **every** button with `aria-expanded="true"` and **no** `hidden` attribute. Only the default group carries `is-open`. JS then sets the real state.
- The rendered accessibility tree, checked with Playwright `ariaSnapshot`, is: `heading "Campaign & media operations" [level=3] > button "Campaign & media operations"` and `region "Strategy & orchestration" > list > link "Omnichannel strategy Plan the channel mix by segment"`. The rotated text is the name. The number is not announced.
- A card's link name is its eyebrow plus its title. We do not add an "Explore" suffix, because indegene's `oap-sr` "Explore" only adds noise.
- `region` is acceptable because there are only 4 panels. The APG warns against using it with more than about 6.
- Labels: **32 characters or fewer.** The longest placeholder, "Campaign & media operations", is 27 characters. That is 220px at 20px, against 404px or more of vertical budget at a 540px row. Ellipsis is a safety net only, and the full text stays in the DOM, so the accessible name is never cut.
- Cards: **3–4 per group**, laid out 2 × 2. Eyebrow 28 characters or fewer, title 34 characters or fewer, so the title stays on one line at 1440.

## 4. Interaction

### 4.1 Keyboard

| Key | On a header | On a card |
|---|---|---|
| Tab / Shift+Tab | Moves in DOM order: header 01 → its 3–4 cards → header 02 → header 03 → header 04 → out. Collapsed panels are `hidden`, so they are skipped. | Native |
| Enter / Space | Opens this group and closes the open one. **Focus stays on the button**, which is now the open head. On the open header it does nothing (`aria-disabled`). | Follows the link |
| ← ↑ / → ↓ | Moves focus to the previous or next header and wraps. It does **not** open the group. | none |
| Home / End | Moves focus to the first or last header | none |

Verified at 1440, 1024 and 390 (`verify-offer.mjs`, section 2).

### 4.2 Focus visibility
- Every interactive element uses the site's `:focus-visible` ring: 3px `--focus` (#004E9D) with a 3px offset. That is 8.15:1 on white and 7.67:1 on mist. On a blue pill the ring sits outside the pill, across the white gap, so it is never blue on blue.
- `.offer__trigger:focus-visible` keeps `border-radius: var(--r-md)`, because the base rule would otherwise square its corners. The open head uses a 6px offset so the ring clears the gradient chip.
- No item uses `overflow:hidden`, because that would clip the outside ring.

### 4.3 Motion
- **Width:** at 64em and up, items animate `flex-grow` and `flex-basis` over `var(--dur-4)` (520ms) with `cubic-bezier(.22,1,.36,1)`. This is indegene's curve, a little faster than their 600ms. Verified widths during the transition: 275 → 637 → 757 → 790 → 798.
- **Content:** the newly open panel plays `offer-in`: opacity 0 → 1 and translateY 6px → 0, over `--dur-3` with `--ease-out` and a 120ms delay.
- **Cards:** on hover the card lifts -4px and the shadow steps up over `--dur-lift`. The arrow moves +3px on hover and on focus-visible.
- **Reduced motion:** the global rule in `base.css` already cuts every transition and animation to 0.01ms, and nothing else is needed. Verified: under `reduce` the panel is at full width 40ms after the click. JS scrolling uses `behavior: auto` under `reduce`.

### 4.4 Scroll management (stacked layout only)
On phones, closing a long panel above can push the newly opened header off-screen. After an open, if the header's top is above 96px (the sticky header plus `scroll-padding-top`) or near the bottom of the viewport, JS scrolls the item into view with `scrollIntoView({block:'start'})`. Desktop never scrolls.

## 5. Layout by width

| Width | Layout |
|---|---|
| **No JS (any width)** | Stacked. Every item uses the "open" look: mist panel, gradient chip, 24–32px title, cards visible (1 column, or 2 from 40em). The strip is hidden. Screenshots: `proto-offer-nojs-1440.png`, `-390.png`. |
| **< 40em** (390) | Stacked accordion. Collapsed: blue row, min-height 66px, padding 14/16, 38px white chip, 18px Nunito Sans 700 label, "+" at the right. Open: mist panel, padding 20, cards one per row. |
| **40–64em** | As above, with cards 2-up. |
| **≥ 64em** (1024) | Horizontal row, gap 16, `min-height: clamp(540px, 44vw, 640px)`. The row grows rather than clipping if content needs more. Pills are `clamp(72px, 5.6vw, 84px)`. The open item takes the rest (`flex: 1 1 60%`, about 670px at 1024 and 798px at 1440 inside our 76rem container). Cards are 2 × 2. **No strip.** |
| **≥ 74em** (1184) | The strip appears under the cards: `flex: 1 1 140px; max-height: 220px; margin-top: auto`-equivalent, radius 12. |

**How it degrades at 1024:** the row is kept, because 1024 × 768 is iPad landscape and laptops snapped to half-screen. The panel loses only the strip, so the cards keep every line of their copy. At 1024 the open panel is about 670px wide and each card about 265px. That fits the 34-character title on one or two lines and the 28-character eyebrow on one line. Pills shrink to 72px and the label to 18px. "Campaign & media operations" at 18px needs about 200px of the 368px or more available, so it is not clipped (verified: `labelClipped: false` at 1024 and 1440). Below 64em the row would leave less than 520px for the open panel, so the layout switches to stacked.

## 6. Tokens

| Element | Token / value |
|---|---|
| Section ground | `--bg-white`, `padding-block: var(--sp-section)`, container `--container` with `--gutter-x` |
| h2 | Nunito Sans 800, `--fs-h2`, accent word `--grad-text-light` with background-clip text (headline accent only, per tokens.css) |
| Lead | Outfit, `--fs-lead`, `--slate` |
| Collapsed pill / row | `--btn-blue` #0047AB, white text **8.44:1**. Hover `--blue-650` (11.7:1). Radius `--r-md` |
| Number chip (closed) | white ground, `--btn-blue` text (8.44:1), Nunito Sans 800 17px, radius `--r-sm`. Indegene uses 10px; 8px is the nearest token |
| Number chip (open) | `--grad-text-light`, white text **4.92 / 5.73:1**. Not `--grad-signature` (2.14:1, fails) |
| Rotated label | Nunito Sans 700, `clamp(1.125rem, .45rem + 1.05vw, 1.25rem)` (18–20px), white |
| Open panel | `--bg-mist`, 1px `rgba(15,23,42,.08)`, `--r-md`, padding `clamp(22px, 2.2vw, 32px)` (20px stacked) |
| Open title | Nunito Sans 800, `clamp(1.5rem, 1.1rem + 1vw, 2rem)`, `--ink` (16.8:1 on mist) |
| Card | `--bg-white`, `--r-md`. Shadow `0 1px 2px rgba(11,22,48,.05), 0 8px 24px rgba(11,22,48,.10)`, which is indegene's value; it could be promoted to `--sh-card` |
| Eyebrow | Outfit 700, 12px, .12em, `--blue-600` (9.53:1) |
| Card title | Nunito Sans 700, 16px, `--ink` |
| Arrow | 16px, stroke 2, `--magenta-600` (5.21:1) |
| Gaps | row `--sp-4`; stacked `--sp-3`; cards `clamp(16px,1.6vw,24px)` |
| Motion | `--dur-4` width, `--dur-3` + `--ease-out` content, `--dur-lift` cards |
| Focus | `--focus` |

blueprint.css: the component does not use blueprint drawings. Its `--bp-tint` (#EEF4FC) is an alternative open-panel ground if the panel needs to read as "active" next to blueprint figures. Mist is recommended for parity with indegene.com.

## 7. Analytics hook

- Root attribute: `data-track-open="offer_panel_open"`. This follows the `data-track-tabs` convention in ui.js.
- JS calls `OCO.track('offer_panel_open', { group, position, method })`, where `method` is `click`, `key` (`event.detail === 0`) or `hash`. It fires **only when the open group changes**: not on the initial render, and not when the open header is activated. Verified: three opens produced three events.
- **Port requirement:** add `'offer_panel_open'` to the `EVENTS` allow-list in `src/assets/js/analytics.js`. Otherwise `track()` drops it. Do **not** put `data-track` on the header buttons, because the declarative listener would double-count.
- Cards: `data-track="solution_tile_click" data-solution="<slug>"`, already in the allow-list.

## 8. Image strip: recommendation

**Use image slots, not the hero poster.**

1. **Four groups need four pictures.** `hero-poster.webp` is a single 79KB still that already appears as the hero's first frame. Reusing it in all four panels repeats the same frame twice on one page and four times inside the component.
2. **The slots already exist and map cleanly:**

   | Group | Slot | Brief |
   |---|---|---|
   | 01 Strategy & orchestration | **IMG-02** | Planning session: segmentation and journeys |
   | 02 Campaign & media operations | **IMG-04** | Campaign build and QA desk |
   | 03 Growth & optimization | **IMG-07** | Analyst reviewing test-versus-control results |
   | 04 People & delivery model | **IMG-15** | Delivery team stand-up |

3. **The production gate already understands slots.** `renderFrame` marks `data-placeholder`, and `build.mjs --production` fails while any remain. The strip therefore cannot ship with a missing photograph by accident, which a poster stand-in would allow.
4. **Port changes:**
   - Add a `strip` option to `renderFrame(id, { strip: true })` that emits `figure.img-slot.offer__strip` and a "strip crop 4:1" note.
   - When the photo lands, swap it for `<img class="offer__strip-img" src alt="" loading="lazy" decoding="async" width height>` inside `figure.offer__strip`. Use `alt=""`: the strip is decorative, since the group title and cards carry the meaning. Use a per-image `object-position` class, not an inline style, because of the CSP.
   - Add the 4:1 strip crop to `docs/IMAGE-SPECS.md`, so each IMG gets a safe area in the centre third.

If the team wants a visual before the photography exists, the poster is acceptable for **one** review build only, not production.

## 9. JS contract (port into `src/assets/js/ui.js`)

`proto/offer.js` is about 70 lines of ES5 written in the site's style. It uses `$`, `$$`, `onReady` and `OCO.track` from core.js and analytics.js, and drops into ui.js unchanged. Steps:

1. Collect the items, buttons and panels for each `[data-offer]`.
2. Choose the initial index: the hash match first (item, panel or button id), otherwise `.is-open`, otherwise 0.
3. Run `open(i)`, which toggles `is-open`, sets `aria-expanded`, sets `aria-disabled` on the open button only, and sets `hidden` on the other panels.
4. Add `[data-offer-ready]` to the row. All row and collapse CSS is scoped to it.
5. Wire up the buttons: click opens unless the group is already open, and keydown handles arrows, Home and End.
6. Listen for `hashchange`.

Note on first paint: the section sits below the hero and site.js is `defer` in `<head>`, so the state is applied before the section is scrolled into view. When a deep link lands directly on the section, JS re-runs `scrollIntoView` after applying the state, because the layout moved under the browser's own fragment scroll (verified: target top 0–200px at 1440 and 390).

## 10. Port checklist

- [ ] `components.mjs`: add `offerPanels(groups)`, rendering §3.1 from content (`groups: [{ slug, label, image, cards: [{ eyebrow, title, href, slug }] }]`), and add `renderFrame(..., { strip })`.
- [ ] `components.css` (after `.img-slot`): Part 2 of `proto/offer.css`. Drop Part 1, which is the shim.
- [ ] `ui.js`: the `proto/offer.js` block.
- [ ] `analytics.js`: add `offer_panel_open` to `EVENTS`.
- [ ] `IMAGE-SPECS.md`: the strip crop for IMG-02, 04, 07 and 15.
- [ ] `tests/qa.mjs`: port the assertions from `verify-offer.mjs` sections 2–6.
- [ ] Content: labels ≤ 32 characters, card titles ≤ 34 characters, 3–4 cards per group.

## 11. Verification (prototype)

`verify-offer.mjs` serves the prototype with the site's real CSP header (imported from `server/security-headers.mjs`) and checks:

| Area | Result |
|---|---|
| CSP | No violations under `default-src 'self'; script-src 'self'; style-src 'self'…`. JS runs. |
| 1440 / 1024 / 390 layout | One open group. Row versus stack correct. Labels rotated and not clipped at 1440 and 1024. Pills 81px / 72px. Strip shown at 1440 and hidden at 1024. 2 / 2 / 1 card columns. No horizontal overflow. Stacked headers 66px tall. |
| Keyboard (each width) | Tab order header → cards → headers → out. Arrows, Home and End move focus only. Enter and Space open. Enter on the open header is a no-op. Focus stays on the activated header. The focus ring is 3px solid. |
| State | `aria-expanded`, `aria-disabled` and `hidden` stay in sync after every action. |
| Names | The `ariaSnapshot` shows buttons named by the rotated label, an h3 per group, and the region named by its header. |
| Deep link | `#offer-delivery` opens group 04 and scrolls it into view (1440 and 390). `hashchange` to a panel id opens it. |
| No JS | All 4 groups and all 15 cards are visible, stacked, at 1440 and 390. |
| Reduced motion | Full width 40ms after the click. With motion allowed the width animates. |
| Analytics | `offer_panel_open` fires 3 times for 3 real opens, with methods key, key, click. |
| axe-core 4.x (wcag2a/aa, 21a/aa, 22aa, best-practice; injected with `bypassCSP`) | **0 violations** at all three widths, in the initial state and after opening group 04. |

Screenshots: `proto/proto-offer-1440.png`, `-1440-group03.png`, `-1024.png`, `-1024-group02.png`, `-390.png`, `-390-group02.png`, `-nojs-1440.png`, `-nojs-390.png`.

## 12. Open questions

1. Final group names and cards. The placeholders follow the content rules in §3.1.
2. Should the default open group follow the visitor's last choice (sessionStorage)? Recommendation: no. The hash already covers shared links, and a stable default is easier to test.
3. Promote the card shadow to a `--sh-card` token, or map it to `--sh-2`. `--sh-2` is lighter and reads flatter on mist.
4. Find-in-page: `hidden="until-found"` together with the `beforematch` event would let Ctrl+F reveal collapsed cards. It needs base.css `[hidden]` changed to `[hidden]:not([hidden="until-found"])` and a desktop layout check. This is deferred.
