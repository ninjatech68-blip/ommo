# 02 · Accessibility re-audit (WCAG 2.2 AA, EN 301 549, Section 508)

**Date:** 15 Oct 2026. **Auditor role:** accessibility specialist. **Code:** commit `bf431c0`, after Sprints 1–4.
**Baseline:** `docs/audit-2026-10/02-accessibility.md` (13 Oct 2026, area score **83/100**).
**Surfaces:** the public site (all 41 sitemap URLs, plus `/partner-access/`, `/cookies/` and a 404), the admin (23 pages, including the new `/admin/account/mfa` and `/admin/leads/requests`) and the partner portal (`/partner-access/`, `/partner/login`, `/partner/`, `/partner/password`).

**How it was tested.** I ran headless Chrome (Playwright) against the **production build**: `OCO_OUT=reaudit-a11y CONTENT_SOURCE=files node src/build.mjs --production`. The build reported "0 placeholders, 0 verification flags". I served it on my own port (:4247) with a **fresh throwaway DATA_DIR**. No copy of `local-data/oco.db` was made.

The throwaway data was:
- an admin made with `admin-cli create-admin`;
- a partner and one link resource, both made through the admin UI;
- one fake lead (`audit.tester@example.com`), submitted through `/contact/` with the real proof-of-work check.

A second server (:4248) used the same throwaway data with `ADMIN_IDLE_MS=30000`. I used it only to watch the idle-warning dialog.

All numbers are local lab measurements. The live server on :4173 was not touched. The temporary data, the build folder and the session files were deleted at the end.

Scripts are in `docs/reaudit-2026-10/scripts/`. Raw results are in `scripts/.state/*.log|json` and screenshots in `a11y-shots/`. I re-ran the original scripts (`a11y-axe`, `-layout`, `-keyboard`, `-widgets`, `-admin`, `-contrast`, `-sticky`, `-zoomfocus`, `-anim`), pointed at the production build. I also added these:

| New script | What it checks |
|---|---|
| `a11y-focusring.mjs` | Focuses 26 controls on every surface from the keyboard, reads the outline, border and ground colours, and computes contrast |
| `a11y-keyboard-mid.mjs` | Tab walk at 960×540 and 640×500 (200 % and 300 % zoom bands), with and without the consent bar |
| `a11y-idle.mjs` | The idle-warning dialog, "Stay signed in", the countdown live region and the confirm-button announcement |
| `a11y-admin-restore.mjs` | Ends the session with an unsaved edit, then Save → 401 page → sign in → edit restored |
| `a11y-partner-signin.mjs`, `a11y-dialog.mjs`, `a11y-forced.mjs`, `a11y-badgeshot.mjs`, `a11y-spacing-trust.mjs`, `a11y-herofocus.mjs` | Targeted checks, each cited below |

**Limits (same as the first audit).**
- No live screen reader (NVDA, JAWS or VoiceOver) was used. Semantics were judged from the DOM, ARIA, focus behaviour and live-region text.
- Forced colours were emulated in Chrome (`forcedColors: 'active'`), not tested in Windows High Contrast itself.

---

## 1. Scorecard

### WCAG 2.2 A/AA (EN 301 549 clauses 9/10/11 mirror these; Section 508 incorporates WCAG 2.0 AA)

Cells read *was → now*. Bold marks a change.

