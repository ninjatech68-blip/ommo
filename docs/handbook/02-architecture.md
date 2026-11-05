# 02 Architecture

What this covers: the components of the platform and how they connect, from the content source to the files a browser receives. It traces the build pipeline, the runtime request routing, the publish and rollback pipeline, and the path of a lead from form to database. It also covers the layout of the data folder and the reasons behind the main design choices. For what each capability does from a user's point of view, read [01-overview.md](01-overview.md). For a file-by-file map, read [04-codebase-tour.md](04-codebase-tour.md).

## Components and how they connect

```mermaid
flowchart LR
  subgraph Browser
    V[Visitor]
    E[Editor / Admin]
    P[Partner]
  end

  subgraph Server["Node server (server/server.mjs)"]
    R{{Request router<br/>createHandler}}
    ST[Static file server<br/>serveFile]
    API[Public API<br/>/api/leads /api/events /api/pow<br/>/api/download /api/unsubscribe /api/csp-report]
    ADM[Admin CMS<br/>server/admin.mjs]
    PRT[Partner portal<br/>server/partner.mjs]
    PUB[Publisher<br/>server/publish.mjs]
    BE[Shared backend<br/>server/backend.mjs]
    OBS[Observability<br/>server/log.mjs<br/>/healthz /readyz /metrics]
  end

  subgraph Build["Static-site generator"]
    B[src/build.mjs]
    T[src/templates/*.mjs]
    L[src/lib/*.mjs]
    A[src/assets/*]
  end

  subgraph Data["DATA_DIR"]
    DB[(ommo.db<br/>SQLite)]
    UP[uploads/]
    RL[releases/]
    EV[events.jsonl]
  end

  SEED[content/*.json<br/>first-run seed]
  SITE[dist/ or SITE_DIR<br/>live site]
  PRIV[private/ or SITE_DIR.private<br/>gated downloads, build-info.json]
  SMTP[(SMTP relay)]

  V & E & P --> OBS --> R
  R --> ST --> SITE
  R --> API
  R --> ADM
  R --> PRT
  API --> BE
  ADM --> BE
  PRT --> BE
  BE --> DB
  BE --> SMTP
  API --> EV
  API --> PRIV
  ADM --> PUB
  PUB -- spawns --> B
  B --> T & L & A
  B -- reads published content --> DB
  B -- or --> SEED
  B --> SITE & PRIV
  PUB --> RL
  PRT --> UP
  ADM --> UP
  SEED -- imported once --> DB
```

The server is one Node process. [server/server.mjs](../../server/server.mjs) builds a request handler with `createHandler(opts)`. It creates the heavier parts lazily, on first use:

- `getBackend()` calls `createBackend` in [server/backend.mjs](../../server/backend.mjs). This opens **one** database connection (`openDb` in [server/db.mjs](../../server/db.mjs)), the lead store, the mailer and the daily retention job. The lead endpoint, the admin and the partner portal all share it.
- `getAdmin()` calls `createAdmin` in [server/admin.mjs](../../server/admin.mjs), which creates the publisher (`createPublisher` in [server/publish.mjs](../../server/publish.mjs)).
- `getPartner()` calls `createPartnerPortal` in [server/partner.mjs](../../server/partner.mjs).

When it runs as a program, `server.mjs` opens the backend at start-up. On first run, `openDb` imports every `content/*.json` file into `content_docs`, it imports any legacy `leads.jsonl`, and it runs retention once. It then wraps the handler in `createObservability(...).wrap`, which adds the access log, counters and the `/healthz`, `/readyz` and `/metrics` endpoints.

## Build pipeline

The build is [src/build.mjs](../../src/build.mjs). It runs as `npm run build` (review mode), as `npm run build:prod` (production), or as a child process started by an admin publish.

