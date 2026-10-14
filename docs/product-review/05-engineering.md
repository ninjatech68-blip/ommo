# 05 · Engineering review (Tech Lead)

Scope: code quality, performance, security, and DevOps readiness for `oco-future-site`. Review date: 7 Oct 2026.
Method: read every file in `src/`, `server/` and `tests/`. Statically crawled all 48 HTML pages in `dist/` (9,369 href/src/action references plus CSS `url()` references). Estimated unused CSS by matching selectors against dist HTML and JS strings. Sent GET-only probes to the running server on :4173. Ran `node --test tests/unit.test.mjs` (7/7 pass) and `tools/perf.mjs`. Nothing was modified apart from this file. The review did not build, POST or run `tests/qa.mjs`.

Legend: **P0** blocks a production launch · **P1** fix before launch · **P2** fix soon after launch, or hygiene · **[QW]** a safe quick win (small, local, low regression risk).

---

## What is already solid (verified)

- **Links:** 0 broken internal links or anchors across 48 pages (the build also fails on broken links, `src/build.mjs:203-230`). All 35 legacy redirect targets resolve, including `#workflow` anchors. All 43 sitemap URLs resolve.
- **CSP compliance:** no inline `<script>`, no inline `style=`/`<style>`, and no `on*=` handlers in any page. JSON-LD escapes `<` (`src/lib/html.mjs:28`). All 113 `<img>` tags have `width`, `height` and `alt`. No `target=_blank` without `noopener`.
- **Server hardening basics:** a fixed URL base (the Host header is ignored), traversal guard, dot-file and `_redirects`/`_headers` blocking, body limits with a clean 413, prototype-pollution-safe body parsing, HMAC-signed expiring downloads with `timingSafeEqual`, and HTML escaping in the inbox. Probes for `/..%2f`, `/%2e%2e/`, `/_headers`, `/_redirects.json` and `/private/...` all return 404.
- **Lead form defences:** a shared schema validates on both client and server. There is an allow-list of fields and options, a work-email rule, consent-version pinning, a honeypot, a time-trap that flags rather than drops, and a rate limit.
- **Production gate** (`src/build.mjs:197`) blocks placeholders and verify flags. `/design-system/` and `/__review/` are review-only (`src/build.mjs:116,183`), and robots is set to `Disallow: /` in review and preview builds.
- **Build mechanics:** fingerprinted CSS, JS and fonts. One security-header source emits `_headers` and the nginx snippet. Fonts use `font-display: swap` and are preloaded.

---

## P0: launch blockers

### P0-1 · No version control, CI or ignore rules
- **Evidence:** the project root is not a git repo, and there is no `.gitignore`, CI workflow, lint config or `.editorconfig`. `local-data/leads.jsonl` (lead PII, even if test data) sits next to source. Build outputs (`dist/`, `private/`, `.out-prodcheck.private/`), 20 MB of `qa-artifacts/`, a stray `undefined/` screenshot folder and 14 MB of `archive/` are all mixed in with source.
- **Fix:** initialise a repo in an approved Indegene org. Add a `.gitignore` covering `dist/`, `*.tmp/`, `.out-*`, `private/`, `local-data/`, `qa-artifacts/`, `undefined/` and `node_modules/`. Add a CI pipeline that runs `npm run test:unit`, then `npm run build`, then `npm run build:prod` (expected to fail until content is cleared), and publishes the build artifact. Protect the main branch.

### P0-2 · Local lead inbox (PII) can be exposed behind a same-host proxy
- **Evidence:** `server/server.mjs:28` enables `/__local/leads` by default unless `TRUST_PROXY=1` or `LOCAL_INBOX=0`. `isLocalDirect()` (`server/server.mjs:66`) only checks for a loopback socket with no `X-Forwarded-For`. An nginx on the same host that does `proxy_pass http://127.0.0.1:4173` without `proxy_set_header X-Forwarded-For` would publish every lead (names, emails, companies, messages) to the internet. Today the endpoint returns 200 on :4173.
- **Fix:** invert the default: `const INBOX = process.env.LOCAL_INBOX === '1' && process.env.NODE_ENV !== 'production';`. Log a startup warning whenever it is on.
- **[QW]** one line.

