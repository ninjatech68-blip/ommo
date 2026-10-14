# UX and accessibility sign-off review

Reviewer: Design Director and Accessibility Lead · 2026-10-08 · build served at http://127.0.0.1:4173 (review mode)

**Scope.** I reviewed all 38 sitemap URLs plus `/contact/` and `/rfp/`, at 1440×900, 1024×768 and 390×844. That comes to 114 full-page screenshots and 76 axe runs, at 1440 and 390, with tags wcag2a, 2aa, 21a, 21aa, 22aa and best-practice. I also tested the offer panels, mega menu and drawer, hero video, case-study filter, `#team` deep link and focus obscuring by hand, using scripts.

**Scripts** (all in `docs/repositioning/review-ui/`, raw JSON next to each):

| Script | What it checks |
|---|---|
| `sweep.mjs` | Every page: axe, overflow, heading outline, target sizes |
| `offer.mjs` | Panel geometry, motion, keyboard, deep links, reduced motion, no-JS |
| `nav.mjs` | Mega menu, drawer, hero video, filter, `#team`, Tab walk |
| `checks.mjs` | Consent and footer focus, stacked open, filter, gradient text |
| `tpl.mjs` | Offering template blocks, drawings, orphans |

Screenshots are in `docs/repositioning/review-ui/shots/`.

**Verdict.** The build can ship once the two P1 items are fixed. I found no P0 issues.

---

## Summary

