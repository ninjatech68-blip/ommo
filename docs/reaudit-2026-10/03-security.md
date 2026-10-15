# 03 · Application security re-audit

Date: 15 Oct 2026. Auditor role: application security (independent of `docs/backend/SECURITY-REVIEW.md` and the sprint logs, which were treated as claims to verify, not as evidence).
Commit: `bf431c0` (local git — the project is now under version control). Scope: `server/*.mjs` (7,371 lines, including the new `transport.mjs`, `bot-check.mjs`, `mfa.mjs`, `password-policy.mjs`, `image-meta.mjs`, `security-headers.mjs`, `backup.mjs`, `runtime-check.mjs`), `src/lib/*`, the production build headers, `deploy/nginx.conf`, `reports/sbom.json`, `package*.json` and the vendored GSAP.
Benchmarks (unchanged): OWASP ASVS 4.0.3 L2, OWASP Top 10 2021, OWASP API Security Top 10 2023, Mozilla Observatory / securityheaders.com, CSP strictness, cookie security, CWE Top 25 (2024), supply chain.

## Method — this time the dynamic tests were run

The first audit could not start a private server (permission policy blocked it) and fell back to the handler-level test suites. **This re-audit ran the full dynamic battery against its own server over HTTP.**

| Evidence type | What was done |
|---|---|
| Production build in isolation | `OCO_OUT=reaudit-security node src/build.mjs --production` → `.out-reaudit-security/` (45 pages, 0 placeholders, 0 verification flags). Deleted after the run. |
| Own server, fresh DATA_DIR | `DATA_DIR=<temp> PORT=4188 SITE_DIR=.out-reaudit-security TRUST_PROXY=1 DOWNLOAD_SECRET=… POW_SECRET=… ADMIN_SESSION_SECRET=… PARTNER_SESSION_SECRET=… node server/server.mjs`. The DB was **seeded from `content/*.json`** (never a copy of `local-data/oco.db`); throwaway admins/editor via `admin-cli create-admin`. HTTPS paths exercised with `X-Forwarded-Proto: https` under `TRUST_PROXY=1`. |
| Live attack harness (written for this audit) | Drove brute-force/lockout, PoW bypass/replay, CSRF, full admin login + forced password change, two partners + resources for cross-partner IDOR, stored XSS from the public form into admin views, CSV injection + Editor export denial, upload type spoofing, path traversal, 416/400 headers, methods, review pages, `/readyz` `/metrics`. Results inline below. |
| Live TOTP/MFA flow | Enrolment → confirm with a computed RFC-6238 code → forced code step on next sign-in → wrong code rejected → correct code (fresh window) grants → **same code replayed in a new session rejected**. |
| Unit/integration suites | `node --test tests/security.test.mjs tests/security-sprint2.test.mjs`: **24 pass, 1 skip (POSIX-only), 0 real failures** (one ECONNRESET was a socket-timing flake; passed in isolation). These run the real handler over HTTP. |
| Supply chain | `npm audit --package-lock-only` (0 vulns), SBOM review, GSAP SHA-256 re-check. |
| Live production server | Read-only header probe of `http://127.0.0.1:4173/` for parity (not stopped). |

All temp folders were deleted; the live `:4173` server was left running and was confirmed healthy afterwards.

---

## 1. Scorecard (old → new)

### 1.1 OWASP ASVS 4.0.3 L2, by chapter