```mermaid
flowchart TD
  S0[assertRuntime: Node 24 check] --> S1{Live output?}
  S1 -- yes --> LK[Take DATA_DIR/publish.lock<br/>exit 5 if held]
  S1 -- no --> CS
  LK --> CS[resolveContentSource<br/>CONTENT_DIR, else published DB docs, else content/]
  CS --> LC[loadContent: read JSON,<br/>check cross-references]
  LC --> FS[Check: every service and offering<br/>is a form topic]
  FS --> AS[Assets: concat + minify CSS,<br/>bundle JS, hash fonts, images, media,<br/>copy uploaded case images]
  AS --> PG[Render every page:<br/>layout + template functions]
  PG --> DL[Downloads: generate PDFs<br/>open -> downloads/, email-gated -> private/]
  DL --> CSR[Content status: placeholders<br/>and verify flags -> reports/CONTENT-STATUS.md]
  CSR --> G1{Production and<br/>unresolved items?}
  G1 -- yes --> X2[exit 2, output unchanged]
  G1 -- no --> LCK[Link check: internal links,<br/>anchors, redirect targets]
  LCK --> G2{Broken?}
  G2 -- yes --> X3[exit 3, output unchanged]
  G2 -- no --> WR[Write HTML, sitemap.xml, robots.txt,<br/>_redirects, _redirects.json, _headers]
  WR --> CMP[Pre-compress text files<br/>Brotli + gzip, cached by hash]
  CMP --> SW[Swap the .tmp folder into place]
  SW --> BI[Write build-info.json to the private folder]
```

### 1. Content source

`resolveContentSource` in [src/lib/content-source.mjs](../../src/lib/content-source.mjs) decides where content comes from. It checks these in order:

| Condition | Content read from |
|---|---|
| `CONTENT_DIR` is set | that folder (the admin publish exports drafts there) |
| `CONTENT_SOURCE=files` (or the `--content=files` flag) | `content/*.json` |
| `DATA_DIR/ommo.db` exists and has content | the **published** documents in the database, written to a temporary folder (hidden cases removed) |
| otherwise | `content/*.json` (the seed) |
| `CONTENT_SOURCE=db` and no database | the build fails |

So a hand-run build never overwrites admin edits: it renders what the admin last published. A content file added to the code after the database was created is still read from `content/`. The database is opened read-only, without migrations.

`loadContent` in [src/lib/content.mjs](../../src/lib/content.mjs) reads each document and checks every cross-reference. A broken reference fails the build loudly.

### 2. Templates

Each page is a function call such as `S.servicePage(c, x)`. It returns a `body` plus metadata (title, description, `noindex`, `motion`). `layout()` in [src/templates/layout.mjs](../../src/templates/layout.mjs) wraps every page in the shared head, header, menus, footer and structured data. All markup goes through the `html` tagged template in [src/lib/html.mjs](../../src/lib/html.mjs), which escapes every interpolated value unless it is explicitly marked safe.

Mode switches in [src/templates/components.mjs](../../src/templates/components.mjs) (`setMode`, `setPreview`) control two kinds of marker:

- **Placeholders** (`ph()`, content that does not exist yet)
- **Verification flags** (`verify()`, real content that needs confirmation)

A review build shows both and adds the `/__review/` status page. A production build hides them, but fails if any remain, unless `--allow-placeholders` (`npm run build:prod-preview`) is passed for a preview.

### 3. Assets and hashing

Every static asset gets a content hash in its file name: the first 10 hex characters of its SHA-256 (`hash()` in `build.mjs`). This lets browsers cache it for a year.

| Asset | Source | Output |
|---|---|---|
| CSS | the files in `cssOrder` from `src/assets/css/`, joined and minified | `assets/site.<hash>.css` |
| JS | `core.js`, `analytics.js`, `nav.js`, `ui.js`, `filter.js`, `forms.js`, wrapped in one IIFE (an immediately invoked function, so nothing leaks into the global scope). The build fails on a syntax error. | `assets/site.<hash>.js` |
| Fonts | `src/assets/fonts/*.woff2` | `assets/fonts/<name>.<hash>.woff2`, substituted into the CSS placeholders `__FONT_OUTFIT__` and `__FONT_NUNITO__` |
| Images | `src/assets/img/` and `img/partners/` | copied under the original name **and** as `name.<hash>.ext`. Rendered pages are rewritten to the hashed URL (`fingerprint()`). |
| Media | hero videos and poster in `src/assets/media/` | `assets/media/<name>.<hash>.<ext>` |
| Motion scripts | `vendor/gsap.min.js`, `vendor/ScrollTrigger.min.js`, `js/explode.js` | hashed files, listed in a `<meta name="ommo-motion">` tag on pages with `motion: true`. No page loads them through a static `<script>` tag. The header of `explode.js` says no page sets `motion: true` since 15 Oct 2026, so these files are copied but not loaded. |
| Uploaded case images | `MEDIA_DIR` (default `DATA_DIR/uploads/media`) | `assets/uploads/<id>.<hash>.<ext>`. A missing image or missing alt text fails a production build. |

