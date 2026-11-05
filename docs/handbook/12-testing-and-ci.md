# Testing and CI

What this covers: every test file in `tests/` and what it proves, how to run each one and which environment variables it reads, every step of the CI gate in [scripts/ci.mjs](../../scripts/ci.mjs), the restore drill, the SBOM and `npm audit`. It ends with how to add a test and with the parts that are sensitive to a busy CPU and how the code guards against that.

Setup (Node 24, Chrome, `npm install`) is in [03-getting-started.md](03-getting-started.md). Every variable named here is also listed in [14-configuration-reference.md](14-configuration-reference.md).

## 1. The test suites at a glance

There are two kinds of tests:

- **Node tests** (`tests/*.test.mjs`): run with the built-in test runner `node:test` and `node:assert/strict`. No browser. They start servers in-process on port 0 (a free port chosen by the operating system) and use temporary data folders. They also run in the pre-commit hook.
- **Browser suites** (`tests/admin-e2e.mjs`, `tests/admin-a11y.mjs`, `tests/offer-scroll-e2e.mjs`, `tests/qa.mjs`): plain Node scripts that drive an installed Chrome through `playwright-core`. Each prints `ok` / `FAIL` (or `PASS` / `FAIL`) lines and exits non-zero on any failure.

```mermaid
flowchart LR
  subgraph node["node --test tests/*.test.mjs"]
    U[unit / unit-wave2] --- S[security / security-sprint2 / security-b1]
    P[privacy] --- R[sre / readyz / rename-ommo]
    A[admin-ux-sprint3 / partner-idle / qr / squad-c]
  end
  subgraph browser["Chrome via playwright-core"]
    E[admin-e2e] --- Y[admin-a11y]
    O[offer-scroll-e2e] --- Q["qa.mjs (Chrome + Edge)"]
  end
  H[tests/helpers/serve.mjs] --> browser
```

## 2. Every test file

### Node tests (`tests/*.test.mjs`)

Run them all with `npm run test:unit` (`node --test tests/*.test.mjs`), or one with `node --test tests/<file>`. The pre-commit hook uses `node --test --test-reporter=dot tests/*.test.mjs`.

