# Deployment and operations

What this covers: how to run the Omnichannel Marketing & Media Operations (OMMO) website in production and keep it healthy. It explains the Docker and systemd deployments, nginx and TLS, the first deploy, upgrades and rollbacks, backups and restores, health checks, metrics and logs, the capacity baseline, routine checks and incident response.

It consolidates [docs/backend/RUNBOOK.md](../backend/RUNBOOK.md), [docs/backend/CAPACITY.md](../backend/CAPACITY.md), the [Dockerfile](../../Dockerfile), [docker-compose.yml](../../docker-compose.yml), [deploy/nginx.conf](../../deploy/nginx.conf) and [scripts/container-init.mjs](../../scripts/container-init.mjs). Every command runs from the code folder (`/app` in the container). In Docker, prefix CLI commands with `docker compose exec ommo` (or `docker compose exec -T ommo` from cron). All variables are listed in [14-configuration-reference.md](14-configuration-reference.md); the security model is in [10-security.md](10-security.md).

## 1. What runs where

```mermaid
flowchart LR
  B[Browser] -- HTTPS --> N["nginx (deploy/nginx.conf)<br/>TLS, HTTP/2, static files"]
  N -- static files --> S["live site folder<br/>SITE_DIR, e.g. /data/site"]
  N -- "/admin /partner /preview /api /healthz /readyz" --> J["Node 24: server/server.mjs<br/>127.0.0.1:4173"]
  J --> D[("DATA_DIR (/data)<br/>ommo.db, uploads/, releases/,<br/>site/, backups/, cache/")]
  J -- publish: spawns --> BLD[src/build.mjs] --> S
```

- **One image, one container, one Node process.** The image holds the code, the seed content and a site built from the seed. Everything that changes at runtime lives in the `DATA_DIR` volume: the SQLite database `ommo.db` (content, leads, users, partners, audit), uploads, the last five published releases, the live site that admin publishes replace, backups, and the build compression cache.
- **Exactly one replica.** Rate limits, sign-in lockouts and the "one build at a time" guard live in process memory; the publish lock is a file in `DATA_DIR` (`publish.lock`); SQLite allows one writer host. Do not add replicas, `--scale`, or a second host on the same volume. `docker-compose.yml` sets `deploy.replicas: 1`. Scaling out would need limits and locks in a shared store, PostgreSQL behind the repository API in [server/db.mjs](../../server/db.mjs), and object storage for uploads and the live site.
- **Node version:** `>=24.11 <25` ([server/runtime-check.mjs](../../server/runtime-check.mjs)). The server, build and CLI refuse anything else. The image uses `node:24-slim`, pinned by digest.

## 2. Deploying with Docker and compose

### The image ([Dockerfile](../../Dockerfile))

| Stage | What happens |
|---|---|
| Base | `ARG NODE_IMAGE=node:24-slim@sha256:…` (pinned digest). Override with `--build-arg NODE_IMAGE=node:24-slim@sha256:<digest>` to take Node security updates. |
| `build` | Copies `package.json`, `package-lock.json`, `.nvmrc`, `server/`, `src/`, `content/`, `scripts/`. Nothing is installed (zero runtime dependencies). Runs `node src/build.mjs ${BUILD_FLAGS}` with `OMMO_OUT_DIR=/app/site-image`, `CONTENT_SOURCE=files` and throwaway `DATA_DIR`/`OMMO_CACHE_DIR`. `BUILD_FLAGS` defaults to `--production`, so **the image build fails while any placeholder or verify flag remains** (the release gate). |
| runtime | Sets `NODE_ENV=production`, `HOST=0.0.0.0`, `PORT=4173`, `DATA_DIR=/data`, `SITE_DIR=../data/site`, `OMMO_CACHE_DIR=/data/cache/compress`, `TRUST_PROXY=1`. Code is owned by root; only `/data` (mode 0700, owner `node`) is writable. Runs as `USER node`. `VOLUME ["/data"]`, `EXPOSE 4173`. |
| Health check | Every 30 s (timeout 5 s, start period 60 s, 3 retries): `fetch('http://127.0.0.1:'+PORT+'/healthz')`. |
| Entrypoint | `sh /app/scripts/docker-entrypoint.sh`, which runs `node scripts/container-init.mjs` then `exec`s the command (default `node server/server.mjs`). |

