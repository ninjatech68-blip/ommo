# 04 Codebase tour

What this covers: a map of the repository. It lists every top-level folder, and every file in `src/`, `src/lib/`, `src/templates/`, `server/`, `scripts/`, `tests/` and `tools/`, with `src/assets/` summarized. Each entry says what the file does and when you would touch it. A "Where do I change X" table at the end points you to the right file for common tasks. For how the pieces work together, read [02-architecture.md](02-architecture.md).

## Top-level folders and files

| Path | What it is | In git? | When you touch it |
|---|---|---|---|
| `src/` | The static-site generator: build script, libraries, templates, assets | yes | Changing pages, styles, scripts or the build |
| `server/` | The Node HTTP server, admin CMS, partner portal, database layer, CLIs | yes | Changing runtime behavior, the API, admin screens |
| `content/` | The content seed: one JSON document per topic (`site.json`, `services.json`, `case-studies.json`...). Imported into the database on first run. | yes | Changing seed content, or adding a new content document. On a running install, edit content in the admin instead. |
| `content/_source/` | `case-studies.raw.json`, raw case narratives pulled from the source site by [tools/extract-source.mjs](../../tools/extract-source.mjs) | yes | Rarely; it is reference material |
| `tests/` | Unit, security, privacy and end-to-end tests | yes | Whenever you change behavior. See [12-testing-and-ci.md](12-testing-and-ci.md). |
| `scripts/` | CI, container start-up, load test, restore drill, SBOM, one-off migrations, git hooks | yes | Changing CI or deployment steps |
| `tools/` | One-off developer and design-review utilities (screenshots, audits, image rendering) | yes | Design or QA reviews; never needed to run the site |
| `deploy/` | `nginx.conf`, the reviewed reference nginx configuration | yes | Changing the reverse-proxy set-up. See [13-deployment-and-operations.md](13-deployment-and-operations.md). |
| `docs/` | Hand-written documentation: this handbook (`docs/handbook/`), the backend runbook and privacy records (`docs/backend/`), and audit, design and review notes | yes | Writing docs. Builds never write into `docs/`. |
| `dist/` | The live built site (default output of `npm run build`) | no | Never by hand; rebuild instead |
| `private/` | Files gated outside the web root: `downloads/` (email-gated PDFs) and `build-info.json` | no | Never by hand; written by the build |
| `reports/` | Generated reports: `CONTENT-STATUS.md`, `nginx-site.conf`, `QA-REPORT.md`, `loadtest.json`, `sbom.json` | no | Read them; they are rewritten by builds and scripts |
| `local-data/` | The default `DATA_DIR`: database, uploads, releases. Holds real personal data. | no | Never open or commit it. Use the admin or the CLI. |
| `.cache/` | Content-hash cache of Brotli and gzip copies (`.cache/compress`) | no | Safe to delete; it is rebuilt |
| `.out-*/`, `.out-*.private/` | Isolated build outputs (`OMMO_OUT=name`), used by tests and parallel work | no | Safe to delete |
| `review-netlify/`, `review-netlify.private/` | Output of the `--netlify-review` static review build (see [14-configuration-reference.md](14-configuration-reference.md) §10) | no | Never by hand |
| `qa-artifacts/` | Screenshots and data from the QA suite ([tests/qa.mjs](../../tests/qa.mjs)) | no | Read after a QA run |
| `archive/` | Folder snapshots from before version control (`v1` to `v6-pre-backend`, `dead-code`, `hero-lens`) | no | Never; historical reference only |
| `node_modules/` | Dev dependencies only (`axe-core`, `playwright-core`) | no | `npm install` |
| `package.json` | npm scripts and the Node engine range `>=24.11 <25` | yes | Adding a script |
| `package-lock.json` | Lockfile for the two dev dependencies; also read by [scripts/sbom.mjs](../../scripts/sbom.mjs) | yes | Via npm only |
| `.nvmrc`, `.npmrc` | Node version `24.21.0`; `engine-strict=true` | yes | Upgrading Node |
| `.env.example` | Template of every environment variable for Docker (`cp .env.example .env`) | yes | Adding an env var. See [14-configuration-reference.md](14-configuration-reference.md). |
| `Dockerfile`, `.dockerignore`, `docker-compose.yml` | Container image and single-replica Compose service (`DATA_DIR=/data`) | yes | Changing the container |
| `README.md` | Project readme | yes | Top-level changes |
| `.gitignore`, `.gitattributes` | What stays out of git (build output, `local-data/`, secrets) | yes | Adding a new generated folder |