| Chapter | Old | New | Evidence |
|---|---|---|---|
| V1 Architecture & threat model | Partial | **Partial** | A `RUNBOOK.md` now exists (incident response, secret rotation, restore, scaling = 1 replica). Still: draft preview served under the admin origin/cookie path (`admin.mjs`); rate limits, PoW state and the publish lock are in-memory (single-instance by design, documented SR-17). No formal data-flow diagram. |
| V2 Authentication | Partial | **Pass** | **TOTP MFA** (RFC 6238, verified live: enrol/confirm, forced code step, wrong code 401, correct code 303, **replayed code rejected** — each step accepted once), required for Admins in production (`mfa.mjs`, `admin-mfa.mjs`). Breached/common-password deny-list (~1,500 words + leet/keyboard/email-local, `password-policy.mjs`). Partners get a forced first-login change (`must_change_password` now enforced). scrypt + timing-safe + dummy-verify retained. |
| V3 Session management | Partial | **Pass** | Cookies are **`Secure` by default and `__Secure-`-prefixed** on every request except plain-http loopback (verified live: HTTPS → `__Secure-oco_login … Secure`; loopback http → plain). `NODE_ENV` no longer decides (`transport.mjs`). HSTS emitted by Node on HTTPS (verified). 256-bit id, only SHA-256(id) stored, rotation at sign-in/password-change, idle/absolute timeouts. Residual: no `__Host-` (path-scoped cookies cannot use it) — documented. |
| V4 Access control | Partial | **Pass** | CSV export is **Admin-only** (live: Editor `GET /admin/leads.csv` → **403**, Admin → 200). Editor audit view redacts diffs and IPs. Partner object access enforced in SQL; **cross-partner IDOR confirmed blocked live** (partner A: own resource 303, other partner's resource 404, missing 404 — identical). Residual (owner-waived): Editors can still publish/roll back alone. |
| V5 Validation / encoding | Pass | **Pass** | Escape-by-default templates; **stored XSS confirmed escaped live** (`<script>` in name/company/message/UTM rendered `&lt;script&gt;` in both the leads list and the lead detail; raw script never present). Prototype keys dropped in 3 parsers. |
| V6 Stored cryptography | Partial | **Partial** | `crypto.randomBytes`, HMAC-SHA256, timing-safe compares, AES-256-GCM for TOTP secrets (HKDF key). Residual unchanged: without `ADMIN/PARTNER_SESSION_SECRET` the HMAC keys are generated and **stored in the DB**; production only **warns**, does not refuse (`server.mjs:517`). No DB encryption at rest. |
| V7 Error handling & logging | Partial | **Pass** | JSON access log (no PII/query strings), request-id, 5xx/lead/publish/lockout counters, `/readyz` (DB+dist+build hash, live 200) and `/metrics` (live: loopback 200, `X-Forwarded-For` → 404). DB audit trail retained. Residual: logs to stdout only (shipping is an infra/owner item). |
| V8 Data protection | Partial | **Partial (much improved)** | Legacy `local-data/leads.jsonl` is now imported **at most once**, verified, then moved to `backups/…jsonl.bak` and **deleted by retention** (erasure-safe, SHA-recorded; `lead-store.mjs:91-120`) — the "kept forever" gap is closed. **EXIF/metadata stripped at upload** (`image-meta.mjs`; test passes). Scripted `admin-cli backup`/`restore` + restore-drill. Residual: backups not encrypted by default; no DB-at-rest encryption; Windows 0600/0700 still a no-op; image dimension cap still open (SR-16 second half). |
| V9 Communications | Partial | **Pass (readiness)** | HSTS now emitted by **Node** on HTTPS (verified via `X-Forwarded-Proto`), not just static `_headers`. `deploy/nginx.conf` is complete (TLS, HTTP/2, 301→https, HSTS, proxies for `/admin`, `/partner`, `/api`, `security.txt`, body limits, `limit_req`, `Host`/`X-Forwarded-Proto`). SMTP STARTTLS + cert checks on by default. Still needs the real cert/host to verify end to end; `brotli_static` commented pending the module. |
| V10 Malicious code | Pass | **Pass** | Zero runtime deps; `node:*` only. Vendored GSAP byte-identical (`gsap` SHA-256 `96c01b81f4…`, `ScrollTrigger` `308219390e…` — unchanged from the first audit). `spawn` without a shell. |
| V11 Business logic | Partial | **Partial (improved)** | **Mock verifier replaced by a self-hosted proof of work** (verified live: no-proof lead accepted-but-flagged under a stricter limit; wrong proof → 422 retry; valid proof → 200; **replayed proof → 422**, single-use). Production refuses to start with `BOT_CHECK=mock`. Honeypot + time-trap + alert ceiling retained. Residual: the "email-gated" download still returns the signed URL in the same JSON to any email (`leads.mjs:133`) — gap was out of Sprint 2 scope, still open. |
| V12 Files & resources | Pass | **Pass** | Extension + magic-byte allow-list, no SVG, random names, outside web root, five multipart limits. **Upload spoof confirmed rejected live** (a `.png` whose body is HTML/script → 422). EXIF now stripped. |
| V13 API & web services | Pass | **Pass** | POST-only `/api/*` (405 otherwise); cross-site refused by `Sec-Fetch-Site`/`Origin` (live 403); body limits; no CORS. |
| V14 Configuration | Partial | **Pass** | 416 and 400 now carry the full security headers + `Content-Type` (verified live on a media 416 and a malformed-URI 400). `engines` pinned `>=24.11 <25` + `.nvmrc` 24.21.0 + startup `assertRuntime`. **Project under git** (4 commits) with `scripts/ci.mjs` and SBOM. Review pages `/__review/` and `/design-system/` → **404** on the production build (verified). `security.txt` served. nginx snippet complete. |

### 1.2 OWASP Top 10 2021

| Risk | Old | New | Evidence |
|---|---|---|---|
| A01 Broken access control | Pass | Pass | Cross-partner IDOR blocked live; central gate; SQL isolation. |
| A02 Cryptographic failures | Partial | **Pass** | Transport enforced in the app (Secure-by-default cookies, Node HSTS, `upgrade-insecure-requests`), complete TLS proxy. Residual: session-secret fallback (V6). |
| A03 Injection | Pass | Pass | Prepared statements; CSV cells neutralised (confirmed live: `=1+2` → `'=1+2`); CRLF stripped. |
| A04 Insecure design | Partial | **Partial** | Real bot check now. Still: download gate bypassable by design; preview shares the admin origin. |
| A05 Security misconfiguration | Partial | **Pass** | 416/400 headers fixed; nginx complete; cookies Secure-by-default; `security.txt` published; review pages 404. |
| A06 Vulnerable components | Pass | Pass | `npm audit`: 0. No runtime deps. Node 24.21. |
| A07 Auth failures | Partial | **Pass** | TOTP MFA + breached-password deny-list (both verified). |
| A08 Software & data integrity | Partial | **Pass** | Git VCS, `ci.mjs`, CycloneDX SBOM, GSAP verified, lockfile integrity. |
| A09 Logging & monitoring | Partial | **Pass** | JSON access log, counters, `/readyz`, `/metrics`, DB audit. Residual: central shipping (infra). |
| A10 SSRF | Pass | Pass | No outbound request from user input. |

### 1.3 OWASP API Security Top 10 (2023)

| Risk | Old | New | Evidence |
|---|---|---|---|
| API1 BOLA | Pass | Pass | Cross-partner IDOR blocked live. |
| API2 Broken authentication | Partial | **Pass** | As A07 (MFA). |
| API3 Object property auth | Pass | Pass | Allow-listed columns; server-side admin-only fields. |
| API4 Resource consumption | Partial | **Pass** | Video now streamed (`createReadStream`): live 206 range + 416, no whole-file reads. Timeouts, connection cap, over-limit socket destroy. |
| API5 Function-level auth | Pass | Pass | Editor upload/stream refused; CSV export Admin-only (live 403). |
| API6 Sensitive business flows | Partial | **Partial** | PoW bot check fixed; download-gate still returns the URL. |
| API7 SSRF | Pass | Pass | As A10. |
| API8 Misconfiguration | Partial | **Pass** | As A05. |
| API9 Improper inventory | Partial | **Pass** | Review pages 404 in production (live); SBOM is an inventory. |
| API10 Unsafe API consumption | Pass | Pass | SMTP bounded/parsed. |

### 1.4 Response headers (measured live, http://127.0.0.1:4188)

| Header | `/` (http) | `/` (XFP https) | `/admin/login` |
|---|---|---|---|
| Content-Security-Policy | public CSP¹ + `report-uri`/`report-to` | ¹ **+ `upgrade-insecure-requests`** | admin CSP² + reporting |
| Strict-Transport-Security | absent (http) | **`max-age=31536000; includeSubDomains`** | — |
| Reporting-Endpoints | `csp="/api/csp-report"` | present | present |
| X-Content-Type-Options / X-Frame-Options | nosniff / DENY | same | same |
| Referrer-Policy | strict-origin-when-cross-origin | same | same-origin |
| Permissions-Policy | camera/mic/geo/payment/usb/browsing-topics = () | same | same |
| COOP / CORP | same-origin / same-origin | same | same |
| Cache-Control | no-cache | no-cache | no-store (+Pragma) |
| Set-Cookie (login) | `oco_login … HttpOnly; SameSite=Strict` (no Secure on loopback http) | **`__Secure-oco_login … Secure`** | — |

¹ `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; report-uri /api/csp-report; report-to csp`
² Same, `base-uri 'none'`, no `media-src`.

Grades: securityheaders.com **A** as measured (HTTP), **A+** behind TLS+HSTS. Observatory v2: ~A over HTTPS (now that Node emits HSTS and cookies are Secure+`__Secure-`). The static `_headers` also carry HSTS + `upgrade-insecure-requests` (confirmed). 416 (media) and 400 (malformed URI) now carry CSP + `nosniff` + `Content-Type` (previously missing).

### 1.5 CSP strictness

| Criterion | Old | New |
|---|---|---|
| No unsafe-inline/eval/wildcard in script-src | Pass | Pass |
| object-src 'none', base-uri, frame-ancestors, form-action | Pass | Pass |
| Reporting (`report-to`/`report-uri`) + `upgrade-insecure-requests` | Fail | **Pass** (both present; `/api/csp-report` endpoint live, rate-limited, PII-free) |
| `default-src 'none'`, Trusted Types | Partial/Fail | **Partial** — `default-src 'self'`; `require-trusted-types-for 'script'` still not set (P2) |

### 1.6 Cookie security (measured live, HTTPS path)

| Cookie | HttpOnly | Secure | Prefix | SameSite | Verdict (old→new) |
|---|---|---|---|---|---|
| admin session / login / mfa | Yes | **Yes by default** | **`__Secure-`** | Strict | Partial → **Pass** |
| partner session / plogin | Yes | **Yes by default** | **`__Secure-`** | Lax | Partial → **Pass** |

(Plain-http loopback intentionally drops Secure for local dev; `INSECURE_DEV_COOKIES=1` is ignored in production.)

### 1.7 Dynamic test matrix — run live this re-audit

| Test | Result | How verified (live, :4188, seeded DATA_DIR) |
|---|---|---|
| Brute force / lockout | **Pass** | 7 wrong-password POSTs against a real account → all generic **401**, no enumeration, ~1.2 s each (scrypt/dummy-verify). Lock threshold (5) + unit test. |
| PoW bypass / replay | **Pass** | No proof → 200 accepted-but-flagged under stricter limit; wrong proof → 422 `retry:pow`; valid → 200; **replay of a valid proof → 422** (single-use). |
| CSRF | **Pass** | Cross-site `/api/leads` (Origin evil) → **403**; admin POST without session → **401**; admin login without token → 400. |
| IDOR across partners | **Pass** | Partner A sees only its resource; partner B's resource → **404**; missing → 404 (identical). |
| Stored XSS (public form → admin) | **Pass** | `<script>` in name/company/message/UTM → `&lt;script&gt;` in leads list **and** lead detail; no raw script. |
| CSV injection | **Pass** | `=1+2` exported as `'=1+2` (apostrophe-prefixed); no raw leading `=`. Editor export → **403**. |
| Upload type spoofing | **Pass** | `.png` with HTML/script body → **422** rejected (magic-byte check). SVG not accepted. |
| Path traversal | **Pass** | `..%2f`, `%2e%2e`, encoded `/etc/passwd`, preview `..%2f` → all **404** (partner `..` → 303 login, never resolved). |
| TOTP / MFA | **Pass** | Enrol+confirm (computed RFC-6238 code); code step forced after password; wrong code 401; correct code (fresh window) 303; **replayed code 401**. |
| 416 / 400 headers | **Pass** | Media 416 and malformed-URI 400 carry CSP + nosniff + Content-Type. |
| Methods / size | **Pass** | TRACE/PUT → 405; 20 KB header → 431. |
| Review pages in prod | **Pass** | `/__review/` and `/design-system/` → 404 on the production build. |
| Observability | **Pass** | `/readyz` 200; `/metrics` loopback 200, with `X-Forwarded-For` 404. |

### 1.8 Supply chain

| Check | Old | New |
|---|---|---|
| Runtime deps | Pass | Pass (none) |
| `npm audit` | Pass | **Pass** (0 vulnerabilities) |
| Vendored GSAP integrity | Pass | **Pass** (SHA-256 unchanged; also hashed in `reports/sbom.json`) |
| Runtime platform pin | Partial | **Pass** (`engines >=24.11 <25`, `.nvmrc`, startup check) |
| SBOM / provenance / CI | Fail | **Pass** (CycloneDX 1.5 `reports/sbom.json`; git VCS; `scripts/ci.mjs`) |

---

## 2. Overall score

**78 → 91 / 100 (+13).** Nearly every P0/P1 from the first audit is closed and was **verified live this time**, not just by code review: the self-hosted proof-of-work bot check, secure-by-default transport (Secure/`__Secure-` cookies + Node HSTS + complete nginx), TOTP MFA, Admin-only CSV export, the legacy-PII retention fix, EXIF stripping, range streaming, 416/400 headers, review-page 404s, version control + CI + SBOM, access logging and `security.txt`.

What holds the score below ~95 is a small, honest residual set, most of it P2 or genuinely infra/owner-gated.

## 3. Remaining gaps (what would move each criterion to Pass)

| # | Pri | Gap | Fix | Effort |
|---|---|---|---|---|
| 1 | P1 | **Session-secret fallback** (V6/A02): without `ADMIN/PARTNER_SESSION_SECRET` the HMAC keys are generated and stored in the DB; production only warns | Refuse to start in production without both (as `DOWNLOAD_SECRET` already does) — closes V6 | S |
| 2 | P2 | **Download "email gate"** returns the signed URL to anyone (V11/API6) | Email the link, or drop the gate and treat the PDF as public | S–M |
| 3 | P2 | **Preview shares the admin origin/cookie path** (V1/A04) | Serve `/admin` + preview on a separate host name | M |
| 4 | P2 | **No DB-at-rest encryption; backups unencrypted by default; Windows file-mode no-op** (V8) | Encrypt backups (age/GPG or encrypted volume) in the backup script; document OS-level at-rest encryption; note Windows ACLs | M |
| 5 | P2 | **CSP Trusted Types** absent | Add `require-trusted-types-for 'script'` (+ a default policy) once templates are audited | S–M |
| 6 | P2 | **Image dimension cap** still open (SR-16 second half) | Reject or re-encode oversized images at upload | S |
| 7 | — | **TLS end-to-end, central log shipping, HSTS `preload`, SSO** are host/owner items (self-hosted posture is acceptable per the owner decision; MFA is TOTP by decision) | Wire at deploy; add `preload` only after the preload-list criteria are met | — |

## 4. Already best-in-class (reconfirmed, now verified live)

- **Self-hosted bot defence with no third party**: HMAC-signed, single-use, difficulty-tunable proof of work, with honeypot + time-trap + per-IP/site-wide limits; production refuses the mock. No-JS visitors are accepted-but-flagged under a stricter limit (never silently dropped).
- **Secure-by-default transport** decided per request (TLS socket or trusted `X-Forwarded-Proto`), not by `NODE_ENV`: `__Secure-` cookies, Node-emitted HSTS, and CSP `upgrade-insecure-requests` — all observed live.
- **Layered, verified-live auth**: scrypt + lockout + generic errors + TOTP MFA (RFC 6238, step-once replay protection) + breached-password deny-list.
- **Partner isolation in SQL** with identical 404s for hidden/unassigned/missing — confirmed cross-partner live.
- **Upload handling**: extension + magic bytes, no SVG, EXIF stripped, random names, outside web root, five limits, sandboxed `attachment` downloads.
- **Zero runtime dependencies**, byte-verified GSAP, CycloneDX SBOM, pinned Node, git + CI.
- **Strict, reporting-enabled CSP** with no inline code, emitted identically by Node, `_headers` and nginx.
