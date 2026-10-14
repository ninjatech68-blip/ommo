# Sprint 1 log: engineering squad (backend, accessibility, front-end performance)

Date: 13 Oct 2026. Plan: `PLAN-TO-95.md` Sprint 1. Audit sources: 06 P0-1, 05 P0-1, 03 #4, 02 #1 and #6, 01 P0 R1 and R2.

## Test setup
- Every test ran on a throwaway `DATA_DIR`, created empty so the database was a fresh seed. No copy of `local-data/oco.db` was used.
- Isolated builds (`OCO_OUT=s1-before`, `s1-after`, `s1-final`) were served on ports 4461, 4462, 4471, 4481 and 4491.
- QA ran from a scratchpad copy of `tests/qa.mjs` with its artifacts folder redirected. Another squad's QA server was holding `qa-artifacts/data`, so I did not use it.
- The live `:4173` server was never stopped.
- Zero new dependencies. `node --check` passes on every edited file.

## Final gates (current tree)
| Suite | Result |
|---|---|
| `node --test tests/unit.test.mjs tests/unit-wave2.test.mjs tests/security.test.mjs` | **60 pass, 0 fail**, 1 skipped (POSIX-only file modes) |
| `node tests/admin-e2e.mjs` | **88 passed, 0 failed** (8 new partner/resource edit checks) |
| `tests/qa.mjs` on an isolated build of the current tree | **140/140** |
| `tests/offer-scroll-e2e.mjs` (new) | **28 passed, 0 failed** |
| `tools/hero-video-check.mjs` | Pass at all 8 sizes. Video plays on desktop, the pause control shows, and the copy gap is unchanged (107–222 px). On 390×844 there are **no media requests**. |

---

## 1. Partner and resource edit returned HTTP 500 (06 P0-1)
- **Cause.** `admin-partners.mjs` wraps `partnerAccess.setForPartner` / `setForResource` in `repo.tx()`. Those helpers open `BEGIN IMMEDIATE` again, and SQLite fails with "cannot start a transaction within a transaction".
- **Fix (`server/db.mjs`).** `tx` is now re-entrant:
  - the outermost call runs `BEGIN IMMEDIATE`;
  - a nested call runs `SAVEPOINT sp_n` and finishes with `RELEASE`, or with `ROLLBACK TO` + `RELEASE` on error;
  - a failure in an inner call rolls back only that inner work, and the outer caller decides what happens next.

  No route changes were needed.
- **Tests:**
  - Unit: `db: tx is re-entrant`. It covers nested commit, inner rollback only, outer rollback of nested work, the helpers inside a caller's tx, and three levels of nesting.
  - Unit: `admin HTTP: edit partner … edit resource return 303, not 500`. It runs the real handler through these steps:
    1. assign 2 resources plus an expiry;
    2. deactivate and unassign one (sessions are deleted);
    3. edit a resource: retitle, hide, reorder, assign to 2 partners (audited);
    4. submit a validation error, which gives 422 and changes nothing.
  - Admin e2e in the browser (multipart form): edit resource, edit partner (expiry, unassign), the partner sees the new assignments, deactivate, and the partner is signed out. The audit log contains `partner.update` and `partner_resource.update`.
- **Negative control.** With the old `tx` restored, both unit tests fail with "cannot start a transaction within a transaction". The new code was restored afterwards.

## 2. Deleted leads came back from `leads.jsonl` (05 P0-1, 03 #4)
**Fix (`server/lead-store.mjs`, `server/backend.mjs`, `server/admin-leads.mjs`):**
- **Import once.** `importLeadsJsonl` imports `DATA_DIR/leads.jsonl` inside one transaction. It then verifies that every valid reference is in the table. If any is missing, it throws and leaves the file in place.
- **Archive.** After verification it moves `leads.jsonl` and `notifications.jsonl` to `DATA_DIR/backups/leads-imported-<UTC>.jsonl.bak` and `notifications-archived-<UTC>.jsonl.bak`. It never overwrites a file, and the files are owner-only on POSIX. Nothing re-imports from `backups/`.
- **Marker.** The file's SHA-256 goes into the import marker (`settings.leads_jsonl_imports`) and is audited as `leads.archive`. If a file with a known hash comes back (copy, restore or touched mtime), it is archived again and not imported.
- **Legacy marker.** The old wave-2 `size:mtime` marker means "already imported". Such a file is archived without import, and the old marker is then cleared, so a genuinely new file is still imported once.
- **Retention.** `runRetention({ dataDir })` deletes archives once the archive itself, or the newest lead in it, is older than the retention period. Purges are audited in `archivesDeleted`. The start-up job, the daily job and "Run retention now" all pass `dataDir`.

