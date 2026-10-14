# Sprint 3: admin UX and accessibility log

Scope: the admin and portal part of Sprint 3 in `PLAN-TO-95.md`. It closes audit 06 P1-1, P1-2, P1-3, P1-8, P2-8, P2-9 and P2-10 (P2-7 is handed off), and audit 02 #3, #4, #5, #7, #8, #9 and #11.

Everything was built with no new npm dependencies, a strict CSP (no inline script or style), Node 24.21.0, throwaway DATA_DIRs only, and no commits.

## What changed

### 1. Figures (06 P1-1, P1-2)
- **Removal is explicit.** Each stored figure has a **Remove figure N** button.
  - With JavaScript, it uses the in-page two-step confirm, and the confirm state is announced.
  - Without JavaScript, the server re-renders the form with a confirm panel ("Yes, remove figure N" or "Keep figure N"), and nothing is saved until you confirm.
  - Other edits on the form are saved in the same submit.
- **Clearing is never a deletion.** If you clear a stored figure's boxes, the row stays in place and validation refuses the save with "Figure 2 needs a value and a label. To take it off the case, use its "Remove figure" button". Later figures keep their slots.
  - `parseCaseForm` maps rows to the stored figure through a non-enumerable `FIG_SRC`, so re-rendering after an error never renumbers figures.
  - It drops only the row named by `fig_remove_confirmed`.
- **Reference notes while editing.** Under each referenced figure, the form shows "**Shown on:** Campaign Operations page: featured proof; Offer card in "Campaign & Event Operations" (menu and What we do), in its title text."
  - If you change the value, a warning appears. It is linked to the field with `aria-describedby` and announced once.
  - The case header lists "This case is also shown on: …".
- **No JSON paths anywhere.** `placeName()` and `figureUsage()` in `case-schema.mjs` map paths such as `services[2].proof.also[0]` to page and section names. They are used in:
  - the case form;
  - the status-change refusal;
  - case warnings;
  - Publish blocking issues (`checkDocs`).
- The Publish draft list uses document labels: "Case studies", "Offering pages", "Site facts".

### 2. Session (06 P1-3, 02 #4 / WCAG 2.2.1)
- **Warning dialog.** A modal `<dialog>` opens 5 minutes before the 30-minute idle sign-out. The timing comes from the read-only `GET /admin/session/status`, so activity in other tabs counts.
  - Focus lands on **Stay signed in** (`POST /admin/session/keepalive`, JSON); the other choice is **Sign out**.
  - The countdown is announced politely, once a minute and then at 30 and 10 seconds.
- **At expiry** the dialog says "You have been signed out". If the page has unsaved edits, it offers **Keep my changes and sign in**.
- **A POST after expiry never returns a plain-text 403.**
  - Forms get an HTML 401 page.
  - The fields are kept in server memory for 30 minutes under a random token in an HttpOnly `oco_resume` cookie. Passwords, the CSRF token, uploads, and login, account and publish routes are never kept.
  - The sign-in page says the changes will come back. After sign-in, the user returns to the same page with `?restore=1`, and `admin.js` refills the form from `GET /admin/restore`: same user, one time only, and audit-logged as `form.restored`.
  - Script callers get JSON 401.
- `ADMIN_IDLE_MS` (10 s to 30 min) shortens the timeout for tests.

### 3. Publish (06 P1-8)
- `publish.mjs` tracks each step (check → export → build → swap; preview: export → build; rollback: restore) with timings, served by `GET /admin/publish/status`.
- The Publish page has a progress region: it takes focus, has a polite live line ("Step 3 of 4: Build the site."), a step list and the elapsed time. `admin.js` polls the status while the POST runs.
- Copy now says "usually under 10 seconds".
- **Success** shows "Published. Release #N is live (it took 4.1 seconds). What changed: Case studies." and takes focus.
- **Failure** gives a plain summary; the build output sits in a collapsed "for a developer" disclosure.
- History shows plain type and status names. Discarding a draft now needs a confirm.

### 4. Case form (06 P2-9, 02 #3, #7, #8)
- **Section index.** A sticky `nav.toc` named "Case study sections" covers Identity, Classification, Story, Figures, Sources and verification, Visual brief, Image and Status. Headings are focus targets.
- **Focus never hidden (2.4.11).**
  - `scroll-padding-bottom: 112px`, plus `scroll-padding-top: 88px` when the index is sticky.
  - A `focusin` fallback scrolls fields out from under either bar.
  - Tested: 60 tab stops, none covered.
- **Unique ids and named regions.**
  - The schema "Image slot" group became "Visual brief" (`g-visual`), so `g-image` is unique.
  - Each figure and each flag row is a named group.
- **Character counters.**
  - They are no longer live regions; each is linked to its field with `aria-describedby`.
  - They announce only when the limit is crossed, in either direction, through one shared `role=status` region.
  - `admin.js` applies this to counters rendered by every module, including admin-leads.
