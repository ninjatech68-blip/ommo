> **Compliance record. Summary and context: docs/handbook/11-privacy-and-compliance.md.**

# Records of processing activities (RoPA)

**Owner:** Omnichannel Marketing & Media Operations, a practice of Indegene (the controller for this site, its admin and its partner portal).
**Status:** the practice's own record, kept with the code. Last reviewed 14 Oct 2026 (Sprint 3). Review it when a form, a store, a processor or a retention period changes.
**Basis:** GDPR / UK GDPR Art. 30, India DPDP Act 2023 s.8, CCPA/CPRA notice-at-collection categories. Data map source: `docs/audit-2026-10/05-privacy-compliance.md` §4, checked against the code.

Retention periods marked *(Settings)* are set by an Admin in Admin › Settings › Retention and applied by one daily job (`server/lead-store.mjs` `runRetention` → `server/privacy.mjs` `runStoreRetention`). Each run is audit-logged (`retention.run`) with its counts. The defaults are listed below.

## Common to every activity

| Item | Record |
|---|---|
| Controller | Omnichannel Marketing & Media Operations, a practice of Indegene. Contact and grievance route: the site's contact form (`/contact/?topic=other`). |
| Rights handling | Admin › Leads › Data requests: find by email → export JSON → erase, with a register and a 30-day due date (`server/admin-privacy.mjs`). |
| Hosting | Self-contained Docker image on the practice's chosen host (`deploy/`, `Dockerfile`). All stores are in `DATA_DIR` on that host. |
| Security (Art. 32) | Owner-only `DATA_DIR`; scrypt password hashes; TOTP for Admins; server-side sessions, HttpOnly SameSite cookies, `Secure` on HTTPS; CSRF tokens; rate limits and lockout; strict CSP with no third-party hosts; audit log of admin actions; `secure_delete` on SQLite; least privilege (Editors cannot export, delete or see browser strings). See `docs/backend/SECURITY-REVIEW.md`. |
| Processors | The host (infrastructure) and, when configured, the SMTP provider (alert emails carry no personal data). No CRM, ESP, analytics vendor, tag manager, font or CDN is connected; the CRM adapter refuses unauthorised vendors (`server/crm-adapter.mjs`). |
| Transfers | None by the application. The host's region decides where `DATA_DIR` sits; if it is outside the visitor's region, the transfer mechanism (SCCs/IDTA, DPDP cross-border rules) is recorded here before go-live. |
| Profiling | Lead grading (A–C) from role, request type, timeline and email domain, used only to order follow-up. No automated decision with legal or similar effect. |

## 1. Enquiry and download forms (leads)

| Item | Record |
|---|---|
| Purpose | Answer the enquiry or deliver the requested document; route it to the right practice team; grade it to order follow-up. |
| Lawful basis | Responding to a request the person made (pre-contract steps / legitimate interests; DPDP s.7(a) voluntarily provided). The privacy box records that the notice was read, it is not the basis. |
| Data subjects | Business contacts at life-sciences companies and agencies. |
| Categories | Name, work email, company, role, topic or scope, timeline, free-text message, page and campaign parameters (path and `utm_*` only), referrer path, browser string, consent record (wording version and time), spam-check results. |
| Special categories | Not requested. Free text is screened for adverse-event and health terms; matches are stored flagged `sensitive`, hidden in lists and exports, and routed to the "Review: possible adverse event" queue (`server/privacy.mjs`). |
| Recipients | Practice staff with admin accounts (Admins: everything; Editors: lead by lead, no export, no browser string). The shared alert inbox gets the reference, form, group and grade only. |
| Retention | 365 days *(Settings: Leads)*, then deleted; legal hold suspends deletion for a named lead. Archived import files follow the same period. |
| Store | `DATA_DIR/ommo.db` table `leads`. |

## 2. Consent ledger and marketing suppression

