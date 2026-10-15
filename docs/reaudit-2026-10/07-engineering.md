# 07: Engineering and production readiness, re-audit (SRE / principal engineer)

Re-audited 15 Oct 2026 at commit `bf431c0`, against the same benchmarks as `docs/audit-2026-10/07-engineering.md`: the Twelve-Factor App, the Google SRE production-readiness checklist, DORA capability basics, code quality, testing strategy, the data layer, build, dependencies, hosting readiness, security in the SDLC, documentation and hygiene. The owner decisions in PLAN-TO-95 §5 are not counted as gaps. In particular, a local git repo with no remote is accepted, and "hosting" means a self-contained Docker image, local scheduled backups with a restore drill, and JSON logs to stdout.

**Lab conditions.** Windows 11, Node 24.21.0, 14 logical CPUs. Seven other re-audit agents ran at the same time, and CPU sat at **100 %** during my load probe. All timings are contended local lab numbers and are pessimistic. I changed no product code, content or data.

**Method.**
- I made a production build into `.out-reaudit-eng` with a fresh throwaway `DATA_DIR` and served it on port 4197 with `NODE_ENV=production`. A second instance on port 4198 tested an absolute `SITE_DIR`.
- I ran the unit suite, the restore drill, coverage, `scripts/ci.mjs`, and a standalone admin e2e on port 4196.
- `local-data/` was not read. All temp folders were deleted afterwards. The :4173 server was not touched.

---

## 0. Measured facts (re-audit)

| Metric | 13 Oct (original) | 15 Oct (re-audit) | Source |
|---|---|---|---|
| Version control | none | **git, 4 commits on `main`** (`5eef2ea` import, then one commit per sprint: 66, 35 and 58 files). 399 tracked files, `.git` 17 MB. No remote and no tags (accepted by the owner). Working tree clean. | `git log`, `git status` |
| Unit/security tests, run alone | 58: 57 pass, 1 skip | **101: 100 pass, 0 fail, 1 skip** (POSIX-only), 58.7 s contended | `node --test tests/*.test.mjs` |
| Coverage, all loaded files | 82.0 % lines | 72.9 % lines, 75.5 % branches, 71.7 % functions. **Not comparable:** `build.mjs` is now imported (22.7 %) and widens the denominator. Per module: `forms` 13.7 → 93.2 %, `admin-media` 48.6 → 70.8 %, `admin-partners` 57.6 → 76.1 %. Still low: `admin-content` 42.9 %, `layout` 48.3 %, `components` 55.2 %. New modules: `log` 98.4 %, `backup` 95.7 %, `db` 99.9 %, `runtime-check` 100 %. | `--experimental-test-coverage` |
| Restore drill | none | **16 / 16 pass.** Backup 278 ms, restore 240 ms, 3.9 MB, 18 tables, 48 rows, schema v3. Checks: tampered backup refused, overwrite refused without `--force`, `--force` moves old data aside. | `node scripts/restore-drill.mjs` |
| Production build | blocked (41 placeholders, 114 verify flags) | **exit 0: 0 placeholders, 0 verify flags.** 45 pages. Wall time 19.1 s cold cache, 17.0 s warm (120/120 cache hits) under 100 % CPU contention. Build id **`40f3a9e6e302646b` on both runs** (deterministic). | `OCO_OUT=reaudit-eng node src/build.mjs --production` |
| Bundle | CSS 123.7 KB, JS 57.9 KB | CSS 127.5 KB, JS 71.8 KB, font 31.5 KB; `.out` 16 MB | build log |
| `/healthz` | `{"ok":true}` | `{"ok":true,"build":"40f3a9e6e302646b"}` with an `X-Request-Id` | :4197 |
| `/readyz` | none | 200 `{"checks":{"db":"ok","site":"ok","disk":"ok","diskFreeMb":28259},"build":…,"mode":"production","release":null,"uptimeS":13}`. **With an absolute `SITE_DIR` it returns 503 `site: missing index.html` while the site itself serves 200** (defect, §3 P1-1). | :4197, :4198 |
| `/metrics` | none | Prometheus text on loopback: requests by class, latency histogram, CSRF, lockouts, publish ok/failed, build info, start time. **404 when `X-Forwarded-For` is present** (correct). | :4197 |
| Access log | none | One JSON line per request: `ts, level, msg, reqId, method, path, status, ms, ip`. IP truncated to /24. **The `?email=` query is stripped.** Successful probes are not logged. The two start-up lines are still free text. | `srv.log` |
| Load probe (not a capacity test) | none | 10 concurrent, 500 requests, CPU at 100 %. `/healthz`: 199 rps, p50 45 ms, p95 83 ms. `/` (Brotli): 44 rps, p50 162 ms, p95 608 ms, 0 errors. | inline fetch loop |
| `npm run ci` (shared, contended machine) | none | **FAILED: 3 of 9 steps.** Passed: syntax (94 files), production build, restore drill, offer-scroll 28/28, SBOM, npm audit (no high+). Failed: (1) unit: `security-sprint2.test.mjs:120` hit `ECONNRESET` (it passes when run alone); (2) admin e2e 33/1, a publish click timed out after 30 s while `POST /admin/publish` took 57 s; (3) admin a11y 23/1, the session was redirected to `/admin/login` during the same slow publish. | `scripts/ci.mjs` log |
| Admin e2e, run alone right after | — | **123 / 123 pass** | `E2E_PORT=4196 E2E_OUT=reaudit-eng-e2e` |
| Docker | none | `Dockerfile`, `docker-compose.yml`, `.dockerignore`, entrypoint and `container-init.mjs` are present and reviewed. **The image has never been built:** the Docker daemon was not running for Sprint 2 or for me, and I did not start Docker Desktop. | `docker info` → pipe not found |
| CSS (same script as the original audit) | 163,083 B, 33 `!important`, 84 multi-file selectors (77 overridden by patch layers), patch layers 48 % | **171,279 B, 35 `!important`, 88 multi-file selectors (81 overridden), patch layers 52 % (89.2 KB)**. `:root` is still defined in 4 files. | `docs/audit-2026-10/scripts/eng-css.mjs` |

