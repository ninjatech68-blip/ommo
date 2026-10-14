# Security review: admin backend and partner portal (pre-launch)

Date: 12 Oct 2026. Scope: `server/*` (server, db, auth, admin and its section modules, admin views, CLI, publish, case/content schemas, leads, lead store, CRM adapter, mailer, multipart, file types, partner portal, security headers), `server/admin-assets/*`, `server/partner-assets/*`, `src/build.mjs` (CONTENT_DIR, database export, uploaded images), `src/lib/content-source.mjs`, `src/lib/form-schema.mjs`, `src/templates/pages-evaluate.mjs` (partner sign-in page). Standard: OWASP ASVS 4.0 Level 2, applied to code review plus dynamic tests.

**Result: no Critical or High findings. 4 Medium (all fixed or mitigated in code, one still needs a vendor decision before launch), 16 Low (6 fixed, 10 documented with recommendations).**

## Method

- Line-by-line review of every module in scope; evidence references are `file:line` after the fixes.
- Dynamic XSS sweep of the public build: 1,652 prose strings across all `content/*.json` documents were given the payload `<img src=x onerror=alert(1)>"'&`, built with `CONTENT_DIR`, and the output was searched: **0 unescaped occurrences in HTML/XML/JSON/TXT, 51 pages with the escaped form**. The template engine (`src/lib/html.mjs`) escapes by default; every `raw()` in templates and admin views carries only code-built markup (SVG built with `escape()`, aria attribute strings from fixed ids, numeric width/height).
- Stored-XSS test through the real handler: payloads in lead name, company, message, UTM, User-Agent and Referer, a partner name/organisation and a case title/summary, then every admin page that shows them (tests/security.test.mjs).
- ReDoS timing of every regular expression that sees public input.
- Supply chain: `package.json` has **no `dependencies`** (only `axe-core` and `playwright-core` as test devDependencies). Server and build import only `node:*` modules. The public site self-hosts GSAP 3.13.0 + ScrollTrigger (client side, motion pages only; licence noted for Legal in `src/assets/vendor/README.txt`).

## Findings

