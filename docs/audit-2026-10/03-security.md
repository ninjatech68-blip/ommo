# 03 · Application security audit

Date: 13 Oct 2026. Auditor role: application security (independent of `docs/backend/SECURITY-REVIEW.md`, which was treated as a claim to verify, not as evidence).
Scope: `server/*.mjs` (4,525 lines, read in full or in the security-relevant parts), `src/lib/html.mjs`, `src/lib/form-schema.mjs`, the build's header/nginx output, `dist/`, `package*.json`, the vendored GSAP, and the deployment docs.
Benchmarks: OWASP ASVS 4.0.3 Level 2, OWASP Top 10 2021, OWASP API Security Top 10 2023, Mozilla Observatory and securityheaders.com criteria, CSP strictness, cookie security, CWE Top 25 (2024), and supply chain.

## Method, and what could not be run

| Evidence type | What was done | Result |
|---|---|---|
| Code review | Every route handler, auth/session/CSRF code path, upload/download/preview path, SQL builder, template sink (`raw(`), mailer and publish child process | Findings below cite `file:line` |
| Handler-level dynamic tests (run by this audit) | `node --test tests/*.test.mjs`. These start the **real** `createHandler` on an ephemeral port with a temporary DATA_DIR. They cover lockout, session rotation, CSRF on POST, partner-to-partner isolation, stored XSS across 11 admin views, multipart limits, upload type checks, CSV injection, the alert ceiling and IPv6 /64 keying | **57 pass, 0 fail, 1 skip** (SR-02 POSIX permissions; skipped on Windows). 52.3 s |
| Live read-only probes | `docs/audit-2026-10/scripts/security-live-probes.sh` against http://127.0.0.1:4173. Only GET/HEAD/OPTIONS/TRACE/PUT, plus POSTs that are refused before any side effect | Header captures, plus 30 probes for traversal, CRLF, auth gates and methods (tables below) |
| Supply chain | `npm audit --package-lock-only`, `npm view`, GSAP tarball from registry.npmjs.org, compared by SHA-256 | See §Supply chain |

**Limitation (important).** The brief asked for a private server instance with a copy of `local-data/oco.db` in a temp DATA_DIR. The session's permission policy blocked this twice as "PII data handling": first the DB copy (the DB holds real lead PII), then starting a server on a fresh, PII-free temp DATA_DIR. I did not try to work around this. As a result, these were **not exercised end to end over HTTP by this audit**: live brute force/lockout timing, session fixation in a browser, CSRF replay on every route, cross-partner IDOR with real cookies, stored XSS from the public form rendered in a browser, upload spoofing (magic bytes/SVG) through the UI, an opened CSV export, and lead/login rate limits. Each was checked by code review **and** by the handler-level tests above, which do run them over HTTP against the real handler. Where only one of the two applies, the row says so. To close the gap, rerun with permission to start `DATA_DIR=<empty temp> node server/server.mjs` (no copy of the live DB is needed: the server seeds content from `content/*.json`).

---

## 1. Scorecard

### 1.1 OWASP ASVS 4.0.3 Level 2, by chapter