### 4. Compression

Every text file (`html`, `css`, `js`, `svg`, `xml`, `txt`, `json`, `webmanifest`) of 1 KB or more gets a `.br` (Brotli) and a `.gz` (gzip) copy next to it. Brotli quality is 11 for files under `assets/` and 9 for HTML and other per-build files. Results are cached by content hash in `OMMO_CACHE_DIR`, else `DATA_DIR/cache/compress` when `DATA_DIR` is set, else `.cache/compress`. An unchanged file is therefore never compressed twice. Cache entries unused for 30 days are pruned. The Node server and nginx (`brotli_static`, `gzip_static`) serve these copies directly.

### 5. Host files: `_headers` and `_redirects`

The build writes host configuration for static hosts, so every host matches the Node server:

- **`_redirects`**: one `from to 301` line per entry in [content/redirects.json](../../content/redirects.json), plus one per case study's old `sourceFile`. When `BACKEND_URL` is set, it also gets an `/api/*` proxy rule.
- **`_redirects.json`**: the same map as JSON. The Node server reads this file and re-reads it at most every 2 seconds after a rebuild (`currentRedirects`).
- **`_headers`**: the security headers from [server/security-headers.mjs](../../server/security-headers.mjs) (with the HTTPS-only headers added), plus `Cache-Control: public, max-age=31536000, immutable` for hashed assets.
- **`sitemap.xml`** (indexable pages only, with `<lastmod>` from content publish dates, see [src/lib/seo.mjs](../../src/lib/seo.mjs)) and **`robots.txt`**. Review and preview builds disallow all crawling.
- **`reports/nginx-site.conf`**, generated by [src/lib/nginx-conf.mjs](../../src/lib/nginx-conf.mjs). [deploy/nginx.conf](../../deploy/nginx.conf) is the reviewed reference copy.

### 6. Atomic swap

The build writes into `<out>.tmp/`. Only after every check passes does it rename the old output aside (`<out>.old-<pid>`), rename the new one into place, and delete the old one. On Windows, a running server can briefly lock files, so each rename is retried. If the swap fails, the previous build is put back and the build exits with code 4. The build ID (a hash of every output file) goes to `build-info.json` in the private folder, which `/readyz` reports.

### Output folders and exit codes

| Variable / flag | Output |
|---|---|
| (default) | `dist/` and `private/` |
| `OMMO_OUT=name` | `.out-name/` and `.out-name.private/` (isolated, for parallel work and tests) |
| `OMMO_OUT_DIR=/abs/path` | that folder and `<path>.private` (used by the publisher) |

| Exit code | Meaning |
|---|---|
| 1 | wrong Node version, JS syntax error, or (production) a case image problem |
| 2 | production build blocked by placeholders or verification flags |
| 3 | broken internal links, anchors or redirect targets (`OMMO_LINKS_WARN` downgrades this to a warning) |
| 4 | the new build could not be swapped into place |
| 5 | the live-site lock is held by another build or publish |

## Runtime: how the server routes a request

`createHandler` in [server/server.mjs](../../server/server.mjs) checks routes in this order. The first match wins.

```mermaid
flowchart TD
  IN[Request] --> O{/healthz /readyz /metrics?}
  O -- yes --> OBS[server/log.mjs answers]
  O -- no --> W{/.well-known/security.txt,<br/>/api/pow, /api/csp-report?}
  W -- yes --> WH[answered inline]
  W -- no --> AD{/admin, /admin/*, /admin-assets/*}
  AD -- yes --> ADM[getAdmin]
  AD -- no --> PV{/preview/*}
  PV -- yes --> PRE[admin.preview: token-scoped, sandboxed]
  PV -- no --> PT{/partner, /partner/*}
  PT -- yes --> PRT[getPartner]
  PT -- no --> API{/api/leads, /api/events,<br/>/api/unsubscribe, /api/download/:id}
  API -- yes --> APIH[handlers]
  API -- no --> A404{other /api/*}
  A404 -- yes --> J404[JSON 404]
  A404 -- no --> RD{Redirect map match?}
  RD -- yes --> R301[301 with query kept]
  RD -- no --> STA[Static file from SITE_DIR]
```