### P0-3 · CRM path is mock-only and loses leads when the CRM fails
- **Evidence:** `server/crm-adapter.mjs:48-51` implements only `mock`. `handleLead` awaits `adapter.createLead` inline (`server/leads.mjs:117`). In production, a CRM outage or timeout would throw, the server would return 500, and the lead is gone. No retry or dead-letter step exists. The bot verifier always passes (`server/leads.mjs:11`), and the email address is never verified, so the email gate gives no verification.
- **Fix:** persist first, deliver later. Write the validated record to a durable queue or table (for example SQS or Azure Queue, or a Postgres outbox), return 200, and let a worker call the CRM adapter (Salesforce, HubSpot or Marketo) with retries, backoff and a dead-letter queue plus an alert. Keep the existing `CrmAdapter` interface (`createLead`, `notify`). Add an idempotency key (`record.id`). Replace `mockVerifier` with Cloudflare Turnstile or reCAPTCHA Enterprise; the server side is already wired through `verify(token)`. Hold credentials in the platform secret store only.

### P0-4 · Hosting topology is undecided, and forms and gated downloads need a Node backend
- **Evidence:** the build emits Netlify `_headers`/`_redirects` and an nginx snippet. However, `/api/leads`, `/api/events` and `/api/download/*` (whose files live in `private/`, outside the web root) only exist in `server/server.mjs`. `_redirects` only gets an `/api/*` proxy when `BACKEND_URL` is set (`src/build.mjs:251-253`; it is currently unset). The nginx snippet has no `/api/` proxy at all.
- **Fix:** decide on one topology, then have the build emit config for only that host. Recommended: a static CDN (CloudFront, Azure Front Door or Netlify) for `dist/`, with `/api/*` routed to a small containerised Node service, or to serverless functions that reuse `server/leads.mjs` and `validateSubmission`. Add `location /api/ { proxy_pass ...; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; }` to the snippet if nginx is chosen.

---

## P1: fix before launch

### Security

| # | Finding | Location | Fix |
|---|---|---|---|
| P1-1 | **Spoofable client IP.** With `TRUST_PROXY=1` the server takes the *first* `X-Forwarded-For` entry, which the client controls, so the rate limit can be bypassed by rotating that header. | `server/server.mjs:63` | Take the right-most untrusted hop, `xff.split(',').at(-N)`, where N is the configured proxy count, or use the CDN's verified header (for example `CF-Connecting-IP` or `X-Azure-ClientIP`). |
| P1-2 | **No cross-site request check on POST endpoints.** Any site can post a URL-encoded form to `/api/leads` (a simple request, so no preflight) or beacon to `/api/events`. There is no session to steal, so this is CSRF-style spam and data poisoning rather than account takeover. | `server/server.mjs:123,139` | Reject when `Sec-Fetch-Site` is present and not `same-origin`/`none`, or when `Origin` is present and not in an allow-list (`site.baseUrl`). Keep the no-JS form path working, because same-origin posts send `Origin` too. **[QW]** about 6 lines. |
| P1-3 | **Rate limit is in memory and per instance. `/api/events` appends to disk without bound** (240 req/min/IP × 50 events). With IP rotation this can fill the disk. | `server/server.mjs:47-60,154` | In production, enforce rate limits at the CDN or WAF, and use Redis if limits must also hold in-app. Send events to the analytics vendor rather than disk, or rotate and cap the files. |
| P1-4 | **CSP must be planned for GTM, OneTrust and Turnstile.** Today's strict `script-src 'self'` will block them, and GTM Custom HTML tags inject inline script. No CSP reporting is configured. | `server/security-headers.mjs:5-16` | Choose an approach: a per-request nonce at the edge, or a GTM template-only policy (no Custom HTML) plus allow-listed hosts (`www.googletagmanager.com`, `cdn.cookielaw.org`, `challenges.cloudflare.com`, GA `connect-src` regions). Ship `Content-Security-Policy-Report-Only` with `report-to` first. |
| P1-5 | **Lead PII is stored in `localStorage` with no consent.** Progressive profiling saves email, name, company and role (`oco-profile`) indefinitely, even when analytics consent was refused. This conflicts with the banner's claim that "Nothing is collected unless you accept" on shared devices. | `src/assets/js/forms.js:140` | Store it only after an explicit "Remember me on this device" choice, or use `sessionStorage`. Add a TTL, and clear it from the cookie-settings control. Document it in the cookie policy. |
| P1-6 | **`uncaughtException` is swallowed,** so the process keeps running in an undefined state. There is also no SIGTERM graceful shutdown and no health endpoint. | `server/server.mjs:202-203` | Log, then `process.exit(1)` and let the supervisor restart the process. Add `process.on('SIGTERM', () => server.close(...))` and `GET /healthz` (no PII). Emit structured JSON logs. |