| Chapter | Verdict | Evidence |
|---|---|---|
| V1 Architecture & threat model | **Partial** | A trust-boundary write-up exists (SECURITY-REVIEW "Residual risks"). Weaknesses: draft preview is served under the admin origin and cookie path (`admin.mjs:88-113`, cookie `Path=/admin`). Rate limits and the publish lock are in memory, so the design assumes one instance (`auth.mjs:125`, `publish.mjs:97`). There is no formal threat model or data-flow diagram. |
| V2 Authentication | **Partial** | Pass: scrypt N=2^15/r8/p1 with a 16-byte salt and params bounded on verify (`auth.mjs:7-27`). Timing-safe compare, a dummy verify for unknown or locked accounts, one generic error (`auth.mjs:141-159`). Lockout after 5 failures for 15 min; 20/IP and 10/account per 15 min (`admin.mjs:50-51`); tests pass. Fail: **no MFA for admins** who hold lead PII (ASVS L2 expects MFA). No breached/common-password check (2.1.7) (`auth.mjs:34-43`). Partners cannot change their generated password; `must_change_password` is unused (`admin-partners.mjs:233`). |
| V3 Session management | **Partial** | Pass: 256-bit id; the cookie is id+HMAC and only SHA-256(id) is stored (`auth.mjs:67-98`). Rotation at sign-in and at password change (`admin.mjs:205-207, 262-266`). Idle 30 min, absolute 12 h (8 h for partners). Server-side logout. `HttpOnly`; `SameSite=Strict` (admin) and `Lax` (partner), measured live. Gaps: `Secure` is set **only when `NODE_ENV=production`** (`admin.mjs:63`, `server.mjs:175`), so it fails open. Measured live: `Set-Cookie: oco_login=…; Path=/admin/login; HttpOnly; SameSite=Strict` with no `Secure`. No `__Host-`/`__Secure-` prefix (3.4.4). |
| V4 Access control | **Partial** | Pass: deny by default after `/admin/login` (`admin.mjs:211-217`). Roles checked server side (`admin.mjs:269`, `admin-partners.mjs:178`, `admin-leads.mjs:192,205`). Partner object access is enforced in SQL (`db.mjs:463` joins assignment and `visible=1`), and hidden, unassigned and missing all give the same 404 (unit test). Lead ids are 64-bit random hex (`leads.mjs:129`). Gaps (least privilege, 4.1.3): Editors can export **all** leads as CSV (up to 50,000 rows, `admin-leads.mjs:161-167`). Editors read the full audit log, which holds IPs and partner names (`admin.mjs:430`). Editors can publish and roll back the live site with no second approver (`admin.mjs:403-427`). |
| V5 Validation, sanitisation, encoding | **Pass** | Escape-by-default templates (`src/lib/html.mjs:9-22`). Every `raw(` in `server/` carries only code-built attribute strings (checked by grep). Lead fields: control characters stripped, length checked before any regex (`form-schema.mjs:169-178`). Prototype keys dropped (`server.mjs:81-94`, `admin-http.mjs:37`, `multipart.mjs:62`). Content editors cannot change any `href` (`content-schema.mjs` has no URL fields). The case `parentUrl` is pinned to https://www.indegene.com/ (`case-schema.mjs:163`). |
| V6 Stored cryptography | **Partial** | Pass: `crypto.randomBytes` everywhere, HMAC-SHA256 for cookies and download links, timing-safe compares. Gap (6.4.1/6.4.2): without `ADMIN_SESSION_SECRET`/`PARTNER_SESSION_SECRET`, the HMAC keys are generated and **stored in the same DB** as the sessions (`admin.mjs:48`, `partner.mjs:104`). Production only warns; it does not refuse to start (`server.mjs:378`), whereas `DOWNLOAD_SECRET` is enforced (`server.mjs:372-375`). |
| V7 Error handling & logging | **Partial** | Pass: there is no stack trace or path in anonymous responses. 500 returns `{"error":"server_error"}` (`server.mjs:356`), and a malformed URI returns 400 with an 11-byte body (measured). The DB audit log records login success, failure and lock, CSRF rejections, exports and every content change. Gaps: **no HTTP access/request log at all**, because the server logs only lead references and errors. Logs go to stdout only, with no shipping, alerting, retention or integrity protection. Staff see raw build output, which may include paths (`admin.mjs:408`, acceptable). |
| V8 Data protection | **Partial** | Pass: `Cache-Control: no-store` on admin and partner pages (measured). The lead source keeps the path and UTM only (`leads.mjs:61-63`). Alert emails carry no PII (unit test). Retention job with legal hold (`lead-store.mjs:112-120`). Files are 0600/0700 on POSIX. Gaps: (a) `local-data/leads.jsonl` (wave-1 PII) is imported but **kept forever "as a backup"** and is never touched by retention (`backend.mjs:20`, `lead-store.mjs:88-109`). The file still exists (4 lines, measured; contents not opened). (b) Backups are a manual `VACUUM INTO` with no encryption and no schedule (`ADMIN.md:132-135`). (c) On Windows the 0600/0700 hardening is a no-op (`db.mjs:200-206`), and `local-data/` sits inside the project folder. (d) EXIF data in case images reaches the public site (SR-16). |
| V9 Communications | **Partial (cannot verify locally)** | Pass: SMTP refuses clear text without STARTTLS unless `SMTP_ALLOW_INSECURE=1`, and certificate checks are on by default (`mailer.mjs:9-11, 29-31`). The Node server binds to 127.0.0.1 (`server.mjs:382`). Gap: TLS and HSTS depend entirely on the proxy. HSTS appears only in `dist/_headers` and `docs/nginx-snippet.conf:9`, and the Node responses carry no HSTS (measured). Not verifiable until a TLS endpoint exists. |
| V10 Malicious code | **Pass** | Zero runtime dependencies. Server and build import only `node:*` modules. The vendored GSAP and ScrollTrigger are **byte-identical** to the npm 3.13.0 tarball (see §Supply chain). There are no `eval`/`Function`/`child_process` shells: publish uses `spawn(process.execPath, [script, ...args])` (`publish.mjs:64`). |
| V11 Business logic | **Partial** | Pass: honeypot, time trap, 8 leads/IP/10 min, hourly alert ceiling (`server.mjs:281, 288-291`). Gaps: the **bot verifier is a mock that always passes** (`leads.mjs:11`). The **"email-gated" download is not gated**: the signed URL comes back in the same JSON response to any email, real or not (`leads.mjs:122`). A distributed flood has no global cap on stored leads. |
| V12 Files & resources | **Pass** | Allow-list by extension **and** magic bytes, with Office told apart by part names (`file-types.mjs:31-51`). SVG is not accepted. Random server-side names (`admin-partners.mjs:144`, `admin-media.mjs:62`). Partner files sit outside the web root and are served only after `accessibleBy`, as `attachment` with `nosniff` and `default-src 'none'; sandbox` (`partner.mjs:207-225`). The path is re-normalised and prefix-checked (`partner.mjs:207-208`). ZIPs are never extracted. Multipart limits cover file, total, fields, field size and header size, and temp files are removed on every failure (`multipart.mjs`; unit test). Gap: no malware scan, which is acceptable while only Admins upload. |
| V13 API & web services | **Pass** | `/api/*` accepts POST only and returns 405 otherwise (measured for GET and OPTIONS). Cross-site requests are refused by `Sec-Fetch-Site`/`Origin` (measured 403 ×2). Body limits: 32 KB for leads, 64 KB for events, 16 KB for sign-in, 512 KB for admin forms. JSON parsing is safe from prototype pollution. There is no CORS: no `Access-Control-*` headers are emitted. |
| V14 Configuration | **Partial** | Pass: a strong header set from one source (`security-headers.mjs`). TRACE/PUT return 405. An oversized header returns 431. Dot-files, `_redirects*` and `_headers` return 404 (measured). Gaps: the 416 response has **no security headers** (`server.mjs:226`, measured). `engines: ">=20"`, but `node:sqlite` needs Node ≥22.13 (`package.json:7-9`). **The project folder is not under version control** (environment: "Is a git repository: false"), so there is no change history, review or CI. The nginx snippet does not proxy `/admin`, `/admin-assets` or `/partner/` (`docs/nginx-snippet.conf:18-20`). No explicit server timeouts or connection cap (`server.mjs:400`; Node defaults: headers 60 s, request 300 s). |

