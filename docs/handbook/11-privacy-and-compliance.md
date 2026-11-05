# 11. Privacy and compliance

What this covers: which personal data the platform holds and for how long, and how the retention job works. It also covers data subject requests (export and erase), erasure tombstones, the consent ledger and unsubscribe links, adverse-event screening with its safety review workflow, the notices shown at collection, and Global Privacy Control (GPC). It ends with a summary of the Records of Processing Activities (RoPA) and the Data Protection Impact Assessment (DPIA) screening.

> **Legal status.** The legal text on the site uses only what indegene.com already says. `/privacy/` redirects to the Indegene Privacy Policy (`site.policies.privacy`). The cookie page names the Indegene Cookie and Privacy Policies. The free-text notice is the site's existing wording, word for word (comment in [src/lib/privacy-notice.mjs](../../src/lib/privacy-notice.mjs)). **Legal review is pending.** Nothing here is legal advice. The lawful bases and retention periods below are the practice's own records, not confirmed legal positions.

The code is in [server/privacy.mjs](../../server/privacy.mjs) (retention periods, screening, the consent ledger, unsubscribe and data requests), [server/lead-store.mjs](../../server/lead-store.mjs) (the lead store, alerts and the retention job), [server/admin-privacy.mjs](../../server/admin-privacy.mjs) (the data request screens) and [src/templates/forms.mjs](../../src/templates/forms.mjs) (the notices).

## Personal data held

All stores are in `DATA_DIR` on the host: the database `ommo.db` and the file `events.jsonl`. No CRM, email service provider, analytics vendor, tag manager, font host or CDN is connected (`docs/backend/ROPA.md`).

```mermaid
flowchart LR
  F[Public form] -->|POST /api/leads| L[(leads)]
  F --> CL[(consent_ledger: email HMAC only)]
  L -->|alert: reference only| OB[(outbox)] --> SMTP[Shared inbox]
  AN[Analytics, after consent] -->|POST /api/events| EV[events.jsonl: no identifiers]
  PP[Partner portal] --> PL[(partner_access_log)]
  ADM[Admin actions] --> AU[(audit_log)]
  DSR[Data request] --> DS[(dsar_requests)]
  DSR -->|erase| TS[(erasure_tombstones)]
```

| Store | Personal data | Default retention |
|---|---|---|
| `leads` | Name, work email, company, role, topic or scope, timeline, message, page path and `utm_*`, referrer path, browser string, consent record, spam-check results, internal notes | 365 days; leads on legal hold are kept |
| `consent_ledger` | A keyed hash of the email, the consent type, the wording version, given or withdrawn, the time, the source form, the lead reference | Independent of leads; deleted on erasure |
| `outbox` | Copies of alerts (reference, form, group, grade, staff address). Download-link emails also hold the visitor's address. Safety forwards. | 90 days |
| `events.jsonl` | Event name, page path, time, allow-listed parameters. No name, email, IP, user agent, ID or query string. | 396 days (13 months), also capped by `EVENTS_MAX_MB` |
| `users`, `sessions`, `audit_log` | Staff name and email, role, password hash, encrypted TOTP secret, session IP and browser, audit entries | Sessions until they expire; IPs and browsers in audit entries for 365 days, after which the entries are kept without them |
| `partners`, `partner_sessions`, `partner_access_log` | Name, organisation, username, password hash, expiry, sign-in times, session IP and browser, access events with IP and browser | Account until deleted; access log 365 days |
| `dsar_requests` | Reference, type, dates, status, notes, who logged and closed it, outcome. The email address only while the request is open (its hash stays). | Kept as the record |
| `erasure_tombstones` | Keyed hashes of erased addresses and of deleted lead references | Kept |
| `DATA_DIR/backups/*.jsonl.bak` | The legacy wave-1 lead import archive | Same as leads |
| Backups | Copies of all of the above | `--keep-days` (default 30), never longer than the lead period |
| Server logs | Truncated IP (/24 or /48), path without query, status. Emails are replaced by `[email]`. | Not stored by the app (stdout); set host log rotation to 30 days |

Data minimization at collection ([server/leads.mjs](../../server/leads.mjs)):