---

## 1. Scorecard (original → re-audit)

### Twelve-Factor

| Factor | Was | Now | Evidence / what would close it |
|---|---|---|---|
| I. Codebase | Fail | **Pass** | Local git on `main`, data and secrets ignored, a pre-commit hook refuses data files (`scripts/pre-commit.sh`). Owner decision: no remote. |
| II. Dependencies | Pass | **Pass** | 0 runtime dependencies. Lockfile v3 with integrity. `.npmrc` sets `engine-strict=true`. |
| III. Config | Pass | **Pass** | `.env.example` lists every variable, with no secret values. |
| IV. Backing services | Partial | **Partial** | SMTP and CRM sit behind adapters. SQLite is a local file in the volume. **To close:** this is by design for one replica; it closes only with the PostgreSQL path (P2-3). |
| V. Build / release / run | Partial | **Pass** | The image is the immutable code artifact, and the release gate runs inside `docker build` (`Dockerfile:24-27`). Admin publish is a content release into `/data/site`, with lock, atomic swap and releases. Caveat: the image has never been built (see Containerization). |
| VI. Stateless processes | Fail | **Partial** | All durable state is in one attachable volume (`DATA_DIR`). Rate limits, lockout counters and the busy guard are still in memory. **To close:** move limits and locks into the database (RUNBOOK §1 lists the steps). |
| VII. Port binding | Pass | **Pass** | `PORT`, `HOST`. |
| VIII. Concurrency | Fail | **Fail (accepted, documented)** | `replicas: 1` is set in compose, with a comment, and in RUNBOOK §1. It closes only with the VI and IV work. |
| IX. Disposability | Pass | **Pass** | SIGTERM drain; compose `stop_grace_period: 15s` and `init: true`. |
| X. Dev/prod parity | Partial | **Partial** | The production environment is now defined (node:24-slim container). Development is still Windows, and **the Linux image has never run**. **To close:** build and run the image once and run `npm run ci` inside it (or on a Linux runner). |
| XI. Logs | Partial | **Pass** | JSON lines to stdout with level, request id and email redaction, plus an access log. Minor: two free-text start-up lines (`server.mjs:571-575`) and the `[fatal]` lines use `console`, not `obs.logger`. |
| XII. Admin processes | Pass | **Pass** | `admin-cli` now also has `backup`, `verify`, `restore`, `purge-sessions` and `disable-partner`. |