| Area | Result |
|---|---|
| axe on 38 pages at 1440 and 390 | **0 violations** on every page and at both widths |
| Horizontal overflow at 1440, 1024 and 390 | None. The only element outside the viewport is the honeypot `div.hp` at left -9999px, which is intentional. |
| Heading outline | Exactly one `h1` per page. No skipped levels on any page at any width. |
| Offer panels: keyboard | Tab and Shift+Tab, Enter and Space, arrow keys (with wrap) and Home/End behave as the spec says on `/` and `/what-we-do/` at all 3 widths. Focus stays on the button when a group opens. |
| Offer panels: motion | Opening width over time: 359 → 732 → 793 → 798px at 1440, and 156 → 562 → 643 → 670px at 1024. With reduced motion, the panel is at full width after 40ms. |
| Offer panels: deep links | `#wwd-growth` and `#home-growth` open group 04 and land at 160px and 96px from the top, below the 69px sticky header. `hashchange` reopens group 01. |
| Offer panels: label fit at 1024 | "Omnichannel Strategy & Activation" needs 295px; the 72×540 pill has room for about 400px. Not clipped. At 1440 it needs 328px of the 634px pill. |
| Hero video | Desktop only: at 390 no media is requested. Under reduced motion only the poster loads and the pause button stays hidden. The pause/play button is 36×36, works from the keyboard and updates its label. The video starts at x=662 under a mask that blends it in; the copy and the control do not overlap. |
| Focus not obscured, consent already given | Full Tab walks of 8 key pages at 1440 and 390: no focused control is more than 50% covered by the header or the sticky CTA. |
| Case filter | Changing a select updates `?therapy=` and the polite live region ("Showing 2 of 15 case studies"). Focus stays on the select. The empty state shows a message and a reset. |
| Gradient text contrast | On light grounds every accent uses `--grad-text-light` (#0077B0 → #C5007C), at least 4.6:1 on #F8F8F8. On dark grounds, "run well." (79px) and "control." (42px/800) use #00C0F3 → #ED0677. That is at least 4.0:1 on #11154B, which passes the 3:1 large-text threshold. The soft hero line #8D99B3 is about 6:1. |
| Offering template | 7 offering pages plus `/eventops/` and `/ai/`: at most one drawing per page. Section padding is a steady 93px at 1440 and 56px at 390, with white and mist bands alternating. Below 64em each drawing is replaced by its accessible `.bp-list`. |

---

## P1: fix before sign-off

### P1-1 · The consent banner covers the last footer links when they receive focus (WCAG 2.4.11 Focus Not Obscured, AA)
- **Where:** every page with no consent stored, at 1440 and 390.
- **Evidence:**
  - At 1440, "Cookie settings" is at top 854px and the banner starts at 692px, so the button is 100% covered. "Accessibility Statement" is also 100% covered, "Policies" 67% and "Careers" 85%.
  - At 390, "Privacy Policy", "Cookie Policy", "Policies" and "Accessibility Statement" are all 100% covered.
  - This is still true 1.2s after focus. The `unobscure()` helper in `src/assets/js/nav.js` calls `scrollBy`, but these links are at the very bottom of the document, so the page cannot scroll any further.
- **Screenshots:** `shots/consent-obscures-footer-1440.png`, `shots/focus-obscured-1440-b-_.png`, `shots/focus-obscured-390-b-_.png`
- **Selectors:** `.consent` (`[data-consent]`) over `.footer` bottom-row links, including `button[data-consent-open]`.
- **Files:** `src/assets/css/v4-platform.css` (around line 29), `src/assets/js/analytics.js` (`showBanner`, around line 64)
- **Fix:** add scroll room equal to the banner's height while it is showing:
  - In `showBanner`, set `document.documentElement.style.setProperty('--consent-h', banner.offsetHeight + 24 + 'px')`.
  - Add `html.has-consent-banner body { padding-bottom: var(--consent-h, 240px); }`.
  - Remove the property when the visitor makes a choice.

  This also makes "Cookie settings" usable while the banner is open.

### P1-2 · A mega-menu link to a group on the same page leaves the menu open over the panel it just opened
- **Where:** `/what-we-do/` at 1440. Open "What we do" and click "04 Growth & Visibility" (`/what-we-do/#wwd-growth`).
- **Evidence:** group 04 opens and scrolls to y=160, but `#mega-services` is still showing (`hidden=false`) and covers the panel's heading and cards.
- **Screenshot:** `shots/mega-samepage-growth-1440.png`
- **Selectors:** `#mega-services a.mega__col-link`. This affects any mega link with a hash on the current page, including `/eventops/#congress` when you are already on `/eventops/`.
- **File:** `src/assets/js/nav.js`, mega block (around lines 18–46)
- **Fix:** close the menu when any link inside it is clicked:
  ```js
  $$('.mega a[href]').forEach(a => a.addEventListener('click', () => closeAll()));
  ```
  The drawer already does the equivalent in `ui.js`.

---

## P2: polish (does not block sign-off)

### Offer panels (`src/assets/css/v4-offer.css`, `src/assets/js/ui.js`)

1. **On the home page the open panel blends into the band behind it.**
   - Where: `/`, all widths. `section.band--mist.home-band` (`#do-h`) is #F8F8F8, and so is `.offer__item.is-open`. Only an 8%-alpha border separates them.
   - Comparison: indegene.com and our `/what-we-do/` put the #F8F8F8 panel on white.
   - Screenshots: `shots/home-1440.png`, `shots/what-we-do-1440.png`
   - Fix: change the home band to `band` (white) in `src/templates/pages-home.mjs`. Alternatively, add `.band--mist .offer__item.is-open { background: var(--bg-white); }`.
2. **Card and strip heights change from group to group at 1440.**
   - Groups 01–03 have 150px cards and a 160px strip. Group 04 has 128px cards and a 204px strip, so the layout jumps when you switch.
   - Cause: in groups 01–03 the proof card's title wraps because of the review-only "Verify" chip, and `grid-auto-rows: 1fr` stretches the whole row to match.
   - Fix: re-check in a production build. If it persists, give `.offer__cards` a fixed `grid-auto-rows: minmax(118px, auto)` and keep proof titles to 30 characters or fewer.
   - Screenshots: `shots/offer-home-1440-g1.png`, `shots/offer-home-1440-g4.png`
3. **Large empty space under the cards at 1024.**
   - The row's `min-height: clamp(540px, 44vw, 640px)` leaves about 170px of empty mist below the cards, because the strip is hidden below 74em.
   - Fix: inside `@media (min-width: 64em) and (max-width: 73.99em)`, set `.offer__row[data-offer-ready] { min-height: 480px; }`.
   - Screenshot: `shots/offer-home-1024-g2.png`
4. **The context card has no visible sign that it links to another site.**
   - `.offer-card--context` links to indegene.com but shows the same → arrow as the internal cards. Only a visually hidden "(indegene.com)" marks it.
   - Fix: when `href` is external, swap the arrow for an arrow-up-right (↗) in `components.mjs`.
   - On hover the context card also gets the full lift and shadow, which removes its flat "context" look. Use a softer hover: `.offer-card--context:hover { box-shadow: none; border-color: var(--line-strong); }`.
5. **Dead attribute.** `data-offer-still` is set and removed in `ui.js`, but no CSS rule reads it. Either add `.offer__row[data-offer-still] .offer__item, .offer__row[data-offer-still] .offer__panel { transition: none; animation: none; }` or delete the attribute and its comment.
6. **Group names differ between the panels and the navigation.** The offer panel says "Omnichannel Strategy & Activation"; the mega menu, drawer and footer say "02 Strategy & Activation". Pick one name; the panel's version is clearer. Files: `content/offer.json` and the nav label source.
7. **Screen readers announce the open header as "dimmed".** The open header uses `aria-disabled="true"`, as the spec intends. Acceptable, but tell QA so it is not logged as a bug.

### Navigation and footer

8. **The "Who we serve" mega menu has two columns both titled "Industries".**
   - Fix: give one shared heading across both columns, or name them "Pharma & biotech" and "Devices & animal health".
   - Screenshot: `shots/mega-industries-1440.png`
   - File: the nav data or template (`layout.mjs`).
9. **The footer's "What we do" column lists 9 links with no grouping,** while the mega menu and drawer use the 4 groups. Consider the 4 group headings, or a "01–04" prefix for each group's first link.

### Target size and review-only items

10. **Review-only items fail 24px target or nesting checks.**
    - The "Verify" chips are 23px tall, and each is a `<button>` nested inside an `<a>` (nested interactive content). The review bar's "Content status" link is 20px tall.
    - All of these are removed in `--production`, so no action is needed beyond confirming with `npm run build:prod`.
    - Note: axe did not flag the nesting, because `link` is not a role whose children are presentational.
11. **The citation link on `/ai/` is 16px tall.** `cite a` ("Indegene, Cortex platform page") falls under the inline exception, but it sits alone inside a `<cite>` and reads as a standalone control. Give it `display: inline-block; padding-block: 4px`.

### Template and content

12. **The offering pages do not all have 7 blocks.**
    - Media Planning and AI Search have 5 blocks: no supporting block and no "A program that shows it". Marketing Ops, Lifecycle and EventOps have 6.
    - This matches `build-offerings.md` ("needs proof"), but at 1440 these pages end abruptly after "What this service delivers."
    - Fix: until proof exists, add a lighter "Related programs" strip that links to the case-study filter (`/case-studies/?service=…`).
13. **Inconsistent heading punctuation.** "What this service delivers." ends with a full stop; the other H2s on the same page do not. Either keep the full stop only where the gradient accent word ends the heading, or drop it.
14. **Orphans.** None found in headings. Two leftovers appear only inside review tooltips (`/eventops/` "· Plan" and "· Run", Lifecycle "(compliance P2-11)"). None are visible in production.

---

## What passed (no action)

- **Stacked accordion at 390:**
  - Opening group 04 while group 03 is open scrolls the header to y=152, clear of the 69px header.
  - The next Tab lands on the first card at y=214.
  - Screenshot: `shots/offer-stacked-open4-wwd-390.png`
- **No-JS:** every group renders open and stacked. Screenshot: `shots/offer-*-nojs-1440.png`
- **Mega menu:**
  - Escape closes it and returns focus to the trigger.
  - Tabbing out closes it.
  - 4 groups of equal 209px columns at 1440.
  - Below 70em it switches to the drawer.
- **Drawer (390 and 1024):**
  - 4 numbered groups, Escape returns focus to "Open menu", no target under 24px.
  - Screenshots: `shots/drawer-390.png`, `shots/drawer-390-group.png`
- **`/how-we-work/#team`:** the "Who runs your program" heading lands at y=305 at 1440 and y=268 at 390, below the header.
- **Placeholders:** shown as dashed IMG-xx slots, with the strip slot shown only at 74em and up. All are gated by the `--production` check.
- **Overflow:** no horizontal overflow at any of the 3 widths on 40 URLs.