**Before routing.** `decorateResponse` in [server/transport.mjs](../../server/transport.mjs) adds HSTS and `upgrade-insecure-requests` on HTTPS. The URL is parsed against a fixed base, because the `Host` header is controlled by the client. The client IP is read with `clientIp`, which honors `TRUST_PROXY` (the number of trusted proxies) and never trusts the left-most `X-Forwarded-For` entry.

**Static serving** (`serveFile`):

- Unsafe paths get a 404: backslashes, null bytes, `//`, dot-segments, `_redirects*`, `_headers`, `_private`.
- `/path/index.html` gets a 301 to `/path/`, and upper-case page URLs get a 301 to lower case.
- Responses carry a weak `ETag` and answer `304 Not Modified` when it matches.
- Hashed files under `assets/` get `immutable` caching for a year, HTML gets `no-cache`, and everything else gets one hour.
- Text files are served from the `.br` or `.gz` copy when the browser accepts it.
- Video is streamed with byte ranges (`206`), because Safari will not play without them.
- In production, `/__review/` and `/design-system/` always return 404.

**The public API**:

| Route | Method | Purpose | Limits |
|---|---|---|---|
| `/api/pow` | GET | issue a proof-of-work challenge (`?for=lead` or `partner`) | 60 per IP per 10 min |
| `/api/leads` | POST | submit a form | 8 per IP per 10 min (`LEADS_RATE_MAX`), 32 KB body, cross-site check |
| `/api/events` | POST | consented analytics events | 240 per IP per min, 64 KB body, stops at `EVENTS_MAX_MB` |
| `/api/download/:id` | GET | email-gated PDF with a valid `exp` and `sig` | HMAC with `DOWNLOAD_SECRET` |
| `/api/unsubscribe` | GET/POST | marketing unsubscribe with a signed token | 30 per IP per 10 min |
| `/api/csp-report` | POST | CSP violation reports, logged without personal data | 20 per IP per min, 600 per hour site-wide, 8 KB |

POSTs to `/api/leads` and `/api/events` are refused with 403 when `Sec-Fetch-Site` or `Origin` shows a cross-site request (`crossSiteBlocked`). The allowed origins are `site.baseUrl`, the server's own loopback origins and `ALLOWED_ORIGINS`. Rate limits are kept in memory, as a sliding window per IP and bucket. [09-http-api-reference.md](09-http-api-reference.md) has the full reference.

**Admin and partner.** Both are mounted inside the same process but are kept apart:

- **Separate cookies.** The admin uses `ommo_admin` with `Path=/admin` ([server/auth.mjs](../../server/auth.mjs)). The partner portal uses `ommo_partner` with `Path=/partner`.
- **Separate session tables.** `sessions` for the admin and `partner_sessions` for partners.
- **Separate secrets.** `ADMIN_SESSION_SECRET` and `PARTNER_SESSION_SECRET`.
- **Shared HTTP helpers** in [server/admin-http.mjs](../../server/admin-http.mjs): stricter headers (`ADMIN_HEADERS`, `ADMIN_CSP`), cookie parsing and form parsing.

The admin dispatches its sections through `sectionRoutes` in this order: `leadRoutes`, `partnerAdminRoutes`, `contentRoutes`, `mediaRoutes`. It then handles cases, featured cases, publish and audit itself.

Draft previews never run with the admin's credentials. `/admin/preview/<path>` redirects to `/preview/<token>/<path>`. That URL is outside the admin cookie path, is authorized by a short-lived token bound to the session, and is served with CSP `sandbox`, so the page runs in an opaque origin. [10-security.md](10-security.md) covers this in depth.

## Publish pipeline

The publisher is created per admin process by `createPublisher({ repo, dataDir, liveDir, livePrivateDir, buildArgs })` in [server/publish.mjs](../../server/publish.mjs). `buildArgs` comes from `PUBLISH_BUILD_ARGS`, else `--production` in production, else none.