| Item | Record |
|---|---|
| Purpose | Proof of what notice and marketing wording each person accepted, when, and from which form; honour withdrawals; suppress marketing sends. |
| Lawful basis | Legal obligation to demonstrate consent (GDPR Art. 7(1), DPDP s.6(10)); legitimate interests for suppression. |
| Categories | Keyed hash (HMAC-SHA-256, server secret) of the email address, consent type (privacy/marketing), wording version, given/withdrawn, time, source form, lead reference. No address, name or message. |
| Recipients | Admins (through data requests only). |
| Retention | Independent of leads, so proof survives lead deletion. Deleted on an erasure request; a hashed tombstone then keeps the person suppressed and out of re-imports. |
| Store | `ommo.db` tables `consent_ledger`, `erasure_tombstones`. Unsubscribe: `/api/unsubscribe?token=` (signed token, no address in the URL; GET confirms, POST withdraws). Any future send must call `canSendMarketing()`. |

## 3. Alert outbox

| Item | Record |
|---|---|
| Purpose | Show Admins whether lead alerts were sent. |
| Categories | Lead reference, form, offer group, grade, alert address (staff), delivery status. |
| Retention | 90 days *(Settings: Alert outbox)*. |
| Store | `ommo.db` table `outbox`. |

## 4. First-party analytics events

| Item | Record |
|---|---|
| Purpose | Understand which pages and forms work (aggregate). |
| Lawful basis | Consent (cookie banner; nothing is sent before a choice; withdrawal from the footer). |
| Categories | Event name, page path, time, allow-listed parameters. No name, email, IP address, user agent, cookie ID or query string. Not linkable to a person, so not returned in access requests. |
| Recipients | None outside the practice; no vendor. |
| Retention | 13 months (396 days) *(Settings: Analytics events)*, then deleted line by line; also capped at `EVENTS_MAX_MB`. Browser storage: consent choice 12 months; optional "remember me" profile 90 days, on the visitor's device. |
| Store | `DATA_DIR/events.jsonl`. |

## 5. Admin accounts and audit log

| Item | Record |
|---|---|
| Purpose | Secure administration of the site; accountability for changes. |
| Lawful basis | Legitimate interests (security, accountability). |
| Data subjects | Practice staff with admin accounts. |
| Categories | Name, work email, role, password hash, TOTP secret (encrypted), sessions (IP, browser), audit entries (who, what, when; IP for sign-ins). |
| Retention | Sessions: deleted once expired (8 h absolute, 30 min idle). Audit entries kept; IP addresses and browsers removed after 12 months *(Settings: Addresses in the audit log)*. Accounts: while the person needs access. |
| Store | `ommo.db` tables `users`, `sessions`, `audit_log`, `settings`. |

## 6. Partner portal

| Item | Record |
|---|---|
| Purpose | Give named partners access to assigned documents; protect them. |
| Lawful basis | Legitimate interests / contract with the partner organisation. |
| Categories | Name, organisation, username (may be an email), password hash, expiry, sign-in times; sessions (IP, browser); access log (sign-ins, failures, file views with IP and browser). |
| Recipients | Admins. |
| Retention | Account: until deleted by an Admin or erased on request. Access log: 12 months *(Settings: Partner access log)*. Sessions: deleted once expired. Audit entries about a deleted partner lose name and organisation after 12 months, or at once on erasure. |
| Store | `ommo.db` tables `partners`, `partner_sessions`, `partner_access_log`. |

## 7. Data subject requests register

| Item | Record |
|---|---|
| Purpose | Track and evidence rights requests and their deadlines. |
| Lawful basis | Legal obligation. |
| Categories | Request reference, type, date received, due date, status, notes, who logged and closed it, outcome counts; email address only while open (then cleared; the keyed hash stays). |
| Retention | Kept as the record of requests. |
| Store | `ommo.db` table `dsar_requests`. |

## 8. Server logs and security reports

| Item | Record |
|---|---|
| Purpose | Operate and secure the service. |
| Categories | Access lines with truncated IP (/24, /48), path without query, status, timing; CSP violation reports reduced to directive, origin and path (no personal data). Emails in log messages are replaced by `[email]`. |
| Retention | Not stored by the application (standard output). Host/container log rotation set to 30 days *(Settings: Server logs and CSP reports, recorded for reference)*. |

## 9. Backups

| Item | Record |
|---|---|
| Purpose | Restore after failure. |
| Categories | Copies of `ommo.db`, uploads, releases and `events.jsonl`. |
| Retention | `--keep-days` (default 30) and never longer than the lead period (`docs/backend/RUNBOOK.md` §5). An erasure reaches backups when they age out; data requests replies say so. |
| Store | `DATA_DIR/backups/` and any off-host copy (same limits). |