### Build and DevOps

| # | Finding | Location | Fix |
|---|---|---|---|
| P1-7 | **Non-atomic output swap.** `rmSync(dist)` runs before `renameSync(tmp, dist)`. On Windows, `rename` can throw EPERM while the running server holds handles, which leaves *no* `dist/`. Between the two steps the live server returns errors. The server also reads `_redirects.json` only once at start, so redirects go stale after a rebuild. | `src/build.mjs:272-273`, `server/server.mjs:37` | Rename `dist` to `dist.old`, rename `dist.tmp` to `dist`, then delete `dist.old`, with a retry loop. Reload redirects on SIGHUP, or when the file's mtime changes. |
| P1-8 | **Test coverage gaps.** Unit tests cover only escaping, validation, qualification, signing and content totals. No tests cover server routing (traversal, legacy redirects, 405/413/429, inbox gating), `parseBody`, event sanitisation, the production gate, the CSS minifier, or sitemap and robots output. `server.mjs` cannot be imported for tests because it calls `listen()` at module load. E2E coverage in `tests/qa.mjs` is good but destructive and Chrome-path-bound. | `tests/unit.test.mjs`, `server/server.mjs:116,205` | Export `createHandler()` and listen only when run as main. Add `node:test` cases using `http.request` against an ephemeral port. Add a build test that runs `OCO_OUT=test` and asserts on sitemap, robots, `_headers` and the absence of review artifacts in production. Run it in CI. |

### Analytics data layer

| # | Finding | Location | Fix |
|---|---|---|---|
| P1-9 | **The data layer isn't wired for GTM, Consent Mode or OneTrust.** Events go to `dataLayer` *only after* consent, and nothing is held for GTM to read. No Consent Mode v2 default is set and no CMP hook exists. The first-party banner would need replacing with OneTrust. | `src/assets/js/analytics.js:23-51` | Add a CMP adapter: push `['consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',wait_for_update:500}]` before GTM loads. Map OneTrust `OptanonWrapper` / `OneTrustGroupsUpdated` (group C0002) to `OCO.setConsent()`. Keep `OCO.track` as the single API. Don't load GTM until it is approved; the hook can ship inert. |
| P1-10 | **Query strings leak into analytics.** `referrer` (`document.referrer`) and `outbound_click.url` (`a.href`) include query strings, which may contain email or UTM PII, and go to `dataLayer` unstripped. The server strips them, but GTM would not. | `src/assets/js/analytics.js:59,74` | Strip `?` and `#` on the client before pushing. **[QW]** |

### CSS architecture (size, duplication, overrides)