[.dockerignore](../../.dockerignore) keeps data, secrets, builds, reports, docs, tests, tools, `deploy/` and `node_modules` out of the build context.

```bash
docker build -t ommo-site .
docker build --build-arg BUILD_FLAGS="--production --allow-placeholders" -t ommo-site:preview .   # preview only
```

### Container start: [scripts/container-init.mjs](../../scripts/container-init.mjs)

```mermaid
flowchart TD
  A[container start] --> B{"/app/site-image/index.html exists?"}
  B -- no --> W[log warn: nothing to seed]
  B -- yes --> C{"DATA_DIR/site/index.html exists?"}
  C -- no --> SEED["copy site-image (and .private) to DATA_DIR/site,<br/>record build id in DATA_DIR/.image-build"]
  C -- yes --> E{"recorded build id = image build id?"}
  E -- yes --> OK[nothing to do]
  E -- no --> F{"OMMO_REBUILD_ON_UPGRADE=0?"}
  F -- yes --> SKIP["log warn: publish from the admin to refresh"]
  F -- no --> R["node src/build.mjs PUBLISH_BUILD_ARGS (default --production)<br/>from the PUBLISHED content in ommo.db, into SITE_DIR"]
  R -- ok --> M[record new build id]
  R -- fails --> KEEP["log error; previous site stays live"]
```

The image's build id comes from `site-image.private/build-info.json`. The rebuild uses `OMMO_OUT_DIR=SITE_DIR`, so it takes the live-site lock and swaps atomically. Outside Docker the same script reads `IMAGE_SITE`, `DATA_DIR` and `SITE_DIR` from the environment.

### Compose ([docker-compose.yml](../../docker-compose.yml))

Service `ommo` (project name `ommo`):

| Setting | Value | Why |
|---|---|---|
| `build.args.BUILD_FLAGS` | `--production` | Release gate in the image build. |
| `image` | `ommo-site:local` | |
| `init: true` | | Reaps the build processes that admin publish spawns. |
| `restart` | `unless-stopped` | |
| `env_file` | `.env` | Secrets and settings (copy from [.env.example](../../.env.example)). |
| `environment` | `NODE_ENV=production`, `HOST=0.0.0.0`, `PORT=4173`, `DATA_DIR=/data`, `SITE_DIR=../data/site`, `TRUST_PROXY=1` | |
| `ports` | `127.0.0.1:4173:4173` | Loopback only; nginx on the host terminates TLS. |
| `volumes` | `ommo-data:/data` | Named volume for all runtime state. |
| `read_only: true`, `tmpfs: /tmp:size=256m` | | Only `/data` and `/tmp` are writable. |
| `cap_drop: [ALL]`, `no-new-privileges:true` | | Least privilege. |
| `stop_grace_period` | `15s` | The server drains for up to 10 s on `SIGTERM`. |
| `deploy.replicas` | `1` | See the scaling constraint. |
| `logging` | `json-file`, `max-size: 20m`, `max-file: 10` | JSON lines on stdout, rotated. |

## 3. Deploying with systemd (no Docker)

Use the same variables as `.env.example`. A unit file from the runbook:

```ini
# /etc/systemd/system/ommo.service
[Service]
User=ommo
WorkingDirectory=/srv/ommo/app
EnvironmentFile=/srv/ommo/ommo.env          # same variables as .env.example; SITE_DIR=../data/site, DATA_DIR=/srv/ommo/data
ExecStartPre=/usr/bin/node scripts/container-init.mjs
ExecStart=/usr/bin/node server/server.mjs
Restart=always
RestartSec=2
KillSignal=SIGTERM
TimeoutStopSec=15
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=/srv/ommo/data
[Install]
WantedBy=multi-user.target
```

Set `IMAGE_SITE=/srv/ommo/app/site-image` in the env file and build that seed site once:

```bash
OMMO_OUT_DIR=/srv/ommo/app/site-image CONTENT_SOURCE=files node src/build.mjs --production
```

`container-init.mjs` then seeds and refreshes the live site exactly as in Docker. `/usr/bin/node` must be Node 24.11 or later below 25. On Linux and macOS the server creates `DATA_DIR` owner-only (0700) and `ommo.db` as 0600; on Windows keep it in a folder only the service account can read.

## 4. nginx, TLS and the proxy