### Google SRE production readiness

| Item | Was | Now | Evidence / what would close it |
|---|---|---|---|
| Health check | Partial | **Pass, with a defect** | `/healthz` reports the build id. `/readyz` checks the database, the site and disk. **Defect:** `createObservability` builds paths with `join(ROOT, SITE_DIR)` (`server/log.mjs:98-99`), while the server uses `resolve()` (`server.mjs:534-535`). With an absolute `SITE_DIR`, `/readyz` is a false 503 and the build id is `null` (measured on :4198). The Docker and systemd examples use the relative `../data/site`, so they are not affected. |
| Graceful shutdown | Pass | **Pass** | Unchanged. Windows hosts still get no SIGTERM. |
| Structured logs | Fail | **Pass** | See §0. |
| Metrics | Fail | **Pass** | `/metrics`, token or loopback only; nginx returns 404 for it. |
| Alerting | Fail | **Partial** | RUNBOOK §4 lists concrete alert rules, and the counters to drive them exist. No rule file and no uptime probe is configured anywhere. **To close:** ship `deploy/alerts.yml` (Prometheus or Alertmanager rules matching RUNBOOK §4) plus an uptime-probe definition, so that adding a host is configuration, not authoring. |
| SLOs / SLIs | Fail | **Partial** | Defined: 99.9 % monthly, `/api/leads` p95 < 500 ms (RUNBOOK §4). Nothing computes them: no recording rules and no error-budget policy. **To close:** add recording rules for availability and p95 from `oco_http_request_duration_seconds`, and one paragraph on the error-budget policy. |
| Capacity planning | Fail | **Fail** | No load-test script and no recorded baseline. My contended probe (44 rps on `/`) is a smoke number, not a plan. **To close:** add `scripts/load.mjs` (zero-dependency, like the probe) for `/`, `/api/leads` (with proof of work) and `/admin/login`, and record a quiet-machine baseline in the RUNBOOK. |
| Backups | Partial | **Pass** | `admin-cli backup` does `VACUUM INTO` with an integrity check, tars uploads and releases, writes a manifest and SHA256SUMS, uses `.partial` then rename, and prunes no later than lead retention. The cron, systemd and schtasks schedules are documented (RUNBOOK §5.2). Remaining: backups are **unencrypted PII**, stored by default in the same volume. Encryption and off-host copies are left to the host (RUNBOOK says use restic/age), which fits the owner's "local" decision. |
| Restore drill | Fail | **Pass** | 16/16, re-run by me. It is also a CI step. |
| DR (RPO/RTO) | Fail | **Pass** | RPO 24 h, RTO 1 h (RUNBOOK §5.1), with code-rollback-with-migration steps (§3.2). |
| Runbooks | Partial | **Pass** | RUNBOOK.md (212 lines) covers topology, deploy (Docker and systemd), upgrade, code and content rollback, logs, metrics, alerts, backup and restore, incidents (with the GDPR 72-hour clock), per-secret rotation, disk full, stuck lock, and "won't start". README and ADMIN.md are refreshed. |
| Security review | Pass | **Pass** | SECURITY-REVIEW.md is updated; there is an SBOM step. |

### DORA capability basics

