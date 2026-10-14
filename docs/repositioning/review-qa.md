# Repositioning: exploratory and cross-browser QA (final sign-off)

QA lead review, 8 Oct 2026. The build under test is the review build in `dist/`, served live at http://127.0.0.1:4173. The browsers were Chrome (stable) and Edge (stable), both headless via playwright-core.

This review goes beyond `tests/qa.mjs`, which passes 91/91 and was not re-run. The scripts are in `docs/repositioning/review-qa/`:
- `links.mjs`: link crawl
- `oldurls.mjs`: old URLs, parameters and anchors
- `explore.mjs`: main browser suite, with `BROWSER=chrome|msedge` and `ONLY=sweep,offer,video,consent,mobile,forms,live,misc`
- probes: `dbl.mjs`, `consent2.mjs`, `mform.mjs`, `scope.mjs`, `m320.mjs`, `edge-misc.mjs`, `shot.mjs`

**Form sweeps used a separate server.** Bulk form submissions (every topic, every scope, the download gate, triple-submit, offline) ran against a second, throwaway instance of the same `dist/` on port 4191. It used its own data directory in the scratchpad and `LEADS_RATE_MAX=1000`. The live server allows 8 leads per 10 minutes per IP, and every localhost tester shares that budget. That instance has been stopped.

**Two smoke leads were written to the live inbox** (`/__local/leads`), both as `practice:media-planning-operations`:
- IND-261008-C057E7 (Chrome)
- IND-261008-2B7C0D (Edge)

## Verdict

**Not ready to sign off:** 1 major defect (D1) and 2 medium defects (D2, D3). Everything else is low severity. Chrome and Edge behave identically on every flow tested. No defect is specific to one browser.

| Sev | # | Title |
|---|---|---|
| **Major** | D1 | Double-click or fast clicking on an offer group pill sends the visitor to an offering page, sometimes off-site |
| Medium | D2 | RFP phone `pattern` is an invalid regex in Chromium: console error and no client-side phone validation |
| Medium | D3 | Sticky mobile CTA (and drawer CTA) drops `?topic=` and `src=` on offering pages, so mobile leads arrive without routing context |
| Low | D4 | Group deep-link anchors differ from both specs (`#growth` / `#offer-growth` vs built `#wwd-growth`) |
| Low | D5 | Back to the hash-less `/what-we-do/` keeps the last group open |
| Low | D6 | A same-page mega-menu group link leaves the mega panel open over the group it just opened |
| Low | D7 | Download gate: the marketing opt-in stays ticked when the dialog is reopened |
| Low | D8 | Mobile: the sticky CTA shows as a clipped strip under the consent banner |
| Low | D9 | Old-URL edge cases: `…/index.html` takes 2 hops; upper-case legacy URLs return 404 |
| Low | D10 | Old in-page anchors from earlier builds land at the top of the page |
| Low | D11 | No-JS: the compendium download button does nothing (no fallback) |
| Low | D12 | 404 page suggests only 3 of the 8 offerings and no "What we do" index |

---

## Defects

### D1: Double-click or fast clicking on an offer pill navigates away (Major)

**Where:** Chrome and Edge, `/what-we-do/` at all desktop widths (1024, 1280, 1440) and the stacked layout at 390. `/` (home) is affected intermittently on desktop and reliably at 390.

**Steps:**
1. Open `/what-we-do/` at 1440×900. Group 01 is open.
2. Double-click the collapsed pill "02 Omnichannel Strategy & Activation".

**Expected:** Group 02 opens and the visitor stays on `/what-we-do/`.

**Actual:** The browser navigates to `/what-we-do/omnichannel-strategy-orchestration/`. This happened in 12 of 12 open/target combinations at 1440, 1280 and 1024 in both Chrome and Edge (`dbl.mjs`). The first click opens the group. The open panel then occupies the space where the pill was, so the second click lands on the panel's first card link.
- **390px, `/what-we-do/`:** a double-click on header 02 or 03 opened `/how-we-work/#team` or `/ai/`.
- **Off-site, 390px:** a double-click on header 04 went to `https://www.indegene.com/solutions/ai-search-optimization-pharma`. This happened from `/what-we-do/` (with group 02 open) and from home (with groups 01–03 open).
- **Fast single clicks:** 25 quick clicks across the pills on `/what-we-do/` also left the page in about half the runs. Destinations included `/what-we-do/marketing-operations/` and `https://www.indegene.com/solutions/ai-content-operations`.