- **Bundle:** one 149.4 KB CSS file (27.8 KB gzip, 23.2 KB brotli), render-blocking, served to every page.
- **Override chain:** 9 files concatenated in cascade order (`src/build.mjs:49`). `v3.css` ("overrides earlier layers", line 3) and `blueprint.css` then override `v3`. 119 selectors are defined in two or more files. Example: `.hero` background is midnight in `pages.css:2`, white in `v3.css:30`, and a dark gradient again in `blueprint.css:357`. `.phero` and `.band--navy` are each defined in up to 5 files. There are 19 `!important` declarations, including `blueprint.css:166,174,459`, which exist only to beat earlier layers.
- **Unused CSS (static estimate; selectors whose classes appear in neither dist HTML nor JS):** about **45 KB of 165 KB of rule text (27%)**.

  | File | Rules | Unused | % |
  |---|---|---|---|
  | pages-org.css | 198 | 98 | 49% |
  | pages.css | 164 | 72 | 44% |
  | pages-services.css | 264 | 88 | 33% |
  | v3.css | 196 | 65 | 33% |
  | blueprint.css | 400 | 126 | 32% |
  | components.css | 446 | 37 | 8% |
  | layout.css | 32 | 3 | 9% |
  | base.css, tokens.css | 46 | 0 | 0% |

  Examples of dead selectors: `.opbar*` and `.hero__media*` (`pages.css:3-4,24-33,174-185`), `.srail*` (`pages-services.css:99+`), `.org-glance`, `.org-banner` and `.mini-wf` (`pages-org.css:8,18,90`), `.sec-head` and `.cred` (`v3.css:21,45`), `.utility*` (`components.css:13-18`). The largest single block is `blueprint.css:201-315` (≈10.7 KB): the abandoned `ops`, `lens` and `mark` hero variants.
- **Fix (P1, staged):**
  1. **[QW]** Delete `blueprint.css:201-315` and the `.opbar`/`.hero__media` rules. These are tied to templates that are never rendered (see the dead-code table).
  2. Fold `v3.css` and `blueprint.css` decisions back into their owning files (tokens → base → components → per-page), so each selector has a single definition, and remove the `!important` declarations that only beat earlier layers.
  3. Wrap the files in `@layer tokens, base, layout, components, pages, overrides;` so precedence is explicit while consolidating.
  4. Optionally split per-page CSS: the home page needs a fraction of `pages-services`/`pages-org`.
  5. Gate with a visual-regression pass (`tools/shots.mjs` at 390 and 1440 px) before and after.

---

## P2: post-launch or hygiene

### Dead code and unused files

| Item | Evidence | Action |
|---|---|---|
| `src/templates/hero-lens.mjs`, `src/templates/hero-mark.mjs`, `src/lib/lens.mjs` | Not imported by any page or by `build.mjs`. Only `hero-lens.mjs` imports `lens.mjs`. | Delete. Copies already exist in `archive/hero-lens/`. **[QW]** |
| `src/assets/js/hero-lens.js` (27.6 KB WebGL engine) | Not in `jsOrder` (`src/build.mjs:52`) or the motion list (`:72`), so it is never shipped. | Delete. **[QW]** |
| `opsView()` | `src/templates/motion.mjs:12-26` is exported but never called. Its CSS is in `blueprint.css:201-237`. | Delete the function and its CSS. **[QW]** |
| `resetIds()` | `src/templates/components.mjs:12` is never called (see P2-Determinism). | Use it. |
| `tools/` one-offs | `lens-debug`, `lens-shots`, `loop-*`, `overflow`, `overflow2`, `overflow3`, `parent-shift`, `slot-size`, `findterm`. Most hard-code `C:/Program Files/Google/Chrome/...`. | Move to `archive/tools/`. Keep `perf`, `shots`, `contrast`, `og-image` and `image-specs`. Make the Chrome path an env var. |
| Stray output | `undefined/` (8 screenshots from a tool with an undefined output dir), `.out-prodcheck.private/`, and `dist/_redirects.json` published inside the web root. | Delete the first two. Write `_redirects.json` outside `dist/`, for example `private/`, and point the server at it. **[QW]** |
| `archive/` (14 MB of v1/v2 full source copies) | Duplicates history that git should hold. | Keep out of the repo after P0-1, or move to an archive branch. |