```mermaid
sequenceDiagram
  actor U as Editor / Admin
  participant A as /admin/publish
  participant P as publisher
  participant DB as ommo.db
  participant B as src/build.mjs (child)
  participant FS as DATA_DIR + live folder

  U->>A: POST /admin/publish (note)
  A->>P: publish({ userId, note })
  P->>FS: acquireLock(publish.lock), else "already running"
  P->>DB: docsOf(repo, 'draft')
  P->>P: checkDocs: invalid cases, hidden cases still referenced, stale figure references
  alt problems
    P-->>A: { ok: false, issues }
  end
  P->>FS: ensureBaseline (first publish only: copy the live site to releases/baseline-<ts>)
  P->>DB: publish_history row (status 'building')
  P->>FS: exportDocs -> work/publish-<id>/*.json
  P->>B: spawn with CONTENT_DIR, OMMO_OUT_DIR=releases/r0000N/site, MEDIA_DIR
  B-->>P: exit code + output (5 min timeout)
  alt build failed
    P->>DB: status 'failed', audit publish.failed
    P-->>A: "The build failed, so nothing went live."
  end
  P->>FS: save docs.json in the release
  P->>FS: swapIn(release site -> live dir), swapIn(site.private -> live private)
  P->>DB: tx: setPublished for every doc, mark older rows superseded, this row 'live'
  P->>DB: audit 'publish' { changed, ms }
  P->>FS: prune: keep the last 5 releases
  P-->>A: { ok: true }
  A-->>U: 303 /admin/publish?flash=published
```

The steps the Publish page shows as progress are `STEPS.publish`: check the drafts, export the drafts, build the site, put the new build live. `admin.js` polls `GET /admin/publish/status` to show them.

### Draft and published

Each content document is one row in `content_docs`, with two JSON columns: `draft_json` and `published_json`. Every admin save writes only `draft_json` (`content.saveDraft`). `content.pending()` lists the documents whose draft differs from what is live. Publishing copies the exported drafts into `published_json` in one transaction, after the swap succeeds. So the database only says "published" for content that is actually live.

### Release layout

Each publish is kept as a release in `DATA_DIR/releases/r<id, 5 digits>/`:

```
releases/r00012/
  site/          the built site (what was swapped live)
  site.private/  gated downloads and build-info.json
  docs.json      the content documents that were published
```

### Swap

`swapIn(from, live)` copies the release folder to `<live>.admin-in-<stamp>`. It renames the live folder to `<live>.admin-old-<stamp>`, renames the incoming copy into place, then deletes the old folder. If the second rename fails, the old folder is put back. The live folder is never deleted before its replacement is in place.

### Rollback

`rollback({ userId, id })` takes the same lock. It swaps the chosen release's `site/` and `site.private/` back into place, then in one transaction:

- sets every document's published content to the release's `docs.json`
- also sets the draft for documents that have no pending edits; documents **with** pending edits keep their drafts
- keeps case studies created after that release, but hidden (`unpublished`, or `archived` if they were archived), so a rollback never deletes work
- adds a new `publish_history` row of kind `rollback`

Only releases whose folder is still kept (the last `KEEP_RELEASES = 5`) can be restored.

### Preview build and the lock

`preview({ userId })` exports the drafts to `work/preview-content/` and builds them in review mode (verify flags visible) into `DATA_DIR/preview/site`. It does not take the live-site file lock, because it does not change the live site. It is still limited to one build at a time per process (`busy`).

The **live-site lock** is `DATA_DIR/publish.lock`, holding `{ pid, host, what, at }`. It is taken by an admin publish, a rollback, and a hand-run `src/build.mjs` into the live output (`acquireLock`). A lock is stale, and taken over, when its process is gone on the same host or when it is older than 15 minutes (`LOCK_STALE_MS`).

## Lead data flow

```mermaid
sequenceDiagram
  actor V as Visitor
  participant F as forms.js
  participant S as server.mjs /api/leads
  participant L as leads.mjs handleLead
  participant LS as lead-store.mjs
  participant DB as ommo.db
  participant M as mailer.mjs (SMTP)

  F->>S: GET /api/pow?for=lead
  S-->>F: { challenge, difficulty, expiresAt }
  F->>F: find nonce (about 65k SHA-256 hashes at 16 bits)
  V->>F: submit
  F->>S: POST /api/leads (pow, fillMs, privacyVersion, fields)
  S->>S: cross-site check, rate limit, 32 KB body cap, parseBody
  S->>L: handleLead(input, ctx)
  L->>L: honeypot, time trap, verifier.verify (pow)
  L->>L: validateSubmission (form-schema.mjs), consent version check
  L->>L: screenSubmission (adverse event / health data)
  L->>L: qualify (score, grade), route, nurture
  L->>LS: adapter.createLead(record)
  LS->>DB: tx: leads.insert + consent_ledger rows
  alt not a spam suspect, or flagged sensitive
    L->>LS: adapter.notify(record) (background, alert ceiling 60/h)
    LS->>M: send alert to lead_alert_to (or pv_review_to if sensitive)
    LS->>DB: outbox row: sent / failed / not_configured / no_recipient
  end
  opt download form
    L->>LS: sendDownloadLink (ceiling 120/h)
    LS->>M: signed 72 h link to the visitor's address
    LS->>DB: outbox row (kind download_link)
  end
  L-->>S: { status, body }
  S-->>V: JSON, or 303 to /thanks/ for a no-JS post
```

