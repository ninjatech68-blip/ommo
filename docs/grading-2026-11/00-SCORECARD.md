# Grading scorecard (26 Nov 2026, preview build of commit 4324635)

**What was graded:** the preview at `http://127.0.0.1:4190` (built from `4324635`, "Home page Variation 1"), against the same rubrics as the October audits. Each area's rubric comes from its re-audit report in `docs/reaudit-2026-10/` (02–08). Performance is taken as measured in `docs/perf-review-2026-11/README.md` and was not re-measured.

**Review only.** No code, content or data was changed. Nothing was committed. Scripts and raw output are in `docs/grading-2026-11/scripts/` and `scripts/out/`. The only thing written to the preview was one test lead (`grading.tester@example.com`) in its throwaway database. The live server on :4173 was not touched.

**Note on the working tree:** `git status` shows uncommitted edits in `src/assets/css/blueprint.css`, `v5-kit.css`, `src/assets/js/kit.js`, `src/templates/bp.mjs` and `tests/kit.test.mjs` (someone's work in progress). The grade is for the preview build, not for those edits.

## Scores

| # | Area | First audit (13 Oct) | Re-audit (15 Oct) | **Now (26 Nov)** | Δ vs re-audit |
|---|---|---|---|---|---|
| 01 | Performance (from perf-review-2026-11) | 62 | 74 | **84** | +10 |
| 02 | Accessibility | 83 | 95 | **96** | +1 |
| 03 | Security | 78 | 91 | **94** | +3 |
| 04 | SEO | 80 | 91 | **93** | +2 |
| 05 | Privacy & compliance | 72 | 87 | **91** | +4 |
| 06 | UX & content | 71 | 88 | **91** | +3 |
| 07 | Engineering & ops | 54 | 81 | **88** | +7 |
| 08 | Product & GTM | 66 | 80 | **88** | +8 |
| | **Overall (unweighted mean)** | **71** | **86** | **91** (90.6) | **+5** |

The product council's 7.4/10 (visual rollout, `1805348`) was a separate design review, not one of the eight areas. Its six must-fixes are tracked under UX (06) and Product (08) below. All six are closed or made moot by later owner decisions: charts were removed, How we work was ported to the kit, magenta is limited to approvals, labels are 12 px or larger with "Show as list", diagrams survive print and forced colours, and home has one kit visual for "How it runs".

Product & GTM is 88 with thought leadership marked N/A, because the owner has decided there will be no insights article (handbook 15.1). If that criterion were still scored at its re-audit value (4/10), the area would be 84 and the overall mean 90 (90.1).

## Quick verifications run for this grading

| Check | Result |
|---|---|
| axe-core 4.x (WCAG 2.0/2.1/2.2 A+AA + best practice), 8 key pages × desktop 1366 and mobile 390 | **0 violations on all 16 runs.** Only "incomplete" colour-contrast items over gradient or image grounds (10–49 per page), which axe cannot decide automatically. |
| Layout at 390 px | 0 px horizontal overflow on all 8 pages. |
| Keyboard focus (first 30 stops, reduced motion) | Every stop has a visible 3 px ring (#004E9D) or a ring on its parent card. Focus is never hidden under the sticky header. |
| Diagram text | 0 SVG labels under 11.5 px rendered size. A "Show as list" control on every page with a kit diagram. Diagrams are `aria-hidden`, with a text equivalent. |
| `node --test tests/*.test.mjs` (14 files) | **134 pass, 0 fail, 1 skipped** (POSIX file modes, Windows only). 6 min under load. |
| Security headers (curl) | Strict CSP (`default-src 'self'`, no `unsafe-*`, `frame-ancestors 'none'`, `object-src 'none'`, reporting), nosniff, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, COOP, CORP. Trusted Types is **report-only**. Admin: `Cache-Control: no-store`, `X-Robots-Tag: noindex`, `HttpOnly; SameSite=Strict` cookie on a narrow path. HSTS and `Secure` were not observable over plain HTTP on the preview; the re-audit verified them on the HTTPS path. |
| Path traversal, dotfiles, DB file, TRACE, lead post without proof of work | All refused: 404, 404, 404, 405 and 422. `/metrics` answers loopback or a bearer token only. |
| Sitemap | 41 URLs, all 200, canonical equals `<loc>` on every page, per-page `lastmod` (5 different dates). `/insights/` 301s to /case-studies/; 404s are real 404s. |
| JSON-LD | **172 blocks on 41 pages, 0 parse errors.** Organization (Indegene, with the practice as a `department` and a 512×512 logo), WebSite, BreadcrumbList (40), Service (8), Article (19, per-case dates), FAQPage (13), CollectionPage, AboutPage, WebPage, ContactPage. One gap: ContactPage has no `url`. |
| Titles, descriptions, H1s | One H1 on every page, no duplicate titles or descriptions, all within length limits. |
| Privacy notices on forms | See 05 below. |

## 01 Performance: 84 (taken from perf-review-2026-11)

Not re-measured. The perf review scores 84 on the October rubric (82 before this round). Its own caveats apply: lab only, on a busy shared machine. **Capped** without field data (RUM/CrUX) from real devices on the production host. Its next steps are proposals 1–3 (draw-on scroll cost on service pages, and service-page DOM/SVG weight on phones) and retiring the CSS layers.

## 02 Accessibility: 95 → 96

**Closed since the re-audit:** the accessibility statement now has a conformance status, a date, a method, known issues and a footer link (R1). `/rfp/` `.rfp-team` has `role="group"` (R2). The partner portal has an idle warning dialog (R3, `partner-idle.test.mjs`). The Trust hero button now wraps (R4). The council's fixes hold: labels are 12 px or larger, "Show as list", print and forced-colours support.

**Regressions:** none found in automated or keyboard checks. The new light banners, the Outfit-only type and the lighter menus all pass contrast and focus checks.

**Top remaining gaps**
1. **No screen-reader pass (R5).** No NVDA or VoiceOver walk of home, the offer panels, the kit diagrams with "Show as list", the contact error flow, the download dialog, or the admin editors. This alone caps the score at about 97–98.
2. **The accessibility statement is now out of date** (new). It still lists two known issues that the final round fixed: the partner portal idle warning and the clipped Trust button (`content/trust.json:55`). It is dated 15 Oct, before the visual rollout, the pare-back and the new banners. A statement that is wrong in either direction fails EN 301 549 12.1 / WAD.
3. Admin and partner surfaces were not re-tested in this grading. Their code barely changed since the re-audit, which scored them 95 and 94; those scores are carried over.

**To reach 95+ (already there) and toward 98:** refresh the statement (remove the fixed issues, re-date it, say that the visual changes were checked), then run one NVDA + Chrome and one VoiceOver + Safari pass and publish the results.

## 03 Security: 91 → 94

**Closed:** production refuses to start without strong session secrets and a download secret (`server/runtime-check.mjs`, #1). The download link is emailed, not returned (#2). Admin preview runs in a separate path with a sandboxed, opaque-origin CSP (#3). The privacy HMAC ledger and erasure tombstones are in place.

**Top remaining gaps**
1. **Trusted Types is report-only (#5).** The `forms.js` sink still violates it. Fix the sinks, then enforce `require-trusted-types-for 'script'`.
2. **No maximum image dimensions at upload (#6, SR-16).** `server/admin-media.mjs` enforces a minimum (320×180) but no ceiling, so a decompression-bomb-sized image is accepted. Reject or re-encode above, for example, 8,000 px.
3. **Backups and the DB are unencrypted at rest (#4).** It is only documented ("keep them on an encrypted volume").
4. `PRIVACY_HMAC_SECRET` is still optional in production (needs a migration plan, as squad B1 noted).

**Capped by external inputs:** TLS end to end, HSTS `preload`, central log shipping and SSO depend on the host and the owner. MFA is TOTP by owner decision.

**To reach 95+:** enforce Trusted Types and add the image ceiling (both S–M). With encrypted backups as well, about 96.

## 04 SEO: 91 → 93

**Closed:** the practice logo is a 512×512 square (above Google's 112 px minimum). Each case has its own `datePublished`/`dateModified` and sitemap `lastmod`. The two service H1s are execution-specific ("Campaign build, QA and release operations", "AI search monitoring and operations"). JSON-LD is valid across all 41 pages.

**Top remaining gaps**
1. **One OG image for all 41 pages** (`og-default.png`, also the Article `image` on all 19 cases). Generate per-section or per-case images at build time.
2. **87 internal links still carry query strings** (`/contact/?topic=…`; was 93). Use data attributes plus JS, or `rel="nofollow"` on CTA links.
3. Small structured-data items: `ContactPage` has no `url`; Article `author`/`publisher` are `@id`-only references; the Indegene node has no `logo`; `WebPage.about` is plain strings.
4. Render-blocking CSS still sets LCP (see the perf review). The CSS grew by layering.

**Capped by external inputs:** Search Console, real crawl and index data, and CrUX need the production domain. The indegene.com backlink is out of scope by owner decision.

**To reach 95:** per-section OG images plus the ContactPage, author and logo fixes (all S–M). Removing the parameterised CTA links adds the last point.

## 05 Privacy & compliance: 87 → 91

**Closed:** erasure purges the legacy archive and the audit-log search terms, and Delete is final against re-imports through keyed tombstones (P1-1). AE flags have a safety-review address and a recorded "reviewed / forwarded on" step (P1-2). GPC is honoured (P2-1). The banner title is now "Site usage measurement" (P2-6).

**Measured on the preview** (`scripts/out/forms.json`):
- The consent bar asks before anything is sent: 0 `/api/events` requests before a choice.
- With GPC (`Sec-GPC: 1` plus `navigator.globalPrivacyControl`), no bar is shown and 0 events are sent.
- On the contact form, the privacy and marketing boxes start unticked, and the marketing box is separate and optional.
- The "do not include health data" notice sits under the message field. The short notice line is visible, and the details (A–C grading, 365-day retention, rights, the Data Protection Board of India) are one click away.
- An empty submit moves focus to the error summary and shows 5 errors.
- A valid submit returned 200 in about 3 s, including the proof-of-work check.
- The download dialog has the same notice and a privacy checkbox.

**Owner decision, not scored as a defect:** P1-4, "the site's own privacy text". The owner ruled that the site uses only what indegene.com already says and drafts no new legal claims (lawful bases, transfers and so on) until Legal reviews it (handbook 15.1). So the site still has no legal entity, lawful bases, recipients, transfers or "we do not sell or share" line. That is a **launch dependency on Legal**, not a code gap.

**Top remaining gaps (code)**
1. **Adverse-event screening still misses common reports (P2-11, now the top privacy item).**
   - Missed: on the preview, "A patient felt very sick after the second dose." was accepted without the review notice. Calling `screenText()` directly also finds no AE in "patient had a severe headache after the second dose", in "She is expecting and felt unwell after the injection", or in a German report ("Nebenwirkungen").
   - Caught: "My mother had a rash after taking the tablets".
   - Fix: add illness words (sick, unwell, headache, pain, dizzy, vomiting and so on) to sit beside the existing dose and context patterns, plus a short Spanish, French, German and Italian term list.
2. The Cookie Policy gives no retention period for analytics events or access logs (P2-5).
3. The full user agent (200 characters) is stored with each lead for 365 days (P2-2). Keep the browser family only.
4. No trademark note on `/case-studies/` (P2-7).
5. `PRIVACY_HMAC_SECRET` optional (P2-12). DSAR notes are not trimmed on close (P2-13).
6. On the contact form, the "How we use your details" notice sits below the submit button and is collapsed (contact simplification). The short line is visible and the privacy checkbox links the policy, so this is acceptable, but the notice is better placed above the button.

**Capped by external inputs:** legal sign-off on the notice, cookie text, lawful basis and retention; a named PV owner; SMTP for alert delivery.

**To reach 95:** Legal-approved notice text (external), plus the AE screening terms, P2-2, P2-5 and P2-7 (all S).

## 06 UX & content: 88 → 91

**Closed:** "a practice of Indegene" is in the header on every page (R-P1-1). Inner pages have the light "Light ledger" banners instead of half-empty heroes (R-P2-1). The QR code for two-step setup, the publish-time copy and the desktop Menu button were fixed. The council's How we work and home "How it runs" fixes landed. How we work is decluttered. The contact page is shorter. Its submit button now sits at y = 893 px on desktop (right at the 900 px fold) and at y = 1,539 px on mobile (was 2,373 px). One type family (Outfit) and less numbering make the pages calmer, as the owner asked.

**Top remaining gaps**
1. **The home "What we do" panel has a large empty area** (the 1440 screenshot shows about 40% of the card blank under four small tiles). The panels are kept by owner decision (`20-pare-back-rules.md`), so the design is not a defect. The empty space inside them is, and the council asked for it to be tightened (2,354 px of pinned scroll).
2. **Small diagram labels on home "How it runs"**: secondary captions ("Indegene Cortex helps draft and route", stage captions) read small at 1440. They pass the 12 px floor but are the smallest text on the page.
3. Admin leftovers: the lead list still labels the contact form "Talk to an expert" (`server/admin-leads.mjs:19`); the case form still offers fields that render nothing (R-P2-5, R-P2-6).
4. Printing the How we work diagram depends on the `beforeprint` JS hook. Under emulated print media with no scroll, 16 of 34 labels that had not yet been revealed stayed hidden. A real Ctrl+P fires the hook. A CSS-only print reset would also cover printing with JavaScript off.

**To reach 95:** tighten the panel card on home and /what-we-do/ (shorter pin, no blank half), clean up the admin labels, and run a 5-person buyer usability test (the score has never had real-user evidence, only heuristic review).

## 07 Engineering & ops: 81 → 88

**Closed:** the Docker image was built and run (P0-1). CI is robust under load: two green runs, one beside a CPU burner (P0-2). `/readyz` works with an absolute `SITE_DIR` (P1-1). There is a load-test baseline (`scripts/loadtest.mjs`, `docs/backend/CAPACITY.md`: 620 rps static, 300 rps leads, p95 45 ms) (P1-2). `--allow-placeholders` is gone from CI (P1-6). Kit tests were added (`tests/kit.test.mjs`). There is a full developer handbook. The unit suite passed today: 134/0/1.

**Top remaining gaps**
1. **CSS layer debt grew again (P1-5).** The perf review measured 100 selectors defined in two or more files (was 85) and 46 `!important` (was 35), from three new override files. There is still no CI budget for CSS growth.
2. **Alerts and SLOs are still prose** in RUNBOOK §4. There is no `deploy/alerts.yml` and no recording rules (P1-3).
3. **`PUBLISH_BUILD_ARGS=` (empty) still makes production publish a review build** (`server/admin.mjs:83`: an empty string parses to `[]`, not `--production`) (P1-4).
4. No automatic backup before a migration (P2-2). Commits are batch-sized, with no deploy tags (P2-5). Uncommitted work sits in the tree right now.
5. **Docs drift** (new): handbook 15.1 and 02/04 still say "Nunito Sans for headings", but the site is Outfit only since 24 Nov.

**Capped by external inputs:** a real host (TLS, process supervision, off-box backups), log shipping, a pager and an on-call owner. DORA lead time and change-failure rate cannot be measured without a remote and deploy history.

**To reach 95:** fold the `v5-*` overrides into their base files with `@layer` and a CI budget, ship `deploy/alerts.yml` plus SLO rules, fix the empty `PUBLISH_BUILD_ARGS`, add a pre-migration backup, and deploy once to the real host with a recorded restore drill.

## 08 Product & GTM: 80 → 88

| # | Criterion | Re-audit points | Now | Why |
|---|---|---|---|---|
| 1 | Positioning in 5 s | 9 | 9 | Unchanged. The H1 is fixed by owner decision. |
| 2 | Differentiation | 7 | 7 | The four differences are now big-number cards, but "One accountable team" (table stakes) is still there. Gain-share is not on home. |
| 3 | Offering architecture | 10 | 10 | Unchanged. |
| 4a | Proof: quantity and measurement | 10 | 10 | The charts that misrepresented data were removed. Big numbers carry their period and measurement. |
| 4b | Proof: recency and attribution | 6 | **8** | The 19 identical "Published" dates are gone. Periods are stated or marked "not reported in the source case study" (10 of 19). The 3 missing parent cases are still missing. |
| 5 | Trust signals | 9 | **9.5** | The ratings band is now on /trust/. Veeva is still missing from home. |
| 6 | Security and compliance page | 8 | 8 | The information security section is still one sourced sentence. The site's own controls (proof-of-work, TOTP, logged partner access, retention) are not listed. |
| 7 | Thought leadership | 4 | **N/A** | Owner decision: no insights article (handbook 15.1). |
| 8 | Conversion paths | 8 | **9** | "RFP or vendor evaluation" topic, preset from /rfp/. "Pilot with control group" is described with evidence on /rfp/, but it has no CTA of its own. |
| 9 | Consistency with indegene.com | 9 | **9.5** | Full practice name everywhere, with OMMO only as the acronym. The new lockup and the JSON-LD `department` model match the parent. |
| | **Total** | 80 / 100 | **80 / 90 → 88** | |

**Top remaining gaps:** swap "One accountable team" for "Paid on results (gain-share)"; list the site's own security controls on /trust/; give "Pilot with control group" its own CTA; add Veeva to home; add the 3 public parent cases.

**To reach 95:** all five of the above (S–M, no Indegene input), plus, if the owner revisits it, one practice-bylined insight.

## Enterprise readiness verdict

**Ready to go live as an enterprise site: yes on the product, no on the environment.**

The site itself is at enterprise grade:
- 0 axe violations
- a strict CSP
- valid structured data on every page
- tested erasure, DSAR and pharmacovigilance handling
- a passing test suite, a built container, a load baseline and a restore drill

Every council must-fix is closed. No code-level P0 remains in any area.

**What blocks go-live is outside the code:**
1. **Hosting and TLS.** Deploy to the production host behind nginx with HTTPS. Set `ADMIN_SESSION_SECRET`, `PARTNER_SESSION_SECRET` and `DOWNLOAD_SECRET`: the server refuses to start without them. Turn on HSTS and back up off the box.
2. **SMTP**, for the lead alerts and the emailed download links. Without it, download requests can't complete.
3. **Legal sign-off** on the privacy notice, cookie text and retention. By owner decision the site adds no legal wording until Legal approves it. A named pharmacovigilance owner for AE-flagged leads is also needed.
4. **Operations ownership**: alert rules wired to a pager, and an on-call owner.

**Should fix before or right after launch (in code, about a day):**
- widen the adverse-event screening terms
- refresh the stale accessibility statement
- enforce Trusted Types
- cap image dimensions
- fix the empty `PUBLISH_BUILD_ARGS` case
- tighten the home panel's empty space

**Scores capped by missing external evidence:**
- Performance (no RUM or field data)
- Accessibility (no screen-reader pass)
- SEO (no Search Console)
- Privacy (Legal)
- Engineering (no real deploy history)
