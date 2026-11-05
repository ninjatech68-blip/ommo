> **Superseded by the handbook: docs/handbook/07-admin-cms.md. Kept as a record; parts are out of date (for example, lead export is Admin-only).**

# Admin backend: run, sign in, edit, publish, leads, partners

The admin lives inside the existing Node service (`server/server.mjs`) at `/admin`; the partner portal at `/partner/`. There are no third-party dependencies: Node 24's built-in `node:sqlite`, `node:crypto`, `node:http`, `node:net` and `node:tls`.

## Run

```sh
node server/server.mjs        # site + admin on http://127.0.0.1:4173/admin, partner portal on /partner/
node src/build.mjs            # rebuild the live site (dist/) from the PUBLISHED content
```

At start-up the server opens `DATA_DIR/ommo.db` (default `local-data/ommo.db`, WAL mode), applies migrations, imports `content/*.json` on the very first run, imports the wave-1 `leads.jsonl` once (then moves it to `DATA_DIR/backups/`; see Retention), and runs the lead retention job (then daily).

## Single source of truth

**After the first run the database is the source of truth.** `content/*.json` is only the seed for a fresh install.

`node src/build.mjs` (and `npm run build`) picks its content like this and prints it as `content source: ...`:

| Situation | Content source |
|---|---|
| `CONTENT_DIR=<dir>` set (the publish pipeline does this) | that folder |
| `DATA_DIR/ommo.db` exists and holds content | **database (published)**: what the admin last published. Drafts and hidden case studies never reach a plain build |
| no database yet | files (`content/*.json`) |
| `CONTENT_SOURCE=files` (or `--content=files`) | files, always (tests, or to rebuild the seed) |
| `CONTENT_SOURCE=db` | database, and fail if it is missing |

So a hand-run build no longer overwrites admin edits. To change content, use the admin. To QA the seed content in isolation: `CONTENT_SOURCE=files OMMO_OUT=qa node src/build.mjs` then `QA_SITE_DIR=.out-qa node tests/qa.mjs` (`tests/qa.mjs` compares against `content/*.json`).

## Accounts

```sh
node server/admin-cli.mjs create-admin --email admin@example.com --name "Admin"   # add --role editor for an Editor
node server/admin-cli.mjs reset-password --email admin@example.com   # new one-time password, signs out all sessions, clears lockout
node server/admin-cli.mjs list-users
```

A random 20-character one-time password is printed once and must be changed at first sign-in (at least 12 characters, not the email address).

**Roles.** Admin: everything, including Partners, Partner resources, the access log, Settings (alert address, retention), deleting leads, legal hold and the Admin-only site fields (positioning lines, consent wording). Editor: content, case studies, featured cases, publish/rollback, and viewing, updating and exporting leads. Accounts are created with the CLI (`--role editor` for an Editor); there is no user-management screen yet.

## Sign-in and sessions

- scrypt hashes (N=2^15, r=8, p=1). 5 failed passwords lock an account for 15 minutes; rate limits per IP (20 per 15 min) and per account (10 per 15 min); one generic error message.
- Admin cookie `ommo_admin`: HttpOnly, SameSite=Strict, Path=/admin, Secure in production; idle 30 min, absolute 12 h; new id at sign-in and password change.
- Every POST needs the per-session CSRF token (also inside multipart uploads); cross-site POSTs are refused.
- Admin and partner responses: `Cache-Control: no-store`, `X-Robots-Tag: noindex`, CSP with no inline script or style, `frame-ancestors 'none'`.

## Content editor (`/admin/content`)

Editors change the **words, figures and image choices** inside existing documents. Pages, sections, navigation, links, slugs and the order and number of items are fixed in code. The forms come from `server/content-schema.mjs`:

| Document | What can be edited |
|---|---|
| Site facts (`site.json`) | name, descriptor, scale figures, testimonials, share-image alt. Admin only: positioning lines and form consent wording (a wording change needs a new version, `YYYY-MM-vN`) |
| Offering pages (`services.json`, one form per offering) | names, page title (≤ 48) and meta description (≤ 155), hero, why, how, content-review band, what-you-get items, closing CTA, hero photograph slot. **FAQs: edit, add or remove (up to 12)** |
| EventOps, AI | page copy, lists' text, FAQs (EventOps) |
| Offer cards (`offer.json`) | heading, group names/intros/photographs, card eyebrow/title/menu text |
| Industry pages, About and team, Credentials, Trust, Resources | the text fields of each item |

