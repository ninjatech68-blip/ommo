> **Compliance record. Summary and context: docs/handbook/11-privacy-and-compliance.md.**

# DPIA screening

**Owner:** Omnichannel Marketing & Media Operations, a practice of Indegene. This is the practice's own screening record, kept with the code.
**Scope:** public site forms, first-party analytics, admin backend, partner portal, backups. **Date:** 14 Oct 2026 (Sprint 3). Repeat when a new purpose, data category, vendor or technology is added (for example a CRM, an email service or a third-party tag).
**Inputs:** `docs/backend/ROPA.md`, `docs/audit-2026-10/05-privacy-compliance.md`, `03-security.md`.

## 1. Screening questions (GDPR Art. 35(3), EDPB WP248 criteria, DPDP)

| # | Criterion | Applies? | Notes |
|---|---|---|---|
| 1 | Evaluation or scoring, including profiling | Limited | Leads are graded A–C from role, request and email domain to order follow-up. No effect on the person beyond the order of the reply. |
| 2 | Automated decision with legal or similar effect | No | Grading never refuses or changes a service. Spam checks keep doubtful leads for human review, they do not drop them. |
| 3 | Systematic monitoring | No | Analytics run only after consent, carry no identifier and cannot follow a person. Partner access logging covers named partners' own use of the portal, with notice. |
| 4 | Sensitive or highly personal data | Possible, not sought | Forms ask no health questions. Free text could carry health or adverse-event data; it is screened, flagged, hidden in lists and exports, and the visitor is told the form is not a safety channel. |
| 5 | Large scale | No | B2B enquiries in the hundreds per year; a few dozen partners. |
| 6 | Matching or combining datasets | No | Leads are not enriched or merged with other sources. |
| 7 | Vulnerable data subjects | No | Business contacts. The site has no patient call to action. |
| 8 | Innovative technology | No | Standard web forms and a SQLite database. No AI processing of personal data. |
| 9 | Prevents exercising a right or using a service | No | Rights are handled through the contact form and the data requests register. |
| 10 | Transfers outside the region | Depends on hosting | No transfer by the application. Recorded in the RoPA once the host region is fixed. |
| DPDP | Significant Data Fiduciary indicators (volume, sensitivity, risk to rights) | No | Small volume of business contact data. |

**Result:** two criteria apply only in a limited way (1, 4). Fewer than two apply in full, so a full DPIA is **not required** for the processing as it stands. The risks found are handled by the controls below and reviewed at the next change.

## 2. Risks and controls

| Risk | Likelihood / impact before controls | Controls in place | Residual |
|---|---|---|---|
| A visitor reports a side effect or sends patient data through a form | Possible / high | Notice under every free-text box; server-side screening flags the lead `sensitive`, routes it to "Review: possible adverse event", hides the text in lists and CSV, logs every reveal, and shows the visitor the site's pharmacovigilance instruction. | Low |
| Erased or expired data comes back from an import or a restore | Possible / medium | Imports run once per file (hash marker); files are archived and deleted by retention; erased addresses have a hashed tombstone that import refuses. Backups age out within the lead period. | Low |
| Over-retention in secondary stores | Likely / medium | One daily retention job for every store, with periods in Settings and counts in the audit log. | Low |
| Bulk export leaks personal data | Possible / high | CSV export Admin only, audit-logged with row count; sensitive messages masked. | Low |
| Account takeover of the admin | Possible / high | TOTP for Admins, breached-password deny-list, lockout and rate limits, short sessions, CSRF, strict CSP. | Low |
| Marketing sent without consent or after withdrawal | Possible / medium | Separate, unticked opt-in; consent ledger kept apart from leads; signed unsubscribe link; `canSendMarketing()` suppression check required before any send; erased people stay suppressed. No email service is connected yet. | Low |
| Analytics identify a person | Unlikely / medium | Consent first; allow-listed keys; query strings stripped; no IP, ID or user agent stored; 13-month deletion. | Low |
| Transparency gap at collection | Likely / medium | Layered notice under each form: who receives the data, purpose, grading, retention (read from Settings), policy and cookie links, rights and grievance route. | Low |

## 3. Triggers for a full DPIA

- Connecting a CRM, marketing automation or email service, or sending marketing email.
- Adding a third-party tag, pixel, font or embed.
- Asking for any health, patient or special-category data, or offering the forms to patients.
- Combining lead data with other sources (enrichment, intent data).
- Any automated decision about a person, or AI processing of lead content.
- Moving hosting to a region that creates a new international transfer.
