# 07: Engineering and production readiness (SRE / principal engineer)

Audited 13 Oct 2026 against: the Twelve-Factor App, the Google SRE production-readiness checklist, DORA capability basics, code quality, testing strategy, the data layer, build, dependencies, hosting readiness, security in the SDLC, documentation and project hygiene.
All numbers are **local lab measurements** on the audit workstation (Windows 11, Node 24.21.0). Other audit agents were running at the same time, so CPU was contended and absolute timings are pessimistic. I did not change any product code, content or data. Builds ran in isolation with `OCO_OUT_DIR` against a **copy** of `oco.db` under `docs/audit-2026-10/scripts/eng/`; the outputs were deleted afterwards and only the logs are kept. Helper scripts: `scripts/eng-css.mjs` and `scripts/eng-brotli-time.mjs`.

---

## 0. Measured facts

| Metric | Value | Source |
|---|---|---|
| Server code | 4,776 lines in 27 files (`server/`, including admin and partner assets) | `wc -l`. Largest files: `db.mjs` 523, `admin.mjs` 452, `server.mjs` 421, `admin-views.mjs` 318 |
| Build + libraries | `build.mjs` 429 lines, `src/lib/` 517 lines | `wc -l` |
| Templates | 2,963 lines in 11 files (largest: `pages-services.mjs` 529) | `wc -l` |
| Client JS | 1,148 lines in 7 files (`ui.js` 544). Vendor: GSAP and ScrollTrigger 3.13.0, self-hosted | `src/assets/js`, `src/assets/vendor/README.txt` |
| CSS source | **16 files, 2,051 lines, 163,083 B** | `src/assets/css/*.css` |
| Content (seed) | 15 JSON files, 4,746 lines | `content/` |
| Tests | 2,387 lines: unit 633 + wave2 439 + security 158; `qa.mjs` 834; `admin-e2e.mjs` 323 | `tests/` |
| Unit/security run | **58 tests: 57 pass, 0 fail, 1 skipped** (SR-02 is POSIX only). Wall time 22.8 s | `node --test tests/*.test.mjs` |
| Unit line coverage | **82.0 % lines, 70.9 % branches, 75.3 % functions** of the modules that are loaded | `--experimental-test-coverage` |
| E2E checks | `qa.mjs`: 125 `check(` call sites; the last report shows **137/137 checks pass** (13 Oct 09:34Z) in Chrome at 3 viewports plus Edge. `admin-e2e.mjs`: 73 checks | `docs/QA-REPORT.md:3-5` |
| Review build | **39.9 s and 43.2 s** wall time (51 pages, 62 text files pre-compressed). The build reports 35.6 s internally | `scripts/eng/build1.log`, `build2.log` |
| Brotli share of the build | Brotli q11 on the 62 files: **57.5 s CPU standalone** (contended); gzip −9: 1.1 s. Rendering plus checks finish in under 3.1 s, because the blocked production build exits at 3.1 s, just before compression | `scripts/eng-brotli-time.mjs`, `buildp.log` |
| Production build | **Blocked (exit 2): 41 placeholders, 114 verify flags.** The release gate works | `buildp.log` |
| Bundle | CSS 123.7 KB minified, **20.5 KB Brotli**. JS 57.9 KB, 15.8 KB Brotli. Hero media 12 MB of the 17 MB `dist/` | build log |
| Server cold start to `/healthz` 200 | 3.86 s (contended) | port 4199, own instance |
| Runtime dependencies | **0**. Dev: `playwright-core` 1.63.0 and `axe-core` 4.14.0, locked with sha512 integrity | `package.json`, `package-lock.json` |
| Folder sizes | `docs/` **168 MB** (`repositioning` 87 MB, `product-review` 51 MB). `archive/` **47 MB, 598 files**. `qa-artifacts/` 17 MB. `.out-admin-e2e/` 17 MB | `du -sh` |

### CSS bundle composition (concatenation order is `src/build.mjs:70`)

| Layer | Bytes | Rules | `!important` | `@media` |
|---|---:|---:|---:|---:|
| tokens / base / layout | 13,358 | 87 | 6 | 10 |
| components | 50,040 | 434 | 3 | 21 |
| pages, pages-services, pages-org | 15,086 | 157 | 2 | 16 |
| **v3** | 5,928 | 68 | 0 | 7 |
| **blueprint** | 19,416 | 189 | 2 | 10 |
| **v4-\*** (7 files: offer, services, org, proof, platform, viewport, type) | 59,255 | 463 | 20 | 49 |
| **Total** | **163,083** | **1,398** | **33** | **113** |

