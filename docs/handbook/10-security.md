# 10. Security

What this covers: how the platform defends itself, explained from the code. It starts with a threat model summary. It then covers headers and the Content Security Policy (CSP), Trusted Types, cookies, CSRF, passwords, lockout and rate limits, the proof-of-work bot check, uploads and path handling, preview isolation, download links, secrets and the production start-up checks, the supply chain and the software bill of materials (SBOM), and how to report an issue and rotate secrets.

This page includes what is still accurate from `docs/backend/SECURITY-REVIEW.md` (12 October 2026, OWASP ASVS 4.0 Level 2, with a Sprint 2 update on 14 October 2026). The finding IDs `SR-xx` refer to that review. Points where the review is now out of date are marked. The audit trail is in `docs/audit-2026-10/03-security.md`, `docs/audit-2026-10/sprint2-security-log.md` and `docs/reaudit-2026-10/03-security.md`.

## Threat model summary

There is no formal threat-model document or data-flow diagram in the repository. The re-audit lists this as "Partial" under ASVS V1. The summary below is built from the code.

```mermaid
flowchart LR
  subgraph Internet
    V[Visitor or bot]
    P[Partner]
    S[Staff: Editor or Admin]
  end
  V -->|static pages, /api/*| N[nginx TLS proxy]
  P -->|/partner/*| N
  S -->|/admin/*, /preview/*| N
  N --> NODE[Node server, 127.0.0.1:4173]
  NODE --> DB[(DATA_DIR/ommo.db)]
  NODE --> UP[DATA_DIR/uploads]
  NODE --> SITE[SITE_DIR live site]
  NODE -->|alerts, download links| SMTP[SMTP relay]
```

| Asset | Main threats | Key controls |
|---|---|---|
| Lead personal data (`leads`, `consent_ledger`, `outbox`) | Bulk exfiltration, bot floods, stored cross-site scripting (XSS), over-retention | Admin-only CSV export (audited); proof of work, honeypot, time trap and rate limits; escape-by-default templates; a retention job; `secure_delete` |
| Admin accounts | Password guessing, session theft, cross-site request forgery (CSRF) | scrypt hashes, lockout, TOTP two-step verification, short sessions, SameSite=Strict cookies, CSRF tokens, a strict CSP |
| Live site integrity | Unauthorized or broken publish, defacement | Authenticated publish with an audit log, the build check before swapping, 5 kept releases, a file lock |
| Partner files | One partner reading another's files (IDOR), file-type spoofing | An access check in SQL, the same 404 for every refusal, magic-byte checks, storage outside the web root, `attachment` with a sandbox CSP |
| Secrets (session keys, `DOWNLOAD_SECRET`, MFA and privacy keys) | Leak through a database copy or the repository | Production refuses to start without strong, separate secrets; the pre-commit hook refuses staged secrets ([RUNBOOK.md](../backend/RUNBOOK.md) §7.1) |
| Availability | Slow clients, large bodies, disk filling | Body limits and timeouts, a connection cap, the events file cap, `/readyz` disk checks |

**Accepted residual risks** (from the security review, still true in the code):

- **SR-17:** rate limiters, used proof-of-work challenges and the in-process publish lock live in memory. The design assumes one instance.
- **SR-12:** anyone who knows a username can keep that account locked.
- Editors can publish and roll back on their own (owner-waived).
- Partner files are delivered as uploaded. There is no malware scan. This is accepted because only Admins upload.
- There is no database encryption at rest.
- The image dimension cap is still open (the second half of SR-16).

## Headers and CSP

[server/security-headers.mjs](../../server/security-headers.mjs) defines one header set. The Node server uses it, and the build also writes it out as a Netlify `_headers` file and an nginx snippet, so every host sends the same headers. Its `SECURITY_HEADERS` are:

| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; report-uri /api/csp-report; report-to csp` |
| `Content-Security-Policy-Report-Only` | `require-trusted-types-for 'script'; report-uri /api/csp-report; report-to csp` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()` |
| `Cross-Origin-Opener-Policy` / `Cross-Origin-Resource-Policy` | `same-origin` / `same-origin` |

