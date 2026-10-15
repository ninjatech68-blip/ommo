# 05 · Privacy and life-sciences marketing compliance: re-audit

**Re-audit date:** 15 Oct 2026 · **Code:** commit `bf431c0` (after Sprints 1–4) · **Auditor role:** privacy and life-sciences marketing compliance · **Original report:** `docs/audit-2026-10/05-privacy-compliance.md` (13 Oct 2026, **72/100**)

This re-audit uses the same benchmarks, scoring method and report format as the original.

**Owner decisions applied (PLAN-TO-95 §5).** These are not counted as gaps:
- Case publicity approvals are waived.
- External Legal sign-off is waived, because the site ships its own text.
- There is no dependency on Indegene inputs.

Because Legal sign-off is waived, the shipped text was **assessed on its merits**. The original "Legal must confirm" items are now judged on what the site itself says and does.

**Method**
- **Production build** in an isolated folder: `OCO_OUT=reaudit-privacy node src/build.mjs --production`. Result: 45 pages, "0 placeholders, 0 verification flags".
- **Private server** on port 4566. It used `NODE_ENV=production` with a **fresh throwaway `DATA_DIR`**: no copy of `local-data/oco.db` was made or read for data. It ran with a throwaway admin created by `admin-cli create-admin`, and `ADMIN_MFA_REQUIRED=0` so the admin could be driven by script.
- **Synthetic legacy file.** Before first start, a synthetic `leads.jsonl` (2 records) and `notifications.jsonl` were placed in `DATA_DIR`. This tested the import, archive and resurrection path.
- **Scripts** (in `docs/reaudit-2026-10/scripts/`, with raw results in the matching `*-results.json`):
  - `privacy-reaudit.mjs` (Chrome, playwright-core) covers GPC, consent, notices at collection, the browser form's AE notice, the screening matrix through `/api/leads` with real proof of work, the admin review queue, masking and reveal, CSV, Settings, and DSAR log, export and erase.
  - `privacy-reaudit-db.mjs` covers the store level: erasure residue, raw-file bytes, unsubscribe, legacy-file resurrection, and retention across every store with back-dated rows.
  - `privacy-reaudit-followup.mjs` covers residue after closing requests and VACUUM, plus a single delete followed by a variant legacy file.
- **Unit tests:** `node --test tests/*.test.mjs` gave **100 passed, 0 failed, 1 skipped** (101 tests).
- **Clean-up:**
  - The private server was stopped.
  - The temp `DATA_DIR`, logs and the `.out-reaudit-privacy*` build folders were deleted.
  - The live server on :4173 was not touched (`/healthz` ok afterwards).
  - No product code, content or database was changed.

This is a technical compliance review, not legal advice.

---

## 1. Scorecard

The Δ column shows the change since 13 Oct: ▲ improved, = unchanged, ▼ worse.

### 1a. ePrivacy, cookies and consent

| Criterion | Was | Now | Δ | Evidence | To close |
|---|---|---|---|---|---|
| Prior consent: nothing non-essential runs before a choice | Pass | **Pass** | = | 2 pages plus a scroll gave **0** `/api/events` beacons and **0** cookies before a choice. Reject followed by navigation gave **0**. Accept gave beacons. | |
| No third parties | Pass | **Pass** | = | CSP is unchanged (own origin only). The production build has `https://www.indegene.com` and its privacy policy as the only external links on the home page. | |
| Reject is as easy as Accept | Pass | **Pass** | = | Equal-weight buttons in the docked bar, 44 px targets (sprint4-perf-log §5). | |
| Granular categories | Pass (N/A) | **Pass (N/A)** | = | There is one non-essential purpose. | |
| Withdrawal as easy as giving consent | Pass | **Pass** | = | "Cookie settings" reopens the bar. Re-accepting after a reject works (measured). | |
| Re-prompt on expiry or change | Pass | **Pass** | = | `analytics.js:10, 22-27`. | |
| Data sent after acceptance is minimal | Pass | **Pass** | = | Server allow-list (`server.mjs:58-65`). A lead posted from a URL carrying `email=leak%40…` stored only `utm_source` (measured). | |
| GPC / universal opt-out signal | Partial | **Partial** | = | `Sec-GPC: 1` plus `navigator.globalPrivacyControl=true`: the banner still showed and nothing was recorded. `globalPrivacyControl` appears nowhere in `src/` or `server/`. | Treat GPC as Reject in `analytics.js` and say so in the bar (P2-1). |
| Cookie Policy accuracy and completeness | Partial | **Partial** | ▲ | Now lists `oco-consent`, analytics, `oco-profile`, `oco_plogin`/`oco_partner` with lifetimes, the admin cookie, and 365-day form retention. The Legal placeholder is gone. Remaining issues: (1) no period for analytics events, although `retention_events_days` = 396 is now enforced; (2) no period for the partner access log (365 d); (3) the bar title still reads **"Analytics cookies"**, but the site uses `localStorage`; (4) the admin area sets `oco_admin`, `oco_login`, `oco_mfa` and `oco_resume`, but one cookie is described; (5) on HTTPS the names are `__Secure-…`. | Add the two periods. Rename the bar to "Analytics" and bump `consentVersion`. List the admin cookies as one strictly necessary group (P2-5, P2-6). |