There are 1,308 distinct selectors. **84 selectors are defined in more than one file, and 77 of those are re-declared by a later v3, blueprint or v4 layer.** Examples: `.band--midnight`, `.band--navy` and `.band--deep` each appear in 5 files (base, layout, components, blueprint, v4-platform). `:root` appears in 4 files (tokens, blueprint, v4-viewport, v4-type). `.hero` and `.phero` each appear in 4 files. The v3, blueprint and v4 layers are **48 % of the CSS bytes** (84.6 KB). They are patch layers ordered by history, not by architecture, so a visual property can only be found by reading the whole cascade.

---

## 1. Scorecard

### Twelve-Factor

| Factor | Result | Evidence |
|---|---|---|
| I. Codebase (one repo, many deploys) | **Fail** | The folder is not a git repository (`README.md:5`). There is no history, no branches and no tags. |
| II. Dependencies (declared, isolated) | **Pass** | Zero runtime dependencies. Dev dependencies are locked with integrity hashes. |
| III. Config in env | **Pass** | 17 environment variables (`DATA_DIR`, `PORT`, `HOST`, `TRUST_PROXY`, `*_SECRET`, `SMTP_*`…), documented in `ADMIN.md:110-125`. Production fails fast without `DOWNLOAD_SECRET` (`server.mjs:372-375`). |
| IV. Backing services as attached resources | **Partial** | SMTP and the CRM sit behind adapters (`crm-adapter.mjs`, `mailer.mjs`). SQLite is a local file, so it is not attachable. |
| V. Build, release, run separated | **Partial** | The build is separate and atomic (`build.mjs` swaps `.tmp` into place) and publish keeps numbered releases. But the **running server performs builds** (admin publish spawns `build.mjs`, `publish.mjs:59-73`), and no immutable code artifact exists. |
| VI. Stateless processes | **Fail** | State lives on local disk and in memory: SQLite, `uploads/`, `releases/`, `dist/`, `events.jsonl`, in-memory rate limiters and the publish lock (`publish.mjs:97`, SR-17). |
| VII. Port binding | **Pass** | `PORT` and `HOST` (`server.mjs:381-382`). |
| VIII. Concurrency (scale out) | **Fail** | One instance only, by design (SR-17 "Accepted for launch"). |
| IX. Disposability | **Pass** | SIGTERM/SIGINT drain with a 10 s cap; the process exits on `uncaughtException`/`unhandledRejection` so a supervisor can restart it (`server.mjs:403-414`). Cold start is 3.9 s. |
| X. Dev/prod parity | **Partial** | The same Node server runs in both, but there is no defined production environment (no container, no host). Development is Windows; the docs assume POSIX in production. |
| XI. Logs as event streams | **Partial** | Logs go to stdout/stderr, which is correct, but they are free text with `[prefix]`, have no levels or JSON, and there is **no request/access log**. |
| XII. Admin processes | **Pass** | `server/admin-cli.mjs` (`create-admin`, `reset-password`, list) uses the same code and database. |

### Google SRE production readiness

| Item | Result | Evidence |
|---|---|---|
| Health check | **Partial** | `/healthz` returns `{"ok":true}` (`server.mjs:265-268`). It is liveness only: no readiness probe for the database or `dist/`, and no build/version id. |
| Graceful shutdown | **Pass** | `server.mjs:405-414`. Note: Windows does not deliver SIGTERM, so there is no clean stop on a Windows host. |
| Structured logs | **Fail** | Free-text `console.*`. There is no correlation id and no access log. Lead logs carry the reference and grade but no PII (good). |
| Metrics | **Fail** | No metrics endpoint, counters or latency histograms (`grep metric\|prometheus` returns nothing). |
| Alerting | **Fail** | Only lead-notification email exists. There is no alerting on errors, 5xx, publish failures, `account.locked` (recommended by SR-12) or disk usage. |
| SLOs / SLIs | **Fail** | None are defined. There are no availability or latency targets and no error budget. |
| Capacity planning | **Fail** | No load test. Single process; Brotli at request time is avoided by pre-compression (good). `events.jsonl` is capped at `EVENTS_MAX_MB=50`. |
| Backups | **Partial** | A `VACUUM INTO` one-liner is documented (`ADMIN.md:127-135`). There is no script, schedule, off-host copy, encryption or retention. The checklist item "test a restore before launch" is still open (`SECURITY-REVIEW.md:77`). |
| Restore drill | **Fail** | None has been recorded. |
| Disaster recovery (RPO/RTO) | **Fail** | Not defined. The only DR asset is 5 site releases (`KEEP_RELEASES=5`, `publish.mjs:14`) on the **same disk**. |
| Runbooks | **Partial** | `ADMIN.md` covers run, accounts, publish/rollback, leads, retention, env and backup. It lacks deploy, upgrade, migration rollback, incident response, log locations, on-call, secret rotation steps and a "server will not start" guide. |
| Security review before launch | **Pass** | `SECURITY-REVIEW.md` has 20 findings, 10 fixed with tests, and a production hardening checklist. |