## `src/`: the static-site generator

| File | What it does | When you touch it |
|---|---|---|
| [src/build.mjs](../../src/build.mjs) | The build. It picks the content source, checks the form-schema topics, bundles and hashes assets, renders every page (the `add(...)` list), generates PDFs, writes the content status report, checks links and redirects, writes the sitemap, `robots.txt`, `_redirects` and `_headers`, pre-compresses, and swaps the output into place. Flags: `--production`, `--allow-placeholders`, `--content=files`, `--no-lock`. | Adding or removing a page or URL, adding a CSS or JS file to the bundle, changing build checks |

### `src/lib/`: shared libraries (used by the build and the server)

| File | What it does | When you touch it |
|---|---|---|
| [content-source.mjs](../../src/lib/content-source.mjs) | `resolveContentSource`: chooses `CONTENT_DIR`, the published database content, or `content/*.json`; `publishedDocs` reads the database read-only | Changing where the build reads content from |
| [content.mjs](../../src/lib/content.mjs) | `loadContent`: reads every content document, checks cross-references, derives site-wide data (totals, labels). Exports `STAGES` and `INDUSTRY_LABELS`. | Adding a content document or a cross-reference rule |
| [db-file.mjs](../../src/lib/db-file.mjs) | `resolveDbFile`: the path of `DATA_DIR/ommo.db`, moving a pre-rename `oco.db` into place. `LEGACY_NAME` is kept on purpose. | Almost never |
| [form-schema.mjs](../../src/lib/form-schema.mjs) | The single source of truth for lead forms: `FORMS` (`expert`, `rfp`, `download`, `security`, `subscribe`), `SOLUTION_OPTIONS`, `LEGACY_TOPIC_ALIASES`, `validateSubmission` | Adding or changing a form field, topic or validation rule |
| [html.mjs](../../src/lib/html.mjs) | The escape-by-default `html` tagged template, `raw`, `escape`, `jsonLd` | Rarely; everything depends on it |
| [image-size.mjs](../../src/lib/image-size.mjs) | Width and height of PNG, JPEG and WebP from their bytes | Supporting a new image format |
| [nginx-conf.mjs](../../src/lib/nginx-conf.mjs) | `nginxSiteConf`: generates the nginx site config (TLS, HTTP/2, static and proxied routes, redirects) written to `reports/nginx-site.conf` | Changing the nginx topology (then update `deploy/nginx.conf` too) |
| [pdf.mjs](../../src/lib/pdf.mjs) | `makePdf`: a minimal A4 text-only PDF writer for the case-study compendium and placeholder documents | Changing the generated PDF layout |
| [privacy-notice.mjs](../../src/lib/privacy-notice.mjs) | Privacy wording shared by the forms and the server: `leadRetentionDays()` (from the database setting, `LEAD_RETENTION_DAYS`, or 365) and `SENSITIVE_NOTICE` | Changing the notice under the forms |
| [seo.mjs](../../src/lib/seo.mjs) | Content dates for structured data and sitemap `<lastmod>` (`contentDates`, `caseDates`, `pageDates`), the Organization entity (`organizationLd`), abbreviation expansion (`ABBREVIATIONS`) | Changing SEO metadata or terminology rules |

### `src/templates/`: page templates (all return escaped `SafeHtml`)