A value is applied only where the saved document already has text at that path; anything else in the submission is ignored, and a save that would change the structure is refused (guarded twice, tested). Validation matches the build: required stays required, titles ≤ 48, descriptions ≤ 155, field limits, image slots from the list. Saves are drafts with field-level diffs in the audit log; **preview and publish** on the Publish page.

## Case studies and featured cases

As in wave 1 (`/admin/cases`), plus:

- **Image** (on each case): upload PNG, JPEG or WebP (≤ 8 MB, ≥ 320 x 180, type checked from the bytes) with **required alt text**; replace or remove. Stored in `DATA_DIR/uploads/media/<random>.<ext>`; the build copies it to `dist/assets/uploads/<id>.<hash>.<ext>` and renders it (with width and height) in place of the visual brief. A production build fails if an image is missing or has no alt text.
- **Featured cases** (`/admin/featured`): each offering's featured case, figures and proof line, **its "also see" tiles (case + figure)**, EventOps, and the **home page and menu featured lists** (`site.featuredCases`).

## Preview, publish, roll back

Unchanged from wave 1: drafts are exported and built in a child process into a private preview or a new release; a failed build never goes live; the last 5 releases can be restored. Publish builds now also receive `MEDIA_DIR` (uploaded case images).

## Leads (`/admin/leads`)

`/api/leads` keeps every check (honeypot, time trap, bot-score interface, schema validation, consent wording version, routing, qualification, reference `IND-YYMMDD-XXXXXX`) and now stores the record in the `leads` table. The public form UX is unchanged. The consent version is read from the **published** site facts, so a published wording change applies at once.

- **List**: filter by form, offer group, status, date range and search (reference, email, company, name); 50 per page.
- **Detail**: every submitted field, the consent record (versions and times), source page, campaign parameters, spam checks; **status** (new, contacted, closed, spam), **internal notes**; Admin: legal hold, delete.
- **CSV export** follows the current filters. Cells starting with `=`, `+`, `-`, `@`, tab or CR are prefixed with `'` (no formula injection). Exports are audit logged.
- The wave-1 dev inbox `/__local/leads` and `LOCAL_INBOX` are retired. `CRM_ADAPTER=jsonl` keeps the old file store for reference; the default (`db`, alias `mock`) is the database.

### Lead alerts (one shared inbox)

Admin > Settings sets **one alert address**. Each new lead that is not flagged for review sends a short email: reference, form, offer group, grade and a link to the lead in the admin. **Never** the visitor's name, email, company or message. Sending is in the background, so visitors never wait for SMTP. Every alert is recorded in the **outbox** (Settings): Sent, Failed (with the SMTP error), "Not sent: email not configured", or "Not sent: no alert address". Settings also has "Send a test alert".

| Variable | Purpose |
|---|---|
| `SMTP_HOST`, `SMTP_PORT` (587) | Relay. Port 465 or `SMTP_SECURE=1` uses implicit TLS; otherwise STARTTLS is required |
| `SMTP_USER`, `SMTP_PASS` | AUTH PLAIN or AUTH LOGIN (whichever the server offers) |
| `SMTP_FROM` | Sender address (required) |
| `SMTP_ALLOW_INSECURE=1` | Allow a relay without TLS (trusted local relay only) |
| `SMTP_TLS_REJECT_UNAUTHORIZED=0` | Accept a self-signed certificate (avoid in production) |
| `ADMIN_BASE_URL` | Base of the link in alerts (default `site.baseUrl`) |

### Retention

One retention job runs when the server starts and then daily (and from "Run retention now" in Settings). Periods are set per store in Admin › Settings › Retention (whole days, 1–3650):

| Store | Default | What happens |
|---|---|---|
| Leads (+ archived import files) | 365 days | Deleted; leads on legal hold are kept. The notice under public forms states this period (taken at build time, so it updates at the next publish). |
| Partner access log | 365 days | Rows deleted. |
| Addresses in the audit log | 365 days | IP, browser and a deleted partner's name/organisation removed; the action rows stay. |
| Analytics events (`events.jsonl`) | 396 days (13 months) | Lines deleted. |
| Alert outbox | 90 days | Rows deleted. |
| Server logs and CSP reports | 30 days | Not stored by the app (stdout); set the host's log rotation to match. |
| Admin and partner sessions | at expiry | Deleted. |

