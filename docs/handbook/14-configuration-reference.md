# Configuration reference

What this covers: every environment variable that the build, the server, the CLI tools, the tests and the developer tools read, with its component, default, whether production needs it, and its effect. It also covers the build flags of [src/build.mjs](../../src/build.mjs), the Docker build arguments, and the settings that live in the database and are edited on the admin Settings page.

The list was made by searching the code for `process.env` (and for the `env` objects that [server/bot-check.mjs](../../server/bot-check.mjs), [server/mailer.mjs](../../server/mailer.mjs), [server/transport.mjs](../../server/transport.mjs), [server/runtime-check.mjs](../../server/runtime-check.mjs), [server/privacy.mjs](../../server/privacy.mjs) and [src/lib/](../../src/lib/) receive), then cross-checked against [.env.example](../../.env.example). Variables that `.env.example` does not list are marked "not in .env.example". How these settings are used in deployment is in [13-deployment-and-operations.md](13-deployment-and-operations.md); for tests, see [12-testing-and-ci.md](12-testing-and-ci.md).

**Reading the tables.** "Prod" says whether a production deployment must set the variable: **Required** (the server refuses to start without it), **Set** (strongly recommended; the default is wrong or unsafe for production), or "-" (the default is fine). Booleans are on only for the exact value shown (usually `1`). Numbers are read with `Number()`, so an invalid value becomes `NaN`; keep to whole numbers.

## 1. Runtime and paths

| Name | Component | Default | Prod | Effect |
|---|---|---|---|---|
| `NODE_ENV` | server ([server/server.mjs](../../server/server.mjs), [server/admin.mjs](../../server/admin.mjs)), [server/transport.mjs](../../server/transport.mjs), [server/runtime-check.mjs](../../server/runtime-check.mjs) | unset (development) | **Set** `production` | `production` turns on: the secret checks (`assertProductionSecrets`), the refusal of `BOT_CHECK=mock` (`assertProductionVerifier`), two-step verification required for admins (unless `ADMIN_MFA_REQUIRED=0`), publish builds with `--production` (unless `PUBLISH_BUILD_ARGS` is set), and it makes `INSECURE_DEV_COOKIES` ignored. The image and compose set it. The test helper clears it for test servers. |
| `HOST` | server | `127.0.0.1` | Set `0.0.0.0` in Docker | Bind address. Also added to the allowed origins as `http://HOST:PORT`. |
| `PORT` | server; Docker `HEALTHCHECK` | `4173` | - | Listen port. |
| `DATA_DIR` | server, build, [server/admin-cli.mjs](../../server/admin-cli.mjs), [server/mfa-cli.mjs](../../server/mfa-cli.mjs), [server/log.mjs](../../server/log.mjs), [src/lib/content-source.mjs](../../src/lib/content-source.mjs), [src/lib/privacy-notice.mjs](../../src/lib/privacy-notice.mjs), [src/lib/seo.mjs](../../src/lib/seo.mjs) | `local-data` under the code folder. [scripts/container-init.mjs](../../scripts/container-init.mjs) defaults to `/data`. | **Set** (`/data` in Docker) | Folder for `ommo.db`, uploads, releases, preview, `publish.lock`, backups and caches. Holds PII: owner-only, encrypted disk. The build reads published content from it and takes its lock there. |
| `SITE_DIR` | server, [server/log.mjs](../../server/log.mjs) (`/readyz`), build (live-lock detection), container-init | `dist` (container-init: `DATA_DIR/site`) | Set `../data/site` in Docker | The live site folder the server serves and publish replaces, resolved against the code folder (absolute paths are used as given). Gated files are read from `<SITE_DIR>.private`. A build whose output equals `SITE_DIR` takes the live-site lock. |
| `TRUST_PROXY` | server, [server/log.mjs](../../server/log.mjs) | `0` | **Set** `1` behind nginx | Number of trusted proxy hops for the client IP (rate limits, logs) and for HTTPS detection (`X-Forwarded-Proto`). Without it the server warns once when it sees `X-Forwarded-For`. |
| `ALLOWED_ORIGINS` | server | none (always allowed: `site.baseUrl` origin, `http://HOST:PORT`, `http://127.0.0.1:PORT`, `http://localhost:PORT`) | **Set** to the public `https://` origin | Comma-separated extra origins accepted for POSTs. Others get 403. |
| `PUBLIC_BASE_URL` | server | `site.baseUrl` from content | Set if different | Base of the download links e-mailed to visitors. |
| `ADMIN_BASE_URL` | server, [server/backend.mjs](../../server/backend.mjs) | `site.baseUrl` from content | Set if different | Base of the admin link in lead alert e-mails. |
| `OMMO_SKIP_NODE_CHECK` | [server/runtime-check.mjs](../../server/runtime-check.mjs) (server, build, CI, CLI, loadtest) | unset | Never | `1` turns the "Unsupported Node.js" exit into a warning. |