| Capability | Was | Now | Evidence / what would close it |
|---|---|---|---|
| Version control | Fail | **Pass** | git; code, config, Dockerfile, nginx config and runbook are all tracked. |
| Continuous integration | Fail | **Partial** | `npm run ci` is comprehensive, and the pre-commit hook runs syntax and unit tests. But no runner triggers it on every change, and **at `bf431c0` it is red on a loaded machine.** All three failures are timing-coupled: a 30 s publish click timeout, the a11y suite's 30 s idle session against a 57 s publish, and an `ECONNRESET` in a PoW test. Each passes alone (admin e2e 123/123). This is the second recorded occurrence (`sprint4-content-log.md:149`, "reported, not chased"). **To close:** make the tests independent of publish time (wait on `/admin/publish/status` and give publish its own long timeout instead of the click timeout; give the a11y publish step a session that is not on a 30 s idle timer), and get CI green 3 times in a row on a busy machine. Also have a runner (or the pre-push hook) run `npm run ci`. |
| Test automation | Partial | **Pass** | Every suite is wired in: unit, security, SRE, privacy, admin-UX, admin e2e, admin a11y, offer scroll, QA (`--qa`), restore drill. `test:unit` globs all of them. |
| Deployment automation | Fail | **Partial** | Dockerfile and compose include an upgrade-aware entrypoint, and the RUNBOOK gives a two-command deploy. It has never been executed. **To close:** one recorded `docker compose up -d --build`, then `/readyz` 200, `create-admin` and a publish. |
| Trunk-based development | Fail (N/A) | **Partial** | A single `main`, but the history is 3 sprint-sized batches (2–4.6 k lines each). There are no small commits and no review. **To close:** small commits per change (the pre-commit hook makes this cheap), and tags for deploys (RUNBOOK §3.1 step 6). |
| Rollback | Partial | **Pass** | Code: `git checkout <tag>` and rebuild, with a documented restore path when a migration ran. Content: 5 releases, tested (unit `unit-wave2` passes). |
| Release gate | Pass | **Pass** | The production build is clean (0/0) and the gate runs in `docker build`. Note: `scripts/ci.mjs:66` still passes `--allow-placeholders`, so CI would not catch a regression. Drop the flag now that the content is clean. |

### Code quality

| Criterion | Was | Now | Evidence / what would close it |
|---|---|---|---|
| Module boundaries | Pass | **Pass** | `log.mjs`, `backup.mjs` and `runtime-check.mjs` are clean, separately tested modules; SQL stays in `db.mjs`. |
| Error handling | Pass | **Pass** | The wrapper turns uncaught handler errors into a 500 that carries the request id. Restore refuses on checksum mismatch and while the lock is held. |
| Duplication | Partial | **Partial** | The `tools/` duplicates are gone, but HTML escaping now exists **3** times (`server/server.mjs:182`, `server/privacy.mjs:138`, `src/lib/html.mjs:9`). **To close:** import `escape` from `src/lib/html.mjs` in both. |
| Dead code | Partial | **Partial** | Still present: the `LOCAL_INBOX` warning (`server.mjs:577`), the legacy `jsonl` CRM adapter (`crm-adapter.mjs:12-40`) and the `typeof P.outcomesPage` guard (`build.mjs:210`). **To close:** delete all three. |
| CSS layering | Fail | **Fail (worse)** | 171 KB (+8 KB), patch layers at 52 % (was 48 %), 81 cross-layer overrides (was 77), 35 `!important` (was 33), `:root` still in 4 files. Sprints 1 and 4 added rules to the v4 layers. **To close:** PLAN P1-5. Use one `:root` in `tokens.css`, fold v3, blueprint and v4-* into the files they patch, adopt `@layer`, and add a CI budget that fails on new `!important` or growth of cross-file selectors. |
| Config management | Pass | **Pass** | Startup checks (`server.mjs:510-523`). |
| Build hermeticity | Partial | **Pass** | Generated reports go to `reports/` (ignored), and only for builds into `dist/`. My isolated build left `git status` clean. |

### Testing strategy

| Criterion | Was | Now | Evidence / what would close it |
|---|---|---|---|
| Unit | Pass | **Pass** | 101 tests, all green when run alone. |
| Unit gaps | Partial | **Partial** | `forms` is now well covered. Still low: `admin-content` 42.9 %, `layout` 48.3 %, `components` 55.2 % (2.4 % of functions), `crm-adapter` 69.6 %. **To close:** add renderer snapshot tests for `components` and `layout`, and tests for `admin-content` save/validate paths. |
| E2E public | Pass | **Pass** | `qa.mjs` is not run here (rule). The Sprint 4 log reports 146/146. The offer-scroll suite passed 28/28 in my CI run. |
| E2E admin/partner | Pass | **Pass** | 123/123 when run alone, plus a new admin a11y suite. They are flaky under load (see CI). |
| Performance / load tests | Fail | **Fail** | None in the repo (`grep autocannon\|k6\|load` finds nothing). See the Capacity row. |
| Test isolation | Partial | **Partial** | CI uses free ports and isolated `.out-*` folders. Remaining: `qa.mjs` still hard-codes the Chrome path (`qa.mjs:52`); `qa-artifacts/` is shared and cleared at start (Sprint 2 handoff, not done); suites are timing-coupled (above). `ci.mjs` uses a fixed `.out-ci`, so two concurrent CI runs collide. |

