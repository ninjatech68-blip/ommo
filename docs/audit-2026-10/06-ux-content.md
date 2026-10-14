# 06 · UX, visual design, motion and content audit (13 Oct 2026)

**Scope.** Public site (44 URLs: sitemap + `/insights/`, `/partner-access/`, `/thanks/`), the admin backend and the partner portal.

**Method.**
- **Public site.** Measured with Playwright and Chrome on a private copy of the server (port 4391, `DATA_DIR` = temporary copy of `local-data/oco.db`, `SITE_DIR` = copy of `dist/`). The content is identical to the live server on 4173. The live server was not touched, apart from one `/healthz` check.
- **Admin flows.** Run with a throwaway admin, `audit@audit.local`. The CLI rejected the brief's `audit@local` as an invalid email.
- **Lab numbers.** All numbers are local lab results. Motion was measured at 4× CPU throttle.
- **Scripts and raw data:** `docs/audit-2026-10/scripts/ux-public.mjs`, `ux-admin.mjs`, `ux-partner-assign.mjs`, `ux-resource-save.mjs`, `ux-fonts.mjs`. Results are in `ux-public-results.json`, `ux-admin-results.json` and `ux-partner-results.json`.
- **Screenshots:** 160 files in `docs/audit-2026-10/shots/ux/`.
  - Each audited page at each viewport: `d1440-*`, `l1366-*` (1366×625, a laptop at 100% zoom) and `m390-*` (390×844 at DPR 2).
  - Scroll sequences: `motion-*`.
  - Admin and partner portal: `admin-*` and `partner-*`.

**Important context.** `dist/` (what 4173 serves) is a **review build**:
- A yellow "DRAFT review build" bar and "Verify" chips are visible on every page.
- `/__review/` reports **42 placeholders and 115 verification flags**.
- `src/build.mjs:3`: a `--production` build fails while any of them remain.

Some findings below are review-build artifacts. They are flagged where that applies.

---

## 1. Scorecard

### 1a. Nielsen's 10 heuristics (public site and admin)