### DORA capability basics

| Capability | Result | Evidence |
|---|---|---|
| Version control | **Fail** | Not a git repository. Code history exists only as folder snapshots in `archive/v1…v6-pre-backend`. |
| Continuous integration | **Fail** | No CI config (`.github/` and others absent). |
| Test automation | **Partial** | The tests are strong (58 unit/security, 137 E2E, 73 admin E2E), but nothing runs them automatically. **`npm run test:unit` omits `tests/security.test.mjs`** (`package.json:17`), so the 9 security regression tests only run if someone globs `tests/*.test.mjs`. |
| Deployment automation | **Fail** | No deploy script, container, IaC or service unit. `docs/nginx-snippet.conf` exists, with the `/api` proxy lines commented out. |
| Trunk-based development | **Fail (N/A)** | There is no VCS. |
| Rollback | **Partial** | Content/site rollback is excellent: atomic swap, 5 releases, tested (`unit-wave2` "a failed build keeps the live site…rolled back"). Code rollback is impossible without VCS. |
| Release gate | **Pass** | `--production` refuses placeholders and verify flags (measured: blocked, exit 2). |

### Code quality

| Criterion | Result | Evidence |
|---|---|---|
| Module boundaries | **Pass** | `db.mjs` owns all SQL behind a repository API (`db.mjs:1-3`). Admin is split by domain (leads, partners, content, media, views, http). One form schema drives both HTML and server validation (`src/lib/form-schema.mjs`). |
| Error handling | **Pass** | Generic 500 `server_error` for anonymous users. Builds fail closed. Windows rename retries (`build.mjs`, `publish.mjs:17`). The JS bundle is syntax-checked at build. |
| Duplication | **Partial** | HTML escaping exists twice (`server/server.mjs:125`, `src/lib/html.mjs:9`). `tools/overflow*.mjs` (3 copies) and `_hash*.mjs` (2) are near-duplicate scratch scripts. |
| Dead code | **Partial** | Retired paths are still in code: `LOCAL_INBOX` warning (`server.mjs:419`), the `jsonl` CRM adapter (63 % covered), and `typeof P.outcomesPage === 'function'` guard (`build.mjs`). 9.3 MB in `archive/dead-code`. |
| CSS layering | **Fail** | 16 files; v3, blueprint and v4 patch layers are 48 % of the bytes. 77 selectors are overridden across layers, there are 33 `!important`, and `:root` is redefined in 4 files (see §0). |
| Config management | **Pass** | Environment-driven with documented defaults and production start-up warnings (`server.mjs:376-380`). |
| Build hermeticity | **Partial** | A non-isolated build **writes into `docs/`** (`build.mjs:272` CONTENT-STATUS.md, `:366` nginx-snippet.conf). `qa.mjs` writes `docs/QA-REPORT.md`. |

### Testing strategy