Every run is audit logged as `retention.run` with its counts; the last result is shown in Settings. Content, publish history, releases and media are never touched. The consent ledger and the data requests register are not subject to lead retention (see `docs/backend/ROPA.md`).

The old `leads.jsonl` (wave-1 file store) is imported once at start-up. After the import is verified, it and `notifications.jsonl` are moved to `DATA_DIR/backups/leads-imported-<time>.jsonl.bak` / `notifications-archived-<time>.jsonl.bak`, and the file's SHA-256 is recorded, so a deleted lead never comes back from a copied, restored or touched file. Records for an erased address are refused at import (hashed tombstone). Retention deletes these archives once they are older than the lead period (or hold only leads older than it).

### Privacy tools (Sprint 3)

- **Possible adverse events.** Free text is screened at submission (`server/privacy.mjs` `screenText`). A match is stored flagged, listed under Leads › "Review: possible adverse event" (`?queue=pv`, route `review:pv:…`), masked in lists and CSV, and shown on the lead page behind "Show the message" (audit `lead.reveal`). The alert email subject starts with "Review:". The visitor sees the site's free-text notice.
- **Data requests** (Admin only): Leads › Data requests (`/admin/leads/requests`). Log the request (email, type, date received; due in 30 days), see what is held, Export JSON, Erase all (confirmation step; hard delete, hashed tombstone, audit `dsar.erase` with the request reference), close the request (the address is then cleared from the register).
- **Consent ledger and unsubscribe**: every lead writes its consents to `consent_ledger` (keyed email hash). `/api/unsubscribe?token=` withdraws marketing consent (signed token from `unsubscribeUrl()`). Before any marketing send, call `canSendMarketing(repo, secret, email)`. Set `PRIVACY_HMAC_SECRET` (32+ characters) from the secret store; otherwise a random key is generated once and kept in the database.

## Partner portal

**Admin screens** (Admin role):

- `/admin/partners`: create a partner (contact name, organisation, username, optional "access until" date). A 20-character password is generated and **shown once**; send it separately from the username. Edit, deactivate (ends open sessions), change expiry, **reset password** (shown once, ends sessions, clears a lockout), delete, assign resources.
- `/admin/partner-resources`: a resource is an **uploaded file** (pdf, pptx, docx, xlsx, mp4, png, jpg, zip; up to 50 MB) or a **link** (https only). Title, type (deck, demo, document, other), description, order, visible flag, assigned partners. Files are streamed to disk while hashed (SHA-256), checked by extension **and** content (magic bytes / Office part names), stored outside the web root as `DATA_DIR/uploads/partner/<random>.<ext>`; the client's file name and MIME type are never trusted (the name is kept for display and the download name only).
- `/admin/partner-access-log`: sign-ins, failed sign-ins (with reason), downloads, link opens, refused requests, sign-outs; filter by partner.

**Partners**: `/partner-access/` (static page) has an accessible sign-in form that works without JavaScript. It posts to `/partner/login` (cross-site posts refused; the server-rendered `/partner/login` page carries its own form token). The partner cookie `ommo_partner` is separate from the admin: HttpOnly, SameSite=Lax, Path=/partner, Secure in production; idle 30 min, absolute 8 h. `/partner/` lists only that partner's assigned, visible resources (noindex, no-store). `/partner/r/<id>` checks access again, logs, then streams the file (`Content-Disposition: attachment`, `nosniff`, sandbox CSP) or redirects to the link (no referrer). A resource that is not assigned, hidden or missing returns the same 404. Rate limits (20 per IP / 10 per account per 15 min), lockout after 5 failures for 15 minutes, and inactive or expired partners are blocked (their open sessions end). "Request access" goes to `/contact/?topic=partner-access`.

## Environment

