# 09. HTTP API reference

What this covers: every HTTP route the Node server answers, in the order the server checks them. For each route it gives the method, authentication, CSRF protection, request fields, responses and status codes, and rate limits. The routes are defined in [server/server.mjs](../../server/server.mjs) `createHandler`, [server/log.mjs](../../server/log.mjs) `wrap`, [server/admin.mjs](../../server/admin.mjs) and its section modules (`admin-*.mjs`), [server/partner.mjs](../../server/partner.mjs), [server/leads.mjs](../../server/leads.mjs) and [server/privacy.mjs](../../server/privacy.mjs).

## How a request is routed

```mermaid
flowchart TD
  R[Request] --> O["log.mjs wrap: request id, access log<br/>/healthz /readyz /metrics"]
  O --> H["server.mjs handler: decorateResponse (HSTS on HTTPS)"]
  H --> A{path}
  A -->|/healthz| HZ[health]
  A -->|/.well-known/security.txt| ST[security.txt]
  A -->|/api/pow| POW[challenge]
  A -->|/api/csp-report| CSP[CSP reports]
  A -->|/admin, /admin/*, /admin-assets/*| ADM[admin.mjs]
  A -->|/preview, /preview/*| PRV[admin.mjs preview]
  A -->|/partner, /partner/*| PRT[partner.mjs]
  A -->|/api/leads, /api/events, /api/unsubscribe, /api/download/*| API[API]
  A -->|other /api/*| N404[404 JSON]
  A -->|everything else| STAT[static: redirects, then dist/]
```

### Conventions