- The site has no inline scripts or styles, so the CSP needs no `'unsafe-inline'`. No third-party host is allowed.
- **On HTTPS**, `decorateResponse` in [server/transport.mjs](../../server/transport.mjs) adds `Strict-Transport-Security: max-age=31536000; includeSubDomains` and appends `upgrade-insecure-requests` to whatever CSP the route sends. A request counts as HTTPS when the socket is TLS, or when the right-most `X-Forwarded-Proto` value is `https` and `TRUST_PROXY` is set. The same function sets `Reporting-Endpoints: csp="/api/csp-report"` on every response.
- **Admin and partner** pages use `ADMIN_CSP` ([server/admin-http.mjs](../../server/admin-http.mjs)), which is the same as the site CSP but with `base-uri 'none'` and no `media-src`. They also send `Cache-Control: no-store`, `Pragma: no-cache`, `X-Robots-Tag: noindex, nofollow` and `Referrer-Policy: same-origin`.
- **CSP reports** go to `POST /api/csp-report`. They are rate-limited, reduced to fields that carry no personal data, and logged. See [09-http-api-reference.md](09-http-api-reference.md#post-apicsp-report).

### Trusted Types

Trusted Types is a browser feature that blocks unsafe writes to DOM sinks such as `innerHTML`. It is in **report-only** mode for now (`TRUSTED_TYPES` in `security-headers.mjs`). Enforcing it would break a few string sinks, which the file lists:

- [src/assets/js/forms.js](../../src/assets/js/forms.js): `status.innerHTML = ''` (twice) and `list.innerHTML = ''`
- [server/admin-assets/admin.js](../../server/admin-assets/admin.js): `note.innerHTML`, `list.innerHTML` and `li.innerHTML`

Violations are reported to `/api/csp-report` with the directive `require-trusted-types-for`. **To enforce Trusted Types:** replace those sinks with `replaceChildren()` or DOM building, then move `TRUSTED_TYPES` into `CSP` and `ADMIN_CSP` together with `trusted-types 'none'`.

## Cookies

| Cookie | Set by | Path | SameSite | Lifetime |
|---|---|---|---|---|
| `ommo_admin` | Admin session | `/admin` | Strict | Idle 30 minutes, at most 12 hours |
| `ommo_login`, `ommo_mfa` | Admin sign-in token and pending code step | `/admin/login` | Strict | Session cookie; the pending code step expires after 5 minutes on the server |
| `ommo_resume` | Admin form restore after a timeout | `/admin` | Strict | 30 minutes |
| `ommo_partner` | Partner session | `/partner` | Lax | Idle 30 minutes, at most 8 hours |
| `ommo_plogin` | Partner sign-in token | `/partner/login` | Lax | Cleared after sign-in |

All of these cookies are `HttpOnly`. `cookieJar` in [server/transport.mjs](../../server/transport.mjs) makes them `Secure`, with the `__Secure-` name prefix, on **every request except plain http to a loopback host** (`localhost`, `127.x`, `::1`). `INSECURE_DEV_COOKIES=1` drops `Secure` for another plain-http development host; it is ignored in production. The stronger `__Host-` prefix cannot be used because these cookies set a `Path`.

Session cookies contain `<random 256-bit id>.<HMAC-SHA256>`. The database stores only `sha256(id)` ([server/auth.mjs](../../server/auth.mjs) `createSessions`). Sessions are rotated at sign-in and at a password change, and a password change also ends every other session for the account.

## CSRF

CSRF (cross-site request forgery) is defended in layers:

1. **Fetch metadata and Origin check.** A POST is refused before routing when `Sec-Fetch-Site` is anything other than `same-origin` or `none`. Without that header, the `Origin` host must equal `Host` (admin and partner), or the origin must be in the allowed set (public API, `crossSiteBlocked`).
2. **Per-session token.** Every signed-in POST, including multipart uploads, must carry `_csrf`, compared with `safeEqual`. Multipart bodies are parsed first, and their temporary files are discarded when the check fails. A failure is audited as `csrf.rejected` and counted in `ommo_csrf_rejected_total`.
3. **Double-submit sign-in tokens.** `_login` must match the `ommo_login` (admin) or `ommo_plogin` (partner) cookie.
4. **SameSite=Strict** on the admin cookie.

## Passwords

- **Hashing.** scrypt with N=2^15, r=8, p=1, a 64-byte key and a 16-byte random salt. The password is NFKC-normalized first. The parameters are stored in each hash and bounded when verifying (`hashPassword` and `verifyPassword` in [server/auth.mjs](../../server/auth.mjs)).
- **Policy** (`passwordProblems`), applied to admin and partner password changes:
  - 12 to 200 characters
  - not the email address or its local part
  - at least 4 different characters
  - not common, according to `commonPasswordReason` ([server/password-policy.mjs](../../server/password-policy.mjs))
- **Deny-list.** `commonPasswordReason` uses a curated list of about 1,500 common and breached passwords and base words. A password is refused when any of its "cores" is a listed word, a repeated listed word, or two listed words joined together. The cores are the password after undoing leetspeak (`p@ssw0rd` becomes `password`) and stripping leading and trailing digits and symbols. Keyboard and number runs are refused too. Context words also count as listed: the user's email local part, name, username and organisation. The list is offline by design: an online breach check would need a third party, which the owner ruled out.
- **One-time passwords.** These are 20 characters from an unambiguous alphabet (`generatePassword`). They are printed or shown once, and the user must change them at first use.
- **Changing the current password** is limited to 5 checks per user per 15 minutes, for both admins and partners (SR-06).

### Lockout and rate limits

| Limit | Value | Where |
|---|---|---|
| Admin sign-in per IP | 20 per 15 minutes | `admin.mjs` `ipLimiter` |
| Admin sign-in per account | 10 per 15 minutes | `accountLimiter` |
| Admin two-step codes and setup | 10 per 15 minutes | `mfaLimiter` |
| Account lockout (admin and partner) | 5 failures lock the account for 15 minutes (wrong two-step codes count) | `LOCK_AFTER`, `LOCK_MS` |
| Partner sign-in | 20 per IP and 10 per account per 15 minutes; 8 per IP without a proof of work | `partner.mjs` |
| Leads | 8 per IP per 10 minutes (`LEADS_RATE_MAX`); unverified: `max(2, ceil(LEADS_RATE_MAX / 4))` per IP and 120 per hour site-wide | `server.mjs` |
| Alert and download emails | 60 and 120 per hour, site-wide | `LEAD_ALERTS_MAX`, `downloadMailMax` |
| `/api/pow` | 60 per IP per 10 minutes | |
| `/api/events` | 240 per IP per minute | |
| `/api/csp-report` | 20 per IP per minute, 600 per hour site-wide | |
| `/api/unsubscribe` | 30 per IP per 10 minutes | |

IPv6 clients are keyed by their /64 prefix, and IPv4-mapped addresses are unwrapped (`rateKey`, SR-05). **Behind a proxy, set `TRUST_PROXY`.** Without it, every visitor shares the proxy's address and one abuser exhausts the limits for everyone. The server logs a warning once when it sees `X-Forwarded-For` while `TRUST_PROXY` is unset (SR-04).

Server-level limits ([server/server.mjs](../../server/server.mjs)):

- `HEADERS_TIMEOUT_MS`: default 15000
- `REQUEST_TIMEOUT_MS`: default 30000, per request
- `UPLOAD_TIMEOUT_MS`: default 600000
- `KEEPALIVE_TIMEOUT_MS`: default 5000
- `MAX_CONNECTIONS`: default 1024
- `maxRequestsPerSocket`: 1000

When a response is sent before the body has been read (413, 403 or 415), the socket is closed after a 2-second grace period instead of reading the rest of the body.

## Bot check (proof of work)

The bot check is in [server/bot-check.mjs](../../server/bot-check.mjs). It is self-hosted and uses no third party. Its layers, cheapest first:

1. **Honeypot:** the `website` field. A lead that fills it is discarded, but the server still answers success.
2. **Time trap:** `fillMs`, measured in the browser. A fill under 2500 ms, or a missing value, flags the lead for review.
3. **Proof of work:**
   - `GET /api/pow?for=lead|partner` returns a challenge: `v1.<purpose>.<exp>.<difficulty>.<random>.<HMAC sig>`. It is signed with `POW_SECRET` (random per process if unset) and is valid for 30 minutes.
   - The browser finds a nonce such that `SHA-256("<challenge>:<nonce>")` starts with `difficulty` zero bits. The default is 16 bits (`POW_DIFFICULTY`, clamped to 4..28), about 65,000 hashes.
   - The browser sends the result in the `pow` field.
   - `check()` verifies the signature, the purpose, the expiry and the work, then accepts each challenge **once** (`replayed`). Up to 200,000 used challenges are tracked in memory.
4. **Optional external adapter:** `BOT_CHECK_PROVIDER=turnstile|recaptcha` with `BOT_CHECK_SECRET` (and `BOT_CHECK_MIN_SCORE` for reCAPTCHA). It is off by default. Enabling it also needs the client widget and a CSP change.

How `createLeadVerifier` treats the result:

- **A wrong, expired or replayed proof** gets 422 with `retry: "pow"`. The browser then fetches a new challenge and retries once.
- **No proof at all** (no JavaScript) is accepted, but the lead is flagged, routed to `review:`, and held to the stricter limits. Real leads are never silently dropped.
- **`BOT_CHECK=mock`** always passes, for development only. `assertProductionVerifier` refuses to start in production with it.

## Uploads

| Route | Allowed types | Size | Extra |
|---|---|---|---|
| `/admin/cases/<slug>/image` (Editor and Admin) | PNG, JPEG, WebP (`MEDIA_TYPES`) | 8 MB | At least 320 x 180 pixels; metadata stripped |
| `/admin/partner-resources/new` and `/<id>` (Admin) | pdf, pptx, docx, xlsx, mp4, png, jpg, zip (`PARTNER_TYPES`) | 50 MB | Streamed to disk while hashed (SHA-256) |

- **Type detection** (`detectType` in [server/file-types.mjs](../../server/file-types.mjs)): the extension must be on the allow-list **and** the first bytes must match it: `%PDF-`, the PNG signature, the JPEG `FFD8FF`, `RIFF....WEBP`, the MP4 `ftyp`, or a ZIP header. Office files must also contain their part folder (`word/`, `ppt/`, `xl/`). The MIME type is set by the server and never taken from the client. SVG is not accepted.
- **Metadata stripping** ([server/image-meta.mjs](../../server/image-meta.mjs) `stripMetadata`, SR-16). The pixels are not re-encoded; only metadata is dropped:
  - JPEG: drops APP1 (EXIF, XMP), APP3 to APP12, APP13 (IPTC), APP15 and COM. Keeps APP0, APP2 (the ICC color profile) and APP14.
  - PNG: drops `tEXt`, `zTXt`, `iTXt`, `eXIf` and `tIME`.
  - WebP: drops the `EXIF` and `XMP ` chunks and fixes the VP8X flags and the RIFF size.

  A malformed file is refused.
- **Multipart parsing** ([server/multipart.mjs](../../server/multipart.mjs)): one file, at most 50 fields, 64 KB per field and 8 KB of part headers, all enforced while streaming. Temporary files are created with mode 0600 in `DATA_DIR/uploads/tmp`, removed on any failure, and cleared at start-up. An Editor's partner upload is refused with 415 before it is written (SR-07).
- **Storage:** files get server-generated random names under `DATA_DIR/uploads/`, outside the web root. `privateDir` makes `DATA_DIR` and `uploads/` mode 0700, and `ommo.db` mode 0600, on Linux and macOS (SR-02). On Windows, keep `DATA_DIR` in a folder only the service account can read.

## Path handling

- **Static files** ([server/server.mjs](../../server/server.mjs)):
  - The URL is parsed against a fixed base, so the `Host` header cannot affect parsing.
  - Paths containing `\`, `\0` or `//`, or segments starting with `.`, `_redirects*`, `_headers` or `_private`, get 404.
  - The normalized target must stay inside `DIST`.
  - The review pages `/__review/` and `/design-system/` get 404 in production.
- **Preview:** the same rules apply, confined to the preview build folder.
- **Partner files:** the path is joined from a database value and re-checked against `uploads/partner/`. When an old file is removed, its name must match `^[a-f0-9]{32}\.[a-z0-9]{2,5}$`.
- **Request body parsers** (`parseBody`, `readForm`, `parseCookies`) drop the keys `__proto__`, `constructor` and `prototype`, which blocks prototype pollution.
- **Redirect targets** for "go back" links are same-origin paths only (`safeBackPath`).

## Preview isolation

Draft pages run the site's own scripts, so they must not run with admin credentials. This was fixed in the final round (B1). It supersedes residual risk 2 in `SECURITY-REVIEW.md`, which said the preview shared the admin origin.

1. A signed-in `GET /admin/preview/<path>` redirects to `/preview/<token>/<path>`. That path is outside the admin cookie's `Path=/admin`, so the browser never sends the session cookie there.
2. The token is 24 random bytes. It is bound to the hash of the admin session ID and is valid for 30 minutes (`PREVIEW_TOKEN_MS`). It stops working at sign-out or when the session expires (`previewTokenValid`).
3. Preview responses add `sandbox allow-scripts allow-popups allow-forms` to the CSP, without `allow-same-origin`. The page therefore runs in an opaque origin. It cannot read `/admin` responses, and it cannot send the SameSite=Strict cookie. They also send `no-store`, `noindex` and `Referrer-Policy: no-referrer`.

## Download links

The gated PDFs are emailed, never returned in the API response (final round B1). This closes the re-audit item "the email-gated download still returns the signed URL".

- `signDownload` signs `<assetId>|<exp>` with HMAC-SHA256 using `DOWNLOAD_SECRET`. Links are valid for 72 hours.
- `verifyDownload` compares signatures in constant time.
- The link is sent only to the address the visitor submitted, through the outbox (kind `download_link`), under a site-wide cap of 120 emails per hour.
- `GET /api/download/<id>` serves the file from the private directory as `attachment` with `private, no-store`. A bad or expired link gets 403.

## Secrets and production start-up checks

| Variable | Used for | Production |
|---|---|---|
| `DOWNLOAD_SECRET` | Download link signatures | **Required** |
| `ADMIN_SESSION_SECRET` | Admin session cookie HMAC | **Required** |
| `PARTNER_SESSION_SECRET` | Partner session cookie HMAC | **Required** |
| `MFA_ENCRYPTION_KEY` | AES-256-GCM key for TOTP secrets (32+ characters) | Strongly recommended; otherwise `settings.mfa_key` is used |
| `PRIVACY_HMAC_SECRET` | Email hashes in the consent ledger, tombstones and unsubscribe tokens (32+ characters) | Recommended; otherwise `settings.privacy_hmac_secret` is used |
| `POW_SECRET` | Proof-of-work challenge signatures | Recommended; otherwise a random key per process, with a warning at start-up |
| `METRICS_TOKEN` | `/metrics` bearer token | Needed when scraping from off-host |
| `SMTP_USER`, `SMTP_PASS`, `BOT_CHECK_SECRET` | Providers | As needed |

[server/runtime-check.mjs](../../server/runtime-check.mjs) runs before the server starts:

- `assertRuntime` exits unless Node is `>=24.11 <25`, the same range as `engines` in `package.json` and `.nvmrc`. `OMMO_SKIP_NODE_CHECK=1` turns the exit into a warning.
- `assertProductionSecrets` runs when `NODE_ENV=production`. It exits when `DOWNLOAD_SECRET`, `ADMIN_SESSION_SECRET` or `PARTNER_SESSION_SECRET` is unset, shorter than 32 characters, has fewer than 10 different characters, looks like a placeholder (starts with `change`, `replace`, `placeholder`, `example`, `your-` or `<`), or is the same as another of the three. This supersedes SR-11, which only warned. To generate a value:

  ```sh
  node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
  ```
- `assertProductionVerifier` exits when the bot check is the mock.

Production also requires Admins to use two-step verification, unless `ADMIN_MFA_REQUIRED=0`. See [07-admin-cms.md](07-admin-cms.md#two-step-verification-totp). Full environment variables: [14-configuration-reference.md](14-configuration-reference.md).

## Other verified controls

These controls come from `SECURITY-REVIEW.md` and were re-checked against the current code:

- **Injection.** All SQL uses prepared statements. The publish child process is `spawn(process.execPath, [script, ...args])`, without a shell. Email headers have CR and LF stripped, and addresses are validated before sending ([server/mailer.mjs](../../server/mailer.mjs)).
- **CSV injection.** A cell starting with `= + - @` (also after leading whitespace, and in full-width forms) or with a tab, CR or LF is prefixed with `'` (`csvCell` in [server/lead-store.mjs](../../server/lead-store.mjs), SR-09).
- **XSS.** The templates in the public build, the admin and the partner portal escape by default ([src/lib/html.mjs](../../src/lib/html.mjs)). `raw()` is used only for markup built in code. The review's dynamic sweep put a payload in 1,652 content strings and found 0 unescaped occurrences.
- **Logging privacy** ([server/log.mjs](../../server/log.mjs)). Logs never include bodies, query strings, cookies, user agents or referrers. IP addresses are truncated to /24 (IPv4) or /48 (IPv6), and email addresses in log messages become `[email]`.
- **Error detail.** Anonymous users never see a stack trace. Staff see up to 8 KB of build output when a publish fails (SR-18, accepted).

## Supply chain and SBOM

- `package.json` has **no `dependencies`**. Its only `devDependencies` are `axe-core` and `playwright-core`, which are used by tests. The server and the build import only `node:*` modules.
- The public site self-hosts GSAP 3.13.0 and ScrollTrigger (`src/assets/vendor/`). The re-audit compared their SHA-256 with the npm tarball.
- **SBOM:** `npm run sbom` (`node scripts/sbom.mjs [--out reports/sbom.json]`) writes a CycloneDX 1.5 JSON file. It covers every package in `package-lock.json` (dev-only packages are marked `scope: "excluded"`), the vendored GSAP files with their SHA-256, and the Node range from `engines`. A generated copy is at `reports/sbom.json`.
- The git pre-commit hook (`npm run hooks:install`, which runs `scripts/pre-commit.sh`) refuses staged secrets and data files.

## Reporting and rotation

**Reporting.** `/.well-known/security.txt` points reporters to the contact form (`/contact/?topic=other&src=security-txt`, "Something else"). It asks them not to include personal or health data. There is no published security mailbox. For incident handling (including the 72-hour personal-data breach clock and the privacy office contact), follow [RUNBOOK.md](../backend/RUNBOOK.md) §6 and [13-deployment-and-operations.md](13-deployment-and-operations.md).

**Rotation** ([RUNBOOK.md](../backend/RUNBOOK.md) §7.1). Change the value in the secret store or `.env`, then restart.

| Secret | Effect of rotation |
|---|---|
| `ADMIN_SESSION_SECRET` / `PARTNER_SESSION_SECRET` | Every admin or partner is signed out |
| `DOWNLOAD_SECRET` | Download links already emailed stop working |
| `MFA_ENCRYPTION_KEY` | Existing enrolments can no longer be decrypted. Run `node server/mfa-cli.mjs reset --email <e>` for each admin **first**, then rotate. Each admin enrolls again at the next sign-in. |
| `POW_SECRET` | Only challenges already issued stop working; open forms fetch a new one automatically |
| `PRIVACY_HMAC_SECRET` | Breaks the link between existing consent ledger rows and tombstones and their addresses (comment in [server/privacy.mjs](../../server/privacy.mjs)). Avoid rotating it unless the key has leaked. |

To sign everyone out without rotating a secret, run `node server/admin-cli.mjs purge-sessions [--admins | --partners]`. For a suspected account compromise, run `node server/admin-cli.mjs reset-password --email <e>`, review the audit log, and roll back content if needed.