Points to know:

- **The record.** `handleLead` builds a record with `id`, a human reference such as `IND-261105-1A2B3C`, `formType`, `route`, `score`, `grade`, the cleaned `data`, `consent` (privacy and marketing, each with version and time), `source` (page path and UTM parameters only, never other query values) and `spam`. `leads.insert` stores it with the email, company and name in their own columns for search, and the rest as JSON.
- **Review queues.** A spam suspect gets the route `review:<route>` and no alert. A possible adverse event gets `review:pv:<route>` and an alert to the safety review address (`pv_review_to`, else `lead_alert_to`).
- **Alerts never block the visitor.** `notify` and `sendDownloadLink` run in the background. If SMTP is not configured (`SMTP_HOST` and a valid `SMTP_FROM`), the alert is still written to the outbox with status `not_configured`. The admin's Settings page shows the outbox.
- **The outbox is a record, not a retry queue.** Nothing in the code resends a failed row.
- **The CRM boundary** is `getAdapter` in [server/crm-adapter.mjs](../../server/crm-adapter.mjs). `CRM_ADAPTER` is `db` by default (`mock` is an alias). `jsonl` selects the legacy file store, which appends to `DATA_DIR/leads.jsonl`.

## Data storage layout of DATA_DIR

`DATA_DIR` defaults to `local-data/` in the repository. The Docker setup uses `/data`. It holds personal data, so it is created owner-only (`0700`) and the database files are `0600` on POSIX systems (`privateDir`, `privateFile` in [server/db.mjs](../../server/db.mjs)).

```
DATA_DIR/
  ommo.db, ommo.db-wal, ommo.db-shm   SQLite database (WAL mode)
  publish.lock                         live-site lock, present only while a build or publish runs
  events.jsonl                         consented analytics events (capped by EVENTS_MAX_MB, retention 396 days)
  uploads/
    media/<24-hex id>.<png|jpg|webp>   case study images (metadata stripped)
    partner/<random name>              partner resource files
    tmp/                               upload temp files, cleared at start-up
  releases/
    baseline-<ms>/                     the site as it was before the first admin publish
    r<00000>/{site, site.private, docs.json}   the last 5 published releases
  work/                                temporary export folders for publish and preview
  preview/site/                        the latest preview build of the drafts
  backups/                             archived legacy lead files (*.jsonl.bak) and, by default,
                                       backup folders ommo-backup-<UTC stamp>/
  cache/compress/                      Brotli/gzip cache (when the build runs with DATA_DIR set)
  site/, site.private/                 the live site in the container setup (SITE_DIR=../data/site)
  .image-build                         container only: build id of the image that last seeded site/
  leads.jsonl                          legacy only: imported once at start-up, then moved to backups/
```

The server writes `events.jsonl` directly. Leads go to the database unless `CRM_ADAPTER=jsonl`.

### Database tables