### 1b. GDPR / UK GDPR

| Criterion | Was | Now | Δ | Evidence | To close |
|---|---|---|---|---|---|
| Transparency at collection | Partial | **Partial** | ▲ | A two-paragraph `form__notice` renders under **every** lead form: `/contact/`, `/case-studies/` and all case-page download forms (21 forms, measured). It covers who receives the data (the practice), the purpose and routing, **grading A–C and its inputs**, **"Kept for 365 days, then deleted"** (read from the published setting), unsubscribing, links to the Privacy and Cookie Policies, the rights route, and the complaint route (DPB India or the local DPA). Still absent from any site text: the **legal entity** (a "practice" is not a controller), the **lawful basis**, recipients and processors, and transfers. `/privacy/` still goes to the indegene.com policy. | Add a short site-specific privacy section (e.g. on `/trust/` or `/cookies/`) that gives the entity name, the bases (from ROPA §1–6), recipients and processors, the hosting region or transfers line, and the CCPA "no sale or share" line. Link it from the notice (P1-4). |
| Lawful basis is clear and consistent | Partial | **Pass** | ▲ | ROPA states the basis per activity (`docs/backend/ROPA.md:26, 39, 59, 70, 81, 92`): pre-contract or LI for enquiries, consent for analytics and marketing, LI for security logs. The record now shows "**Notice and consent record**" with "**Acknowledged**" (measured on the lead page), so the privacy box is no longer presented as consent. | (Publishing the bases is under transparency above.) A one-paragraph LIA for grading would make this airtight. |
| Consent proof | Pass | **Pass** | ▲ | Stale wording `2025-01-v0` gives **422** (measured). In addition, **consent ledger** rows (HMAC of the email, version, time, form, lead reference) are written in the same transaction as the lead and **outlive lead retention** (measured: the ledger row for a retention-deleted lead remains). | |
| Data minimisation | Partial | **Partial** | ▲ | Fixed: AE or health free text is masked in lists and CSV (see 1e). The browser string is hidden from Editors (`admin-leads.mjs:108`) and absent from CSV (measured). Remaining: the full 200-character user agent is still stored for the lead's 365-day life (`leads.mjs:159`; stored `"userAgent":"ReauditAgent/1.0 (privacy)"`, measured) with no purpose beyond spam review. | Reduce it to the browser family, or drop it after spam review (P2-2). |
| Retention | Partial | **Pass** | ▲ | One daily job (start-up, then 24 h, plus "Run retention now") now covers every store (`privacy.mjs:25-39, 70-82`). Measured with back-dated rows and the real clock (detailed after this table). Settings lists every period and the fixed ones. There is no "pending Legal" wording (measured). | |
| Erasure (Art. 17) readiness | **Fail** | **Partial** | ▲▲ | Fixed: **Data requests → Erase all** is admin-only, needs a confirmation step, and runs as one transaction (measured; detailed after this table). The original resurrection path is closed (`leads.jsonl` is archived after import, and re-copying the same file gives `already: true`). **Residue found:** (1) the erased person's full record stays in `DATA_DIR/backups/leads-imported-*.jsonl.bak` (legacy import archive) until the 365-day archive purge, because `eraseSubject` does not touch archives (measured: `legacy.alice@…` erased, still present in the `.bak`); (2) a **filtered CSV export** writes the search into `audit_log.entity_id` (`q=aestrong%40audit-pharma.example`), and neither erasure nor audit retention removes it (measured, `admin-leads.mjs:213`); (3) a lead removed with the single-lead **Delete** gets no tombstone, so a changed copy of the legacy file (one extra blank line, which gives a new hash) **re-imported it** (`imported: 1`, measured). | Rewrite archive files without the subject's lines on erasure, and list archives in "data held". Log export filters as a hash or field names only, or scrub them on erasure. Tombstone the reference (not the email) on single delete, and have the importer refuse tombstoned references (P1-1). |
| DSAR (access and portability) readiness | Partial | **Pass** | ▲ | A register with type, received, due (+30 d, "Due in 30 days"), who logged and who closed it. The JSON export (attachment, audited `dsar.export`) contains every lead field, **consent timestamps, browser and referrer**, the ledger, outbox, partner account, access log and a backups note. A case-insensitive match found both leads (`dsar.subject@…` and `DSAR.Subject@…`). Gap: the legacy archive files are not searched (see erasure). | Include the archives (as above). |
| Records of processing (Art. 30) | **Fail** | **Pass** | ▲▲ | `docs/backend/ROPA.md` covers 9 activities with purpose, basis, categories, recipients, retention, transfers and security. `docs/backend/DPIA-screening.md` covers the WP248 criteria plus the DPDP SDF check, with re-screen triggers. Both match the code as tested. | |
| Controller/processor roles | Partial | **Partial** | = | ROPA lists the host and SMTP as processors and states that no CRM or ESP is connected. The controller is still "Omnichannel Campaign Operations, a practice of Indegene" (ROPA:12, DSAR export `controller`), not a legal person. The footer says "© 2026 Indegene". There is no DPA reference for the host. | Name the legal entity in ROPA, the export and site text. Record the host DPA once the host is chosen. |
| International transfers | Unknown | **Partial** | ▲ | ROPA:18 records "none by the application; host region decides" and commits to recording SCCs, IDTA or DPDP before go-live. That is reasonable for a host-agnostic Docker build, but it is still open. | Record the region and mechanism at deployment. Add one line to the site privacy section. |
| Security of processing (Art. 32) | Pass | **Pass** | ▲ | `PRAGMA secure_delete = ON` (measured `secure_delete: 1`), `wal_checkpoint(TRUNCATE)` after erasure, admin-only export, TOTP. See 03-security. | |

