# 04 · Accessibility review (WCAG 2.2 AA)

**Reviewer:** Accessibility specialist · **Date:** 7 Oct 2026 · **Build:** local review build at `http://127.0.0.1:4173` (dist/, `isReview()` on)
**Scope:** all 44 URLs in `dist/sitemap.xml`, plus `/thanks/` and a 404 URL. `/contact/` and `/rfp/` are already in the sitemap.
**Method:** axe-core (`wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, best-practice`) at 1440 px and 390 px in Chrome. Then scripted manual checks in Playwright: keyboard walk-throughs, focus-obscured probes, target-size and spacing checks, reflow at 320 px, the text-spacing bookmarklet, reduced motion, gradient-text contrast and form error flows. I also read the templates, CSS and JS. The scripts and raw output are in `docs/product-review/a11y/`.

---

## Summary

| | Count |
|---|---|
| axe violations (92 page and width runs) | **1** (404 `heading-order`), on both widths |
| P0 blockers | **0** |
| P1 (AA failures to fix before launch) | **6** |
| P2 (minor AA risk, robustness, polish) | **13** |

The base is strong. Every page has `lang="en-US"`, exactly one `h1`, no skipped heading levels (the 404 page is the only exception) and a working skip link to `main#main[tabindex=-1]`. Landmarks are labelled (Main, Mobile, Breadcrumb, On this page, Lifecycle stages), and so are the scrollable regions. Tabs follow the ARIA pattern with roving tabindex, arrow keys, Home and End. The `<details name>` accordion works with Enter and Space. Native `<dialog>` handles focus trap and return. Forms have real labels, `autocomplete` on name, email, organization and tel, inline errors linked through `aria-describedby`, an error summary that receives focus, and focus moves to the success message. Focus rings are 3 px with 7.6:1 to 12.7:1 contrast and swap colour on dark bands. Reduced motion is honoured: smooth scroll is off, the GSAP explorer does not pin or scrub, and the blueprint drawings are not armed. All 13 SVG drawings are `aria-hidden` and have a text equivalent plus a `figcaption`. No page overflows sideways at 320 px except `/privacy/`.

Axe misses the remaining problems because they sit on gradients or are behavioural. Axe returned 600+ "incomplete" contrast nodes on gradient and SVG backgrounds, and I checked those by hand.

---

## P0: blockers

None. No issue stops a keyboard or screen-reader user from finishing a key journey (navigate, read, contact, RFP).

---

## P1: fix before launch

