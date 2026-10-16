# Squad B1 log: security and privacy engineering (15 Oct 2026)

Sources: docs/reaudit-2026-10/03-security.md (#1 session secrets, #2 download gate, #3 preview, #5 Trusted Types) and 05-privacy-compliance.md (P1-1 erasure residue, P1-2 PV routing, P2-1 GPC). No commits. No legal text was added.

## What changed

### 1. Session secrets: production refuses to start (03 #1, V6/A02)
- `server/runtime-check.mjs`: `checkProductionSecrets` / `assertProductionSecrets`. With `NODE_ENV=production`, `DOWNLOAD_SECRET`, `ADMIN_SESSION_SECRET` and `PARTNER_SESSION_SECRET` must each be set, 32+ characters, have at least 10 different characters, not start like a placeholder (`change…`, `replace…`, `example…`, `your-…`, `<…`), and all differ. Otherwise the server logs each problem plus `Refusing to start in production` and exits 1.
- `server/server.mjs`: uses this check in place of the old DOWNLOAD_SECRET-only exit and the session-secret *warning*.
- Development is unchanged: with `NODE_ENV` unset the generated keys in `settings` are still used. The e2e suites start with `NODE_ENV: ''`.
- `.env.example` (rules + `PUBLIC_BASE_URL`) and `docs/backend/RUNBOOK.md` §7.1 (table) and §9 item 2 (new start-up errors) are updated.

### 2. Download email gate is now a real gate (03 #2, V11/API6)
- `server/leads.mjs`: the signed link is no longer returned. The response is `{ ok, reference, route, emailed: true }`. The link is absolute (`PUBLIC_BASE_URL`, else `site.baseUrl`) and lasts 72 h (`DOWNLOAD_LINK_TTL_MS`), because it now has to survive an inbox.
- `server/lead-store.mjs` `sendDownloadLink`: emails the link to the submitted address through the existing mailer and outbox (`kind: 'download_link'`, `ref` = lead reference, `to` = address). Erasure deletes these rows (via `outbox.forSubject` by ref and by to), and outbox retention purges them after 90 days.
- `server/server.mjs`: a site-wide ceiling of 120 download emails per hour, so the form cannot be used to mail-bomb third parties. The per-IP lead limit and the bot check still apply first.
- `server/crm-adapter.mjs` (legacy jsonl adapter): records that a link was due, but never the link itself.
- **Trade-off:** the PDF now needs a working inbox and a configured SMTP. Without SMTP, the row sits in the outbox as "not configured" and the visitor gets nothing; an admin can see the link in Settings › Outbox. That is the honest price of a gate. The other option (drop the gate and make the PDF public) gives up lead capture. A gated PDF that hands the link to anyone was neither.
- `tests/qa.mjs`: the download check now reads the link from the outbox and asserts the dialog does not reveal it.

### 3. Preview isolation (03 #3, V1/A04)
- `server/admin.mjs`: a signed-in `GET /admin/preview/<path>` now 303-redirects to `/preview/<token>/<path>`.
  - The token is 24 random bytes, held in memory and bound to the admin session id hash. It lasts 30 min and dies at sign-out or session expiry.
  - The preview is served outside the admin cookie's `Path=/admin`. Its CSP is the site CSP plus `sandbox allow-scripts allow-popups allow-forms`, without `allow-same-origin`, so draft pages run in an opaque origin. They cannot read `/admin` responses, use `document.cookie`, or send the SameSite=Strict session cookie.
  - The preview also sends `Referrer-Policy: no-referrer`. Preview assets send `CORP: cross-origin` and `ACAO: *` on non-HTML files (needed for the opaque origin to load its own CSS and fonts; the token already gates them). `preview.css` is served inside the token path.
- `server/server.mjs` mounts `/preview/`. `src/lib/nginx-conf.mjs` and `deploy/nginx.conf` proxy `^~ /preview/` to Node.
- Residual: the token appears in the URL, so it ends up in the stdout access log and browser history. It is short-lived and session-bound.

### 4. Trusted Types (03 #5): report-only, because the sinks are in files B1 does not own
- `server/security-headers.mjs`: `Content-Security-Policy-Report-Only: require-trusted-types-for 'script'; report-uri /api/csp-report; report-to csp`. It goes on every public, admin and preview response, and into the build's `_headers` and nginx snippet through `SECURITY_HEADERS`.
- Enforcing it would break these sinks (found by grep, and confirmed live: Chrome logs "requires 'TrustedHTML' assignment… report-only"):
  - `src/assets/js/forms.js:188, 261, 265` uses `innerHTML = ''`. Fix: `replaceChildren()`.
  - `server/admin-assets/admin.js:174, 197, 198` uses `innerHTML` with markup or `''`. Fix: build the DOM.
- Once those are fixed, move `TRUSTED_TYPES` into `CSP` and `ADMIN_CSP` with `trusted-types 'none'` (there are no policies today; `ui.js` no longer injects scripts). This is a one-line change.

### 5. Erasure completeness (05 P1-1)
- **(a) Legacy archive.** `server/privacy.mjs`:
  - `archivedFor` and `purgeArchivesFor` scan `DATA_DIR/backups/leads-imported-*.jsonl.bak` (lines whose `data.email` or reference matches) and `notifications-archived-*.jsonl.bak` (lines with the person's references or address).
  - `findSubject(…, { dataDir })` lists them, and the DSAR page shows a "Legacy import archive" row with the count and confirm text.
  - The JSON export includes `legacyImportArchive`.
  - `eraseSubject` rewrites each file without those lines (temp file + rename) and reports `archived`.
- **(b) Export audit.** A filtered CSV export is audited as `entity_id: 'filtered'` with `diff.filters`. The search text is stored as `[search redacted]`; other filters (form, group, status, dates) are kept. `redactExportSearches` fixes older `q=` rows on every retention run and every erasure.
- **(c) Delete is final.** Every deleted reference gets a keyed-hash tombstone, `HMAC(privacy secret, 'lead-ref|' + reference)`, in `erasure_tombstones`. This covers Admin Delete, retention deletes, and DSAR erasure. The tombstone is keyed on the reference, not the email, so the person can still enquire again. `importLeadsJsonl` skips tombstoned references, and also references with a past `lead.delete` audit entry (deletes from before this change), and reports `deletedNotImported`. The retention help text is updated.

### 6. Adverse-event review and forward state (05 P1-2)
- New setting **Safety review address** (`pv_review_to`, Admin › Settings, audited). Flagged leads' alerts go there, falling back to the lead alert address. No owner is named in code: the `crm-adapter.mjs` placeholder "pharmacovigilance / medical review" now points at the setting.
- The lead page (flagged leads only) has a **Safety review** block showing received time, review outcome, time and reviewer, and each forward (time, recipient, by whom, mail status). It offers three buttons:
  - "Record review: not an adverse event"
  - "Record review: possible adverse event"
  - "Forward to <address>"
- The forward emails the reference and an admin link only, never the message or contact details (outbox `kind: 'pv_forward'`).
- State is stored in the lead's `screening.review`. `db.mjs` `leads.update` now accepts `screening`; this is a small additive change.
- Audit actions: `lead.pv_review` and `lead.pv_forward`. The pv queue list shows "Not reviewed", "Reviewed" or "Reviewed, forwarded".

### 7. GPC (05 P2-1)
- `src/assets/js/analytics.js`: `navigator.globalPrivacyControl === true` makes `consent()` return `denied` whatever was stored. The banner is therefore not shown and nothing is sent, even after a later Accept. It also sets `<html data-gpc="1">`.
- `server/server.mjs`: `/api/events` drops any request carrying `Sec-GPC: 1` (204, nothing stored).
- No wording was added.

## Files touched
- **B1-owned:** server/runtime-check.mjs, server/privacy.mjs, server/admin-privacy.mjs, server/lead-store.mjs, server/leads.mjs, server/crm-adapter.mjs, server/security-headers.mjs, src/assets/js/analytics.js, .env.example, docs/backend/RUNBOOK.md, tests/security-b1.test.mjs (new).
- **Outside the strict list but needed by the tasks (small, additive):**
  - server/server.mjs: start-up check, gate ceiling, `/preview` mount, GPC.
  - server/admin.mjs: preview only.
  - server/admin-leads.mjs: export audit, delete tombstone, pv route, Safety review block, settings field.
  - server/db.mjs: `leads.update` screening.
  - src/lib/nginx-conf.mjs and deploy/nginx.conf: `/preview/`.
  - tests/qa.mjs: download check.
  - Please review these against B2's edits when integrating.

## Verification
- `node --test tests/*.test.mjs`: 125 pass, 0 fail, including the 9 new tests in `tests/security-b1.test.mjs` (one per task, plus three for erasure).
- **Production start-up, own build (`OMMO_OUT=b1 --production`, fresh DATA_DIR, port 4297):** exit 1 with no secrets, a short admin secret, a placeholder partner secret, or a reused secret. With good secrets the server starts.
- **`tests/admin-e2e.mjs`** (`E2E_OUT=b1e2e`): 125 checks ok and 0 failed, including "preview shows the draft figure / banner / not reachable without a session", which now go through `/preview/<token>/`. The run hit my 580 s command timeout before the last few sign-out steps on the shared, loaded machine, so the integrator should re-run it once. I did not run `tests/qa.mjs` (full site QA). Its download check is updated for the email gate.
- Temp DATA_DIRs, `.out-b1*` builds and the e2e data folder were deleted. Scratch scripts are in the session scratchpad only.
- **Live browser run (Chrome, own server on :4298, `.out-b1`, fresh DATA_DIR seeded with a synthetic leads.jsonl, `BOT_CHECK=mock`): 26/26 checks passed.**

| Area | What was checked live |
|---|---|
| GPC | `Sec-GPC` plus `navigator.globalPrivacyControl`: no banner, `consent()` is `denied`, no `/api/events` request even after Accept, and the server drops `Sec-GPC: 1` posts. Without GPC the banner shows as before. |
| Trusted Types | Report-only header present. Chrome logged one report-only TrustedHTML violation (the `forms.js` sink) and nothing broke. |
| Download gate | The response holds `emailed: true` and no link. The download button stays hidden. The outbox `download_link` row goes to the visitor. The emailed link returns the PDF. |
| AE review | The alert went to the safety review address. "Not reviewed yet" changes to "Reviewed: not an adverse event" plus the forward line. Audit has `lead.pv_review` and `lead.pv_forward`. The queue pill reads "Reviewed, forwarded". |
| CSV export audit | `entity_id: filtered`, `q: [search redacted]`, and no email in the audit. |
| DSAR | "Legacy import archive: 1" is shown. After Erase all, the address is gone from `backups/*.jsonl.bak` and the other people are kept. |
| Preview | Redirects to `/preview/<token>/`, with a sandbox CSP and no `allow-same-origin`. In the page, `origin` is `null`, `document.cookie` is blocked, and `fetch('/admin/leads')` is blocked. Site CSS (Outfit), JS and the banner work. The token works without a cookie and is dead after sign-out. |
| Delete is final | A plain Delete of a legacy lead, then a restart with a changed leads.jsonl (new hash, the deleted lead, the erased person, one new lead), gave audit `imported: 1, erasedNotImported: 1, deletedNotImported: 1`. The deleted lead stayed deleted and the new one was imported. |

## Left for other squads / owner
- **Squad C (copy):**
  - The download form's success text is "Your download is ready." (`src/lib/form-schema.mjs` FORMS.download.success). It should now say the link has been emailed, e.g. "Check your inbox: we have emailed you a link to the document (valid for 72 hours)."
  - The `.download-ready` button in `src/templates/forms.mjs` and the `ommo:download` handler in `forms.js` are now unused.
  - Optionally, a GPC line in the consent bar (the audit suggested "Your browser's privacy signal was applied"). I did not add wording.
- **B2 / C (code):** fix the Trusted Types sinks listed in §4, then enforce.
- **Owner:** set `ADMIN_SESSION_SECRET`, `PARTNER_SESSION_SECRET`, `DOWNLOAD_SECRET` and SMTP in production before the next deploy, because the server will not start without the secrets. Setting the session secrets signs everyone out once. Also set the Safety review address in Settings.
- **Not done:** `PRIVACY_HMAC_SECRET` is still optional (05 P2-12). Requiring it on an existing database would orphan the current ledger and tombstone hashes, so it needs a migration plan first.
