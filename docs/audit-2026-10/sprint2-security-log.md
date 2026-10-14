# Sprint 2 security log (14 Oct 2026)

Scope: PLAN-TO-95 §3 Sprint 2 (security stream) under the §5 owner decisions (no Indegene inputs, so the bot check is self-hosted). Evidence: `03-security.md` gaps #1, #2, #9, #11–#19 and `docs/backend/SECURITY-REVIEW.md` (statuses updated there). Zero new npm dependencies; CSP unchanged in strictness (no inline code, no new hosts). Final verification on Node 24.21.0 (`C:\Users\Piyush.Sharma\tools\node-v24.21.0-win-x64`); the default `node` on PATH here is 22.23, which the SRE runtime check refuses (`OCO_SKIP_NODE_CHECK=1` was used for intermediate runs only).

## Summary

| # | Deliverable | Status | Where |
|---|---|---|---|
| 1 | Self-hosted bot check | Done | `server/bot-check.mjs`, `server/leads.mjs`, `server/partner.mjs`, `server/server.mjs` (`GET /api/pow`), `src/assets/js/forms.js`, `src/templates/forms.mjs` |
| 2 | Secure-by-default transport | Done | `server/transport.mjs`, `server/admin.mjs`, `server/partner.mjs`, `server/server.mjs` |
| 3 | Server hardening | Done | `server/server.mjs` |
| 4 | CSP reporting + upgrade | Done | `server/security-headers.mjs`, `server/admin-http.mjs`, `server/server.mjs` (`/api/csp-report`) |
| 5 | Least privilege, TOTP, deny-list, partner forced change | Done | `server/admin-leads.mjs`, `server/admin-views.mjs`, `server/mfa.mjs`, `server/admin-mfa.mjs`, `server/mfa-cli.mjs`, `server/auth.mjs`, `server/password-policy.mjs`, `server/partner.mjs`, `server/admin-partners.mjs` |
| 6 | Image metadata stripping | Done | `server/image-meta.mjs`, `server/admin-media.mjs` |
| 7 | SRE observability wiring | Done | `server/server.mjs` (snippet from `sprint2-sre-log.md` §12 applied as given, plus their absolute `SITE_DIR` request) |
| 8 | SBOM | Done | `scripts/sbom.mjs` → `reports/sbom.json` (CycloneDX 1.5) |

## 1. Bot check (gap #1)

- **Proof of work.** `GET /api/pow?for=lead|partner` returns `v1.<purpose>.<expiry>.<difficulty>.<random>.<HMAC>` (46 characters, HMAC-SHA256 truncated to 96 bits, key `POW_SECRET` or random per process). The browser finds a nonce so `SHA-256("<challenge>:<nonce>")` has `difficulty` leading zero bits (default 16, `POW_DIFFICULTY`); the message fits one SHA-256 block, so `forms.js` carries a 30-line single-block SHA-256 (no WebCrypto, which is unavailable on plain-http hosts). Measured ~740 k hashes/s in V8 on this laptop, so the expected 65 k hashes take ~90 ms; with the geometric spread, p95 ~270 ms. It runs in 12 ms slices (no long task), starts at the first focus in the form, and is ready by submit in practice.
- **Server check.** Signature (timing-safe), purpose, expiry (30 min, long forms), difficulty not below the current one, work, **single use** (in-memory set, pruned, capped at 200 k entries; past the cap new proofs are refused, never accepted unchecked). Order in `handleLead`: honeypot → time trap → proof → validation.
- **Outcomes.** Valid proof: normal lead. Wrong/expired/replayed proof: 422 `{retry:'pow'}`; `forms.js` fetches a new challenge and retries once automatically. No proof (no JavaScript): **accepted**, flagged (`spam.verified=false`, `review:` route, no alert), under a stricter limit: per IP `max(2, LEADS_RATE_MAX/4)` per 10 min and 120 per hour site-wide (then 429, which the no-JS page shows as an error, never a silent drop).
- **Partner sign-in.** `forms.js` adds a `pow` field to the public `/partner-access/` form and submits after solving (falls back after 4 s). A sign-in without a valid proof (no JS, the private `/partner/login` page, a replay) is limited to 8 per IP per 15 min on top of the existing 20/IP and 10/account limits and lockout. Admin sign-in: not added (it already has CSRF tokens, lockout, IP/account limits and now TOTP).
- **Adapters.** `BOT_CHECK_PROVIDER=turnstile|recaptcha` + `BOT_CHECK_SECRET` adds a server-side check of a `captchaToken` (fail-closed on network errors). The widget and the CSP change it needs are deliberately not shipped (third party, owner decision).
- **Mock.** `mockVerifier` stays for tests and `BOT_CHECK=mock` local use. `createHandler` throws and `server.mjs` exits when production would run with it; the default (proof of work) counts as an active verifier, so production starts without any key.

## 2. Transport (gaps #2, #13)

