# 07. Admin CMS

What this covers: the staff-only administration area at `/admin`. It covers who can do what, how signing in works (sessions, timeouts and two-step verification), every admin screen, and step-by-step recipes for common editor tasks. For the HTTP details of each route, see [09-http-api-reference.md](09-http-api-reference.md). For the security reasoning, see [10-security.md](10-security.md).

The admin is part of the same Node process as the public site. [server/server.mjs](../../server/server.mjs) `createHandler` sends every `/admin`, `/admin/*` and `/admin-assets/*` request to `createAdmin` in [server/admin.mjs](../../server/admin.mjs). That module handles sign-in, sessions, cases, featured cases, publish, preview and the audit log. It also delegates to four section modules:

| Module | Screens |
|---|---|
| [server/admin-leads.mjs](../../server/admin-leads.mjs) `leadRoutes` | Leads, lead detail, CSV export, Settings |
| [server/admin-privacy.mjs](../../server/admin-privacy.mjs) `privacyRoutes` | Data requests (mounted under `/admin/leads/requests`) |
| [server/admin-partners.mjs](../../server/admin-partners.mjs) `partnerAdminRoutes` | Partners, partner resources, partner access log |
| [server/admin-content.mjs](../../server/admin-content.mjs) `contentRoutes` | Content editor |
| [server/admin-media.mjs](../../server/admin-media.mjs) `mediaRoutes` | Case study images, image thumbnails, featured-case extras |
| [server/admin-mfa.mjs](../../server/admin-mfa.mjs) `mfaRoute` | Two-step verification settings and the sign-in code step |

The pages are rendered on the server by [server/admin-views.mjs](../../server/admin-views.mjs), which uses the escape-by-default template helper in [src/lib/html.mjs](../../src/lib/html.mjs). A small script, [server/admin-assets/admin.js](../../server/admin-assets/admin.js), adds progressive enhancements: confirm dialogs (`data-confirm`), character counters, the publish progress display and the session timeout warning. Every screen also works without JavaScript.

## Key ideas

- **Draft and published.** Every content document lives in the SQLite table `content_docs` with two copies: `draft_json` and `published_json`. Saving in the admin changes only the draft. The live site changes only when someone publishes. See [05-content-model-and-data.md](05-content-model-and-data.md).
- **Audit log.** Almost every change writes a row to `audit_log` (`repo.audit.add`). The row records who, what (`action`), which entity, and a field-level `diff`.
- **Flash messages.** After a save, the server redirects (303) with `?flash=<code>`. The page looks the code up in a fixed table (for example `FLASH` in [server/admin.mjs](../../server/admin.mjs)). It never reflects text from the URL.

## Roles and permissions

