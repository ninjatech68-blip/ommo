# 01 Overview: what the platform is and who uses it

What this covers: what the platform does, for whom, and how its parts fit together at a high level. It walks through every capability end to end (the public site, lead capture, the admin CMS, case studies, the partner portal, privacy tooling, and publish and rollback). It ends with what the platform deliberately does not do. For how the parts are built, read [02-architecture.md](02-architecture.md). For a file-by-file map, read [04-codebase-tour.md](04-codebase-tour.md).

## In one paragraph

This repository is the website of **Omnichannel Marketing & Media Operations (OMMO)**, a practice of Indegene. It has three parts:

1. A **static-site generator** written in plain Node.js with no runtime dependencies ([src/build.mjs](../../src/build.mjs)). It turns structured JSON content into HTML pages.
2. A **Node HTTP server** ([server/server.mjs](../../server/server.mjs)). It serves those pages and runs three dynamic features: a lead endpoint for the public forms, an admin content management system (CMS) at `/admin`, and a partner portal at `/partner`.
3. A **SQLite database** at `DATA_DIR/ommo.db`, opened with Node's built-in `node:sqlite` module. `DATA_DIR` is the folder for runtime data (default `local-data/`). The database holds content drafts and published content, leads, users, partners and privacy records.

The site's canonical address in content is `https://ommo.indegene.com` (`baseUrl` in [content/site.json](../../content/site.json)). Node 24 or later (in the range `>=24.11 <25`, see `engines` in [package.json](../../package.json)) is required because of `node:sqlite`.

## Who uses it

| User | What they do | Where |
|---|---|---|
| **Visitors** (marketing, brand and procurement people at life-sciences companies) | Read about offerings, industries, ways of working and case studies; contact the team; ask for a gated document | Public site: `/`, `/what-we-do/`, `/case-studies/`, `/contact/` and more |
| **Editors** | Change text, figures and images in existing pages; create and edit case studies; choose featured cases; build a preview; publish; view and update leads | `/admin` with the `editor` role |
| **Admins** | Everything an editor does, plus: export and delete leads, set legal holds, handle data requests, change settings (alert address, retention), manage partners and partner files, edit admin-only fields such as consent wording | `/admin` with the `admin` role |
| **Partners** (external companies given access to private material) | Sign in and open the decks, demos and documents assigned to them | Sign-in form on `/partner-access/`, portal at `/partner/` |
| **Operators** (developers and IT) | Build, deploy, back up and restore; create admin users; watch health checks and metrics | npm scripts, [server/admin-cli.mjs](../../server/admin-cli.mjs), `/healthz`, `/readyz`, `/metrics` |

The two admin roles are defined in the `users` table (`role IN ('admin', 'editor')`, [server/db.mjs](../../server/db.mjs), migration 1). The admin side navigation marks Admin-only pages in `NAV` in [server/admin-views.mjs](../../server/admin-views.mjs). The code checks the role again on each route, for example in [server/admin-partners.mjs](../../server/admin-partners.mjs) and [server/admin-privacy.mjs](../../server/admin-privacy.mjs).

## The capabilities, end to end

### 1. The public site

The pages are defined in one list in [src/build.mjs](../../src/build.mjs) (the `add(...)` calls). Each page is rendered by a template function in `src/templates/` from the content in `content/*.json` (or from the published content in the database; see [02-architecture.md](02-architecture.md)).

The main navigation comes from `nav` in [content/site.json](../../content/site.json):

```json
"primary": [
  { "label": "What we do", "href": "/what-we-do/", "menu": "services" },
  { "label": "AI & Cortex", "href": "/ai/" },
  { "label": "Who we serve", "href": "/who-we-serve/", "menu": "industries" },
  { "label": "How we work", "href": "/how-we-work/" },
  { "label": "Case studies", "href": "/case-studies/" }
],
"utility": [
  { "label": "Planning an RFP?", "href": "/rfp/" },
  { "label": "Trust Center", "href": "/trust/" },
  { "label": "About", "href": "/about/" }
],
"cta": { "label": "Talk to our team", "href": "/contact/" }
```

