# 06 · UX, visual design, motion and content: re-audit (15 Oct 2026)

**Score: 71 → 88 / 100 (+17).**

**Verdict.** The two blockers from the first audit are gone:
- The production build ships with 0 placeholders and 0 verification flags.
- Every partner and resource edit now works.

All eight admin and partner tasks now succeed end to end on a fresh install, including two-step enrolment. The score is held below 92 by a few visible items:
- The parent brand is still not in the header.
- Inner-page heroes are now text only, with an empty right half.
- The offer panels still drop frames and leave a long scroll band.
- There are small admin polish defects.

## Method

**Build and server**
- Code at commit `bf431c0`.
- **Production build:** `OCO_OUT=reaudit-ux node src/build.mjs --production` with a fresh, empty `DATA_DIR`. Result: "Built 45 pages … 0 placeholders, 0 verification flags".
- **Private server:** port 4396, `SITE_DIR=.out-reaudit-ux`, a **fresh `DATA_DIR`** (no copy of `local-data/oco.db`), `ADMIN_MFA_REQUIRED=1` (the production default), `INSECURE_DEV_COOKIES=1` for plain http.
- **Throwaway admin:** `reaudit-ux@audit.local`, created with `admin-cli create-admin`.
- **The only lead** was a test lead (`reaudit.tester@example.com`) that I submitted through the public `/contact/` form, through the real proof-of-work check.
- The live server on :4173 was only health-checked.

**Scripts** (all in `docs/reaudit-2026-10/scripts/`)
- `ux-public.mjs`: the first audit's script, with a type census and Indegene mentions added. Results in `ux-public-results.json`.
- `ux-admin.mjs`: results in `ux-admin-results.json`.
- `ux-consent.mjs`
- `ux-publish-progress.mjs`

**Screenshots:** `docs/reaudit-2026-10/shots/ux/`, using the same names as the first audit (`d1440-*`, `l1366-*`, `m390-*`, `motion-*`, `admin-*`, `partner-*`).

**Lab caveat.** Lab numbers are local. Motion was measured at 4× CPU throttle. Several other re-audit squads were building and testing on the same machine at the same time, so timings (especially publish) are inflated and noisy.

**Clean-up**
- Server stopped.
- `.out-reaudit-ux*` and both temporary data folders deleted.
- I also deleted a stale scratchpad folder from the first audit (`ux-data`). It held a copy of the real database.

**Owner decisions applied.** These are not counted as gaps:
- no Indegene inputs;
- no people or documents (and therefore no RFP form, RFP desk or Trust documents);
- case approvals waived;
- Nunito Sans headings;
- the hero statement;
- at most 2–3 indegene.com links per page. Measured: 2 on most pages, 3–4 on case pages, where the extra links are the "Source: Indegene case study" links.

---

## 1. Scorecard

### 1a. Nielsen's 10 heuristics

