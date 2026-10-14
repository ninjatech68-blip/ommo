# 02 · Accessibility audit (WCAG 2.2 AA, EN 301 549, Section 508)

**Date:** 13 Oct 2026. **Auditor role:** accessibility specialist (CPACC/WAS level).
**Surfaces:** the public site (all 41 URLs in `dist/sitemap.xml`, plus `/partner-access/`, `/cookies/` and a 404), the admin (sign-in, dashboard, cases list/edit/new, featured, content index and editors, leads list and detail, partners, partner resources, access log, publish, settings, audit, account) and the partner portal (`/partner-access/`, `/partner/login`, `/partner/`).

**How it was tested.** Everything ran locally in headless Chrome (Playwright), so all numbers are lab measurements. I used my own server (port 4237) with a temporary data directory, a throwaway admin (`audit@oco.local`), a throwaway editor, a throwaway partner (`audit-partner`), one link resource and one test lead (`IND-261013-FD7555`). The live server on :4173 was only observed, never changed. The data directory and session files were deleted at the end. *Disclosure:* the temporary database was made with `VACUUM INTO` from `local-data/oco.db` before the coordinator said not to copy it. It was used only on 127.0.0.1, no real lead data appears in any artefact (I checked the JSON outputs for e-mail addresses and references), and it has been deleted.

Scripts are in `docs/audit-2026-10/scripts/a11y-*.mjs`, raw results in `scripts/.state/*.json` and screenshots in `a11y-shots/`.

| Script | What it does |
|---|---|
| `a11y-axe.mjs` | axe-core 4.x with tags wcag2a/2aa/21a/21aa/22aa/best-practice, at 1440×900 and 390×844, 136 page scans |
| `a11y-contrast.mjs` | Pixel-measured contrast for every node axe marked "incomplete" (gradient or image grounds) and every gradient-text element: 461 elements on 18 templates, at both widths |
| `a11y-layout.mjs` | Reflow at 320×256 (400 % zoom) and 720×450 (200 %); WCAG 1.4.12 text-spacing override; target-size measurement of our own (2.5.8); heading outline, landmarks and titles |
| `a11y-keyboard.mjs` | Tabs through each page from start to end. At every stop it checks that a focus indicator is visible (style changes on focus), that the element is on screen, and whether sticky or fixed chrome covers it (5-point hit test). Run with and without the consent banner |
| `a11y-widgets.mjs` | Mega menu, offer panels (scroll and click modes), tabs, drawer, download dialog, hero video, form errors and autocomplete, partner sign-in |
| `a11y-admin.mjs` | Admin tables, error summary, counters, confirm buttons, sign-in, and a simulated session idle-out with unsaved edits |
| `a11y-sticky.mjs`, `a11y-zoomfocus.mjs`, `a11y-anim.mjs` | Focused checks for 2.4.11 and 2.2.2 |

**Limits.** No live screen reader (NVDA, JAWS or VoiceOver) was used. Semantics were judged from the DOM, ARIA and accessibility-tree behaviour. Forced-colours mode was reviewed in code only. `dist/` is a **review build**: it shows the "DRAFT review build" bar and "Verify" flags, so the production build should get a short re-check.

---

## 1. Scorecard

### WCAG 2.2 A/AA (EN 301 549 clauses 9.x/10.x/11.x mirror these; Section 508 incorporates WCAG 2.0 AA by reference)