- `server/transport.mjs`: a request is HTTPS when the socket is TLS or, with `TRUST_PROXY` ≥ 1, the nearest proxy's `X-Forwarded-Proto` is `https`. Cookies (`oco_admin`, `oco_login`, `oco_mfa`, `oco_partner`, `oco_plogin`) are `Secure` and named `__Secure-…` on every request **except plain http to localhost / 127.x / ::1**. `NODE_ENV` no longer decides. `INSECURE_DEV_COOKIES=1` exists for a LAN dev host and is ignored in production. A `__Secure-` cookie is not read on a plain-http request.
- HSTS (`max-age=31536000; includeSubDomains`) and CSP `upgrade-insecure-requests` are added to every HTTPS response by one wrapper around `res.writeHead` (static, API, admin, partner, downloads).

## 3. Server hardening (gaps #11, #12, #16, #18, plus SEO 404)

- Timeouts: `headersTimeout` 15 s, per-request body deadline 30 s (admin upload routes 10 min) enforced in the handler, `requestTimeout` 10 min + 5 s as the backstop, `keepAliveTimeout` 5 s, `maxConnections` 1024, `maxRequestsPerSocket` 1000 (all env-tunable).
- Over-limit bodies: 413 is sent as soon as the limit is crossed (chunked bodies used to be drained until the end); if the client keeps sending, the socket is destroyed 2 s after the response (`BODY_GRACE_MS`). Measured in tests: closed in well under 3 s.
- 416 and 400 now carry the security headers and `Content-Type: text/plain`.
- Video: `createReadStream({start, end})` for ranges and full responses; no whole-file reads.
- Static files: weak `ETag` (size + mtime) and `If-None-Match` → 304 (with headers).
- `/404.html` → 404. `/__review/` and `/design-system/` → 404 when `NODE_ENV=production` (production builds already omit them).
- `/.well-known/security.txt` (the only `.well-known` path): generated by the server, `Contact: <baseUrl>/contact/?topic=other&src=security-txt` (no email address), `Expires` one year after start-up (midnight UTC), `Preferred-Languages`, `Canonical`.

## 4. CSP (gap #17)

`report-uri /api/csp-report; report-to csp` in the public and admin CSPs; `Reporting-Endpoints: csp="/api/csp-report"` on every Node response. `HTTPS_ONLY_HEADERS` now also carries the CSP with `upgrade-insecure-requests`, so the build's `_headers` (static hosts are HTTPS) gets it automatically. `/api/csp-report`: POST only, `application/csp-report|reports+json|json` (else 415), 8 KB cap (413), 20/min per IP and 600/h site-wide (excess silently 204), logged as `[csp] {directive, blocked origin or keyword, page path, source path, line, column, disposition}`: no query strings, no IP, no user agent.

## 5. Least privilege and authentication (gaps #3, #8, #14)

- **CSV export** is Admin only: Editors get 403 (audited as `leads.export_denied`) and no button.
- **Audit log**: Editors see when/who/action/item; diffs are replaced by the changed field names, and IP entity ids show "(hidden)". Admins see everything.
- **TOTP** (`server/mfa.mjs`): RFC 6238 over HMAC-SHA1, 6 digits, 30 s, ±1 step, each step accepted once; verified against the RFC 4226/6238 vectors. Secret (20 bytes) encrypted with AES-256-GCM (key via HKDF from `MFA_ENCRYPTION_KEY`, else a random key in the settings table), stored per user in `settings` (`mfa:user:<id>`; no schema change to `db.mjs`). Enrolment at `/admin/account/mfa`: the base32 key and `otpauth://` URI are shown once (again only while unconfirmed), confirmed by a code, then 10 recovery codes shown once and stored as HMAC-SHA256. Sign-in: password → code step (pending state server-side, 5 min, `oco_mfa` cookie on `/admin/login`, max 5 tries, wrong codes count toward the account lockout, 10 attempts/15 min/user); `login.success` is audited only after the code (`login.password_ok` before). Turn off needs password + code. **Required for Admins** in production (or `ADMIN_MFA_REQUIRED=1`; `0` disables the requirement): an Admin without it sees only the enrolment page. Lost device: `node server/mfa-cli.mjs reset --email <email>` (audited, signs the user out).
- **Password deny-list** (`server/password-policy.mjs`): ~1,500 common/breached passwords and base words; refused when the password, after lower-casing, removing separators, undoing leetspeak and stripping leading/trailing digits and symbols, is a listed word, a repeat of one, or two listed words joined; also keyboard/number runs and the user's own email local part, name, username or organisation. Used by admin and partner password changes.
- **Partners**: new partners and password resets get `must_change_password`; the first sign-in goes to `/partner/password`, everything else redirects there until changed; the change ends all sessions and issues a new one. Partners can also change their password from the resource list.

## 6. Image metadata (gap #19, SR-16)

