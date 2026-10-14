# Sprint 3 privacy log (14 Oct 2026)

Scope: PLAN-TO-95 §3 Sprint 3, data-protection stream, under the §5 owner decisions (no Indegene inputs; our own records, no "pending Legal"). Evidence: `05-privacy-compliance.md` P1-1, P1-2, P1-3, P1-4, P1-5, P1-6 and P2-3, P2-8 (partly), P2-9; `03-security.md`. No new npm dependencies; CSP unchanged (no inline code, no new hosts). Node 24.21.0. Not committed (the lead commits after integration).

## Summary

| # | Deliverable | Status | Where |
|---|---|---|---|
| 1 | Retention for every store, set in Settings, one daily audited job | Done | `server/privacy.mjs` (`RETENTION`, `runStoreRetention`, `purgeEvents`), `server/lead-store.mjs` (`runRetention`), `server/admin-leads.mjs` (Settings), `server/db.mjs` |
| 2 | Data requests: find → export JSON → erase, register with due dates | Done | `server/admin-privacy.mjs` (new), `server/privacy.mjs`, `server/db.mjs` |
| 3 | Consent ledger, unsubscribe, suppression helper | Done | `server/privacy.mjs`, `server/lead-store.mjs`, `server/server.mjs` (`/api/unsubscribe` only) |
| 4 | Adverse-event / health-data screening | Done | `server/privacy.mjs`, `server/leads.mjs`, `server/admin-leads.mjs`, `server/crm-adapter.mjs`, `src/assets/js/forms.js`, `src/templates/forms.mjs` |
| 5 | Notice at collection | Done | `src/templates/forms.mjs`, `src/lib/privacy-notice.mjs` (new), `src/assets/css/v4-platform.css` |
| 6 | RoPA and DPIA screening | Done | `docs/backend/ROPA.md`, `docs/backend/DPIA-screening.md` (new); `docs/backend/ADMIN.md` updated |
| Tests | New suite + e2e extension | Done | `tests/privacy.test.mjs` (9 tests), `tests/admin-e2e.mjs` (+19 checks), `tests/unit-wave2.test.mjs` (2 assertions renamed) |

## Schema (migration 3, append-only)

`leads.sensitive`, `leads.screen_json`, indexes on `leads(sensitive)` and `leads(email)`; new tables `consent_ledger`, `dsar_requests`, `erasure_tombstones`. `PRAGMA secure_delete = ON` on every connection (P2-3), plus `wal_checkpoint(TRUNCATE)` after an erasure. New repo functions: `sessions/partnerSessions.purgeExpired`, `audit.anonymizeOlderThan`, `audit.scrubEntity`, `leads.byEmail`, `leads.countSensitive`, `outbox.forSubject/deleteIds`, `accessLog.purgeOlderThan/deleteForPartner`, `consent.*`, `dsar.*`, `tombstones.*`.

## 1. Retention (P1-1)