### Performance

| # | Finding | Location | Fix |
|---|---|---|---|
| P2-1 | **Local LCP is high for a text-only site** (`tools/perf.mjs`, localhost, cold cache): `/who-we-serve/pharmaceuticals/` 2.55 s, `/eventops/` 2.12 s, `/contact/` 2.04 s, `/what-we-do/campaign-operations/` 1.97 s, home 1.61 s. With no network latency, the likely causes are the 149 KB render-blocking CSS plus the font swap re-render. `/about/` reports `LCP 0ms`, and the tool's byte counter is unreliable (async body reads), so treat these as indicative only. | `tools/perf.mjs` | Profile with a DevTools trace. Reduce CSS (above). Consider critical CSS through an external `critical.css`, since inline styles are banned. Fix `perf.mjs` to use `performance.getEntriesByType('resource')` transfer sizes. Add RUM (`web-vitals` → `OCO.track`) after consent. |
| P2-2 | **Page chrome dominates HTML weight.** Home is 60.6 KB (10.6 KB gzip). Only 10.3 KB is `<main>`: 31.7 KB is before `<main>` (header and mega menus) and 18.6 KB after it (footer, a mobile drawer that repeats the nav, and the consent banner and download dialog). 68 inline icon SVGs add 16.8 KB, and `/how-we-work/` is 110 KB. | `src/templates/layout.mjs`, `components.mjs:51` | Use an external SVG sprite (`<svg><use href="/assets/icons.<hash>.svg#arrow">`, which is CSP-safe and cacheable). Generate the drawer from the same menu data with lighter markup. |
| P2-3 | **Motion libraries are heavy for one page.** GSAP 3.13 and ScrollTrigger total 116.6 KB raw (≈41.7 KB brotli), loaded on `/how-we-work/` only, for a single scrubbed animation. The licence still needs Legal sign-off (`src/assets/vendor/README.txt`). | `src/build.mjs:72`, `layout.mjs:51` | Keep it if Legal approves, otherwise rewrite with a CSS scroll-driven animation (`animation-timeline: view()`) and the existing static fallback. |
| P2-4 | **Fonts.** Two variable fonts (Outfit 32 KB, weights 100-900; Nunito Sans 50 KB, weights 400-800) are both preloaded on every page. There is no `unicode-range` and no metric-matched fallback, so the swap causes layout shift. | `src/assets/css/tokens.css:3-4`, `layout.mjs:47` | Subset to the weights actually used (Outfit 300 to 700; Nunito 700 to 800) and to Latin Basic plus punctuation (≈30 to 40% smaller). Add fallback faces using `size-adjust`/`ascent-override` (for example "Outfit Fallback" over Segoe UI/Arial). Keep both preloads only if both are used above the fold. |
| P2-5 | **Image pipeline not yet built.** Today's images are the logo (WebP), 7 partner logos (6 SVG, 1 PNG), a favicon PNG and a 154 KB `og-default.png`. 15 photo slots (`IMAGE_SLOTS`, `components.mjs:130`) are placeholders. There is no `srcset`/`<picture>`/AVIF, no apple-touch-icon, no SVG favicon and no manifest. | `src/build.mjs:80-86` | Before photos arrive, add a build step that emits AVIF and WebP at 480/960/1440 widths, with `srcset`/`sizes`, intrinsic `width`/`height`, `loading="lazy"` below the fold and `fetchpriority="high"` for any hero image. Recompress the OG image to under 80 KB and add `og:image:width/height/alt`. **[QW]** for the OG image and icons. |
| P2-6 | **Caching gaps.** `_headers` marks only `/assets/site.*` and fonts as immutable. The hashed `gsap.*.js`, `ScrollTrigger.*.js` and `explode.*.js` default to the host's short TTL. No HTML `Cache-Control` rule exists for static hosts. The nginx snippet has no `gzip`/`brotli`, no `error_page 404 /404.html` and no HTML `no-cache`. The Node server has no compression and no ETag or 304 support (acceptable only behind a CDN). | `src/build.mjs:258-269`, `server/server.mjs:101-109` | Emit a rule matching the fingerprint regex for all hashed assets (as nginx already does), plus `/*.html` → `Cache-Control: no-cache`. Add `gzip on; brotli on; error_page 404 /404.html; server_tokens off;` to the snippet. **[QW]** |