**Impact:** Many people double-click everything, so this navigation is easy to trigger by accident. Sometimes it goes off-site. It also inflates `solution_tile_click` and outbound-click analytics.

**Suspected files:**
- `src/assets/js/ui.js`, offer panels `open()`
- `src/assets/css/v4-offer.css` (open-state layout at L40 and L61; `offer-in` animation)

**Suggested fix:** While a panel is opening, make it ignore pointer activation. Either set `pointer-events: none` on `.offer__panel` for the duration of `offer-in`, about 400 ms after `open()`, or drop clicks on panel links that arrive within about 400 ms of the open. Keyboard activation should still work.

### D2: RFP phone pattern is invalid in Chrome and Edge (Medium)

**Steps:**
1. Open `/rfp/`.
2. Type `call me` in Phone and press Tab, or submit the form.

**Expected:** An inline error: "Enter a valid phone number…".

**Actual:**
- No inline error appears, and `validity.valid` is `true`.
- The console logs: `Pattern attribute value ^[0-9+()\-. ]{7,30}$ is not a valid regular expression … Invalid regular expression`.

Chromium compiles `pattern` with the `v` flag. In that mode, `(` and `)` inside a character class must be escaped, so the browser ignores the whole pattern. The server still rejects the value, so the visitor sees the error only after a round trip. Data integrity is safe. Seen in both browsers. `tests/qa.mjs` and the page sweep miss it because the error only fires when validity is read (on blur or submit).

**Suspected file:** `src/lib/form-schema.mjs`, `rfp.fields.phone.pattern`. `src/templates/forms.mjs:73` renders it.

**Fix:** Use `^[0-9+\(\)\-. ]{7,30}$`. It is valid with the `u` flag (server) and the `v` flag (browser). Add a unit test that compiles every schema pattern with `new RegExp(p, 'v')`.

### D3: Sticky mobile CTA loses the offering context (Medium)

**Steps:**
1. Open `/what-we-do/lifecycle-optimization/` at 390.
2. Scroll down until the sticky "Talk to our team" bar appears, then tap it.

**Expected:** The same destination as the hero CTA: `/contact/?topic=lifecycle-optimization&src=lifecycle-optimization`. The topic should be preselected and `src` recorded on the lead.

**Actual:** It goes to `/contact/`. No topic is preselected, no `src` is sent, and the lead routes to whatever the visitor picks, or fails validation until they pick one. The same applies on all 8 offerings, `/ai/` and `/eventops/`. The drawer CTA (`drawer_expert`) behaves the same way. On mobile, the sticky bar is the CTA visitors see most.

**Suspected file:** `src/templates/layout.mjs:122`, which hard-codes `href="/contact/"`. Pass the page's CTA href (the same value as the hero) into `layout()`.

### D4: Group anchors do not match the specs (Low)

**Steps:** Open `/what-we-do/#growth` (architecture §2.1) or `/what-we-do/#offer-growth` (component spec §1).

**Expected:** The Growth & Visibility group opens.

**Actual:** Group 01 stays open and the page stays at the top. The build uses `#wwd-<group>` on `/what-we-do/` and `#home-<group>` on `/`. All internal links are consistent with the build. The risk is links that sales or marketing copy from the spec documents.

**Fix:** Either accept the bare group id (`#growth`) and `#offer-<group>` as aliases in `indexFromHash()` (`src/assets/js/ui.js`), or correct both spec documents.

### D5: Back to the hash-less URL does not restore the default group (Low)

**Steps:**
1. Open `/what-we-do/`.
2. Follow an in-page link to `#wwd-growth`, so the hash is pushed.
3. Press Back.

**Expected:** The URL loses its hash and group 01 opens again.

**Actual:** The URL has no hash, but Growth stays open. Back and forward between two group hashes do work.

**Suspected file:** `src/assets/js/ui.js`. The `hashchange` handler ignores an empty hash. It should open the default group, without scrolling.

### D6: Mega menu stays open after a same-page group link (Low)