## 2. Secrets

Generate each with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. In production the three required secrets must each be 32+ characters, have at least 10 different characters, not start like a placeholder (`change`, `replace`, `placeholder`, `example`, `your-`, `<`), and all differ (`secretProblem`, `checkProductionSecrets` in [server/runtime-check.mjs](../../server/runtime-check.mjs)).

| Name | Component | Default (development) | Prod | Effect |
|---|---|---|---|---|
| `DOWNLOAD_SECRET` | server | A random key per process ([server/server.mjs](../../server/server.mjs) `createHandler`), so download links stop working after a restart. `.env.example` says a database-stored key is used; the code uses a per-process key. | **Required** | Signs gated download links (valid 72 hours). |
| `ADMIN_SESSION_SECRET` | [server/admin.mjs](../../server/admin.mjs) | Generated and stored in `settings` (`session_secret`) | **Required** | HMAC key for the admin session cookie. Rotation signs out all admins. |
| `PARTNER_SESSION_SECRET` | [server/partner.mjs](../../server/partner.mjs) | Generated and stored in `settings` (`partner_session_secret`) | **Required** | HMAC key for the partner session cookie. |
| `MFA_ENCRYPTION_KEY` | [server/mfa.mjs](../../server/mfa.mjs), [server/admin.mjs](../../server/admin.mjs) | If unset or shorter than 32 characters: generated and stored in `settings` (`mfa_key`) | Set | Master key that encrypts admin TOTP secrets (AES-256-GCM via HKDF). Changing it invalidates every enrolment ([13-deployment-and-operations.md](13-deployment-and-operations.md#secret-rotation)). |
| `POW_SECRET` | [server/bot-check.mjs](../../server/bot-check.mjs) `verifierFromEnv` | Random per process (production logs a warning) | Set | Signs proof-of-work challenges. A restart without it only makes open forms fetch a new challenge. |
| `PRIVACY_HMAC_SECRET` | [server/privacy.mjs](../../server/privacy.mjs) `privacySecret` (not in .env.example) | If unset or shorter than 32: generated and stored in `settings` (`privacy_hmac_secret`) | - | Key for the e-mail hashes in the consent ledger, suppression list and erasure tombstones. Changing it after data exists breaks the match between old hashes and new ones; Not determined from the code whether a rotation procedure exists. |

## 3. Admin and partner security

| Name | Component | Default | Prod | Effect |
|---|---|---|---|---|
| `ADMIN_MFA_REQUIRED` | [server/admin.mjs](../../server/admin.mjs) | on in production, off in development | - | `1` requires TOTP two-step verification for admins in any mode; `0` turns the requirement off in production. |
| `INSECURE_DEV_COOKIES` | [server/transport.mjs](../../server/transport.mjs) `cookieSecure` | unset | Never (ignored in production) | `1` issues cookies without `Secure` over plain HTTP to a non-loopback host in development. Loopback hosts never get `Secure` anyway; HTTPS requests always do. |
| `ADMIN_IDLE_MS` | [server/admin.mjs](../../server/admin.mjs) (not in .env.example) | 30 minutes (`IDLE_MS` in [server/auth.mjs](../../server/auth.mjs)) | - | Shorter admin idle sign-out, accepted only between 10 000 ms and 30 minutes. Used by `tests/admin-a11y.mjs`. The timeout warning opens 5 minutes (or a third of the timeout) before. |
| `PARTNER_IDLE_MS` | [server/partner.mjs](../../server/partner.mjs) (not in .env.example) | 30 minutes (`PARTNER_IDLE_MS`) | - | Same for partner sessions. |

## 4. Bot check, leads and e-mail

| Name | Component | Default | Prod | Effect |
|---|---|---|---|---|
| `BOT_CHECK` | [server/bot-check.mjs](../../server/bot-check.mjs) | unset (self-hosted proof of work + honeypot + timing) | Never `mock` | `mock` selects an always-pass verifier for development; production refuses to start with it. |
| `POW_DIFFICULTY` | bot-check | `16` (bits, `POW_DEFAULT_DIFFICULTY`) | - | Proof-of-work difficulty. Raise (e.g. 18) during a spam flood. |
| `BOT_CHECK_PROVIDER` | bot-check | unset | - | `turnstile` or `recaptcha`: an optional external check on top of the proof of work. Only active when `BOT_CHECK_SECRET` is also set. |
| `BOT_CHECK_SECRET` | bot-check | unset | With a provider | The provider's secret key. |
| `BOT_CHECK_MIN_SCORE` | bot-check | `0.5` | - | Minimum reCAPTCHA score. |
| `CRM_ADAPTER` | server | `db` | - | `jsonl` selects the legacy file adapter; any other value (including `mock`) uses the database. |
| `LEADS_RATE_MAX` | server | `8` | - | Lead submissions per IP per window (10 minutes per .env.example). `tests/qa.mjs` sets 200. |
| `LEAD_ALERTS_MAX` | server | `60` | - | Site-wide lead alert e-mails per hour. Past it, leads are stored without an alert. |
| `EVENTS_MAX_MB` | server | `50` | - | Cap of the analytics event log `events.jsonl`. |
| `LOCAL_INBOX` | server | unset | - | Retired. If set, the server only warns that leads are in `/admin/leads`. |
| `SMTP_HOST` | [server/mailer.mjs](../../server/mailer.mjs) | unset | Set | SMTP server for alerts and download-link e-mails. Unset: messages are only written to the outbox table. |
| `SMTP_PORT` | mailer | `587` | - | Port. `465` implies implicit TLS. |
| `SMTP_USER`, `SMTP_PASS` | mailer | empty | Set | Credentials (AUTH PLAIN, falling back to AUTH LOGIN). |
| `SMTP_FROM` | mailer | empty | Set | Sender address. |
| `SMTP_SECURE` | mailer | off | - | `1` = implicit TLS. |
| `SMTP_ALLOW_INSECURE` | mailer | off | Never | `1` allows SMTP without STARTTLS. |
| `SMTP_TLS_REJECT_UNAUTHORIZED` | mailer | on | Never `0` | `0` disables certificate checks. |

## 5. Server limits

| Name | Component | Default | Prod | Effect |
|---|---|---|---|---|
| `HEADERS_TIMEOUT_MS` | server | `15000` | - | `server.headersTimeout`. |
| `REQUEST_TIMEOUT_MS` | server | `30000` | - | Deadline for a request body, enforced per request. |
| `UPLOAD_TIMEOUT_MS` | server | `600000` (10 min) | - | Body deadline on upload routes; `server.requestTimeout` is this plus 5 s. |
| `KEEPALIVE_TIMEOUT_MS` | server | `5000` | - | `server.keepAliveTimeout`. |
| `MAX_CONNECTIONS` | server | `1024` | - | `server.maxConnections`. |

## 6. Observability

| Name | Component | Default | Prod | Effect |
|---|---|---|---|---|
| `LOG_LEVEL` | [server/log.mjs](../../server/log.mjs) | `info` | - | `debug`, `info`, `warn` or `error`. |
| `LOG_FORMAT` | log | `json` | - | `json` (one object per line) or `text`. |
| `METRICS_TOKEN` | log | unset (loopback callers only) | Set if scraping remotely | `/metrics` then requires `Authorization: Bearer <token>`. |
| `READYZ_MIN_FREE_MB` | log | `256` | - | `/readyz` reports `disk` below this free space in `DATA_DIR`. |

## 7. Build and publish

| Name | Component | Default | Prod | Effect |
|---|---|---|---|---|
| `PUBLISH_BUILD_ARGS` | [server/admin.mjs](../../server/admin.mjs) (publish), container-init (upgrade rebuild) | admin: `--production` in production, none in development; container-init: `--production` | - | Space-separated build flags for publish and upgrade builds. An empty string means a review build. |
| `OMMO_CACHE_DIR` | build; set by CI | `DATA_DIR/cache/compress` when `DATA_DIR` is set, else `.cache/compress` | - | Content-hash cache of `.br`/`.gz` files. Entries unused for 30 days are pruned. Safe to delete. |
| `OMMO_REBUILD_ON_UPGRADE` | container-init | on | - | `0` skips the rebuild of the live site after an image upgrade (then publish from the admin). |
| `IMAGE_SITE` | container-init | `/app/site-image` (code folder `site-image`) | Set for systemd | The site built at image build time, used to seed an empty live folder. |
| `OMMO_OUT` | build | unset (`dist/`) | - | Builds into `.out-<name>/` (letters, digits, `-` only); reports are not written. Ignored when `OMMO_OUT_DIR` is set. |
| `OMMO_OUT_DIR` | build; set by publish and container-init | unset | - | Absolute output folder (gated files go to `<dir>.private`). |
| `CONTENT_DIR` | build, [src/lib/content-source.mjs](../../src/lib/content-source.mjs), [src/lib/seo.mjs](../../src/lib/seo.mjs); set by publish | unset | - | Read content from this folder (publish exports drafts there). Wins over `CONTENT_SOURCE`. |
| `CONTENT_SOURCE` | build, content-source, seo | `auto` | - | `auto`: published content in `DATA_DIR/ommo.db` if it holds content, else `content/*.json`. `files`: always `content/*.json`. `db`: require the database (fail if empty). |
| `MEDIA_DIR` | build; set by publish | `DATA_DIR/uploads/media` | - | Uploaded case images copied into `assets/uploads/`. |
| `OMMO_REPORTS_DIR` | build | `reports/` for builds into `dist/`; none for isolated builds | - | Where `CONTENT-STATUS.md` and `nginx-site.conf` go. |
| `OMMO_LINKS_WARN` | build | unset | - | Any value turns broken internal links and anchors into a warning instead of exit code 3. |
| `BACKEND_URL` | build | unset | - | Adds an `/api/*` proxy rule to `_redirects` for static hosts. |
| `LEAD_RETENTION_DAYS` | build, [src/lib/privacy-notice.mjs](../../src/lib/privacy-notice.mjs) (not in .env.example) | the Settings value in the database, else `365` | - | Overrides (1–3650) the lead retention period **stated in the privacy notice under forms**. It does not change the retention job, which reads the database setting. |

## 8. Tests, CI and tools

| Name | Component | Default | Effect |
|---|---|---|---|
| `CHROME` | `scripts/ci.mjs`, `tests/admin-e2e.mjs`, `tests/admin-a11y.mjs`, `tests/offer-scroll-e2e.mjs` | `C:/Program Files/Google/Chrome/Application/chrome.exe` (CI: `/usr/bin/google-chrome` off Windows) | Chrome executable. `tests/qa.mjs` ignores it. |
| `E2E_PORT` | admin-e2e, offer-scroll-e2e, `tests/helpers/serve.mjs` | a free port | Preferred port. |
| `E2E_OUT` | admin-e2e (not in .env.example) | `admin-e2e` | Build folder `.out-<name>`. |
| `E2E_KEEP` | admin-e2e, admin-a11y (not in .env.example) | unset | Any value keeps the temp data folder. |
| `A11Y_PORT` | admin-a11y (not in .env.example) | a free port | Preferred port. |
| `A11Y_OUT` | admin-a11y (not in .env.example) | `admin-a11y` | Build folder name. |
| `QA_SITE_DIR` | `tests/qa.mjs` | `dist` | Build to test; anything else is isolated mode. |
| `QA_PORT` | qa | `4174` | Preferred port. |
| `QA_ARTIFACTS_DIR` | qa (not in .env.example) | `qa-artifacts/` | Artifacts, and in isolated mode data and report. |
| `CI_OUT` | `scripts/ci.mjs` (not in .env.example) | `ci-<pid>` | CI build folder name. |
| `CI_AUDIT_LEVEL` | ci | `high` | `npm audit` level. |
| `npm_execpath` | ci (set by npm) | - | Used to run `npm audit` with the same npm. |
| `BASE` | `tools/shots.mjs`, `tools/hero-video-check.mjs` | `http://127.0.0.1:4173` | Site to screenshot or check. |
| `CLAIMS_DIR` | `tools/claims-inventory.mjs` | `dist` | Build to read. |
| `OMMO_DIR` | `tools/css-prune.mjs` (default `dist`), `tools/css-usage.mjs` (default `.out-css`) | see left | Build to analyze. |

The tools in `tools/` are one-off audit and design helpers, not part of the build ([04-codebase-tour.md](04-codebase-tour.md)).

## 9. Docker build arguments

| Argument | Default | Effect |
|---|---|---|
| `NODE_IMAGE` | `node:24-slim@sha256:a5f4366e…` | Base image, pinned by digest. |
| `BUILD_FLAGS` | `--production` (compose also passes `--production`) | Flags for the image's seed build. `--production --allow-placeholders` makes a preview image. |

## 10. Build flags ([src/build.mjs](../../src/build.mjs))

| Flag | Effect |
|---|---|
| (none) | **Review build**: placeholders and verify flags visible, every page `noindex`, `robots.txt` disallows all, `/__review/` content-status page included. |
| `--production` | **Production build**: production rendering and robots/sitemap. Exits 2 while any placeholder or verify flag (rendered or only in content) remains. |
| `--allow-placeholders` | With `--production`: production rendering, but placeholders do not block (build mode `production-preview`; `robots.txt` disallows all). For preview only. |
| `--netlify-review` | With `--production` (required): writes a static review copy to `review-netlify/` for hosts such as Netlify, and leaves `dist/` alone. Every page is `noindex` (meta tag, `robots.txt`, `X-Robots-Tag`) and there is no sitemap. Each page shows a "Review copy" banner. Forms are replaced by a "switched off" note. Partner and admin links are hidden, there are no analytics or CSP-report endpoints, and no `.br`/`.gz` copies are written. |
| `--content=files` | Same as `CONTENT_SOURCE=files`. |
| `--no-lock` | Do not take `DATA_DIR/publish.lock`, even when building into the live folder. Use only when you know no publish can run. |

Exit codes: `0` success; `1` runtime or content error (for example wrong Node, invalid content, a JS syntax error in the bundle); `2` production gate; `3` broken internal links or anchors; `4` the new build could not be moved into place (the previous build is unchanged); `5` the live-site lock is held by a publish or another build.

## 11. Settings in the admin (database)

These are not environment variables. They are rows in the `settings` table of `ommo.db`, edited by an Admin (not an Editor) at `/admin/settings` ([server/admin-leads.mjs](../../server/admin-leads.mjs) `settingsPage`). Every change writes a `settings.update` audit row. See [07-admin-cms.md](07-admin-cms.md) and [11-privacy-and-compliance.md](11-privacy-and-compliance.md).

| Field | Settings key | Default | Effect |
|---|---|---|---|
| Shared inbox for lead alerts | `lead_alert_to` | empty (no alerts) | One address that receives a short alert per new lead (reference, form, offer group, admin link; no contact details or message). |
| Safety review address | `pv_review_to` | empty (uses the lead alert address) | Receives alerts for leads whose message may describe an adverse event, and the "Forward" action on such a lead. |
| Leads: delete after (days) | `lead_retention_days` | 365 | Lead records; legal holds are kept. Also caps how long backups are kept, and is shown in the privacy notice at the next publish. |
| Partner access log | `retention_access_log_days` | 365 | Partner sign-ins and file views. |
| Addresses in the audit log | `retention_audit_ip_days` | 365 | After this, IPs and browsers are removed from audit entries. |
| Analytics events | `retention_events_days` | 396 | `events.jsonl` entries. |
| Alert outbox | `retention_outbox_days` | 90 | Copies of alert e-mails. |
| Server logs and CSP reports | `retention_logs_days` | 30 | Not stored by the application; set host or container log rotation to this. |

Retention values must be whole numbers from 1 to 3650 ([server/privacy.mjs](../../server/privacy.mjs) `RETENTION`). The retention job applies them at server start and daily. The page also shows fixed periods (sessions, consent ledger, data requests register, erasure tombstones, backups), whether SMTP is configured, the last retention run, and the last 50 outbox rows. Its two buttons are "Send a test alert" (`POST /admin/settings/test`) and "Run retention now" (`POST /admin/settings/retention`).

Other `settings` keys are written by the code, not by people: `session_secret`, `partner_session_secret`, `mfa_key`, `privacy_hmac_secret` (development fallbacks for the secrets above), per-user MFA records, `preview`, `retention_last_run`, `retention_last_result` and the `leads.jsonl` import markers. Treat a copy of the database as containing these keys.