| SC | Public | Admin | Partner | Evidence (production build, 15 Oct) |
|---|---|---|---|---|
| 1.1.1 Non-text content | Pass | Pass | Pass | **0 axe violations in 190 scans**: 88 public (including the 404 page), 4 sign-in, 2 partner, and 96 admin over two runs of 24 pages × 2 widths. The MFA set-up shows the TOTP key as text as well as an `otpauth:` link, so there is no QR-only path (`admin-mfa.mjs:39-40`) |
| 1.2.x Media | Pass | n/a | n/a | Unchanged. The hero video is decorative and muted |
| 1.3.1 Info and relationships | Pass | **Partial → Pass** | Pass | Admin: no duplicate ids. Each of the 5 data tables has a `<caption>` ("Case studies", "Leads", "Partners", "Publish history", "Audit log") and every `th` has a `scope` (`a11y-admin.mjs`). axe `landmark-unique` and `duplicate-id-aria` are now 0. Public: 44/44 pages have one H1 with no skipped levels. Open: `/rfp/` still has `div.rfp-team[aria-labelledby]` with no role (`pages-evaluate.mjs:107`). axe lists it as *incomplete*, `aria-prohibited-attr`, at both widths. This is a best-practice item, not a failure |
| 1.3.2–1.3.5 | Pass | Pass | Pass | DOM order matches visual order. Autocomplete tokens: lead forms use name, email and organization; both sign-ins use `username` + `current-password`; MFA uses `one-time-code`; password changes use `new-password` |
| 1.4.1 Use of colour | Pass | Pass | Pass | Unchanged |
| 1.4.3 Contrast (text) | Pass | Pass | Pass | 0 axe violations. 474 elements on gradient or image grounds were measured by pixel. The weakest real values are "approved." at 3.32:1 (large text, needs 3:1) and "run well." at 4.46–4.59:1. The 2 automated "fails" are the same badge-sampling artefacts as before: the text is `#C3CDE0` and `#7FDCFF` on navy, more than 10:1 (`a11y-shots/about-badge-390.png`, `trust-badge-390.png`) |
| 1.4.4 Resize text | Pass | **Partial → Pass** | Pass | See 1.4.10 |
| 1.4.5 Images of text | Pass | Pass | Pass | Only the logo |
| 1.4.10 Reflow | Pass | **Fail → Pass** | Pass | `scrollWidth` equals the viewport on **every** page at 320 and 720 px: public 44/44, admin 23/23 (was 12/17 failing at 320), partner 2/2, both sign-ins. At 760 px and below the admin shell is one column with a Menu disclosure. Tables scroll inside focusable, labelled `.table-wrap` regions |
| 1.4.11 Non-text contrast | **Fail → Pass** | **Fail → Pass** | **Fail → Pass** | Indicators measured on keyboard focus (`a11y-focusring.mjs`): **public fields:** 3 px outline `#004E9D` at **8.15:1** on white (7.67:1 on `#F8F8F8`), plus a border `#7A87A1` → `#003EA1` (9.53:1) with a 1 px inset (was 1.53:1). Checkbox, radio and buttons have the same 8.15:1 outline. **Hero CTA on navy:** `#7FDCFF` ring, clearly visible (`a11y-shots/home-hero-cta-focus.png`). **Admin, partner, both sign-ins:** `#004E9D`, 8.15:1 / 7.67:1, with the border → `#0047AB` (8.44:1) (was 2.13:1) |
| 1.4.12 Text spacing | Pass\* | **Partial → Pass** | Pass | Admin: no overflow under the override at 1440 or 390. \*Public: one new minor item. On `/trust/` at 390 the hero column becomes 12 px wider than the viewport and the edge of the "Ask a security or compliance question" pill is clipped. All the text is still visible, so nothing is lost and it is not a failure (`a11y-shots/trust-phero-spacing-390.png`) |
| 1.4.13 Content on hover/focus | Pass | n/a | n/a | Mega menu closes with Esc and when focus leaves it (re-tested) |
| 2.1.1 / 2.1.2 Keyboard, no trap | Pass | Pass | Pass | Every Tab walk reached the end and wrapped. Drawer: 80 Tabs stayed inside, Esc returned focus to "Open menu". Download dialog on case pages: modal, focus to "Close", 30 Tabs stayed inside, Esc returned focus to "Get the compendium". The admin idle dialog is modal with Esc |
| 2.1.4 Character shortcuts | Pass | Pass | Pass | None |
| 2.2.1 Timing adjustable | Pass | **Fail → Pass** | Partial | **Admin:** a modal `<dialog>` "Are you still there?" opens before the idle sign-out. Focus lands on **Stay signed in**. The countdown is announced in `role=status` ("You will be signed out in 10 seconds."). Enter keeps the session, announces "You are still signed in." and returns focus to the field being edited. The warning deadline includes the 12 h absolute cap (`admin.mjs:285`). If the session ends anyway, Save gives an **HTML 401** page, "Your session has ended … Your changes are kept for 30 minutes". After sign-in the user returns to the same page with the **edit restored** and a focused `role=status` notice (`a11y-admin-restore.mjs`). **Partner:** still a 30-minute idle timeout with no warning (`partner.mjs:22`). The portal is a read-only list with no JavaScript, so the impact is low, but no 2.2.1 exception strictly applies |
| 2.2.2 Pause, stop, hide | Pass | n/a | n/a | Video: a 36×36 Pause/Play button at Tab stop 9; Enter pauses it and the label flips. No video under reduced motion. 0 running animations on 7 templates |
| 2.3.1 Three flashes | Pass | Pass | Pass | None |
| 2.4.1 Bypass blocks | Pass | Pass | Pass | Skip link is the first stop and moves focus to `<main>` |
| 2.4.2 Page titled | Pass | Pass | Pass | 44/44 unique public titles. The admin 401 page is titled "Signed out · Site admin" |
| 2.4.3 Focus order | Pass | Pass | Pass | Error summaries take focus on every surface (now including the partner sign-in) |
| 2.4.4 Link purpose | Pass | Pass | Pass | 0 `link-name` |
| 2.4.5 Multiple ways | Pass | Pass | n/a | Unchanged |
| 2.4.6 Headings and labels | Pass | Pass | Pass | 0 unlabelled controls in the admin forms |
| 2.4.7 Focus visible | **Partial → Pass** | **Partial → Pass** | **Partial → Pass** | `noIndicator = 0` on **every** stop in every walk: about 4,000 public stops (15 pages at 1440 and 390, 3 pages at 320×256, 960×540 and 640×500, with the consent bar open and dismissed); 942 admin stops; partner and sign-ins. The indicators are 3 px and 7.7–8.2:1 (see 1.4.11) |
| **2.4.11 Focus not obscured (min)** | **Partial → Pass** | **Fail → Pass** | Pass | **Public:** **0 fully and 0 partly covered stops** at 1440×900, 390×844, 960×540, 640×500 and **320×256 (400 %) with the consent bar open** (was 70/78 on `/`, 79/87 on `/what-we-do/`, 51/59 on `/contact/`). At heights of 480 px or less the header is static, the consent bar is in flow and the sticky CTA is hidden (`a11y-shots/home-320x256-banner-focus.png`). **Admin:** the case editor and the content editor each had **0 of 150 stops hidden** under the 76 px sticky Save bar (was 20 and 10), with `scroll-padding-bottom:112px` plus a `focusin` fallback. One stop overlapped briefly, measured before the fallback scroll finished; it was clear once settled |
| 2.5.1 / 2.5.2 / 2.5.4 / 2.5.7 | Pass | Pass | Pass | No path, motion or drag-only input |
| 2.5.3 Label in name | Pass | Pass | Pass | 0 axe mismatches |
| 2.5.8 Target size (min) | **Pass\* → Pass** | Pass | Pass | The review-build "Verify" chips and DRAFT bar are absent from the production build (0 `vf__btn` in 45 pages). The only small target found is `a.stretched` "Pharmaceuticals" (127×23) on `/who-we-serve/` at 390. Its `::after` covers the whole card, so the target is the card (same as before) |
| 3.1.1 / 3.1.2 Language | Pass | Pass | Pass | `lang` on every page |
| 3.2.1–3.2.4 Predictable | Pass | Pass | Pass | Unchanged. Admin "Stay signed in" does not move focus away from the work |
| 3.2.6 Consistent help | Pass | n/a | Pass | "Talk to our team" is in the same place in the header, drawer and footer |
| 3.3.1 / 3.3.3 Error identification and suggestion | Pass | Pass | Pass | Contact: the summary takes focus, its links go to the field, `aria-invalid` is set and `aria-describedby` carries the error text. Admin: "Short title must be 48 characters or fewer (now 60)" plus "60 of 48 characters (12 over)", and the value is kept. Partner sign-in: "Sign-in failed. Check your username and password…", with the username kept |
| 3.3.2 Labels or instructions | Pass | Pass | Pass | Unchanged |
| 3.3.4 Error prevention | Pass | Pass | n/a | Two-step confirm. Publish has preview, progress and rollback. A cleared figure is refused, never deleted |
| 3.3.7 Redundant entry | Pass | Pass | Pass | Unchanged. The admin session restore also avoids re-entry after a timeout |
| 3.3.8 Accessible authentication (min) | n/a | Pass | Pass | Password-manager friendly, paste allowed, no CAPTCHA. The public form's proof-of-work runs invisibly. TOTP uses `autocomplete="one-time-code"` and allows paste |
| 4.1.2 Name, role, value | Pass | **Partial → Pass** | Pass | Admin confirm buttons change to "Press again to confirm", the change is announced, and the button disarms on blur back to "Reset password". The Menu button has `aria-expanded`. The idle dialog is named by `aria-labelledby` ("Are you still there?") and `aria-describedby` |
| 4.1.3 Status messages | Pass | **Partial → Pass** | Pass | Admin counters are no longer live regions; they are linked to their field with `aria-describedby` and announce only when the limit is crossed, through one shared polite `role=status`. Confirm: "Issue a new password for audit-partner? … Press the button again within 8 seconds to confirm." Publish has a polite step line. The restore notice uses `role=status` |