### Data layer

| Criterion | Was | Now | Evidence / what would close it |
|---|---|---|---|
| SQLite config | Pass | **Pass** | Unchanged. Backup helpers open read-only connections. |
| Migrations | Partial | **Partial** | 3 versions, transactional, forward-only. The pre-upgrade backup is a manual RUNBOOK step (§3.1 step 2); there is no automatic backup before a pending migration. **To close:** in `openDb`, when `MIGRATIONS` has a version above the stored one, call `vacuumInto()` to `DATA_DIR/backups/pre-migration-v<N>` first. |
| Publish concurrency | Partial | **Pass** | `DATA_DIR/publish.lock` (O_EXCL, pid, stale detection) is honoured by admin publish, rollback, `build.mjs` (exit 5) and restore. It is tested. |
| Backup approach | Partial | **Pass** | See SRE. |
| Path to PostgreSQL | Partial | **Partial** | Unchanged: the repository API is still synchronous. It is not needed for one replica. |

### Build, dependencies, hosting, SDLC security, documentation, hygiene

| Criterion | Was | Now | Evidence / what would close it |
|---|---|---|---|
| Build reproducibility | Pass | **Pass** | Deterministic build id, confirmed on two runs. |
| Build speed | Partial | **Pass** | Contended: 17–19 s, against 36–43 s contended on 13 Oct. Compression is cached by content hash (120/120 hits). Sprint 2 measured 2.2 s warm on a quiet machine. Even warm, the cache-hit compression step still took 6.3 s here; worth checking whether hit verification re-reads more than it needs to. |
| Zero runtime dependencies | Pass | **Pass** | |
| Node version pinning | Fail | **Pass** | `engines ">=24.11 <25"`, `.nvmrc` 24.21.0, `engine-strict`, `runtime-check.mjs` in the server, build, CLI, CI and container init. |
| Lockfile | Pass | **Pass** | |
| Containerization / hosting | Fail | **Partial** | The design is good: two stages, non-root user, read-only root filesystem, `cap_drop: ALL`, `no-new-privileges`, loopback port, log rotation, healthcheck, release gate in the build, upgrade rebuild on start. But **it has never been built or run**, so the Linux path (LF scripts, `read_only` and the build writing to `/data`, the `SITE_DIR=../data/site` resolution) is unverified. The base image is not pinned by digest. **To close:** one recorded build and run (Docker Desktop or any Linux box), then pin `NODE_IMAGE` by digest. |
| Secret handling | Pass | **Pass** | The pre-commit hook adds secret and data refusal. |
| `.gitignore` | Partial | **Pass** | Ignores `archive/`, docs binaries, data, `.env*` and reports. The repo is 17 MB. |
| Documentation | Partial | **Pass** | README is current (Node 24 PATH, `test:unit`, Docker, RUNBOOK). RUNBOOK, ADMIN and SECURITY-REVIEW are maintained. |
| Project hygiene | Fail | **Pass** | Git exists, `tools/` is down to 23 scripts with no near-duplicates, and `archive/` is ignored. Minor: ignored leftovers in the root (`.out-admin-e2e.admin-old-*`, `.out-privacy-e2e`, `.out-admin-a11y`). |

### Open handoffs from Sprint 2 that were not applied

- **`PUBLISH_BUILD_ARGS` empty-string foot-gun.** `server/admin.mjs:83` uses `!= null`, so `PUBLISH_BUILD_ARGS=` in an env file makes production publishes render **review** markup. `.env.example` keeps the variable commented out as a workaround. This is a one-line fix.
- `QA_ARTIFACTS_DIR` for `qa.mjs` (see Test isolation).

---

## 2. Overall score: **54 → 81 / 100 (+27)**

| Group | Criteria | Pass / Partial / Fail, was | Pass / Partial / Fail, now |
|---|---:|---|---|
| Twelve-Factor | 12 | 5 / 4 / 3 | 8 / 3 / 1 |
| SRE readiness | 12 | 2 / 3 / 7 | 9 / 2 / 1 |
| DORA | 7 | 1 / 2 / 4 | 4 / 3 / 0 |
| Code quality | 7 | 3 / 3 / 1 | 4 / 2 / 1 |
| Testing | 6 | 3 / 2 / 1 | 3 / 2 / 1 |
| Data layer | 5 | 1 / 4 / 0 | 3 / 2 / 0 |
| Build / hosting / docs | 10 | 4 / 3 / 3 | 9 / 1 / 0 |
| **Total** | **59** | **19 / 21 / 19 (formula 50)** | **40 / 15 / 4 (formula 80.5)** |

