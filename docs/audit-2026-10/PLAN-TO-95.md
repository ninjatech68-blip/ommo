# Plan: raise every audited score to about 95

Source: the eight audits in this folder (00-SCORECARD.md, 01–08). Baseline overall: 71.

## 1. The agency: roles and what each one owns

| Role | Owns | Audit areas moved |
|---|---|---|
| **Engagement lead** (me) | Plan, sequencing, file ownership, integration, final QA sign-off, client communication | All |
| **Product strategist** | Positioning, differentiators, hero line, RFP path, packaged entry offer | 08, 06 |
| **Content director & copy editor** | Readability (grade ≤ 10), abbreviations, terminology lint, case dates and periods, insights bylines | 06, 04, 08 |
| **Brand & UI designer** | Type scale (7 steps), cookie bar, hero poster, logo SVG, admin visual polish | 06, 01 |
| **UX designer (admin & portal)** | Admin task flows: figure editing, reference errors, publish progress, session warning, partner UX | 06, 02 |
| **Accessibility specialist** | WCAG 2.2 AA fixes on all three surfaces, accessibility statement, assistive-technology test plan | 02 |
| **Front-end performance engineer** | LCP poster, startup layout, GSAP on mobile, drawer INP, fonts, critical CSS, ETag | 01 |
| **Backend engineer** | Partner 500 bug, lead resurrection, retention for every store, DSAR export/erase, least privilege, TOTP MFA | 03, 05, 06 |
| **Security engineer** | Secure-by-default cookies and HSTS, bot-verifier integration, timeouts, security.txt, CSP reporting, SBOM, retest of live attacks on a seeded test DB | 03 |
| **SRE / DevOps engineer** | Git and CI, Dockerfile, Node pin, backups and restore drill, structured logs, /readyz, metrics, runbook, nginx (HTTP/2, Brotli, routes) | 07, 03, 01 |
| **SEO specialist** | Organization entity and sameAs, Article/case dates and authors, sitemap lastmod, industry-page depth, 404 status, OG images | 04 |
| **Privacy & compliance lead** | Notices at collection, RoPA and DPIA drafts, adverse-event and PHI screening, consent ledger, Legal sign-off pack | 05 |
| **QA lead** | Regression gates per change, new tests for every bug, cross-browser runs, final re-audit | All |

**Rules carried over:** file ownership per stream; nothing touches the Indegene_website repo; no fabricated content; review → fix → test → re-audit.

## 2. Targets, and what each one depends on

The agency can close most gaps alone. Some points can only come from Indegene, because the benchmark measures real approvals, people or infrastructure. These are marked **client-gated**.

| Area | Now | Agency-only target | With client inputs | Client-gated items |
|---|---|---|---|---|
| Accessibility | 83 | **96** | 97 | Assistive-technology test by a real screen-reader user |
| Performance | 62 | **95** (lab) | 95+ (field) | Production host with HTTP/2 + Brotli; field data after launch |
| Security | 78 | **92** | 96 | Bot-check keys; TLS/proxy on the real host; Microsoft SSO (MFA) |
| SEO | 80 | **90** | 96 | Link from indegene.com; named experts; approved case content |
| Privacy & compliance | 72 | **86** | 95 | Legal sign-off: notices, lawful basis, retention, cookie text, case approvals |
| UX & content | 71 | **92** | 96 | Photography and approved copy for the placeholders |
| Product & GTM | 66 | **80** | 95 | Case publicity approvals, named leaders, RFP desk contact, Trust Center facts |
| Engineering | 54 | **90** | 95 | Hosting, off-host backup storage, central logging |
| **Overall** | **71** | **≈ 90** | **≈ 96** | |

## 3. Sprints

### Sprint 1: bugs and blockers (1 session)
| Stream | Work | Gaps closed |
|---|---|---|
| Backend | Fix the nested-transaction 500 on partner and resource edit (+ tests). Stop lead resurrection: after a verified import, archive `leads.jsonl` and include it in retention. | 06 P0-1, 05 P0-1, 03 #4 |
| Accessibility | Form-field focus ring to ≥ 3:1 (specificity fix). Admin and partner focus token #004E9D. | 02 #1, #6 |
| Performance | Hero poster `<img fetchpriority="high">` as LCP, video fades in over it. Remove forced layout at start-up (`analytics.js` fit, offer measure) using ResizeObserver after first paint. | 01 P0 ×2, 06 P2-6 |
| QA | Regression tests for each fix; full suites green. | |