| ID | Severity | Area | Evidence | Fix | Status | Test |
|---|---|---|---|---|---|---|
| SR-01 | Medium | DoS / ReDoS (public `/api/leads`) | `src/lib/form-schema.mjs:131` `EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/` was evaluated even when the value exceeded its 200-character limit (`:177-181` before the fix). A 30,000-character dotted email in a 32 KB body blocked the event loop for ~650 ms per request; 8 per IP per 10 min, unlimited across IPs. | Length is checked first and an over-long value is rejected before any regular expression runs (`form-schema.mjs:178-179`). | Fixed | `security.test.mjs` SR-01 (30 k input < 200 ms) |
| SR-02 | Medium | Data protection at rest | `server/db.mjs:213` (before: `mkdirSync(dataDir)` with the default umask): on Linux the database (leads PII, password hashes, session hashes, generated session keys) and `uploads/` were world-readable (0644/0755) to other local accounts. | `privateDir()` creates DATA_DIR and `uploads/` 0700 and `oco.db`, `-wal`, `-shm` are 0600 (`db.mjs:197-207, 217`; `backend.mjs:14`; `admin-media.mjs:61`; `admin-partners.mjs:143`; multipart temp dir `multipart.mjs:47`). Windows: keep DATA_DIR under a profile/service folder (ACL inherited). | Fixed | `security.test.mjs` SR-02 (POSIX; skipped on Windows) |
| SR-03 | Medium | Abuse / DoS of lead capture | `server/leads.mjs:11` `mockVerifier` always returns `ok, score 0.9`; protection is honeypot + time trap + 8 leads per IP per 10 min. A distributed bot can fill the inbox table and send one alert email per lead to the shared inbox. | Site-wide ceiling on alert emails (`LEAD_ALERTS_MAX`, default 60/h, `server.mjs:151-153, 286-291`): past it leads are still stored and listed, but no email is sent. Production start-up warns while the mock verifier is in use (`server.mjs:379`). **Before launch: wire Turnstile or reCAPTCHA Enterprise into the verifier interface** (`leads.mjs:8-11`). | Mitigated; vendor verifier open | `security.test.mjs` SR-03 |
| SR-04 | Medium | Rate limits behind a proxy (ASVS 2.2.1) | `server/server.mjs:60-67` `clientIp()` is correct, but with `TRUST_PROXY` unset behind a reverse proxy every visitor has the proxy's address: one abuser exhausts the per-IP sign-in limit (20/15 min) and the lead limit (8/10 min) for everybody. Setting it higher than the real proxy count lets clients spoof the address. | One-time warning when `X-Forwarded-For` arrives while `TRUST_PROXY` is 0 (`server.mjs:255-259`); production checklist below. | Mitigated (configuration) | `security.test.mjs` SR-04 |
| SR-05 | Low | Rate-limit bypass | Limiters keyed by the full address (`server.mjs:196`, `auth.mjs:144`, `partner.mjs:34`): an IPv6 client controls a /64 (2^64 addresses). | `rateKey()` keys IPv6 by /64 and unwraps IPv4-mapped addresses (`auth.mjs:107-123`); used by all IP limiters. | Fixed | `security.test.mjs` SR-05 |
| SR-06 | Low | Anti-automation on re-authentication | `server/admin.mjs:246-252` (before): the current-password check on `/admin/account` had no limit, so a stolen session could guess the password (scrypt-bound, ~10/s) to obtain a persistent credential. | 5 checks per user per 15 min, 429 and audit entry `password.change_rate_limited` (`admin.mjs:52-53, 250-253`). | Fixed | `security.test.mjs` SR-06 |
| SR-07 | Low | Authorisation order / disk DoS | `server/admin.mjs:221-228`: a multipart body to `/admin/partner-resources/*` was streamed to disk (up to 50 MB) before the Admin-role check in `admin-partners.mjs:177`, so an Editor could fill the temp folder. | Upload limit is 0 for non-Admins, so the body is refused (415) and drained without writing (`admin.mjs:223-226`). | Fixed | `security.test.mjs` SR-07 |
| SR-08 | Low | Partner links | `server/admin-partners.mjs:169-170` accepted `http:` although the form says https; partners would be redirected to clear-text links. | https only (credentials in the URL still refused). | Fixed | `security.test.mjs` SR-08 |
| SR-09 | Low | CSV formula injection | `server/lead-store.mjs:128` (before: `/^[=+\-@\t\r]/`): values with leading spaces/LF or full-width `＝＋－＠` were not prefixed. | Prefix also after leading whitespace/line breaks and for full-width signs. | Fixed | `security.test.mjs` SR-09; existing `unit-wave2` CSV test |
| SR-10 | Low | Content type of published images | `server/server.mjs:37` had no `.jpg` type, so JPEG case images in `dist/assets/uploads/` were served as `application/octet-stream`. | `.jpg`/`.jpeg` → `image/jpeg` (nosniff unchanged). | Fixed | `security.test.mjs` SR-10 |
| SR-11 | Low | Secret management | `server/admin.mjs:48`, `server/partner.mjs:104`: without `ADMIN_SESSION_SECRET` / `PARTNER_SESSION_SECRET` the HMAC keys are generated and stored in the same database as the sessions. Impact is limited (session ids are 256-bit random and stored only as SHA-256 hashes), but a database copy also yields the cookie keys. | Production start-up warning (`server.mjs:378`). Set both from the secret store (checklist). | Documented + warning | manual |
| SR-12 | Low | Account lockout DoS | `server/auth.mjs:149-153`, `partner.mjs:39-42`: anyone who knows an email/username can keep an account locked (5 failures → 15 min) from rotating IPs. Accepted trade-off of per-account lockout (ASVS 2.2.1). | Recommend Microsoft SSO with conditional access (phase 2); meanwhile alert on `account.locked` audit entries. | Accepted | existing unit lockout tests |
| SR-13 | Low | Account lifecycle | No way to disable an admin user or change a role (CLI: create, reset, list). Offboarding = `reset-password` (new unknown password + all sessions end). | Add `disable-user` / role change to the CLI or a user screen before the team grows; SSO in phase 2. | Open (recommendation) | - |
| SR-14 | Low | Password policy (ASVS 2.1.7) | `server/auth.mjs:33-43`: 12–200 characters, not the email, not repetitive; no breached/common-password check. | Add a local deny-list (top 10 k) or k-anonymity breach check; SSO removes local passwords. | Open (recommendation) | - |
| SR-15 | Low | Least privilege | `server/admin.mjs:430`, `admin-views.mjs:17`: Editors read the full audit log, which contains sign-in IPs, partner names/organisations and the alert address. | Restrict audit entries for partners, settings and logins to Admins, or redact `diff` for Editors. | Open (recommendation) | - |
| SR-16 | Low | Privacy of published images | `server/file-types.mjs:58`, `src/build.mjs:140-145`: case images are published byte-for-byte; EXIF (camera, GPS) in JPEGs reaches the public site. Very large declared dimensions are not capped. | Strip metadata before upload (process note) or add a metadata-stripping step; cap width/height (e.g. 8000 px). | Open (recommendation) | - |
| SR-17 | Low | Single-instance state | Rate limiters (`auth.mjs:126`, `server.mjs:194`) and the publish lock (`publish.mjs:97`) are in memory. Two instances double the limits and could publish concurrently. | Run one instance (documented) or move limits/lock to the database/Redis before scaling out. | Accepted for launch | existing publish lock test |
| SR-18 | Low | Error detail | `server/admin.mjs:408`, `admin-views.mjs:269, 293`: failed build output (up to 8 KB, may include server paths) is shown to signed-in staff. No stack traces reach anonymous users (`server.mjs` 500 handler returns `server_error`). | Acceptable for staff; trim paths if the admin is ever exposed to third parties. | Accepted | - |
| SR-19 | Low | Transport | Cookies get `Secure` only when `NODE_ENV=production` (`admin.mjs:63`, `partner.mjs:115`); the Node server does not send HSTS (`security-headers.mjs:29-31` are emitted for static hosts only). | TLS-terminating proxy must add HSTS; always run with `NODE_ENV=production` (checklist). | Configuration | - |
| SR-20 | Low | Authentication strength | No MFA for admins; partners cannot change their generated password (`admin-partners.mjs:233`, `must_change_password` unused). | MFA via SSO (phase 2); partner self-service change or forced change at first sign-in. | Open (recommendation) | - |