| File | What it does | When you touch it |
|---|---|---|
| [layout.mjs](../../src/templates/layout.mjs) | `layout()`: the page shell (head, meta, header, mega menus, footer, consent, structured data). `pageTitle`, `metaDescription` (`TITLE_MAX = 60`, `DESCRIPTION_MAX = 155`), `menus`, `contactHref` | Changing anything on every page: header, footer, head tags |
| [components.mjs](../../src/templates/components.mjs) | Reusable UI parts (`button`, `caseTile`, `serviceCard`, `ctaBand`, `faqList`, `offerPanels`, `workflow`...), the build mode switches (`setMode`, `setPreview`), and the placeholder and verify markers (`ph`, `verify`) | Adding or changing a shared component |
| [pages-home.mjs](../../src/templates/pages-home.mjs) | `home()`: the home page bands (hero, shifts, what we do, differences, always on, events, featured proof) | Changing the home page |
| [pages-services.mjs](../../src/templates/pages-services.mjs) | `servicesIndex`, `servicePage`, `eventopsPage`, `aiPage`: What we do, offering pages, EventOps, AI & Cortex | Changing offering pages |
| [pages-org.mjs](../../src/templates/pages-org.mjs) | `whoWeServe`, `industryPage`, `howWeWork`, `aboutPage` | Changing Who we serve, How we work or About |
| [pages-proof.mjs](../../src/templates/pages-proof.mjs) | `proofIndex`, `casePage`, `outcomesPage`, `insightsIndex`, `insightPage`: the case library and case pages. Insight and outcomes pages are not built today because their URLs are redirected. | Changing case study pages or the compendium download link |
| [pages-evaluate.mjs](../../src/templates/pages-evaluate.mjs) | `rfpPage`, `trustPage`, `contactPage`, `thanksPage`, `legalPage` (`/cookies/`), `partnerAccessPage`, `notFoundPage`, `designSystemPage` | Changing RFP, Trust Center, contact, cookies, 404 or partner sign-in pages |
| [forms.mjs](../../src/templates/forms.mjs) | `leadForm` and `downloadDialog`: render forms from `form-schema.mjs` with native POST to `/api/leads` | Changing form markup (fields belong in `form-schema.mjs`) |
| [drawings.mjs](../../src/templates/drawings.mjs) | The blueprint SVG drawings (`activation`, `systemContext`, `measurement`, `fieldHandoff`, `mediaFlow`, `aiLayers`, `eventOps`), each with a text equivalent | Changing a diagram on a page |
| [bp.mjs](../../src/templates/bp.mjs) | The blueprint drawing kit: SVG primitives (`rect`, `path`, `box`, `balloon`, `figure`, `svg`...) styled by `blueprint.css` | Adding a new drawing primitive |
| [motion.mjs](../../src/templates/motion.mjs) | `assembly()`: the exploded campaign drawing on `/how-we-work/#workflow`, animated in CSS (no GSAP) | Changing that drawing |

### `src/assets/`: static assets (summary)

| Folder | Contents | Notes |
|---|---|---|
| `css/` | 17 stylesheets: `tokens.css` (design tokens and `@font-face`), `base.css`, `layout.css`, `components.css`, `pages.css`, `pages-services.css`, `pages-org.css`, `v3.css`, `blueprint.css`, and the `v4-*.css` layers (offer, services, org, proof, platform, viewport, type). `review-netlify.css` belongs to the separate review build mode. | Joined in the order of `cssOrder` in `src/build.mjs`; later files override earlier ones. A new file must be added to `cssOrder`. No inline styles anywhere (CSP). |
| `js/` | `core.js` (helpers, `window.OMMO`), `analytics.js` (consent-gated events), `nav.js` (mega menus, sticky CTA), `ui.js` (dialogs, tabs, tooltips, hero video), `filter.js` (case library filter), `forms.js` (validation, proof of work, async submit). `explode.js` is copied by the build but, per its header, no longer loaded. | Bundled in the order of `jsOrder` into one IIFE. Plain ES5-style code, no modules. |
| `fonts/` | `outfit-latin-var.woff2`, `nunito-sans-latin-var.woff2` | Outfit is hashed by the build and referenced through `__FONT_OUTFIT__` in the CSS. Nunito Sans is no longer used by the public site; only the admin and partner styles still load it, straight from this folder |
| `img/` | Logos, favicon, default Open Graph image, `partners/` logos | Copied under the original and a hashed name |
| `media/` | Hero video (`hero.webm`/`.mp4`, 1080p variants) and `hero-poster.webp` | Hashed; served with byte ranges |
| `vendor/` | Self-hosted GSAP 3.13.0 and ScrollTrigger, with `README.txt` (licence note) | Listed in the SBOM |