- Only the page **path** and the `utm_*` parameters are kept from the source URL (`sourcePath`, `utmFrom`).
- The browser string is cut to 200 characters.
- The `privacy` and `marketing` booleans move into the consent record instead of the data.
- Alert emails never contain the visitor's name, email, company or message (`alertMessage`).
- Lead grading (A to C, from role, form, timeline and email domain) only decides the order of follow-up (`qualify`).

## Retention job

One job, `runRetention` in [server/lead-store.mjs](../../server/lead-store.mjs), runs when the server starts and then daily (`createBackend` in [server/backend.mjs](../../server/backend.mjs)). Admins can also start it from Settings with "Run retention now". The job:

1. Deletes leads older than the lead period, except leads on legal hold, and tombstones their references (why `retention`).
2. Deletes legacy import archives older than the lead period (`purgeLeadArchives`).
3. Calls `runStoreRetention` ([server/privacy.mjs](../../server/privacy.mjs)), which:
   - deletes partner access log rows
   - anonymizes old audit entries and redacts search text in old export entries (`anonymizeOlderThan`, `redactExportSearches`)
   - deletes outbox rows
   - deletes expired admin and partner sessions
   - rewrites `events.jsonl` without old lines (`purgeEvents`)
4. Saves `retention_last_run` and `retention_last_result`, and writes audit `retention.run` with the counts, the periods and the lead cutoff.

Published content, publish history, releases and media are never touched.

Admins set the periods in **Admin > Settings > Retention**, as whole days from 1 to 3650 (`RETENTION`):

| Setting key | Store | Default |
|---|---|---|
| `lead_retention_days` | Leads (and archives) | 365 |
| `retention_access_log_days` | Partner access log | 365 |
| `retention_audit_ip_days` | Addresses in the audit log | 365 |
| `retention_events_days` | Analytics events | 396 |
| `retention_outbox_days` | Alert outbox | 90 |
| `retention_logs_days` | Server logs and CSP reports (`external`: recorded for reference only, applied by the host) | 30 |

SQLite runs with `PRAGMA secure_delete = ON` ([server/db.mjs](../../server/db.mjs)), so deleted rows are overwritten with zeros.

## Data requests: export and erase