### EN 301 549 and Section 508 extras

| Clause | Was → now | Evidence |
|---|---|---|
| EN 9.x / 508 E205 (web content) | Partial → **Pass** | Every WCAG row above passes, except partner 2.2.1 (Partial, low impact) |
| EN 11.7 User preferences | Pass → Pass | Reduced motion: 0 animations, `scroll-behavior:auto`, no video. Forced colours (emulated): focus outlines survive as a system colour, 3 px, on controls and fields. Gradient text falls back to `CanvasText` (`base.css:53`, `a11y-shots/forced-colors-home.png`). The CSP still blocks bookmarklets; extensions are unaffected |
| EN 11.8 / 508 E205.4 Authoring tool (the admin) | Partial → **Pass** | The editor UI now meets 1.4.10, 1.4.11, 2.2.1 and 2.4.11. It still requires alt text for case images. Validation names the field and shows where a figure is used, with no JSON paths |
| EN 12.1 / 508 E205.4 / 602 Docs and support | Partial → Partial | `/trust/#accessibility` now says "We aim for this website to meet WCAG 2.2 level AA … Automated checks test every page before release … To report an accessibility issue … use the contact form and choose 'Other'." It still lacks a conformance status (full or partial), known limitations, a date, a response time and an escalation route. It is not linked from the footer (0 matches for "accessib" in the home page HTML) |