### Verified controls (no finding)

- **Passwords**: scrypt N=2^15, r=8, p=1, 64-byte key, 16-byte random salt, parameters stored per hash and bounded on verify (`auth.mjs:7-27`); `timingSafeEqual`; NFKC normalisation; dummy verification for unknown/locked accounts so timing and messages do not reveal accounts (`auth.mjs:29-31, 141-153`); one generic message for every failure. CLI prints the one-time password once to the operator's terminal only, never to disk or the audit log.
- **Sessions**: 256-bit random id, cookie = id + HMAC-SHA256, only SHA-256 of the id stored (`auth.mjs:67-98`); new id at sign-in (old one destroyed) and at password change (all other sessions end); idle 30 min / absolute 12 h (admin) and 8 h (partner); server-side logout; admin cookie `HttpOnly; SameSite=Strict; Path=/admin`, partner cookie `HttpOnly; SameSite=Lax; Path=/partner` with separate tables, secrets and limiters. Partner sessions end when the partner is deactivated, expires or is deleted (`partner.mjs:136-141`).
- **Authorisation**: every `/admin/*` route except `/admin/login` and `/admin-assets/*` requires a session; forced password change blocks everything else (`admin.mjs:261`); Admin-only sections check the role server-side (partners, resources, access log, settings, lead delete/hold, admin-only content fields in `content-schema.mjs:195`). Preview (`/admin/preview/*`) requires a session and is confined to the preview folder. Partner A cannot fetch partner B's resource: `accessibleBy()` joins assignment and visibility in SQL (`db.mjs:463`), and hidden/unassigned/missing all return the same 404 (unit test).
- **CSRF**: per-session token on every admin POST including multipart (checked after parsing, temp files discarded on failure), logout, publish, rollback, discard, delete; sign-in forms use a double-submit token; cross-site POSTs refused by `Sec-Fetch-Site`/`Origin` before routing (`admin.mjs:68-75`, `partner.mjs:120-133`, `server.mjs:72-78`).
- **Injection**: all SQL uses prepared statements; dynamic column names come from fixed allow-lists (`db.mjs` `update` functions); `LIKE` input is escaped. The publish child process is `spawn(process.execPath, [script, ...args])` without a shell. Upload paths are server-generated random names; file names from clients are only displayed and sanitised for `Content-Disposition` (`partner.mjs:210-215`). Release/rollback paths come from the database, content keys are checked `^[a-z0-9-]+$` before export. Email headers strip CR/LF, addresses are validated before `RCPT TO`, the body is base64 with dot-stuffing (`mailer.mjs:35-58, 141-146`).
- **Uploads**: per-route size limits enforced while streaming, one file, field and header limits, temp files 0600 and removed on every failure; type from extension **and** magic bytes (Office by part names), MIME set by the server; partner files outside the web root, served only after the access check as `attachment` with `nosniff` and `default-src 'none'; sandbox`; case images limited to PNG/JPEG/WebP (SVG not accepted), minimum size checked, published with hashed names. ZIP files are stored, never extracted.
- **XSS**: escape-by-default templates in the admin, partner portal and public build (see Method); no inline script or style anywhere, so CSP is `script-src 'self'; style-src 'self'` with `object-src 'none'`, `base-uri 'none'`, `form-action 'self'`, `frame-ancestors 'none'` on admin and partner responses. Image error messages are looked up from codes, never reflected.
- **Headers and caching**: admin and partner responses carry `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: same-origin`, `X-Frame-Options: DENY`, `nosniff`, COOP/CORP; link resources redirect with `Referrer-Policy: no-referrer`.
- **DoS**: body limits for every POST (lead 32 KB, events 64 KB, admin forms 512 KB, sign-in 16 KB, uploads per route); login 20/IP and 10/account per 15 min; leads 8/IP per 10 min; one build at a time with a 5-minute timeout; retention runs in one transaction and never deletes leads on legal hold.
- **PII minimisation**: alert emails contain reference, form, offer group, grade and a link only (unit test); lead source keeps the page path and UTM parameters only; server logs carry the reference, never contact data.