| Store | Setting key | Default | Action |
|---|---|---|---|
| Leads, archived import files | `lead_retention_days` | 365 d | delete (legal hold kept) |
| Partner access log | `retention_access_log_days` | 365 d | delete rows |
| Audit log addresses | `retention_audit_ip_days` | 365 d | remove `ip`/`ua` (and a deleted partner's `name`/`organisation`, P2-9) from the diff, null IP entity ids; rows kept |
| Analytics events | `retention_events_days` | 396 d (13 months) | delete lines in `events.jsonl` (temp file + rename) |
| Alert outbox | `retention_outbox_days` | 90 d | delete rows (was tied to the lead period) |
| Server logs / CSP reports | `retention_logs_days` | 30 d | not stored by the app (stdout); recorded for the host's rotation |
| Admin + partner sessions | — | at expiry | delete |

One job (`runRetention`), at start-up and every 24 h, also from "Run retention now". Every run writes `retention.run` to the audit log with all counts, the periods and the lead cutoff (previously only runs that deleted something, as `leads.retention`). It never touches content, publish history, releases or media. The Settings page shows every period with help text, a "Fixed periods" list (sessions, ledger, register, tombstones, backups) and the last run's counts.

## 2. Data requests (P1-3)

Admin only, `/admin/leads` → **Data requests** (`/admin/leads/requests`; the button shows the number of open requests). Log a request: email, type (access, erasure, correction, objection, other), date received (not in the future), notes. Due date = received + 30 days; the register shows "Due in N days" (amber at 7 days or less) and "Overdue by N days" (red), with who logged and who closed it. The request page lists what is held: leads (exact, case-insensitive email), consent ledger, alert outbox rows, partner account and access log. Analytics events are explained as not linkable (no identifier stored).
- **Export JSON**: an attachment download with every lead field (including consent times, browser string and referrer, which the CSV lacked), ledger, outbox, partner account and access log, plus a note on backups. Audit `dsar.export`.
- **Erase all**: a confirmation page first ("Yes, erase permanently" carries the request reference). It hard-deletes leads (legal hold kept and reported), outbox rows, ledger rows, partner account and access log. It scrubs name, organisation and username from partner audit entries (the id is replaced by `erased:<ref>`), adds a hashed tombstone, audits `dsar.erase` with the reference and counts, then closes the request.
- Closing a request (completed or closed without action) clears the address from the register; the hash, dates, outcome and handler stay.
- **Tombstones**: `importLeadsJsonl` refuses records for a tombstoned address, which closes the resurrection gap in audit P0-1 for erasures too. Tombstoned people are also suppressed for marketing.

## 3. Consent ledger (P1-6)

Each lead writes one ledger row per consent given (privacy notice acknowledgement, marketing opt-in) in the same transaction as the lead. A row holds the HMAC-SHA-256 of the normalised email under `PRIVACY_HMAC_SECRET` (or a random key generated once and kept in settings), the wording version, given or withdrawn, the time, the source form and the lead reference. Imported leads are written too. The ledger survives lead retention (tested). `unsubscribeToken`/`unsubscribeUrl` give `<hash>.<sig>` tokens: no address in the URL, cannot be forged, no expiry. `/api/unsubscribe?token=` returns 400 for a bad token, shows a confirmation button on GET (link scanners cannot unsubscribe anyone) and records the withdrawal on POST (also RFC 8058 one-click), with audit `consent.withdrawn`. It is rate-limited to 30 per IP per 10 minutes, and the page is `noindex`, `no-referrer` and `no-store`. `canSendMarketing()` / `isSuppressed()` must gate any future send: true only with a standing opt-in and no tombstone. The detail page's "Consent record" is relabelled "Notice and consent record", and the privacy box shows as "Acknowledged" (audit 1b: it is not the lawful basis).

## 4. Adverse-event / health-data screening (P1-2)

`screenText()`:
- **Strong AE terms:** side effect, adverse event/reaction, allergic reaction, rash, hospitalised (or admitted/rushed to hospital/ER), overdose, pregnant/pregnancy, anaphylaxis.
- **Weak terms:** adverse, reaction, symptoms. These count only with personal medical context (took, dose, tablets, injection, prescribed, "my mother", "I had"…).
- **PHI:** DOB or "date of birth"; dates with a birth-plausible year (1900–2015) in numeric, ISO or written form; MRN, medical record, patient ID, hospital/NHS number with a digit-bearing value; "patient" followed by a capitalised name (`Patient John Doe`, `Patient: Mrs Smith`), excluding business nouns (patient support, services, engagement…).
- **Excluded first:** business phrases such as "adverse event reporting", "side-effect data processes", "a rash of", "rash decisions".

On a match:
- **Storage:** the lead is stored with `sensitive=1`, `screening={ae,phi,fields}` (labels only, never matched text) and route `review:pv:<route>`. `ownerFor` maps it to a pharmacovigilance/medical review placeholder.
- **Alert:** the inbox gets an alert whose subject starts "Review: possible adverse event…" plus a review-first line, still with no PII. This is sent even if the lead is also a spam suspect.
- **Admin lists and detail:** the inbox has a "Review: possible adverse event (N)" queue (`?queue=pv`) and a red pill. Free text is never in the list. The detail page shows a warning banner with the matched categories; the message is masked until "Show the message", which re-renders it and audits `lead.reveal` (who, which lead, fields; no text).
- **CSV:** the message is masked, a "Possible adverse event or health data" column is added, and the export audit records how many were masked.
- **Visitor:** the JSON response carries `review:'sensitive'` and `notice`. `forms.js` shows the notice in the success panel. It is the existing site wording (`FREE_TEXT_NOTICE`, word for word) after one sentence saying the form cannot take side-effect reports. No phone or email is invented.

Unit tests: 13 positives, 10 negatives (business safety talk, "patient support programs", "rash of last-minute changes", future dates, empty).

## 5. Notice at collection (P1-4)

Under every public form (`leadForm`), a two-paragraph `form__notice` (role note) replaces the old fine print:
- **Who and why:** "Omnichannel Campaign Operations, a practice of Indegene receives these details to answer your request and route it to the right team."
- **Grading:** "We grade enquiries (A to C) from your role, request and email domain, only to decide the order of follow-up."
- **Retention:** "Kept for N days, then deleted." N is read at build time from the published database setting (`lead_retention_days`; `LEAD_RETENTION_DAYS` override; default 365), via the read-only `src/lib/privacy-notice.mjs`.
- **Marketing:** a line about unsubscribing when the form has the opt-in.
- **Links:** the Privacy Policy (named, not linked twice when the consent label links it) and `/cookies/`.
- **DPDP grievance route:** "To access, correct or erase your data, withdraw consent or raise a grievance, use the contact form", plus "complain to the Data Protection Board of India or your local data protection authority".

A changed retention setting reaches the notice at the next publish (stated in the Settings help).

## 6. Records

`docs/backend/ROPA.md`: nine activities (forms/leads, consent ledger, outbox, analytics, admin and audit, partner portal, data requests register, logs, backups) with purpose, basis, categories, recipients, retention, transfers and security. `docs/backend/DPIA-screening.md`: the WP248 criteria plus the DPDP Significant Data Fiduciary check. Result: a full DPIA is not required now; the record has a risk/control table and triggers for a full DPIA (CRM/ESP, tags, health data, enrichment, AI, new transfer). Both are written as the practice's own records.

## Verification

- `node --check` on every touched file: clean.
- `node --test tests/privacy.test.mjs`: 9/9.
- `node --test tests/*.test.mjs`: 93 passed, 2 failed, 1 skipped. Both failures are outside this stream and come from the admin UX squad's concurrent, uncommitted edits:
  - `unit.test.mjs` "hidden cases … blocked while referenced": `server/publish.mjs` now says "still shown on" instead of "hidden but still referenced".
  - `unit.test.mjs` "admin routes … anonymous POST refused": `server/admin.mjs` session changes.
- `tests/admin-e2e.mjs`: the full run currently stops in the UX squad's publish section ("publish page lists the draft change", then a click timeout) before reaching the leads steps. A temporary copy without the case/publish and partner sections (deleted after use), on its own port and build: **58/58**, including all new privacy checks (notice on /contact/, sensitive lead, review queue, banner, reveal, CSV masking, data request log/export/erase/register, audit entries).
- `npm run ci:full`: see the final section below.

## Known limits / follow-ups

- No-JavaScript submissions are redirected to `/thanks/`, which does not show the sensitive-message notice. The lead is still flagged and masked. A `/thanks/?review=1` variant would need a template change.
- The screening is a heuristic: it will over-flag some messages (by design) and cannot catch every phrasing or language. Review the queue weekly.
- Not done here (owned elsewhere or Sprint 4 privacy): GPC (P2-1), cookie policy table (P2-5), banner title (P2-6), partner sign-in notice line (P2-8).

## CI result (`node scripts/ci.mjs --qa`, Node 24.21.0, 14 Oct 2026)

| Step | Result |
|---|---|
| syntax (91 files) | pass |
| unit + security tests | **pass** (includes `tests/privacy.test.mjs`; the two UX-squad unit failures above were fixed on their side by the time of this run) |
| production build (isolated) | pass |
| restore drill | pass (migration 3 applies on restore) |
| admin + partner e2e | FAIL, 34/37: stops at "publish page lists the draft change" / "baseline release offered for rollback" and a click timeout in the publish section (UX squad's in-progress publish progress work: `server/publish.mjs`, `server/admin-views.mjs`). The run does not reach the leads or privacy steps. Those pass 58/58 in the isolated copy described above. |
| offer-scroll e2e | pass |
| public QA (qa.mjs, Chrome + Edge) | 142/143. The one failure is "Offer panels /what-we-do/ at 1440: sliding panels stay inside the row" (items end at 1353 px, row at 1264 px). That is the offer accordion layout; the page has no lead form, and this stream's CSS only targets `.form__notice` / `.form__review`. Not ours. Contact-form submission and "no CSP violations" pass in both browsers. |
| SBOM, npm audit | pass, 0 vulnerabilities |

To re-check once the UX squad lands: `npm run ci:full` should then pass end to end, since every privacy assertion is already green.