The schema is a list of append-only migrations in `MIGRATIONS` in [server/db.mjs](../../server/db.mjs). The `migrations` table records which have run.

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o{ audit_log : writes
  users ||--o{ publish_history : runs
  partners ||--o{ partner_sessions : has
  partners ||--o{ partner_resource_access : "is assigned"
  partner_resources ||--o{ partner_resource_access : "is assigned to"
  partners ||--o{ partner_access_log : "is logged"
  content_docs {
    text key PK
    text draft_json
    text published_json
    int version
  }
  leads {
    text id PK
    text reference UK
    text route
    text status
    int sensitive
    int legal_hold
  }
  outbox {
    int id PK
    text kind
    text status
  }
  consent_ledger {
    text email_hash
    text consent_type
    text action
  }
  dsar_requests {
    text reference UK
    text type
    text status
  }
  erasure_tombstones {
    text email_hash PK
  }
  media {
    text id PK
    text sha256
  }
  settings {
    text key PK
    text value
  }
```

| Migration | Tables |
|---|---|
| 1 initial schema | `users`, `sessions`, `audit_log`, `content_docs`, `publish_history`, `settings` |
| 2 leads, outbox, partner portal, media | `leads`, `outbox`, `partners`, `partner_sessions`, `partner_resources`, `partner_resource_access`, `partner_access_log`, `media` |
| 3 privacy | `leads.sensitive`, `leads.screen_json`, `consent_ledger`, `dsar_requests`, `erasure_tombstones` |

The `settings` table also holds generated fallback secrets for development (for example `session_secret`), each admin's two-step data (`mfa:user:<id>`, encrypted), retention periods, the alert addresses and the preview metadata. [05-content-model-and-data.md](05-content-model-and-data.md) documents the content documents in detail.

An older install may have its database under the pre-rename name `oco.db`. `resolveDbFile` in [src/lib/db-file.mjs](../../src/lib/db-file.mjs) moves it (and its `-wal` and `-shm` files) to `ommo.db` the first time it is opened.

## Key design choices and why

| Choice | What it means | Why (from the code) |
|---|---|---|
| **Zero runtime dependencies** | The site, server, SMTP client, multipart parser, PDF writer, QR encoder, TOTP and tar-based backup are all written on Node built-ins. The only packages are dev dependencies for tests: `axe-core` and `playwright-core` ([package.json](../../package.json)). | Nothing third-party ships to production, so there is no supply-chain exposure at runtime and nothing to keep patched. Real CRM or breach-check services were ruled out by the owner ([server/password-policy.mjs](../../server/password-policy.mjs), [server/crm-adapter.mjs](../../server/crm-adapter.mjs)). [scripts/sbom.mjs](../../scripts/sbom.mjs) lists what remains (the dev packages and the vendored GSAP files). |
| **Strict CSP** | `script-src 'self'`, `style-src 'self'`, no `'unsafe-inline'`, `frame-ancestors 'none'`, and a report-only Trusted Types policy ([server/security-headers.mjs](../../server/security-headers.mjs)) | The templates render no inline scripts or styles, and the admin views follow the same rule ([server/admin-views.mjs](../../server/admin-views.mjs)), so a script injected into content cannot run. One definition feeds the Node server, `_headers` and the nginx config, so every host sends the same headers. |
| **SQLite (`node:sqlite`)** | One file, WAL mode, `secure_delete`, one module ([server/db.mjs](../../server/db.mjs)) owning every SQL statement | Built into Node 24, so no database server and no driver. Backups are a consistent `VACUUM INTO` copy taken while the server runs ([server/backup.mjs](../../server/backup.mjs)). The repository API is meant to let the store "move from SQLite ... to PostgreSQL later by re-implementing this repository API". The cost is a single process: there must be exactly one replica ([docker-compose.yml](../../docker-compose.yml)). |
| **Static-first** | Every public page is pre-rendered HTML. The server only adds forms, analytics, downloads, admin and partner. | Pages are fast and cacheable, and work without JavaScript. They can be served by nginx or any static host (`_headers`, `_redirects`). The admin cannot break the live site: a publish is a full build that is swapped in only when it passes every check, and each release is kept for rollback. |
| **Database as the source of truth, files as seed** | `content/*.json` is imported once. After that, edits live in `content_docs`. | Editors work in the admin with drafts, previews and an audit trail. A developer's hand-run build reads the published database content, so it cannot overwrite their work ([src/lib/content-source.mjs](../../src/lib/content-source.mjs)). |
| **One shared form schema** | [src/lib/form-schema.mjs](../../src/lib/form-schema.mjs) drives both the rendered HTML constraints and the server validation | Client and server rules cannot drift apart. The file's header says this was "an issue found in the source site". |
| **Privacy by construction** | Alerts without personal data, hashed consent ledger, retention per store, truncated IPs in logs | Lowers the impact of a leaked inbox or log. See [11-privacy-and-compliance.md](11-privacy-and-compliance.md). |
