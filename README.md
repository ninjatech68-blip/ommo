# Indegene OCO — future-state website (local implementation)

A working local build of the redesigned Omnichannel Campaign Operations website, implementing the audit "OCO Shortlist Blueprint".

**Isolation.** This folder is not a git repository and is separate from the source site at `..\Indegene_website`, which is used only as a read-only reference. Nothing here commits, pushes or deploys anywhere. Forms and analytics write to local files only.

## Run it

Requires Node 20+. A portable Node 24 is installed at `C:\Users\Piyush.Sharma\tools\node-v24.21.0-win-x64`.

```bash
export PATH="/c/Users/Piyush.Sharma/tools/node-v24.21.0-win-x64:$PATH"   # Git Bash
npm install            # dev-only: playwright-core, axe-core (for tests)
npm run build          # review build -> dist/
npm start              # http://127.0.0.1:4173/
```

| Script | What it does |
|---|---|
| `npm run build` | Review build: placeholders and "Verify" flags visible, `noindex`, robots disallow all |
| `npm run build:prod` | Production build. **Fails** while any placeholder or verify flag remains (release gate) |
| `npm run build:prod-preview` | Production rendering with placeholders allowed, for preview only |
| `npm start` | Local server with security headers, mock CRM, analytics collector, signed downloads |
| `npm test` | End-to-end QA in Chrome and Edge (crawl, axe-core, layout, journeys) → `docs/QA-REPORT.md` |
| `npm run test:unit` | Unit tests for escaping, validation, scoring, signing, content totals |

Useful local URLs: `/__review/` (content status), `/design-system/` (living style guide), `/__local/leads` (mock CRM inbox, loopback only). Add `?debug=analytics` to any page to log analytics events in the console.

## Structure

```
content/            Structured content (the local "CMS"): case studies, solutions, capabilities,
                    industries, insights, resources (downloads, videos, engagement models,
                    evaluator checklist), trust, company, site settings, legacy redirects
src/build.mjs       Static generator: validates content, renders pages, fingerprints assets,
                    checks every internal link and anchor, writes sitemap/robots/_redirects/_headers
src/lib/            html escaping, content loader + validator, shared form schema, PDF writer
src/templates/      layout, components (design system), forms, page templates
src/assets/         CSS (tokens → base → layout → components → pages), JS modules, font, images
server/             Local server, lead pipeline, CRM adapter boundary, security headers
tests/              qa.mjs (Playwright), unit.test.mjs
tools/              extract-source.mjs (read-only source extraction), og-image.mjs
docs/               Implementation map, requirements matrix, content status, QA report, delivery report
```

## Editing content

Add a case study by appending an object to `content/case-studies.json` with: `slug`, `title` (outcome first), `summary`, `client` (anonymized), `industry`, `therapyArea`, `stage` (`Launch`, `Growth`, `In-market`, `Mature`, `Pre-LOE`), `region`, `solutions[]`, `capabilities[]`, `channels[]`, `headline[]` (at least one `{ value, label }`), `context`, `challenge[]`, `approach[]`, `results[]`, `ip[]`, and `usdIncremental` (number in $M, or `null`). The build rejects unknown solutions, capabilities, stages or industries, and any case without a headline metric. The new case then appears automatically in the library, filters, the matching solution and industry pages, related cases, the outcomes table and the compendium PDF.

**Content status markers**

- `{ "placeholder": "...", "owner": "..." }` renders a clearly marked placeholder block for content that does not exist yet.
- `"verify": "..."` on a metric or item renders a "Verify" badge in review builds for real content that needs confirmation.
- Every build regenerates `docs/CONTENT-STATUS.md` listing all of them with their owners and pages. `npm run build:prod` refuses to complete until the list is empty.

## Lead capture

Five forms (`expert`, `rfp`, `download`, `security`, `subscribe`) are defined once in `src/lib/form-schema.mjs`. The same definition renders the HTML constraints and validates on the server. Pipeline: honeypot → time trap → bot-score verifier interface (mock) → schema validation → qualification score and grade → routing → consent record (wording version + timestamp) → CRM adapter (`server/crm-adapter.mjs`, mock writes `local-data/leads.jsonl`) → notification (mock). Forms work without JavaScript (303 to `/thanks/`). Real CRM or captcha providers must be wired in through the adapter and verifier interfaces with credentials from environment variables.

## Analytics

`src/assets/js/analytics.js` pushes a fixed event taxonomy to `window.dataLayer` and the collector **only after consent**. Before a choice, events stay in memory; on "Reject", nothing is sent. Set `analytics.gtmId` in `content/site.json` and add the GTM loader (with a CSP update) when production tagging is authorized.

## Security

Escape-by-default templates; no inline scripts or styles, so the CSP has no `unsafe-inline`; strict security headers emitted for the local server, Netlify (`_headers`) and nginx (`docs/nginx-snippet.conf`); body size limits, rate limits, signed expiring download links, loopback-only inbox, no secrets in code.