**Retention, measured.** Rows were back-dated and the job run with the real clock:
- A 500-day-old lead was deleted, and the legal-hold lead was kept.
- The old `events.jsonl` line was deleted, and today's lines were kept.
- The old partner access-log row (IP and UA) was deleted, and the new one was kept.
- In old audit rows, `{ip}` became `{}`, an IP `entity_id` became `NULL`, and a deleted partner's `{name, organisation}` became `{}`.
- The 90-day outbox row was deleted.
- `retention.run` was audited with all counts, periods and the cutoff.

**Erasure, measured.** One "Erase all" run on the test subject:
- Deleted 2 leads, 2 outbox rows and 3 ledger rows. The request then closed and its email was cleared (the notes stay).
- Search afterwards found **"0 leads match"**.
- A new request for the same address showed a tombstone (`tombstoned: true`), and `canSendMarketing` returned false.
- The address appeared in **no table**, and not in the raw `oco.db` or WAL bytes after checkpoint, once the open request was closed.

### 1c. CCPA/CPRA

| Criterion | Was | Now | Δ | Evidence | To close |
|---|---|---|---|---|---|
| Notice at collection | Partial | **Pass** | ▲ | Categories (the form fields and the grading inputs), purpose, retention period and a link to the policy all appear at the point of collection (see 1b). | |
| "Do Not Sell or Share" | Pass (conditional) | **Partial** | ▼ | Nothing is sold or shared: no third-party tags, and alerts carry no PII (measured outbox body). The original Pass depended on Legal confirming the parent policy's statement. With Legal waived, the site's own text must carry it, and **no page says "we do not sell or share"** (grep of the build: 0 hits). | One sentence in the site privacy section and on `/cookies/` (P1-4). |
| Sensitive personal information | Partial | **Pass** | ▲ | Free text is screened, flagged, masked and routed for review (1e). | |
| Honour opt-out preference signals | Partial | **Partial** | = | GPC is not read (1a). | P2-1. |

### 1d. India DPDP Act 2023