## `server/`: the runtime

### Entry point and shared state

| File | What it does | When you touch it |
|---|---|---|
| [server.mjs](../../server/server.mjs) | `createHandler`: the request router (health, `security.txt`, `/api/*`, admin, preview, partner, redirects, static files), rate limits, `serveFile` with ETags, pre-compressed copies and video ranges. Run as a program, it checks secrets and starts the HTTP server with timeouts and graceful shutdown. | Adding a public route or changing static serving |
| [backend.mjs](../../server/backend.mjs) | `createBackend`: the one shared database connection, mailer, lead store, legacy `leads.jsonl` import and the daily retention timer | Adding something every part of the server shares |
| [db.mjs](../../server/db.mjs) | `openDb`: every SQL statement, the append-only `MIGRATIONS`, re-entrant transactions (`tx`), the repository API (`users`, `content`, `leads`, `partners`, `consent`, `dsar`...), first-run content import, `vacuumInto` and `databaseSummary` for backups | Adding a table or column (append a migration), or a new query |
| [runtime-check.mjs](../../server/runtime-check.mjs) | `assertRuntime` (Node `>=24.11 <25`, `OMMO_SKIP_NODE_CHECK=1` to override) and `assertProductionSecrets` | Changing the supported Node range or required secrets |
| [log.mjs](../../server/log.mjs) | `createObservability`: JSON logs with request IDs, privacy-safe access log, counters, `/healthz`, `/readyz` (database, site, disk, build ID), `/metrics` (loopback or `METRICS_TOKEN`) | Adding a metric or log field |
| [security-headers.mjs](../../server/security-headers.mjs) | One definition of CSP, `SECURITY_HEADERS`, HSTS, report-only Trusted Types; also used by the build for `_headers` | Changing any security header |
| [transport.mjs](../../server/transport.mjs) | Per-request HTTPS detection, `Secure` and `__Secure-` cookies, HSTS on HTTPS only (`decorateResponse`, `cookieJar`) | Changing cookie or TLS behavior |

### Leads, email and privacy

| File | What it does | When you touch it |
|---|---|---|
| [leads.mjs](../../server/leads.mjs) | `handleLead`: honeypot, time trap, bot check, validation, screening, `qualify`, `route`, `PRACTICE_GROUPS`; signed download links (`signDownload`, `verifyDownload`) | Changing lead scoring, routing or the pipeline |
| [lead-store.mjs](../../server/lead-store.mjs) | The database lead store (`createLeadStore`): insert with consent, background alert email, download-link email, safety-review forward, outbox rows; `runRetention`; legacy import; CSV export (`leadsCsv`, injection-safe `csvCell`) | Changing alert wording, CSV columns or retention |
| [crm-adapter.mjs](../../server/crm-adapter.mjs) | The CRM boundary: `getAdapter` (`db` default, `jsonl` legacy), placeholder route owners (`ownerFor`) | Integrating a real CRM (only with authorization) |
| [mailer.mjs](../../server/mailer.mjs) | Minimal SMTP client with STARTTLS or implicit TLS, `AUTH PLAIN` and `AUTH LOGIN`; `mailerConfigFromEnv` (`SMTP_*`), `validEmail` | Changing email transport |
| [bot-check.mjs](../../server/bot-check.mjs) | Self-hosted proof of work (`/api/pow` challenges, one-time use), optional Turnstile or reCAPTCHA adapter, `assertProductionVerifier` | Changing bot defense or difficulty |
| [privacy.mjs](../../server/privacy.mjs) | Retention per store (`RETENTION`, `runStoreRetention`), adverse-event and health-data screening, consent ledger, unsubscribe (`handleUnsubscribe`), data-subject find, export and erase | Changing privacy rules or retention defaults |

### Admin CMS

