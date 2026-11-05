# Indegene OMMO: future-state website (local implementation)

A working build of the redesigned Omnichannel Marketing & Media Operations website: a static site generator, a Node server with the lead API, an admin (content, publishing, leads) and a partner portal, all on Node built-ins (zero runtime dependencies).

**Documentation.** Start with the platform handbook, [docs/handbook/00-README.md](docs/handbook/00-README.md). It covers the platform end to end: what it does, the architecture, setup, content model, admin, API, security, privacy, testing, deployment, configuration and the go-live checklist.

**Isolation.** This folder is its own **local git repository** (no remote; never push). It is separate from the source site at `..\Indegene_website`, which is used only as a read-only reference and is never committed to. Forms and analytics write to the local database only.

## Run it

Requires **Node 24** (`>=24.11 <25`, pinned in `.nvmrc`). The server, build, CLI and CI refuse any other version with a clear message, and `npm install` refuses it too (`.npmrc` `engine-strict`).

**On this workstation the default `node` is 22, so every `npm run …` fails until Node 24 is first on PATH.** A portable Node 24 is installed at `C:\Users\Piyush.Sharma\tools\node-v24.21.0-win-x64`. Put it first in each new terminal (npm then uses it for every script):

| Shell | Command |
|---|---|
| Git Bash | `export PATH="/c/Users/Piyush.Sharma/tools/node-v24.21.0-win-x64:$PATH"` |
| PowerShell | `$env:Path = "C:\Users\Piyush.Sharma\tools\node-v24.21.0-win-x64;$env:Path"` |
| cmd | `set PATH=C:\Users\Piyush.Sharma\tools\node-v24.21.0-win-x64;%PATH%` |

Check with `node -v` (v24.21.0). With nvm or fnm, `nvm use` / `fnm use` reads `.nvmrc`. The pre-commit hook finds the portable Node 24 by itself when PATH has another version.

```bash
export PATH="/c/Users/Piyush.Sharma/tools/node-v24.21.0-win-x64:$PATH"   # Git Bash (see the table above)
npm install            # dev-only: playwright-core, axe-core (for the browser tests)
npm run hooks:install  # pre-commit hook: data/secret guard + unit tests
npm run build          # review build -> dist/
npm start              # http://127.0.0.1:4173/
```

| Script | What it does |
|---|---|
| `npm run build` | Review build: placeholders and "Verify" flags visible, `noindex`, robots disallow all |
| `npm run build:prod` | Production build. **Fails** while any placeholder or verify flag remains (release gate) |
| `npm run build:prod-preview` | Production rendering with placeholders allowed, for preview only |
| `npm start` | Server: static site, lead API, admin (`/admin`), partner portal (`/partner`), `/healthz`, `/readyz` |
| `npm run test:unit` | Unit, security and SRE tests: `node --test tests/*.test.mjs` (~10 s) |
| `npm run test:admin` | Admin and partner journeys in Chrome (own port, throwaway data) |
| `npm run test:offer` | Offer-scroll journey in Chrome on a build folder (`npm run test:offer -- .out-x`) |
| `npm test` | Public QA in Chrome and Edge (crawl, axe-core, layout, journeys) → `reports/QA-REPORT.md` |
| `npm run ci` | **The gate:** syntax → unit + security → isolated production build → restore drill → admin e2e → offer-scroll e2e → SBOM → `npm audit` (warns when offline) |
| `npm run ci:full` | The same plus the public QA suite on the CI build |
| `npm run backup` | Back up `DATA_DIR` (database, uploads, releases) with checksums: see the runbook |
| `npm run restore-drill` | Back up a seeded throwaway data folder, restore it elsewhere, compare |
| `npm run sbom` | CycloneDX SBOM of the dependencies and vendored files → `reports/sbom.json` (also in `npm run ci`) |

Browser suites need Chrome (`CHROME=/path/to/chrome` if it is not in the default place). Each picks its own port and data folder, so they never touch `dist/` or `local-data/`.

**Isolated builds.** `OMMO_OUT=name npm run build` builds into `.out-name/` (git-ignored) instead of `dist/`. A build into the live `dist/` takes `DATA_DIR/publish.lock`, the same lock the admin publish uses, and exits with code 5 while a publish runs. Pre-compressed `.br`/`.gz` files are cached by content hash in `.cache/compress` (or `DATA_DIR/cache/compress`), so an unchanged file is never compressed twice (full build ≈ 5 s cold, ≈ 2 s warm).