| Criterion | Was | Now | Δ | Evidence | To close |
|---|---|---|---|---|---|
| Itemised notice: data, purpose, rights, withdrawal, Board | Partial | **Pass** | ▲ | Fields are itemised by the form itself. The notice gives the purpose and grading, "To access, correct or erase your data, withdraw consent or raise a grievance, use the contact form", and "complain to the Data Protection Board of India…". `privacyofficers@indegene.com` is on `/contact/` and `/trust/`. Minor: the grievance route is a form, not a named officer contact. | Optional: name the grievance contact (the privacyofficers mailbox) in the notice. |
| Consent free, specific, unbundled | Pass | **Pass** | = | Marketing is separate and unticked. Withdrawal works by signed link (1h). | |
| Erasure when the purpose is served | **Fail** | **Partial** | ▲▲ | Retention and DSAR erasure work. The legacy-archive and audit-filter residue remains (1b). | P1-1. |

### 1e. HIPAA-adjacent and pharmacovigilance risk

| Criterion | Was | Now | Δ | Evidence | To close |
|---|---|---|---|---|---|
| No PHI requested | Pass | **Pass** | = | No health fields. | |
| PHI/AE deterrence in free text | Partial | **Pass** | ▲ | Server-side screening (`privacy.mjs:172-225`), measured through `/api/leads` (detailed after this table). | See P1-2 (routing) and P2-11 (recall). |
| Patient-facing content | Pass | **Pass** | = | B2B. There is no patient call to action. | |

**Screening, measured.**
- **Caught (3/3):**
  - "Patient John Doe, DOB …, MRN 12345, rash after taking the drug"
  - "My mother took the tablets and had a bad reaction"
  - "The patient Mary Jones was born on 3 March 1948"
- **Business phrasing not flagged (2/2):** "adverse event reporting workflows and patient support programs" and "a rash of last-minute changes".
- **Missed (2):**
  - "my wife is expecting and felt unwell after the second dose… very sick"
  - a Spanish allergic-reaction report

**On a match:**
- The lead is stored `sensitive` with route `review:pv:…`.
- The **"Review: possible adverse event"** queue lists it (7 rows) with no message text in the list.
- The detail page shows a banner, and the message is masked until **"Show the message"**, which is audited as `lead.reveal`.
- In CSV, 7 messages were masked and no AE text appeared.
- The alert subject is "Review: possible adverse event…", with no contact details or message.
- The visitor sees "this form cannot be used to report side effects…" in the browser success panel (measured).

**Known limit:** a no-JavaScript submission is redirected to `/thanks/` without that notice (sprint3-privacy-log, known limits).

### 1f. Pharma promotional norms

| Criterion | Was | Now | Δ | Evidence | To close |
|---|---|---|---|---|---|
| No product promotion, no named brands or clients | Pass | **Pass** | = | Production build scanned against the 26-term client/brand denylist (`BUILD-LOG.md:98`): **0 hits**. | |
| Claims substantiation | Partial (gated) | **Pass** | ▲ | The production build reports **0 placeholders, 0 verification flags**. Unsourced figures were removed rather than released (sprint-dedup-log, table B). The gate is still in `build.mjs`. | |
| Client publicity consent | Fail | **N/A (owner waiver)** | n/a | Owner decision 3 keeps all 19 cases anonymised and drops the approvals. It is not scored. Residual risk sits with the owner. The anonymisation itself is verified (row 1). | |
| Off-label and indication exposure | Pass | **Pass** | = | Unchanged. Case pages describe operations, not efficacy. | |
| Superlatives | Pass | **Pass** | = | Build grep: no "#1", "best-in-class" or "world's leading". The only "guarantee" is the FAQ that denies it. | |

### 1g. Trademarks, legal links and accessibility statement