- **Client IP** is the socket address. With `TRUST_PROXY=<n>`, it is the n-th entry from the right of `X-Forwarded-For` (`clientIp`). Every per-IP limit uses `rateKey(ip)`, which groups IPv6 addresses by /64.
- **Rate limits** are in-memory sliding windows, one set per process. A blocked hit is not counted. The public API returns limit errors as JSON `{ ok: false, error: "rate_limited" }`.
- **Cross-site check (public API).** `crossSiteBlocked` refuses a request when `Sec-Fetch-Site` is present and is neither `same-origin` nor `none`, or when the `Origin` is not in the allowed set. The allowed set is the origin of `site.baseUrl`, the server's loopback origins, and any `ALLOWED_ORIGINS`. Clients that send neither header (non-browsers) pass.
- **Cross-site check (admin and partner).** A POST is refused (403, "Cross-site request refused") when `Sec-Fetch-Site` is anything other than `same-origin` or `none`, or when the `Origin` host differs from `Host`.
- **CSRF (admin and partner).** Every signed-in POST must carry the session's token in `_csrf`. Sign-in forms use a double-submit token (`_login` plus a cookie).
- **Body limits.** `/api/leads` 32 KB, `/api/events` 64 KB, `/api/csp-report` 8 KB, `/api/unsubscribe` 4 KB, admin forms 512 KB, sign-in forms 16 KB. Uploads are limited per route (see [Admin](#admin-admin)). A body over its limit gets 413.
- **Body timeouts.** A request body must finish within `REQUEST_TIMEOUT_MS` (default 30 s). On upload routes the limit is `UPLOAD_TIMEOUT_MS` (default 10 minutes). After that, the socket is closed.
- **Headers.** Every response carries `SECURITY_HEADERS` ([server/security-headers.mjs](../../server/security-headers.mjs)) and `Reporting-Endpoints`. HTTPS responses also carry HSTS. Admin and partner responses use `ADMIN_HEADERS` (a stricter CSP, `no-store`, `noindex`). See [10-security.md](10-security.md).
- **Errors.** A malformed URL or URI gets 400 `Bad request`. An unhandled error gets 500 `{ ok: false, error: "server_error" }`, without a stack trace.

## Operational routes

| Route | Method | Auth | Response |
|---|---|---|---|
| `/healthz` | GET, HEAD (else 405) | none | 200 `{ ok: true, build }`. `build` is the build ID from `<SITE_DIR>.private/build-info.json`, or `null`. It does not touch the database. (When the handler runs without the `log.mjs` wrapper, as in tests, it answers `{ ok: true }`.) |
| `/readyz` | GET, HEAD (else 405) | none | 200 or 503 `{ ok, checks: { db, site, disk, diskFreeMb }, build, mode, builtAt, release, uptimeS }`. `db` runs `SELECT 1`. `site` checks that `index.html` exists in `SITE_DIR`. `disk` requires at least `READYZ_MIN_FREE_MB` (default 256) free in `DATA_DIR`. |
| `/metrics` | GET, HEAD (else 405) | When `METRICS_TOKEN` is set: `Authorization: Bearer <METRICS_TOKEN>`. Otherwise: a loopback caller with no `X-Forwarded-For`. | 200 Prometheus text (`ommo_http_requests_total`, `ommo_http_request_duration_seconds`, `ommo_leads_total`, `ommo_csrf_rejected_total`, `ommo_publish_total`, `ommo_lockouts_total`, `ommo_build_info`, `ommo_process_start_time_seconds`). Any other caller gets 404 `{ ok: false }`. |
| `/.well-known/security.txt` | GET, HEAD (else 405 with `Allow: GET, HEAD`) | none | 200 `text/plain`, `Cache-Control: public, max-age=86400`. RFC 9116 fields: `Contact` (the site's contact form, `?topic=other&src=security-txt`), `Expires` (one year after the server started), `Preferred-Languages: en`, `Canonical`. This is the only `/.well-known/` file the server serves. |

Successful health, readiness and metrics calls are not written to the access log.

## Public API (`/api/*`)

### `GET /api/pow`

This route issues a proof-of-work challenge for the bot check ([server/bot-check.mjs](../../server/bot-check.mjs)).

| | |
|---|---|
| Method | GET (else 405) |
| Auth / CSRF | none |
| Query | `for=partner` for the partner sign-in. Anything else issues a `lead` challenge. |
| Rate limit | 60 per IP per 10 minutes (429) |
| 200 | `{ ok: true, challenge, difficulty, expiresAt }`. The challenge is valid for 30 minutes and can be used once. `difficulty` defaults to 16 bits (`POW_DIFFICULTY`). |
| 404 | No proof-of-work verifier is active (only with `BOT_CHECK=mock`) |

### `POST /api/leads`

This route receives a lead from a public form ([server/leads.mjs](../../server/leads.mjs) `handleLead`).

| | |
|---|---|
| Method | POST (else 405) |
| Auth | none |
| Cross-site | refused with 403 `{ ok: false, error: "cross_site_request" }` |
| Body | `application/x-www-form-urlencoded` or `application/json`, at most 32 KB (413 `payload_too_large`). Unparseable JSON gets 400 `bad_request`. |
| Rate limits | 8 per IP per 10 minutes (`LEADS_RATE_MAX`). Leads **without** a proof of work also have a stricter limit: `max(2, ceil(LEADS_RATE_MAX / 4))` per IP per 10 minutes, and 120 per hour site-wide. |
| Site-wide email caps | Lead alerts: 60 per hour (`LEAD_ALERTS_MAX`). Download-link emails: 120 per hour. Past a cap, the lead is still stored but no email is sent. |

**Request fields** (every form):

| Field | Meaning |
|---|---|
| `formType` | `expert`, `rfp` (retired form, still accepted), `download`, `security` or `subscribe` |
| `website` | Honeypot. If filled, the server answers success but stores nothing. |
| `fillMs` | How long the form was open, in milliseconds. Missing, or under 2500, means the lead is flagged for review. |
| `pow` | `<challenge>:<nonce>` from `/api/pow` |
| `captchaToken` | Only when `BOT_CHECK_PROVIDER` is `turnstile` or `recaptcha` |
| `privacyVersion`, `marketingVersion` | The consent wording version shown on the page. `privacyVersion` must equal the **published** `site.consentText.version`. |
| `sourcePage` | The page URL. Only the path and the `utm_*` parameters are kept. |
| `privacy`, `marketing` | Consent checkboxes |

**Form fields** (from `FORMS` in [src/lib/form-schema.mjs](../../src/lib/form-schema.mjs); `*` means required):

| `formType` | Fields |
|---|---|
| `expert` | `topic`\*, `fullName`\*, `email`\*, `company`\*, `role`\*, `message` (at most 2000 characters), `privacy`\*, `marketing`, hidden `industry`, `src`, `caseRef`, `persona` |
| `rfp` | `fullName`\*, `email`\*, `company`\*, `role`\*, `rfpStage`\*, `timeline`\*, `scope`\* (checkboxes), `therapy`, `markets`, `message` (at most 3000), `phone`, `privacy`\*, `marketing`, hidden `industry`, `src` |
| `download` | `email`\*, `company`, `asset`\* (hidden), `privacy`\*, `marketing` |
| `security` | `fullName`\*, `email`\*, `company`\*, `role`\*, `nda`\*, `message` (at most 2000), `privacy`\* |
| `subscribe` | `email`\*, `marketing`\* |

**Responses.** When the request sends `Accept: application/json` or a JSON `Content-Type`, the response is JSON:

| Status | Body |
|---|---|
| 200 | `{ ok: true, reference: "IND-YYMMDD-XXXXXX", route, emailed?: true, review?: "sensitive", notice? }`. `emailed` is set for a download: the signed link is emailed and never returned. `review` and `notice` are set when the message looks like an adverse event (see [11-privacy-and-compliance.md](11-privacy-and-compliance.md)). |
| 422 | `{ ok: false, errors: { field: message } }` for validation. For an outdated consent wording, the error is on `privacy`. A wrong, expired or replayed proof gets `{ ok: false, retry: "pow", errors: { form } }`, and the browser fetches a new challenge and retries once. |
| 429 | `{ ok: false, error: "rate_limited" }` |
| 403 / 405 / 413 / 400 | As described above |

Otherwise (a plain HTML form post), success is a 303 redirect to `/thanks/`. An error is a small HTML page that lists the errors, with a "Go back" link to the same-origin referrer path.

### `POST /api/events`

This route receives first-party analytics events.

| | |
|---|---|
| Method | POST (else 405); cross-site gets 403 |
| Body | JSON `{ events: [...] }`, at most 64 KB. Invalid JSON gets 400. |
| Rate limit | 240 per IP per minute (429 `{ ok: false }`) |
| GPC | When the request carries `Sec-GPC: 1`, the server returns 204 and records nothing |
| Processing | `sanitizeEvents` keeps at most 50 events per request. It drops event names not in `EVENT_NAMES` and keys not in `EVENT_KEYS`, keeps only strings, numbers and booleans, cuts strings to 300 characters, and removes query strings from `referrer`, `url`, `href` and `page`. Events are appended to `DATA_DIR/events.jsonl` until the file reaches `EVENTS_MAX_MB` (default 50). |
| 204 | Always, on success |

### `GET|HEAD|POST /api/unsubscribe`

This route withdraws marketing consent ([server/privacy.mjs](../../server/privacy.mjs) `handleUnsubscribe`).

| | |
|---|---|
| Methods | GET and HEAD show a confirmation page. POST records the withdrawal; RFC 8058 one-click POSTs are accepted. Any other method gets 405. |
| Auth | The signed `token` (`<email HMAC>.<signature>`) in the query or the POST body. The token never contains an email address and does not expire. |
| CSRF | none: the token itself authorizes the request. The public cross-site check is not applied to this route. |
| Rate limit | 30 per IP per 10 minutes (429 HTML page) |
| Responses | 200 HTML page (confirmation, or "You are unsubscribed"). 400 "This link is not valid". All responses are `no-store`, `noindex` and `Referrer-Policy: no-referrer`. A new withdrawal is audited as `consent.withdrawn`. |

### `GET /api/download/<id>`

This route serves an email-gated PDF from `<private dir>/downloads/<file>`.

| | |
|---|---|
| Query | `exp` (expiry in milliseconds) and `sig` (HMAC-SHA256 of `<id>\|<exp>` with `DOWNLOAD_SECRET`). The link is valid for 72 hours (`DOWNLOAD_LINK_TTL_MS`). |
| Lookup | The asset must be in the **published** `resources.downloads` with `gate: "email"` |
| 200 | `application/pdf`, `Content-Disposition: attachment`, `Cache-Control: private, no-store` |
| 403 | `{ ok: false, error: "link_expired_or_invalid" }` |

### `POST /api/csp-report`

This route receives CSP violation reports.

| | |
|---|---|
| Method | POST (else 405) |
| Content-Type | `application/csp-report`, `application/reports+json` or `application/json` (else 415) |
| Body | At most 8 KB |
| Rate limit | 20 per IP per minute, and 600 per hour site-wide. Over the limit, the server answers 204 silently. |
| Processing | `sanitizeCspReports` keeps at most 10 reports, each reduced to the directive, the blocked origin or keyword, the page and script paths, the line, the column and the disposition. Reports are logged as `[csp]` warnings, never stored. |
| 204 | Always |

### Other `/api/*`

Any other path under `/api/` gets 404 `{ ok: false }`.

## Admin (`/admin/*`)

All admin routes are handled by [server/admin.mjs](../../server/admin.mjs) and its section modules. Every response uses `ADMIN_HEADERS`. The only methods accepted are GET, HEAD and POST (others get 405). A cross-site POST gets 403. Every POST after sign-in must carry `_csrf`; a wrong token gets a 403 "Form expired" page and audit `csrf.rejected`.

**Unauthenticated requests:**

- a GET (except under `/admin/preview`) redirects with 303 to `/admin/login`
- any other method gets 404
- a POST whose session ended gets 401: JSON `{ signedIn: false }` for scripts and `/admin/session/keepalive`, or the "session ended" page for forms (their fields are kept, see [07-admin-cms.md](07-admin-cms.md#sessions))

**Role.** "A" means Admin only. Editors get 404 there, except the CSV export, which gives Editors 403.

### Assets and session

| Route | Method | Auth | Notes |
|---|---|---|---|
| `/admin-assets/admin.css`, `admin.js`, `preview.css` | GET, HEAD | none | `no-cache` |
| `/admin-assets/fonts/outfit-latin-var.woff2`, `nunito-sans-latin-var.woff2` | GET, HEAD | none | `max-age=86400` |
| `/admin/login` | GET | none | The sign-in form. Sets `ommo_login`. A signed-in user is redirected (303) to `/admin`. |
| `/admin/login` | POST | `_login` token | Fields: `email`, `password`, `_login`. For the second step: `step=mfa`, `code`. Limits: 20 per IP and 10 per account per 15 minutes, 10 two-step codes per 15 minutes, and a lockout after 5 failures. Results: 303 to `/admin` (or `/admin/account`, or the restored page). 401 for wrong credentials. 400 for an expired form. 429 when rate-limited. 200 for the code step. |
| `/admin/session/status` | GET | cookie (optional) | 200 `{ signedIn, remainingMs, idleMs, warnMs }`. Does not extend the session. |
| `/admin/session/keepalive` | POST | session + `_csrf` | JSON 200 `{ signedIn: true, ... }` when `Accept: application/json`, else 303 to `/admin` |
| `/admin/restore?p=<path>` | GET | session | `{ path, fields }` once, for the same user and path; else `{ fields: [] }` |
| `/admin/logout` | POST | session + `_csrf` | 303 to `/admin/login`. Audit `logout`. |
| `/admin/account` | GET, POST | session | POST fields: `current`, `password`, `confirm`. 5 attempts per 15 minutes (429). 422 when invalid. 303 on success. |
| `/admin/account/mfa` | GET, POST | session | POST `action` = `start`, `confirm` (with `code`) or `disable` (with `password`, `code`). 422 for a wrong code, 429 when rate-limited. |

### Content, cases, publishing

| Route | Method | Role | Fields / notes |
|---|---|---|---|
| `/admin`, `/admin/` | GET | E A | Dashboard |
| `/admin/content` | GET | E A | Index of `CONTENT_DOCS` |
| `/admin/content/<key>[/<item>]` | GET, POST | E A | POST fields `v:<path>` and `l:<path>.<i>.<k>` (`.idx`, `.remove`). 422 with errors. 303 `?flash=saved` or `?flash=nochange`. |
| `/admin/cases` | GET | E A | Query `q`, `industry`, `offering`, `status` |
| `/admin/cases/new` | GET, POST | E A | Case form (`parseCaseForm`). 422 or 303. |
| `/admin/cases/<slug>` | GET, POST | E A | Edit. 422 with errors. Figure removal confirmation via `fig_remove`, `fig_keep`, `fig_remove_confirmed`. |
| `/admin/cases/<slug>/status` | POST | E A | `status` = `published`, `unpublished` or `archived`. 409 while still featured. |
| `/admin/cases/<slug>/image` | POST multipart | E A | `file`, `alt`, `action`. At most 8 MB per file (413 above). Errors come back as 303 `?imgerr=`. |
| `/admin/media/<24 hex>` | GET, HEAD | E A | The stored image, `private, no-store` |
| `/admin/featured` | GET, POST | E A | Per item: `<id>_case`, `<id>_figures` (at most 3), `<id>_line`, `<id>_verify`, `<id>_also_<i>`; plus `list_<key>_<i>`. 422 with errors. |
| `/admin/publish` | GET, POST | E A | POST `note`. 303 `?flash=published`. 409 when blocked by issues or another build is running. 500 when the build fails. |
| `/admin/publish/status` | GET | E A | `{ busy, progress }` |
| `/admin/publish/preview` | POST | E A | 303 `?flash=preview`, or 500 |
| `/admin/publish/rollback` | POST | E A | `id`. 303, or 409. |
| `/admin/publish/discard` | POST | E A | `key`. 303. |
| `/admin/preview[/<path>]` | GET, HEAD | E A | 303 to `/preview/<token>/<path>` |
| `/admin/audit?page=<n>` | GET | E A (redacted for Editors) | 50 rows per page |

### Leads, privacy, settings

| Route | Method | Role | Fields / notes |
|---|---|---|---|
| `/admin/leads` | GET, HEAD | E A | Query `queue=pv`, `form`, `group`, `status`, `from`, `to` (`YYYY-MM-DD`), `q`, `page` |
| `/admin/leads.csv` | GET | A (Editor 403) | Same filters as the list. `text/csv` attachment `leads-YYYY-MM-DD.csv`. Audit `leads.export`. |
| `/admin/leads/<id>` | GET, HEAD | E A | Detail |
| `/admin/leads/<id>/status` | POST | E A | `status` = `new`, `contacted`, `closed` or `spam` |
| `/admin/leads/<id>/notes` | POST | E A | `notes`, at most 5000 characters (422 if longer) |
| `/admin/leads/<id>/reveal` | POST | E A | Returns the detail page with the message shown. Audit `lead.reveal`. |
| `/admin/leads/<id>/pv` | POST | E A | `pv` = `not_ae`, `possible_ae` or `forward` |
| `/admin/leads/<id>/hold` | POST | A | `hold` = `1` or `0` |
| `/admin/leads/<id>/delete` | POST | A | Hard delete, then 303 to `/admin/leads` |
| `/admin/leads/requests` | GET, HEAD | A | Register |
| `/admin/leads/requests/new` | POST | A | `email`, `type`, `received`, `notes`. 422 or 303. |
| `/admin/leads/requests/<id>` | GET, HEAD | A | Data held about the address |
| `/admin/leads/requests/<id>/export.json` | GET | A | JSON attachment `<reference>.json`. Audit `dsar.export`. |
| `/admin/leads/requests/<id>/erase` | POST | A | Without `confirm`: shows the confirmation. With `confirm=<reference>`: erases. 409 when the request is closed. |
| `/admin/leads/requests/<id>/complete` | POST | A | `status` = `completed` or `rejected` |
| `/admin/settings` | GET, HEAD, POST | A | `alert`, `pv`, `retention`, `ret_accessLog`, `ret_auditIp`, `ret_events`, `ret_outbox`, `ret_logs` (1 to 3650). 422 with errors. |
| `/admin/settings/test` | POST | A | Sends a test alert |
| `/admin/settings/retention` | POST | A | Runs retention now |

### Partner administration

| Route | Method | Role | Fields / notes |
|---|---|---|---|
| `/admin/partners` | GET | A | List |
| `/admin/partners/new` | GET, POST | A | `name`, `organisation`, `username`, `expires`, `resources[]`. 201 with the one-time password, or 422. |
| `/admin/partners/<id>` | GET, POST | A | `name`, `organisation`, `active`, `expires`, `resources[]` |
| `/admin/partners/<id>/password` | POST | A | 200 with the new one-time password |
| `/admin/partners/<id>/delete` | POST | A | 303 |
| `/admin/partner-resources` | GET | A | List |
| `/admin/partner-resources/new` | GET, POST multipart | A | `title`, `type`, `description`, `sort`, `visible`, `kind`, `url`, `file`, `partners[]`. At most 50 MB per file. 422 for a bad type. |
| `/admin/partner-resources/<id>` | GET, POST multipart | A | Same fields, without `kind` |
| `/admin/partner-resources/<id>/delete` | POST | A | 303 |
| `/admin/partner-access-log` | GET | A | Query `partner`, `page` (100 per page) |

**Multipart rules** ([server/multipart.mjs](../../server/multipart.mjs)): multipart bodies are accepted only on the two upload routes. Anywhere else, or when a password change is due, the server answers 415 "Uploads are not accepted here". Per request: 1 file (field `file`), at most 50 fields, at most 64 KB per field, at most 8 KB of part headers, and a total of the file limit plus 1 MB. Temporary files go to `DATA_DIR/uploads/tmp` and are removed on every failure.

## Preview (`/preview/<token>/...`)

| | |
|---|---|
| Method | GET, HEAD (else 405) |
| Auth | No cookie is read. The 32-character token is issued by `/admin/preview` and bound to the admin session. It stops working after 30 minutes, at sign-out, or when the session expires. |
| Responses | 404 text "Preview link expired." for an invalid token. 303 to add a trailing slash. 200 for files from the preview build: HTML links are rewritten to stay under `/preview/<token>/`, `__preview.css` and a banner are added, and a missing page serves the preview's `404.html`. A missing preview build gets the 404 "No preview yet" page. |
| Headers | The site CSP plus `sandbox allow-scripts allow-popups allow-forms`, `no-store`, `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: no-referrer`, `Cross-Origin-Resource-Policy: cross-origin`. Non-HTML responses also get `Access-Control-Allow-Origin: *`. |

## Partner portal (`/partner/*`)

Every response uses `ADMIN_HEADERS`. The only methods accepted are GET, HEAD and POST (others get 405). A cross-site POST gets 403.

| Route | Method | Auth | Fields / responses |
|---|---|---|---|
| `/partner/assets/partner.css`, `partner.js`, `fonts/<name>.woff2` | GET, HEAD | none | `max-age=3600` |
| `/partner/login` | GET | none | The form, with cookie `ommo_plogin`. A signed-in partner is redirected (303) to `/partner/`. |
| `/partner/login` | POST | `_login` or same-origin | `username`, `password`, `_login`, `pow`. Limits: 20 per IP and 10 per account per 15 minutes, 8 per IP per 15 minutes without a proof, and a lockout after 5 failures. Results: 303 to `/partner/` or `/partner/password`. 401, 400, or 429. |
| `/partner/session/status` | GET | cookie (optional) | `{ signedIn, remainingMs, idleMs, warnMs }` |
| `/partner/session/keepalive` | POST | session + `_csrf` | 200 status JSON. 401 without a session. 403 JSON `{ error: "csrf" }` for a bad token. |
| `/partner/logout` | POST | session + `_csrf` | 303 to `/partner-access/`. 403 for a bad token. A GET redirects to `/partner/`. |
| `/partner/password` | GET, POST | session (+ `_csrf`) | `current`, `password`, `confirm`. 5 attempts per 15 minutes (429). 422 when invalid. 303 to `/partner/` on success. |
| `/partner`, `/partner/` | GET | session | `/partner` redirects (303) to `/partner/`. The list of resources. |
| `/partner/r/<id>` | GET, HEAD | session | A file stream (200) or a 303 to the link. 404 when the partner may not see it. |

**Without a session:** a POST gets 403 "Session expired. Sign in again." Any other request is redirected (303) to `/partner/login`. **While a password change is due:** GETs are redirected to `/partner/password`, and POSTs get 403. Any other POST, or an unknown path, gets 404.

## Static site (everything else)

| Step | Behavior |
|---|---|
| Method | GET and HEAD only (else 405 `Allow: GET, HEAD`) |
| Legacy redirects | `DIST/_redirects.json` is re-read at most every 2 s. The lookup tries the exact path, its encoded form, the path with a trailing slash, `/x/index.html` as `/x/`, and then a case-insensitive match. Match: 301, with the visitor's query string carried over (`redirectLocation`). |
| Rejected paths | A path containing `\`, `\0` or `//`, a segment starting with `.`, `_redirects*`, `_headers` or `_private`, or a path escaping `DIST`: 404 (the `404.html` page). `/404.html` itself is served with status 404. In production, `/__review/` and `/design-system/` get 404. |
| Canonical form | `/path/index.html` redirects (301) to `/path/`. Upper-case page URLs redirect (301) to lower case, except under `/assets/` and `/downloads/`. A directory without a trailing slash redirects (301) to the slash form. |
| Files | Weak `ETag` with 304 support. `Cache-Control`: `public, max-age=31536000, immutable` for hashed assets, `no-cache` for HTML, `public, max-age=3600` otherwise. Text files are served from pre-compressed `.br` or `.gz` copies when the browser accepts them (`Vary: Accept-Encoding`). `.mp4` and `.webm` support byte ranges (206, or 416 for a bad range). |