| File | What it covers |
|---|---|
| [tests/unit.test.mjs](../../tests/unit.test.mjs) | Pure logic and core server behavior: HTML escaping and `jsonLd`, form validation (required, e-mail, free e-mail, options, consent, control characters, unknown fields), qualification and routing, retired topic aliases, redirects (retired service URLs, fragments, query strings, one hop), navigation, signed and expiring download links, content loading and validation, the case library rules, titles and descriptions, client IP behind trusted proxies, cross-site POST refusal, event allow-listing, prototype-key safety, server routing (health, traversal, methods, origin, rate limit), form patterns in browser and server regex modes, admin password hashing (scrypt), sessions (idle and absolute timeouts), lockout, case validation, hidden cases, and publish/rollback (a failed build keeps the live site). |
| [tests/unit-wave2.test.mjs](../../tests/unit-wave2.test.mjs) | Wave-2 backend: the SMTP mailer (AUTH PLAIN/LOGIN, dot-stuffing, header injection, STARTTLS refusal), CSV export (formula injection, quoting, BOM), multipart uploads (limits, distrusted names and types, temp-file cleanup), PNG size, the lead store (SQLite, PII-free alerts, outbox, `leads.jsonl` import, retention), partner isolation and lockout, the content editor's structure guarantees, the build content source (published database wins over `content/`), admin HTTP roles and upload guards, re-entrant `tx` (SAVEPOINT), and deleted leads staying deleted. |
| [tests/security.test.mjs](../../tests/security.test.mjs) | Regression tests for the security review IDs (SR-01 to SR-10) in [docs/backend/SECURITY-REVIEW.md](../backend/SECURITY-REVIEW.md): ReDoS guard on long e-mails, owner-only `DATA_DIR` and 0600 database (POSIX), IPv6 /64 rate-limit keys, CSV formulas, stored XSS in admin views, the hourly alert ceiling, the `TRUST_PROXY` warning, current-password guess limits, editor upload limits, https-only partner links, JPEG content type. |
| [tests/security-sprint2.test.mjs](../../tests/security-sprint2.test.mjs) | Proof of work (signed, short-lived, single use), the lead verifier and optional external adapters, the mock verifier refused in production, Secure cookies and HTTPS detection (HSTS, `__Secure-` cookies via a trusted proxy), static file edge cases (416, 400, ranges, ETag 304, `/404.html`, `security.txt`), slow and oversized bodies (413, deadline), CSP reporting, least privilege for Editors, TOTP vectors (RFC 6238/4226), admin two-step enrolment and the CLI reset, the password deny-list, partner forced password change, image metadata stripping, and the SBOM format. |
| [tests/security-b1.test.mjs](../../tests/security-b1.test.mjs) | Production secret checks (missing, short, repetitive, placeholder, reused), the e-mailed download link, the sandboxed `/preview/<token>/` preview, Trusted Types (report-only), erasure completeness (legacy archive, tombstones, redacted audit rows), adverse-event review and forward, and Global Privacy Control (`Sec-GPC: 1`). |
| [tests/privacy.test.mjs](../../tests/privacy.test.mjs) | The adverse-event / health-data classifier, sensitive leads (flagging, masking in CSV, alert without PII), the consent ledger and unsubscribe, retention for every store, data subject requests (find, export, erase, tombstone, legal hold), the admin-only DSAR screens, and the privacy notice under forms. See [11-privacy-and-compliance.md](11-privacy-and-compliance.md). |
| [tests/sre.test.mjs](../../tests/sre.test.mjs) | The Node runtime check, the publish lock (one holder, release, stale detection), publish and rollback refusing while another process holds the lock, a build into the live folder exiting 5 under the lock, log privacy, access log, counters, `/healthz`, `/readyz`, `/metrics` (and `METRICS_TOKEN`), the tar format, backup/verify/restore with tamper detection and pruning, and the generated nginx config. |
| [tests/readyz.test.mjs](../../tests/readyz.test.mjs) | `/readyz` with an absolute and a relative `SITE_DIR` (the container case). |
| [tests/rename-ommo.test.mjs](../../tests/rename-ommo.test.mjs) | The practice rename: a legacy `oco.db` (and its `-wal`/`-shm`) moved to `ommo.db` once, the idempotent content migration, pre-rename backups still recognized, the full practice name in structured data, and a guard against the old code name returning. |
| [tests/admin-ux-sprint3.test.mjs](../../tests/admin-ux-sprint3.test.mjs) | Admin UX without a browser: figure removal, plain-language references (pages and sections, not JSON paths), publish progress steps with timings, named tables, session status, keep-alive, and form recovery after an expired session. |
| [tests/partner-idle.test.mjs](../../tests/partner-idle.test.mjs) | The partner session timeout dialog (only on signed-in pages), the read-only status endpoint, and keep-alive with the CSRF token. |
| [tests/qr.test.mjs](../../tests/qr.test.mjs) | The QR encoder [server/qr.mjs](../../server/qr.mjs) (snapshots of decoder-verified output), its CSP-safe SVG, and the MFA setup page. |
| [tests/squad-c.test.mjs](../../tests/squad-c.test.mjs) | Per-case publish dates, the RFP contact topic, contact links without tracking parameters, and the Organization logo size. |

### Browser suites