The Admin workflow is described in [07-admin-cms.md](07-admin-cms.md#data-requests-adminleadsrequests-a). Its rules:

- **Register.** Each request gets a reference `DSR-YYMMDD-XXXX` and a type (`access`, `erasure`, `rectification`, `objection` or `other`), and is due **30 days** after receipt (`DSAR_DUE_DAYS`). Overdue requests, and requests due within 7 days, are highlighted (`dueState`).
- **Find** (`findSubject`). An exact, normalized (lower-case, trimmed) match on the email across:
  - leads (`repo.leads.byEmail`)
  - the consent ledger (by hash)
  - the outbox (by lead reference or address)
  - a partner account whose username equals the email, and its access log
  - the legacy import archive files
  - tombstones

  Analytics events hold no identifier, so they cannot be linked to a person.
- **Export** (`subjectExport`). A JSON file containing:
  - the request
  - the controller ("Omnichannel Marketing & Media Operations, a practice of Indegene")
  - the leads, with every field, consent and source
  - the consent ledger
  - the alert emails
  - the partner account and access log
  - the archived records
  - a note that backups age out within the lead period

  Audit: `dsar.export`.
- **Erase** (`eraseSubject`). One transaction that hard-deletes:
  - the leads (except those on legal hold, which are reported back)
  - their outbox rows
  - the consent ledger rows
  - the partner account and its access log, scrubbing the partner from audit entries (`erased:<reference>`)
  - the matching lines in the archive files

  It adds a tombstone for the email hash and for each deleted lead reference, redacts export search text, and writes audit `dsar.erase` with the counts. Afterward it runs `PRAGMA wal_checkpoint(TRUNCATE)` so that no copy remains in the write-ahead log.
- **Close.** Closing a request clears the email address from the register.

## Erasure tombstones

Table `erasure_tombstones` holds HMAC-SHA256 hashes keyed by `PRIVACY_HMAC_SECRET` (`privacySecret`):

- `email|<address>`, added at erasure. `canSendMarketing` returns false for a tombstoned address, and the legacy importer refuses records for that address.
- `lead-ref|<reference>`, added for every deleted lead: a manual delete, a retention delete or an erasure (`tombstoneLeadRefs`). A deleted lead can therefore never come back from a changed or restored copy of `leads.jsonl`. The reference is hashed rather than the email, so the same person can still send a new enquiry later.

The legacy `leads.jsonl` is imported at most once. The file's SHA-256 is recorded, and the file is moved to `DATA_DIR/backups/` (`importLeadsJsonl`).

## Consent ledger and unsubscribe

- **Ledger.** When a lead is stored, `recordLeadConsent` writes one `given` row per consent (privacy notice acknowledgement, marketing opt-in) with the wording version, source form and lead reference. It is written in the same transaction as the lead. The ledger keeps a keyed hash of the email, never the address, and it outlives the lead.
- **Wording versions.** The form sends `privacyVersion`, and the API refuses a lead whose version differs from the **published** `site.consentText.version`. Changing the wording in the content editor requires a new version (`siteConsentProblems`). See [07-admin-cms.md](07-admin-cms.md#change-the-form-consent-wording-admin).
- **Marketing opt-in.** It is a separate checkbox, unticked by default. `nurture` is true only when `marketing === true`. The subscribe form cannot be sent without it.
- **Unsubscribe.** `unsubscribeUrl(baseUrl, secret, email)` builds `/api/unsubscribe?token=<hash>.<sig>`. The token contains no address and does not expire. A GET shows a confirmation button, so link scanners never unsubscribe anyone. A POST, including an RFC 8058 one-click POST, records `withdrawn` (`withdrawMarketing`) and audit `consent.withdrawn`.
- **Before any marketing send**, code must call `canSendMarketing(repo, secret, email)`. It returns true only when the latest marketing entry is `given` and the address has no tombstone. No email service is connected yet, so the platform sends no marketing email today.

## Adverse-event screening and safety review

An adverse event is a side effect or other unwanted reaction to a medicine. Visitors are told not to report them through these forms, but some may, so the free text is screened.

**Screening** (`screenText` and `screenSubmission` in [server/privacy.mjs](../../server/privacy.mjs)) runs on every textarea field, plus `message`, at submission time. The heuristic is tuned to catch rather than to miss:

- **Strong terms:** side effect, adverse event or reaction, allergic reaction, rash, hospitalized or taken to hospital, overdose, pregnancy, anaphylaxis.
- **Weak terms** (adverse, reaction, symptoms) count only next to personal medical context, such as "took", "dose", "my mother" or "I had".
- **Health-data patterns:** date of birth, birth-date-like dates (years 1900 to 2015), record numbers (MRN, NHS number and so on), and "patient" followed by a capitalized name.
- **Business phrases** such as "adverse event reporting" or "side-effect data" are removed before matching, so normal business enquiries are not flagged.

The result stores labels only, never the matched text. A match:

- stores the lead with `sensitive: true` and a `screening` record listing the fields and labels
- prefixes the route with `review:pv:`
- masks the text with `MASKED_TEXT` in lists and CSV exports (`maskedData`)
- sends the alert to the safety review address with the subject "Review: possible adverse event in …"
- returns `review: "sensitive"` and `notice: SENSITIVE_NOTICE` to the visitor, so the form shows that notice

**Safety review workflow** (Admin > Leads > "Review: possible adverse event"; details in [07-admin-cms.md](07-admin-cms.md#leads-adminleads-e-a)):

1. Open the lead. The message is hidden, and the warning names what matched.
2. "Show the message" reveals it. Each viewing is audited as `lead.reveal`.
3. Record the outcome: `not_ae` or `possible_ae` (audit `lead.pv_review`).
4. "Forward" sends the reference and an admin link only to the safety review address (`pv_review_to`, or the lead alert address when that is empty). Each attempt is recorded on the lead, in the outbox (kind `pv_forward`) and in the audit log (`lead.pv_forward`).
5. Follow your pharmacovigilance procedure (forwarding to the product's manufacturer within the agreed time) before any sales follow-up. The admin text says this, but the procedure itself is outside the platform. Its owners and deadlines are not determined from the code.

## Notices at collection

- **Free-text notice** (`FREE_TEXT_NOTICE` in [src/lib/form-schema.mjs](../../src/lib/form-schema.mjs)), under every textarea and linked with `aria-describedby`: "Please do not include patient information or other health data. To report a side effect or product complaint, contact the product's manufacturer or your local regulator."
- **Sensitive notice** (`SENSITIVE_NOTICE` in [src/lib/privacy-notice.mjs](../../src/lib/privacy-notice.mjs)), shown after a flagged submission. It adds one sentence ("Your message may mention a side effect or health information. We have received it, but this form cannot be used to report side effects.") before the free-text notice.
- **Layered notice** under each form (`collectionNotice` in [src/templates/forms.mjs](../../src/templates/forms.mjs)). It says:
  - who receives the details and why
  - that enquiries are graded A to C and why
  - the retention period ("Kept for N days, then deleted")
  - the marketing line when the form has the opt-in
  - links to the Privacy Policy and the Cookie Policy
  - the contact form route for access, correction, erasure, withdrawal and grievances
  - that a complaint can go to the Data Protection Board of India or a local authority
- **Retention in the notice.** N comes from `leadRetentionDays()`, which reads `lead_retention_days` from `DATA_DIR/ommo.db` (read-only) at build time. `LEAD_RETENTION_DAYS` overrides it, and the default is 365. A changed retention period therefore reaches the forms at the next publish.
- **Cookie page** (`/cookies/`, `legalPage` in [src/templates/pages-evaluate.mjs](../../src/templates/pages-evaluate.mjs)) lists:
  - `ommo-consent`: the consent choice, asked again after 12 months
  - `ommo-profile`: the optional "remember me" details, kept 90 days
  - `ommo_plogin` and `ommo_partner`: partner sign-in cookies
  - `ommo_admin`: the staff admin cookie
  - that form details are deleted after 365 days. This sentence is hard-coded in the template, not read from Settings.

## Global Privacy Control (GPC)

GPC is a browser signal that tells sites the visitor opts out of tracking. The platform honors it in two places:

- **Browser.** [src/assets/js/analytics.js](../../src/assets/js/analytics.js) treats `navigator.globalPrivacyControl === true` as "denied" whatever was stored. It sets `data-gpc="1"`, skips the banner and sends nothing.
- **Server.** `POST /api/events` returns 204 and records nothing when the request carries `Sec-GPC: 1`, even if a script sends events ([server/server.mjs](../../server/server.mjs)).

Analytics also starts with consent denied by default (`gtag('consent', 'default', …)`), and nothing leaves the browser before the visitor makes a choice.

## RoPA and DPIA screening (summary)

**RoPA**: [docs/backend/ROPA.md](../backend/ROPA.md). This is the practice's Art. 30 record (GDPR and UK GDPR, India DPDP Act 2023 s.8, CCPA/CPRA categories). It was last reviewed on 14 October 2026. It records nine processing activities:

1. enquiry and download forms
2. the consent ledger and suppression
3. the alert outbox
4. first-party analytics
5. admin accounts and the audit log
6. the partner portal
7. the data requests register
8. server logs and security reports
9. backups

For each activity it gives the purpose, the lawful basis, the categories, the recipients, the retention and the store. The lawful basis for leads is responding to the person's request; the privacy checkbox records that the notice was read and is not the basis. Analytics relies on consent. Processors are the host and, when configured, the SMTP provider. The application makes no transfers; the host region must be recorded before go-live.

**DPIA screening**: [docs/backend/DPIA-screening.md](../backend/DPIA-screening.md), dated 14 October 2026. It applied the WP248 and DPDP criteria. Only two criteria apply, and only in a limited way: lead grading (1) and possible health data in free text (4). Its conclusion is that a **full DPIA is not required** for the processing as it stands. It lists residual risks, all rated Low after controls. It also lists **triggers for a full DPIA**:

- connecting a CRM or email service, or sending marketing email
- adding any third-party tag, pixel, font or embed
- asking for health or patient data, or offering the forms to patients
- enriching lead data
- automated decisions or AI processing of lead content
- a hosting region that creates a new international transfer

Update both documents whenever a form, store, processor or retention period changes, as the RoPA itself requires.