### Sprint 2: production engineering (1–2 sessions)
| Stream | Work | Gaps closed |
|---|---|---|
| SRE | Git repository for this project (local, no remote, needs owner approval). `.gitignore` for archive, binaries and generated reports. CI script (`npm run ci`) covering all test suites, production build and `npm audit`. Node pinned (`engines` ≥ 24.11 < 25, `.nvmrc`, startup check). Dockerfile (non-root, healthcheck) + compose. | 07 P0-1/2/3, 03 #7, #15 |
| SRE | `admin-cli backup` / `restore` (VACUUM INTO + uploads + releases, timestamped), restore drill script with RPO/RTO documented. JSON access log (no PII), counters for 5xx, leads, publish, lockouts; `/readyz` with DB and dist checks plus build hash. | 07 P0-4/5, P1-1, 03 #5, #6 |
| SRE | Build speed: Brotli cached by content hash, q9 for HTML (target < 12 s). Publish lock honoured by the CLI build. Generated reports moved out of `docs/`. | 07 P1-2/3/7, 06 P1-8 |
| Security | Secure cookies by default (opt-out only for localhost), HSTS from Node behind TLS, `__Secure-` prefixes, server timeouts and connection caps, 416/400 headers, range streaming, CSP `report-to` + `upgrade-insecure-requests`, `/.well-known/security.txt`, review pages 404 in production, EXIF stripping, SBOM. nginx snippet: `/admin`, `/partner`, body limits, HTTP/2, `brotli_static`. | 03 #2, #11–#19, 01 P1 nginx |
| Security | Bot verifier adapter for Turnstile and reCAPTCHA Enterprise; production refuses to start without one configured (keys are client-gated). | 03 #1 |
| Docs | Runbook: deploy and upgrade, incident response, secret rotation, restore, logs, scaling constraint (replicas = 1). | 07 P1-4/6, 03 #9 |

### Sprint 3: admin, portal and data protection (1–2 sessions)
| Stream | Work | Gaps closed |
|---|---|---|
| Backend | Least privilege: CSV export Admin-only, audit diffs redacted for Editors. TOTP MFA for Admins (interim until SSO). Breached-password deny-list; partner forced password change. | 03 #3, #8, #14 |
| Backend | Retention for every store (access log, audit IPs, events, sessions). DSAR: find by email → export JSON → erase, with a register. Consent ledger kept independently of leads. Adverse-event / PHI screening on free text (flag + reroute + mask in CSV). | 05 P1-1/2/3/6 |
| UX (admin) | Confirm before removing a figure; reference warnings shown while editing, in plain language. Publish progress with steps and elapsed time. Session warning at 25 min with "Stay signed in", and form recovery after expiry. Section index on the case form; lead detail H1; tables wrapped on mobile; partner filter. | 06 P1-1/2/3/8, P2-7–10, 02 #3–#5 |
| Accessibility | Admin reflow at 320 px; scroll-padding for the sticky save bar; unique ids and landmark names; table names; counter announcements; partner error focus. | 02 #3, #5, #7–#11 |