| # | Heuristic | Public | Admin / partner | Evidence |
|---|---|---|---|---|
| 1 | Visibility of system status | **Pass** | **Partial** | **Public:** the current nav item is underlined, breadcrumbs on all inner pages, the form shows "Sending…" (`data-loading-label`).<br>**Admin:** every save gives a flash ("Draft saved. It goes live when you publish.", "Status changed.", "Rolled back. The selected release is live again.") and status pills (published / Draft changes / live / superseded) (`admin-13b`, `admin-31`). Publish disables itself and reads "Publishing…" (`data-busy`).<br>**Gaps:** publish took **25.0 s** and preview **8.3 s** with no progress indicator, and the copy says "Takes about 10 seconds" (`admin-views.mjs:279`). Idle sessions expire after 30 minutes with no warning (see 7). |
| 2 | Match with the real world | **Partial** | **Partial** | **Public:** buyer language in "I want to" pills ("run a congress", "plan and buy HCP media").<br>**But:** "HCP" appears **621 times** across built pages, while "healthcare professional" appears on 1 page. LOE, NPI, NBRx and TRx are never expanded on hub pages.<br>**Admin:** publish blockers and references use code paths: "services[2].proof.also[0] shows figure "9%"…" (`admin-21x`), "Referenced in: ai.layers[0].items[3].proof, lifecycle.stages[8].proof…" (`admin-13b`). |
| 3 | User control and freedom | **Pass** | **Pass** | Esc closes the mega menu (measured). Skip link. Mobile drawer has a close button. Admin: "Discard draft of …", rollback to any of the last 5 releases (task succeeded in 2 actions, 5.3 s), "← All case studies" back links. |
| 4 | Consistency and standards | **Partial** | **Pass** | **Public:** 14–15 distinct font sizes per page, including fractional sizes (14.5008px, 31.84px) (`ux-fonts.mjs`). Headings mix Outfit (H1) and Nunito Sans (H2/H3). "whitespace" (61) vs "white space" (3) in `content/*.json`. 210× "Talk to our team" vs 19× "Talk to the team". The admin labels the same form "Talk to an expert" (`admin-41`).<br>**Admin:** one component kit used consistently throughout. |
| 5 | Error prevention | **Pass** | **Fail** | **Public:** required-field validation, `autocomplete` on name, email and org, a honeypot.<br>**Admin:** see P0-1 (any partner or resource **edit returns HTTP 500**) and P1-1 (clearing a figure's value and label **silently deletes the figure** and shifts the others up). Publish is blocked when figures no longer match their references, which is good, but the user only finds out after saving. |
| 6 | Recognition rather than recall | **Pass** | **Partial** | **Public:** the mega menu shows a description for each offering. The case-study filter offers service, therapy area and stage.<br>**Admin:** the case form is **57 fields over 8,725 px**. Headline figures start at y = 4,578 px, with no in-page section nav. |
| 7 | Flexibility and efficiency | **Pass** | **Partial** | **Public:** "I want to" shortcuts, role tiles, "View all services".<br>**Admin:** search and filters on cases and leads, CSV export. But the sticky "Save draft" bar is the only shortcut, there is no keyboard save, and a POST after the 30-minute idle timeout returns plain text "Session expired. Sign in again." (HTTP 403). **Every unsaved edit is lost.** |
| 8 | Aesthetic and minimalist design | **Partial** | **Pass** | Strong dark heroes and a clear hierarchy (`d1440-home-fold`).<br>**But:** the cookie banner covers **≈25% of a 1366×625 viewport** (`l1366-home-fold`) and sits over the form fold on mobile. Visible "IMG-0x · Photograph to be produced · see docs/IMAGE-SPECS.md" frames on the home and what-we-do panels (`motion-home-02`). A "PLACEHOLDER · CORPORATE COMMUNICATIONS" chip on `/contact/` (`d1440-contact-empty-submit`). |
| 9 | Help users recover from errors | **Pass** | **Partial** | **Public:** a linked error summary ("Please fix the following:"), plus an inline message for each field (`d1440-contact-empty-submit`).<br>**Admin:** a "There is a problem" summary on 422 responses (cases, partners). But the 500 page is a bare "Server error" (`admin-55`, `admin-57`). |
| 10 | Help and documentation | **Pass** | **Pass** | **Public:** "How we report outcomes", sourcing notes on every case.<br>**Admin:** inline help on every field ("Fixed once the case has been published", "shown once" password panel, `admin-52`). |

### 1b. Baymard-style B2B benchmarks

| Criterion | Result | Evidence |
|---|---|---|
| Navigation clarity | **Pass** | 5 top-level items plus a CTA. Mega panels are grouped 01–04 with descriptions (`d1440-home-mega-whatwedo`). Each destination is linked once (`layout.mjs:137`). The mobile drawer mirrors the desktop nav (`m390-home-drawer`). Breadcrumbs on all inner pages. |
| Service pages | **Pass** | Every offering page has: H1, a CTA above the fold at 1440, 1366 and 390 (CTA top 439 / 439 / 396 px), why/how sections, featured proof, FAQs. Grade 8.1–9.9. |
| Case-study pages | **Pass** | Figure strip, then a program-snapshot sidebar (client type, therapy area, stage, channels, services, IP), then context → challenge → approach → impact. Also a source link, measurement note, related programs and a closing CTA (`d1440-case-studies--cardiovascular…-full`). **Gap:** no CTA in the first viewport (first CTA at y = 1,630 px on desktop). |
| Case-study hub | **Pass** | "19 programs, each with a reported result", 3 filters with a live count ("Showing all 19 case studies"), a metric-first card for each case, a methodology block, and a gated compendium. |
| Contact / RFP forms | **Pass / Partial** | **Contact:** 6 required fields, topic chips, a 3-step "what happens next", and alternative routes (RFP desk, careers, privacy).<br>**RFP:** 6 required + 13 optional, which is reasonable for procurement.<br>**Partial:** the submit button sits at y = 1,265 px on desktop and y = 2,451 px on mobile. The RFP page is 9,264 px tall at 1440 and 15,316 px at 390. The RFP right-column measure is only ~26 chars per line (`cpl` in results). On submit, focus lands on the summary `DIV`, which is correct. |
| Trust signals | **Partial** | Trust Center, methodology, "Indegene recognitions and certifications", and an Indegene parent link in the footer (9 mentions).<br>**But:** the header logo says only "Omnichannel Campaign Operations", with no visible "Indegene" in the header on any page (`ux-fonts.mjs`: `indegeneInHeader: false`). The `/trust/` CTA "Request documentation" sits at y = 4,641 px. In the review build, "Verify" chips sit next to headline figures ($100M, >97%). |

### 1c. Buyer journeys (≤3 clicks from home)

| Persona | Path (clicks) | Result |
|---|---|---|
| Brand lead | "Who we serve" ▸ By role ▸ **Brand** (`/who-we-serve/#role-brand`): **2**. A case filtered by therapy area: Case studies ▸ filter: **2** | **Pass** |
| Omnichannel lead | "What we do" ▸ Omnichannel Strategy & Orchestration: **2**. Or the "I want to: find whitespace HCPs" pill: **2** | **Pass** |
| Marketing ops lead | "What we do" ▸ Marketing Operations: **2**. Or role tile `#role-marketing-ops`: **2** | **Pass** |
| Procurement | "Who we serve" ▸ "Planning an RFP?" feature tile: **2**. Then security: RFP ▸ "Visit the Trust Center": **3**. Engagement models are on `/rfp/` (anchor) | **Partial**: the RFP and Trust entry points sit under "Who we serve" (an unexpected parent) and in the footer. Neither is top-level. On mobile they are in the drawer (1 tap after opening) |

### 1d. Visual design, brand fit, motion, mobile

| Criterion | Result | Evidence |
|---|---|---|
| Hierarchy and rhythm | **Pass** | H1 is 64.96px on home and 36px on inner pages (desktop), 38.4 / 30px on mobile. Sections alternate white, mist and dark. |
| Component consistency | **Partial** | Cards, pills, chips and CTA panels are reused. **But:** 14–15 font sizes per page. The H1 renders in Outfit while `tokens.css:33` maps `--font-display` to Nunito Sans, so on one page headings use two families (home: 4 Outfit H, 6 Nunito H). Small-text count below 14px: up to 25 elements (about), 22 (rfp). |
| Density | **Partial** | The home sticky offer panels add ≈2,800 px of scroll (visible as a blank band in the full-page capture `d1440-home-full`). The pages that need it (RFP, trust) are long. |
| indegene.com alignment | **Pass** | Outfit and Nunito Sans self-hosted. `--grad-signature: #00C0F3→#ED0677` (`tokens.css:24`) on headline accents ("run well.", "operation."). Blue pill CTAs. Dark gradient heroes (`--grad-hero`). The parent brand name is absent from the header (see Trust). |
| Motion: hero video | **Pass** | Muted, looped, 18.5 s, with a pause button (`hero__vbtn`). **Reduced-motion: paused with no source loaded** (measured). Gap: no `poster`, so the hero is a flat gradient until the video decodes. |
| Motion: scroll-driven offer panels | **Partial** | Purposeful: one group expands at a time and the others become vertical tabs (`motion-home-02…04`, `motion-what-we-do-*`).<br>**Frame times at 4× CPU:** p50 16.7 ms everywhere. p95 66.8 ms on home and 50.9 ms on /what-we-do/; 14.7% and 10.5% of frames over 33 ms. That is visible jank on mid-range laptops. |
| Motion: How we work drawing | **Pass** | The isometric assembly draws in step with the step chips 01–05 (`motion-how-we-work-02`). p95 66.6 ms and 10.5% of frames over 33 ms at 4× CPU. A static version under reduced motion (`d1440-how-we-work-reduced-motion`). |
| Mobile UX | **Partial** | No page-level horizontal scroll on any of the 16 pages. Primary CTA in the fold on 12 of 16. Full-width 44 px+ buttons. Drawer with grouped accordions.<br>**Gaps:**<ul><li>Elements overflow inside their containers: `about` and `trust` badges (`LI.badge`), the `case-studies` methods table, `rfp` list links.</li><li>Cookie banner over the contact form and case filters (`m390-case-studies-fold`).</li><li>The review bar takes 77 px.</li></ul> |

### 1e. Content quality (Flesch-Kincaid grade, estimated over `<main>` prose)

| Page group | FK grade | Avg words / sentence | Flesch ease | % sentences > 25 words |
|---|---|---|---|---|
| Home | 9.0 | 10.7 | 50 | 0 |
| Offering pages (7) | 8.1–9.9 | 10.2–11.9 | 44–55 | 2–7 |
| EventOps / AI | 8.8 / **11.0** | 9.9 / 9.0 | 50 / 32 | 3 / 2 |
| Industries (5) | 6.9–8.2 | 8.1–11.4 | 51–63 | 0 |
| How we work | 10.2 | 11.1 | 42 | 3 |
| About | **12.4** | 10.2 | **24** | 10 |
| Case studies (19) | 8.3–**12.0** (median ≈10.7) | 9.0–12.4 | 25–57 | 0–9 |
| RFP | 10.0 | 12.4 | 46 | 9 |
| Trust | **12.3** | 13.4 | 31 | 6 |
| Contact / Partner access | 7.4 / 5.2 | 10 / 8 | 60 / 72 | 0 |

**Verdict.**
- Sentence length is excellent everywhere (≤13.4 words).
- The grade is driven by polysyllabic jargon: omnichannel (up to 12 per page), orchestration, HCP, activation, Cortex.
- About, Trust and the oncology / EU / PPI cases are at grade 11–12.4. The target for B2B marketing copy is ≤10.
- CTA clarity: **Pass**. Verb-first and specific: "Discuss a similar challenge", "Send to the RFP desk", "Request a conversation".
- Names are consistent: offering names come from one source (`layout.mjs:115` `offerings()`).

### 1f. Admin and partner portal task success

| Task | Success | Actions | Time (lab) | Notes |
|---|---|---|---|---|
| First sign-in + forced password change | ✔ | 3 | 2.4 s | Weak password rejected with a reason (`admin-02-weak-password-error-run1`) |
| Edit a case figure (label) | ✔ | 4 (nav, search, open, save) | 3.6 s | ✖ Value edits: see P1-1 / P1-2 |
| Preview + publish | ✔ | 3 | 8.3 s preview + 25.0 s publish | Blocked correctly when references broke (`admin-21x`), but the message is in code paths |
| Roll back | ✔ | 2 (arm + confirm) | 5.3 s | Confirm is in-page ("Click again to confirm"). Drafts are reset to the restored release; the page says "No draft changes" (verified in the DB) |
| Triage a lead | ✔ | 3 (open, Mark as contacted, Save notes) | 0.9 s | The current status is only a small "New" pill at the top right, away from the status buttons. The H1 is the reference in small mono type |
| Create a partner | ✔ | 3 | 0.6 s | Password shown once in a highlighted panel (`admin-52`). Empty-submit errors summarized |
| Assign a file to a partner | **✖ (at edit)** | – | – | Works only when ticked during **resource creation**. Saving an existing partner or resource → **HTTP 500** (P0-1) |
| Partner signs in and downloads | Partial | 2 | – | Sign-in and the wrong-password message are clear (`partner-01`). Empty-state copy is good (`partner-02-home`). Download not reached because assignment failed |
| Admin at 390 px | Partial | – | – | `/admin/cases`, `/admin/leads` and `/admin/publish` scroll horizontally. The nav uses about 300 px before content (`admin-60-dashboard-m390`) |

---

## 2. Overall score: **71 / 100**

**Verdict.** The site's information architecture, case-study pages and forms are near best-in-class for B2B. Two things hold the score down:
- **Unfinished content.** 42 placeholders and 115 verify flags make the current build unshippable.
- **A partner-management defect** that blocks every edit.

Sub-scores:

| Area | Score |
|---|---|
| Navigation and journeys | 88 |
| Page templates | 85 |
| Visual consistency | 70 |
| Motion | 72 |
| Content readiness | 45 |
| Content readability | 75 |
| Mobile | 75 |
| Admin / partner portal UX | 62 |

---

## 3. Prioritized gaps

### P0: launch blockers

| ID | Gap | Fix | Effort |
|---|---|---|---|
| **P0-1** | **Editing any existing partner or partner resource returns HTTP 500.** Measured: `POST /admin/partners/:id` and `POST /admin/partner-resources/1` both return 500 "Server error".<br>**Cause:** a nested transaction. `server/admin-partners.mjs:221` and `:289` wrap `repo.partnerAccess.setForPartner` / `setForResource` in `repo.tx()`, and those already open `BEGIN IMMEDIATE` (`server/db.mjs:220–222`, `:470`). Server log: `cannot start a transaction within a transaction`.<br>**Impact:** you cannot deactivate a partner, change an expiry, or assign or unassign resources after creation. That is also a security-operations gap: off-boarding a partner is impossible without deleting them. Unit tests (57 pass) never exercise these routes. | Make `tx` re-entrant (track depth, or use SAVEPOINT), or call the inner statements without `tx` when already inside one. Add route tests for partner and resource edit. | S |
| **P0-2** | **Placeholder content on public pages.** 42 placeholders and 115 verify flags (`/__review/`). Visible "IMG-02 … Photograph to be produced · see docs/IMAGE-SPECS.md" inside the home and what-we-do offer panels. A "PLACEHOLDER · CORPORATE COMMUNICATIONS" contact. "Verify" chips beside headline figures. | Commission the 15 image slots (or remove the frames, as the panels work without them). Clear the verify flags with analytics and legal. Ship only `--production` builds; the guard already exists in `src/build.mjs:3`. | L (content) |

### P1

| ID | Gap | Fix | Effort |
|---|---|---|---|
| P1-1 | **Silent figure deletion.** Clearing a figure's value and label and saving removes it with no confirmation, and the next figure moves into slot 1. Audit log ids 10 and 14 show 35% and then 9% dropped this way. An editor who then edits "Figure 1" changes a different metric, under the old label. | Use an explicit "Remove figure" button with an in-page confirm. Never infer deletion from empty fields; return "Figure 1 needs a value" instead. Show a diff of the figures before saving. | S |
| P1-2 | **Late, code-speak reference errors.** A figure value that is referenced elsewhere can be changed freely. The user only learns at Publish: "services[2].proof.also[0] shows figure "9%"…". "Referenced in:" lists JSON paths. | Warn on the case form when a referenced value changes ("Campaign Operations › Also see tile uses 9%"), with a link. Map paths to page and section names. | M |
| P1-3 | **Session expiry loses work.** 30-minute idle timeout. The 57-field case form posts to a plain-text 403 "Session expired" page. | Warn at 25 minutes and offer to extend. On an expired POST, re-render the form with the submitted values after re-authentication, or keep a localStorage draft. | M |
| P1-4 | **Cookie banner obscures the first viewport.** About 25% of 1366×625, and it sits over the case filters and the contact form on 390. | Make it a slim bottom bar (≤ 96 px desktop, ≤ 140 px mobile), or dock it to the bottom-left with a smaller footprint. | S |
| P1-5 | **Scroll-driven offer panels drop frames** (p95 66.8 ms, 14.7% of frames over 33 ms at 4× CPU), and add ≈2,800 px of scroll to home. | Animate only `transform` and `opacity` (avoid width and height on panels), and throttle with `requestAnimationFrame` or a scroll timeline. Shorten the pinned distance by about 40%. | M |
| P1-6 | **Parent brand not visible in the header**, and the RFP / Trust entry points sit under "Who we serve". | Add "an Indegene practice" to the lockup, or a small Indegene mark. Move "Planning an RFP?" and "Trust Center" into a utility link at the top right, or into the header beside the CTA. | S |
| P1-7 | **Readability at grade 11–12.4** on About, Trust, AI and the oncology / EU / PPI cases. HCP is never expanded. | Expand HCP, LOE, NPI, NBRx and TRx on first use on each page (or with `<abbr>`). Swap "orchestration / activation" for plain verbs in the leads. Target grade ≤10. | M |
| P1-8 | **Publish feedback.** Publishing takes 25 s with only a button label change, and the copy says "about 10 seconds". | Show a progress region with steps (export → build → swap) and elapsed time, in `aria-live`. Fix the time estimate. | S |

### P2

| ID | Gap | Fix | Effort |
|---|---|---|---|
| P2-1 | 14–15 font sizes per page, fractional sizes, mixed heading families | Collapse to a 7-step scale. Assign one family to headings. | M |
| P2-2 | Content inconsistencies: "whitespace" vs "white space"; "Talk to our team" vs "Talk to the team"; the admin form label "Talk to an expert" | Pick one form of each. Add a lint step in the build. | S |
| P2-3 | No CTA in the first viewport on case-study pages (y = 1,630) or Trust (y = 4,641) | Add a compact "Discuss a similar challenge" / "Request documentation" button to the hero | S |
| P2-4 | Contact and RFP submit buttons far down the page; RFP right column only ~26 chars per line | Put the form beside the copy at ≥1200 px. Widen the RFP column. | S |
| P2-5 | Elements overflow their containers on mobile (about and trust badges, case-studies table, rfp links) | `min-width:0`, wrap the badges, put the table in a scroll region with a hint | S |
| P2-6 | Hero video has no `poster` | Add a first-frame poster (AVIF/WebP) | S |
| P2-7 | Lead detail page | Make the H1 "Name, Company", with the reference as secondary. Show the current status beside the status buttons. Rename the raw `src` label. | S |
| P2-8 | Admin at 390 px scrolls horizontally on cases, leads and publish | Put tables in `.table-wrap` (already used on the publish history) or stack them as cards. Collapse the nav into a menu. | S |
| P2-9 | 57-field case form with no section index | A sticky in-page table of contents (Identity, Classification, Story, Figures, Sources, Image, Status) | S |
| P2-10 | Partner resource assignment lists partners alphabetically, with no search | Add a filter box once there are more than 10 partners. Default-tick the partner you arrived from. | S |

---

## 4. Already best-in-class

- **Buyer-role IA.** The four role tiles (`#role-brand`, `#role-omnichannel`, `#role-marketing-ops`, `#role-procurement`) map 1:1 to the target personas, reachable in 2 clicks. The "I want to" task pills in the mega menu are rare on B2B sites.
- **Case-study template.** Figure strip, program snapshot, context → challenge → approach → impact, source link, measurement and period note, filtered hub with a live count, and a "How we report outcomes" methodology. Matches or exceeds Baymard B2B leaders.
- **Forms.** GOV.UK-style linked error summary, an inline error per field, correct `autocomplete`, a honeypot, a "what happens next" in 3 steps, alternative routes, and a privacy notice that sits next to the form.
- **Accessible motion.** Video pause control, reduced motion loads no video source, a static How-we-work drawing, and Esc closes menus.
- **Admin safety.** One-time passwords shown once in a highlighted panel. In-page two-step confirms instead of `window.confirm`. Publish blocked on broken references. A build that fails never goes live. One-click rollback, and the dashboard shows what is live. A field-level diff for every change in the audit log.
- **Copy craft.** Average sentence length is 8–13 words on every page. CTAs are specific and verb-first. Offering names come from one source and appear in the nav, drawer, footer and forms.

---

*Housekeeping:* the private server (port 4391) was stopped and the temporary site copy under `docs/audit-2026-10/.ux-site*` was deleted. The throwaway database stays in the session scratchpad. No product code, content or live data was changed.