### 1.2 OWASP Top 10 2021

| Risk | Verdict | Evidence |
|---|---|---|
| A01 Broken access control | Pass | Central session gate (`admin.mjs:211`). Role checks are server side. Partner isolation is in SQL (`db.mjs:463`). Unauthenticated `/admin/leads`, `/admin/leads.csv`, `/admin/media/*`, `/partner/`, `/partner/r/1` → 303 to login; `/admin/preview/*` → 404; POST `/admin/leads/…/delete` → 403 (all measured). |
| A02 Cryptographic failures | Partial | Crypto is sound. Transport security is deferred to the proxy, `Secure` cookies are tied to `NODE_ENV`, and session keys can fall back to being stored in the DB. |
| A03 Injection | Pass | Prepared statements throughout. Dynamic columns come from allow-lists (`db.mjs:317, 380, 418, 445`). `LIKE` input is escaped (`db.mjs:342`). Header CR/LF is stripped in mail (`mailer.mjs:36-38`). CSV cells are neutralised (`lead-store.mjs:128`). A CRLF path probe returned 404 and no injected header (measured). |
| A04 Insecure design | Partial | Mock bot verifier; download gate bypassable by design; preview shares the admin origin. |
| A05 Security misconfiguration | Partial | 416 has no headers; nginx snippet incomplete; secure cookies fail open; `.well-known` blocked (`server.mjs:333`), so `security.txt` cannot be published. |
| A06 Vulnerable components | Pass | `npm audit`: 0 vulnerabilities (2 dev deps). No runtime deps. Node 24.21.0 / OpenSSL 3.5.8. |
| A07 Identification & authentication failures | Partial | Strong local auth, but no MFA and no breached-password check. Lockout can be used for DoS (SR-12). |
| A08 Software & data integrity | Partial | GSAP integrity verified, lockfile v3 has sha512 integrity. No VCS/CI, no signed releases. Publish keeps 5 rollback releases (good). |
| A09 Logging & monitoring failures | Partial | Good DB audit trail. No access log, no central logging, no alerting. |
| A10 SSRF | Pass | The server makes no outbound request built from user input. Partner links are 303 redirects in the browser (`partner.mjs:201-205`). The SMTP host comes from env only. |