Formula: Pass = 1, Partial = 0.5, Fail = 0, as a share of 59 criteria. The original 54 sat 4 points above its formula value. I did **not** carry that uplift forward, for four reasons: CI is red under load, the image is unbuilt, `/readyz` has an absolute-path defect, and the CSS regressed. Hence 81.

**Verdict:** the sprints turned an unoperable codebase into an operable one. It now has version control, a pinned runtime, JSON and access logs, metrics, a readiness probe, verified backups with a passing restore drill, a publish lock, a real runbook, and a clean release gate. What separates it from the mid-90s is proof rather than design. The container has never been built, CI is not reliably green, there is no capacity baseline, and the CSS debt grew.

---

## 3. Prioritized gaps (remaining)

### P0: launch blockers

| # | Gap | Fix | Effort |
|---|---|---|---|
| P0-1 | **The image has never been built or run.** Factors V and X, deployment automation and containerization all rest on it. | On any machine with Docker: `docker compose build && docker compose up -d`. Then `curl /readyz` (expect 200 and the build id), `create-admin`, one publish, `docker compose restart` (upgrade path no-op), and `admin-cli backup` inside the container. Record it in the RUNBOOK. Pin `NODE_IMAGE` by digest. | S |
| P0-2 | **CI is red at `bf431c0` on a loaded machine** (3 timing-coupled failures; all pass alone). A gate that fails randomly gets bypassed (`--no-verify`). | `admin-e2e.mjs:178`: click without waiting for navigation, then `waitForURL(/flash=published/, {timeout: 180000})`. In `admin-a11y.mjs`, run the publish step on a session without the 30 s `ADMIN_IDLE_MS`, or apply the short idle only to the idle sub-test. In `security-sprint2.test.mjs:120`, retry or serialise the connection that resets. Use a unique `.out-ci-<pid>` in `ci.mjs`. Target: 3 green runs in a row with other work on the machine. | S–M |

### P1

| # | Gap | Fix | Effort |
|---|---|---|---|
| P1-1 | `/readyz` returns a false 503 and `/healthz` reports `build: null` with an absolute `SITE_DIR` (`log.mjs:98-99` uses `join`; the server uses `resolve`). | Pass `dist` and `privateDir` from `server.mjs` into `createObservability({...})`, or use `resolve(ROOT, …)`. Add a unit test with an absolute path. | S |
| P1-2 | No load test or capacity baseline. | Add a zero-dependency `scripts/load.mjs` for `/`, `/api/leads` (PoW-solved) and `/admin/login` at 50 rps; record p50, p95 and errors on a quiet machine in RUNBOOK §1. | S |
| P1-3 | Alerts and SLOs exist only as prose. | Add `deploy/alerts.yml` (Prometheus rules for RUNBOOK §4, including backup age via a `oco_backup_last_success_seconds` gauge, or a file-age check) and SLO recording rules. | S |
| P1-4 | `PUBLISH_BUILD_ARGS=` (empty) makes production publish a review build (`admin.mjs:83`). | `process.env.PUBLISH_BUILD_ARGS?.trim() ? … : production ? ['--production'] : []`. | S |
| P1-5 | CSS layer debt grew (52 % patch layers, 81 overrides, 35 `!important`). | As originally planned (P1-5), plus a CI budget in `ci.mjs` that runs `eng-css`-style counts and fails on growth. | L |
| P1-6 | CI's production build still uses `--allow-placeholders` (`ci.mjs:66`). | Remove the flag; the gate is clean. | S |

### P2