| Variable | Default | Purpose |
|---|---|---|
| `DATA_DIR` | `local-data` | Database, uploads, releases, preview, work folders (server and build) |
| `SITE_DIR` | `dist` | Live site folder the server serves and publish replaces |
| `NODE_ENV=production` | - | Secure cookies; publish builds with `--production` |
| `PUBLISH_BUILD_ARGS` | `""` (`--production` in production) | Arguments for the publish build |
| `ADMIN_SESSION_SECRET`, `PARTNER_SESSION_SECRET` | generated, stored in `settings` | HMAC keys for the two session cookies (32+ chars). Set both in production |
| `TRUST_PROXY` | `0` | Needed behind a reverse proxy so rate limits see the client IP (the server logs a warning when it sees `X-Forwarded-For` without it) |
| `LEAD_ALERTS_MAX` | `60` | Site-wide lead alert emails per hour; past it leads are still stored, without an alert |
| `CONTENT_DIR`, `CONTENT_SOURCE`, `MEDIA_DIR`, `OMMO_OUT_DIR` | see above | Build inputs/outputs |
| `CRM_ADAPTER` | `db` | `db` (alias `mock`) or `jsonl` (legacy) |
| `SMTP_*`, `ADMIN_BASE_URL` | unset | Lead alerts, see above |
| `LOG_LEVEL`, `LOG_FORMAT`, `METRICS_TOKEN`, `READYZ_MIN_FREE_MB` | `info`, `json`, unset, `256` | Logging and health (`server/log.mjs`) |
| `OMMO_CACHE_DIR` | `DATA_DIR/cache/compress` | Build compression cache |

`.env.example` lists every variable, including MFA, bot-check and timeout settings.

`DATA_DIR` is created owner-only (0700) and `ommo.db` is 0600 on Linux/macOS; on Windows keep it in a folder only the service account can read. Security review and production checklist: `docs/backend/SECURITY-REVIEW.md`.

## Back up and restore

Use the CLI. Schedule, RPO 24 h / RTO 1 h, off-host copies and retention are in `RUNBOOK.md` §5.

```sh
node server/admin-cli.mjs backup [--out <dir>] [--keep-days 30]   # VACUUM INTO + uploads.tar + releases.tar + checksums
node server/admin-cli.mjs verify <backupDir>
node server/admin-cli.mjs restore <backupDir> [--target <dataDir>] [--force]
node scripts/restore-drill.mjs                                    # proves backup + restore on throwaway data
```

A backup is a timestamped folder (default `DATA_DIR/backups/ommo-backup-<UTC time>/`) and is safe to take while the server runs. Restore refuses to replace an existing database without `--force`; with it, the current data is moved to `pre-restore-<time>/`, not deleted. Backups older than the lead retention period are deleted. The wave-1 `leads.jsonl` archives in `DATA_DIR/backups/` are not part of a backup and are never re-imported.

## Operations commands

```sh
node server/admin-cli.mjs purge-sessions [--admins | --partners]   # sign everyone out
node server/admin-cli.mjs disable-partner --username <name>        # block a partner, end their sessions
```

Logs are JSON lines on stdout (an access log without query strings or personal data); `/readyz` checks the database, the live site and free disk; `/metrics` serves Prometheus counters to loopback callers. See `RUNBOOK.md` §4.

## Tests

```sh
npm run test:unit               # node --test tests/*.test.mjs (unit, security, SRE)
node tests/admin-e2e.mjs        # Chrome; E2E_PORT (default 4192), temp DATA_DIR, .out-admin-e2e
npm run ci                      # everything, isolated (scripts/ci.mjs)
```

## Code map

`server/db.mjs` (repository API and migrations) · `server/backend.mjs` (shared DB, mailer, lead store, retention timer) · `server/auth.mjs` · `server/admin.mjs` (routes) with `admin-leads.mjs`, `admin-partners.mjs`, `admin-content.mjs`, `admin-media.mjs` · `server/admin-views.mjs` · `server/admin-http.mjs` · `server/content-schema.mjs` · `server/case-schema.mjs` · `server/publish.mjs` · `server/lead-store.mjs` · `server/mailer.mjs` · `server/multipart.mjs` · `server/file-types.mjs` · `server/partner.mjs` + `server/partner-assets/` · `src/lib/content-source.mjs` · `src/lib/image-size.mjs` · `server/admin-cli.mjs`.