| Section | URL(s) | Template function | Content source |
|---|---|---|---|
| Home | `/` | `home` in [pages-home.mjs](../../src/templates/pages-home.mjs) | `site`, `offer`, `credentials`, `case-studies`, `eventops` |
| What we do (offerings index) | `/what-we-do/` | `servicesIndex` in [pages-services.mjs](../../src/templates/pages-services.mjs) | [services.json](../../content/services.json), [offer.json](../../content/offer.json) |
| Offering pages | `/what-we-do/<slug>/` for each service without an `href` (7 today: `campaign-operations`, `omnichannel-strategy-orchestration`, `omnichannel-activation`, `media-planning-operations`, `marketing-operations`, `lifecycle-optimization`, `ai-search-optimization`) | `servicePage` | `services.json` |
| EventOps | `/eventops/` (the `event-operations` service links here through its `href`) | `eventopsPage` | [eventops.json](../../content/eventops.json) |
| AI & Cortex | `/ai/` | `aiPage` | [ai.json](../../content/ai.json) |
| Who we serve | `/who-we-serve/` and `/who-we-serve/<slug>/` (`pharmaceuticals`, `emerging-biotech`, `medtech-diagnostics`, `animal-health`) | `whoWeServe`, `industryPage` in [pages-org.mjs](../../src/templates/pages-org.mjs) | [industries.json](../../content/industries.json) |
| How we work | `/how-we-work/` | `howWeWork` | [lifecycle.json](../../content/lifecycle.json) |
| About | `/about/` | `aboutPage` | [company.json](../../content/company.json), [credentials.json](../../content/credentials.json) |
| Case studies library and pages | `/case-studies/` and `/case-studies/<slug>/` (19 cases in the seed) | `proofIndex`, `casePage` in [pages-proof.mjs](../../src/templates/pages-proof.mjs) | [case-studies.json](../../content/case-studies.json) |
| RFP hub for sourcing teams | `/rfp/` | `rfpPage` in [pages-evaluate.mjs](../../src/templates/pages-evaluate.mjs) | [resources.json](../../content/resources.json) |
| Trust Center | `/trust/` | `trustPage` | [trust.json](../../content/trust.json) |
| Contact | `/contact/` (the "Talk to an expert" form) | `contactPage` | `site`, form schema |
| Thank-you page | `/thanks/` (not in the sitemap) | `thanksPage` | |
| Cookies | `/cookies/` | `legalPage(c, 'cookies')` | |
| Partner sign-in | `/partner-access/` | `partnerAccessPage` | |
| Not found | `/404.html` (served with status 404) | `notFoundPage` | |
| Design system (internal) | `/design-system/` (review builds only, never in production) | `designSystemPage` | |
| Content status (internal) | `/__review/` (review builds only) | built inline in `src/build.mjs` | placeholders and verification flags |

Some URLs are not rendered as pages. Any path listed in [content/redirects.json](../../content/redirects.json) becomes a 301 redirect instead (`redirectSources` in `src/build.mjs`). Examples:

- `/privacy/` goes to the Indegene Privacy Policy (`https://www.indegene.com/policies/privacy-policy`).
- `/case-studies/outcomes/` goes to `/case-studies/`.
- `/insights/` and every insight article go to `/case-studies/`. Insights were withdrawn on 13 Oct 2026, so the insight templates still exist but produce no pages.
- Retired service and case URLs, and the old source-site `.html` files, go to their replacements in one hop.

The public site also has these behaviors:

- **Gated download.** The case-study compendium PDF is generated by the build ([src/lib/pdf.mjs](../../src/lib/pdf.mjs)) and stored in the private folder, outside the web root. A visitor asks for it through the download dialog on the case-study pages. The server then emails a signed link that works for 72 hours (`DOWNLOAD_LINK_TTL_MS` in [server/leads.mjs](../../server/leads.mjs)).
- **Consent-gated analytics.** [src/assets/js/analytics.js](../../src/assets/js/analytics.js) sends nothing until the visitor accepts analytics. Events then go to the first-party collector `/api/events` (`analytics.collector` in `site.json`). The server keeps only allow-listed events and keys (`EVENT_NAMES` and `EVENT_KEYS` in [server/server.mjs](../../server/server.mjs)) and appends them to `DATA_DIR/events.jsonl`. A browser that sends Global Privacy Control (`Sec-GPC: 1`) is never recorded.
- **Case library filter.** [src/assets/js/filter.js](../../src/assets/js/filter.js) filters the case cards in the browser and keeps the filter in the URL. Every card is in the HTML, so the page works without JavaScript.
- **Works without JavaScript.** The forms post natively to `/api/leads` and get a 303 redirect to `/thanks/`. JavaScript adds inline validation and asynchronous submission ([src/templates/forms.mjs](../../src/templates/forms.mjs), [src/assets/js/forms.js](../../src/assets/js/forms.js)).