| Criterion | Result | Evidence |
|---|---|---|
| Unit | **Pass** | 82 % line coverage of loaded modules. `auth`, `multipart`, `security-headers`, `case-schema`, `content-source` and `form-schema` are at 100 % of lines. |
| Unit gaps | **Partial** | Weak modules: `forms.mjs` 13.7 %, `admin-content.mjs` 42.9 %, `admin-media.mjs` 48.6 %, `layout.mjs` 49.6 %, `components.mjs` 55.6 %, `admin-partners.mjs` 57.6 %. `build.mjs`, `pages-*.mjs` and all client JS are not in unit coverage (only E2E covers them). |
| E2E (public) | **Pass** | `qa.mjs` crawls every sitemap page, checks overflow at 3 viewports, runs axe-core WCAG 2.2 AA, consent gating, keyboard nav, no-JS and reduced motion, form submission, CSP/console errors, 4xx/5xx and a banned-term/client-name leak check. Edge gets a smoke test. |
| E2E (admin/partner) | **Pass** | `admin-e2e.mjs` covers sign-in, forced password change, session rotation, cookie flags, CSRF/cross-site refusal, validation, draft → preview → publish → rollback, the lead lifecycle and CSV, partner isolation (404 on another partner's file) and the access log. |
| Performance / load tests | **Fail** | None. `QA-REPORT` reports only local navigation timings. |
| Test isolation | **Partial** | `qa.mjs` uses a fixed port 4174 (collision risk, per the brief). E2E needs a hard-coded Chrome path (`qa.mjs:51`). |

### Data layer

| Criterion | Result | Evidence |
|---|---|---|
| SQLite configuration | **Pass** | WAL, `foreign_keys=ON`, `busy_timeout=5000`, `synchronous=NORMAL` (`db.mjs:217-218`). Files are 0600 on POSIX. |
| Migrations | **Partial** | Versioned, append-only, each in a transaction, tracked in `migrations` (`db.mjs:13, 225-233`). 2 versions so far. No down migrations; no pre-migration backup step. |
| Publish concurrency | **Partial** | An in-process `busy` lock means one build at a time (`publish.mjs:97-100`). It is not safe across processes: a hand-run `npm run build` and an admin publish **both swap `dist/`**, and the hand-run build creates no release record. |
| Backup approach | **Partial** | `VACUUM INTO` is the right primitive, but it is manual only (see SRE). |
| Path to PostgreSQL | **Partial** | The repository API isolates the SQL (good). Ids are `INTEGER AUTOINCREMENT` and times are epoch ms (portable). `node:sqlite` is synchronous, so the API would have to become async, which touches every caller. |

### Build, dependencies, hosting, SDLC security, documentation, hygiene

| Criterion | Result | Evidence |
|---|---|---|
| Build reproducibility | **Pass** | Content-hashed asset names; no network; atomic swap; deterministic concatenation order. |
| Build speed | **Partial** | 36–43 s, of which Brotli q11 is about 85–90 %. Every admin publish pays this cost (publish timeout is 5 min, `publish.mjs:59`). |
| Zero runtime dependencies | **Pass** | Only the Node built-ins (`node:sqlite`, `node:http`, `node:tls`, `node:crypto`). |
| Node version pinning | **Fail** | `engines: ">=20"` (`package.json:7`), but the code needs `node:sqlite` (Node ≥22.13 unflagged; the docs say Node 24, `ADMIN.md:3`). There is no `.nvmrc` or `.node-version`. A Node 20 host fails at import. |
| Lockfile | **Pass** | lockfileVersion 3 with integrity hashes. |
| Containerization / hosting | **Fail** | No Dockerfile, compose file, systemd unit, PM2 config or IaC. No hosting target is chosen. The static `_headers` and `_redirects` files and the nginx snippet are generated (good groundwork). |
| Secret handling | **Pass** | No secrets in code (grep). Secrets come from the environment. Production warns when the session secrets are missing (SR-11). |
| `.gitignore` | **Partial** | It correctly ignores `local-data/` (PII), `private/`, `dist/`, `.out-*/`, `node_modules/` and `qa-artifacts/`. It does **not** exclude `archive/` (47 MB) or the image-heavy `docs/` (168 MB), so a `git init` would commit about 215 MB of binaries. |
| Documentation | **Partial** | `ADMIN.md` (146 lines) and `SECURITY-REVIEW.md` (97) are high quality. **`README.md` is stale**: it says the mock CRM writes `leads.jsonl`, lists the retired `/__local/leads`, gives `test:unit` as the only unit test, and has a structure tree without `server/admin*` or `publish`. |
| Project hygiene | **Fail** | No VCS. `archive/` has 9 snapshot copies (47 MB). Stray build outputs sit at the root (`.out-admin-e2e/` 17 MB, `.out-*.private`, `private/`). There are 27 ad-hoc `tools/` scripts, including `overflow2/3.mjs` and `_hash4.mjs`, and `archive/dead-code/undefined-screenshots`. |

---

## 2. Overall score: **54 / 100**

**Verdict:** the application code is well above average: clean boundaries, zero dependencies, fail-closed builds, tested publish and rollback, and a serious security review. But it is **not operable in production yet**. There is no version control, no CI, no deploy artifact, no observability, no backup automation and no DR plan, so it falls short of DORA and SRE readiness. Most of the gaps are S/M effort.

---

## 3. Prioritized gaps

### P0: launch blockers

| # | Gap | Fix | Effort |
|---|---|---|---|
| P0-1 | **No version control.** No history, review, blame or code rollback (`README.md:5`). | `git init`. Extend `.gitignore` with `archive/`, `docs/**/*.png`, `docs/**/*.mp4` and `qa-artifacts/` (or move binaries to LFS or a share). First commit = current tree. Push to the Indegene org remote with branch protection. | S |
| P0-2 | **No CI; the security tests are not in the npm script.** | Fix `package.json:17` to `node --test tests/*.test.mjs`. Add a pipeline: `npm ci` → unit/security → `build --production --allow-placeholders` → `admin-e2e` (headless Chrome) → `qa.mjs` with `QA_PORT` set. Make it a required check on main. | S–M |
| P0-3 | **No deployable artifact or host definition; Node version not pinned.** | Set `engines: ">=24 <25"`, add `.nvmrc` (24.21.0), and add a startup assertion on `process.versions.node`. Add a Dockerfile (node:24-slim, non-root user, `DATA_DIR` volume, `HEALTHCHECK /healthz`) **or** a systemd unit with `Restart=always`. Document the topology: nginx/TLS → Node on 127.0.0.1, `TRUST_PROXY=1`. | M |
| P0-4 | **Backups are manual; no restore drill; no RPO/RTO.** | Add `server/admin-cli.mjs backup` (VACUUM INTO + tar of `uploads/` and `releases/`, timestamped). Schedule it nightly to encrypted off-host storage, kept for the lead-retention period. Run and record a restore drill. State RPO 24 h / RTO 4 h (or the agreed values) in ADMIN.md. | M |
| P0-5 | **No observability or alerting.** You cannot tell whether forms are failing. | JSON log line per request (ts, method, path, status, ms, request id, no PII). Count 5xx, lead accept/reject, publish ok/fail and lockouts. Add an external uptime probe on `/healthz` and log-based alerts on 5xx rate, publish failure, `account.locked` and lead-pipeline errors. Define the SLOs: availability 99.9 % monthly, `/api/leads` p95 < 500 ms. | M |

### P1

| # | Gap | Fix | Effort |
|---|---|---|---|
| P1-1 | `/healthz` is liveness only and has no version. | Add `/readyz`: `SELECT 1` on the database, `dist/index.html` exists, free disk above a threshold. Include the build hash and release id in `/healthz`. | S |
| P1-2 | Build takes 36–43 s, about 85–90 % of it Brotli q11; this is publish latency for editors. | Use Brotli q9–10 for HTML (similar ratio, about 10× faster), or cache `.br` by content hash so unchanged assets and pages are not recompressed. Target a build under 10 s. | S |
| P1-3 | Two writers to `dist/` (hand-run build vs admin publish); the lock is per-process (`publish.mjs:97`). | Use a lock file (`DATA_DIR/publish.lock` with pid) honoured by `build.mjs` when the target is the live dir. In production, forbid hand builds into the live `SITE_DIR` (runbook rule). | S |
| P1-4 | Runbook gaps. | Add these sections to ADMIN.md: Deploy/upgrade (including migration and code rollback), Incident response (symptoms → checks → actions), Log locations, Secret rotation steps, "Server will not start", Disk full, Restore. Refresh the stale README. | M |
| P1-5 | CSS layer debt (48 % of the bytes are patch layers; 77 cross-layer overrides; `:root` defined 4×). | Put a single `:root` in `tokens.css`. Fold v3, blueprint and v4-* into the components/pages files they patch. Adopt `@layer tokens, base, components, pages, utilities`. Run `tools/css-usage.mjs` to prune. Add a CI budget (CSS at most 20 KB Brotli; no new `!important`). | L |
| P1-6 | Single-instance state (SR-17) is not written down as an operational constraint. | Document "replicas = 1" in the deploy definition. List the steps for scaling out: limits and lock in the database, shared `DATA_DIR`, or object storage for `dist/` and `uploads/`. | S |
| P1-7 | Build and QA write into `docs/` (`build.mjs:272, 366`; `qa.mjs` → `QA-REPORT.md`). | Write generated reports to `reports/` (git-ignored) or only behind a flag. Keep `docs/` hand-authored. | S |

### P2

| # | Gap | Fix | Effort |
|---|---|---|---|
| P2-1 | Low unit coverage of the templates and admin-content, media and partners modules. | Add renderer snapshot tests for `components.mjs`, `forms.mjs` and `layout.mjs`. Add tests for media upload refusals and partner CRUD. | M |
| P2-2 | No load or capacity test. | A k6 or autocannon script for `/`, `/api/leads` and `/admin/login` at 50 rps, with the results recorded as a capacity baseline. | S |
| P2-3 | PostgreSQL path: the repository API is synchronous. | When needed, make the repository API async (or wrap SQLite calls in a promise now) so a `pg` implementation can be dropped in. Add a pre-migration auto-backup. | M |
| P2-4 | Project hygiene. | Delete or zip `archive/` once git exists. Remove `.out-*` and `private/` stray outputs from the root. Delete `tools/overflow2/3.mjs` and `_hash*.mjs`. Remove the retired `LOCAL_INBOX` and jsonl adapter after the cut-over. | S |
| P2-5 | Duplicated `esc` in `server.mjs:125`. | Import `escape` from `src/lib/html.mjs`. | S |
| P2-6 | GSAP licence acceptance is pending (`vendor/README.txt`). | Get Legal sign-off and record it in the README. | S |

---

## 4. Production-readiness checklist

| Item | Status |
|---|---|
| Source in version control with protected main | No |
| CI runs unit + security + E2E on every change | No |
| `npm test` scripts cover all test files | No (security.test.mjs missing) |
| Production build gate (no placeholders) | **Yes** (currently blocking: 41 / 114) |
| Node version pinned (`engines`, `.nvmrc`) | No |
| Container image or service unit with restart policy | No |
| Reverse proxy, TLS and HSTS config | Partial (generated nginx snippet; `/api` proxy commented out) |
| `NODE_ENV=production` start-up checks | **Yes** |
| Secrets from environment / secret store | **Yes** (warnings when missing) |
| Liveness probe | **Yes** (`/healthz`) |
| Readiness probe (database, disk) | No |
| Graceful shutdown | **Yes** (POSIX) |
| Structured JSON logs + access log | No |
| Metrics + dashboards | No |
| Alerts (5xx, publish failure, lockouts, uptime) | No |
| SLOs defined | No |
| Load test / capacity baseline | No |
| Automated, off-host, encrypted backups | No |
| Restore drill recorded | No |
| RPO / RTO and DR plan | No |
| Content rollback (releases) | **Yes** (5 releases, tested) |
| Code rollback | No (no VCS or artifacts) |
| DB migrations versioned and transactional | **Yes** |
| Runbook: run / accounts / publish / leads / env / backup | **Yes** (`ADMIN.md`) |
| Runbook: deploy, incident, restore, rotation | No |
| Security review + hardening checklist | **Yes** (`SECURITY-REVIEW.md`; real bot verifier still open) |
| Zero runtime dependencies / locked dev deps | **Yes** |
| Single-instance constraint documented in the deploy definition | Partial (only in SR-17) |

---

## 5. Already best-in-class

- **Zero runtime dependencies.** The whole stack (HTTP, SQLite, SMTP/TLS, scrypt, multipart) is on Node built-ins, so there is almost no supply-chain attack surface.
- **Atomic, fail-closed builds and publish.** Output is built in `.tmp`, checked (links, anchors, JS syntax, schema, placeholders), and swapped in only on success, with Windows lock-retry. Admin publish keeps 5 releases with a baseline, rollback is tested, and a failed build never goes live.
- **A single source of truth for forms.** `form-schema.mjs` renders the HTML constraints and validates on the server, and a unit test checks that the regexes compile in both `v` and `u` modes.
- **The release gate.** `--production` refuses unresolved placeholders and verify flags, and the build lists them with owners.
- **A security review with regression tests** (SR-01…SR-10 fixed, each with a named test) and a written hardening checklist.
- **Pre-compressed assets with immutable fingerprinted caching**, plus generated `_headers`, `_redirects` and an nginx config, so the site is ready for static hosting.
- **E2E breadth.** Two browsers, three viewports, axe WCAG 2.2 AA, no-JS, reduced motion, consent gating, a leak check for client names, and full admin and partner journeys including authorization isolation.
- **A clean data layer.** One module owns all SQL, migrations are versioned and transactional, WAL is on, and data files are owner-only.