| SC | Public | Admin | Partner | Evidence |
|---|---|---|---|---|
| 1.1.1 Non-text content | Pass | Pass | Pass | 0 axe violations (`image-alt`, `svg-img-alt`, `role-img-alt`). Icons are `aria-hidden`. Case images need alt text: the admin refuses an upload without it (`ADMIN.md`) |
| 1.2.x Media | Pass | n/a | n/a | The hero video is decorative, muted and has no information content, so no captions are needed |
| 1.3.1 Info and relationships | Pass | **Partial** | Pass | Public: 44/44 pages have one `<h1>` and no skipped heading levels. Lists, `dl`, fieldsets and legends are correct. Admin: duplicate `id="g-image"` and an unnamed duplicate `section` landmark on the case editor and on Featured (axe `landmark-unique`, `duplicate-id-aria`). The 5 admin tables have no caption or accessible name. `/rfp/` `.rfp-team` uses `aria-labelledby` on a `div` with no role (`pages-evaluate.mjs:118`) |
| 1.3.2 Meaningful sequence / 1.3.3 Sensory | Pass | Pass | Pass | DOM order matches visual order in every Tab walkthrough |
| 1.3.4 Orientation | Pass | Pass | Pass | No orientation lock |
| 1.3.5 Identify input purpose | Pass | Pass | Pass | `autocomplete=name/email/organization` on lead forms, `username` + `current-password` on both sign-ins, `new-password` on the admin password change |
| 1.4.1 Use of colour | Pass | Pass | Pass | Links in body text are underlined. Errors use text and an icon |
| 1.4.3 Contrast (text) | Pass | Pass | Pass | 0 axe violations. Of 461 pixel-measured elements on gradient or image grounds, none failed. The weakest are gradient headline words: "approved." 3.30:1 at 390 (large text, needs 3:1) and "run well." 4.46–4.60:1. Hero text over the playing video is 10.7–17.8:1 (scrim). The two automated "fails" (`/about/` and `/trust/` badge detail at 390) were checked by eye and are sampling artefacts (`a11y-shots/about-badge-390.png`, `trust-badge-390.png`) |
| 1.4.4 Resize text | Pass | **Partial** | Pass | Public reflows at 720 (200 %). Admin is wider than the viewport, see 1.4.10 |
| 1.4.5 Images of text | Pass | Pass | Pass | None, apart from the logo |
| 1.4.10 Reflow | Pass | **Fail** | Pass | Public: `scrollWidth` = viewport on all 44 pages at 320 and 720. Admin at 320 px: 12/17 pages scroll the **whole page** sideways (`/admin/audit` 821 px, `/admin/leads` 774, `/admin/cases` 658, `/admin/partner-resources` 614 …). At 720: `/admin/leads` 785 and `/admin/audit` 832. Cause: `admin.css:130` `.shell{grid-template-columns:1fr}` lets the table's min-content widen the grid. `.table-wrap` already scrolls, but the track never shrinks (`a11y-shots/admin-leads-320.png`) |
| 1.4.11 Non-text contrast | **Fail** | **Fail** | **Fail** | Public form fields: on focus the border stays `#7A87A1` because `components.css:392` (`.field input:not():not()`) outranks the `:focus` rule at `:395`. The only change is a 3 px ring `rgba(0,78,157,.25)`, which is **1.53:1** on white. This affects `/contact/`, `/rfp/`, `/trust/`, `/partner-access/` and the `/case-studies/` filter selects (22 controls on `/rfp/`). Admin focus ring `#00C0F3` (`admin.css:8,19,76`) is **2.13:1 on white and 2.01:1 on `#F8F8F8`**. The partner portal uses the admin token. Field borders `#7A87A1` (3.6:1) pass |
| 1.4.12 Text spacing | Pass | **Partial** | Pass | Public: after the override, no new clipped or overflowing text on any page at 1440 or 390. Admin at 390: horizontal overflow (same cause as 1.4.10) |
| 1.4.13 Content on hover/focus | Pass | n/a | n/a | Tooltips and mega menus close with Esc wherever focus is (`nav.js:34`, `ui.js:72`). They can be hovered and stay open |
| 2.1.1 Keyboard / 2.1.2 No trap | Pass | Pass | Pass | Every walkthrough reached the end of the page and wrapped. The drawer traps focus only while it is an open modal `<dialog>` (80 Tabs stayed inside; Esc closes and returns focus to "Open menu"). The download dialog behaves the same |
| 2.1.4 Character key shortcuts | Pass | Pass | Pass | None |
| 2.2.1 Timing adjustable | Pass | **Fail** | Partial | Admin idle timeout is 30 min, absolute 12 h (`auth.mjs:63`), with **no warning and no way to extend**. `admin.js` has no timer. Simulated idle-out on the content editor with unsaved text: Save → **403 plain text "Session expired. Sign in again."** → Back lands on `/admin/login` → **the edit is lost**. Partner portal: 30 min idle, also with no warning, but it is a read-only list (low impact). The "Click again to confirm" reset after 5 s (`admin.js:30`) is not data loss |
| 2.2.2 Pause, stop, hide | Pass | n/a | n/a | Hero video: 19 s loop, muted. A Pause/Play button (36×36, Tab stop 11, named "Pause/Play background video") worked by Enter. It pauses when off-screen or the tab is hidden, and never loads with reduced motion or Save-Data (`ui.js:118-163`). No infinite or longer-than-5-s CSS animation on 7 templates (`a11y-anim.mjs`). Offer scroll mode only moves with the user's own scrolling |
| 2.3.1 Three flashes | Pass | Pass | Pass | None seen |
| 2.4.1 Bypass blocks | Pass | Pass | Pass | Skip link is the first Tab stop on every page and moves focus to `<main tabindex=-1>` |
| 2.4.2 Page titled | Pass | Pass | Pass | 44 unique public titles |
| 2.4.3 Focus order | Pass | Pass | Pass | Matches visual order. The error summary takes focus, and its links focus the field |
| 2.4.4 Link purpose | Pass | Pass | Pass | 0 axe `link-name`. Card links use stretched-link with text names |
| 2.4.5 Multiple ways | Pass | Pass | n/a | Navigation, footer, breadcrumbs, sitemap |
| 2.4.6 Headings and labels | Pass | Pass | Pass | Every control is labelled (0 unlabelled in admin forms) |
| 2.4.7 Focus visible | Partial | Partial | Partial | An indicator exists on every stop, but it is weak on form fields and in the admin (see 1.4.11) |
| **2.4.11 Focus not obscured (min)** | **Partial** | **Fail** | Pass | Public 1440/390: 0 stops fully covered, with or without the banner. The `unobscure()` helper (`nav.js:64-86`) and scroll-padding work. **At 400 % (320×256) with the consent banner open**, the header (69 px) plus banner (175 px) use 240 of 256 px. **70/78 stops on `/`, 79/87 on `/what-we-do/` and 51/59 on `/contact/` are fully hidden** (`a11y-shots/home-320x256-banner-focus.png`). Once the banner is dismissed: 0 fully hidden and 15 partly hidden, but sticky chrome still takes 139/256 px (54 %). **Admin:** the sticky "Save draft" bar (`admin.css:90`, 76 px) has no scroll-padding. Tabbing the case editor puts **20 of 150 stops fully under it** (first: `#f_industry`); the content editor 10/150 (`#f_seo-description`) (`a11y-shots/admin-sticky-save-focus.png`) |
| 2.5.1 / 2.5.2 / 2.5.4 Pointer | Pass | Pass | Pass | No path gestures or motion input. Offer scroll mode is plain scrolling, and the title buttons are a click alternative |
| 2.5.3 Label in name | Pass | Pass | Pass | 0 axe `label-content-name-mismatch` |
| 2.5.7 Dragging | Pass | Pass | Pass | No drag-only interaction (uploads use a file input) |
| **2.5.8 Target size (min)** | Pass\* | Pass | Pass | 0 axe `target-size`. Our own measurement found only the review-build "Verify" chips (46×23, clashing spacing) and `a.stretched` on `/who-we-serve/` (the card's `::after` covers the card, so it passes). \*Re-check that `vf__btn` is absent from the production build |
| 3.1.1 / 3.1.2 Language | Pass | Pass | Pass | `lang` set on every page |
| 3.2.1–3.2.4 Predictable | Pass | Pass | Pass | Focus never triggers navigation. A mega menu opened by hover or click closes when focus leaves it. Navigation is consistent |
| 3.2.6 Consistent help | Pass | n/a | Pass | "Talk to our team" and the contact links are in the same place in the header, drawer and footer |
| 3.3.1 Error identification / 3.3.3 Suggestion | Pass | Pass | Pass | Specific messages ("Enter your work email address…", "Short title must be 48 characters or fewer (now 60)"), with `aria-invalid` and `aria-describedby` pointing to the error text. Values are kept |
| 3.3.2 Labels or instructions | Pass | Pass | Pass | Required fields and limits are stated. Admin counters read "n of max characters" |
| 3.3.4 Error prevention (legal/financial) | Pass | Pass | n/a | Destructive admin actions need two steps. Publish has preview and rollback |
| **3.3.7 Redundant entry** | Pass | Pass | Pass | Every form is one step. "Remember my details" is opt-in (`forms.js:4-13`) and pre-fills name, e-mail and company on later forms. The download dialog keeps the profile |
| **3.3.8 Accessible authentication (min)** | n/a | Pass | Pass | Username + password with the correct autocomplete tokens, paste allowed, no CAPTCHA and no cognitive test. The e-mail or username is kept after a failed attempt |
| 4.1.2 Name, role, value | Pass | Partial | Pass | Mega menu: disclosure buttons with `aria-expanded`/`aria-controls`. Offer panels: buttons with `aria-expanded`, and `aria-disabled` on the open one; hidden or sliding panels are `hidden`/`inert` (3 of 4). Tabs: `tablist` (labelled "AI layers tabs") / `tab` / `tabpanel`, roving tabindex, arrows and Home/End. Admin: confirm buttons change text to "Click again to confirm" without announcing it (see 4.1.3) |
| 4.1.3 Status messages | Pass | **Partial** | Pass | Public form status and success use live regions and focus. Admin counters are `aria-live=polite` and announce on **every keystroke**, and are not linked to the field. The confirm-state change is not in a live region (`admin.js:22-31`) |

### EN 301 549 and Section 508 extras

| Clause | Result | Evidence |
|---|---|---|
| EN 9.x / 508 E205 (web content) | Partial | Same as the WCAG rows above |
| EN 11.7 User preferences | Pass | Respects `prefers-reduced-motion` (offers switch to click mode, video off, no animations, `scroll-behavior:auto`) and `forced-colors` (`base.css:54`). Note: the strict CSP (`style-src 'self'`) blocks bookmarklet tools such as text-spacing bookmarklets. Extensions and user stylesheets are unaffected |
| EN 11.8 / 508 E205.4 Authoring tool (the admin is one) | Partial | Alt text is required for case images (good). But the editor UI itself fails 1.4.10, 1.4.11, 2.2.1 and 2.4.11 |
| EN 12 / 508 E205.4 Docs and support | Partial | The footer accessibility link exists. No accessibility statement with a conformance claim or contact method was reviewed |

---

## 2. Overall score

| Surface | Score |
|---|---|
| Public site | **90/100** |
| Partner portal | **88/100** |
| Admin | **68/100** |
| **Area, weighted toward the public site** | **83/100** |

**Verdict:** the public site is close to best-in-class (no axe violations, clean semantics, motion and video handled properly). Before launch it needs a stronger form focus ring and a fix for 400 % zoom with the consent banner open. The admin, as an authoring tool, has real AA failures: reflow, focus hidden under the sticky save bar, a low-contrast focus ring, and a silent 30-minute timeout that loses work.

---

## 3. Prioritized gaps

| # | Pri | Gap (SC) | Fix | Effort |
|---|---|---|---|---|
| 1 | **P0** (public, launch) | Form-field focus indicator is 1.53:1; the border never changes because of specificity (1.4.11, 2.4.7) | `components.css:395`: match the 392 selector's specificity, e.g. `.field input:not([type=checkbox]):not([type=radio]):focus-visible, .field select:focus-visible, .field textarea:focus-visible, .filter select:focus-visible { outline:3px solid var(--focus); outline-offset:2px; border-color:var(--blue-600) }`. Then re-run `a11y-keyboard.mjs` | S |
| 2 | **P1** | 400 % zoom with the consent banner open hides 65–90 % of focus stops (2.4.11) | Add `@media (max-height: 480px)`: header `position:static`, consent banner in normal flow (or a compact one-line bar about 64 px high), sticky CTA hidden. Keep `unobscure()` | M |
| 3 | **P1** | Admin sticky save bar fully hides 10–20 focused fields per editor (2.4.11) | `admin.css`: `html{scroll-padding-bottom:96px}` (or `scroll-margin-bottom:96px` on `.field`). Optionally add a JS fallback like `nav.js:64-86` | S |
| 4 | **P1** | Admin 30-min idle timeout with no warning; unsaved edits lost on a plain-text 403 (2.2.1) | Warn at 25 min with an accessible `<dialog>` ("Stay signed in", which pings a keep-alive). After expiry, save the form into `sessionStorage` before the POST and restore it after sign-in. Make the 403 an HTML page with a sign-in link back to the same URL | M |
| 5 | **P1** | Admin does not reflow at 320 px (12/17 pages) or 720 px (leads, audit) (1.4.10, 1.4.4, 1.4.12) | `admin.css:130` → `.shell{grid-template-columns:minmax(0,1fr)}`, and `minmax(0,1fr)` for the main column at line 32 too. Make `.table-wrap` `tabindex=0` with `role=region` and `aria-label` (already focusable) | S |
| 6 | **P1** | Admin and partner focus ring `#00C0F3` is 2.0–2.1:1 on light grounds (1.4.11) | `admin.css:8` and `partner.css`: `--focus:#004E9D` (public token, more than 8:1 on white), or a two-tone `outline:3px solid #004E9D; box-shadow:0 0 0 5px #fff` | S |
| 7 | P2 | Admin duplicate `id="g-image"` and duplicate unnamed `section` landmarks (case editor, Featured) (1.3.1, 4.1.1 best practice) | Give the schema "Image slot" group a different id from `admin-views.mjs:223`, and use unique `aria-labelledby` ids on the Featured EventOps sections | S |
| 8 | P2 | Admin counters announce every keystroke; confirm state is silent (4.1.3) | Counters: drop `aria-live`, link them with `aria-describedby`, and announce only on crossing the limit. Confirm: put the "Click again to confirm" text in a shared `role=status` region | S |
| 9 | P2 | Admin tables have no accessible name (1.3.1 best practice) | `<table aria-labelledby="<h1 id>">` or a visually hidden `<caption>`. Hide the empty releases table or give it an empty-state row (`th-has-data-cells`) | S |
| 10 | P2 | `/rfp/` `div.rfp-team[aria-labelledby]` has no role (`pages-evaluate.mjs:118`) | Add `role="group"` or make it a `<section>` | S |
| 11 | P2 | Partner sign-in failure: the error has `role=alert`, but focus stays on `<body>` | Focus the error summary, as the admin does (`admin.js:5`) | S |
| 12 | P2 | Review-build "Verify" chips are 46×23 with neighbours too close (2.5.8), plus the DRAFT bar | Confirm `--production` strips them, and add a QA assertion | S |
| 13 | P2 | No accessibility statement with a conformance claim or feedback route (EN 12.1, EU WAD practice) | Publish `/accessibility/` with the WCAG 2.2 AA claim, known issues from this table, a contact and a response time | S |
| 14 | P2 (AAA-adjacent) | At 1440 with the banner open, offer titles are 2/5 covered by the header (2.4.12 AAA) | Covered by fix 2, or add `scroll-margin-top` to `.offer__trigger` | S |

---

## 4. Already best-in-class

- **Automated baseline:** **0 axe violations** in 88 public scans (44 pages × 2 widths), 4 sign-in scans and 2 partner scans. The admin's only violations are 2 `landmark-unique` nodes.
- **Gradient and video contrast measured by pixel, not assumed:** the 461 elements axe could not decide all pass. The design-token comments (`tokens.css:25-26`) state the weakest-stop ratios, and the measurements agree.
- **WCAG 2.2-aware engineering on the public site:** `unobscure()` plus `scroll-padding` for the consent banner and sticky CTA (`nav.js:64-86`, `v4-platform.css:29-46`) keep 100 % of focus stops visible at 1440 and 390, banner or not.
- **Widget patterns match the WAI-ARIA APG:**
  - mega menus are disclosures with hover intent, Esc from anywhere, focus return, and close when focus leaves;
  - offer panels switch between scroll, click and stack modes for motion preference and viewport, with `inert` on the panel sliding past and a click-through guard;
  - tabs use roving tabindex;
  - the drawer and download gate are native modal `<dialog>`s that return focus.
- **Motion:** the video has a real pause control, pauses off-screen, and is skipped for reduced motion and Save-Data. There are zero infinite animations, and reduced motion removes every animation.
- **Forms:** the error summary takes focus and its links move to the field; `aria-invalid` and `aria-describedby` carry the specific error text; autocomplete tokens are set; consent is unticked by default; "remember my details" is opt-in (3.3.7). Authentication is accessible (3.3.8): password-manager friendly, paste allowed, no CAPTCHA.
- **Public reflow and text spacing:** clean at 320 and 720 px and under the 1.4.12 override on all 44 pages. Every page has one H1 with no skipped levels and a unique title. `forced-colors` has a fallback for gradient text.