[deploy/nginx.conf](../../deploy/nginx.conf) is a reviewed copy of the config that [src/lib/nginx-conf.mjs](../../src/lib/nginx-conf.mjs) generates. Every build into `dist/` writes the current version, with the current redirects and security headers, to `reports/nginx-site.conf`. Refresh the copy after changes:

```bash
npm run build:prod && cp reports/nginx-site.conf deploy/nginx.conf
```

What it does:

| Part | Behavior |
|---|---|
| Port 80 | Serves `/.well-known/acme-challenge/` from `/var/www/acme` (certificate renewal); everything else 301 to HTTPS. |
| Port 443 | `ssl http2`, TLS 1.2 and 1.3, session cache, no session tickets. Certificate at `/etc/ssl/ommo/fullchain.pem` and `privkey.pem`. |
| Static files | `root /srv/ommo/site`. `gzip_static on` (the build writes `.br`/`.gz` next to each text file); `brotli_static on` is commented out (needs the ngx_brotli module). HTML is `no-cache`; fingerprinted files (`.<10 hex>.css|js|…`) are `immutable` for a year; the rest 1 hour. Every static location repeats the full security header set (CSP, HSTS, `X-Frame-Options`, …). |
| Proxied to Node (`upstream ommo_node 127.0.0.1:4173`) | `/admin` (and `/admin-assets`), `/preview/`, `/partner`, `/partner/`, `/api/`, `/healthz`, `/readyz`, `/.well-known/security.txt`. Headers set: `Host`, `X-Forwarded-For`, `X-Forwarded-Proto`, `X-Request-Id $request_id`. |
| Body limits | 1 MB everywhere; 51 MB for `/admin/partner-resources/(new\|<id>)` and 9 MB for `/admin/cases/<slug>/image` (request buffering off). |
| Timeouts | Header 15 s, body 30 s; proxy read 60 s, but 300 s for `/admin/(publish\|rollback\|preview)` and partner uploads (a publish runs a full build). |
| Sign-in throttling | `limit_req_zone … rate=10r/m` with `burst=5` on `/admin/login` and `/partner/login`, in front of the application's own limits. |
| Never served | `/metrics` (404), `/private/`, `/_redirects`, `/_headers`, dot files, direct `/404.html`. |
| Legacy redirects | One `location = … { return 301 … }` per entry in `content/redirects.json` and per legacy case-study file. |

Before use, replace `server_name` (the generated file uses the host from `site.baseUrl` in content), the certificate paths and `root`. `root` must be the **host** path of the live site folder. In Docker the live site is inside the named volume (`/data/site`); either point `root` at the volume's host path, or proxy everything to Node (the Node server serves the static site itself, with the same headers). Then run `nginx -t` and reload.

**Proxy settings in the app.** Run Node with `TRUST_PROXY=1` (one proxy hop). Without it, every visitor shares nginx's address in rate limits, and the server logs a one-time warning when it sees `X-Forwarded-For`. HTTPS detection for Secure cookies and HSTS also relies on the trusted `X-Forwarded-Proto`. Set `ALLOWED_ORIGINS` to the public `https://` origin, or form POSTs from it get 403.

## 5. Procedures

### 5.1 First deploy

1. **Host:** Linux with Docker (or Node 24 + systemd), nginx with a TLS certificate, an encrypted disk for the volume and backups.
2. **Configure:** `cp .env.example .env`, then set at least `DOWNLOAD_SECRET`, `ADMIN_SESSION_SECRET`, `PARTNER_SESSION_SECRET`, `MFA_ENCRYPTION_KEY` and `POW_SECRET` (each 32+ random characters, all different), `ALLOWED_ORIGINS` and `SMTP_*`. Generate each secret with:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```

   `chmod 600 .env`. It is git-ignored and docker-ignored. Production refuses to start without the first three ([section 9](#9-routine-checks-and-incident-response), "Server won't start").
3. **Start:** `docker compose up -d --build`. The image build fails while placeholders or verify flags remain.
4. **Check:** `curl -fsS http://127.0.0.1:4173/readyz` returns `"ok":true` with the build id.
5. **First admin:**

   ```bash
   docker compose exec ommo node server/admin-cli.mjs create-admin --email you@example.com --name "Your Name"
   ```

   The one-time password is printed once. In production the admin must also enrol two-step verification (`ADMIN_MFA_REQUIRED` defaults on).