### 1.3 OWASP API Security Top 10 (2023)

| Risk | Verdict | Evidence |
|---|---|---|
| API1 BOLA | Pass | `accessibleBy(partnerId, resourceId)` in SQL; lead/case/media objects reachable only with an admin session. |
| API2 Broken authentication | Partial | As A07. |
| API3 Broken object property level authorisation | Pass | Partner resource columns are allow-listed (`db.mjs:445`). Admin-only content fields are enforced server side (`content-schema.mjs:195`, unit test). Lead records drop `privacy`/`marketing` into a separate consent object. |
| API4 Unrestricted resource consumption | Partial | Body limits and per-IP limits are good. Video range requests `readFile` the **whole file** into memory on every request (`server.mjs:214, 219-231`): 3.9 MB per request for `hero.89f46b2e07.mp4`, so 1,000 concurrent ranges ≈ 3.9 GB RSS. An over-limit chunked body is drained until the 300 s request timeout (`server.mjs:138`). The events file is capped at 50 MB. |
| API5 Broken function level authorisation | Pass | Admin-only routes are checked in each module, and Editors' uploads to Admin routes are refused before streaming (`admin.mjs:224-226`; test SR-07). |
| API6 Sensitive business flows | Partial | Lead flood (mock verifier); download link returned without proof that the requester owns the email. |
| API7 SSRF | Pass | As A10. |
| API8 Security misconfiguration | Partial | As A05. |
| API9 Improper inventory | Partial | Review-build pages `/__review/` and `/design-system/` return 200 on the live server (measured). `robots.txt` disallows all in this build. Make sure production builds drop them. No API inventory or documentation beyond code comments. |
| API10 Unsafe consumption of APIs | Pass | SMTP replies are bounded at 64 KB and strictly parsed (`mailer.mjs:66-69`). |

### 1.4 Response headers: Mozilla Observatory and securityheaders.com criteria (measured live, http://127.0.0.1:4173)

| Header | `/` | `/admin/login` | `/partner-access/` | `/api/leads` (405) | `/assets/site.e2ee2fa481.css` |
|---|---|---|---|---|---|
| Content-Security-Policy | public CSP¹ | admin CSP² | public CSP¹ | public CSP¹ | public CSP¹ |
| X-Content-Type-Options | nosniff | nosniff | nosniff | nosniff | nosniff |
| X-Frame-Options | DENY | DENY | DENY | DENY | DENY |
| Referrer-Policy | strict-origin-when-cross-origin | same-origin | strict-origin-when-cross-origin | strict-origin-when-cross-origin | strict-origin-when-cross-origin |
| Permissions-Policy | camera, mic, geo, payment, usb, topics = () | same | same | same | same |
| COOP / CORP | same-origin / same-origin | same | same | same | same |
| Strict-Transport-Security | **absent** (HTTP) | **absent** | **absent** | **absent** | **absent** |
| Cache-Control | no-cache | no-store (+Pragma) | no-cache | no-store | public, max-age=31536000, immutable |
| X-Robots-Tag | - | noindex, nofollow | - | - | - |
| Set-Cookie | - | `oco_login` HttpOnly; SameSite=Strict; **no Secure** | - | - | - |
| Server / X-Powered-By | absent | absent | absent | absent | absent |

¹ `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`
² Same, but `base-uri 'none'` and no `media-src`.