**Test:** unit `leads.jsonl: a deleted lead stays deleted …`. It runs `createBackend` (a real start-up) through these steps:
1. import, then both files leave `DATA_DIR`;
2. delete lead A;
3. touch the archive, restart: A is still deleted;
4. copy the archive back as `leads.jsonl`, restart: A is still deleted, B is untouched, and it was imported exactly once;
5. a new file is imported;
6. retention at +3 days with a 1-day period purges every archive, and the purge is audited;
7. a legacy-marker database archives the file without importing it.

The existing import test was updated: the file now leaves `DATA_DIR`.

**Real `local-data/`:**
- Backed up first with `VACUUM INTO local-data/backups/oco-20261013T132712Z-pre-sprint1.db`, from a read-only connection. Integrity check: ok. 4 leads.
- The live server has since been restarted by the lead, and the new code ran on the real data:
  - `local-data/leads.jsonl` and `notifications.jsonl` are now in `local-data/backups/` (`…20261013T140128Z.jsonl.bak`);
  - the marker says `reimport: true, imported: 0`;
  - the live table still holds **4 leads** (unchanged), and `leads.archive` is audited once.
- No lead was deleted. The archives hold the 4 test records and will be purged by retention after the configured period. Delete them by hand if they should go sooner.

## 3. Focus indicators (02 #1, #6)
- **Public (`components.css`).**
  - The `:focus` rule (specificity 0,1,1) lost to the base rule `.field input:not([type=checkbox]):not([type=radio])` (0,3,1), so the border never changed. The only cue was a ring of `rgba(0,78,157,.25)` at **1.53:1**.
  - The new rule has matching specificity plus `:focus-visible`: a 3 px `var(--focus)` (#004E9D) outline with a 2 px offset, a `#003EA1` border and a 1 px inset (2 px total).
- **Admin (`admin.css`) and partner portal (`partner.css`).** `--focus` changed from `#00C0F3` (**2.13:1** on white, 2.01:1 on #F8F8F8, per the audit) to `#004E9D`. The dark `.log` box keeps a light ring (`#7FDCFF`).
- **Measured after the change** (keyboard Tab, colour read after the border transition):

| Control | Ring vs ground | Border on focus |
|---|---|---|
| `/contact/` name, select, textarea; `/partner-access/` | **8.15:1** | #7A87A1 → #003EA1 (**9.53:1**) |
| `/case-studies/` filter select (on #F8F8F8) | **7.67:1** | → #003EA1 |
| `/admin/login` input and button; `/partner/login` input | **8.15:1** | → #0047AB (8.44:1) |

## 4. LCP: hero poster (01 P0 R1)
- **Template (`pages-home.mjs`, hero only).** `<picture><source media="(min-width: 64em)" srcset="{hashed poster}"><img class="hero__poster" src="{1×1 data GIF}" fetchpriority="high" decoding="async" width="1280" height="720" alt=""></picture>` sits in `.hero__media`, under the video.
  - On mobile the source does not match, so nothing is downloaded. Verified: 0 media requests at 390×844.
  - The unused `data-poster` attribute was removed.
- **Poster (`src/assets/media/hero-poster.webp`).** It is now 1280×720 WebP q50, **66 KB** (was 1920×1080, 154 KB). It was made with the existing ffmpeg, and the original is kept in the scratchpad. The build hashes it as before (`hero-poster.2ae01188ca.webp`).
  - I did not ship AVIF: it would need a `build.mjs` change, which is outside this squad's files.
- **CSS (`components.css`).**
  - The poster is absolutely positioned in the same masked, screen-blended box, with `object-position: 30% 50%` and opacity .95.
  - The video fades in over it on `playing` (the existing 1.6 s fade). The poster then drops out (`:has(.hero__video.is-ready)`) after the fade.
  - Reduced motion has no transition.
- **JS (`ui.js`).** With reduced motion, data saver or 2G/3G, the poster stays as the still. The video is not loaded, and the video `poster` is no longer set, which was a second download.
  - I tried also skipping the video when `downlink < 5` (an audit suggestion) and reverted it. Chrome reports `downlink ≈ 1.5` on a fresh profile even on fast links (measured both headless and headed), so it would have removed the video for most first visits.
- **Evidence: LCP element on home, desktop 1350×940, 4× CPU, cold cache.**

| Run set | Before | After |
|---|---|---|
| Fast 4G (3 runs ×2 sets) | `p.lead` → **`video.hero__video`** (2.7–3.9 s) every run | **`img.hero__poster`**, 466k px, every run. No later video candidate. |
| Slow 4G (3 runs ×2 sets) | **video** in 6/6 runs, up to 10.2 s | poster or `p.lead` at FCP in 4/6. Video at 6.9 / 9.5 s in 2/6 (see note) |
| Reduced motion | video element shows its `poster` attribute (a second request) | poster `<img>` at .95, no video request, pause control hidden |

**Note on Slow 4G.** I investigated with Element Timing and HTML A/B tests (async decode, opacity, mask/blend, `<picture>` vs plain `<img>`, banner, JS blocked, a delayed poster).
- When the poster paints at FCP, Chrome reports it as LCP every time.
- When it paints after FCP, it is usually reported too. Without CPU throttle it was reported 10/10, with a 2 s delayed response.
- Under 4× CPU on this heavily shared machine, Chrome sometimes drops the record. Element Timing still shows the poster painted, and the drop happens in every variant, plain `<img>` included.
- I read this as a lab artifact, not a page defect. Field data after launch should confirm it.

## 5. Forced layout at start-up (01 P0 R2)
**`analytics.js`.** `fit()` no longer reads `offsetHeight` in the DOMContentLoaded handler.
- A `ResizeObserver` on the banner gets its height from `borderBoxSize`, with no layout read.
- It writes `--consent-h` / `scroll-padding-bottom` in the next frame, so first paint uses the CSS defaults (220/240 px).
- The observer also follows resize, zoom and text wrap, replacing the `resize` listener.
- Old browsers measure after the first paint.

**`ui.js` offer panels.**
- `measure()` now does all reads first (header, frame height, track and row widths, track top), then all writes.
- At start-up it no longer runs in the handler. It runs in the frame's existing `ResizeObserver` callback, where layout is already clean. A one-shot `afterLayout` observer is the backup.
- The first scrub uses the track top that `measure()` already read.
- In stack mode (mobile), `armReveal()` and the start-up hash `scrollIntoView` also run after layout.
- The scroll listener, resize, media-query and hashchange paths are unchanged.

**Regression found and fixed during the sprint.** An intermediate version passed the track top to `update()` as a parameter. `requestAnimationFrame(update)` passes a timestamp, so scrolling never moved the panels. That caused the 15 QA failures (offer panels and mega menu) and the owner's report on `:4173`. Fixed with a one-shot `seedTop`.
- New `tests/offer-scroll-e2e.mjs` covers this case.
- It checks `/` and `/what-we-do/` at 1440×900 and 1366×625: at steps 0.1, 1.2, 2.2 and 3.1 the open group is 01, 02, 03 and 04, and the visible widths change.
- It reproduces the owner's failure on the stale `dist/` (`798/81/81/81`, stuck on 01) and passes 28/28 on the current tree.
- The lead's `.offer__pill { pointer-events: none }` rule for open groups was kept (not touched). QA 140/140 includes the card-click checks.

**Evidence: trace.** `Layout` / `UpdateLayoutTree` events whose JS stack is site code, 4× CPU, first visit (banner shown):

| Page | Before (forced by site JS during load) | After |
|---|---|---|
| `/` desktop | 10 (630 ms): `fit` ×2, `measure` ×2 … | **0** |
| `/what-we-do/` desktop | 10 (`measure` 151–278 ms, `fit` up to 386 ms) | **0** |
| `/contact/` desktop | 2 (`fit`, 21–99 ms) | **0** |
| `/case-studies/` desktop | 2 (up to 1,332 ms) | **0** |
| `/`, `/what-we-do/` mobile | 4–5 (`fit` up to 608 ms, `armReveal` up to 198 ms) | **0** |
| `/contact/`, `/case-studies/` mobile | 2–3 | **0** |

**CLS (layout-shift observer, load plus scrolling through the page):**

| | Before | After |
|---|---|---|
| `/` 1440×900 | 0.0159 | 0.0159 |
| `/what-we-do/` 1440×900 | 0.0129 | 0.0185 |
| `/` 1024×768 | 0.0263 | 0.0266 |
| `/what-we-do/` 390×844 | 0 | 0 |

All are ≤ 0.05. In every run the scroll saw all four groups open in turn. Lab load CLS stayed 0–0.01 in every perf run.

**Lab timings (medians of 3, Fast/Slow 4G presets, 4× / 6× CPU).** The machine was shared with other squads' builds and QA, and the same page varied 2–3× between runs. For example, `/contact/` desktop Fast 4G went from 1.48 s to 4.06 s with no change to that page's critical path. The deterministic measures above (LCP element, forced layouts, bytes, CLS) are the evidence. Representative medians:

| Config / page | Before LCP (FCP) | After LCP (FCP) |
|---|---|---|
| Desktop Fast 4G `/` (set 1) | 3.20 s, video (2.44) | 3.19 s, poster (3.19) |
| Desktop Slow 4G `/` (set 1 / set 2) | 9.18 / 5.89 s, video | 6.94 / 5.07 s |
| Mobile Fast 4G `/` | 4.00 s (2.79) | 3.72 s (3.72) |
| Mobile Slow 4G `/` | 6.32 s | 3.64 s |
| Mobile Slow 4G `/contact/` | 5.36 s | 4.08 s |

Re-measure on a quiet machine in Sprint 6, as the plan says.

---

## Handoffs received and done
- **Content squad: retention wording.** "pending Legal" removed. Admin Settings now says "Leads are deleted after this number of days (default 365) … archived lead files follow the same period". `docs/backend/ADMIN.md` now says "Leads are deleted after 365 days (set in Settings)" and documents the jsonl archive.
- **Lead: RFP desk retired.**
  - The `rfp-desk` placeholder owner is removed from `server/crm-adapter.mjs`.
  - Old records with route `rfp-desk` (or `review:rfp-desk`) now go to the practice lead of their offer group.
  - An RFP enquiry from a stale page now routes to `practice:<first scope topic>`, or `practice:general`.
  - The admin form label is now "RFP enquiry (retired form)".
  - Unit tests were updated, with a one-line merge into `tests/unit.test.mjs`. The content squad's no-publicity-flag assertion is untouched.

## Handoffs to other owners
1. **Lead: rebuild the live site.** `dist/` on `:4173` was built from an intermediate `ui.js` (offer scroll stuck on 01). The current tree passes QA 140/140 and offer-scroll 28/28.
2. **QA owner (`tests/qa.mjs`, `package.json`).** Fold `tests/offer-scroll-e2e.mjs` into `qa.mjs`, or add a script for it (`"test:offer": "node tests/offer-scroll-e2e.mjs"`). It takes a build folder argument.
3. **Content/templates (`src/lib/form-schema.mjs`).** The RFP form still says "Send to the RFP desk" and "Anything the RFP desk should know". Remove or reword these if the form stays reachable.
4. **Build (`src/build.mjs`).** Optional AVIF poster with WebP fallback, about 30% smaller. It needs a second hashed media entry.
5. **Sprint 3 (privacy).** `events.jsonl`, `partner_access_log`, audit IPs and sessions are still outside retention (05 1b). DSAR "erase by email" should also purge the jsonl archives.
6. **`docs/backend/WAVE2-LOG.md`.** It is a historical log and still says "file kept". I left it unchanged.

## Files changed
- `server/db.mjs`, `server/lead-store.mjs`, `server/backend.mjs`, `server/admin-leads.mjs`, `server/leads.mjs`, `server/crm-adapter.mjs`
- `server/admin-assets/admin.css`, `server/partner-assets/partner.css`
- `src/assets/css/components.css`, `src/assets/js/analytics.js`, `src/assets/js/ui.js`
- `src/templates/pages-home.mjs` (hero `<div class="hero__media">` only), `src/assets/media/hero-poster.webp`
- `tests/unit.test.mjs`, `tests/unit-wave2.test.mjs`, `tests/admin-e2e.mjs`, `tests/offer-scroll-e2e.mjs` (new)
- `docs/backend/ADMIN.md` (handoff)