| File | What it covers | Run | Env vars |
|---|---|---|---|
| [tests/admin-e2e.mjs](../../tests/admin-e2e.mjs) | The full admin and partner journey: anonymous access refused, sign-in with the one-time password, forced password change, two-step enrolment, editing a case figure, validation, creating a case, preview, publish, change visible on the public page, rollback; a public lead into the admin inbox, status and CSV; partner resources, partner sign-in, download logging; an offering FAQ edit published; sign-out. | `npm run test:admin` | `CHROME`; `E2E_PORT` (preferred port; unset = a free port); `E2E_OUT` (build folder name, default `admin-e2e` → `.out-admin-e2e/`); `E2E_KEEP=1` keeps the temp data folder |
| [tests/admin-a11y.mjs](../../tests/admin-a11y.mjs) | axe-core (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) on every admin and partner page at 1440 and 390 px with 0 violations; reflow at 320 and 720 px; keyboard walkthroughs of the case editor, publish, leads and partners; the session timeout dialog. | `npm run test:admin-a11y` | `CHROME`; `A11Y_PORT`; `A11Y_OUT` (default `admin-a11y`); `E2E_KEEP=1`. It sets `ADMIN_IDLE_MS=30000` on a second, short-idle server for the timeout section only. |
| [tests/offer-scroll-e2e.mjs](../../tests/offer-scroll-e2e.mjs) | The offer panels in scroll mode on `/` and `/what-we-do/` at 1440×900 and 1366×625: the right group opens at each scroll step, groups slide by transform, no page errors. | `npm run test:offer` (tests `dist/`) or `npm run test:offer -- .out-x` | `CHROME`; `E2E_PORT`. Exits 2 if the folder has no `index.html`. |
| [tests/qa.mjs](../../tests/qa.mjs) | The public QA suite: crawls every sitemap page plus `/design-system/`, `/__review/`, `/thanks/`, `/partner-access/` at desktop, tablet and mobile sizes; axe-core; horizontal overflow; console and CSP errors; banned and internal terms; client-name deny-list; functional journeys (forms, filters, download gate, redirects, offer panels, deep links); an Edge smoke pass; a check that the old code name never appears in built files or URLs. Writes a report. | `npm test` (tests `dist/`) | `QA_SITE_DIR` (default `dist`); `QA_PORT` (default 4174); `QA_ARTIFACTS_DIR` (default `qa-artifacts/`). Chrome and Edge paths are fixed in `BROWSERS` (it does not read `CHROME`). |

`qa.mjs` has two modes:

- **Default (`dist/`)**: data goes to `local-data/qa/` (cleared at start), the report to `reports/QA-REPORT.md`.
- **Isolated (`QA_SITE_DIR` set to another folder)**: data and report go to `qa-artifacts/` (or `QA_ARTIFACTS_DIR`): `…/data` and `…/QA-REPORT.md`. Only that folder is cleared.

```bash
OMMO_OUT=plat npm run build
QA_SITE_DIR=.out-plat QA_PORT=4186 node tests/qa.mjs
```

`qa.mjs` checks review-only pages (`/design-system/`, `/__review/`), so run it on a **review** build, not a production build. It starts its servers with `LEADS_RATE_MAX=200` so its many form posts are not rate limited. It exits 2 when the folder has no `sitemap.xml`.

All browser suites keep away from your working data: `admin-e2e` and `admin-a11y` build their own site with `CONTENT_SOURCE=files` and use a fresh `mkdtemp` data folder, and `offer-scroll-e2e` uses a throwaway `DATA_DIR`. None of them touches `local-data/` (except `qa.mjs` in default mode, which uses `local-data/qa/` only) or rebuilds `dist/`.

### The shared helper: [tests/helpers/serve.mjs](../../tests/helpers/serve.mjs)

| Export | What it does |
|---|---|
| `startServer({ port, env, timeoutMs = 90000, attempts = 5 })` | Spawns `server/server.mjs` with `NODE_ENV` cleared and your `env` (`SITE_DIR`, `DATA_DIR`, …). It waits for the server's own `Local site: http://` line, which proves this child holds the port. On `EADDRINUSE` it retries on a fresh free port. Then it polls `/healthz` until 200. Returns `{ port, base, child, log, stop }`. |
| `freePort()` | A free loopback port from `listen(0)`. |
| `until(fn, { timeoutMs = 30000, everyMs = 200 })` | Polls a condition instead of sleeping a fixed time. |
| `solvePow(challenge, difficulty)` | Solves the forms' proof of work without blocking the event loop (yields every 2000 hashes). |