**Steps:**
1. On `/what-we-do/`, open "What we do" in the mega menu, by click or hover.
2. Click the group title "04 Growth & Visibility".

**Expected:** Growth opens and the mega panel closes.

**Actual:** Growth opens behind the mega panel, which stays visible until the pointer leaves it or the visitor presses Escape. Seen in both browsers.

**Suspected file:** `src/assets/js/nav.js`. Call `closeAll()` on any `click` on an `a[href]` inside a mega panel.

### D7: Download gate keeps the marketing opt-in ticked on reopen (Low)

**Steps:**
1. On `/rfp/`, open the "Case-study compendium" gate.
2. Tick "marketing", then submit.
3. Close the dialog and open the gate again.

**Expected:** The opt-in starts unticked every time it is shown.

**Actual:** The opt-in is still ticked. Privacy and email are also kept.

Routing is otherwise correct:
- Opt-out gives `download:case-study-compendium` with no nurture.
- Opt-in adds `+ nurture`.
- Both return a working signed PDF.

**Suspected file:** `src/assets/js/forms.js`, download-gate click handler. Reset `#dl-marketing`, and preferably the whole form, when the dialog opens.

### D8: Sticky CTA peeks out under the consent banner on mobile (Low)

**Where:** 320×568 and 390×844, first visit, after scrolling past the hero (for example on `/what-we-do/campaign-operations/`).

**Actual:** The banner (z-index 80) covers most of the sticky bar (z-index 40). The bar's lower part shows as a dark strip with clipped text below the banner. It looks broken.

**Suggested fix:** Hide `.sticky-cta` while `html.has-consent-banner` is set. The CSS lives in the `v4-*.css` and `layout.css` files.

### D9: Old-URL edge cases (Low)

- **Two hops:** `/what-we-do/<retired>/index.html` returns 301 to `/what-we-do/<retired>/`, then 301 to the new home. The target is correct; the extra hop costs a little link equity and time.
- **Upper case:** `/WHAT-WE-DO/MEASUREMENT-ANALYTICS/` and `/Measurement.html` return 404. If the legacy host was case-insensitive (the `.html` site), inbound links with different capitalization will break.

**Suspected file:** `server/server.mjs` (`findRedirect`, `index.html` normalization), plus the host redirect config. Normalize case and strip `index.html` before the lookup.

Everything else in the old-URL checks is good:
- All 5 retired service URLs, with and without the trailing slash, return 301 to the right page.
- `?topic=` and `utm_` survive the redirect, and the fragment lands on the section in both Chrome and Edge.
- `/measurement.html`, `/analytics.html`, `/strategy.html` and `/execution.html` go to the new offerings.

### D10: Old in-page anchors land at the top of the page (Low)

These anchors resolve to the page but not to a section:
- `/how-we-work/#wfh-tab-<stage>` and `#wf-tab-field` (lifecycle links from earlier builds)
- `/how-we-work/#capabilities` and `#why`
- `/what-we-do/#map`
- `/#ph-tab-plan`, `#ph-tab-build`, `#ph-tab-run`

None of them are linked internally, and they only existed in pre-launch builds, so the risk is low.

**Optional fix:** Add a small alias map in `ui.js`, for example `wfh-tab-brief` to `stage-01`, and `#map` to `#offer`.

### D11: No-JS has no fallback for gated downloads (Low)

Without JavaScript, the `/rfp/` compendium control is a `<button>` that does nothing. The mobile menu button is also inert, though a `<noscript>` "Skip to site links" link to the footer exists. Without JS, the offer panels show every group and every card at 390 and 1440 on both pages, and the case library shows all 15 cards.

**Suspected file:** the `/rfp/` resource card in `src/templates/pages-evaluate.mjs`. Render a link to a `/downloads/…` request page, or a `<noscript>` note.

### D12: 404 page is thin (Low)

The 404 page suggests only 3 of the 8 offerings and AI, with no link to `/what-we-do/` or `/contact/` in the main content. The header and footer do have them. Most 404s from now on will be mistyped offering URLs, so linking the `/what-we-do/` index would help.

---

## What passed (both browsers unless noted)