At upload, after the extension + magic-byte check: JPEG APP1 (EXIF/XMP), APP3–APP12, APP13 (IPTC/Photoshop), APP15 and COM removed (APP0 JFIF, APP2 ICC, APP14 Adobe kept; scan data untouched); PNG `tEXt`/`zTXt`/`iTXt`/`eXIf`/`tIME` removed; WebP `EXIF`/`XMP ` chunks removed with VP8X flags and RIFF size fixed. A file that does not parse is refused. Stored size and SHA-256 are those of the cleaned file. SVG remains refused.

## 7. Observability wiring

Applied the SRE snippet exactly: `assertRuntime()` first in `isMain`, `createObservability({ dataDir, getDb })`, `log: obs.logger`, `createServer(obs.wrap(handler))`. `/readyz` and `/metrics` come from the wrapper; `/metrics` answers loopback without `X-Forwarded-For`, or `Authorization: Bearer $METRICS_TOKEN` (smoke test: 200 locally, 404 with `X-Forwarded-For`). Also `SITE_DIR` is now resolved (absolute paths work), as the SRE asked.

## 8. SBOM

`node scripts/sbom.mjs` → `reports/sbom.json`: CycloneDX 1.5, every lockfile package with purl, SHA-512 from the npm integrity, licence, `scope: excluded` for dev packages; GSAP 3.13.0 as a vendored component with SHA-256/SHA-512 of `gsap.min.js` (`96c01b81…0fd0b6`, matches the audit) and `ScrollTrigger.min.js` (`30821939…ac4b3f`); the Node engines range as the platform.

## Tests

| Suite (Node 24.21.0) | Result |
|---|---|
| `node --test tests/*.test.mjs` | 87 tests: 86 pass, 1 skipped (POSIX-only), 0 fail. New: `tests/security-sprint2.test.mjs` (16 tests: PoW, verifier/adapters, lead endpoint end to end, transport + HTTPS end to end, static hardening, slow/oversized bodies, CSP reports, least privilege, TOTP vectors, MFA HTTP flow + CLI, deny-list, partner forced change + PoW limit, metadata stripping + upload, SBOM) |
| `E2E_OUT=sec-e2e E2E_PORT=4292 node tests/admin-e2e.mjs` | **106 passed, 0 failed** |
| `E2E_PORT=4293 node tests/offer-scroll-e2e.mjs .out-sec-qa` | **28 passed, 0 failed** |
| `OCO_OUT=sec-qa node src/build.mjs` then `QA_SITE_DIR=.out-sec-qa QA_PORT=4296 node tests/qa.mjs` | **143/143 passed** (includes "Browser form solved the proof-of-work bot check") |

Test changes: existing handler tests pass `verifier: mockVerifier` where they are not about the bot check; the wave-2 test now expects the Editor CSV export to be 403; `admin-e2e.mjs` adds MFA enrolment, code/recovery sign-in, the Editor export/audit checks, the partner forced change, a proof-of-work lead, and `E2E_OUT` for a private build folder; `qa.mjs` solves the proof for its direct API lead, checks that the browser form's lead is verified, waits for the partner form's async submit, and uses a QA admin password that the deny-list accepts.

## Handoffs

- **SRE (`src/lib/nginx-conf.mjs`, `deploy/nginx.conf`):** add `location = /.well-known/security.txt { proxy_pass http://oco_node; }` (generated by Node, as you suggested). `/api/pow` and `/api/csp-report` are under `/api/`, already proxied. If nginx emits `Reporting-Endpoints`, quote it as `add_header Reporting-Endpoints 'csp="/api/csp-report"' always;` (the value contains double quotes, so it is kept out of `SECURITY_HEADERS`). Keep `proxy_set_header X-Forwarded-Proto $scheme;` and `TRUST_PROXY=1` so HSTS and `__Secure-` cookies apply.
- **SRE (`package.json`, CI):** add `"sbom": "node scripts/sbom.mjs"` and run it in `npm run ci`; add `POW_SECRET`, `MFA_ENCRYPTION_KEY`, `ADMIN_MFA_REQUIRED`, `BOT_CHECK*`, `POW_DIFFICULTY`, `INSECURE_DEV_COOKIES`, `*_TIMEOUT_MS`, `MAX_CONNECTIONS`, `METRICS_TOKEN` to `.env.example` if not already there. Optionally proxy `mfa-cli reset` through `admin-cli`.
- **Docs/runbook owner:** secret rotation now includes `POW_SECRET` (rotation only invalidates open challenges) and `MFA_ENCRYPTION_KEY` (rotation makes enrolled TOTP secrets unreadable: reset MFA for all users with `mfa-cli` first, then re-enrol).
- **QA owner:** the machine's default `node` is 22.23; run the suites with Node 24 (`tools/node-v24.21.0-win-x64`).

## Open / not done

- Dimension cap for uploaded images (SR-16 second half) is still open.
- Proof-of-work state and rate limits are in memory (one instance, as already documented in SR-17).
- No browser timing of the solver was captured beyond the V8 benchmark; QA's browser forms passed with it.