## 3. CI pipeline

The pipeline is [scripts/ci.mjs](../../scripts/ci.mjs).

`npm run ci` is the gate before a change is committed or deployed. `npm run ci:full` adds the public QA suite.

```text
node scripts/ci.mjs [--qa] [--no-e2e] [--keep]
```

| Flag | Effect |
|---|---|
| `--qa` | Also runs a review build and `tests/qa.mjs` (this is `npm run ci:full`). |
| `--no-e2e` | Skips the browser steps (reported as `skip`). |
| `--keep` | Keeps the `.out-ci-<pid>*` build folders afterwards. |

| Env var | Default | Effect |
|---|---|---|
| `CHROME` | `C:/Program Files/Google/Chrome/Application/chrome.exe` on Windows, `/usr/bin/google-chrome` elsewhere | Chrome for the browser steps. If missing, those steps fail. |
| `CI_AUDIT_LEVEL` | `high` | Severity passed to `npm audit --audit-level`. |
| `CI_OUT` | `ci-<pid>` | Name of the build folder (`.out-<CI_OUT>`). |
| `OMMO_CACHE_DIR` | set to `.cache/compress` if unset | One shared compression cache for every build in the run. |

### The steps, in order

```mermaid
flowchart TD
  A[1 syntax: node --check] --> B[2 unit + security tests]
  B --> C[3 production build, isolated]
  C --> D[4 restore drill]
  D --> E[5 admin + partner e2e]
  E --> F[6 admin + partner a11y]
  F --> G[7 offer-scroll e2e]
  G --> H{--qa?}
  H -- yes --> I[8 review build] --> J[9 qa.mjs]
  H -- no --> K
  J --> K[10 SBOM]
  K --> L[11 npm audit]
  L --> M[summary, cleanup, exit code]
```