### Security headers

| # | Finding | Location | Fix |
|---|---|---|---|
| P2-7 | `Permissions-Policy` includes the deprecated `interest-cohort`, which causes a Chrome console warning. | `server/security-headers.mjs:230` | Replace it with `browsing-topics=()`. Also consider `fullscreen=(self)`. **[QW]** |
| P2-8 | HSTS has no `preload`, and there is no `upgrade-insecure-requests`. CORP `same-origin` will break assets if they ever move to a separate CDN hostname. | `server/security-headers.mjs:5-16,237` | Decide on preload with Indegene InfoSec (it applies to the whole of `indegene.com` when set at the apex). Add `upgrade-insecure-requests`. Revisit CORP if a CDN subdomain is used. |
| P2-9 | Lead fields are stored verbatim. If they are exported to CSV or Excel, a value starting with `= + - @` can trigger formula injection. | `server/leads.mjs:107` | Neutralise on export, or prefix such values with `'` in the CRM adapter. Strip control characters during validation. |
| P2-10 | No-JS submissions never send `fillMs`, so they are always flagged `review:` and never notified. Real no-JS leads therefore wait silently. | `server/leads.mjs:73-74,118` | Add a review-queue alert or daily digest, or have the server issue a signed form-render timestamp. |

### Build determinism and robustness

| # | Finding | Location | Fix |
|---|---|---|---|
| P2-11 | **Unstable IDs.** The `uid()` counter is global across all pages and never reset. For example, `/contact/` contains `id="vf-93"`. Adding one page or component changes IDs on every later page, which churns diffs and HTML caches. The footer year comes from the build clock. | `src/templates/components.mjs:6,12-13`, `src/build.mjs:120`, `layout.mjs:216` | Call `resetIds()` before each `layout()` call in the build loop. Take the copyright year from content, or use `SOURCE_DATE_EPOCH`. **[QW]** |
| P2-12 | **Fragile CSS minifier.** It is regex-based: it strips whitespace around `:` and `,` everywhere, including inside strings and before descendant pseudo-classes (`.a :hover` would become `.a:hover`). Nothing breaks today, but it is a latent risk. There are no source maps. | `src/build.mjs:51` | Add a check that fails the build on `" :"` descendant selectors, or adopt a vetted minifier as a dev dependency (for example `lightningcss`, which also handles `@layer` and nesting). |
| P2-13 | **Mega menu crashes without its panel.** If `aria-controls` doesn't match a panel, `panel.addEventListener` throws and kills all nav JS. `mouseleave` also closes a menu the user opened by click or keyboard. | `src/assets/js/nav.js:17-28` | Guard with `if (!panel) return;`. Track the open source and skip the hover-close when the menu was opened by click. **[QW]** |

### Accessibility of JS components (code level)

Generally good: native `<dialog>` with focus return (`ui.js:60-75`), WAI-ARIA tabs with roving tabindex and focusable panels (`ui.js:81-111`), Escape dismissal for tooltips (WCAG 1.4.13), a polite live region for filter counts, an error summary that receives focus, `aria-invalid`, and errors linked through `aria-describedby`.

Gaps:
- `.form__summary` has no accessible name (`src/templates/forms.mjs:15`). Add `role="group" aria-labelledby` pointing to the summary title. **[QW]**
- The consent banner is rendered after the footer (`src/templates/layout.mjs:63,223`), so keyboard and screen-reader users reach it last. Move it directly after the skip link, keeping the visual position through CSS.
- The success panel receives focus but has no heading or role. Add `role="status"`, or give it a focusable heading.