| File | What it does | When you touch it |
|---|---|---|
| [admin.mjs](../../server/admin.mjs) | `createAdmin`: sign-in and two-step flow, sessions, CSRF, form recovery after time-out, preview isolation (`/preview/<token>/`), dashboard, case list and editor, status changes, featured cases, publish, preview, rollback, discard, audit log; dispatches `sectionRoutes` | Changing core admin flows |
| [admin-views.mjs](../../server/admin-views.mjs) | Server-rendered admin pages and the side navigation `NAV` | Changing admin page markup or navigation |
| [admin-http.mjs](../../server/admin-http.mjs) | Helpers shared by admin and partner: `ADMIN_CSP`, `ADMIN_HEADERS`, `parseCookies`, `readForm`, `one`, `many` | Changing admin headers or form parsing |
| [admin-content.mjs](../../server/admin-content.mjs) | `contentRoutes`: the content editor at `/admin/content/<key>[/<page>]` | Changing how content forms save |
| [content-schema.mjs](../../server/content-schema.mjs) | `CONTENT_DOCS`: which fields of each content document editors may change, with limits and Admin-only flags | Making a new content field editable |
| [case-schema.mjs](../../server/case-schema.mjs) | Case study field schema, `parseCaseForm`, `validateCase`, statuses (`STATUSES`, `isVisible`, `publicCases`), reference checks (`findCaseRefs`, `figureRefProblems`) | Adding a case study field or rule |
| [admin-media.mjs](../../server/admin-media.mjs) | `mediaRoutes`: case image upload, alt text and removal (`/admin/cases/<slug>/image`), `/admin/media/<id>` thumbnails, featured-case extras | Changing case image handling |
| [admin-leads.mjs](../../server/admin-leads.mjs) | `leadRoutes`: lead inbox, detail (status, notes, legal hold, delete, safety review), CSV export, Settings (`/admin/settings`: alert addresses, retention, outbox, test email) | Changing the lead inbox or settings |
| [admin-privacy.mjs](../../server/admin-privacy.mjs) | Data subject requests at `/admin/leads/requests` (register, find, export JSON, erase, complete), Admin only | Changing the data request workflow |
| [admin-partners.mjs](../../server/admin-partners.mjs) | `partnerAdminRoutes`: partners, partner resources (uploads or links), assignments, access log, Admin only | Changing partner administration |
| [admin-mfa.mjs](../../server/admin-mfa.mjs) | Two-step screens: the code step at sign-in, and `/admin/account/mfa` (enrol with QR code and recovery codes, turn off) | Changing the two-step user interface |
| [mfa.mjs](../../server/mfa.mjs) | TOTP (RFC 6238) and recovery codes on `node:crypto`; secrets encrypted with AES-256-GCM (`MFA_ENCRYPTION_KEY`) | Changing two-step crypto or storage |
| [auth.mjs](../../server/auth.mjs) | scrypt password hashes, server-side sessions (`ommo_admin`, `IDLE_MS`, `ABSOLUTE_MS`), CSRF, rate limiter, lockout (`LOCK_AFTER`, `LOCK_MS`), `PASSWORD_MIN = 12` | Changing authentication rules |
| [password-policy.mjs](../../server/password-policy.mjs) | Offline deny-list of common and breached passwords and patterns | Adding words to the deny-list |
| [publish.mjs](../../server/publish.mjs) | `createPublisher`: publish, preview build, rollback, release pruning (`KEEP_RELEASES = 5`), the live-site lock (`acquireLock`, `publish.lock`), `checkDocs`, `exportDocs`, `runBuild` | Changing the publish pipeline |
| [multipart.mjs](../../server/multipart.mjs) | Streaming `multipart/form-data` parser with size and count limits | Changing upload limits or parsing |
| [file-types.mjs](../../server/file-types.mjs) | Upload type detection: allow-listed extension **and** matching magic bytes | Allowing a new upload type |
| [image-meta.mjs](../../server/image-meta.mjs) | Strips EXIF, XMP, IPTC and text metadata from JPEG, PNG and WebP uploads without re-encoding | Supporting another image format |
| [qr.mjs](../../server/qr.mjs) | Zero-dependency QR encoder rendered as SVG, for the authenticator set-up | Almost never |
| `admin-assets/` | `admin.css`, `admin.js` (progressive enhancement only), `preview.css` | Changing admin styling or client behavior |

### Partner portal