**Generated reports** go to `reports/` (git-ignored), never to `docs/`: `CONTENT-STATUS.md` (placeholders and verify flags, every build into `dist/`), `nginx-site.conf` (full nginx config), `QA-REPORT.md`.

## Deploy and operate

- `Dockerfile` (node:24-slim, non-root, health check) and `docker-compose.yml` (one replica, `/data` volume). Configuration: `.env.example` lists every variable.
- `deploy/nginx.conf`: reference reverse-proxy config (TLS, HTTP/2, `/admin`, `/partner`, `/api`, `/healthz`, `/readyz` to Node; body limits; `gzip_static`/`brotli_static`; HSTS).
- **`docs/backend/RUNBOOK.md`**: deploy, upgrade and rollback, backups (RPO 24 h / RTO 1 h), restore, logs and metrics, incident response, secret rotation, "server won't start".
- `docs/backend/ADMIN.md`: admin, publishing, leads, partners, environment.

## Structure

```
content/            Seed content (the database is seeded from it on first start): case studies, services,
                    industries, insights, resources, trust, company, site settings, legacy redirects
src/build.mjs       Static generator: validates content, renders pages, fingerprints assets, checks every
                    internal link and anchor, writes sitemap/robots/_redirects/_headers, pre-compresses
src/lib/            HTML escaping, content loader + validator, form schema, PDF writer, nginx config generator
src/templates/      Layout, components (design system), forms, page templates
src/assets/         CSS, JS modules, fonts, images, hero media
server/             server.mjs (HTTP), leads + bot check, admin*.mjs (admin), partner.mjs, publish.mjs
                    (build + releases + lock), db.mjs (all SQL, SQLite), backup.mjs, log.mjs (JSON logs,
                    metrics, /readyz), runtime-check.mjs, admin-cli.mjs (accounts, backup, restore)
scripts/            ci.mjs, restore-drill.mjs, pre-commit hook, container entrypoint
tests/              *.test.mjs (unit, security, SRE), admin-e2e.mjs, offer-scroll-e2e.mjs, qa.mjs
deploy/             nginx reference config
tools/              One-off audit and design tools (not part of the build)
docs/               Hand-written plans, reviews, audits and the runbook (screenshots are not in git)
archive/            Pre-git folder snapshots (git-ignored, kept on disk)
```

## Editing content

Content is edited in the admin (`/admin`) and goes live with **Publish** (`docs/backend/ADMIN.md`). The JSON files in `content/` are the seed for a new database and the input for `CONTENT_SOURCE=files` builds.

A case study needs: `slug`, `title` (outcome first), `summary`, `client` (anonymized), `industry`, `therapyArea`, `stage` (`Launch`, `Growth`, `In-market`, `Mature`, `Pre-LOE`), `region`, `solutions[]`, `capabilities[]`, `channels[]`, `headline[]` (at least one `{ value, label }`), `context`, `challenge[]`, `approach[]`, `results[]`, `ip[]` and `usdIncremental` (number in $M, or `null`). The build rejects unknown solutions, capabilities, stages or industries, and any case without a headline metric.

**Content status markers.** `{ "placeholder": "...", "owner": "..." }` renders a marked placeholder; `"verify": "..."` renders a "Verify" badge in review builds. Every build into `dist/` lists both in `reports/CONTENT-STATUS.md`, and `npm run build:prod` refuses to complete until the list is empty.

## Lead capture

Five forms (`expert`, `rfp`, `download`, `security`, `subscribe`) are defined once in `src/lib/form-schema.mjs`; the same definition renders the HTML constraints and validates on the server. Pipeline: honeypot → time trap → bot check (self-hosted proof of work; optional Turnstile/reCAPTCHA adapter) → schema validation → qualification score and grade → routing → consent record → database (Admin › Leads) → alert e-mail (SMTP, or the outbox). Forms work without JavaScript (303 to `/thanks/`).

## Analytics

`src/assets/js/analytics.js` pushes a fixed event taxonomy to `window.dataLayer` and the collector **only after consent**. Before a choice, events stay in memory; on "Reject", nothing is sent.

## Security

Escape-by-default templates; no inline scripts or styles (CSP without `unsafe-inline`); security headers from the server, `_headers` and the nginx config; body limits, rate limits, signed expiring download links, session cookies with HMAC, admin MFA, no secrets in code (`.env.example` documents them; the pre-commit hook refuses secrets and data files). Details: `docs/backend/SECURITY-REVIEW.md`.