**Links**
- The crawl covered 47 pages: the sitemap plus `/insights/`, its posts, `/cookies/`, `/partner-access/`, `/thanks/` and `/404`. All 108 internal references (links, assets, posters, `srcset`) return 200.
- No internal link points to a redirect.
- Every `#fragment`, on the same page or another page, exists.
- Every `/contact/?topic=` value is a real option.
- External links: 15 of 16 returned 200 to HEAD. `resources.indegene.com/…technical-and-organizational-measures.pdf` returns 403 to HEAD but 206 to GET. That is S3/CloudFront behavior, not a defect, and nothing was blocked by the proxy.

**Console and assets**
- 42 pages at 1440, 390 and 320 had no console errors or warnings, no CSP violations, no failed requests and no 4xx.
- No page scrolls horizontally at 320 or 390.
- There are no inline styles, scripts or event handlers, so the CSP holds.

**Offer panels**
- Resizing 1280 → 1023 → 1024 → 1025 → 900 → 390 → 1440 with group 04 open keeps it open and coherent, with all 4 cells visible and no overflow.
- Deep links to the item, panel and button ids work.
- `/#home-growth` lands below the sticky header at 390 and 1440.
- The open group survives leaving the page and pressing Back.
- Without JS, every group is visible.
- No console errors.

**Hero video**
- At 1440, the video loads after page load and plays.
- It pauses offscreen and resumes when back in view.
- The toggle works by mouse, Enter and Space, and stays paused through scrolling.
- At 390 and 1023: no media request and no toggle.
- With reduced motion, only the poster loads. Switching reduced motion on mid-play pauses the video and keeps it paused.
- Shrinking 1440 → 390 keeps it paused through scrolling and visibility changes.

**Consent**
- Before a choice: zero `/api/events` requests, no third-party requests and no cookies, across 2 pages with clicks and scrolling.
- Reject: nothing is sent, and queued events are dropped.
- Accept: the queued `page_view` and `offer_panel_open` are sent once.
- Reopening from the footer moves focus into the banner and returns it to the footer button. Withdrawing consent stops events.
- No query string or email reaches the collector (checked against the collector file).

**Mobile (390 and 320)**
- The drawer reaches all 8 offerings, `/what-we-do/`, `/ai/`, a segment and `/rfp/`, and closes on navigation.
- The drawer has no internal overflow. Escape closes it and focus returns to the menu button.
- The sticky CTA is hidden at the top of the page, appears after the hero, and never covers the last footer link. `/contact/` has no sticky bar by design.

**Forms**
- All 10 contact topics are prefilled from `?topic=` and route to `practice:<topic>`, with `src` carried.
- The 5 legacy topics preselect the new offering, and an unknown topic selects nothing.
- An RFP with all 9 new scopes goes to `rfp-desk` with every scope. Legacy scopes posted to the API map to the new ones, are de-duplicated and are kept in `data.legacy`.
- Error summary and focus work. A name of only spaces is rejected.
- A triple-click on submit creates exactly 1 lead.
- Offline submit shows a recoverable error and keeps the answers.
- Mobile: the form submits at 390 and 320, the success message is in view, inputs are 16px or larger, and there is no overflow.
- The download dialog at 320 scrolls internally and has a working error summary.

**Other**
- The legacy `?service=` filter rewrites the URL to the new value, and an unknown value shows all cases.
- Titles are unique.
- External `_blank` links have `noopener`.

## Release-gate observations (not defects)

- **`dist/` is a review build.** It has `robots: Disallow /`, verify flags shown by default, and `/__review/`. That page reports 37 placeholders and 65 verification flags, so `npm run build:prod` will fail until they are resolved. Sign-off should be repeated on the production build.
- **`/insights/` is `noindex, nofollow` and missing from `sitemap.xml`,** but it is in the utility nav. Architecture §2.1 lists `/insights/` and its posts in the sitemap. Confirm that this is intentional.
- **Two different version strings.** The cookie consent version is `2026-10-v1` (`data-consent-version`), and the privacy wording version is `2026-10-v2` (`content/site.json`). An API client that sends the old privacy version gets "wording has been updated" (422). That is correct behavior, but CRM and integration owners need the current value.
- **The live lead rate limit (8 per 10 minutes per IP) is shared by every localhost tester.** Use an isolated instance (`PORT`, `DATA_DIR`, `LEADS_RATE_MAX`) for bulk form testing.
