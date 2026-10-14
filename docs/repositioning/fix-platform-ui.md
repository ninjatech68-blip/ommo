# Platform and interaction fixes (final sign-off)

Platform fixer, 8 Oct 2026. Inputs: `review-qa.md` (D1–D12), `review-ux-a11y.md` (P1-1, P1-2, P2), the client's scroll-unfold and header requests, and the content fixer's handoffs (`fix-content.md`).

The build used was `OCO_OUT=ui` and the server was `SITE_DIR=.out-ui` on :4186. The live :4173 server and `dist/` were not touched. `.out-ui/` and `.out-ui.private/` have been deleted.

## Results

- **Unit tests:** 28/28 pass (`node --test tests/unit.test.mjs`). 4 tests are new.
- **QA suite:** 114/114 pass (`QA_SITE_DIR=.out-ui QA_PORT=4186 node tests/qa.mjs`). 20 checks are new. axe reports no serious or critical violations. There are no console errors, CSP violations or failed requests.
- **Probes in Chrome and Edge** (identical results):
  - Double-click on a closed pill: no navigation in 12/12 tries at 1440 and 12/12 at 1024 (scroll mode), 12/12 at 1440 with reduced motion (click mode), and 6/6 at 390.
  - Scroll sequence on `/` and `/what-we-do/` at 1440 and 1024: 01 → 02 → 03 → 04.
  - Consent banner overlap with "Cookie settings" and "Accessibility Statement" on focus: 0px at 1440 and at 390.

## Client requests

### 1. "What we offer" unfolds with scroll

Files: `components.mjs` (`offerPanels`, same signature), `ui.js`, `v4-offer.css`.

**Markup.** The row now sits in `.offer__track > .offer__frame`. Group titles ship as plain `<span class="offer__trigger">` headings, so no-JS readers get headings rather than buttons that say "expanded". Without JS, every group is open and readable, as before.

**Mode selection.** `ui.js` picks one of three modes per viewport and picks again on resize or a media change:
- **scroll:** at least 64em wide, motion allowed, and at least 680px tall.
  - The track is the frame height plus one step per group (step = 0.8 × viewport height).
  - The frame is `position: sticky` at the measured header height + 16px (`--offer-top`).
  - On each scroll, a rAF-throttled handler reads one rect and calls `open()` only when the group index changes. Scrolling sends no analytics and does not change the hash.
  - A title click opens the group and smooth-scrolls to that group's step. Scroll mapping is locked until the page arrives, so state and scroll always agree.
  - Hash links (`#wwd-growth`, `#growth`, `#offer-growth`) scroll to the matching step.
  - Arrow keys, Home and End, Enter and Space work as before.
- **click:** reduced motion, or a viewport shorter than 680px. The earlier click accordion, with no tall track.
- **stack:** below 64em.
  - All groups are open and stacked, and titles stay as headings (no `aria-disabled` buttons).
  - Cards below the fold rise in as they reach 94% of the viewport. The check reads every rect first, then writes classes. It also catches cards skipped by a fast jump, and focus reveals a card at once.
  - Nothing is armed when reduced motion is on.

### 2. Header lockup

The header and drawer now show the logo only. The "a practice of Indegene" text and its CSS are gone (`components.css`, `v3.css`, `blueprint.css`). The logo `alt` is "Omnichannel Campaign Operations", and the link keeps a visually hidden ", home". The footer endorsement is unchanged.

## QA defects (`review-qa.md`)

| # | Fix | Files |
|---|---|---|
| D1 | Three guards against click-through:<br>- The second click of a double-click (`detail > 1`) is ignored on titles.<br>- After any open (click or scroll), panel links ignore the pointer for 500ms, through CSS `pointer-events: none` plus a capture-phase click guard. Keyboard activation (`detail 0`) is not affected.<br>- In scroll mode, the panel no longer replaces the pill under the cursor while the page moves. | `ui.js`, `v4-offer.css` |
| D2 | Phone pattern changed to `^[0-9+\(\)\-. ]{7,30}$`. The context-field pattern `^[a-z0-9-]{1,80}$` was also invalid under the `v` flag and is now `^[a-z0-9\-]{1,80}$`. A unit test compiles every schema pattern with the `v` and `u` flags. | `form-schema.mjs` |
| D3 | `contactHref(page)` gives the sticky and drawer CTAs `?src=<path slug>`, plus `topic=` on the 8 offerings, `/eventops/` and `/ai/`, and `case=` on case pages. `src` is the path with `/` replaced by `-` (for example `what-we-do-lifecycle-optimization`), because the `src` field only accepts `[a-z0-9-]`. A page can override the topic with `page.ctaTopic`. | `layout.mjs` |
| D4 | `indexFromHash` also accepts `#<group>` and `#offer-<group>`. | `ui.js` |
| D5 | In click mode, Back to the hash-less URL reopens group 01 without scrolling. In scroll mode, the restored scroll position decides which group is open. | `ui.js` |
| D6 / P1-2 | Any link inside a mega panel closes the menu. | `nav.js` |
| D7 | Opening the download gate unticks the consent boxes and clears field errors and the summary. The email is kept. | `forms.js` |
| D8 | The sticky CTA stays hidden while `html.has-consent-banner` is set. | `v4-platform.css` |
| D9 | `findRedirect` resolves `/retired/index.html` and case variants in one hop. The server also sends upper-case page URLs to their lower-case form in one hop (`/WHAT-WE-DO/` → `/what-we-do/`). | `server.mjs` |
| D10 | Alias map for old anchors:<br>- `/how-we-work/#wfh-tab-*` and `#wf-tab-*` → `#stages`<br>- `#capabilities` and `#why` → `#workflow`<br>- `/what-we-do/#map` → `#offer`<br>- `/#ph-tab-*` → the "What we do" band | `ui.js` |
| D11 | Partly done. The gate handler now calls `preventDefault`, so the gate can be a real link. The markup change is a handoff (below). | `forms.js` |
| D12 | Handoff (below). | — |