6. **nginx:** install the config ([section 4](#4-nginx-tls-and-the-proxy)), `nginx -t`, reload.
7. **Operations:** schedule backups ([section 6](#6-backups-and-restores)), add an uptime probe on `https://<host>/healthz` and the alerts in [section 7](#7-health-readiness-metrics-and-logs), then run a restore drill.

### 5.2 Upgrade (new code)

1. Read the change list: `git log --oneline <current>..<new>`. Note any change to `MIGRATIONS` in [server/db.mjs](../../server/db.mjs) (a schema change).
2. **Back up first:** `docker compose exec -T ommo node server/admin-cli.mjs backup`. Note the folder name.
3. `git checkout <new tag or commit>`, then `docker compose up -d --build`.
4. On start, `container-init.mjs` sees a new image build id and rebuilds the live site from the **published** content with the new templates. If that build fails, the old site stays live and the log says `[init] rebuild failed`. Migrations run automatically when the database is opened; each runs in a transaction.
5. Check `/readyz` (new build id), sign in to the admin, open the home page and one case study, send a test lead from `/contact/`.
6. Tag what is live: `git tag -a live-$(date +%Y%m%d) -m "deployed"`.

### 5.3 Code rollback

- **No migration in between:** `git checkout <previous tag>`, then `docker compose up -d --build`. Data stays as it is.
- **A migration ran:** migrations are forward-only (no down scripts). Stop the container, restore the backup from upgrade step 2 with `--force` ([section 6.3](#63-restoring)), then deploy the previous tag. Leads received after that backup are lost unless you export them first (Admin › Leads › CSV) and re-enter them.

### 5.4 Content rollback

No deploy is needed. Admin › Publish keeps the last five releases (`KEEP_RELEASES = 5` in [server/publish.mjs](../../server/publish.mjs)) plus the baseline "Site before the first publish". "Restore" swaps one back in seconds, and its content becomes the current content in the admin. See [07-admin-cms.md](07-admin-cms.md).

## 6. Backups and restores

### 6.1 Objectives

- **RPO 24 hours:** a nightly backup. Content edits and leads since the last backup can be lost.
- **RTO 1 hour:** new host or container, restore, site rebuild. The drill restores a seeded data folder in well under a second and a full build takes about 5 s, so the hour is for people, DNS and certificates.
- **Retention:** backups contain lead PII, so they are kept no longer than the lead retention period (Admin › Settings, default 365 days). `backup` deletes backups older than `--keep-days` (default 30) and never keeps one longer than the lead retention period read from the backed-up database. Off-host copies must follow the same limit. A lead erased on request survives in backups until they age out.

### 6.2 Taking a backup

```bash
node server/admin-cli.mjs backup [--out /backups/ommo] [--keep-days 30]   # default --out DATA_DIR/backups
node server/admin-cli.mjs verify /backups/ommo/ommo-backup-20261014T023000Z
```

A backup is a folder `ommo-backup-<UTC time>/` with:

| File | Content |
|---|---|
| `ommo.db` | A consistent copy made with `VACUUM INTO`, safe while the server runs (read-only connection). |
| `uploads.tar`, `releases.tar` | Uploaded media and partner files; published releases. |
| `events.jsonl` | The analytics event log. |
| `manifest.json` | Row counts per table, schema version, size and SHA-256 per file. |
| `SHA256SUMS` | `sha256sum -c SHA256SUMS` works too. |

It is written as `.partial` and renamed when complete. The live site is not in it: after a restore, rebuild it from the database or restore a release. Copy each new backup **off the host** to encrypted storage.

Schedule (02:30 nightly):

```bash
# Docker host, crontab -e
30 2 * * * cd /srv/ommo/app && docker compose exec -T ommo node server/admin-cli.mjs backup >> /var/log/ommo-backup.log 2>&1
# Bare Node
30 2 * * * cd /srv/ommo/app && DATA_DIR=/srv/ommo/data /usr/bin/node server/admin-cli.mjs backup --out /srv/ommo/backups >> /var/log/ommo-backup.log 2>&1
```

On Windows use Task Scheduler with the same command (the runbook has a `schtasks` example).

### 6.3 Restoring

1. Stop the server: `docker compose stop ommo` (or `systemctl stop ommo`).
2. Verify: `node server/admin-cli.mjs verify <backupDir>`.
3. Restore: `node server/admin-cli.mjs restore <backupDir> --target <DATA_DIR> --force`.
   - Without `--force` it refuses a folder that already has a database.
   - With `--force`, the current `ommo.db` (with `-wal`/`-shm`), `uploads/`, `releases/` and `events.jsonl` are **moved** to `<DATA_DIR>/pre-restore-<time>/`, not deleted.
   - It refuses a backup whose checksums do not match, and refuses while a publish holds the lock. Afterwards it compares every table's row count with the manifest.
   - In Docker, with the container stopped (copy an off-host backup into the volume first):

     ```bash
     docker compose run --rm --entrypoint node ommo server/admin-cli.mjs restore /data/backups/<name> --target /data --force
     ```

4. Start the server. The live site still shows the previous publish. Bring it in line: run `node src/build.mjs --production` with the service's `DATA_DIR` and `SITE_DIR` (it reads the published content from the database and takes the publish lock), or use Admin › Publish › Restore on the newest release.
5. Check `/readyz`, sign in, look at Leads and the home page. Delete `pre-restore-*` once you are sure (it holds PII).

A database from before the practice rename (`oco.db`) is moved to `ommo.db` automatically the first time the server or CLI opens it ([src/lib/db-file.mjs](../../src/lib/db-file.mjs) `resolveDbFile`), and pre-rename backups are still recognized.

### 6.4 Restore drill

Run `node scripts/restore-drill.mjs` quarterly and after any change to backup code (it is also a CI step; see [12-testing-and-ci.md](12-testing-and-ci.md#4-the-restore-drill)). Once a quarter, also restore a **real** off-host backup onto a scratch host and open the admin. Record the result in the operations log.

## 7. Health, readiness, metrics and logs

The endpoints are served by [server/log.mjs](../../server/log.mjs) `createObservability().wrap()`, before the site handler. Only `GET` and `HEAD` are allowed (405 otherwise).

| Endpoint | Answers | Use |
|---|---|---|
| `/healthz` | Always 200 `{"ok":true,"build":"<id>"}`. No disk or database access. | Liveness (Docker `HEALTHCHECK`, uptime probe). |
| `/readyz` | 200 or 503 with `{ ok, checks: { db, site, disk, diskFreeMb }, build, mode, builtAt, release, uptimeS }`. `db`: `SELECT 1`; `site`: live `index.html` exists; `disk`: free space in `DATA_DIR` ≥ `READYZ_MIN_FREE_MB` (default 256). | Readiness; after deploys and restores. |
| `/metrics` | Prometheus text. Allowed from loopback without `X-Forwarded-For`, or with `Authorization: Bearer $METRICS_TOKEN` when that is set; otherwise 404. nginx never exposes it. | Scraping from the host. |

Metrics (reset when the process restarts):

| Metric | Meaning |
|---|---|
| `ommo_http_requests_total{class}` | Requests by status class (`2xx`, `4xx`, …). |
| `ommo_http_request_duration_seconds` | Latency histogram. |
| `ommo_leads_total{result}` | `POST /api/leads` by `accepted`, `rejected`, `spam`, `rate_limited`. |
| `ommo_csrf_rejected_total` | Cross-site or bad-token refusals. |
| `ommo_publish_total{result}` | Admin publishes, `ok` or `failed` (from the audit log). |
| `ommo_lockouts_total` | Accounts locked after failed sign-ins. |
| `ommo_build_info{build_id,release}` | The build and release being served. |
| `ommo_process_start_time_seconds` | Process start time. |

**Logs.** One JSON object per line on stdout/stderr (`LOG_FORMAT=json`, or `text` for local reading; `LOG_LEVEL` `info` by default). Read them with `docker compose logs -f ommo` or `journalctl -u ommo`. An access line looks like `{"ts","level","msg":"request","reqId","method","path","status","ms","bytes","ip"}`: no query strings, bodies, cookies, user agents or referrers; the client address is truncated (IPv4 /24, IPv6 /48); e-mail addresses in any message become `[email]`. `reqId` is nginx's `$request_id`, also returned as `X-Request-Id`, so one id finds a request in both logs. Successful `/healthz`, `/readyz` and `/metrics` calls are not logged.

Other records: Admin › Audit (sign-ins, failures, lockouts, CSRF rejections, exports, publishes, content changes); Admin › Partner access log; Admin › Publish (the build output of a failed publish).

**Suggested alerts:** `/healthz` down for 2 minutes (page); `/readyz` 503 for 5 minutes; 5xx above 1 % of requests over 10 minutes; any increase of `ommo_publish_total{result="failed"}`; any increase of `ommo_lockouts_total`; `ommo_leads_total{result="accepted"}` flat for 7 days in a normal week; a spike in `ommo_leads_total{result="spam"}`; free disk below 1 GB; no new backup folder in 26 hours; log lines with `"level":"error"` or `[fatal]`.

**SLOs:** availability 99.9 % per month for `/` and `/api/leads`; `/api/leads` p95 under 500 ms.

## 8. The capacity baseline

Measured on 16 Oct 2026 with [scripts/loadtest.mjs](../../scripts/loadtest.mjs) on a Windows 11 laptop (14 logical CPUs), Node 24.21.0, one server process, with the load generator on the same machine. Treat it as a lower bound ([docs/backend/CAPACITY.md](../backend/CAPACITY.md)).

| Scenario | Concurrency | Throughput | p50 | p95 | p99 | Errors |
|---|---:|---:|---:|---:|---:|---:|
| Static pages (`GET`, Brotli) | 16 | 620 rps | 24 ms | 41 ms | 62 ms | 0 |
| `GET /api/pow` | 16 | 303 rps | 25 ms | 48 ms | 112 ms | 0 |
| `POST /api/leads` (valid proof) | 16 | 300 rps | 23 ms | 45 ms | 82 ms | 0 |
| `POST /admin/login` (scrypt) | 4 | 22 rps | 152 ms | 354 ms | 501 ms | 0 |

What it means: static pages are not the constraint; the `/api/leads` SLO holds with a wide margin; admin sign-in is CPU-bound by design (scrypt), and the per-IP and per-account limits (20 and 10 per 15 minutes) stop brute force far below that rate. The limit is architectural (one replica), not throughput. Admin publish (a full build, 5–60 s) is not part of the test.

Re-run it after a change to the server, the build or the host:

```bash
node scripts/loadtest.mjs --build --duration 20 --json reports/loadtest.json
```

`--build` builds a production site into `.out-loadtest` and removes it afterwards; `--site .out-x` uses an existing production build. Other options: `--concurrency 16`, `--admin-concurrency 4`, `--only static,lead,admin`, `--lead-tokens 1500`. It starts its own production server on a free loopback port with a throwaway `DATA_DIR`, random secrets and `TRUST_PROXY=1`.

## 9. Routine checks and incident response

### Routine checks

| When | What |
|---|---|
| Daily (automatic) | Backup job; the retention job (the server runs it at start and then daily); alert rules. |
| Weekly | Error log lines, lockouts and spam counters; free disk. |
| Monthly | `npm audit` (also in `npm run ci`); Node 24 patch release: update `.nvmrc` and the image digest, rebuild. |
| Quarterly | Restore drill on a real backup; review admin and partner accounts; rotate secrets if staff changed. |

### Incident response

Open an incident note (time, who, what you see) before changing anything. If personal data is involved, the GDPR clock starts: the supervisory authority must be told within 72 hours of becoming aware of a personal-data breach. Contact the privacy office (privacyofficers@indegene.com, from the runbook). See [11-privacy-and-compliance.md](11-privacy-and-compliance.md).

| Symptom | Checks | Actions |
|---|---|---|
| Site down (502/504 from nginx) | `docker compose ps`; `curl -i 127.0.0.1:4173/healthz`; `docker compose logs --tail 200 ommo` | Restarting loop: see "Server won't start". Up but slow: `/metrics` latency, CPU, disk. `docker compose restart ommo` (about 5 s). |
| `/readyz` 503 | The JSON names the failing check | `db`: disk or permissions on `DATA_DIR`, or a stray process holds the database. `site`: live folder missing (below). `disk`: disk full (below). |
| Forms fail / no leads | `ommo_leads_total` by result; access log for `POST /api/leads`; Admin › Leads | 403: origin not in `ALLOWED_ORIGINS`, or a proxy changes `Origin`. 422: validation or bot check. 429: rate limit (check `TRUST_PROXY=1`). |
| Lead alert e-mails missing | Admin › Settings › Send a test alert; the outbox on that page; log lines with `[leads] alert` | SMTP credentials or TLS. Alerts above `LEAD_ALERTS_MAX` per hour are skipped by design (leads are still stored). |
| Spam flood | `ommo_leads_total{result="spam"}`; flagged leads | Raise `POW_DIFFICULTY` (e.g. 18), lower `LEADS_RATE_MAX`, add `limit_req` on `/api/` in nginx, enable Turnstile (`BOT_CHECK_PROVIDER`). |
| Password guessing | `ommo_lockouts_total`; Audit `login.failed` / `login.locked` | Lockouts are per account (15 minutes). Restrict `/admin` by IP in nginx during the attack. Check that two-step verification is on. |
| Suspected account compromise | Audit for that user | `node server/admin-cli.mjs reset-password --email <e>` (ends their sessions) or `purge-sessions`; rotate `ADMIN_SESSION_SECRET`; review and roll back content (Admin › Publish). Treat a leads export as a possible breach. |
| Partner misuse | Admin › Partner access log | `node server/admin-cli.mjs disable-partner --username <u>`. |
| Publish stuck / "another build is running" | `cat $DATA_DIR/publish.lock` (pid, host, what, since) | A lock is ignored once its process is gone or it is 15 minutes old (`LOCK_STALE_MS`). If the pid is alive and is not a build, stop it. Never delete the lock while a build runs. |
| Defacement / wrong content live | Admin › Publish history and Audit | Restore the last good release, find who published, rotate that account. |

### Common faults

- **Disk full.** `du -sh $DATA_DIR/*`. Prune `backups/` (smaller `--keep-days`, move off-host); `cache/` is safe to delete (`rm -rf $DATA_DIR/cache`); `releases/` keeps five; `events.jsonl` is capped by `EVENTS_MAX_MB`. Never delete `ommo.db-wal` by hand.
- **Live site missing.** Restart the container (the entrypoint re-seeds an empty site folder from the image), rebuild with `node src/build.mjs --production` using the service's `DATA_DIR`/`SITE_DIR`, or restore a release.
- **Database locked / `SQLITE_BUSY`.** Another process holds the database (a hand-run script, a stuck backup): find it with `fuser $DATA_DIR/ommo.db` and stop it.

### Server won't start

Run it in the foreground to see the first error: `docker compose run --rm ommo` or `node server/server.mjs`.

| Message | Fix |
|---|---|
| `[runtime] Unsupported Node.js …` | Use Node 24.11 or later below 25. |
| `[security] ADMIN_SESSION_SECRET is not set` (or `DOWNLOAD_SECRET`/`PARTNER_SESSION_SECRET`; "is shorter than 32 characters", "is too repetitive", "looks like a placeholder", "must all be different"), then `Refusing to start in production` | Generate a separate value for each and set it in `.env`. Setting a session secret for the first time signs everyone out once. |
| `[security] No bot verifier is active …` | Remove `BOT_CHECK=mock` from production settings. |
| `EADDRINUSE` | Something else listens on `PORT`; stop it or change `PORT` and the nginx upstream. |
| `EACCES` / `EPERM` on `/data` | The volume must be writable by the `node` user (uid 1000): `docker compose run --rm --user root --entrypoint chown ommo -R node:node /data`. |
| A migration error | The database is newer than the code (rollback without restore) or damaged: restore the last backup. |
| `[init] rebuild failed` | The server still starts with the previous site. Read the build output in the log (usually content that fails validation), fix it in the admin, publish. |
| Healthy locally, 502 through nginx | Upstream address and port, `proxy_pass`, firewall, and that compose publishes `127.0.0.1:4173`. |

### Secret rotation

Change the value in `.env`, then `docker compose up -d` (a restart).

| Secret | Effect of rotating |
|---|---|
| `ADMIN_SESSION_SECRET` | All admins must sign in again. |
| `PARTNER_SESSION_SECRET` | All partners are signed out. |
| `DOWNLOAD_SECRET` | Download links already e-mailed stop working (they expire after 72 hours anyway). |
| `MFA_ENCRYPTION_KEY` | Existing two-step enrolments can no longer be decrypted. First run `node server/mfa-cli.mjs reset --email <e>` for every admin, then change the key and restart; admins enrol again at the next sign-in. Rotate only after a leak. |
| `POW_SECRET` | Only challenges already handed out become invalid; open forms fetch a new one. |
| `SMTP_PASS`, `BOT_CHECK_SECRET`, `METRICS_TOKEN` | Change at the provider first, then here (and in the Prometheus scrape config for `METRICS_TOKEN`). |

Never put a secret in `content/`, the repository, an image build argument or a log line. The pre-commit hook refuses staged secrets and data files ([03-getting-started.md](03-getting-started.md#5-the-git-hook)).