---

## 2. Overall score

| Surface | 13 Oct | 15 Oct | Δ |
|---|---|---|---|
| Public site | 90 | **96** | +6 |
| Partner portal | 88 | **94** | +6 |
| Admin | 68 | **95** | +27 |
| **Area** (same weighting: public 60 %, admin 30 %, partner 10 %) | **83** | **95** | **+12** |

**Verdict:** every P0 and P1 from the first audit is closed and verified on the production build. Focus rings are about 8:1 everywhere. Focus is never hidden, even at 400 % zoom with the consent bar open. The admin reflows, warns before sign-out and gives unsaved work back. What is left is documentation and three small semantic or edge items. The score is capped below 98 because no live screen reader was used.

**Why not higher, per surface:**
- **Public (96):** the accessibility statement is thin and has no footer link (−2); `.rfp-team` ARIA misuse (−1); the `/trust/` hero is 12 px too wide under text spacing (−0.5); no screen-reader pass (−0.5).
- **Partner (94):** the idle timeout has no warning (2.2.1 Partial); no screen-reader pass.
- **Admin (95):** no screen-reader pass of the complex editors (case form, publish progress, idle dialog). The focus fallback relies on JavaScript for the sticky table-of-contents bar (CSS `scroll-padding` covers the Save bar on its own).

---

## 3. Status of the original gaps

| # | Original gap (SC) | Status | Evidence |
|---|---|---|---|
| 1 | P0 Form focus 1.53:1 (1.4.11, 2.4.7) | **Closed** | 8.15:1 outline plus a 9.53:1 border on every public field |
| 2 | P1 400 % zoom with consent bar hides 65–90 % of stops (2.4.11) | **Closed** | 0 of 64, 70 and 46 stops covered at 320×256 with the bar open |
| 3 | P1 Admin sticky Save hides 10–20 stops (2.4.11) | **Closed** | 0 of 150 on both editors |
| 4 | P1 Admin silent 30-minute timeout loses work (2.2.1) | **Closed** | Warning dialog, Stay signed in, 401 HTML page, edit restored |
| 5 | P1 Admin reflow at 320 and 720 (1.4.10) | **Closed** | 23/23 pages with no page-level horizontal scroll |
| 6 | P1 Admin and partner ring 2.1:1 (1.4.11) | **Closed** | `#004E9D`, 8.15:1 |
| 7 | P2 Duplicate id and landmarks | **Closed** | 0 axe and 0 structure findings |
| 8 | P2 Counters chatty; confirm silent (4.1.3) | **Closed** | Announces on crossing only; confirm announced |
| 9 | P2 Admin tables unnamed | **Closed** | Captions on all tables; empty-state row |
| 10 | P2 `/rfp/` `div.rfp-team[aria-labelledby]` | **Open** | Still at `pages-evaluate.mjs:107` |
| 11 | P2 Partner sign-in error not focused | **Closed** | Focus on `div.error-summary[role=alert][tabindex=-1]`, username kept |
| 12 | P2 Verify chips and DRAFT bar in the build | **Closed** | Absent in `--production` (0 flags, 0 `vf__btn`) |
| 13 | P2 No accessibility statement | **Partly closed** | `/trust/#accessibility` exists (claim plus reporting route); conformance status, known issues, date, SLA and footer link are missing |
| 14 | P2 (AAA) Offer titles under the header at 1440 with the bar open | **Closed** | 0 partly covered stops at 1440 with the bar, 960×540 and 640×500 |