| # | Gap | Fix | Effort |
|---|---|---|---|
| P2-1 | Coverage gaps: `components` (2 % of functions), `layout`, `admin-content`. | Renderer snapshot tests; `admin-content` save and validate tests. | M |
| P2-2 | No automatic pre-migration backup. | Call `vacuumInto()` before applying a pending migration. | S |
| P2-3 | Synchronous repository API (PostgreSQL path). | Only when scale-out is needed. | M |
| P2-4 | Triple `esc`; dead `LOCAL_INBOX`, `jsonl` adapter and `outcomesPage` guard. | Import `escape`; delete the dead code. | S |
| P2-5 | Batch-sized commits, no tags. | Commit per change; tag each deploy as the RUNBOOK says. | S |
| P2-6 | `qa.mjs` hard-codes the Chrome path; shared `qa-artifacts/`. | `CHROME` env and `QA_ARTIFACTS_DIR`. | S |
| P2-7 | Backups are unencrypted PII and by default sit in the same volume. | Optional `--encrypt` (AES-256-GCM with a `BACKUP_KEY`, zero dependencies), or make `--out` to a separate mount the documented default. | S–M |
| P2-8 | Start-up and `[fatal]` lines are free text. | Use `obs.logger` in the `isMain` block. | S |

---

## 4. Production-readiness checklist (was → now)

| Item | 13 Oct | 15 Oct |
|---|---|---|
| Source in version control | No | **Yes** (local; no remote, by owner decision) |
| CI runs unit + security + E2E | No | **Partial** (`npm run ci` exists and is complete; no runner; red under load) |
| `npm test` scripts cover all test files | No | **Yes** |
| Production build gate | Yes (blocking 41/114) | **Yes, clean 0/0**, and it runs in `docker build` |
| Node version pinned | No | **Yes** |
| Container image or service unit with restart policy | No | **Partial** (written, never built) |
| Reverse proxy, TLS, HSTS | Partial | **Yes** (`deploy/nginx.conf`, generated and unit-tested) |
| Production start-up checks | Yes | **Yes** |
| Secrets from environment | Yes | **Yes** (+ `.env.example`, pre-commit refusal) |
| Liveness probe | Yes | **Yes** (+ build id) |
| Readiness probe | No | **Yes** (defect with absolute `SITE_DIR`) |
| Graceful shutdown | Yes (POSIX) | **Yes** (POSIX) |
| Structured JSON logs + access log | No | **Yes** |
| Metrics | No | **Yes** (dashboards: none) |
| Alerts | No | **Partial** (rules in prose) |
| SLOs defined | No | **Yes** (not computed) |
| Load test / capacity baseline | No | **No** |
| Automated backups | No | **Partial** (tooling and schedule docs; unencrypted; off-host left to the host) |
| Restore drill recorded | No | **Yes** (16/16, in CI) |
| RPO / RTO and DR plan | No | **Yes** (24 h / 1 h) |
| Content rollback | Yes | **Yes** |
| Code rollback | No | **Yes** (git + rebuild; restore if a migration ran) |
| DB migrations versioned and transactional | Yes | **Yes** (no automatic pre-migration backup) |
| Runbook: deploy, incident, restore, rotation | No | **Yes** |
| Single-instance constraint in the deploy definition | Partial | **Yes** (`deploy.replicas: 1` + comment) |

---

## 5. Best-in-class (kept and added)

- **Everything from the original list still holds:** zero runtime dependencies, atomic fail-closed builds and publish, a single form schema, the release gate, a security review with regression tests, pre-compressed fingerprinted assets, and E2E breadth.
- **New: backup tooling better than most products of this size.** It is zero-dependency, does a consistent `VACUUM INTO`, writes manifests with row counts and SHA-256 per file, and refuses to restore a tampered backup, onto an existing database without `--force`, or under the publish lock. A restore never deletes anything (it moves data to `pre-restore-*`). The 16-check drill runs in CI.
- **New: privacy-aware observability.** Request ids propagate from nginx, IPs are truncated, queries and emails are redacted, there are no bodies, cookies or UAs in logs, `/metrics` is loopback- or token-only, and readiness names the failing check.
- **New: a cross-process publish lock** honoured by admin publish, rollback, hand-run builds (exit 5) and restore, with stale-lock recovery.
- **New: an upgrade-aware container entrypoint** that rebuilds the live site from published content with the new templates, and keeps the old site if the build fails.
- **New: a hardened compose file:** read-only root filesystem, `cap_drop: ALL`, `no-new-privileges`, loopback port, log rotation, `init`, and the replica constraint stated where an operator would change it.
- **New: a deterministic build id** that flows from the build into `/healthz`, `/readyz` and `oco_build_info`, so "what is live" has one answer.