| File | What it does | When you touch it |
|---|---|---|
| [partner.mjs](../../server/partner.mjs) | `createPartnerPortal`: `/partner/login` (with proof of work), `/partner/` (assigned resources), `/partner/r/<id>` (file or link after an access check), `/partner/password`, `/partner/logout`, session keepalive and status; access logging | Changing the partner experience |
| `partner-assets/` | `partner.css`, `partner.js` (session time-out warning dialog) | Changing partner styling |

### Command-line tools

| File | What it does | When you touch it |
|---|---|---|
| [admin-cli.mjs](../../server/admin-cli.mjs) | `npm run admin -- <command>`: `create-admin`, `reset-password`, `list-users`, `purge-sessions`, `disable-partner`, `backup`, `verify`, `restore` | Adding an operator command |
| [mfa-cli.mjs](../../server/mfa-cli.mjs) | `status` and `reset` of a user's two-step verification | Rarely |
| [backup.mjs](../../server/backup.mjs) | `createBackup`, verify, restore: a folder `ommo-backup-<UTC stamp>/` with `ommo.db` (`VACUUM INTO`), `uploads.tar`, `releases.tar`, `events.jsonl`, `manifest.json`, `SHA256SUMS` | Changing what a backup contains |

## `scripts/`

| File | What it does | When you touch it |
|---|---|---|
| [ci.mjs](../../scripts/ci.mjs) | `npm run ci`: syntax check, unit and security tests, isolated production build, restore drill, admin e2e, admin accessibility, offer-scroll e2e, SBOM, `npm audit`. `--qa` (`npm run ci:full`) adds the public QA suite. | Adding a CI step |
| [container-init.mjs](../../scripts/container-init.mjs) | Container start-up: seeds `DATA_DIR/site` from the image on first start, rebuilds it from published content after an image upgrade (`OMMO_REBUILD_ON_UPGRADE=0` skips) | Changing container start-up |
| [docker-entrypoint.sh](../../scripts/docker-entrypoint.sh) | Runs `container-init.mjs`, then the command (default `node server/server.mjs`) | Rarely |
| [loadtest.mjs](../../scripts/loadtest.mjs) | Zero-dependency load test against a throwaway production server; results go to `reports/loadtest.json` | Capacity planning |
| [restore-drill.mjs](../../scripts/restore-drill.mjs) | `npm run restore-drill`: seeds fake data, backs it up, restores it, verifies and times it | Changing backup or restore |
| [sbom.mjs](../../scripts/sbom.mjs) | `npm run sbom`: CycloneDX 1.5 bill of materials from the lockfile and the vendored GSAP files | Adding a vendored file |
| [migrate-ommo.mjs](../../scripts/migrate-ommo.mjs) | One-off: the practice rename migration (moves `oco.db` to `ommo.db`, rewrites content in the database) | Never again on a migrated install |
| [migrate-final-round.mjs](../../scripts/migrate-final-round.mjs) | One-off: copies fields changed in the final fix round from the seed into the live database | Never again on a migrated install |
| [pre-commit.sh](../../scripts/pre-commit.sh), [hooks/pre-commit](../../scripts/hooks/pre-commit) | Fast pre-commit gate: refuses data and secrets, syntax-checks staged files, runs unit and security tests. Install with `npm run hooks:install`. | Changing the commit gate |

## `tests/`

Details are in [12-testing-and-ci.md](12-testing-and-ci.md). `npm run test:unit` runs every `tests/*.test.mjs` with `node --test`.