[06-public-site.md](06-public-site.md) covers the pages in depth. [05-content-model-and-data.md](05-content-model-and-data.md) covers the content files.

### 2. Lead capture

A "lead" is a form submission from a prospective client. The five form types are defined once in `FORMS` in [src/lib/form-schema.mjs](../../src/lib/form-schema.mjs). The build renders the HTML from this schema and the server validates against it, so the two cannot drift apart.

| Form type | Title in the schema | Rendered on |
|---|---|---|
| `expert` | Talk to an expert | `/contact/` |
| `download` | Get the document | the download dialog (pages with a `data-download-gate` link, such as the case studies) |
| `subscribe` | (newsletter) | only on the review-only `/design-system/` page in the current templates |
| `rfp` | Discuss an RFP | not rendered by any current template; the server still accepts it |
| `security` | Request security documentation | not rendered by any current template; the server still accepts it |

A submission goes through `handleLead` in [server/leads.mjs](../../server/leads.mjs). It passes these steps in order:

1. **Honeypot.** A hidden field that only bots fill in. If it is filled, the server answers "success" and stores nothing.
2. **Time trap.** The browser reports how long the form was open. A form filled in under 2.5 seconds is stored but flagged for review.
3. **Bot check.** By default this is a self-hosted proof of work. The browser fetches a challenge from `GET /api/pow` and must find a matching hash ([server/bot-check.mjs](../../server/bot-check.mjs)). A submission with no proof (no JavaScript) is kept but flagged, under a stricter rate limit.
4. **Validation** against the shared schema, including the version of the consent wording.
5. **Screening for adverse events and health data** in the free text (`screenSubmission` in [server/privacy.mjs](../../server/privacy.mjs)). A match is stored flagged `sensitive`, masked in lists and exports, and sent to a safety review address.
6. **Qualification and routing.** A score and grade (A, B or C) come from role, timeline and form type (`qualify`). A route such as `practice:campaign-operations`, `infosec` or `download:<asset>` comes from `route`.
7. **Storage and alert.** The lead is written to the `leads` table with consent ledger entries. An alert email goes to the shared inbox. The alert holds the reference, form, offer group, grade and a link, but never the visitor's contact details or message. Every email attempt is recorded in the `outbox` table.