### P1-1 · Gradient kickers fail text contrast (1.4.3 Contrast, Minimum)
- **Where:** almost every page. The `.kicker` eyebrow above section headings appears on 76 page instances on white, 50 on mist and about 40 on dark bands or heroes.
- **Element:** `.kicker`. It is 14 px / 600 weight, so the 4.5:1 threshold applies. It is drawn with `background-clip:text; color:transparent`.
- **Measured contrast at the weakest end of the gradient:**
  - Light gradient (`--grad-text-light` #0086C2 → #C5007C):
    - on white: **4.05:1**
    - on `--bg-mist` #F8F8F8: **3.81:1**
  - Signature gradient on dark (#00C0F3 → #ED0677). The magenta end measures:
    - on `.band--deep` #0A2F6B (AI band on service pages): **3.00:1**
    - on `.band--navy` #0A1530 (`/eventops/`, `/how-we-work/`): **4.21:1**
    - on the hero gradient midpoint #11154B (`/about/` "About us" and other `.phero` kickers): about **3.96:1**
  - Large `.grad-text` headline words (37 px and up) pass the 3:1 large-text threshold everywhere (worst case 3.81:1).
- **Why axe misses it:** axe cannot resolve `background-clip:text`, so these nodes land in "incomplete".
- **Fix (file: `src/assets/css/blueprint.css` lines 329–331, tokens in `src/assets/css/tokens.css`):**
  - Make small text solid. Use `.kicker { background:none; color:var(--blue-600); }` (8.97:1 on white). On dark bands, `--cyan-300` is already defined in `base.css`, so remove the gradient there too. Keep the gradient only on `.grad-text` at heading sizes.
  - If the brand insists on gradient kickers, change `--grad-text-light` to `#0077B0 → #C5007C` (4.9:1 on white, 4.6:1 on mist). For dark bands, add `:is(.band--deep,.band--navy,.phero,.hero) .kicker { background-image: linear-gradient(135deg,#7FDCFF,#FF8FC0); }`. Every stop of that gradient is at least 7:1 on #0A2F6B.

### P1-2 · Text inputs and selects have near-invisible borders (1.4.11 Non-text Contrast)
- **Where:** `/contact/`, `/rfp/`, `/trust/` (security request) and the download dialog on any page with a gated asset.
- **Element:** `.field input:not([type=checkbox]):not([type=radio])`, `.field select`, `.field textarea`.
  - Computed border: `rgba(10,15,30,.2)` on white, which is about #CECFD2 at **1.57:1**. It comes from `blueprint.css:348`.
  - The rule it overrides, `v3.css:163` (#B9C3D4, 1.78:1), also fails.
  - The input's boundary is the only cue that a field exists. Users with low vision cannot find the fields.
- **Fix:** in `src/assets/css/blueprint.css:348` and `src/assets/css/v3.css:163`, use `border-color: var(--line-strong)` (#7A87A1, 3.6:1) or #6B7890. Keep the blue border plus shadow on `:focus`.

### P1-3 · The mobile menu "button" ignores Space (2.1.1 Keyboard, 4.1.2 Name, Role, Value)
- **Where:** all pages at widths below 70em. The drawer trigger is the only route into the navigation on mobile and tablet.
- **Element:** `a.icon-btn.menu-btn[role=button][href="#site-footer"]`. It is defined in `src/templates/layout.mjs` (`header()`) and wired up in `src/assets/js/ui.js` (`[data-dialog-open]`, click only).
- **Observed:** with focus on the trigger, Space scrolled the page by 654 px and the drawer stayed closed. Enter works. A control that announces itself as "button" must respond to Space.
- **Fix:** render it as `<button type="button" class="icon-btn menu-btn" data-dialog-open="drawer" aria-haspopup="dialog" aria-label="Open menu">`. Keep the no-JS footer link as a separate `<noscript>` or `.no-js` fallback. If it must stay an anchor, add a keydown handler for `' '` in `ui.js` that calls `preventDefault()` and then `OCO.openDialog`.

### P1-4 · Consent banner hides focused elements and is the last tab stop (2.4.11 Focus Not Obscured, Minimum; 2.4.3 Focus Order)
- **Where:** first visit to any page, worst at 390 px. The banner is fixed to the bottom and is 189 px tall on a 844 px viewport.
- **Observed:**
  - On `/case-studies/` at 390 px, **21 of the first 60 tab stops were entirely hidden behind the banner**. They included the filter selects and case tiles.
  - The banner itself comes after the footer in the DOM, so it takes **64 Tab presses (390 px) or 70 (1440 px)** to reach Accept or Reject.
- **Elements:** `section.consent[data-consent]`. Markup is in `src/templates/layout.mjs` (`consentBanner()`), CSS in `src/assets/css/components.css:463-468, 501-504`, JS in `src/assets/js/analytics.js:45-48`.
- **Fix (do both):**
  1. Move `consentBanner()` to directly after the skip link, before `header()`, in `layout()`. It stays fixed visually, but keyboard and screen-reader users meet it first.
  2. While it is visible, reserve the space: in JS, when the banner is unhidden, set `document.documentElement.style.scrollPaddingBottom = banner.offsetHeight + 16 + 'px'` and clear it on choice. In CSS, `html:has(.consent:not([hidden])) { scroll-padding-bottom: 220px; }` works without inline style; the site's CSP blocks inline `style` attributes, but CSSOM writes are fine. On mobile, also make the banner more compact: one line of copy, with the buttons side by side.

### P1-5 · The sticky mobile CTA (and review bar) cover focused elements (2.4.11 Focus Not Obscured, Minimum)
- **Where:** pages below 70em with the sticky CTA once the hero has scrolled away. Seen on `/what-we-do/campaign-operations/`, `/rfp/`, `/trust/` and `/case-studies/outcomes/`.
- **Observed:** between 2 and 14 tab stops per page were entirely covered by `.sticky-cta.is-visible` (about 74 px), including the role `<select>` in the RFP and security forms. In this review build, `.review-bar` covers footer links too, but it is not in production.
- **Files:** `src/assets/css/components.css:471-475` (sticky CTA) and `src/assets/css/base.css` (`html { scroll-padding-top: 96px }`).
- **Fix:** add `@media (max-width: 69.99em) { html { scroll-padding-bottom: 96px; } }`. Better, scope it with `html:has(.sticky-cta.is-visible)`. Also hide the sticky CTA while focus is inside a form or the footer: `body:has(form:focus-within) .sticky-cta, body:has(.footer :focus) .sticky-cta { transform: translateY(110%); }`.

### P1-6 · The sticky "On this page" bar covers headings and focus (2.4.11 Focus Not Obscured, Minimum)
- **Where:** `/rfp/` and `/trust/`, the pages with `nav.jump`. The bar is sticky at `top: 72px` under the 72 px header, so the two bars stack to about 122 px.
- **Observed:**
  - `html { scroll-padding-top: 96px }` is less than the 122 px stack.
  - With Shift+Tab on `/rfp/`, 3 or 4 controls were entirely hidden under `.jump` at both 1440 and 390 px, including "Request security documentation" and the checklist links.
  - Jump-link targets also land with their `h2` under the bar.
- **Fix:** add `html:has(.jump) { scroll-padding-top: 140px; }` to `src/assets/css/base.css`, or compute the header plus jump height.

---

## P2: lower risk, robustness and polish

| # | Issue | URL | WCAG | Element / file | Fix |
|---|---|---|---|---|---|
| P2-1 | Heading skips from h1 to h3 | 404 (any unknown URL) | 1.3.1, best practice (axe `heading-order`) | `notFoundPage()` in `src/templates/pages-evaluate.mjs:217`. The cards come from `serviceCard()` (`components.mjs:156`) and use `h3`. | Add `<h2 class="visually-hidden">Good places to start</h2>` (or a visible h2) before the grid. |
| P2-2 | A raw URL in plain text causes sideways scrolling at 320 px (scrollWidth 330) | `/privacy/` | 1.4.10 Reflow | `pages-evaluate.mjs:190`: "…Privacy Policy: https://www.indegene.com/policies/privacy-policy" | Make it a link with descriptive text. Add `.prose { overflow-wrap: anywhere; }` in `base.css`. With text spacing applied at 320 px, `/privacy/`, `/cookies/`, `/trust/`, `/who-we-serve/pharmaceuticals/` and `/who-we-serve/animal-health/` also overflow by 17–92 px; the same rule fixes them. |
| P2-3 | A hover-opened mega menu cannot be dismissed with Esc unless focus is inside it | All pages, desktop with a pointer | 1.4.13 Content on Hover or Focus | `src/assets/js/nav.js`: Esc is only handled on the button and panel | Add a `document` keydown handler: `if (e.key==='Escape' && buttons.some(b=>b.getAttribute('aria-expanded')==='true')) closeAll();` |
| P2-4 | Tabbing from an open panel to the next top-level button leaves the panel open over the page | All pages, desktop | 2.4.3, usability | `nav.js` `focusin` handler: the check `closest('.has-mega')` is true for the next item too | Close when focus leaves the `li` that owns the open panel: compare `e.target.closest('.has-mega') !== openLi`. |
| P2-5 | The current section is not announced in the main nav | Section pages | 1.3.1, 2.4.8 (AAA, good practice) | `layout.mjs` `header()` outputs `data-current` only | Add visually hidden text such as "(current section)" to the button, or add `aria-current="true"` to the matching mega link. Breadcrumbs already use `aria-current="page"`. |
| P2-6 | The selected phase tab differs from the others only by a 1.5 px gradient border, and the cyan end measures 2.2:1 | `/` | 1.4.11, 1.4.1 | `.phase-tabs__tab[aria-selected=true]` in `blueprint.css:426-429` | Add a non-colour cue: a filled background (for example `--bg-cloud`), a 4 px leading bar, or bold text plus a check icon. Use a border colour of at least 3:1 (`--blue-600`). |
| P2-7 | Unselected topic pills have a 1.78:1 border (#B9C3D4); invalid pills use #E6A39C | `/contact/` | 1.4.11 (label text helps) | `v3.css:172, 177`, `components.css:428` | Use `--line-strong` for the pill border and `--error` for the invalid state. |
| P2-8 | Focus is lost after a consent choice: the focused button is hidden, so focus falls to `<body>` | Any page | 2.4.3 | `analytics.js:38` | Remember the opener (the "Cookie settings" button) and return focus to it. On first visit, move focus to `#main`. |
| P2-9 | The drawer stays open after following an in-page link: the JS looks for `#mobile-nav`, but the drawer id is `drawer` | Mobile, for example the `/eventops/#congress` link while on `/eventops/` | 2.4.3, 3.2.x | `src/assets/js/ui.js` ("Close the mobile menu…") | Change to `document.getElementById('drawer')`. |
| P2-10 | The error summary has no role or name; it relies on a focused generic `div` | `/contact/`, `/rfp/`, `/trust/`, the download dialog | 3.3.1, 4.1.3 robustness | `.form__summary` in `src/templates/forms.mjs` | Add `role="alert"` (or `aria-labelledby` pointing to the title `<p>`, made a heading) and keep `tabindex="-1"` with focus. |
| P2-11 | Character limits are only shown visually; the counter is `aria-hidden` | `/contact/`, `/rfp/`, `/trust/` textareas | 3.3.2 | `forms.mjs` textarea counter | Add the limit to the hint ("Up to 2,000 characters") so screen-reader users hear it through `aria-describedby`. |
| P2-12 | Weak link text | `/rfp/` checklist: link text is a raw path ("/about/", "/ai/"…). `/trust/`: two "source" links go to different targets. | 2.4.4 (passes in context), 2.4.9 | `pages-evaluate.mjs:55` (`<a href="${row.where}">${row.where}</a>`); the trust sources list | Use the page name ("About the practice") and name the source ("Indegene recognition page"). |
| P2-13 | Accessible names run numbers into words ("01Always-on…", "01–03Plan", "01Brief & diagnosis") | `/`, `/how-we-work/`, service pages | 2.5.3 (Label in Name) and listening quality | `pages-home.mjs` summaries and phase tabs; `.wf__node` in `components.mjs:257` | Put `aria-hidden="true"` on the numeral spans (the step order is already conveyed), or add a visually hidden separator ("Stage 01: "). |

---

## Checks that passed (evidence)

- **axe, 1440 and 390 px, 46 URLs:** zero violations apart from the 404 `heading-order` above.
- **`lang`:** `en-US` on every page. Titles are unique, and the 404 page is titled "Page not found | Indegene".
- **Skip link:** first tab stop. It becomes visible on focus (`top:12px`), and Enter moves focus to `main#main`.
- **Headings:** one `h1` per page. No skipped levels except the 404 page (P2-1). Visually hidden `h2`s fill gaps (for example "A featured result", "All insights").
- **Landmarks:** banner, `nav[Main]`, main and contentinfo are present on every page. `nav[Mobile]` sits inside a labelled `dialog`. Breadcrumbs use `nav[aria-label=Breadcrumb] > ol` with `aria-current="page"`. Scrollable tables and badge rows are `role=region` with labels and `tabindex=0`.
- **Header nav:** disclosure buttons with `aria-expanded` and `aria-controls`. Enter and Space toggle them. Esc closes and returns focus to the button. Panels are `hidden` when closed, so they are not in the tab order.
- **Drawer (390 px):** opens with Enter. Focus goes to "Close menu", the native modal traps focus, and Esc closes it and returns focus to the trigger. The drawer list is not hidden behind the fixed footer CTA (120 px bottom padding).
- **Accordion (`details name="shifts"`):** opens with Enter and Space, and only one is open at a time.
- **ARIA tabs (home phases, `/how-we-work/` lifecycle, industry role tabs):** roving tabindex. Arrow keys, Home and End work, and Tab moves into a focusable tabpanel. Deep links such as `#wfh-tab-content` select the tab. Explorer links on `/how-we-work/` move focus to the matching tab. The stage names have visually hidden "AI support: …" text.
- **Explorer (`/how-we-work/` `.xp`):** the step list is `aria-hidden` and the drawing has a full text equivalent. Its links stay visible and clickable while pinned. With reduced motion, `is-animated` is never applied.
- **Forms:**
  - Every control has a `<label for>` or a `fieldset`/`legend`. Optional fields say "(optional)".
  - Required fields have `required`, and `aria-invalid` is set on error.
  - Errors are specific ("Enter an email address in the format name@company.com.") and linked through `aria-describedby`.
  - The summary lists links that focus the field. The radio-pill group is navigable with arrow keys and has a 3 px focus ring on the pill.
  - Status is `role=status`, and network errors use `role=alert`. Focus moves to the success message after submit.
  - Progressive profiling avoids redundant entry (3.3.7).
- **Target size (2.5.8):** every control is 24 px or larger, or passes the spacing exception. Footer links are 19 px tall at a pitch of 33 px or more. Pills are 43 px, buttons 44–52 px and icon buttons 44 px.
- **Focus visible:** all 500+ sampled stops show a 3 px outline (or the card's `:has()` outline, or the field's border plus shadow), with 7.6:1 to 12.7:1 contrast against the adjacent colour.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, `scroll-behavior:auto`, no running animations, no GSAP pin and the drawings shown complete. No infinite animations run even with motion allowed.
- **Dark-band body text and the CTA gradient band:** checked at 1440 and 390 px. Body copy (#C3CDE0) and button text sit on the navy-to-#2236C0 part of the gradient (5.5:1 or better). The bright #268DFF corner never sits under text.
- **SVG drawings:** `aria-hidden="true" focusable="false"`, with an adjacent `.bp__text` text equivalent (visually hidden on wide screens) and a `figcaption` title and scope. Schematic figures carry a visually hidden caption.
- **Tooltips (`.term`, `.vf`):** shown on focus and hover, dismissed with Esc (1.4.13), and the tip stays while hovered.
- **External links:** footer links that open a new tab say "(opens in a new tab)".

---

## Suggested fix order

1. P1-1 kicker colours and P1-2 field borders. These are CSS-only, about 30 minutes, and remove the largest contrast exposure.
2. P1-3 menu button. Template plus 2 lines of JS.
3. P1-4, P1-5 and P1-6 focus-obscured fixes. Move the consent banner in the DOM and add three `scroll-padding` rules.
4. P2-1, P2-2, P2-9 and P2-8. One-line template and JS fixes.
5. The remaining P2s, as part of design polish.

After the fixes, add these regression checks to `tests/qa.mjs`:
- Press Space on `.menu-btn` and assert the drawer opens.
- Tab with the consent banner visible at 390 px and assert no fully covered focus.
- A gradient-text contrast probe, because axe reports gradient text only as "incomplete".
