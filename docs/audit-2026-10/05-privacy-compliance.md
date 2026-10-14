# 05 · Privacy and life-sciences marketing compliance

**Audit date:** 13 Oct 2026 · **Auditor role:** privacy and life-sciences marketing compliance · **Scope:** public site (review build in `dist/`), lead pipeline, admin backend and partner portal.

**Method**
- **Code review.** The files read are listed in the brief.
- **Live server (http://127.0.0.1:4173), passive checks only.** Seven pages were loaded in a fresh Chrome profile at 1440×900. No consent click and no form submission were made.
- **Interactive tests on a private instance.** Ran on port 4517 with a temp `DATA_DIR` that held copies of `oco.db`, its WAL and `leads.jsonl`. Tests covered:
  - consent: accept, reject, reopen and withdraw
  - a GPC signal
  - form validation, plus forged API posts
  - the stored lead record
  - admin search and CSV export
  - erasure and retention
- **Scripts:** `docs/audit-2026-10/scripts/privacy-audit.mjs` and `privacy-admin.mjs`. Raw results are in `privacy-results.json` and `privacy-admin-results.json`. Screenshots are in `docs/audit-2026-10/shots/privacy/`.
- **Unit tests:** `node --test tests/*.test.mjs` gave 57 passed, 0 failed and 1 skipped.
- **Clean-up:** the private server was stopped afterwards, and the live server was not touched.

This is a technical compliance review, not legal advice. Items that need a legal determination are collected in §5.

---

## 1. Scorecard

### 1a. ePrivacy, cookies and consent (IAB/industry norms)

| Criterion | Result | Evidence |
|---|---|---|
| **Prior consent.** Nothing non-essential runs before a choice | **Pass** | Live: 7 pages with scrolling sent 0 non-GET requests, set 0 cookies and wrote 0 `localStorage` keys. The only host contacted was `127.0.0.1:4173`. Private instance: 0 beacons before a choice, including across a page navigation. Pre-consent events stay in an in-memory queue only (`src/assets/js/analytics.js:36-42`). |
| No third parties (fonts, tags, pixels, embeds) | **Pass** | The CSP allows only the site's own origin: `default-src 'self'; script-src 'self'; connect-src 'self'; font-src 'self'…` (`server/security-headers.mjs:4-16`). Measured on the live response headers. GTM is `null` (`content/site.json` → `analytics.gtmId`). Consent Mode defaults to `denied` (`analytics.js:18`). |
| Reject is as easy as Accept | **Pass** | Both buttons use `btn btn--primary` with the same colour (rgb(0,71,171)) and the same height (46 px). Widths are 164 and 234 px, which only reflects label length. Reject comes first in the DOM, and both are on the first layer (`src/templates/layout.mjs:327-334`). |
| Granular categories | **Pass (N/A in effect)** | There is one non-essential purpose, first-party analytics, so one toggle is enough. The banner title says "Analytics cookies", but the site uses `localStorage`, not cookies. That is a wording nit (P2-6). |
| Withdrawal as easy as giving consent | **Pass** | "Cookie settings" in the footer of every page reopens the banner with focus on Reject. After a withdrawal, 0 beacons were sent on the next page (private instance). |
| Re-prompt on expiry or change | **Pass** | 12-month `CONSENT_MAX_AGE` (`analytics.js:10`). A change to the banner version (`2026-10-v1`) also triggers a re-prompt (`analytics.js:22-27`). |
| Data sent after acceptance is minimal | **Pass** | 6 events were stored after Accept. Keys: `event, page, ts, analytics, title, page_type, percent`. There is no IP, ID, user agent or query string. A URL test with `?email=leak%40example.com&utm_source=x` leaked 0 events. Values are allow-listed and stripped on the server too (`server/server.mjs:39-56`). |
| GPC / universal opt-out signal | **Partial** | With `Sec-GPC: 1` and `navigator.globalPrivacyControl = true`, the banner still showed and no choice was recorded. This is not legally required while nothing is sold or shared, but it is best practice and cheap (P2-1). |
| Cookie Policy accuracy and completeness | **Partial** | `/cookies/` describes `oco-consent` and `oco-profile` accurately (`src/templates/pages-evaluate.mjs:253-260`). Three gaps: (1) it does not list the strictly necessary portal cookies `oco_partner` and `oco_plogin` (`server/partner.mjs:115`), or the admin session cookie; (2) it says analytics "are sent to this website's own server" but gives no retention period; (3) it still shows an "Approved cookie policy text" placeholder, owned by Legal (`pages-evaluate.mjs:267`). |

### 1b. GDPR / UK GDPR

| Criterion | Result | Evidence |
|---|---|---|
| Transparency at collection | **Partial** | Every form shows purpose text ("respond to your request and route it…"), a link to the Privacy Policy and a version-stamped checkbox (`src/templates/forms.mjs:27, 49-60`). Not shown at collection: the controller entity, the retention period, lead scoring or profiling, recipients, transfers, or how to object. The site relies entirely on indegene.com's policy (`/privacy/` → 301 to that policy, measured). |
| Lawful basis is clear and consistent | **Partial** | The required "I have read the Indegene Privacy Policy…" box is an acknowledgement, which is correct: consent should not be the basis for answering an enquiry. However, it is stored and shown as `consent.privacy` and "Consent record" (`server/leads.mjs:138-141`, `server/admin-leads.mjs:82`), which blurs the basis. Marketing has a separate, unticked, optional opt-in (Pass). Legal must name the basis (§5). |
| Consent proof (who, what wording, when) | **Pass** | The stored record holds `{given, version:"2026-10-v2", at:ISO}` for both privacy and marketing. A stale wording version is refused (forged API post with `privacyVersion:"2025-01-v0"` → **422**), and so is a missing acknowledgement (→ **422**). |
| Data minimisation | **Partial** | Good: query strings are dropped (only the path and five `utm_*` keys are kept, `leads.mjs:59-77`), lead alerts carry no PII (`server/lead-store.mjs:37-55`), and the honeypot path stores nothing. Excess: the full user agent (200 characters) and the referer path are kept for the whole retention period and shown to every editor (`leads.mjs:142`; the lead page shows "Browser", measured). Free text accepts health data: a test message "Patient John Doe, DOB …, MRN 12345, had a severe rash after taking the drug" was **accepted and stored verbatim**, and appears in CSV export (P1-2). |
| Retention | **Partial** | Leads are deleted after N days, with legal hold respected. The job runs at start-up and then daily (`server/backend.mjs:22-29`). The default is 365 days, "pending Legal's decision" (`server/admin-leads.mjs:123`). Verified: with retention set to 1 day it deleted 7 leads and 3 outbox rows. **Not covered by any retention:** `events.jsonl` (capped at 50 MB only; the live file holds 1,058 events from 6 to 13 Oct), `partner_access_log` (IP and user agent, `server/db.mjs:169-178`), `audit_log` (IPs for logins; partner name and organisation kept after deletion, `server/admin-partners.mjs:240`), and the `leads.jsonl` and `notifications.jsonl` backups. |
| Erasure (Art. 17) readiness | **Fail** | An admin can delete a single lead (`admin-leads.mjs:198-201`, audit-logged). But **a deleted lead comes back**. Measured on the private copy: delete imported lead `OCO-261006-DE1BB7` → it is gone. Change the mtime of `leads.jsonl` (as a copy, restore or redeploy does) and run the start-up import → `{imported:1, skipped:3}` and the lead is present again (`lead-store.mjs:90-109`: "references already in the table are skipped"; deleted ones are not in the table). The live `local-data/leads.jsonl` still exists (4 test records at examplepharma.com) and was re-imported twice in the copied DB (`leads.import` ×2 in `audit_log`). Also: SQLite `secure_delete = 0` in WAL mode, so deleted rows survive in free pages until VACUUM. There is no "delete all records for this email" action. |
| DSAR (access/portability) readiness | **Partial** | Search by email works ("2 leads match these filters") and the filtered CSV exports one subject's leads. The CSV omits the consent timestamp, user agent and referer that Art. 15 would require (columns in `lead-store.mjs:133-142`). There is no DSAR log or SLA tracker. |
| Records of processing (Art. 30) | **Fail (not in repo)** | There is no RoPA entry, data map or DPIA screening for the site, admin, partner portal or analytics store. Data categories are spread across code comments. |
| Controller/processor roles | **Partial** | The footer says "© 2026 Indegene", not a legal entity. The site is "operated by Indegene" (the stub privacy text, `pages-evaluate.mjs:248-252`). Hosting, SMTP and any future CRM or ESP are processors with no DPA reference. The CRM adapter correctly refuses vendors that have not been authorised (`server/crm-adapter.mjs:13-15`). |
| International transfers | **Unknown → Legal** | The hosting region is not documented. Indegene's group operations are India-centred, and transfers of EU/UK data to India need SCCs or the IDTA plus a TIA. |
| Security of processing (Art. 32) | **Pass** | Owner-only `DATA_DIR` (POSIX), CSRF, rate limits, hashed passwords, a one-time password with forced change, HttpOnly SameSite cookies, an audit log and CSV formula-injection guards (`lead-store.mjs:125-131`). The details are covered by the security audit. |

### 1c. CCPA/CPRA (B2B contact data is in scope since 1 Jan 2023)

| Criterion | Result | Evidence |
|---|---|---|
| Notice at collection | **Partial** | Purpose is stated and the policy is linked. Retention period and categories are not stated at the point of collection. |
| "Do Not Sell or Share" | **Pass (conditional)** | Nothing is sold or shared: no third-party tags, a first-party collector only, and alerts carry no PII. The link is not needed *if* the Indegene policy states "we do not sell/share". Legal must confirm (§5). |
| Sensitive personal information | **Partial** | The forms do not ask for it. Free text can carry health data and is stored unfiltered (see 1b). |
| Honour opt-out preference signals | **Partial** | GPC is not read (see 1a). |

### 1d. India DPDP Act 2023 (with the DPDP Rules 2025 phasing in)

| Criterion | Result | Evidence |
|---|---|---|
| Itemised notice: data, purpose, rights, how to withdraw, how to complain to the Board | **Partial** | The form gives purpose plus a policy link. It does not give an itemised data list, a statement of withdrawal for the acknowledgement, a grievance officer or Board complaint route, or a consent-manager option. A privacy contact (`privacyofficers@indegene.com`) appears on `/contact/`. |
| Consent free, specific, unbundled | **Pass** | Marketing is separate and optional. The required box is notice acknowledgement, not consent to marketing. Response handling likely falls under the s.7(a) "voluntarily provided" legitimate use, which Legal must confirm. |
| Erasure when the purpose is served | **Fail** | Same erasure failure as GDPR 1b. |

### 1e. HIPAA-adjacent and pharmacovigilance risk

| Criterion | Result | Evidence |
|---|---|---|
| No PHI requested | **Pass** | No health fields. The RFP form says "Do not include confidential RFP documents" (`form-schema.mjs:92`). |
| PHI/AE deterrence in free text | **Partial** | Every textarea carries "Please do not include patient information or other health data. To report a side effect…" (`form-schema.mjs:137`, linked by `aria-describedby`). There is no server-side detection, flag or quarantine. A test message containing a name, DOB, MRN and an adverse reaction was routed `practice:campaign-operations` and is visible to every editor and in CSV. There is no PV triage route (P1-2). |
| Patient-facing content | **Pass** | The site is clearly B2B (HCP/brand-team language). There is no patient call to action. |

### 1f. Pharma promotional norms (PhRMA/EFPIA/ABPI spirit, B2B corporate site)

| Criterion | Result | Evidence |
|---|---|---|
| No product promotion and no named brands or clients | **Pass** | Scanned all built HTML in `dist/` for the 22-term internal client/brand denylist (`docs/case-library/BUILD-LOG.md:98`): **0 hits**. Case clients are anonymised ("Global pharmaceutical company", "Established PPI brand"). The disease-specific slug was renamed (DLBCL, per `content/redirects.json` note). |
| Claims substantiation | **Partial (gated)** | There are **115 verify flags and 42 placeholders** (`docs/CONTENT-STATUS.md`). All 19 cases carry a `flags.publicity` flag. The production build fails while any remain (`src/build.mjs:283-290`), which is a strong control. The live server serves the **review build** ("DRAFT review build" in `dist/index.html`). Aggregates carry method caveats ("measurement methods differ… not directly comparable"). |
| Client publicity consent | **Fail (open)** | `BUILD-LOG.md:114-124` says written publicity approval is still needed for all six new cases, plus the oncology "acquired-brand" detail. Five cases (L01–L06 minus L02) have no public parent source (`parentUrl` absent) and come from internal sales decks marked "treat as unapproved". |
| Off-label and indication exposure | **Pass (flagged)** | The alignment log removed the parent's "NET indications" exposure and keeps a legal flag (`docs/parent-audit/03-alignment-log.md:41`). The case pages describe marketing operations, not efficacy. |
| Superlatives | **Pass** | "Leading" appears only in anonymised client descriptors ("Leading pharma company"). There is no unqualified "#1", "best" or "guarantee". The "guarantee" hit is an FAQ that *denies* it ("…guarantee our brand appears in AI answers?"). |

### 1g. Trademarks, legal links and accessibility statement

| Criterion | Result | Evidence |
|---|---|---|
| Third-party marks disclaimed | **Partial** | A trademark note ("Product names are trademarks of their respective owners… does not imply endorsement") renders on 15 pages, including `/ai/`, `/rfp/`, all service pages and the platform-naming cases. It is **missing on `/case-studies/`**, which names platforms in cards or filters. Marks used: Salesforce 19, Veeva 13, Microsoft 10, SFMC 9, Adobe 7, LinkedIn 5, Doximity 4 (content/*.json). |
| Own and analyst marks | **Partial** | Invisage® and PEAK Matrix® are placed as the parent places them, and ISG Provider Lens is aligned (`03-alignment-log.md:20-21`). The status of "Indegene Cortex" (30 uses on the home and AI pages, no ®/™) is unconfirmed. "SFMC" as an abbreviation of a third-party mark is a style risk. |
| Legal links on every page | **Pass** | Footer: Privacy Policy, Cookie Policy (`/cookies/`), Policies, Accessibility Statement and Cookie settings, measured on the live home page (`layout.mjs:317-319`). |
| Accessibility statement | **Partial** | It links to indegene.com's statement, which may not cover this microsite or its WCAG 2.2 conformance claims. Legal or brand must confirm (§5). |
| Imprint / entity identification | **Partial** | There is no registered entity name or address. This matters for EU and German-targeted B2B (DDG §5). |

### 1h. Admin and partner portal data handling

| Criterion | Result | Evidence |
|---|---|---|
| Lead storage and access control | **Pass** | Editors can view and export. Delete, legal hold and settings are admin-only (`admin-leads.mjs:1-4, 192`). Alert emails carry no PII (measured outbox body). |
| CSV export governance | **Partial** | It is audit-logged with row count and filter (`admin-leads.mjs:165`) and injection-safe. Gaps: any editor can export up to 50,000 rows including free-text messages (and so any PHI); there is no purpose prompt, no admin-only option and no watermark. |
| Retention job | **Partial** | It works and is audited (it records references and the cutoff). The gaps are its scope (1b) and the backup resurrection. |
| Access logs | **Partial** | The partner access log records sign-in, failure and resource views with IP and user agent (`partner.mjs:116`), and the portal tells users "Access is logged" (`pages-evaluate.mjs:287`). There is no retention period and no privacy notice link on the sign-in page beyond the footer. |
| Partner credentials | **Pass** | The password is shown once and must be sent "through a separate channel from the username" (`admin-partners.mjs:52`). There are expiry dates, lockout, 30-minute idle and 8-hour absolute sessions, and a separate cookie. Deleting a partner keeps the log rows without the name, but `audit_log` keeps `{name, organisation}` (`admin-partners.mjs:240`). |

---

## 2. Overall score

**72 / 100.** Consent and data-flow engineering is better than most pharma vendor sites: no third parties, real prior consent, versioned proof and PII-free alerts. However, erasure can be silently undone, several stores have no retention, free text accepts PHI/AE data unchecked, and the legal layer (notice, basis, RoPA, transfers, publicity approvals) is unfinished.

---

## 3. Prioritised gaps

### P0: launch blockers

| # | Gap | Fix | Effort |
|---|---|---|---|
| P0-1 | **Erased or expired leads are resurrected** from `leads.jsonl` whenever the file's size or mtime changes (proven on a DB copy). This breaks Art. 17, DPDP s.12 and retention. | After a successful import, move `leads.jsonl` and `notifications.jsonl` out of `DATA_DIR`, or delete them, and log that in the audit. Alternatively, keep a tombstone table of deleted references that `importLeadsJsonl` refuses. Delete the current `local-data/leads.jsonl` and `notifications.jsonl` before go-live (`notifications.jsonl` subjects contain the company name). | S |
| P0-2 | **Client publicity approvals are missing** for all 19 cases (`flags.publicity`), including the 5 sourced only from internal decks. | Keep the production gate. Collect written approval per case, or drop the deck-only cases from the first public release. | M (business) |
| P0-3 | **No approved privacy or cookie text and no lawful basis decision.** The `/cookies/` placeholder is owned by Legal, retention is "pending Legal", and the stub privacy text is unapproved. | Legal sign-off on the §5 items, then replace the placeholders. | M (legal) |

### P1

| # | Gap | Fix | Effort |
|---|---|---|---|
| P1-1 | `partner_access_log`, `audit_log` IPs, `events.jsonl` and `sessions` IP/UA have no retention. | Extend `runRetention` with per-store periods. Suggested: access and audit IPs 12 months, then nulled; events 13 months, rotated monthly. Document them in the Cookie Policy and RoPA. | S |
| P1-2 | PHI and adverse events in free text are stored and exported unfiltered. A test with a name, DOB, MRN and AE was accepted and routed to sales. | Add a server-side heuristic (AE terms: "side effect", "reaction", "rash", "hospital"; identifiers: DOB, MRN, dates of birth). Matching leads get flagged `review:pv`, the message is masked in list and CSV views, and the PV/medical team is alerted within the contractual window. Add a "how to report an adverse event" link near the forms. | M |
| P1-3 | No "erase / export everything for this person" action. | In the admin, add "Find by email → export JSON (all fields, including consent timestamps, UA and referer) → delete all", with a DSAR register entry (date received, date completed). | M |
| P1-4 | The notice at collection lacks the entity, retention period, profiling (lead grading) and the DPDP grievance/Board route. | Add a 2–3 line layered notice under each form, with a link to a site-specific privacy notice section (data list, retention, scoring, transfers, rights, grievance officer). | S + legal |
| P1-5 | No RoPA or DPIA screening for the site, admin, partner portal and analytics. | Draft the Art. 30 entries from this report (§4 data map) and record processors (host, SMTP, future CRM/ESP) with DPAs. | M |
| P1-6 | Marketing opt-in proof is deleted with the lead at retention, and there is no suppression or unsubscribe store. | Before any ESP is connected, keep a minimal consent ledger (email hash, version, timestamp, withdrawal) outside the lead retention, plus a global suppression list. | M |

### P2

| # | Gap | Fix | Effort |
|---|---|---|---|
| P2-1 | GPC is not honoured. | In `analytics.js`, treat `navigator.globalPrivacyControl === true` as Reject (no banner, or a banner noting the signal). | S |
| P2-2 | Full user agent and referer are kept for the lead's lifetime and shown to editors. | Keep them only while the lead is flagged for spam review, or reduce the UA to browser family; hide it from editors. | S |
| P2-3 | `secure_delete` is off in WAL mode. | `PRAGMA secure_delete = ON`, plus `wal_checkpoint(TRUNCATE)` / incremental VACUUM after retention. Document backup retention. | S |
| P2-4 | CSV export: any editor, 50,000 rows, messages included. | Make full export admin-only, add an export purpose field to the audit entry, and offer a "without message" export. | S |
| P2-5 | The Cookie Policy omits `oco_partner`, `oco_plogin` and the admin session cookie, and gives no retention for analytics. | Add a strictly necessary cookie table and the analytics retention period. | S |
| P2-6 | The banner title says "Analytics cookies", but the site uses browser storage. | Use "Analytics" or "Cookies and similar technologies". Bump `consentVersion`. | S |
| P2-7 | The trademark note is missing on `/case-studies/`. "Indegene Cortex" has no confirmed mark status. | Render `TM_NOTE` there. Brand/legal to confirm ® or ™ for Cortex, and avoid "SFMC" in visible copy. | S |
| P2-8 | The partner sign-in page has no privacy notice for the access log. | One line: "We log sign-ins and file views (IP and browser) for security for N months. See Privacy Policy." | S |
| P2-9 | `audit_log` keeps a partner's name and organisation after "Delete partner". | Log only the username or an ID on deletion, or include it in audit retention. | S |
| P2-10 | No entity name or imprint in the footer. | Add the registered entity and address, or an imprint link, if Legal requires it. | S |

---

## 4. What is already best-in-class

- **No third parties at all, enforced by CSP.** No Google Fonts, tags or embeds, and `connect-src 'self'`. Few pharma vendor sites can make that claim, and here it was verified on the wire.
- **True prior consent with in-memory queueing.** Nothing leaves the browser before a choice. Reject has equal prominence and comes first. Withdrawal is one click from every page. The banner re-prompts on a version change and after 12 months. Consent Mode defaults are pre-set to `denied` for any future GTM.
- **Query-string hygiene everywhere.** It runs client-side (`bare()`), in the event sanitiser and in lead `sourcePath()`. A test with an email in the URL leaked into nothing.
- **Versioned consent proof enforced server-side.** Stale wording gets a 422, and a no-JavaScript POST carries the version too.
- **PII-free alert emails.** They carry only the reference, form, group, grade and an admin link.
- **Free-email block on B2B enquiry forms.** It is single-sourced in the client and server schema.
- **A production build gate** that refuses to ship while any verify flag or placeholder remains. Combined with the client/brand denylist test, it is a strong substantiation and publicity control.
- **Partner credential practice.** Show-once password, separate channel, expiry, lockout and session limits.
- **Legal hold** that the retention job respects, with every deletion audit-logged.

**Data map (for the RoPA):**

| Store | Personal data | Location | Retention today |
|---|---|---|---|
| `leads` | name, email, company, role, message, topic or scope, UTM, page, referer, UA, consent | `DATA_DIR/oco.db` | 365 days (configurable), legal hold respected |
| `outbox` | reference only | `oco.db` | same as leads |
| `events.jsonl` | pseudonymous page events, no ID or IP | `DATA_DIR` | none (50 MB cap) |
| `sessions` and `partner_sessions` | IP, UA | `oco.db` | until expiry |
| `partner_access_log` | partner ID, IP, UA | `oco.db` | **none** |
| `audit_log` | admin IDs, IPs, partner name/organisation on delete | `oco.db` | **none** |
| `leads.jsonl` and `notifications.jsonl` | full legacy leads, company names | `DATA_DIR` | **none, re-imported** |
| Browser `oco-consent` and `oco-profile` | choice; name, email and company (opt-in) | visitor's device | 12 months; 90 days |

---

## 5. Items only Indegene Legal can sign off

1. **Lawful basis per purpose.** Responding to enquiries (legitimate interests or pre-contract), lead scoring and grading (legitimate interests plus balancing test), marketing (consent), analytics (consent, or exemption under CNIL-style audience measurement), and partner access logging (legitimate interests). Also decide whether the required "I have read the Privacy Policy" box stays, and how it is labelled in records.
2. **Controller identity.** The legal entity (or entities) running the site, admin and partner portal. Whether an EU/UK representative and a DPO contact must be named. Whether an imprint is required.
3. **Privacy notice.** Whether the indegene.com Privacy Policy covers this microsite (forms, lead scoring, partner portal, first-party analytics), or a site-specific supplement is needed. It must include a CCPA "we do not sell/share" statement, a categories and retention table, and a DPDP grievance officer and Board complaint route.
4. **Cookie Policy text.** Approve `/cookies/` (it carries a Legal placeholder). Confirm that the parent Indegene Cookie Policy link does not contradict "no third-party cookies" on this site.
5. **Retention periods.** For leads (currently a 365-day default), marketing consent records and suppression, analytics events, access and audit logs, backups, and the legal-hold criteria.
6. **International transfers.** The hosting region, transfer mechanism (SCCs or IDTA) and TIA for EU/UK data, plus the DPDP cross-border position.
7. **Processors and DPAs.** For the host, SMTP provider and any future CRM or ESP (Salesforce, HubSpot or Marketo per `crm-adapter.mjs`).
8. **Pharmacovigilance obligation.** Whether Indegene must forward adverse events that arrive through this site to client MAHs, and in what timeframe. Approve the free-text notice wording and the triage route.
9. **Client publicity approvals** for all 19 cases (especially the 5 deck-only cases L01, L03–L06), the oncology "acquired-brand" detail, and the "NET indications" exposure decision.
10. **Claims substantiation.** Release the 115 verify flags, including the $ incremental totals and the "9.5x ROI"-type headline figures, before the production build.
11. **Trademarks.** The mark status of "Indegene Cortex" and Invisage®, analyst-badge wording (ISG, Everest PEAK Matrix®) and usage rights, and the third-party platform-name disclaimer text.
12. **Accessibility statement.** Whether the indegene.com statement covers this site and its conformance claims.
13. **DPDP readiness.** The consent-manager approach and the notice language(s) before the Rules' obligations apply (phased to 2027).
14. **Marketing opt-in mechanics.** Whether double opt-in is required for DE/AT recipients, the "from Indegene" sender scope (group-wide or practice-only), and the subscribe-form wording.