| Criterion | Was | Now | Δ | Evidence | To close |
|---|---|---|---|---|---|
| Third-party marks disclaimed | Partial | **Partial** | = | The trademark note renders on `/`, `/ai/`, `/rfp/` and case pages, but is **still missing on `/case-studies/`** (measured `tmNote: false`). | Render `TM_NOTE` there (P2-7). |
| Own and analyst marks | Partial | **Partial** | = | "Indegene Cortex" / "Cortex" appears 5× on `/` and 17× on `/ai/` with no ® or ™. Its mark status is unconfirmed, and with no Indegene inputs it cannot be confirmed. | Use the parent's own styling from indegene.com/platform/cortex verbatim, or add a generic "Indegene and Cortex are trademarks of Indegene" line to the note. |
| Legal links on every page | Pass | **Pass** | = | Footer: Privacy Policy, Cookie Policy, Cookie settings (measured). "Policies" and "Accessibility Statement" were removed under the ≤2–3 indegene.com links decision. | |
| Accessibility statement | Partial | **Partial** | ▲ | The site now ships its own "Accessibility" section on `/trust/` (WCAG 2.2 AA aim, checks, a contact route). It is not linked from the footer, and it gives no conformance status or review date. | Add a footer link to `/trust/#accessibility` plus a status and date line. |
| Imprint / entity identification | Partial | **Partial** | = | There is no registered entity name or address anywhere. `legalName` was deliberately left out of the JSON-LD (sprint4-content-log:13). | Add the entity line if the site targets DE/AT (P2-10). |

### 1h. Admin and partner portal data handling

| Criterion | Was | Now | Δ | Evidence | To close |
|---|---|---|---|---|---|
| Lead storage and access control | Pass | **Pass** | = | Admin-only delete, hold, settings, data requests and browser string. | |
| CSV export governance | Partial | **Pass** | ▲ | Export is **Admin only** (Editors get 403, audited `leads.export_denied`). AE messages are masked, and the audit records the masked count. There is no purpose field and no "without messages" option (minor). | Optional purpose prompt. Fix the filter-in-audit residue (1b). |
| Retention job | Partial | **Pass** | ▲ | All stores are covered, audited every run (1b). | |
| Access logs | Partial | **Partial** | ▲ | Now 365-day retention (measured). The sign-in page still says only "Access is logged", with no mention of IP or browser and no period. | One line: "We log sign-ins and file views (IP address and browser) for security for 12 months." (P2-8). |
| Partner credentials | Pass | **Pass** | = | Unchanged. Erasure of a partner scrubs name, organisation and username from audit entries (`privacy.mjs:289-293`). Delete-partner audit entries keep name and organisation only until audit retention (P2-9, now time-limited). | |

**Unsubscribe and ledger (P1-6), measured.**
- The token has no address in it. A GET shows a confirm button and changes nothing (`canSendMarketing` stays true).
- A tampered token returns **400**. A POST withdraws: the ledger shows `marketing:given → marketing:withdrawn` and `canSendMarketing` becomes false. RFC 8058 one-click POST returns 200.
- Headers are `no-store`, `noindex` and `no-referrer`.
- An erased person who later opts in again is still suppressed, because the tombstone wins. That is conservative and acceptable, but should be documented.

---

## 2. Overall score

**87 / 100** (was 72, **+15**).

Erasure, retention, DSAR, AE/PHI handling, the consent ledger and records of processing went from missing or broken to working and tested. No P0 remains. What keeps the area below 92–95 is residue at the edges of erasure: the legacy archive, export filters in the audit log, and resurrection after a single delete. The site's own privacy text also still lacks the entity, bases, transfers and a "no sale or share" line. GPC is still ignored.

**Scoring method (same as the original):** Pass = 1, Partial = 0.5, Fail or Unknown = 0. Weighted toward the GDPR, erasure and PV rows.
- 13 Oct: 29.5 / 46 criteria-points (64%), which gave 72.
- 15 Oct: 36.5 / 44 (83%; publicity is N/A by owner decision), which gives 87.

---

## 3. Prioritised gaps

### P0: launch blockers
None. The original P0s are closed:
- **P0-1 resurrection:** fixed for re-copied files and for DSAR erasures. The residue is in P1-1.
- **P0-2 publicity:** waived by the owner.
- **P0-3 Legal text:** waived. The site's own text is assessed in P1-4.

### P1