### SEO plumbing
- The sitemap is correct (43 indexable URLs; `/thanks/`, `/404`, `/partner-access/` and `/design-system/` excluded; no `lastmod` by design). The production robots file disallows `/api/` and `/thanks/` and references the sitemap. `/thanks/` is both noindex and disallowed. Crawlers never see its noindex, which is harmless.
- Confirm `site.baseUrl = https://oco.indegene.com` as the launch domain. The legacy redirects are path-only, so they only work if the old host's DNS points at the new host. Otherwise the 301s must be set on the old host.

---

## Production readiness checklist

| Area | Status | Needed |
|---|---|---|
| Source control and CI | ❌ | Repo, `.gitignore`, CI (unit tests, review build, production-gate build, artifact), branch protection (P0-1) |
| Hosting and CDN | ⚠️ | Pick one topology (P0-4). TLS, HTTP/2 or 3, brotli, the hashed-asset cache rules, 404 page, `/api/*` route to the backend |
| Backend runtime | ⚠️ | Container or functions; `NODE_ENV=production`; `DOWNLOAD_SECRET` from the secret store (already enforced, `server.mjs:29`); inbox off (P0-2); `/healthz`; graceful shutdown (P1-6) |
| CRM integration | ❌ | Durable queue, adapter for the chosen CRM, retries and dead-letter queue, idempotency, routing-owner mapping (`crm-adapter.mjs:40-46` placeholders) (P0-3) |
| Bot protection | ❌ | Turnstile or reCAPTCHA Enterprise in place of `mockVerifier`; WAF rate limits (P1-1, P1-3) |
| Consent and analytics | ⚠️ | OneTrust adapter, Consent Mode v2 defaults, GTM container (no Custom HTML), CSP update in Report-Only first (P1-4, P1-9) |
| Monitoring | ❌ | Uptime checks (`/`, `/healthz`, `/api/leads` 405), RUM web-vitals after consent, client error beacon (`window.onerror` → `OCO.track`), server JSON logs shipped to central logging, alerts on 5xx, 429 spikes, queue depth and DLQ |
| Data protection | ⚠️ | Lead retention policy, encryption at rest, DPIA, removal of `localStorage` PII without consent (P1-5), CSV-safe export (P2-9) |
| Legal and vendor | ⚠️ | GSAP licence acceptance; cookie policy covering `oco-consent` and `oco-profile` |
| Content gate | ⚠️ | `npm run build:prod` must pass (placeholders and verify flags at zero) |
| Security sign-off | ⚠️ | InfoSec review of headers (HSTS preload, CSP with third parties), pen test of `/api/*` |
| SEO cutover | ⚠️ | Domain confirmation, redirect location (old host vs new), Search Console, sitemap submission |

---

## Quick-win batch (safe, about half a day, no visual change except where noted)
1. Default the inbox to off in production (P0-2).
2. Add the Origin / `Sec-Fetch-Site` check on the POST endpoints (P1-2).
3. Strip query strings from `referrer` and `url` in `analytics.js` (P1-10).
4. Replace `interest-cohort` with `browsing-topics=()` (P2-7).
5. Add immutable cache rules for all hashed assets in `_headers`; add gzip and `error_page` to the nginx snippet (P2-6).
6. Call `resetIds()` per page (P2-11).
7. Delete dead modules: `hero-lens.mjs`, `hero-mark.mjs`, `lens.mjs`, `hero-lens.js`, `opsView`; remove the `undefined/` and `.out-prodcheck.private/` folders (Dead code).
8. Delete `blueprint.css:201-315` (ops, lens and mark heroes; ≈10.7 KB). Verify with `tools/shots.mjs`.
9. Add the null guard in `nav.js` and an accessible name for the error summary (P2-13, a11y).
10. Recompress `og-default.png` and add `og:image` dimensions (P2-5).