## Residual risks

1. **Bot submissions** until a real verifier is wired in (SR-03). The alert ceiling protects the inbox, not the leads table.
2. **Preview shares the admin origin**: draft pages run the site's own scripts under `/admin/preview/`, where the admin cookie is sent. Template escaping (verified) and `script-src 'self'` contain this; a separate preview origin would remove it.
3. **Lockout DoS and single-factor admin sign-in** until SSO (SR-12, SR-20).
4. **In-memory limits and publish lock** assume one instance (SR-17).
5. **Partner files are delivered as uploaded** (PDF, Office, ZIP, MP4): content is trusted because only Admins upload; consider malware scanning at upload if the source of files widens.

## Production hardening checklist

**Secrets**
- [ ] `ADMIN_SESSION_SECRET`, `PARTNER_SESSION_SECRET` (32+ random characters each, different) and `DOWNLOAD_SECRET` from the secret store; never in the repository or the database. Rotate on staff departure (rotation signs everyone out).
- [ ] `SMTP_USER`/`SMTP_PASS` in the environment only; keep `SMTP_TLS_REJECT_UNAUTHORIZED` unset and `SMTP_ALLOW_INSECURE` unset unless the relay is local.
- [ ] Wire a real bot verifier (Turnstile or reCAPTCHA Enterprise) into `server/leads.mjs`; keys in the environment.

**TLS and reverse proxy**
- [ ] `NODE_ENV=production` (Secure cookies, production publish builds, start-up checks).
- [ ] Node bound to `127.0.0.1` (default `HOST`); only the proxy is public. TLS 1.2+ at the proxy, HTTP → HTTPS redirect, `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
- [ ] `TRUST_PROXY` = exact number of proxies that append `X-Forwarded-For` (usually 1). The proxy must **overwrite or append**, never pass a client-supplied header through unchanged. Check the start-up log for the TRUST_PROXY warning.
- [ ] Proxy request limits: body size ≥ 51 MB on `/admin/partner-resources` only, ~1 MB elsewhere; request timeouts; optionally restrict `/admin` to the corporate network/VPN.
- [ ] Optional: serve `/admin` on its own host name so preview pages and the admin never share an origin with the public site.

**Data, backups, retention**
- [ ] `DATA_DIR` on a private volume owned by the service account (0700 is set automatically on Linux); not inside the web root or a synced folder.
- [ ] Nightly `VACUUM INTO` copy of `oco.db` plus `uploads/` and `releases/` (ADMIN.md "Back up"), encrypted at rest, access limited, retained no longer than the lead retention period; test a restore before launch.
- [ ] Legal to confirm lead retention (default 365 days) and periods for the outbox and the partner access log.

**Accounts**
- [ ] Create named accounts only; Editors by default, Admins kept to two or three people. Remove leavers with `reset-password` (until SR-13 is done).
- [ ] Plan Microsoft SSO with MFA (phase 2) to close SR-12, SR-14, SR-20.

**Monitoring**
- [ ] Ship stdout/stderr to central logging; alert on `[security]`, `[fatal]`, `alert ceiling`, repeated `account.locked` / `login.rate_limited` / `csrf.rejected` audit entries, and failed publishes.
- [ ] `/healthz` checked by the supervisor; the process exits on fatal errors and must be restarted automatically.
- [ ] Review the partner access log and audit log monthly; review the outbox for failed alerts.

## Tests

| Suite | Result |
|---|---|
| `node --test tests/*.test.mjs` (unit, wave 2, security) | 57 passed, 0 failed, 1 skipped (SR-02 permissions test is POSIX-only; skipped on Windows) |
| `node tests/admin-e2e.mjs` (port 4194, temp DATA_DIR) | 81 passed, 0 failed |
| `CONTENT_SOURCE=files OCO_OUT=sec node src/build.mjs` then `QA_SITE_DIR=.out-sec QA_PORT=4194 node tests/qa.mjs` | 137/137 passed |

New tests: `tests/security.test.mjs` (SR-01, SR-02, SR-03/04, SR-05, SR-06, SR-07/08, SR-09, SR-10, stored XSS across lead, partner and case data with header checks).