| File | What it tests |
|---|---|
| [unit.test.mjs](../../tests/unit.test.mjs) | Pure logic: helpers, schema, routing, server utilities |
| [unit-wave2.test.mjs](../../tests/unit-wave2.test.mjs) | Mailer, CSV export, multipart uploads, lead store (alerts, import, retention), partner access control, content editor structure guarantees |
| [security.test.mjs](../../tests/security.test.mjs) | Regression tests for the security review items (SR-xx IDs) |
| [security-sprint2.test.mjs](../../tests/security-sprint2.test.mjs) | Bot check, transport security, server hardening, CSP reporting, least privilege, two-step verification, password deny-list |
| [security-b1.test.mjs](../../tests/security-b1.test.mjs) | Production secrets, email download gate, preview isolation, Trusted Types, erasure completeness, safety review, Global Privacy Control |
| [privacy.test.mjs](../../tests/privacy.test.mjs) | Adverse-event classifier, retention per store, consent ledger and unsubscribe, data requests, sensitive leads |
| [sre.test.mjs](../../tests/sre.test.mjs) | Runtime check, publish lock, observability, backup and restore, nginx config |
| [readyz.test.mjs](../../tests/readyz.test.mjs) | `/readyz` with an absolute `SITE_DIR` |
| [admin-ux-sprint3.test.mjs](../../tests/admin-ux-sprint3.test.mjs) | Figure removal, plain-language references, publish progress, session expiry with form recovery (no browser) |
| [partner-idle.test.mjs](../../tests/partner-idle.test.mjs) | Partner session time-out warning, status and keepalive endpoints |
| [qr.test.mjs](../../tests/qr.test.mjs) | QR encoder snapshots and the two-step set-up page |
| [rename-ommo.test.mjs](../../tests/rename-ommo.test.mjs) | The database file move, content migration, pre-rename backups, and a guard against the old code name |
| [squad-c.test.mjs](../../tests/squad-c.test.mjs) | Per-case dates, the RFP contact topic, contact links without tracking parameters, Organization logo size |
| [qa.mjs](../../tests/qa.mjs) | `npm test`: end-to-end crawl, accessibility, layout and journeys in real Chrome and Edge on its own server (port 4174, data in `local-data/qa`) |
| [admin-e2e.mjs](../../tests/admin-e2e.mjs) | `npm run test:admin`: sign-in, password change, edit, preview, publish, rollback, lead to inbox to CSV, in a browser |
| [admin-a11y.mjs](../../tests/admin-a11y.mjs) | `npm run test:admin-a11y`: axe-core WCAG 2.2 AA checks and reflow on every admin and partner page |
| [offer-scroll-e2e.mjs](../../tests/offer-scroll-e2e.mjs) | `npm run test:offer`: the offer panels slide correctly while scrolling |
| [helpers/serve.mjs](../../tests/helpers/serve.mjs) | Starts `server/server.mjs` on a free port and waits until it is ready |

## `tools/`

These are developer utilities for design and QA reviews. Most use `playwright-core` with a locally installed Chrome against a running server on port 4173, and many write into `docs/`. None is needed to build or run the site.

| File | What it does |
|---|---|
| [claims-inventory.mjs](../../tools/claims-inventory.mjs) | Lists every figure the built site shows, with its pages |
| [contrast.mjs](../../tools/contrast.mjs) | axe-core color-contrast check on a few pages |
| [css-prune.mjs](../../tools/css-prune.mjs) | Removes CSS rules that match nothing in the built HTML (conservative) |
| [css-usage.mjs](../../tools/css-usage.mjs) | Reports selector usage against an isolated build (`OMMO_OUT=css`) |
| [extract-source.mjs](../../tools/extract-source.mjs) | Read-only: extracts case narratives from the source site into `content/_source/case-studies.raw.json` |
| [figs.mjs](../../tools/figs.mjs) | Captures each blueprint figure as an image |
| [findterm.mjs](../../tools/findterm.mjs) | Searches two pages for the old internal code name |
| [hero-video-check.mjs](../../tools/hero-video-check.mjs) | Checks that the hero video plays on desktop, loads after the page and is absent on mobile |
| [icon-sheet.mjs](../../tools/icon-sheet.mjs) | Renders an icon review sheet |
| [image-specs.mjs](../../tools/image-specs.mjs) | Builds `docs/IMAGE-SPECS.md` and `docs/image-specs.html` from one list |
| [lens-debug.mjs](../../tools/lens-debug.mjs), [lens-shots.mjs](../../tools/lens-shots.mjs) | Debugging and stills of an archived "In focus" hero experiment |
| [logo-image.mjs](../../tools/logo-image.mjs) | Renders the practice logo images with headless Chrome |
| [loop-geometry.mjs](../../tools/loop-geometry.mjs), [loop-plan.mjs](../../tools/loop-plan.mjs), [loop-sketch.mjs](../../tools/loop-sketch.mjs) | Geometry, plan page and sketch for a proposed home "operations loop" visual |
| [og-image.mjs](../../tools/og-image.mjs) | Renders the default Open Graph image (1200x630) |
| [overflow.mjs](../../tools/overflow.mjs) | Finds elements that overflow at 390 px width |
| [parent-shift.mjs](../../tools/parent-shift.mjs) | Screenshots sections of the parent Indegene site for comparison |
| [peek.mjs](../../tools/peek.mjs) | Screenshots one element: `node tools/peek.mjs <path> <selector> <out.png>` |
| [perf.mjs](../../tools/perf.mjs) | Rough LCP, page weight and word count for key pages |
| [shots.mjs](../../tools/shots.mjs) | Visual review screenshots of the running dev server |
| [slot-size.mjs](../../tools/slot-size.mjs) | Measures an image slot at several widths |
| [type-audit.mjs](../../tools/type-audit.mjs) | Computed font sizes and weights across pages and viewports |