---

## 4. Remaining gaps (prioritised)

No P0 or P1 items remain.

| # | Pri | Gap (SC / clause) | What would close it | Effort |
|---|---|---|---|---|
| R1 | P2 | Accessibility statement is incomplete and hard to find (EN 12.1, EU WAD model statement, 508 602) | Expand `content/trust.json` → `accessibility`:<br>• conformance status ("partially conformant with WCAG 2.2 AA", or "fully" once R3 is done);<br>• date of the last review (15 Oct 2026) and the method (automated plus manual keyboard, contrast and zoom);<br>• known limitations, such as the partner portal timeout;<br>• response time for reports.<br>Add an "Accessibility" footer link to `/trust/#accessibility`. This is the site's own text, so it does not depend on Indegene | S |
| R2 | P2 | `/rfp/` `div.rfp-team` has `aria-labelledby` with no role (1.3.1 / ARIA best practice; axe incomplete) | `pages-evaluate.mjs:107`: add `role="group"`, or use `<section>` | S |
| R3 | P2 | Partner portal 30-minute idle with no warning (2.2.1 Partial) | Either show the timeout on screen ("You will be signed out after 30 minutes without activity") and raise `PARTNER_IDLE_MS` to 20 h (2.2.1 20-hour exception), or add the admin's idle dialog. The admin's needs JavaScript, and the portal has none today | S–M |
| R4 | P2 | `/trust/` hero is 12 px wider than the viewport at 390 under the 1.4.12 text-spacing override; the CTA pill's right edge is clipped (no text lost) | Let `.phero__actions .btn` wrap (`white-space:normal; max-width:100%`), or give the hero column `min-width:0` | S |
| R5 | P2 (process) | No assistive-technology pass | One NVDA + Chrome and one VoiceOver + Safari walk of the following, with results added to the statement:<br>• home, `/what-we-do/` offer panels, `/ai/` tabs, the contact form error flow, the download dialog;<br>• admin case editor, publish progress, the idle dialog | M |
| R6 | P3 | Admin focus fallback for the sticky section index relies on JavaScript; one stop briefly overlaps the Save bar before the scroll settles | Add `scroll-margin-top` on `.field` to match the sticky TOC height, so CSS alone keeps focus clear | S |

---

## 5. Already best-in-class

- **Clean automated baseline across all three surfaces:**
  - **0 axe violations** (WCAG 2.0–2.2 A/AA plus best practice) in 190 scans of the production build;
  - **0 focus stops without an indicator**, and **0 stops hidden** by sticky or fixed chrome, in every walk from 1440×900 down to 320×256, with or without the consent bar.
- **Zoom-aware chrome:** at heights of 480 px or less the header, consent bar and sticky CTA leave the fixed layer. This is a rare and correct answer to 2.4.11 at 400 %.
- **Session handling that meets 2.2.1 and goes further:**
  - an accessible modal warning with a polite countdown;
  - keep-alive that returns focus to the work;
  - an HTML 401 page in place of a plain-text error;
  - unsaved fields kept on the server (never passwords or the CSRF token) and restored after sign-in, with a focused status notice.
- **Focus indicators measured at 7.7–8.2:1** on every ground. A light ring is used on dark heroes, and the ring survives forced colours.
- **Authoring-tool quality (EN 11.8):**
  - required alt text;
  - errors that name the limit and the current length;
  - figure references shown in plain words;
  - announced two-step confirms;
  - a section index;
  - reflow down to 320 px.
- **Patterns follow the WAI-ARIA APG:** disclosure mega menus, offer panels with `inert` on hidden panels, tabs with roving tabindex, native modal dialogs that return focus.
- **Motion:** a real pause control, nothing plays under reduced motion, and zero running animations.
- **Measured contrast on gradients and video:** 474 elements measured by pixel; all real text passes.