| # | Heuristic | Public (was → now) | Admin / partner (was → now) | Evidence |
|---|---|---|---|---|
| 1 | Visibility of system status | Pass → **Pass** | Partial → **Pass** | **Publish progress region (`admin-views.mjs:375`).** It shows steps, elapsed time and a polite live line. While a build runs, the page polls `/admin/publish/status` about every 0.7 s (124 polls in the server log).<br>**Result messages:** "Preview built in 15.5 seconds…" and "Published. Release #2 is live (it took 30.7 seconds)… What changed: Case studies." (`admin-23-published`). The result takes focus.<br>**Lead detail:** "Current status: New" now sits beside the status buttons.<br>**Remaining:** the copy still says "usually under 10 seconds" (`admin-views.mjs:390–396`, and admin.js says "usually takes under 10 seconds"). Here it took 15.5 s for a preview and 30.7 s for a publish on a loaded machine (the first audit measured 8.3 s and 25.0 s). |
| 2 | Match with the real world | Partial → **Pass** | Partial → **Pass** | **HCP** is expanded to "healthcare professional (HCP)" on first use in running text on every page checked (home, /ai/, offering and case pages).<br>**No JSON paths in the admin.** Figure notes read "Shown on: Home page: featured programs; Site menu: featured programs."<br>**Minor:** on offering heroes the lede uses "HCP" one block before the expansion (`d1440-what-we-do--campaign-operations-fold`). |
| 3 | User control and freedom | Pass → **Pass** | Pass → **Pass** | Figure removal is explicit: there is a "Remove figure N" button with a confirm. Discarding a draft asks for confirmation. Rollback is armed, then confirmed ("Press again to confirm"), and takes 2 actions. Partners can be deactivated (verified: the partner's sign-in is then refused). |
| 4 | Consistency and standards | Partial → **Pass** | Pass → **Partial** | **Public:** one 7-step type scale, **5–7 distinct sizes per page** (was 14–15). Headings in main content use Nunito Sans (owner decision). The H1 stays Outfit 300. "white space" and "Talk to the team" are gone (lint). The remaining mix is the footer H2s in Outfit (3 per page).<br>**Admin:**<ul><li>The leads list and detail still label the form "Talk to an expert" (`src/lib/form-schema.mjs:71`).</li><li>The audit log labels a partner-resource title change "Headline (H1)", because `admin-views.mjs:423` uses the case-study `fieldLabel` for every entity type.</li><li>The **Menu button shows at 1440 px**, where it does nothing: `.btn` (`admin.css:53`) overrides `.menu-btn{display:none}` (`admin.css:36`).</li></ul> |
| 5 | Error prevention | Pass → **Pass** | Fail → **Pass** | **Clearing a figure** no longer deletes it. Saving is refused with "Figure 1 needs a value and a label. To take it off the case, use its "Remove figure" button." The figure slots do not shift (figure 2 still holds 9%).<br>**Changing a referenced figure** shows a live warning: "You changed this value from "35%". Those places still show "35%" until you choose this case's figures again on the Featured cases page." (`admin-11c-ref-warning`).<br>**Partner and resource edits:** 0 errors in 4 saves. |
| 6 | Recognition rather than recall | Pass → **Pass** | Partial → **Pass** | The case form is still long (59 fields, 9,215 px; figures at y = 4,563 px). It now has a sticky "Case study sections" index (Identity … Status) that jumps to Figures in one click (`admin-11b-toc-figures`). The case header lists everywhere the case is shown. |
| 7 | Flexibility and efficiency | Pass → **Pass** | Partial → **Pass** | **Expired session:** a POST now returns a 401 HTML "Signed out" page (was a plain-text 403), and the fields are kept for restore after sign-in. There is a warning dialog 5 minutes before the timeout (Sprint 3; not re-timed here).<br>**Partners:** "Add a resource for Reaudit Partner" opens with that partner pre-ticked. |
| 8 | Aesthetic and minimalist design | Partial → **Partial** | Pass → **Pass** | **Fixed:** the cookie bar is now **69 px (8% of 1440×900, 11% of 1366×625)** and **122 px (14%) at 390** (was ≈25%). No placeholder frames or chips.<br>**New gap:** the image columns were removed, so offering, case, AI and EventOps heroes are now text only, with an **empty right ~45%** at 1366–1440 (`l1366-case-studies--cardiovascular…-fold`, `d1440-what-we-do--campaign-operations-fold`).<br>**Still there:** the home page has a long blank band from the pinned offer panels (`d1440-home-full`). |
| 9 | Help users recover from errors | Pass → **Pass** | Partial → **Pass** | **Public:** the linked "Please fix the following:" summary and inline messages work as before (`d1440-contact-empty-submit`).<br>**Admin:** "There is a problem" summaries take focus on the password, two-step, case and partner forms. The wrong two-step code message is "That code is not correct. Check the time on your phone and type the newest code." No 500 page was reached. |
| 10 | Help and documentation | Pass → **Pass** | Pass → **Pass** | Inline help on every field. Two-step setup is in 3 numbered steps. Recovery codes are "not shown again". The one-time partner password panel says to send it "through a separate channel". |

### 1b. Baymard-style B2B benchmarks

| Criterion | Was → Now | Evidence |
|---|---|---|
| Navigation clarity | Pass → **Pass** | 5 top-level items plus the CTA. Esc closes the mega menu. The drawer mirrors the desktop nav. Breadcrumbs on all inner pages. |
| Service pages | Pass → **Pass** | CTA above the fold at 1440, 1366 and 390 on all 8 offering pages (CTA top 356–452 px desktop, 331–503 px mobile). There are now "Industries we run this for" back-links. Grade 7.5–9.0. |
| Case-study pages | Pass → **Pass** | **Gap closed:** "Discuss a similar challenge" is now in the hero. CTA top is 397–479 px at 1366, inside the fold (was y = 1,630 px). The snapshot adds Industries and a Published date. |
| Case-study hub | Pass → **Pass** | Unchanged and strong. The first CTA is at 640 px at 1366×625, just below the fold. The filter is the primary action there, so this is not counted as a gap. |
| Contact / RFP forms | Pass/Partial → **Pass** | **Contact:**<ul><li>The form now sits beside the copy at 1440 (`d1440-contact-empty-submit`).</li><li>End to end: submitted with the self-hosted proof of work. The in-place success panel shows "Thank you. We have your request." and the reference `IND-261015-E7BE00` (`public-contact-submitted`). It took 11.7 s, including a deliberate 6 s wait.</li><li>The submit button is still at y = 1,241 px on desktop and 2,373 px on mobile, but it follows a short, well-labelled form.</li></ul>**RFP:** the RFP form was removed by owner decision; RFP routes to `/contact/?src=rfp`. Its right column is still ~26 characters per line (`cpl` 26 at 1440, 21 at 390). |
| Trust signals | Partial → **Partial** | **Added:** a Trust hero CTA ("Ask a security or compliance question", top 397 px). Indegene ratings appear as plain text on /trust/ and /about/. The footer reads "A practice of Indegene".<br>**Still missing:** "Indegene" is in the header on **0 of 44 pages** (the logo alt is "Omnichannel Campaign Operations"). No parent mention is visible in the first viewport of home, contact or the case hub at 1440 or 390 (`ux-consent.mjs`). |

### 1c. Buyer journeys (≤3 clicks from home)

| Persona | Path | Was → Now |
|---|---|---|
| Brand lead | Who we serve ▸ Brand (2). Or Case studies ▸ filter (2) | Pass → **Pass** |
| Omnichannel lead | What we do ▸ Omnichannel Strategy & Orchestration (2) | Pass → **Pass** |
| Marketing ops lead | What we do ▸ Marketing Operations (2) | Pass → **Pass** |
| Procurement | What we do ▸ "Evaluating us: Planning an RFP? · Trust Center" in the mega footer (**2**). Also under Who we serve and in the drawer | Partial → **Pass** |

### 1d. Visual design, brand fit, motion, mobile

| Criterion | Was → Now | Evidence |
|---|---|---|
| Hierarchy and rhythm | Pass → **Pass** | Same structure, with a lighter type scale (H1 36 px on inner pages, display 62.5 px on home). |
| Component consistency | Partial → **Pass** | **5–7 font sizes per page**, exactly 7 site-wide (was 14–15 per page).<br>One heading family in content (Nunito Sans H2/H3), with Outfit for the H1 and the hero.<br>Residual: the footer H2s are Outfit. |
| Density | Partial → **Partial** | The home page is 9,471 px at 1440, and the pinned offer track still leaves a long blank band in the full-page capture. Inner heroes are text only, with half the width empty. |
| indegene.com alignment | Pass → **Pass** | Nunito Sans headings (matching indegene.com, owner decision), the signature gradient, blue pill CTAs, dark heroes. The header brand gap is covered under Trust. |
| Motion: hero video | Pass → **Pass** | Muted, looped, 18.5 s, with a pause button. Under reduced motion it is paused with no source loaded.<br>A `<picture>` poster image now covers desktop before the video plays (Sprint 1). The `<video>` itself has no `poster` attribute, which is fine because the picture does that job. |
| Motion: offer panels | Partial → **Partial** | At 4× CPU: **p95 50.0 ms on home** (was 66.8 ms) and 9.2% of frames over 33 ms (was 14.7%). /what-we-do/ is p95 50.1 ms with 11.3% of frames over 33 ms (was 50.9 / 10.5).<br>Better, but still above the 33 ms target. The machine was loaded during the run. |
| Motion: How we work drawing | Pass → **Pass** | p95 50.4 ms, 10.8% of frames over 33 ms. A static version under reduced motion. |
| Mobile UX | Partial → **Pass** | No page-level horizontal scroll on 16 pages at 390. Primary CTA in the fold on 14 of 16 pages (the exceptions are contact and the case hub). Cookie bar 122 px.<br>The badges and the methods table sit in labelled scroll regions with a scroll-shadow hint.<br>Residual: on /rfp/ the list links (`LI > A`) extend past their column at 390. |

### 1e. Content quality (FK grade over `<main>` prose, same method as before)

| Page group | FK grade, was → now | Words per sentence | Flesch ease | % sentences > 25 words |
|---|---|---|---|---|
| Home | 9.0 → **8.3** | 10.9 | 55 | 3 |
| Offering pages (8) | 8.1–9.9 → **7.5–9.0** | 9.7–11.9 | 52–59 | 0–11 |
| EventOps / AI | 8.8 / 11.0 → **8.4 / 10.6** | 9.3 / 8.6 | 52 / 34 | 2 / 0 |
| Industries (4 + hub) | 6.9–8.2 → **7.7–8.5** (now 500+ words each) | 8.2–12.3 | 52–62 | 0–3 |
| How we work | 10.2 → **9.3** | 10.3 | 46 | 0 |
| About | 12.4 → **9.7** | 8.3 | 40 | 2 |
| Case studies (19) | 8.3–12.0 → **8.1–9.9** | 8.0–11.6 | 40–57 | 0–6 |
| RFP | 10.0 → **9.5** | 12.1 | 49 | 7 |
| Trust | 12.3 → **8.8** | 10.9 | 51 | 0 |
| Contact / Partner access | 7.4 / 5.2 → **7.7 / 5.2** | 12 / 8 | 61 / 72 | 0 |
| Cookies (new in scope) | **8.2** | 13.8 | 61 | **18** |

**Verdict: Pass.**
- 43 of 44 pages are at grade 10 or below. The exception is /ai/ at 10.6, driven by the agent and platform vocabulary.
- HCP, NBRx, TRx, NPI and LOE are expanded on first use.
- The terminology lint enforces one form of each term.
- CTAs remain verb-first and specific.

**Content readiness: Fail → Pass.** The production gate passes with 0 placeholders and 0 flags. No placeholder chips or IMG frames appear on any page.

### 1f. Admin and partner portal task success

Fresh install, production two-step default, throwaway admin. Times are lab wall-clock on a loaded machine. Full log: `ux-admin-results.json`.

| Task | Was | Now | Actions | Time | Notes |
|---|---|---|---|---|---|
| First sign-in, password change and **two-step enrolment** (new) | ✔ (3 actions) | **✔** | 7 (incl. one weak-password and one wrong-code error path) | 15.9 s | **Weak password:** "Use at least 12 characters." **Wrong code:** a clear message that takes focus. Recovery codes are shown once (`admin-03…05`).<br>**Gap:** setup gives only a text key and an `otpauth://` link, **no QR code** (`admin-04-mfa-setup`). Most admins expect to scan one. |
| Edit a case figure | ✔ (label only) | **✔** | 5 (nav, search, open, blank-save error path, save) | 9.9 s | **Clearing a figure** is refused, and the slot is kept.<br>**Changing a referenced value** gives a plain-language warning with a link.<br>The section index works. "Draft saved. It goes live when you publish." |
| Preview + publish | ✔, 8.3 s + 25.0 s | **✔** | 4 | 17.4 s preview, 51.1 s publish (server-reported 15.5 s / 30.7 s) | **Progress:** the progress region polls the build steps.<br>**Success message:** names the release and what changed.<br>**Checked:** the live site carried the edit. The time copy is still wrong (see heuristic 1). |
| Roll back | ✔, 2 actions | **✔** | 2 (arm, then confirm) | 15.4 s | "Roll back to #2" → "Press again to confirm" → "Rolled back. Release #2 is live again. Drafts with unsaved changes were kept." The live site matched the restored release. |
| Triage a lead | ✔, 3 actions | **✔** | 4 (nav, open, Mark as contacted, Save notes) | 3.4 s | **H1 is now "Reaudit Tester, Example Pharma (test)"**, with the reference as secondary text. "Current status" sits beside the buttons. No raw keys such as `src`.<br>**Residual:** the form label is "Talk to an expert", and a duplicate "New" pill sits at the top right. |
| Create a partner | ✔ | **✔** | 4 (incl. empty-submit error path) | 2.8 s | The password is shown once in a highlighted panel, with channel advice. |
| **Edit a partner** (was HTTP 500) | ✖ | **✔** | 3 | 1.2 s | Expiry set to 2027-12-31: "Partner saved." |
| **Create and edit a resource; assign it from the partner page** (was HTTP 500) | ✖ at edit | **✔** | 5 | 3.0 s | "Add a resource for Reaudit Partner" pre-ticks the partner. The resource edit saved. Ticking the resource on the partner page saved. |
| Partner signs in, sets a password and downloads | Partial | **✔** | 3 | 3.2 s | **Sign-in:** the forced password change appears at first sign-in.<br>**Home page:** "Signed in as Reaudit Partner, Reaudit Org · access until 2027-12-31". `reaudit.pdf` downloaded. No horizontal scroll at 390. |
| **Off-board a partner** (new) | ✖ (impossible) | **✔** | 2 | 2.0 s | Untick Active and save. The partner's next sign-in is refused with "Sign-in failed. Check your username and password… If your access has expired, contact your Indegene representative." The message is generic, which is acceptable for security. |
| Admin at 390 px | Partial | **✔** | – | – | No horizontal scroll on the dashboard, cases, leads, publish or the case editor. Navigation is behind **Menu**, so the content starts at y = 134 px (`admin-60…65`). |

---

## 2. Overall score: **88 / 100** (was 71, +17)

| Sub-area | Was | Now | Δ | Why not higher |
|---|---|---|---|---|
| Navigation and journeys | 88 | **93** | +5 | RFP and Trust are reachable in 2 clicks but not top-level. This is acceptable. |
| Page templates | 85 | **91** | +6 | Inner heroes are now text only with an empty half. The RFP column is ~26 characters per line. |
| Visual consistency | 70 | **86** | +16 | Footer H2s in Outfit. Admin Menu button shows on desktop. |
| Motion | 72 | **79** | +7 | Offer panels: p95 50 ms and 9–11% of frames over 33 ms at 4× CPU. The pinned band on home is still long. |
| Content readiness | 45 | **96** | +51 | Admin still offers "Visual brief" and verify-note fields that show nothing on the site. |
| Content readability | 75 | **91** | +16 | /ai/ is at grade 10.6. "Talk to an expert" remains in the admin. HCP is used in a hero before its expansion. |
| Mobile | 75 | **87** | +12 | Contact submit at y = 2,373 px. RFP links overflow their column. |
| Admin / partner portal UX | 62 | **90** | +28 | Publish time copy, no QR code, the Menu button bug, the audit-log field label, the duplicate status pill. |
| **Mean** | **71** | **88** | **+17** | |

---

## 3. Status of the original gaps

| ID | Original gap | Status | Evidence |
|---|---|---|---|
| P0-1 | Partner and resource edit returned HTTP 500 | **Closed** | 4 edits saved, plus off-boarding (§1f) |
| P0-2 | Placeholder content | **Closed** | Production gate passes 0/0. No frames, chips or "Verify" markers |
| P1-1 | Silent figure deletion | **Closed** | A blank save is refused and the slot is kept. Removal is an explicit button with a confirm |
| P1-2 | Late, code-speak reference errors | **Closed** | Live warning on the form. Plain page and section names everywhere |
| P1-3 | Session expiry loses work | **Closed** | 401 HTML page plus restore. Warning dialog (Sprint 3 tests, not re-timed) |
| P1-4 | Cookie banner covers 25% | **Closed** | 69 px desktop (8–11%), 122 px on mobile (14%) |
| P1-5 | Offer panels drop frames, long scroll | **Partial** | p95 66.8 → 50.0 ms. The scroll length was not shortened |
| P1-6 | Parent brand not in header; RFP/Trust entry points | **Partial** | The RFP and Trust path is fixed. "Indegene" is still absent from the header |
| P1-7 | Readability grade 11–12.4; HCP not expanded | **Closed** | All pages ≤ 10 except /ai/ (10.6). Abbreviations expanded |
| P1-8 | Publish feedback | **Mostly closed** | Progress region and result message are in place. The time estimate is still wrong |
| P2-1 | Font sizes and families | **Closed** | 5–7 sizes per page. Heading family set by owner decision |
| P2-2 | Terminology | **Mostly closed** | Public site is clean and linted. The admin still says "Talk to an expert" |
| P2-3 | No first-screen CTA on cases and Trust | **Closed** | Hero CTAs in the fold |
| P2-4 | Contact/RFP submit far down; RFP ~26 characters per line | **Partial** | Contact form is beside the copy. The RFP column is unchanged |
| P2-5 | Mobile overflow | **Mostly closed** | Labelled scroll regions with hints. The RFP links still overflow |
| P2-6 | No hero poster | **Closed** | Desktop `<picture>` poster |
| P2-7 | Lead detail page | **Closed** | Name, Company as the H1; current status beside the buttons; no raw keys |
| P2-8 | Admin at 390 px | **Closed** | No horizontal scroll; Menu button |
| P2-9 | 57-field case form with no index | **Closed** | Sticky section index |
| P2-10 | Partner assignment with no filter or default | **Closed** | Filter box (more than 10 items); pre-ticked partner |

## 4. Remaining gaps, prioritized

No P0 gaps remain.

### P1

| ID | Gap | Fix | Effort |
|---|---|---|---|
| R-P1-1 | **Parent brand is not visible in the header or the first viewport.** 0 of 44 pages; the logo alt is "Omnichannel Campaign Operations". | Add "an Indegene practice" as a text line under the logotype, or beside it at ≥1024 px, using the existing name only. This needs no Indegene input and no extra link. Put the same words in the logo `alt`. | S |
| R-P1-2 | **Offer panels.** p95 50 ms and 9–11% of frames over 33 ms at 4× CPU on home and /what-we-do/. The pinned track still adds a long blank band on home. | Shorten the pinned scroll distance by about 40%, or replace the pin with a CSS `position: sticky` frame (the same recommendation as the Sprint 4 perf log). Then re-measure on an idle machine. Target: p95 ≤ 33 ms. | M |

### P2

| ID | Gap | Fix | Effort |
|---|---|---|---|
| R-P2-1 | Text-only inner heroes leave the right ~45% empty at 1366–1440 (offerings, cases, /ai/, /eventops/) | Reuse assets the site already has: the offering's line drawing or icon tile, or the case's headline figure as a large stat. Or narrow the hero to a single column with a shorter height. | M |
| R-P2-2 | Publish and preview copy says "usually under 10 seconds"; measured 15.5–30.7 s here (8.3–25 s in the first audit) | Say "usually under a minute", or give the median of recent releases ("last publish took 31 s") | S |
| R-P2-3 | Admin Menu button visible on desktop, where it does nothing | `.top .menu-btn{display:none}`, or move the `.menu-btn` rule after `.btn` (`admin.css:36` vs `:53`) | S |
| R-P2-4 | Two-step setup has no QR code | Render the `otpauth://` URI as an inline SVG QR code (server-side, no dependency needed for a small encoder), and keep the text key | M |
| R-P2-5 | Admin labels: "Talk to an expert" (`form-schema.mjs:71`); audit log shows "Headline (H1)" for partner-resource titles (`admin-views.mjs:423`) | Rename the form title to "Talk to our team". Pick a label map by `entity_type` in the audit summary. | S |
| R-P2-6 | Case form still offers "Visual brief" and verify-note fields that render nothing on a production site | Hide the empty groups, or mark them "Not shown on the site". Drop the photo-slot pickers (dedup handoff). | S |
| R-P2-7 | RFP right column ~26 characters per line; list links overflow at 390 | Widen that column (min 45 characters), and `overflow-wrap:anywhere` on the links | S |
| R-P2-8 | "HCP" appears in offering heroes before its expansion | Run `expandAbbreviations` from the hero lede, or spell it out in the leads | S |
| R-P2-9 | Lead detail shows the status twice ("New" pill at the top right plus "Current status") | Drop the top-right pill, or move it beside the H1 | S |
| R-P2-10 | Footer H2s in Outfit while content H2s are Nunito Sans | Set `.footer h2` to `var(--font-display)` | S |

## 5. Already best-in-class

- **Admin safety and recovery, now complete.** Mandatory two-step with recovery codes. Explicit figure removal with confirms. Plain-language reference warnings while editing. A publish that never goes live on failure, with progress and a named result. Two-step rollback. Session warning, plus form restore after expiry. Partner off-boarding in 2 actions.
- **Buyer-role IA and journeys.** All four personas reach their destination in 2 clicks. The procurement route now sits in the "What we do" mega footer.
- **Case-study template.** First-screen CTA, figure strip, snapshot (industries, published date, program years only where the case states them), source link, and a methodology page. All 19 cases are at grade ≤ 9.9.
- **Forms.** GOV.UK-style error summary, self-hosted bot check that is invisible to the user, an in-place success panel with a reference, and "what happens next" in 3 steps.
- **Copy and type system.** 8–14 words per sentence everywhere. Abbreviations expanded automatically. The terminology lint is in QA. One 7-step type scale.
- **Consent bar.** A slim bottom bar with equal-weight Reject and Accept and no layout shift. Static at short heights, so it never hides focus.
