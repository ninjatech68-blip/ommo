# 18. Glossary

This chapter defines the terms used in the code, the content and this handbook. Business terms come first, then platform terms. Where a term maps to code, the file is given.

## Business and content terms

| Term | Meaning |
|---|---|
| **Omnichannel Marketing & Media Operations (OMMO)** | The practice the website represents, "a practice of Indegene". Visible copy uses the full name. `OMMO` is the acronym and the prefix for code identifiers (`ommo.db`, `OMMO_OUT`, `window.OMMO`). |
| **Indegene** | The parent company. The site links to indegene.com sparingly (at most 2–3 links per page). |
| **Indegene Cortex** | Indegene's AI platform, as named on the AI page and the home page. The site describes it only in terms already used on indegene.com. |
| **EventOps** | The name of the events offering: webinars, virtual and hybrid events, congress support, speaker programs. Page: `/eventops/`. |
| **Campaign Operations** | One service, the build, QA and release of campaigns. Not the practice name. |
| **Offer, offerings, services** | What the practice sells, grouped on "What we do". Content: `content/offer.json` and `content/services.json`. |
| **Case study** | An anonymised client program with measured results. There are 19, in `content/case-studies.json`, and client names never appear. |
| **HCP** | Healthcare professional. Expanded automatically on first use in running text ([src/lib/seo.mjs](../../src/lib/seo.mjs) `expandAbbreviations`). |
| **NBRx / TRx** | New-to-brand prescriptions and total prescriptions, both common result measures. |
| **NPI** | National Provider Identifier, a US HCP identifier used in targeting. |
| **LOE** | Loss of exclusivity, when a brand loses patent protection. |
| **Whitespace** | HCPs or segments a brand is not yet reaching. Written as one word on the site, which a test enforces. |
| **RFP** | Request for proposal. `/rfp/` is a guide for sourcing teams, and the contact form has an "RFP or vendor evaluation" topic. |
| **Trust Center** | `/trust/`: security, privacy, accessibility statement and Indegene credentials. |
| **Adverse event (AE)** | A possible side effect or safety issue with a medicine, which life-sciences companies must route to drug safety (pharmacovigilance). Lead messages are screened for these. |

## Platform terms

| Term | Meaning |
|---|---|
| **Static-site generator (SSG)** | [src/build.mjs](../../src/build.mjs). It turns content and templates into HTML, CSS and JS in a folder. |
| **Production build** | `node src/build.mjs --production`. It fails on placeholders, verification flags or broken links. |
| **Review build** | A build without `--production`. It shows placeholders and verification flags so they can be fixed. Not the same as the Netlify review copy. |
| **Netlify review copy** | `--production --netlify-review` writes `review-netlify/`, a static, non-indexed copy for stakeholder review. Its forms are switched off. |
| **Placeholder / verification flag** | Markers in content for something missing or unverified. Production builds refuse to ship either. |
| **Content document** | One JSON document per content area (`site`, `services`, `case-studies` and so on), stored in table `content_docs`. |
| **Seed** | `content/*.json`, imported into a new, empty database once. Not read afterwards, unless `CONTENT_SOURCE=files`. |
| **Draft / published** | Every content document has an editor's draft (`draft_json`) and a live copy (`published_json`). Publishing copies the draft to live and rebuilds. |
| **Publish / release / rollback** | Publishing builds the site into a new release folder and switches the live site to it. Rollback switches back to an earlier release. See [server/publish.mjs](../../server/publish.mjs). |
| **Preview** | An editor's view of unpublished drafts at `/preview/<token>/`, isolated from the admin session. |
| **DATA_DIR** | The data folder: database, uploads, releases, backups and caches. It holds personal data. |
| **SITE_DIR** | The folder the server serves the live site from (default `dist/`). |
| **`ommo.db`** | The SQLite database file. Older installs had `oco.db`, which is renamed automatically ([src/lib/db-file.mjs](../../src/lib/db-file.mjs)). |
| **Migration** | Either a schema change applied by [server/db.mjs](../../server/db.mjs) on open, or a one-off content script in `scripts/migrate-*.mjs`. |
| **Lead** | A submission from a public form, stored in table `leads` with a reference like `IND-YYMMDD-XXXXXX`. |
| **Outbox** | Table of emails to send: lead alerts and download links. Emails stay there when no SMTP server is configured. |
| **Proof of work (PoW)** | The built-in bot check. The browser solves a small computing puzzle from `/api/pow` before a form is sent ([server/bot-check.mjs](../../server/bot-check.mjs)). |
| **Honeypot** | A hidden form field that people never fill in and bots do. |
| **CSP** | Content Security Policy, the browser rule set that blocks injected scripts. This site allows no inline script or style. |
| **Trusted Types** | A browser protection against DOM script injection. It currently runs in report-only mode (`Content-Security-Policy-Report-Only`) until the remaining string sinks are removed ([server/security-headers.mjs](../../server/security-headers.mjs)). |
| **CSRF** | Cross-site request forgery. The admin and portal require a token on every form post. |
| **TOTP / two-step login / MFA** | Time-based one-time codes from an authenticator app, required for admins. They come with recovery codes and a QR code at enrolment. |
| **Legal hold** | A flag on a lead that stops retention from deleting it. |
| **Retention job** | The daily task that deletes leads older than the retention period. |
| **DSAR / data request** | A person's request to see (export) or erase their data, handled in admin Privacy. |
| **Erasure tombstone** | A hashed record of an erased person, so old import files can't bring their data back. |
| **Consent ledger** | A record of marketing consents and unsubscribes, keyed by a hash of the email. |
| **GPC** | Global Privacy Control, a browser signal treated as an opt-out of analytics. |
| **Safety review** | The admin workflow for a lead that may describe an adverse event: mark it reviewed, or forward it to the safety review address. |
| **Partner / resource** | A named external user of the portal, and a file or link assigned to them. |
| **Offer panels** | The scroll-driven "What we do" groups on the home and What we do pages. |
| **Scroll-driven animation** | CSS `animation-timeline` animations. The How we work drawing uses them instead of JavaScript scroll tracking. |
| **Fingerprinting** | Asset file names carry a content hash (`site.abc123.css`), so they can be cached forever. |
| **JSON-LD** | Structured data for search engines in each page head (Organization, WebSite, Article, FAQ). |
| **`/healthz`, `/readyz`, `/metrics`** | Liveness, readiness (database, disk and site present) and Prometheus-style metrics. |
| **Restore drill** | [scripts/restore-drill.mjs](../../scripts/restore-drill.mjs). It backs up, tampers, verifies and restores on a throwaway copy to prove backups work. |
| **SBOM** | Software bill of materials. `reports/sbom.json` lists every package (CycloneDX). |