| # | Step name (as printed) | What runs | Notes |
|---|---|---|---|
| 0 | (start) | `assertRuntime()`; creates a temp data folder `ommo-ci-*` | Exits at once on the wrong Node version. |
| 1 | `syntax (node --check)` | `node --check` on every `.mjs` file in `server`, `src`, `src/lib`, `src/templates`, `scripts`, `tests`, `tests/helpers`, `tools`, with 8 workers | Note lists the failing files. |
| 2 | `unit + security tests` | `node --test tests/*.test.mjs` | |
| 3 | `production build (--production, isolated: fails on placeholders)` | `node src/build.mjs --production` with `OMMO_OUT=<CI_OUT>`, `CONTENT_SOURCE=files`, the temp `DATA_DIR`, `MEDIA_DIR=<data>/media`, and `OMMO_OUT_DIR`/`CONTENT_DIR` cleared | Fails while any placeholder or verify flag remains in `content/`. |
| 4 | `restore drill` | `node scripts/restore-drill.mjs` | See [section 4](#4-the-restore-drill). |
| 5 | `admin + partner e2e` | `tests/admin-e2e.mjs` with `E2E_PORT=<free>`, `E2E_OUT=<CI_OUT>-admin-e2e` | Browser step. |
| 6 | `admin + partner accessibility (axe, reflow, keyboard, session)` | `tests/admin-a11y.mjs` with `A11Y_PORT=<free>`, `A11Y_OUT=<CI_OUT>-admin-a11y` | Browser step. |
| 7 | `offer-scroll e2e` | `tests/offer-scroll-e2e.mjs .out-<CI_OUT>` | Uses the step-3 build; fails with "no build" if step 3 failed. |
| 8 | `review build for QA (isolated)` | `node src/build.mjs` into `.out-<CI_OUT>-review` | Only with `--qa`. |
| 9 | `public QA suite (qa.mjs)` | `tests/qa.mjs` with `QA_SITE_DIR`, `QA_PORT=<free>`, `QA_ARTIFACTS_DIR=.out-<CI_OUT>-qa-artifacts` | Only with `--qa`. |
| 10 | `SBOM (CycloneDX, reports/sbom.json)` | `node scripts/sbom.mjs` | See [section 5](#5-sbom-and-npm-audit). |
| 11 | `npm audit` | `npm audit --audit-level=<CI_AUDIT_LEVEL>` | A network error (offline registry) is a **warning**, not a failure. |

At the end CI prints a summary table with `pass`, `warn`, `skip` or `FAIL`, the time and a note per step, and exits 1 if any step is `FAIL`. Cleanup always runs (also on Ctrl+C, `SIGTERM` or `SIGHUP`): the temp data folder is removed, and every folder starting with `.out-<CI_OUT>` is removed unless `--keep`. CI never reads or writes `dist/` or `local-data/`.

## 4. The restore drill

[scripts/restore-drill.mjs](../../scripts/restore-drill.mjs) proves that a backup can be restored and measures how long it takes (the evidence for the recovery time objective in [13-deployment-and-operations.md](13-deployment-and-operations.md)).

```bash
npm run restore-drill
node scripts/restore-drill.mjs --keep --json reports/drill.json
```

It:

1. Seeds a throwaway `DATA_DIR` in the temp folder: content, an admin, 25 fake leads, a partner with a session and a private file, a case image, a release folder and an events log.
2. Runs `admin-cli backup`, then `verify`.
3. Restores into a second empty folder with `restore --target`.
4. Compares every table's row count, runs `integrity_check`, checks the schema version, and compares the SHA-256 of every restored upload, release file and the events log. It opens the restored data with the application.
5. Negative checks: a restore over an existing database is refused without `--force`; a tampered backup fails `verify` and is not restored; `--force` restores and moves the old data to `pre-restore-*`.

It prints `PASS`/`FAIL` per check and exits 1 on any failure. `--keep` keeps the temp folders; `--json <file>` writes the results.

## 5. SBOM and npm audit

- **SBOM.** [scripts/sbom.mjs](../../scripts/sbom.mjs) writes a CycloneDX 1.5 JSON file (default `reports/sbom.json`, or `--out <file>`). It lists every package in `package-lock.json` (dev-only ones get scope `excluded`, because they are never shipped), the vendored GSAP files in `src/assets/vendor/` with their SHA-256 (they are shipped to visitors), and the Node.js `engines` range. It uses only `node:fs` and `node:crypto`. `tests/security-sprint2.test.mjs` checks its format.
- **npm audit.** The CI step fails on advisories at `CI_AUDIT_LEVEL` (default `high`) or above. When the registry cannot be reached it warns and moves on. The runbook asks for a monthly `npm audit` as well.

## 6. How to add a test

**A Node test** (preferred for anything that does not need a real browser):

1. Add a `test(...)` to the file that matches the area, or create `tests/<area>.test.mjs`. Any file matching `tests/*.test.mjs` is picked up by `npm run test:unit`, the pre-commit hook and CI.
2. Use the built-ins only, and keep data in a temp folder:

   ```js
   import { test } from 'node:test';
   import assert from 'node:assert/strict';
   import { mkdtempSync, rmSync } from 'node:fs';
   import { tmpdir } from 'node:os';
   import { join } from 'node:path';
   import { openDb } from '../server/db.mjs';

   test('my feature: what it guarantees', () => {
     const dir = mkdtempSync(join(tmpdir(), 'ommo-myfeature-'));
     const repo = openDb({ dataDir: dir });
     try {
       assert.equal(repo.users.list().length, 0);
     } finally { repo.close(); rmSync(dir, { recursive: true, force: true }); }
   });
   ```

   [tests/readyz.test.mjs](../../tests/readyz.test.mjs) is a short, complete example that starts an HTTP server on port 0.
3. Name the test after the guarantee ("publish lock: one holder, release, stale detection"), and put a comment at the top of a new file that says what it covers and how to run it.
4. If you change `process.env` in a test, restore it in `finally` (as `readyz.test.mjs` does).
5. If you need a build, spawn `src/build.mjs` with `OMMO_OUT=<unique name>`, `OMMO_OUT_DIR: ''`, `CONTENT_SOURCE=files` and a temp `DATA_DIR`, as [tests/sre.test.mjs](../../tests/sre.test.mjs) does, and delete the `.out-*` folder afterwards.

**A browser check**: add it to the suite for that area (`admin-e2e.mjs`, `admin-a11y.mjs`, `qa.mjs`) with its `check(ok, name, detail)` helper, start servers only through `startServer()` from `tests/helpers/serve.mjs`, and wait with `waitForURL`/`waitForSelector` or `until()` rather than fixed sleeps. A new browser suite also needs a step in `scripts/ci.mjs` (copy the `browser(...)` pattern so it gets a free port, its own build folder and `CHROME`) and, ideally, a `test:*` script in `package.json`.

Never point a test at `local-data/` or `dist/`, and never put real data in a test.

## 7. Timing-sensitive areas under heavy CPU, and how they are handled

CI runs several heavy suites back to back on one machine (each one builds a site and drives Chrome), and the admin publish runs a full build in a child process. These are the places that used to fail on a busy machine, and what the code does about them:

| Area | What went wrong | Mitigation in the code |
|---|---|---|
| Port clashes | A port picked by `listen(0)`-then-close was taken by another process before the server bound it; `/healthz` was then answered by someone else's server. | `startServer()` waits for the server's own `Local site:` line, retries on `EADDRINUSE` with a new free port (5 attempts), then polls `/healthz` with a 90 s deadline. `E2E_PORT`, `A11Y_PORT` and `QA_PORT` are only preferences. |
| Fixed sleeps | Fixed waits were too short when the CPU was busy. | Readiness polling (`/healthz`), `until()`, and Playwright waits on URLs and selectors. |
| Proof-of-work solving in tests | A synchronous solve took seconds; meanwhile a pooled keep-alive socket expired and the next request hit `ECONNRESET`. | `solvePow()` yields to the event loop every 2000 hashes. |
| Publish and preview builds | A build takes 5–60 s depending on load. | `admin-e2e.mjs` waits up to 120 s for `flash=preview`, `flash=published` and `flash=rolledback`. |
| Admin idle timeout in the a11y suite | A 30 s idle session expired in the middle of a slow publish. | The main a11y server keeps the normal 30-minute idle timeout; only the session-timeout section uses a second server with `ADMIN_IDLE_MS=30000`, and it waits up to `IDLE_MS + 30 s` for the warning dialog and `IDLE_MS + 90 s` for the sign-out, because "timers run late under load". Autofocus checks poll for 10 s. |
| Offer-panel animation in `qa.mjs` | Measurements were taken before the slide had settled. | Short settle waits (320–350 ms) after each scroll step. |
| Two runs on one machine | Runs overwrote each other's build or QA folders. | CI names everything `.out-ci-<pid>…`, gives each suite its own data folder and `QA_ARTIFACTS_DIR`, and cleans up on exit and on signals. |
| Windows file locks | A running server briefly locks files, so a rename during the build swap fails with `EPERM`/`EBUSY`. | [src/build.mjs](../../src/build.mjs) and [server/publish.mjs](../../server/publish.mjs) retry renames and deletes up to 12 times with growing delays; the live build is never deleted before its replacement is in place. |
| Build time | Repeated compression made every build slow. | The compression cache (`OMMO_CACHE_DIR`, shared across the CI run) means an unchanged file is never compressed twice. |

If a browser suite fails only under load, first rerun it alone (`npm run test:admin`), and read the server log the helper prints on a start failure, before changing timeouts.