- **Confirm buttons** announce "… Press the button again within 8 seconds to confirm". The wording changed to "Press again to confirm", and the button disarms on blur.
- Pressing Enter in a field submits "Save draft", never "Remove figure", because a hidden default button comes first.

### 5. Reflow, tables, leads, partners (06 P2-8, P2-10, 02 #5, #9, #11)
- **Reflow at 320 and 720 px.**
  - The shell is one column below 760 px.
  - The navigation collapses behind a **Menu** button with `aria-expanded`. Escape closes it and returns focus. Without JavaScript the navigation stays visible.
  - `minmax(min(…,100%),1fr)` on cards and check grids, and `min-width:0` on main.
  - `.table-wrap` is `position:relative`. The visually hidden captions were escaping the scroll clip, which caused 149 px of overflow on Publish.
- **Tables.** `page()` gives every table inside a `.table-wrap` region a visually hidden `<caption>` taken from the region label, and gives empty tables a "Nothing to show yet." row. This covers the leads and settings tables without touching `admin-leads.mjs`.
- **Partners.**
  - A filter box (search, live count, ticked items always shown) appears with JavaScript once there are more than 10 partners or resources.
  - A partner's page has "Add a resource for <name>", which opens `/admin/partner-resources/new?partner=<id>` with that partner ticked.
- **Partner portal.** The sign-in and password error summaries are focusable and `autofocus`ed (the portal has no JavaScript).

## Tests
| Suite (Node 24.21.0) | Result |
|---|---|
| `tests/admin-ux-sprint3.test.mjs` (new, 5 tests) | Pass. Covers: figure parse and validation; place names with no paths (all 19 cases); `checkDocs` wording; progress steps and timings; table captions, unique ids, counters, index; session status, keep-alive, expired POST → 401 HTML, stash, restore once, CSRF never kept. |
| `tests/admin-a11y.mjs` (new, `npm run test:admin-a11y`, added to `scripts/ci.mjs`) | 183 checks. axe (wcag2a/aa/21a/21aa/22aa) on 23 admin pages plus sign-in, the partner sign-in error, the partner home and the password pages at 1440 and 390: **0 violations**, including the open timeout dialog. Structure checks on every page: unique ids, named tables and regions, no JSON paths, no live counters. Reflow at 320 and 720 px on every admin and partner page. Keyboard walkthroughs: case editor (index, tab order, counter, reference warning, clear-refused, remove with announced confirm, no-JavaScript confirm), publish (progress region, steps, elapsed, focused result), leads (status by keyboard), partners (default tick, filter), Menu button. Session: warning dialog, Stay signed in, expiry, keep changes, sign in, restored and saved, expired POST gives HTML. |
| `tests/unit.test.mjs` | Two assertions updated on purpose: an anonymous POST now gives 401 HTML instead of 403 text, and the hidden-case wording is "still shown on" with no paths. |
| `tests/admin-e2e.mjs` | Updated for plain labels: "Case studies" and "Offering pages" instead of storage keys, and the "Site before the first publish" row instead of "baseline". |
| `npm run ci:full` | See "Pipeline" below. |

## Pipeline
`node scripts/ci.mjs --qa` (`npm run ci:full`) on Node 24.21.0 passed every step, with the privacy squad's changes in the tree:

| Step | Result |
|---|---|
| syntax | 93 files |
| unit + security | pass |
| production build | pass |
| restore drill | 16/0 |
| admin e2e | 123/0 |
| **admin a11y** | **183/0** |
| offer-scroll e2e | 28/0 |
| QA (`qa.mjs`) | all pass, including the offer panels on /what-we-do/ |
| SBOM | pass |
| npm audit | 0 vulnerabilities |

The QA offer-panel failure reported earlier did not happen in this run. I changed no public CSS or JS (admin and partner assets only), so the offer scroll slide and the `.offer__item.is-open .offer__pill { pointer-events: none }` rule are untouched.

## Handoffs
- **Privacy squad (`server/admin-leads.mjs`), 06 P2-7, lead detail.** The helpers are ready in `admin-views.mjs`:
  - Replace the `<div class="head"><h1 class="mono">${l.reference}</h1>…` block with `${leadHeading(l, { statusLabel: STATUS_LABELS[l.status], pills: html`…flag/sensitive/hold pills…` })}`. This gives an H1 of "Name, Company" with the reference as secondary text.
  - Add `${leadStatusNow(l, STATUS_LABELS[l.status])}` at the top of the Status section, beside the buttons.
  - Use `LEAD_KEY_LABELS` for raw keys such as `src`.
  - I did not edit that file because it was being changed at the same time.
- **Ops.** Kept form data is held in process memory: one instance, and it is lost on restart, which is acceptable for a 30-minute convenience.