| # | Gap | Fix | Effort |
|---|---|---|---|
| P1-1 | **Erasure residue.** (a) The erased subject's full record stays in `DATA_DIR/backups/leads-imported-*.jsonl.bak` for up to 365 days, and DSAR "data held" does not list it. (b) A filtered CSV export stores the search (e.g. an email) in `audit_log.entity_id`, never scrubbed. (c) Single-lead Delete adds no tombstone, so a changed legacy file re-imports that lead (measured `imported: 1`). | (a) `eraseSubject`: rewrite each archive without lines whose `data.email` matches (temp file + rename), and count them in "data held" and the export. (b) Store `{filters: ['q'], rows}` instead of the query string, or hash `q`. (c) Keep a reference tombstone on Delete (and on retention deletes) and have `importLeadsJsonl` skip tombstoned references. Also delete the live `local-data/backups/*.jsonl.bak` test records now, since they are 4 examplepharma.com test leads. | S |
| P1-2 | **PV routing.** The AE alert goes to the same single alert address with a "placeholder owner: pharmacovigilance / medical review" (`crm-adapter.mjs:52`). There is no record of when a flagged message was reviewed or forwarded, so the day-zero clock is not evidenced. | Add a "Safety review address" setting (falling back to the alert address). On the lead, add "Reviewed: not an AE / forwarded to MAH on <date>", audited. Show the age in the review queue (amber over 1 business day). | S |
| P1-4 | **The site's own privacy text is incomplete.** Since Legal is waived, the site must say these things itself: the legal entity, the lawful bases, recipients and processors, transfers or hosting region, and "we do not sell or share personal information". Today they exist only in ROPA. | Add a "How this site uses personal data" section (on `/cookies/` or `/trust/#privacy`) built from ROPA §1–6, linked from the form notice. | S |

### P2

| # | Gap | Fix | Effort |
|---|---|---|---|
| P2-1 | GPC is not honoured (measured). | Treat `navigator.globalPrivacyControl === true` as Reject. Show "Your browser's privacy signal was applied" in the bar. | S |
| P2-2 | The full UA is stored for 365 days. | Keep the browser family only, or null the UA when the spam review closes. | S |
| P2-5 | The Cookie Policy has no analytics (13-month) or access-log (12-month) period. The admin cookies are listed as one. | Add the periods and a strictly necessary table. | S |
| P2-6 | The bar title is "Analytics cookies". | Change it to "Analytics" and bump `consentVersion`. | S |
| P2-7 | The trademark note is missing on `/case-studies/`. The Cortex mark style is unconfirmed. | Render `TM_NOTE`. Add a generic own-marks line. | S |
| P2-8 | The partner sign-in gives no logging detail or period. | One line (see 1h). | S |
| P2-10 | No entity or imprint. | Add the entity line if DE/AT targeting is intended. | S |
| P2-11 | Screening recall: it missed "expecting… after the second dose… very sick" and non-English reports. A no-JS submission gets no AE notice. | Add terms ("expecting", "felt unwell/sick after", "dose" + illness words) and a small ES/FR/DE/IT term list. Add `/thanks/?review=1`. | S |
| P2-12 | The HMAC key for the ledger and tombstones defaults to a value stored in the same database (`privacy.mjs:86-90`). A database copy then allows email-guess confirmation. | Require `PRIVACY_HMAC_SECRET` in production, as `DOWNLOAD_SECRET` already is. | S |
| P2-13 | The DSAR register keeps free-text **notes** after the request closes ("identity check" details). | Clear or trim the notes on close, or state in the help text that they must not contain personal data. | S |

---

## 4. What is already best-in-class

- **Erasure that holds.** The DSAR flow (find → export JSON → confirm → erase) runs in one transaction, keeps a keyed-hash tombstone and audits with the request reference. `secure_delete` plus a WAL checkpoint means the erased address was absent from the raw database and WAL bytes (measured).
- **One retention job for every store.** It covers leads, archives, access log, audit addresses, analytics events, outbox and sessions, and is audited on every run. The public notice reads the period from the same setting, so the notice cannot drift from the job.
- **AE/PHI handling that suits a pharma vendor site.** It screens, quarantines, masks in lists and CSV, reveals with an audit entry, sends a PII-free alert and tells the visitor this is not a safety channel. The business-language exclusions avoid flagging normal enquiries.
- **Consent ledger and unsubscribe done properly.** Ledger rows are keyed by HMAC and outlive leads. Unsubscribe tokens are signed and carry no address. A link scanner cannot unsubscribe anyone, because GET only confirms. RFC 8058 one-click is supported, and withdrawals are audited.
- **Records in the repo.** ROPA and DPIA screening match the code as tested.
- **Carried over:**
  - No third parties at all, enforced by CSP.
  - True prior consent.
  - Query-string hygiene, with the leak test passing again.
  - Versioned consent proof (422 on stale wording).
  - PII-free alerts.
  - Admin-only export.
  - A production gate that shipped with 0 flags and a 0-hit client denylist.