## Where do I change X

| I want to... | Change this | Notes |
|---|---|---|
| Change words or figures on a live site | Admin: `/admin/content` or `/admin/cases`, then `/admin/publish` | Do not edit `content/*.json` on a running install; the database is the source of truth |
| Change seed content for fresh installs and tests | `content/*.json` | Imported only when the database has no content |
| Make a new content field editable in the admin | [server/content-schema.mjs](../../server/content-schema.mjs) `CONTENT_DOCS` | The field must already exist in the document |
| Add a field to case studies | [server/case-schema.mjs](../../server/case-schema.mjs), then the template in [pages-proof.mjs](../../src/templates/pages-proof.mjs) | Validation rules must match the build |
| Add a new page or URL | [src/build.mjs](../../src/build.mjs) (`add(...)`) and a template function | The build's link check fails on links to pages that are not built |
| Retire a URL | [content/redirects.json](../../content/redirects.json) `map` | Targets must be built pages with no chains; the build checks this |
| Change the header, footer or main menu | [layout.mjs](../../src/templates/layout.mjs); menu entries in `site.json` `nav` | |
| Change a shared component | [components.mjs](../../src/templates/components.mjs) | |
| Change styles | `src/assets/css/*.css` | New files go into `cssOrder` in `build.mjs`. No inline styles. |
| Change browser behavior | `src/assets/js/*.js` | New files go into `jsOrder` in `build.mjs` |
| Add or change a form field or topic | [src/lib/form-schema.mjs](../../src/lib/form-schema.mjs) | A new service must also be in `SOLUTION_OPTIONS`, or the build fails |
| Change lead scoring or routing | [server/leads.mjs](../../server/leads.mjs) `qualify`, `route`, `PRACTICE_GROUPS` | |
| Change the lead alert email | [server/lead-store.mjs](../../server/lead-store.mjs) `alertMessage` | Keep personal data out of it |
| Change the lead alert address | Admin: `/admin/settings` (`lead_alert_to`, `pv_review_to`) | Not in code |
| Change retention defaults | [server/privacy.mjs](../../server/privacy.mjs) `RETENTION` | Admins override them in Settings |
| Change a security header or the CSP | [server/security-headers.mjs](../../server/security-headers.mjs) | Rebuild to update `_headers` and the nginx config |
| Add a public API endpoint | [server/server.mjs](../../server/server.mjs) `createHandler` | Add a rate limit and body cap like the others |
| Add an admin page | A route module in `server/admin-*.mjs`, the view in [admin-views.mjs](../../server/admin-views.mjs), the entry in `NAV` | Check the role on the route itself |
| Add a database table or column | Append a migration to `MIGRATIONS` in [server/db.mjs](../../server/db.mjs) | Never edit an existing migration |
| Change how publish or rollback works | [server/publish.mjs](../../server/publish.mjs) | |
| Change the nginx set-up | [src/lib/nginx-conf.mjs](../../src/lib/nginx-conf.mjs) and [deploy/nginx.conf](../../deploy/nginx.conf) | |
| Add an operator command | [server/admin-cli.mjs](../../server/admin-cli.mjs) | |
| Add a CI step | [scripts/ci.mjs](../../scripts/ci.mjs) | |