Editors and Admins then work the leads in the admin inbox at `/admin/leads`. They can set a status (`new`, `contacted`, `closed`, `spam`), add notes and export CSV (Admin only). [02-architecture.md](02-architecture.md#lead-data-flow) traces the full flow. [09-http-api-reference.md](09-http-api-reference.md) documents the endpoints.

### 3. The admin CMS

The admin lives at `/admin` and is fully server-rendered ([server/admin.mjs](../../server/admin.mjs), [server/admin-views.mjs](../../server/admin-views.mjs)). Its sections, from `NAV` in `admin-views.mjs`:

| Group | Page | Path | Who |
|---|---|---|---|
| | Dashboard | `/admin` | Admin, Editor |
| Site content | Content | `/admin/content` | Admin, Editor (some fields Admin only) |
| | Case studies | `/admin/cases` | Admin, Editor |
| | Featured cases | `/admin/featured` | Admin, Editor |
| | Publish | `/admin/publish` | Admin, Editor |
| Leads | Leads | `/admin/leads` (data requests at `/admin/leads/requests`, Admin only) | Admin, Editor |
| Partner portal | Partners, Partner resources, Access log | `/admin/partners`, `/admin/partner-resources`, `/admin/partner-access-log` | Admin only |
| Administration | Settings | `/admin/settings` | Admin only |
| | Audit log | `/admin/audit` (personal details hidden from Editors) | Admin, Editor |
| | Account | `/admin/account` (password, two-step verification at `/admin/account/mfa`) | everyone signed in |

The **content editor** (`/admin/content`, [server/admin-content.mjs](../../server/admin-content.mjs)) uses the field schema `CONTENT_DOCS` in [server/content-schema.mjs](../../server/content-schema.mjs). That schema covers the documents `site`, `services`, `eventops`, `ai`, `offer`, `industries`, `company`, `credentials`, `trust` and `resources`. Editors change words, figures and image references. They cannot add, remove or reorder pages, sections, navigation or list items. The one exception is a field of type `list` (FAQs), which allows items to be added or removed up to a maximum.

**Sign-in** has two steps: a password (scrypt hash, lockout after 5 failures for 15 minutes, `LOCK_AFTER` and `LOCK_MS` in [server/auth.mjs](../../server/auth.mjs)), then a time-based one-time code (TOTP, [server/mfa.mjs](../../server/mfa.mjs)). Two-step verification is required for Admins when `ADMIN_MFA_REQUIRED=1`. It is also required in production unless `ADMIN_MFA_REQUIRED=0`. Sessions end after 30 minutes idle or 12 hours in total (`IDLE_MS`, `ABSOLUTE_MS`). A warning dialog appears before the idle sign-out, and the admin keeps the fields of a form posted after its session ended so they can be restored after the next sign-in.

The first admin user is created from the command line:

```sh
node server/admin-cli.mjs create-admin --email admin@example.com --name "Admin"
```

[07-admin-cms.md](07-admin-cms.md) is the full guide.

### 4. Case study management

Case studies are one content document (`case-studies`), but they have their own screens:

- **List and filter** at `/admin/cases`: search, and filter by industry, offering and status.
- **Create** at `/admin/cases/new` and **edit** at `/admin/cases/<slug>`. The form and its validation come from [server/case-schema.mjs](../../server/case-schema.mjs), which uses the same rules as the build.
- **Status** at `/admin/cases/<slug>/status`: `published`, `unpublished` or `archived`. Hidden cases never reach the build (`publicCases`). A case that is still featured somewhere cannot be hidden until it is replaced there.
- **Image** at `/admin/cases/<slug>/image`: upload, set alt text or remove ([server/admin-media.mjs](../../server/admin-media.mjs)). Uploads are checked by their bytes ([server/file-types.mjs](../../server/file-types.mjs)) and stripped of camera metadata ([server/image-meta.mjs](../../server/image-meta.mjs)).
- **Featured cases** at `/admin/featured`: choose which case and which headline figures (3 at most) appear as proof on each offering page, on EventOps, and in `site.featuredCases` (home and menu).

A slug cannot change after the case has been published, because its URL is live.

### 5. The partner portal

The partner portal gives external partners private access to files and links ([server/partner.mjs](../../server/partner.mjs)):

1. An Admin creates a partner account (name, organization, user name, optional expiry date) at `/admin/partners/new`. The Admin then uploads files or adds links as **partner resources** (types `deck`, `demo`, `document`, `other`) and assigns them to partners.
2. The partner signs in on the public page `/partner-access/`, which posts to `/partner/login`. The sign-in also uses the proof-of-work check (`GET /api/pow?for=partner`).
3. At `/partner/` the partner sees only the resources assigned to them that are visible. `/partner/r/<id>` streams the file or redirects to the link after an access check.
4. Every sign-in, failed sign-in and file view is written to `partner_access_log`, which Admins see at `/admin/partner-access-log`.

Files are stored outside the web root, in `DATA_DIR/uploads/partner/`, under random names. Partner sessions use their own table and cookie (`ommo_partner`), separate from the admin's, and end after 30 minutes idle or 8 hours in total (`PARTNER_IDLE_MS`, `PARTNER_ABSOLUTE_MS`). Inactive or expired partners cannot sign in. [08-partner-portal.md](08-partner-portal.md) has the details.

### 6. Privacy tooling

The privacy features live in [server/privacy.mjs](../../server/privacy.mjs) and [server/admin-privacy.mjs](../../server/admin-privacy.mjs):

- **Retention per data store.** One daily job (`runRetention` in [server/lead-store.mjs](../../server/lead-store.mjs)) runs at server start and then every 24 hours. Admins can also run it from Settings. Default periods are in `RETENTION`: leads 365 days, partner access log 365, IP addresses in the audit log 365, analytics events 396, alert outbox 90. Leads on legal hold are kept.
- **Consent ledger.** Each consent given or withdrawn is recorded against an HMAC (a keyed hash) of the email address, never the address itself. The ledger outlives the lead.
- **Unsubscribe** through a signed token at `/api/unsubscribe`.
- **Data subject requests** (access, erasure, rectification, objection) at `/admin/leads/requests`, Admin only. An Admin can find everything held about an address, export it as JSON, and erase it. Erasure leaves a hashed tombstone so an old import file or a restore cannot bring the person back.
- **Adverse-event screening** of free text, as described in [Lead capture](#2-lead-capture).
- **Privacy-safe logs.** No request bodies, query strings, cookies or user agents are logged. IP addresses are truncated, and email addresses are replaced by `[email]` ([server/log.mjs](../../server/log.mjs)).

[11-privacy-and-compliance.md](11-privacy-and-compliance.md) covers these in depth.

### 7. Publish and rollback

Edits in the admin are always **drafts**. Nothing changes on the live site until someone publishes. On `/admin/publish` ([server/publish.mjs](../../server/publish.mjs)):

- **Preview build** builds the current drafts in review mode into a separate folder. Signed-in users view it through an isolated, token-scoped `/preview/<token>/` URL.
- **Publish** checks the drafts for problems, exports them, runs the full build in a child process, and only on success swaps the new site into place. If any step fails, the live site is unchanged.
- **Rollback** restores any of the last five kept releases (`KEEP_RELEASES = 5`) with one click. Drafts with pending edits are kept.
- **Discard** resets one document's draft to what is live.

Each publish is recorded in `publish_history` and the audit log. [02-architecture.md](02-architecture.md#publish-pipeline) explains the pipeline step by step.

### 8. Operations support

The platform also ships tools for running it. [13-deployment-and-operations.md](13-deployment-and-operations.md) covers them:

- health and readiness checks (`/healthz`, `/readyz`) and Prometheus-style metrics (`/metrics`) in [server/log.mjs](../../server/log.mjs)
- backup, verify and restore of `DATA_DIR` (`npm run backup`, [server/backup.mjs](../../server/backup.mjs)) and a restore drill (`npm run restore-drill`)
- a Docker image and Compose file, and a reference nginx configuration ([deploy/nginx.conf](../../deploy/nginx.conf))
- a CI gate (`npm run ci`, [scripts/ci.mjs](../../scripts/ci.mjs))

## What it deliberately does not do

These limits are design decisions stated in the code, not missing work:

| It does not... | Why, and where it is stated |
|---|---|
| Connect to a real CRM (Salesforce, HubSpot, Marketo) | Leads stay in SQLite. The CRM boundary is an adapter interface (`createLead`, `notify`). Real adapters "must not be wired up without explicit authorization and credentials held in environment variables" ([server/crm-adapter.mjs](../../server/crm-adapter.mjs)). Route owners in that file are placeholders. |
| Load third-party scripts, fonts or trackers | The Content Security Policy allows only `'self'` for scripts, styles, fonts, images and connections ([server/security-headers.mjs](../../server/security-headers.mjs)). GSAP is self-hosted in `src/assets/vendor/`. `gtmId` is `null` in `site.json`. |
| Use an external bot check by default | The proof of work is self-hosted. Turnstile or reCAPTCHA can be added only through `BOT_CHECK_PROVIDER` and `BOT_CHECK_SECRET`, and whoever enables one must also add the widget and widen the CSP ([server/bot-check.mjs](../../server/bot-check.mjs)). |
| Check passwords against an online breach service | The deny-list is offline, because "a full breach corpus (HIBP k-anonymity) would need a third party, which the owner ruled out" ([server/password-policy.mjs](../../server/password-policy.mjs)). |
| Let editors restructure pages | The content editor changes only fields that already hold a string. Pages, sections and navigation are fixed in code ([server/content-schema.mjs](../../server/content-schema.mjs)). |
| Run more than one server process | Rate limits, the publish lock, two-step and lockout state, and SQLite assume a single process. [docker-compose.yml](../../docker-compose.yml) says: "exactly one replica". |
| Put contact details or messages in alert emails | Alerts carry a reference and an admin link only (`alertMessage` in [server/lead-store.mjs](../../server/lead-store.mjs)). |
| Return a download link in the browser | The signed link is emailed to the address given, so the PDF needs a real inbox (`handleLead`, step "Email gate"). |
| Act as a safety-reporting channel | Visitors are told not to include patient information. Text that looks like an adverse event is flagged and routed for review ([src/lib/form-schema.mjs](../../src/lib/form-schema.mjs) `FREE_TEXT_NOTICE`, [server/privacy.mjs](../../server/privacy.mjs)). |
| Send marketing email | It records marketing opt-ins and unsubscribes in the consent ledger. `canSendMarketing` is described as a suppression check "for any future email send". The only emails sent are lead alerts, download links, safety-review forwards and test alerts. |
| Host its own privacy policy or publish insights | `/privacy/` redirects to the Indegene policy. Insights were withdrawn and redirect to `/case-studies/` ([content/redirects.json](../../content/redirects.json)). |
| Serve review-only pages in production | `/__review/` and `/design-system/` return 404 when `NODE_ENV=production`, even if a review build was deployed by mistake ([server/server.mjs](../../server/server.mjs)). |
| Ship a production build with unresolved content | `npm run build:prod` fails (exit code 2) while any placeholder or verification flag remains ([src/build.mjs](../../src/build.mjs)). |