There are two roles, `admin` and `editor`. Both are stored in `users.role`. Any other role value gets a 404 on every section page (`if (user.role !== 'admin' && user.role !== 'editor') return notFound(...)` in [server/admin.mjs](../../server/admin.mjs)). Accounts are created only with the CLI (see [Accounts from the command line](#accounts-from-the-command-line)). There is no user-management screen.

| Capability | Editor | Admin | Where enforced |
|---|---|---|---|
| Dashboard, Account, own two-step verification | Yes | Yes | `admin.mjs` |
| Content editor (words, figures, image slots) | Yes, except Admin-only fields | Yes | `content-schema.mjs` `adminOnly`, `applyContentForm` |
| Admin-only content fields: `positioning`, `positioningLong`, form consent wording (`consentText.*`) | Read-only | Yes | `content-schema.mjs` |
| Case studies: create, edit, status, image | Yes | Yes | `admin.mjs`, `admin-media.mjs` |
| Featured cases | Yes | Yes | `admin.mjs` |
| Publish, preview build, roll back, discard drafts | Yes | Yes | `admin.mjs` (no role check; noted as an owner-waived residual in `docs/reaudit-2026-10/03-security.md`) |
| Leads list and detail, change status, internal notes | Yes | Yes | `admin-leads.mjs` |
| Lead browser string (user agent) on the detail page | Hidden | Shown | `admin-leads.mjs` `leadPage` |
| Show a flagged message, record a safety review, forward | Yes | Yes | `admin-leads.mjs` (`/reveal`, `/pv`) |
| CSV export of leads | No (403, audited as `leads.export_denied`) | Yes | `admin-leads.mjs` |
| Legal hold, delete a lead | No (404) | Yes | `admin-leads.mjs` |
| Data requests (find, export, erase) | No (404) | Yes | `admin-privacy.mjs` |
| Settings (alert addresses, retention, outbox, test alert) | No (404) | Yes | `admin-leads.mjs` |
| Partners, partner resources, partner access log | No (404; uploads refused with 415 before they reach disk) | Yes | `admin-partners.mjs`, `admin.mjs` `uploadLimit` |
| Audit log | Who, what and when only; diffs and sign-in IPs hidden | Everything | `admin-views.mjs` `auditPage` (`redact`) |
| Two-step verification required | Optional | Required when `ADMIN_MFA_REQUIRED=1`, or in production unless `ADMIN_MFA_REQUIRED=0` | `admin.mjs` `mfaRequired` |

The side navigation hides Admin-only items from Editors (`NAV` in [server/admin-views.mjs](../../server/admin-views.mjs)). Hiding is cosmetic: the server checks the role on every request.

> Correction to `docs/backend/ADMIN.md`: that file says Editors can export leads. They cannot. Export has been Admin-only since Sprint 2 (SR-15).

## Sign-in, sessions and timeouts

### Sign-in flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as /admin/login (admin.mjs)
  participant DB as SQLite
  B->>A: GET /admin/login
  A-->>B: form with _login token + cookie ommo_login (Path=/admin/login)
  B->>A: POST email, password, _login
  A->>A: _login must equal the ommo_login cookie
  A->>DB: attemptLogin (auth.mjs): IP limit, account limit, lockout, scrypt verify
  alt two-step verification on
    A-->>B: code page + cookie ommo_mfa (pending, 5 min)
    B->>A: POST step=mfa, code, _login
    A->>DB: mfa.verify (TOTP or recovery code)
  end
  A->>DB: sessions.create (stores SHA-256 of the id)
  A-->>B: 303 to /admin (or /admin/account if a password change is due) + cookie ommo_admin
```

1. `GET /admin/login` issues a random `_login` token. The token goes in a hidden field and in the `ommo_login` cookie. If you are already signed in, you are redirected to `/admin`.
2. `POST /admin/login` refuses the form with 400 ("Your sign-in form expired") when the two tokens differ.
3. `attemptLogin` in [server/auth.mjs](../../server/auth.mjs) checks these in order:
   - the per-IP limit: 20 attempts per 15 minutes, keyed by `rateKey` (IPv6 by /64)
   - the per-account limit: 10 per 15 minutes
   - the account lockout
   - the scrypt password check

   An unknown or locked account still runs a dummy scrypt verification, so response time does not reveal which accounts exist. Every failure shows the same message (`GENERIC_LOGIN_ERROR`). Rate-limited attempts return 429; other failures return 401.
4. **Lockout:** after 5 failed passwords (`LOCK_AFTER`), the account is locked for 15 minutes (`LOCK_MS`). Wrong two-step codes count toward the same lockout. A successful sign-in or a password reset clears the counter (`users.recordLogin`, `users.setPassword` in [server/db.mjs](../../server/db.mjs)).
5. **Session start:** any session cookie sent with the request is destroyed first, then a new session is issued (rotation).
6. **First sign-in:** a user whose `must_change_password` is set (every new or reset account) is sent to `/admin/account`. Until they choose a new password, every other admin page redirects back there.

### Sessions

| Property | Value | Source |
|---|---|---|
| Cookie name | `ommo_admin` (`__Secure-ommo_admin` when Secure) | `SESSION_COOKIE` in `auth.mjs`, `cookieJar` in `transport.mjs` |
| Cookie attributes | `HttpOnly; SameSite=Strict; Path=/admin`, plus `Secure` on every request except plain http to localhost | `transport.mjs` `cookieSecure` |
| Cookie value | `<id>.<HMAC-SHA256(id)>`; only `sha256(id)` is stored in table `sessions` | `createSessions` |
| HMAC key | `ADMIN_SESSION_SECRET`. In development, if unset, a generated key is stored in `settings` (`session_secret`). Production refuses to start without it. | `admin.mjs`, `runtime-check.mjs` |
| Idle timeout | 30 minutes (`IDLE_MS`). `ADMIN_IDLE_MS` can shorten it (10 s to 30 min), for tests. | `auth.mjs`, `admin.mjs` |
| Absolute timeout | 12 hours (`ABSOLUTE_MS`) | `auth.mjs` |
| Activity | Each authenticated request counts as activity. The `last_seen_at` column is written at most every 15 s. | `sessions.lookup` |
| CSRF token | One random token per session. Every POST must carry it in `_csrf`. | `csrfValid` |
| Password change | All of the user's sessions end, and a new session is issued | `/admin/account` |

**Timeout warning.** Signed-in pages poll `GET /admin/session/status`, which returns `{ signedIn, remainingMs, idleMs, warnMs }`. The poll does not extend the session, so the warning reflects activity in every open tab. A dialog opens `warnMs` before sign-out: 5 minutes, or a third of a shortened idle timeout. It offers "Stay signed in" (`POST /admin/session/keepalive`) and "Sign out".

**Work kept after a timeout.** Suppose a form is posted after the session ended. The server keeps the non-secret fields in memory for 30 minutes, under a random token in the `ommo_resume` cookie. Passwords, codes and tokens are never kept (`SECRET_FIELD`). Nothing is kept for login, logout, account, session, restore or publish paths. After you sign in again, you return to the same page with `?restore=1`, and `admin.js` refills the form once from `GET /admin/restore`. Uploads cannot be kept; the page tells you to choose the file again.

**Sign out:** `POST /admin/logout` (CSRF checked) destroys the session.

### Two-step verification (TOTP)

Two-step verification uses an authenticator app. It is implemented in [server/mfa.mjs](../../server/mfa.mjs) (crypto and storage) and [server/admin-mfa.mjs](../../server/admin-mfa.mjs) (screens).

- **Algorithm:** RFC 6238 TOTP (a 6-digit code that changes every 30 seconds), HMAC-SHA1, ±1 step tolerance. Each time step is accepted once (`lastCounter`), so a code cannot be replayed.
- **Storage:** one `settings` row per user (`mfa:user:<id>`). The TOTP secret is encrypted with AES-256-GCM. The key is derived with HKDF from `MFA_ENCRYPTION_KEY` (32+ characters). If that variable is unset, a random key is stored in `settings` as `mfa_key`. The HKDF labels keep the legacy code name on purpose: changing them would lock out every enrolled user (comment in `createMfa`).
- **Recovery codes:** 10 codes such as `k7m2-q9xd-4tpa`. They are stored only as HMAC-SHA256 hashes, and each works once.
- **Required:** for Admins when `ADMIN_MFA_REQUIRED=1`, or in production unless `ADMIN_MFA_REQUIRED=0`. An Admin who has not enrolled sees only `/admin/account/mfa` until it is on.
- **Limits:** 10 code attempts per 15 minutes (`mfaLimiter`). The pending sign-in step expires after 5 minutes, or after 5 wrong codes.

**Enrol (any user):**

1. Go to **Account**, then **Set up two-step verification** (`/admin/account/mfa`, action `start`).
2. Scan the QR code. It is an inline SVG built by [server/qr.mjs](../../server/qr.mjs), with no third party. You can also type the setup key, or paste the `otpauth://` link (issuer `OMMO admin`). These are shown only during setup.
3. Type the current code (action `confirm`).
4. Copy the 10 recovery codes into a password manager. They are shown once.

**Turn off:** on the same page, enter your password and a current code (action `disable`).

**Sign in with a recovery code:** type it in the code box. The audit entry `login.success` records `mfa: "recovery"` and how many codes are left.

**Lost device and recovery codes (operator, CLI):**

```sh
node server/mfa-cli.mjs status --email admin@example.com
node server/mfa-cli.mjs reset  --email admin@example.com   # turns it off, signs the user out, audits mfa.reset
```

If two-step verification is required, the user enrols again at their next sign-in.

### Accounts from the command line

All account commands are in [server/admin-cli.mjs](../../server/admin-cli.mjs). Each uses `DATA_DIR` (default `local-data/`).

```sh
node server/admin-cli.mjs create-admin --email admin@example.com --name "Admin"   # add --role editor for an Editor
node server/admin-cli.mjs reset-password --email admin@example.com               # new one-time password, ends sessions, clears lockout
node server/admin-cli.mjs list-users
node server/admin-cli.mjs purge-sessions [--admins | --partners]
```

`create-admin` and `reset-password` print a 20-character one-time password once (`generatePassword`). It is never written to disk. The user must change it at first sign-in. Password rules are in [10-security.md](10-security.md#passwords). There is no command to disable a user or change a role. To offboard someone, use `reset-password` (SR-13, still open).

## The screens

All paths below are under `/admin`. "E" means Editors can use the screen and "A" means Admins can. CSRF applies to every POST.

### Dashboard (`/admin`), E A

Cards show:

- the last publish (when, who, kind)
- the number of content documents with draft changes, with a "Review and publish" button
- case study counts (published, unpublished, archived)
- the state of the last preview build
- new and total leads
- partner accounts (Admins only)
- audit and account counts

### Account (`/admin/account`), E A

Change your password. You need your current password, a new password that passes the policy and is different from the current one, and the new password typed twice. Current-password checks are limited to 5 per user per 15 minutes (429, audit `password.change_rate_limited`). This page also links to two-step verification.

### Content (`/admin/content`), E A

The content editor changes the **words, figures and image choices** inside existing content documents. Pages, sections, navigation, links, slugs, and the number and order of items are fixed in code. The forms come from `CONTENT_DOCS` in [server/content-schema.mjs](../../server/content-schema.mjs):

| Key (`content_docs.key`) | Screen title | One form per |
|---|---|---|
| `site` | Site facts | document |
| `services` | Offering pages | offering (`slug`) |
| `eventops` | EventOps page | document |
| `ai` | AI page | document |
| `offer` | Offer cards (What we do) | document |
| `industries` | Industry pages | industry (`slug`) |
| `company` | About and team | document |
| `credentials` | Credentials | document |
| `trust` | Trust and security | document |
| `resources` | Resources and documents | document |

Routes: `/admin/content`, `/admin/content/<key>`, `/admin/content/<key>/<item>`.

How a save works (`applyContentForm`):

- Each input is named `v:<dot.path>`. A value is applied only where the saved draft already holds a string at that path, so a crafted form cannot add keys.
- A field of type `list` is the one exception. FAQs (`faq`) can have items added, edited or removed, between `min` and `max` (12 on offering pages and EventOps). Those inputs are named `l:<path>.<i>.<k>`.
- The checks match the build:
  - a field that had text stays required
  - each field has its own character limit
  - page titles are at most 48 characters (`TITLE_MAX`)
  - meta descriptions are at most 155 characters (`DESCRIPTION_MAX`)
  - an image field takes a slot ID from `IMAGE_SLOTS`
  - `pattern` rules apply, for example a four-digit year
- **Consent wording rule** (`siteConsentProblems`): if the privacy or marketing text changes, `consentText.version` must change too, in the form `YYYY-MM-vN` (for example `2026-10-v2`). The privacy text must contain "Privacy Policy". This rule exists so that each lead records exactly what the visitor agreed to.
- As a second guard, `sameStructure` throws an error rather than save a structural change.
- A successful save stores the draft and writes audit `content.update` with a `{ from, to }` diff per field. It then redirects with `?flash=saved`, or `?flash=nochange` if nothing changed.

Each edit page has three links: **Live page**, **Preview (last preview build)**, and **Build preview and publish**.

### Case studies (`/admin/cases`), E A

- **List** (`GET /admin/cases`): filter by search text (`q`), `industry`, `offering` and `status`. Rows whose draft differs from the published copy are marked as changed.
- **New** (`/admin/cases/new`): parsed by `parseCaseForm` and checked by `validateCase` ([server/case-schema.mjs](../../server/case-schema.mjs)). New cases start as `unpublished`. Audit: `case.create`.
- **Edit** (`/admin/cases/<slug>`): this page shows where the case is used (`findCaseRefs`) and which figures other pages show (`figureUsage`). It warns when an edit would break a figure that another page uses. The slug cannot change once the case has been published, or while other content refers to it. Audit: `case.update`.
- **Remove a headline figure without JavaScript:** "Remove figure" first re-renders the form with a confirmation (`fig_remove`, `fig_remove_confirmed`, `fig_keep`).
- **Status** (`POST /admin/cases/<slug>/status`, field `status`): `published`, `unpublished` (hidden from the site) or `archived` (`STATUSES`). Unpublishing or archiving is refused with 409 while a featured slot still shows the case. Audit: `case.publish`, `case.unpublish` or `case.archive`. A status change, like any edit, is a draft until you publish.

### Media and images (`/admin/cases/<slug>/image`), E A

Each case can have one image. The form posts as `multipart/form-data` with these fields:

- `file`
- `alt`: required, at most 200 characters (`ALT_MAX`)
- `action`: set it to `remove` to drop the image; otherwise the form saves

Upload rules ([server/admin-media.mjs](../../server/admin-media.mjs)):

- PNG, JPEG or WebP only, up to 8 MB (`MEDIA_MAX_BYTES`). SVG is not accepted.
- The type is detected from the bytes **and** the extension (`detectImage` in [server/file-types.mjs](../../server/file-types.mjs)).
- The image must be at least 320 x 180 pixels.
- EXIF, XMP, IPTC and text metadata are removed before the file is stored (`stripMetadata` in [server/image-meta.mjs](../../server/image-meta.mjs)). A malformed file is refused.
- The file is saved as `DATA_DIR/uploads/media/<24 hex>.<ext>` (mode 0600) and recorded in table `media`. The draft case gets `image: { media: <id>, alt }`.
- Errors come back as a code in `?imgerr=` (`alt`, `altlong`, `type`, `small`, `nofile`). The message text is looked up in `IMAGE_ERRORS`.
- Changing only the alt text keeps the file. Audit: `case.image` or `case.image_remove`.

Thumbnails in the admin come from `GET /admin/media/<id>` (signed-in only, `Cache-Control: private, no-store`). At publish time, the build copies referenced images into `dist/assets/uploads/` with hashed names. See [06-public-site.md](06-public-site.md).

### Featured cases (`/admin/featured`), E A

One form controls the "proof" blocks:

- For each offering (`services[].proof`) and the EventOps page (`eventops.featured`): the featured case, up to 3 of its headline figures, a proof line (at most 600 characters) and an optional verification note.
- The "Also see" tiles per offering. Each tile is a case plus one of its figures, and each must be a different case from the featured one.
- The home page and menu lists (`site.featuredCases.home`, `.menu`). Every position needs a published case, and no case may repeat.

Only published (visible) cases can be chosen. A save writes drafts of `services`, `site` and `eventops`, as needed, in one transaction. Audit: `featured.update`.

### Leads (`/admin/leads`), E A

Leads arrive from `POST /api/leads` ([server/leads.mjs](../../server/leads.mjs)) and are stored in table `leads`. See [06-public-site.md](06-public-site.md) for the forms and [09-http-api-reference.md](09-http-api-reference.md#post-apileads) for the API.

**List** (`GET /admin/leads`):

- Filters: `q` (reference, email or company), `form` (`expert`, `rfp`, `download`, `security`, `subscribe`), `group` (offer group), `status`, and a date range (`from`, `to`).
- 50 per page, with counts by status.
- A **"Review: possible adverse event"** queue (`?queue=pv`) lists leads flagged `sensitive`. Each shows whether it has been reviewed.
- Leads flagged for review are marked "Flagged for review". These are leads without a proof of work, filled too fast, or with no timing data.

**Detail** (`GET /admin/leads/<id>`) shows:

- the submitted fields, using the form's option labels
- the notice and consent record (versions and times)
- the route, grade and score
- the source page, referrer and UTM parameters
- the spam checks: time on form and bot-check method
- Admins only: the browser string

Actions on a lead (all POST):

| Path suffix | Who | Fields | Effect and audit |
|---|---|---|---|
| `/status` | E A | `status` = `new`, `contacted`, `closed` or `spam` | `lead.status` |
| `/notes` | E A | `notes`, at most 5000 characters (422 if longer) | Internal notes, never sent to the visitor. `lead.notes` records the length only, never the text |
| `/reveal` | E A | none | Shows the masked message once. `lead.reveal` (who, which lead, which fields; never the text) |
| `/pv` | E A | `pv` = `not_ae`, `possible_ae` or `forward` | Safety review, see below |
| `/hold` | A | `hold` = `1` or `0` | Legal hold: the retention job keeps the lead. `lead.hold` or `lead.unhold` |
| `/delete` | A | none | Hard delete. The reference is tombstoned so a legacy import cannot bring it back. `lead.delete` |

**Safety review and forward.** For a lead flagged `sensitive`:

1. Open the lead. A warning names what the screening matched.
2. Choose "Show the message" only if you need to read it. The viewing is audited.
3. Record the outcome: "Record review: not an adverse event" (`not_ae`) or "possible adverse event" (`possible_ae`). The outcome, the time and your email are stored in `lead.screening.review`. Audit: `lead.pv_review`.
4. If a forward is needed, choose "Forward to <address>". The forward email contains the reference and an admin link only, never the message or contact details (`pvForwardMessage` in [server/lead-store.mjs](../../server/lead-store.mjs)). Each forward attempt is recorded on the lead (time, address, who, result: `sent`, `failed`, `not_configured` or `no_recipient`). It is also recorded in the outbox and in the audit log (`lead.pv_forward`).

The process behind this workflow is described in [11-privacy-and-compliance.md](11-privacy-and-compliance.md#adverse-event-screening-and-safety-review).

**Export** (`GET /admin/leads.csv`, Admins only) follows the current filters, up to 50,000 rows, as UTF-8 with a byte-order mark:

- Sensitive messages are masked.
- Cells that a spreadsheet could treat as formulas are prefixed with `'` (`csvCell`).
- The export is audited as `leads.export` with the row count. The filter names are recorded, but the search text is replaced by `[search redacted]`.

### Data requests (`/admin/leads/requests`), A

This is the register of requests from people about their own data. The screens are in [server/admin-privacy.mjs](../../server/admin-privacy.mjs) and the logic is in [server/privacy.mjs](../../server/privacy.mjs).

1. **Log** the request (`POST /admin/leads/requests/new`). Fields:
   - `email`
   - `type`: `access`, `erasure`, `rectification`, `objection` or `other`
   - `received`: a date, today or earlier
   - `notes`: at most 2000 characters

   A reference `DSR-YYMMDD-XXXX` is created, due 30 days after receipt (`DSAR_DUE_DAYS`). Audit: `dsar.create`.
2. **See what is held** (`GET /admin/leads/requests/<id>`). The search is an exact, case-insensitive match on the address across:
   - leads (with the number on legal hold)
   - the consent ledger
   - the alert outbox
   - a partner account and its access log
   - the legacy import archive
   - whether the address was erased before

   Analytics events cannot be linked to a person.
3. **Export** (`GET .../export.json`): a JSON download with every field (`subjectExport`). Audit: `dsar.export`.
4. **Erase** (`POST .../erase`). The first POST shows a confirmation. A second POST with `confirm=<reference>` hard-deletes everything except leads on legal hold. It keeps a keyed-hash tombstone, records audit `dsar.erase` with the counts, and closes the request. This only works while the request is open (otherwise 409).
5. **Close** (`POST .../complete`, `status` = `completed` or `rejected`). Closing clears the email address from the register. The hash, dates and outcome stay.

### Settings (`/admin/settings`), A

| Section | Fields | Notes |
|---|---|---|
| Lead alerts | `alert`: the shared inbox for lead alerts (one address, empty = no alerts). `pv`: the safety review address (empty = use the alert address) | Stored as `settings.lead_alert_to` and `settings.pv_review_to`. Alerts carry the reference, form, offer group, grade and an admin link, never contact details or messages. A flagged lead's alert goes to the safety address with "Review:" in the subject. The page also shows whether SMTP is configured (`SMTP_*`; see [14-configuration-reference.md](14-configuration-reference.md)). |
| Retention | `retention` (leads), `ret_accessLog`, `ret_auditIp`, `ret_events`, `ret_outbox`, `ret_logs`: whole days, 1 to 3650 | Defaults and meaning: [11-privacy-and-compliance.md](11-privacy-and-compliance.md#retention-job). Also lists the fixed periods and the last run's counts. |
| Checks | **Send a test alert** (`POST /admin/settings/test`): sends reference `IND-TEST-000000` through the normal alert path. Audit `settings.test_alert`. **Run retention now** (`POST /admin/settings/retention`) | |
| Outbox (last 50) | Read-only | Each alert, download link and safety forward, with status: Sent, Failed (with the SMTP error), "Not sent: email not configured", or "Not sent: no alert address" |

A save writes audit `settings.update` with a from/to diff.

### Partners and partner resources (`/admin/partners`, `/admin/partner-resources`, `/admin/partner-access-log`), A

These screens are covered in [08-partner-portal.md](08-partner-portal.md#the-admin-side).

### Publish, preview and rollback (`/admin/publish`), E A

The pipeline is in [server/publish.mjs](../../server/publish.mjs) `createPublisher`.

```mermaid
flowchart LR
  D[Drafts in content_docs] --> C{checkDocs}
  C -- issues --> X[Blocked: list of problems]
  C -- ok --> E[Export drafts to DATA_DIR work folder]
  E --> B[Child process: src/build.mjs with CONTENT_DIR, OMMO_OUT_DIR, MEDIA_DIR]
  B -- fails --> F[Nothing changes; audit publish.failed]
  B -- ok --> S[Swap the release into the live SITE_DIR]
  S --> P[Drafts become published; release kept; audit publish]
```

The page shows:

- a summary of the pending changes per document and per case
- blocking issues from `checkDocs`: invalid published cases, hidden cases still shown elsewhere, broken figure references
- the publish history (the last 20)
- the state of the last preview build

| Action | Route | Behavior |
|---|---|---|
| **Build preview** | `POST /admin/publish/preview` | Builds the drafts into `DATA_DIR`'s preview folder in review mode, where verification flags are visible. The live site is untouched. Audit `preview.build` or `preview.failed`. |
| **Open preview** | `GET /admin/preview/<path>` | Redirects (303) to `/preview/<token>/<path>`, an isolated, sandboxed view. See [10-security.md](10-security.md#preview-isolation). |
| **Publish** | `POST /admin/publish` (optional `note`, at most 300 characters) | Builds a new release `rNNNNN` and swaps it in only if the build succeeds. Before the first admin publish, the current live site is saved as a `baseline` release. Publishes run with `PUBLISH_BUILD_ARGS` (default `--production` in production). The build times out after 5 minutes. Audit `publish` or `publish.failed`. |
| **Progress** | `GET /admin/publish/status` | JSON `{ busy, progress }`, polled by `admin.js` to show the build steps. |
| **Roll back** | `POST /admin/publish/rollback` (`id`) | Restores one of the last 5 kept releases (`KEEP_RELEASES`). The release's content becomes the published content. Drafts with pending edits are kept. Case studies created after that release are kept as hidden. Audit `publish.rollback`. |
| **Discard draft** | `POST /admin/publish/discard` (`key`) | Resets one document's draft to its published copy. Audit `draft.discard`. |

Only one build runs at a time in the process. Publish and rollback also take the cross-process file lock `DATA_DIR/publish.lock`. A lock is treated as stale after 15 minutes, or when its process is gone. If a build fails, the page shows a plain-language message, and the last 8 KB of build output sits behind "Show the build output". The live site is unchanged.

### Audit log (`/admin/audit`), E A

The audit log is a paged list, 50 rows per page, newest first. Each row shows when, who, the action, the entity, and the diff. Editors see a short diff summary with "details: Admins only", and IP entity IDs as "(hidden)". The retention job later removes IP addresses and browsers from old entries (see [11-privacy-and-compliance.md](11-privacy-and-compliance.md)). Actions you will see include:

- sign-in: `login.success`, `login.failed`, `login.locked`, `login.rate_limited`, `account.locked`
- two-step verification: `mfa.*`
- `csrf.rejected`
- content: `content.update`, `case.*`, `featured.update`
- publishing: `publish`, `publish.failed`, `publish.rollback`, `preview.build`
- leads: `lead.*`, `leads.export`
- data requests: `dsar.*`
- partners: `partner.*`, `partner_resource.*`
- settings and jobs: `settings.update`, `retention.run`, `sessions.purge`
- `consent.withdrawn`

## Common editor tasks

### Change text on an offering page

1. Sign in at `/admin/login`.
2. Go to **Content**, then **Offering pages**, and pick the offering (for example `/admin/content/services/campaign-operations`).
3. Edit the fields. Counters show the character limits.
4. Choose **Save draft**. A "Draft changes" pill appears.
5. Go to **Publish** and choose **Build preview**. Wait for "Preview built."
6. Open **Preview** and check the page. A banner reads "Admin preview: draft content, not live".
7. Back on **Publish**, add a note if you like, and choose **Publish**.

### Add or remove an FAQ

1. Open the offering or the EventOps page in **Content**, and scroll to **FAQs**.
2. Fill one of the empty "New item" rows. To remove an item, tick "Remove this item".
3. Save, preview and publish as above. You must keep at least 1 FAQ and at most 12.

### Change the form consent wording (Admin)

1. Go to **Content**, then **Site facts**, then the "Form consent wording (Admin only)" section.
2. Edit `consentText.privacy` and/or `consentText.marketing`, and give `consentText.version` a new value. For example, change `2026-10-v2` to `2026-11-v3`.
3. Save, then publish. The lead API reads the version from the **published** site facts, so a form opened before the publish asks the visitor to reload.

### Add a case study and feature it

1. Go to **Case studies**, then **New**. Fill the form and save. The case is created as `unpublished`.
2. On the case page, upload an image with alt text.
3. Set the status to **Published** (still a draft change).
4. Go to **Featured cases** and choose the case for an offering, its figures (up to 3) and a proof line. Save.
5. Go to **Publish**. Fix any listed issues, then preview and publish.

### Hide a case study

1. If the case is featured anywhere, choose another case on **Featured cases** first. Otherwise the status change is refused (409).
2. On the case page, set the status to **Unpublished** or **Archived**.
3. Publish.

### Undo a bad publish

1. Go to **Publish** and find **History**.
2. Choose **Roll back** on the last good release. Its site goes live at once. Your unpublished drafts are kept.

### Work a new lead

1. Go to **Leads** and filter by **Status: New**.
2. Open the lead. If it is flagged as a possible adverse event, complete the safety review first.
3. Add internal notes, then **Mark as contacted**.
