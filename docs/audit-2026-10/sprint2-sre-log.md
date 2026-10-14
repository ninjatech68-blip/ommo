# Sprint 2: SRE / DevOps log (production engineering)

Date: 14 Oct 2026. Scope: PLAN-TO-95 §3 Sprint 2, SRE rows and the Docs runbook row. Owner decisions in §5 apply: no dependency on Indegene inputs, and a **local** git repository for this folder is approved (no remote, never pushed). Evidence: 07-engineering P0-1…5, P1-1…4, P1-6, P1-7, P2-4; 03-security #5, #6, #7, #9 (runbook part), #15.

Environment: Windows 11, Node 24.21.0 (portable), 14 logical CPUs. The security squad and other squads were editing `server/` and running browsers at the same time, so timings are indicative. I did not stop the server on :4173, did not run a build into `dist/`, and read `local-data/` only (one backup was written to `local-data/backups/`, which the brief allows).

## Summary

| # | Deliverable | Status | Evidence |
|---|---|---|---|
| 1 | Local git repo, `.gitignore`, initial commit, data/secret scan | Done | Commit `5eef2ea` "Initial import of the practice site": 348 files, 19 MB (was 240 MB of `docs/` + 47 MB `archive/` before ignores). Scan below. |
| 2 | CI (`npm run ci`), `test:unit` covers all `*.test.mjs`, pre-commit hook | Done | `scripts/ci.mjs`, `scripts/pre-commit.sh`, `scripts/hooks/pre-commit` (installed with `git config core.hooksPath scripts/hooks`). |
| 3 | Node pin | Done | `engines ">=24.11 <25"` (package.json + lock root), `.nvmrc` 24.21.0, `server/runtime-check.mjs` called by build, CLI, CI, container init. **Server: handoff.** |
| 4 | Docker | Done (not built here) | `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `.env.example`, `scripts/docker-entrypoint.sh`, `scripts/container-init.mjs`. The Docker daemon was not running and I did not start Docker Desktop on this machine; the entrypoint logic was run outside Docker (seed, current, upgrade-rebuild all verified). |
| 5 | Backup / verify / restore + drill | Done | `server/backup.mjs`, `admin-cli backup|verify|restore`, `scripts/restore-drill.mjs`: **16/16 pass**. Real backup of `local-data` verified. |
| 6 | Observability | Done (module). **Server wiring: handoff.** | `server/log.mjs`; integration proven against the real `createHandler` (below). |
| 7 | Build speed, publish lock, reports out of docs/ | Done | 9.2 s → 5.5 s cold / 2.2 s warm. Lock in `publish.mjs` + `build.mjs` (exit 5). `reports/` (git-ignored). |
| 8 | nginx generator + reference config | Done | `src/lib/nginx-conf.mjs` → `reports/nginx-site.conf` on every build into `dist/`; `deploy/nginx.conf`. |
| 9 | Runbook | Done | `docs/backend/RUNBOOK.md`; README and ADMIN.md updated. |
| 10 | Hygiene | Done | `tools/_hash.mjs`, `_hash4.mjs`, `overflow2.mjs`, `overflow3.mjs` deleted (no references); 14 stale root `.out-*` folders deleted; `archive/` kept, git-ignored. |

## 1. Git

- `git init -b main`, repo-local `core.autocrlf=false` and `.gitattributes` (`* text=auto eol=lf`, `*.sh eol=lf`, binaries marked) so shell scripts stay LF for the Linux image. No remote is configured (`git remote -v` is empty).
- `.gitignore`: `node_modules/`, `dist/`, `dist.tmp*/`, `dist.old-*/`, `dist.admin-*/`, `.out-*/`, `.cache/`, `reports/`, `local-data/`, `data/`, `*.db`/`-wal`/`-shm`, `*.jsonl.bak`, `.env*` (except `.env.example`), keys, `private/`, `qa-artifacts/`, `archive/`, `docs/**/*.png`, `docs/**/*.mp4`, `docs/**/shots/`, `*.log` (except the audit evidence logs under `docs/audit-2026-10/scripts/`).
- **`private/`** holds only `downloads/case-study-compendium.pdf`, which `src/build.mjs` generates on every build (line "writeFileSync(join(d.gate === 'open' ? dlDir : privateDir, d.file), pdf)"). It is output, not input, so it is ignored.
- **Staged-file scan before the first commit:** no file named or shaped like a database, WAL, lead archive, `.env` or key; no file with the SQLite header; no private keys, AWS/Stripe/GitHub/Slack token patterns, or `secret|password|token = "<16+ chars>"` assignments. E-mail addresses found are test or example values (`*@example.com`, `*@examplepharma.com`, `*@oco.local`, `x@y.io`), GSAP's licence contact and the public `privacyofficers@indegene.com`. The one `.jsonl` (`docs/audit-2026-10/scripts/out/perf-runs.jsonl`) is performance timings. Largest tracked files are the hero videos (12 MB in `src/assets/media/`, needed by the build).
- Note: `docs/case-library/` and the audit docs mention internal client names in prose (pre-existing, local repo only). If this repository is ever pushed anywhere, review that first.

## 2. CI and pre-commit

`npm run ci` (`scripts/ci.mjs`): syntax check of every `.mjs` (parallel) → `node --test tests/*.test.mjs` → production build `--production --allow-placeholders` into `.out-ci` with an empty throwaway `DATA_DIR` → restore drill → admin e2e (free port) → offer-scroll e2e on `.out-ci` (free port) → SBOM → `npm audit --audit-level=high` (warn-only when the registry is unreachable). `npm run ci:full` adds a separate isolated **review** build and `qa.mjs` on it (QA checks review-only pages). Builds share one compression cache. `.out-ci` is deleted afterwards.

| CI step (run 1, shared tree, 14 Oct) | Result | Time |
|---|---|---|
| syntax (86 files) | pass | 28.6 s (sequential; now 8 in parallel) |
| unit + security + SRE | pass | 8.4 s |
| production build (isolated) | pass | 4.5 s |
| restore drill | pass | 1.2 s |
| admin + partner e2e | **fail 4/50** (security squad WIP, see §11) | 72.6 s |
| offer-scroll e2e | pass 28/28 | 17.8 s |
| qa.mjs | **fail** "All sitemap pages return 200" (shared tree; see §11) | 239 s |
| npm audit | pass, no high+ advisories | 6.7 s |

The pre-commit hook refuses staged data and secret files (`local-data/`, `private/`, `qa-artifacts/`, `*.db*`, `.env*`, keys) and secret-looking additions, runs `node --check` on staged modules, then the unit suite (dot reporter). Measured 30 s on a loaded machine (8 s for the suite alone when quiet). Bypass: `git commit --no-verify`, documented with "then run `npm run ci`".

`npm run test:unit` is now `node --test tests/*.test.mjs` (Node expands the glob itself, so it works under cmd.exe too). It includes `security.test.mjs` (audit P0-2) and the new `sre.test.mjs`. Unit total: **71 tests, 70 pass, 1 skipped (POSIX-only), 0 fail, 8 s.**

## 3. Node pin

`package.json` and `package-lock.json` root: `"engines": { "node": ">=24.11 <25" }`. `.nvmrc`: `24.21.0`. `server/runtime-check.mjs` exports `checkRuntime(version)` and `assertRuntime()` (exits 1 with a clear message; `OCO_SKIP_NODE_CHECK=1` downgrades to a warning). Called from `src/build.mjs`, `server/admin-cli.mjs` (when run as a program), `scripts/ci.mjs`, `scripts/container-init.mjs`. Tested: 24.11.0/24.21.0/24.99.1 accepted; 20.18, 22.13, 24.10.9, 25.0, 26.1 rejected.

## 4. Docker

- `Dockerfile`: two stages on `node:24-slim` (`NODE_IMAGE` build arg so it can be pinned by digest). Stage 1 copies only `package*.json`, `.nvmrc`, `server/`, `src/`, `content/`, `scripts/` and runs the **production build** into `/app/site-image` (`BUILD_FLAGS`, default `--production`: the release gate fails the image build). Stage 2: `NODE_ENV=production`, `DATA_DIR=/data`, `SITE_DIR=../data/site` (the server joins `SITE_DIR` to `/app`, so this lands in the volume), `TRUST_PROXY=1`, code owned by root, `USER node`, `VOLUME /data`, `HEALTHCHECK` on `/healthz` using Node's `fetch` (no curl in slim), `ENTRYPOINT` runs `container-init.mjs` then `exec`s the server.
- `scripts/container-init.mjs`: first start copies the image site into `/data/site`; after an image upgrade (image build id differs from `/data/.image-build`) it rebuilds `/data/site` from the **published** database content with the new templates through `src/build.mjs` (lock + atomic swap; on failure the old site stays and the error is logged). Verified outside Docker: seed 0.5 s, "current" no-op, upgrade rebuild 5.0 s.
- `docker-compose.yml`: one service, `deploy.replicas: 1` with a comment why, `init: true` (reaps publish build children), `read_only: true` + `/tmp` tmpfs, `cap_drop: ALL`, `no-new-privileges`, port published on `127.0.0.1` only, named volume for `/data`, json-file log rotation 10 × 20 MB, `stop_grace_period: 15s`.
- `.env.example`: every variable read by server, build and tools (60+, including the security squad's MFA, bot-check and timeout settings), grouped and explained, **no values for secrets**. Optional variables are commented out on purpose: compose passes `VAR=` as an empty string, and `server/admin.mjs` treats an empty `PUBLISH_BUILD_ARGS` as "review build" (handoff below).
- `.dockerignore` keeps data, secrets, builds, reports, docs, tests, tools and `archive/` out of the build context.

## 5. Backups

`server/backup.mjs` (zero dependencies; a minimal POSIX ustar writer/reader with pax long names, readable by GNU/bsd tar; extraction refuses absolute paths, `..` and escapes) and helpers `vacuumInto()` / `databaseSummary()` appended to `server/db.mjs` (read-only connections, so a backup never runs migrations or chmod against the source).

- `admin-cli backup [--out dir] [--keep-days n]` → `oco-backup-<UTC>/` with `oco.db` (VACUUM INTO, integrity-checked), `uploads.tar` (without `tmp/`), `releases.tar`, `events.jsonl`, `manifest.json` (format, schema version, row count per table, size + SHA-256 per file), `SHA256SUMS`. Written as `.partial`, renamed when complete. Prunes backups older than `--keep-days` (default 30), **capped at the lead retention days read from the database**.
- `admin-cli verify <dir>`; `admin-cli restore <dir> [--target] [--force]`: verifies checksums first, refuses an existing database without `--force`, refuses while the publish lock is held, moves existing data to `pre-restore-<time>/` (never deletes), restores, then compares every table's row count with the manifest and runs `integrity_check`.
- Also added (runbook needs): `admin-cli purge-sessions [--admins|--partners]` and `admin-cli disable-partner --username`.
- **Restore drill** (`node scripts/restore-drill.mjs`, also in CI): 16/16 pass. Backup 147 ms, restore 127 ms, 3.8 MB, 15 tables, long release paths, tmp excluded, application opens restored data, overwrite refused without `--force`, tampered backup rejected and target untouched, `--force` moves old data aside.
- **Real data:** `admin-cli backup --keep-days 365` on `local-data` while the :4173 server ran: 122 ms, 622 KB, `verify` OK (4 files). `local-data/oco.db` md5 identical before and after (`e45fcca3…`). Folder: `local-data/backups/oco-backup-20261014T070409Z/` (PII: stays in `local-data/`).
- Objectives documented in RUNBOOK §5: **RPO 24 h, RTO 1 h**, nightly schedule examples (cron for Docker and bare Node; `schtasks` for Windows), off-host encrypted copy, retention ≤ lead retention, quarterly real-backup restore.

## 6. Observability (`server/log.mjs`)

- `createLogger()`: console-compatible, one JSON object per line (`ts`, `level`, `msg`, `reqId` from AsyncLocalStorage, `err` with a short stack); e-mail addresses redacted in every message; `LOG_LEVEL`, `LOG_FORMAT=text`.
- `createObservability().wrap(handler)`: request id (accepts nginx `$request_id`, else random; returned as `X-Request-Id`), access line `{ts, level, msg:"request", reqId, method, path (no query, ≤200 chars), status, ms, bytes, ip (IPv4 /24, IPv6 /48)}`; never bodies, cookies, UA, referrer; 5xx at `error`; successful probes not logged; aborted requests logged as 499; uncaught handler errors → 500 JSON with the request id in the log. Keeps `handler.close()`, `.backend()` etc.
- Counters: `oco_http_requests_total{class}`, latency histogram, `oco_leads_total{accepted|rejected|spam|rate_limited}` (spam from the honeypot log line within the same request), `oco_csrf_rejected_total` (API 403s + audit `csrf.rejected`), `oco_publish_total{ok|failed}` and `oco_lockouts_total` (from the audit log since process start, so no change to admin code), `oco_build_info{build_id,release}`.
- Routes handled by the wrapper: `/healthz` (adds the build id, no disk/DB beyond a 30 s cached file read), `/readyz` (DB `SELECT 1`, live `index.html`, free disk ≥ `READYZ_MIN_FREE_MB`, build id, mode, live release id; 503 naming the failing check), `/metrics` (Prometheus text; loopback without `X-Forwarded-For`, or `Bearer $METRICS_TOKEN`).
- `src/build.mjs` now writes `build-info.json` (build id = hash of all output files, mode, time, Node) into the **private** folder next to the site (never served). The id is deterministic: two identical builds gave the same id.
- Integration proven against the real `createHandler` from `server/server.mjs` on a private port with a temp `DATA_DIR`: `/healthz` 200 with build id, `/readyz` 200 with all checks, a page request with `?email=…` logged without the query, 404 logged, cross-site lead POSTs counted, `/metrics` served.

## 7. Build speed and safety

| Build (seed content, isolated) | Before | After |
|---|---|---|
| Review build, wall | 9.66 s / 9.16 s | **5.5 s cold cache, 2.2 s / 2.1 s warm** |
| Production build, wall | 8.9 s | **3.5 s warm** |
| Compression step | Brotli q11 sync on 58 files (~85 % of build) | 3.8 s cold, **0.5 s warm** (116/116 cache hits) |
| Brotli output (58 files) | 406 KB | 443 KB (HTML at q9: +37 KB over 47 pages, about +0.8 KB per page) |

(The audit measured 36–43 s while other agents loaded the machine; today's quiet baseline was already 9.2 s. Target < 12 s met with margin either way.)

How: Brotli quality 11 for assets under `/assets/`, 9 for HTML and other per-build files; `.br` and `.gz` cached by SHA-256 of the content in `OCO_CACHE_DIR` → `DATA_DIR/cache/compress` → `.cache/compress` (atomic writes, mtime touched on hit, entries unused for 30 days pruned daily); compression runs in parallel on the libuv pool. Output verified byte-identical after decompression.

**Publish lock** (`server/publish.mjs`): `acquireLock(dataDir)` writes `DATA_DIR/publish.lock` `{pid, host, what, at}` with `O_EXCL`; stale when the pid is gone on this host, the file is corrupt, or it is older than 15 minutes. Admin publish and rollback take it (preview does not touch the live site); `src/build.mjs` takes it when the target is the live site (`dist/`, or `SITE_DIR` naming the output) and exits **5** with the holder's details. Tests: holder/second writer/release/stale/corrupt; publish and rollback refused while a build holds it; a live build exits 5 without creating output.

**Reports out of `docs/`:** build writes `reports/CONTENT-STATUS.md` and `reports/nginx-site.conf` (builds into `dist/`, or `OCO_REPORTS_DIR`); `qa.mjs` writes `reports/QA-REPORT.md` (isolated runs still use `qa-artifacts/`). The three old files moved from `docs/` to `reports/` (stale `nginx-snippet.conf` removed). README updated; historical docs that mention the old paths were left as history.

## 8. nginx

`src/lib/nginx-conf.mjs` (`nginxSiteConf`) generates: upstream with keepalive; `limit_req_zone` for sign-ins; port 80 → 301 (ACME path kept); `listen 443 ssl http2` (+ comment for nginx ≥ 1.25.1 `http2 on;`), TLS 1.2/1.3, session settings; `client_max_body_size 1m` default, **51m** on `/admin/partner-resources/(new|id)` and **9m** on case-image upload (nested inside `^~ /admin`, where nginx evaluates them; a flat regex would never match after a `^~` prefix), 300 s timeouts for uploads and publish/rollback/preview; `proxy_pass` for `/admin*`, `/partner`, `/partner/`, `/api/`, `/healthz`, `/readyz`; `/metrics` → 404; `X-Forwarded-For`, `X-Forwarded-Proto`, `X-Request-Id $request_id`, `Host`; `gzip_static on` + `# brotli_static on` (module needed); HSTS on proxied and static responses; full security header set repeated per static location; hidden files (except `.well-known`), `/_redirects`, `/_headers`, `/private/` refused; immutable caching for fingerprinted files; legacy redirects. `deploy/nginx.conf` is the reviewed copy (238 lines, from a production build). A unit test checks the required directives, nesting and brace balance in both.

## 9. Runbook

`docs/backend/RUNBOOK.md`: topology and the **replicas = 1** constraint with what scaling out would need; first deploy (Docker and a systemd unit); upgrade, code rollback (with and without a migration; migrations are forward-only, so restore the pre-upgrade backup), content rollback; log locations, log fields, metrics, suggested alerts and SLOs; backup, schedule, restore, drill; incident table (symptom → checks → actions, with the GDPR 72-hour clock); secret rotation per secret (`ADMIN_SESSION_SECRET`, `PARTNER_SESSION_SECRET`, `DOWNLOAD_SECRET`, `MFA_ENCRYPTION_KEY` (forces re-enrolment), `POW_SECRET`, SMTP/bot/metrics tokens); purge sessions; disable a partner; disk full; stuck lock; "server won't start" checklist; routine checks. `ADMIN.md` backup/tests/env sections now point to the CLI and runbook.

## 10. Hygiene

Deleted `tools/_hash.mjs`, `tools/_hash4.mjs`, `tools/overflow2.mjs`, `tools/overflow3.mjs` (no references; still in the initial commit). Deleted 14 root leftovers from earlier sessions (`.out-admin-e2e*`, `.out-align.private`, `.out-dedup*`, `.out-links*`, `.out-sec.private`, my baseline builds). `archive/` stays on disk, ignored.

## 11. Verification and attribution of failures

The working tree is shared with the security squad, whose changes were in progress during this sprint (`server/leads.mjs`, `auth.mjs`, `admin*.mjs`, `partner.mjs`, `security-headers.mjs`, new `bot-check.mjs`, `mfa.mjs`, `transport.mjs`, …). To separate my changes from theirs I ran the suites in a git worktree (`.out-wt-sre`, deleted afterwards) holding the initial commit **plus only the SRE files**:

| Suite | SRE changes only | Shared tree (14 Oct ~13:30) |
|---|---|---|
| unit + security + SRE | 70 pass, 0 fail | 70 pass, 1 skip, 0 fail |
| admin e2e | **88 / 88 pass** (includes publish → rollback with the new lock) | 46 / 50: outbox alert, partner sign-in from the public page, partner resources, download wait (security WIP: proof-of-work and cookie changes) |
| offer-scroll e2e | (not affected) | 28 / 28 pass |
| qa.mjs | **142 / 142** (review build) | first run failed "All sitemap pages return 200": **my CI bug**, see below |
| restore drill | 16 / 16 | 16 / 16 |
| npm audit | – | no high+ advisories |

**The first QA failure was mine:** `qa.mjs` visits the review-only pages (`/design-system/`, `/__review/`), which a production build leaves out, and my first `ci --qa` ran QA on the production build. A direct probe returned 200 for all 41 sitemap URLs. Fixed: `--qa` now makes a separate isolated review build for QA. The admin-e2e failures came from the security squad's in-progress work and are gone in their finished state.

**Final state (shared tree after the security squad finished, all on Node 24.21.0):**

| `npm run ci:full` step | Result |
|---|---|
| syntax (87 files, parallel) | pass, 10 s |
| unit + security + SRE (`tests/*.test.mjs`) | pass |
| production build (isolated) | pass, 1.9 s (warm cache) |
| restore drill | 16 / 16 |
| admin + partner e2e | **106 / 106** |
| offer-scroll e2e | **28 / 28** |
| review build + qa.mjs | **143 / 143** |
| SBOM | pass (`reports/sbom.json`) |
| npm audit | no high+ advisories |

Final run after applying the security handoffs (SBOM step, nginx `security.txt` and `Reporting-Endpoints`): **CI passed**, unit 87 tests (86 pass, 1 POSIX-only skip, 0 fail), admin e2e 106/106, offer-scroll 28/28, qa.mjs 143/143, restore drill 16/16, SBOM ok, npm audit clean.

## 12. Handoffs

**Security squad (`server/server.mjs` owner): exact integration snippet.**

```js
// top of server/server.mjs
import { assertRuntime } from './runtime-check.mjs';
import { createObservability } from './log.mjs';

// first line inside `if (isMain) {`
assertRuntime();

// replace `const handler = createHandler({ ... });` and `const server = createServer(handler);` with:
let handler;
const obs = createObservability({ dataDir: DATA, getDb: () => handler.backend().repo.db });
handler = createHandler({ /* existing options unchanged */ log: obs.logger });
const server = createServer(obs.wrap(handler));
```

That is all: the wrapper answers `/healthz` (with build id), `/readyz` and `/metrics` before the handler, so the existing `/healthz` branch becomes a fallback for tests that call `createHandler` directly. Optional: use `obs.logger` instead of `console` for the start-up messages in the `isMain` block, so they are JSON too. `createObservability` reads `SITE_DIR`/`TRUST_PROXY`/`METRICS_TOKEN`/`READYZ_MIN_FREE_MB` from the environment itself.

**Status:** the security squad applied this snippet as given and made `SITE_DIR` accept absolute paths (`sprint2-security-log.md` §7). The full suites pass with it (above).

**Received from the security squad and applied (14 Oct, after their sprint):**
1. nginx: `location = /.well-known/security.txt` proxied to Node (it generates the file); `Reporting-Endpoints 'csp="/api/csp-report"'` added single-quoted to every static location (the CSP there has `report-to csp`). Generator, `deploy/nginx.conf` and the unit test updated. `/api/pow` and `/api/csp-report` were already covered by `/api/`.
2. `npm run sbom` (`scripts/sbom.mjs` → `reports/sbom.json`) and an SBOM step in `npm run ci`.
3. `.env.example`: every variable the code reads is present (checked by grepping `process.env`/`env.` across `server/`, `src/`, `scripts/`): bot check (`BOT_CHECK*`, `POW_SECRET`, `POW_DIFFICULTY`), TOTP (`MFA_ENCRYPTION_KEY`, `ADMIN_MFA_REQUIRED`), cookies, timeouts, `MAX_CONNECTIONS`, `METRICS_TOKEN`; I added `IMAGE_SITE`.
4. Runbook secret rotation: `POW_SECRET` is the bot-check HMAC key (rotation only invalidates open challenges); `MFA_ENCRYPTION_KEY` rotation order is `mfa-cli reset` per admin → change key → re-enrol.

**Node 24 vs the workstation default (Node 22.23):** the runtime check correctly refuses Node 22 for the server, build, CLI and CI. To make that plain rather than surprising: README "Run it" now states that the default `node` is 22 and gives the one-line PATH command for Git Bash, PowerShell and cmd; `.npmrc` sets `engine-strict=true` so `npm install` refuses Node 22 too; the refusal message points to README; the pre-commit hook detects a non-24 `node` and switches to the portable Node 24 itself (tested). npm scripts cannot pin an interpreter path portably, so they rely on PATH. Note for the lead: the long-running server on :4173 keeps running, but restarting it with the default Node 22 now fails fast; start it from a Node 24 shell.

**Backend owner (`server/admin.mjs`):** `PUBLISH_BUILD_ARGS != null` treats an empty string as "review build". With compose `env_file`, `PUBLISH_BUILD_ARGS=` would make production publishes render review markup. Use `process.env.PUBLISH_BUILD_ARGS?.trim() ? … : production ? ['--production'] : []`. (`.env.example` comments the variable out meanwhile.)

**QA owner:** `qa-artifacts/` is shared between concurrent isolated runs and is cleared at start, so two squads' runs destroy each other's reports. Suggest `QA_ARTIFACTS_DIR` (default `qa-artifacts/`).

**Lead / ops:** start Docker Desktop (or use a Linux host) and run `docker compose build && docker compose up -d` once to validate the image; I did not start the daemon on this machine. Set up the off-host encrypted copy of backups (RUNBOOK §5.2) when a host is chosen.

## Files

New: `.nvmrc`, `.npmrc`, `.gitattributes`, `.dockerignore`, `Dockerfile`, `docker-compose.yml`, `.env.example`, `deploy/nginx.conf`, `docs/backend/RUNBOOK.md`, `scripts/ci.mjs`, `scripts/restore-drill.mjs`, `scripts/pre-commit.sh`, `scripts/hooks/pre-commit`, `scripts/docker-entrypoint.sh`, `scripts/container-init.mjs`, `server/log.mjs`, `server/runtime-check.mjs`, `server/backup.mjs`, `src/lib/nginx-conf.mjs`, `tests/sre.test.mjs`, this log.
Changed: `.gitignore`, `package.json`, `package-lock.json` (engines only), `README.md`, `docs/backend/ADMIN.md`, `src/build.mjs`, `server/publish.mjs`, `server/admin-cli.mjs`, `server/db.mjs` (two backup helpers appended), `tests/qa.mjs` (report path).
Moved: `docs/CONTENT-STATUS.md`, `docs/QA-REPORT.md` → `reports/` (ignored); `docs/nginx-snippet.conf` removed (superseded by `reports/nginx-site.conf`).
Deleted: `tools/_hash.mjs`, `tools/_hash4.mjs`, `tools/overflow2.mjs`, `tools/overflow3.mjs`.