### Sprint 4: public site polish to 95 (1–2 sessions)
| Stream | Work | Gaps closed |
|---|---|---|
| Performance | GSAP not loaded on mobile; single debounced ScrollTrigger refresh; drawer opened with class toggle + focus trap (INP < 200 ms); offer scrub writes only on change; fonts subset + one preload + metric fallbacks; critical CSS inline; logo SVG; fingerprint all images; ETag/304; admin compression. | 01 P1/P2 all, 06 P1-5 |
| Design | Slim cookie bar (≤ 96 px desktop) docked so it never hides focus; 7-step type scale with one heading family; case and Trust heroes get a first-screen CTA; contact and RFP form beside copy at ≥ 1200 px; mobile overflow fixes. | 06 P1-4, P2-1–5, 02 #2, #14 |
| Content | Readability to grade ≤ 10 on About, Trust, AI and the long cases; abbreviations expanded on first use; terminology lint in the build; hero line names life sciences and the outcome (keep "run well" as the second line); proof-backed differentiators. | 06 P1-7, P2-2, 08 P1 |
| SEO | Organization `@id` aligned to indegene.com, logo, sameAs, legalName; dates and authors on cases and insights; sitemap lastmod; industry pages to 500+ words with matched cases and FAQs; direct `/404.html` returns 404; retired URLs to closest case; per-section OG images; hide Insights until approved; entity sentence and definitional FAQ. | 04 #3, #4, #7, #9–#15 |
| GTM | Add the public parent recognitions (Everest 2023 Sales & Marketing Operations Leader, Cybervadis Platinum, EcoVadis Silver) with sources; case "program year" and "published" fields; readiness-review entry offer as secondary CTA; RFP and Trust moved into the main navigation. | 08 #2, #4 (fields), #9, 06 P1-6 |
| Privacy | Layered notice under each form; site privacy notice draft; accessibility statement page; RoPA and DPIA drafts for Legal. | 05 P1-4/5, 02 #13 |

### Sprint 5: client inputs and launch (gated)
A sign-off pack goes to Indegene with one owner per item: case approvals and dates, named leaders and photos, RFP desk contact and SLA, Trust Center facts and security summary, Legal approvals (notices, lawful basis, retention, cookie text, GSAP licence), bot-check keys, hosting, TLS, backups storage, logging, SSO, and the indegene.com link. Each one, when supplied, is wired in by the owning stream the same day.

### Sprint 6: re-audit
The same eight specialists rerun their audits with the same method, on a quiet machine, on the production build. Anything under 95 gets a final fix round.

## 4. Decisions needed from the owner now
1. **Git:** may we create a local git repository for this project folder (no remote, no push)? The original brief forbade commits to the Indegene_website repo; this is a different folder, but we'll only do it with your yes.
2. **MFA:** TOTP for Admins now, or wait for Microsoft SSO?
3. **Hero line:** may we revise the homepage headline to name life sciences and the outcome, keeping "run well" as the second line?
4. **Navigation:** may we add "Planning an RFP?" and Trust Center to the main navigation?
5. **Insights:** hide them from navigation until an article is approved?

## 5. Owner decisions, 13 Oct 2026 (supersede the client-gated column above)
1. **No dependency on Indegene inputs.** Keep the brand (a practice of Indegene, links to indegene.com, its public facts, case source links). Remove everything that waits on Indegene to supply something: approvals, the indegene.com backlink, InfoSec/Trust Center facts, Legal sign-off items, keys, SSO.
2. **No people profiles or documentation requirements.** Remove the leadership slots, insight authors, named RFP owner, Trust Center documents and security summary PDF, gated documents that don't exist, and photo placeholders. The site must be complete without them.
3. **Case studies:** keep all 19, anonymised, and drop the publicity-approval flags.

**How the gaps close without Indegene**

| Former client-gated item | Now |
|---|---|
| Verify flags (114) | Keep only claims backed by a public source (indegene.com page cited in the data) and drop their flags. Remove claims that can't be sourced. Nothing invented. |
| Placeholders (41) | Remove the slot, or replace it with content the site already has (drawings, case data). No photo slots. |
| Bot-check keys | Self-hosted check: honeypot, timing and a proof-of-work challenge, with no third party. Turnstile stays an optional adapter. |
| Microsoft SSO | TOTP two-step verification for admins. |
| Legal sign-off, cookie and privacy text | Ship our own accurate drafts as the site's text. No "pending Legal" markers. |
| indegene.com backlink, named experts | Dropped from targets. SEO relies on the site's own entity data and content depth. |
| Hosting, backups, logging | Self-contained: Docker image, local scheduled backups with a restore drill, JSON logs to stdout. Any host can run it. |

Revised agency-only targets: every area ≈ 92–96. The overall target is ≈ 94.