| Grade (scored with each tool's published rules; the tools could not reach localhost) | `/` | `/admin/login` | `/partner-access/` | `/api/leads` | asset |
|---|---|---|---|---|---|
| securityheaders.com, as measured (HTTP) | A (only HSTS missing) | A | A | A | A |
| securityheaders.com, production behind TLS proxy with HSTS | **A+** | **A+** | **A+** | **A+** | **A+** |
| Observatory v2, as measured (no HTTPS redirect −20, no HSTS −20, Referrer +5, frame-ancestors +5) | ~70 B | ~50 C (non-Secure cookie −20) | ~70 B | ~70 B | ~70 B |
| Observatory v2, production (`NODE_ENV=production`, proxy redirect + HSTS) | **~110 A+** | **~115 A+** (Secure+SameSite cookie +5) | **~110 A+** | **~110 A+** | **~110 A+** |

Other measured header facts: `Host: evil.example` does not leak into redirects (`Location: /what-we-do/`, relative). The 416 response for `Range: bytes=999999999-` has **none** of the security headers. The 400 response has no `Content-Type` (nosniff is present, so the risk is negligible).

### 1.5 CSP strictness

| Criterion | Verdict | Evidence |
|---|---|---|
| No `unsafe-inline` / `unsafe-eval` / wildcard / `data:` in script-src | Pass | ¹ above. The build has no inline script or style (template design; SECURITY-REVIEW sweep). |
| `object-src 'none'`, `base-uri` restricted, `frame-ancestors 'none'`, `form-action 'self'` | Pass | ¹ and ² |
| `default-src 'none'` (Observatory bonus) | Partial | `default-src 'self'` |
| Script gadgets on the same origin (risk of `script-src 'self'`) | Pass | User uploads published to `/assets/uploads/` are PNG/JPEG/WebP only, served with an image MIME and nosniff. Partner files are not on the web origin. There is no JSONP. |
| Downloads sandboxed | Pass | `/partner/r/*` sends `default-src 'none'; sandbox` (`partner.mjs:218`). |
| Reporting (`report-to`), `upgrade-insecure-requests`, Trusted Types | Fail (P2) | None configured. |

### 1.6 Cookie security

| Cookie | HttpOnly | Secure | SameSite | Path | Prefix | Lifetime | Verdict |
|---|---|---|---|---|---|---|---|
| `oco_admin` (session) | Yes | Only with `NODE_ENV=production` | Strict | /admin | none | session cookie; server idle 30 min / absolute 12 h | Partial |
| `oco_login` (login CSRF, double submit) | Yes | prod only (measured: absent) | Strict | /admin/login | none | session | Partial |
| `oco_partner` (session) | Yes | prod only | Lax | /partner | none | session; 30 min / 8 h | Partial |
| `oco_plogin` | Yes | prod only (measured: absent) | Lax (measured) | /partner/login | none | session | Partial |

### 1.7 CWE Top 25 (2024), relevant items

| CWE | Verdict | Note |
|---|---|---|
| 79 XSS | Pass | Escape-by-default templates; stored XSS test across 11 admin views passed (run). |
| 352 CSRF | Pass | Every authenticated admin POST goes through one check before routing (`admin.mjs:221-235`). Multipart is checked after parsing, with files discarded on failure. Sign-in forms use double-submit tokens (`admin.mjs:201`, `partner.mjs:164`). Cross-site POSTs are refused first (`admin.mjs:187`, `partner.mjs:153`, `server.mjs:278`). Measured: 403 on cross-site partner and API POSTs. |
| 22 Path traversal | Pass | Static (`server.mjs:329-343`), preview (`admin.mjs:90-93`), partner files (`partner.mjs:207-208`), and admin assets and fonts limited by regex (`admin.mjs:180-182`). 7 traversal probes returned 404 (measured). |
| 89 SQL injection | Pass | Prepared statements; allow-listed identifiers. |
| 78/77 Command injection | Pass | `spawn` without a shell; fixed arguments. |
| 434 Unrestricted upload | Pass | Extension and magic bytes; no SVG; random names; outside the web root. |
| 862/863 Missing or incorrect authorisation | Pass | See V4. |
| 287/306 Authentication | Partial | No MFA (see V2). |
| 200 Exposure of sensitive information | Pass | Generic errors; no PII in alerts; nosniff/no-store. |
| 400/770 Uncontrolled resource consumption | Partial | Whole-file video reads; no global lead cap. |
| 918 SSRF | Pass | |
| 269 Improper privilege management | Partial | No disable-user or role change; Editors publish (SR-13). |
| 798 Hard-coded credentials | Pass | No credentials in code; one-time passwords are generated (`auth.mjs:46-52`). |
| 1321 Prototype pollution | Pass | Keys filtered in 3 parsers. |

### 1.8 Supply chain

| Check | Verdict | Evidence |
|---|---|---|
| Runtime dependencies | Pass | `package.json` has no `dependencies`; server/build import `node:*` only. |
| Lockfile | Pass | `package-lock.json` v3, 2 packages, both `resolved` from registry.npmjs.org with sha512 `integrity`. |
| Known vulnerabilities | Pass | `npm audit --package-lock-only`: 0 (info/low/moderate/high/critical). |
| Freshness | Pass (minor) | axe-core 4.14.0 = latest; playwright-core 1.63.0 vs latest 1.64.0 (dev only). |
| Vendored GSAP integrity | **Pass** | Registry `integrity` for gsap@3.13.0 `sha512-QL7MJ2WM…ghVw==` matches the downloaded tarball. `gsap.min.js` SHA-256 `96c01b81…0fd0b6` and `ScrollTrigger.min.js` `30821939…ac4b3f` are identical in the tarball, `src/assets/vendor/` and `dist/assets/gsap.96c01b81f4.js` / `ScrollTrigger.308219390e.js`. |
| Runtime platform | Partial | `engines: ">=20"`, but `node:sqlite` (`db.mjs:9`) needs ≥22.13 and is still release-candidate stability. Pin the runtime (e.g. `>=24.11 <25` plus `.nvmrc`). |
| Provenance / change control | Fail | No VCS in the project folder, so no CI, no SBOM and no Dependabot/Renovate. |

### 1.9 Dynamic test matrix requested by the brief

| Test | Result | How verified |
|---|---|---|
| Auth brute force / lockout | Pass | Unit test "lockout after repeated failures, generic errors, IP rate limit" (run, 14.0 s). Code `auth.mjs:141-159`. Not run live (limitation). |
| Session fixation | Pass | A planted cookie must match an existing hashed id plus HMAC (`auth.mjs:79-90`). Sign-in destroys any presented session and issues a new one (`admin.mjs:205-207`, `partner.mjs:168-169`). Test "sign-in rotates the session" (run). |
| CSRF on every state-changing route | Pass | One central check covers all `/admin/*` POSTs (`admin.mjs:230`), plus partner logout (`partner.mjs:185`) and the API Origin check. Live: cross-site API and partner POSTs → 403; admin login POST without token → 400; admin POST without session → 403. |
| IDOR across partners/resources/leads/cases | Pass | Test "isolation between partners, hidden resources, expiry, deactivation" (run). SQL join `db.mjs:463`. Leads, cases and media need an admin session (live 303). |
| Stored XSS from public lead form into admin views | Pass | Test "stored XSS … every admin view" posts the payload through the real `/api/leads` handler with UA/Referer/UTM payloads, then loads 11 admin pages (run). |
| Path traversal (downloads/uploads/preview) | Pass | 7 live probes → 404; preview `..%2f` → 404 (live); code checks cited above. `/api/download` takes `[a-z0-9-]+` only (`server.mjs:315`). |
| Upload type spoofing (magic bytes, SVG) | Pass | Unit "upload guards (route, CSRF, type)" (run). `file-types.mjs:31-51`. SVG not in any allow-list. |
| CSV injection | Pass | SR-09 test and wave-2 CSV test (run). Covers `= + - @`, leading whitespace/line breaks and full-width forms. |
| Header / CRLF injection | Pass | Live `%0d%0a` path → 404, no header. Mail headers stripped (unit test). `Content-Disposition` filename sanitised (`partner.mjs:210`). |
| Request size limits | Pass | `readBody`/`readForm`/multipart limits (`server.mjs:134`, `admin-http.mjs:28`, `multipart.mjs:46,135`). 20 KB header → 431 (live). |
| Rate limits | Pass (single instance) | Leads 8/IP/10 min, events 240/min, login 20/IP + 10/account, password change 5/user (tests run). In memory only (SR-17). |
| Error leakage | Pass | Malformed URI → 400 "Bad request". 404 serves the static 404 page. 500 returns a generic JSON body. |

### 1.10 Deployment-level controls

| Control | Verdict | Evidence / gap |
|---|---|---|
| TLS / HSTS readiness | Partial | HSTS `max-age=31536000; includeSubDomains` is generated for static hosts (`dist/_headers`, `docs/nginx-snippet.conf:9`, with `always`). No `preload`. Node never emits HSTS. No TLS config is provided (ciphers, redirect). |
| Reverse proxy config | **Fail** | The snippet proxies only `/api/` and `/healthz` (commented out), and leaves out `/admin`, `/admin-assets` and `/partner/`. It has no `client_max_body_size`, `proxy_read_timeout`, `limit_req` or Host preservation. Behind a proxy that rewrites `Host`, the admin's Origin-vs-Host fallback (`admin.mjs:76`, `partner.mjs:125,132`) refuses POSTs from browsers without `Sec-Fetch-Site`. |
| TRUST_PROXY | Pass (logic) / config item | Right-most-n parsing is correct (`server.mjs:61-68`; unit test), and the nginx line uses `$proxy_add_x_forwarded_for` with TRUST_PROXY=1. There is a one-time warning when XFF arrives with hops=0 (`server.mjs:259`). |
| Secrets | Partial | `DOWNLOAD_SECRET` is enforced in production. Session secrets only warn and fall back to the DB. SMTP credentials come from env. No secret is in the repo (grep). |
| Backups | Fail | A manual one-liner (`ADMIN.md:132-135`): no schedule, no encryption, no tested restore, and `uploads/` is copied separately. |
| Logging / monitoring | Partial | DB audit log is good. No access log, no shipping or alerting. `/healthz` exists. The process exits on a fatal error for supervisor restart (`server.mjs:403-404`). |
| Incident readiness | Fail | No incident runbook, no `security.txt` (and `/.well-known/` is blocked by `server.mjs:333`; live 404). No documented secret rotation beyond "rotation signs everyone out". No breach-notification owner. |
| Data at rest | Partial | POSIX 0600/0700 (SR-02 verified in code; the test is skipped on Windows). No DB encryption. The legacy `leads.jsonl` is retained indefinitely. |

---

## 2. Overall score

**78 / 100.** The application code is strong and the internal review's fixes hold up. Launch is gated by deployment and operations work: a real bot check, TLS/proxy configuration with secure-by-default cookies, admin MFA or network restriction, retention of the legacy PII file, logging and backups.

Verification of SECURITY-REVIEW.md: SR-01, 03, 04, 05, 06, 07, 08, 09 and 10 were confirmed in code at the cited lines (±7 lines) and by the passing tests. SR-02 was confirmed in code but cannot be tested on Windows. The open and accepted items (SR-11 to SR-20) are confirmed still open. Line drift: "forced password change … `admin.mjs:261`" is actually `:268`. Not covered by the review: the 416 response without headers, whole-file range reads, the download-gate bypass, the `leads.jsonl` retention gap, the incomplete nginx proxy config, the blocked `/.well-known/`, the missing VCS, and the `engines` mismatch.

## 3. Prioritised gaps

| # | Priority | Gap | Fix | Effort |
|---|---|---|---|---|
| 1 | **P0** | Bot verifier is a mock that always passes (`leads.mjs:11`); public forms can be flooded with stored PII-shaped junk | Wire Turnstile or reCAPTCHA Enterprise into `verify(token, ip)`. Refuse to start in production while `verifier.name === 'mock'` | M |
| 2 | **P0** | Secure transport is not enforced by the app: `Secure` cookies only with `NODE_ENV=production`; no HSTS from Node; nginx snippet leaves out `/admin`, `/partner`, body sizes and timeouts | Make cookies `Secure` by default (opt out only with an explicit `INSECURE_DEV_COOKIES=1`). Ship a complete proxy config: TLS 1.2+, 301 to https, HSTS, `proxy_pass` for `/api/ /admin /admin-assets/ /partner/ /healthz`, `proxy_set_header Host $host`, `client_max_body_size 51m` on `/admin/partner-resources` only and 1m elsewhere, `limit_req` on `/admin/login` and `/partner/login`. In production, refuse to start without `ADMIN_SESSION_SECRET`/`PARTNER_SESSION_SECRET` | M |
| 3 | P1 | No MFA for admins with lead PII (ASVS L2) | Microsoft SSO with conditional access/MFA. Interim: restrict `/admin` to VPN/IP allow-list at the proxy, plus TOTP for Admin role | M–L |
| 4 | P1 | `local-data/leads.jsonl` (wave-1 PII) is kept forever and bypasses retention | After a verified import, delete or move it to an encrypted archive with the same retention; include it in `runRetention` | S |
| 5 | P1 | No access log, central logging or alerting | Add a one-line JSON access log (no query strings, no bodies) and ship stdout to central logging. Alert on `[security]`, `[fatal]`, `account.locked`, `csrf.rejected`, 429 bursts and failed publishes | M |
| 6 | P1 | Backups are manual, unencrypted and untested | Run a nightly `VACUUM INTO` plus `uploads/` and `releases/`, encrypt it (age/GPG or an encrypted volume), keep it no longer than lead retention, and test a quarterly restore | M |
| 7 | P1 | No version control / CI for a site with an admin backend | Put the project under git with protected main, review and a CI job running `node --test` and `npm audit`; add an SBOM (CycloneDX) | S–M |
| 8 | P1 | Least privilege: Editors can export all leads, read the full audit log, and publish or roll back alone | Make CSV export Admin-only (or field-limited for Editors), redact the audit `diff` for Editors, and optionally require Admin approval to publish | S |
| 9 | P1 | Incident readiness: no runbook, no `security.txt`, `/.well-known/` blocked | Allow-list `/.well-known/security.txt` in `server.mjs:333` and publish it. Write a one-page runbook (contacts, secret rotation, session purge, partner disable, restore, GDPR breach clock) | S |
| 10 | P2 | Download "email gate" returns the signed URL to anyone | Email the link (with the alert mailer) instead of returning it, or treat the PDF as public and drop the gate | S–M |
| 11 | P2 | Video range requests read the whole file per request (`server.mjs:214`) | Stream with `createReadStream(file, { start, end })`, or let the proxy/CDN serve `/assets/media/` | S |
| 12 | P2 | 416 response has no security headers (`server.mjs:226`); 400 has no Content-Type | Use `send()`/`SECURITY_HEADERS` for both | S |
| 13 | P2 | Cookie prefixes | `__Secure-oco_admin`, `__Secure-oco_partner` (Path-scoped cookies cannot use `__Host-`) | S |
| 14 | P2 | No breached-password check; partners cannot change their password | Local top-10k deny-list; partner forced change at first sign-in | S–M |
| 15 | P2 | `engines` says Node ≥20 but `node:sqlite` needs ≥22.13 | `"engines": {"node": ">=24.11 <25"}` plus `.nvmrc`; check at start-up | S |
| 16 | P2 | No explicit server timeouts or connection cap; over-limit chunked bodies are drained up to 300 s | Set `server.headersTimeout=15s`, `requestTimeout=30s` (uploads route longer), and `maxConnections`; destroy the socket once over the limit instead of draining | S |
| 17 | P2 | CSP extras | Add `upgrade-insecure-requests` and `report-to`/`report-uri`; consider `require-trusted-types-for 'script'`, and `default-src 'none'` with explicit directives | S |
| 18 | P2 | Review/design pages reachable (`/__review/`, `/design-system/` → 200) | Make sure `build:prod` drops them; add a QA check that they 404 in production | S |
| 19 | P2 | EXIF in published case images (SR-16) | Strip metadata at upload, or re-encode during the build | S–M |
| 20 | P2 | Preview shares the admin origin and cookie path | Serve `/admin` and preview on a separate host name | M |

## 4. Already best-in-class

- **Zero runtime dependencies.** The SMTP client, multipart parser, templates and sessions all use Node built-ins only. The vendored GSAP is byte-verified against the npm registry. The supply-chain attack surface is close to nil.
- **Session design**: the cookie is id+HMAC and only SHA-256(id) is stored, so a database leak cannot replay sessions. Ids rotate at sign-in and password change, all other sessions are killed on change, and idle and absolute timeouts are enforced server side.
- **Layered CSRF**: `Sec-Fetch-Site`/`Origin` refusal before routing, `SameSite=Strict`, per-session tokens on every admin POST (including multipart, checked after parsing with temp files discarded), and double-submit tokens on both sign-in forms.
- **Partner isolation enforced in SQL**, with identical 404s for hidden, unassigned and missing resources, plus a full access log.
- **Upload handling**: streamed to disk with hashing, five independent limits, extension plus magic-byte detection, server-chosen MIME and names, files stored outside the web root, and downloads sent as `attachment` with `sandbox` CSP.
- **A strict CSP with no inline code at all** (`script-src 'self'; style-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), defined once and emitted identically for Node, Netlify `_headers` and nginx.
- **Privacy-aware lead pipeline**: query strings stripped from the source, alert emails without PII, consent versions recorded per lead, retention with legal hold, and per-IP plus site-wide alert ceilings.
- An internal security review with regression tests for each fix (`tests/security.test.mjs`), all passing on this run.
