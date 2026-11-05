# Platform handbook: Omnichannel Marketing & Media Operations website

This handbook is the complete documentation for the website platform of Omnichannel Marketing & Media Operations (OMMO), a practice of Indegene. It is written for a developer who has never seen the project. Read it in order, and by the end you will know what the platform does, how it works, how to run and change it, and how to deploy and operate it.

## The platform in brief

- **Public website.** About 45 static pages: what we do, who we serve, how we work, case studies, Trust Center, contact and RFP. A zero-dependency Node static-site generator builds them.
- **Lead capture.** The public forms send to a small Node server, which checks for bots (proof of work), screens for adverse events, stores the lead in SQLite and emails an alert.
- **Admin CMS** at `/admin`. Editors change content within fixed structures, manage case studies and images, triage leads, manage partners, handle privacy requests, publish and roll back. Sign-in uses two-step login.
- **Partner portal** at `/partner`. Named partners sign in to download the files assigned to them.

Everything runs on Node 24 built-ins with no runtime npm dependencies, and the content lives in one SQLite file.

```mermaid
flowchart LR
  V[Visitor] -->|pages| S[Node server]
  V -->|forms| S
  E[Editor / Admin] -->|/admin| S
  P[Partner] -->|/partner| S
  S --> DB[(SQLite ommo.db)]
  S -->|publish: build| B[Static-site generator]
  B --> D[Built site folder]
  S -->|serves| D
  S -->|alerts| M[SMTP]
```

## Read in this order

| # | Chapter | Read it to learn |
|---|---|---|
| 01 | [Overview](01-overview.md) | What the platform is, who uses it, every capability, and what it deliberately does not do |
| 02 | [Architecture](02-architecture.md) | Components, build and publish pipelines, request routing, lead flow, data layout and design choices |
| 03 | [Getting started](03-getting-started.md) | Prerequisites, first run, your first admin, daily commands and a 15-minute tour |
| 04 | [Codebase tour](04-codebase-tour.md) | Every folder and file, and where to change what |
| 05 | [Content model and data](05-content-model-and-data.md) | Content documents, schemas, the database tables, migrations and recipes for new fields, cases and pages |
| 06 | [Public site](06-public-site.md) | Templates, CSS and JS, motion, forms, consent, SEO, accessibility, performance and brand rules |
| 07 | [Admin CMS](07-admin-cms.md) | Roles, sign-in and two-step login, every admin screen and common editor tasks |
| 08 | [Partner portal](08-partner-portal.md) | Partner accounts, files, access logs, expiry, and the admin side |
| 09 | [HTTP API reference](09-http-api-reference.md) | Every route, with method, auth, fields, responses and limits |
| 10 | [Security](10-security.md) | Threat model, headers and CSP, cookies, CSRF, passwords, bot check, uploads, secrets and supply chain |
| 11 | [Privacy and compliance](11-privacy-and-compliance.md) | Personal data, retention, data requests, consent, adverse-event screening, notices and GPC |
| 12 | [Testing and CI](12-testing-and-ci.md) | Every test suite, the CI pipeline, the restore drill and how to add a test |
| 13 | [Deployment and operations](13-deployment-and-operations.md) | Docker or systemd, nginx and TLS, upgrade and rollback, backups, monitoring and incidents |
| 14 | [Configuration reference](14-configuration-reference.md) | Every environment variable, build flag and admin setting |
| 15 | [Decisions and history](15-decisions-and-history.md) | Binding owner decisions, the git timeline, audit scores and where the records are |
| 16 | [Go-live checklist](16-go-live-checklist.md) | What is needed from whom, and the go-live steps in order |
| 17 | [Troubleshooting and FAQ](17-troubleshooting-and-faq.md) | Common problems and quick answers |
| 18 | [Glossary](18-glossary.md) | Terms used in the code and these docs |

**Short on time?** Read 01, 02 and 03, then 15 for the rules you must not break.

## Five rules to know on day one

1. **Content lives in the database, not in `content/*.json`.** The JSON files only seed a new database. Change content in the admin, or with a migration. See [05](05-content-model-and-data.md).
2. **Never copy the real database for testing.** `DATA_DIR/ommo.db` holds personal data. Tests create throwaway data folders.
3. **Use Node 24.11 or later, below 25.** It is needed for `node:sqlite`, and the code refuses other versions.
4. **Run the full CI before you merge:** `node scripts/ci.mjs --qa`. It also enforces the brand and claims rules.
5. **Follow the owner decisions** in [15](15-decisions-and-history.md): the full practice name in copy, no client names, no invented claims, and no new legal text.

## Other documentation in the repo

| Location | What it is |
|---|---|
| [README.md](../../README.md) | Short project readme with run commands |
| [docs/backend/RUNBOOK.md](../backend/RUNBOOK.md) | Operator runbook that server messages link to. Chapter 13 is the full version. |
| [docs/backend/ROPA.md](../backend/ROPA.md), [DPIA-screening.md](../backend/DPIA-screening.md) | Privacy compliance records, summarized in chapter 11 |
| `docs/audit-2026-10/`, `docs/reaudit-2026-10/`, `docs/final-round/` | Audit and fix-round records (see chapter 15) |
| Other `docs/*` folders, `archive/` | Historical design, research and earlier site versions. Not maintained. |

## Keeping this handbook current

Each chapter cites the source files it describes. When you change one of those files, update its chapter in the same commit. If the code and the handbook disagree, the code is right and the handbook needs fixing.