## UX review (`review-ux-a11y.md`)

| # | Fix |
|---|---|
| P1-1 | While the banner shows, `--consent-h` (the banner's height + 24px) pads the end of `body` and sets `scroll-padding-bottom`. Both are removed once the visitor chooses. The existing `unobscure()` can now scroll the last footer links clear of the banner (`analytics.js`, `v4-platform.css`). |
| P2-1 | The open panel is white on mist bands (home). |
| P2-2 | `.offer__cards` uses `grid-auto-rows: minmax(118px, auto)` in place of `1fr`. |
| P2-3 | The row's minimum height is 480px from 64em to 74em. The 540–640px range now applies only at 74em and wider, in click mode. Scroll mode sizes the row to the viewport. |
| P2-4 | External context cards show ↗ and get a flat hover. |
| P2-5 | `data-offer-still` now turns off transitions and the entry animation. |
| P2-8 | The "Who we serve" columns are now titled "Pharma & biotech" and "Medtech & animal health" (built from the industry data). |
| P2-11 | A lone `cite > a` gets `inline-block` and 4px vertical padding, for a target of at least 24px. |

**Found while testing:** the proof-figure rule `.proof-feature__big span` also matched the review-only Verify tooltip on `/`. It forced the tooltip to `display: block`, which axe reported as a color-contrast failure. The rule is now scoped to `> span:not(.vf)` (`blueprint.css`).

## Content fixer handoffs, applied

1. The contact topic pills use the exact offering names, for example "Omnichannel Strategy & Orchestration", "Lifecycle Optimization" and "AI & Cortex" (`form-schema.mjs`).
2. `TRADEMARK_NOTE` now uses the "Product names…" wording.
3. The IMG-10 label is now "Specialist checking AI-generated answers and drafts against approved content". This slot is shared by AI Search Optimization and `/ai/`, so the wording covers both.
4. CSS: `.run-plat--tm` is smaller, at 400 weight. Its color, #A9B6CF on #0A1530, is about 8.3:1. `.ev-platforms` gets spacing and a top rule.
5. The mega-menu Cortex sentence is unchanged, as asked.
6. **Word cap:** the QA word count split on the letter "s" (`/s+/`) instead of whitespace. It now uses `/\s+/`. After the fix, the longest offering pages are 807 and 810 words, so the cap is 850 (`WORD_CAP`). A new check confirms that EventOps lists Cvent, Zoom, Microsoft Teams, ON24 and SpotMe.

## New QA checks (`tests/qa.mjs`)

**Scroll unfold**, on `/` and `/what-we-do/` at 1440 and 1024:
- Scrolling to each step opens 01, 02, 03, 04 in turn.
- The frame stays pinned below the header.
- Clicking 03 scrolls to step 3 and leaves 03 open.

**D1 double-click guard:**
- At 1440 and 1024 in scroll mode.
- With reduced motion (click mode). This also checks that the accordion opens, there is no track, and the page does not move.

**Mobile:** all groups open, with heading titles. Cards are fully visible after scrolling.

**D3:**
- The sticky and drawer CTAs carry `topic` and `src`.
- `/contact/` preselects the topic.

**P1-1:** the consent banner does not obscure the last footer links on focus, at desktop and mobile widths.

**D8:** the sticky CTA is hidden while the banner shows.

**D6:** the mega menu closes after a same-page link.

**D9:** `…/index.html`, `/WHAT-WE-DO/…` and `/Measurement.html` each resolve in a single 301.

**Other:** the header has no "a practice of Indegene" line, and the EventOps platforms are listed.

## Handoffs (files that are not mine)

1. **D11, `pages-evaluate.mjs` `dlCard`:** render the email-gated control as a link, for example `<a class="btn btn--secondary" href="/contact/?topic=other&src=rfp-download-${d.id}" data-download-gate=… data-asset-title=… data-track="download_request" data-asset=…>`. `forms.js` already stops navigation when JS runs, so without JS the link reaches a working form.
2. **D12, `pages-evaluate.mjs` `notFoundPage`:** link the four offer groups (`/what-we-do/#wwd-<group>`, using `offerings(c)` from `layout.mjs`), `/what-we-do/` and `/contact/`.
3. **UX P2-6 (`content/offer.json`):** the panel says "Omnichannel Strategy & Activation" while the navigation says "Strategy & Activation". Pick one name.
4. **UX P2-12 and P2-13 (content):** add a "Related programs" strip to the 5-block offering pages, and make the full stops in H2s consistent.
5. **D4 spec docs:** `03-architecture.md` §2.1 and `02-offer-component-spec.md` §1 can keep `#growth` and `#offer-growth`, since both now work as aliases.
6. **Host config (D9):** the nginx `location =` rules are case-sensitive and do not strip `index.html`. The Node server handles both. If nginx serves production, add equivalent rules.
7. **Owner and QA note:** the QA harness seeds consent with `site.json consentText.version` (2026-10-v2), but pages check `data-consent-version` (2026-10-v1). In the QA's "consented" contexts the banner still shows, which also hides the sticky CTA. This is not changed here; it is the version mismatch noted in `review-qa.md`.
