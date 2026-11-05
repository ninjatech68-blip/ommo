> **The full, maintained operations guide is docs/handbook/13-deployment-and-operations.md. This runbook stays because server messages link to it; keep the two in step.**

# OMMO site: operations runbook

For whoever runs the site in production. Admin features (accounts, publishing, leads, partners) are in `ADMIN.md`; the security model is in `SECURITY-REVIEW.md`. Every command below runs from the code folder (`/app` in the container). In Docker, prefix it with `docker compose exec ommo` (or `docker compose exec -T ommo` from cron).

## 1. What runs where

```
browser ──TLS──> nginx (deploy/nginx.conf) ──static──> live site folder (SITE_DIR, e.g. /data/site)
                       └──/admin /partner /api /healthz /readyz──> Node 24 (server/server.mjs, 127.0.0.1:4173)
                                                                    └── DATA_DIR (/data): ommo.db, uploads/, releases/, backups/, cache/
```

- **One image, one container, one Node process.** The image (`Dockerfile`) holds the code, the seed content and a site built from the seed. Everything that changes at runtime is in the `DATA_DIR` volume: the SQLite database (content, leads, users, partners, audit), uploads, the last five published releases, the live site that admin publishes replace, backups and the build compression cache.
- **Scaling constraint: replicas = 1.** Rate limits, sign-in lockouts and the "one build at a time" guard live in process memory, the publish lock is a file in `DATA_DIR`, and SQLite allows one writer host. Two replicas would split rate limits, race publishes and corrupt nothing only by luck. Do not add replicas, `--scale`, or a second host on the same volume. Scaling out needs: limits and locks in the database (or Redis), PostgreSQL behind the repository API in `server/db.mjs`, and object storage for `uploads/` and the live site. Capacity of one process is the baseline until a load test says otherwise.
- **Node version:** `>=24.11 <25` (`.nvmrc`: 24.21.0). The server, build and CLI refuse to start on anything else (`server/runtime-check.mjs`).

## 2. Deploy (first time)

1. Host: Linux with Docker (or Node 24 + systemd, see §2b), nginx with a TLS certificate, an encrypted disk for the volume and the backups.
2. `cp .env.example .env` and fill in at least `DOWNLOAD_SECRET`, `ADMIN_SESSION_SECRET`, `PARTNER_SESSION_SECRET`, `MFA_ENCRYPTION_KEY`, `POW_SECRET` (each 32+ random characters: `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`), `ALLOWED_ORIGINS` (the public `https://` origin) and `SMTP_*`. Keep `.env` owner-readable only (`chmod 600 .env`). It is git-ignored and docker-ignored.
3. `docker compose up -d --build`. The image build runs the production build: it **fails** while any placeholder or verify flag remains (the release gate).
4. Check: `curl -fsS http://127.0.0.1:4173/readyz` returns `"ok":true` with the build id.
5. First admin: `docker compose exec ommo node server/admin-cli.mjs create-admin --email you@example.com --name "Your Name"`. The one-time password is printed once.
6. nginx: put `deploy/nginx.conf` (server name, certificate paths, `root` = the host path of the live site folder, or proxy everything to Node if the volume is not visible to nginx) in place, `nginx -t`, reload. Uncomment `brotli_static on;` if the ngx_brotli module is loaded.
7. Schedule backups (§5) and an uptime probe on `https://<host>/healthz`, then run a restore drill (§5.4).

### 2b. Without Docker (systemd)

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

Set `IMAGE_SITE=/srv/ommo/app/site-image` and build it once with `OMMO_OUT_DIR=/srv/ommo/app/site-image node src/build.mjs --production`.

## 3. Upgrade and rollback

### 3.1 Upgrade (new code)

1. Read the change list: `git log --oneline <current>..<new>`. Note any change to `MIGRATIONS` in `server/db.mjs` (a schema change).
2. **Back up first:** `docker compose exec -T ommo node server/admin-cli.mjs backup`. Note the folder name.
3. `git checkout <new tag or commit>` then `docker compose up -d --build`.
4. On start the container rebuilds the live site from the **published** content with the new templates (`scripts/container-init.mjs`; the old site stays live if that build fails, and the log says so). Migrations run automatically when the database is opened; each is a transaction.
5. Check `/readyz` (new build id), sign in to the admin, open the home page and one case study, send a test lead from `/contact/`.
6. Tag what is live: `git tag -a live-$(date +%Y%m%d) -m "deployed"`.

### 3.2 Code rollback

- **No migration in between:** `git checkout <previous tag>` then `docker compose up -d --build`. Data stays as it is.
- **A migration ran:** migrations are forward-only (no down scripts). Stop the container, restore the backup taken in step 2 (§5.3, `--force`), then deploy the previous tag. Leads received after that backup are lost unless you export them first (Admin › Leads › CSV) and re-enter them.

### 3.3 Content rollback

Admin › Publish keeps the last five releases; "Restore" swaps one back in seconds (`ADMIN.md`). This does not need a deploy.

## 4. Logs, metrics, health

| What | Where |
|---|---|
| Application and access log | stdout/stderr of the process, **one JSON object per line**: `docker compose logs -f ommo` (json-file driver, 10 × 20 MB rotation), `journalctl -u ommo` for systemd. Ship it to central logging if available. |
| Access line | `{"ts","level","msg":"request","reqId","method","path","status","ms","bytes","ip"}`. No query strings, bodies, cookies, user agents or referrers; client address truncated (IPv4 /24, IPv6 /48); e-mail addresses in any message become `[email]`. `reqId` is nginx's `$request_id` (also returned as `X-Request-Id`), so one id finds the request in both logs. |
| Security and content events | Database audit log: Admin › Audit (sign-ins, failures, lockouts, CSRF rejections, exports, publishes, content changes). Partner sign-ins and downloads: Admin › Partner access log. |
| Failed publish output | Admin › Publish (the build output is stored with the failed release). |
| Health | `/healthz`: liveness, no disk or database access, returns the build id. `/readyz`: database `SELECT 1`, live `index.html` present, free disk above `READYZ_MIN_FREE_MB`; 503 otherwise, with the failing check named. |
| Metrics | `/metrics` (Prometheus text) from loopback, or with `Authorization: Bearer $METRICS_TOKEN`. nginx never exposes it. Counters: `ommo_http_requests_total{class}`, `ommo_http_request_duration_seconds` (histogram), `ommo_leads_total{result=accepted|rejected|spam|rate_limited}`, `ommo_csrf_rejected_total`, `ommo_publish_total{result}`, `ommo_lockouts_total`, `ommo_build_info{build_id,release}`. Counters reset when the process restarts. |

**Suggested alerts:** `/healthz` down for 2 minutes (page); `/readyz` 503 for 5 minutes; 5xx above 1 % of requests over 10 minutes; any `ommo_publish_total{result="failed"}` increase; `ommo_lockouts_total` increase (someone is guessing passwords); `ommo_leads_total{result="accepted"}` flat for 7 days on a normal week (forms broken); `ommo_leads_total{result="spam"}` spike; free disk < 1 GB; no new backup folder in 26 hours; log lines with `"level":"error"` or `[fatal]`.

**SLOs:** availability 99.9 % per month for `/` and `/api/leads`; `/api/leads` p95 < 500 ms (from the duration histogram).

## 5. Backup and restore

### 5.1 Objectives

- **RPO 24 hours:** a nightly backup. Content edits and leads since the last backup can be lost.
- **RTO 1 hour:** new host or container + restore + site rebuild. The drill restores a seeded data folder in well under a second and a full site build takes about 5 s, so the hour is for people, DNS and certificates.
- **Retention:** backups contain lead PII, so they are kept **no longer than the lead retention period** (Admin › Settings, default 365 days). `backup` deletes backups older than `--keep-days` (default 30) and never keeps them longer than the retention period read from the database. Copies made elsewhere (off-host) must follow the same limit. A lead erased on request survives in backups until they age out; say so in the privacy notice and DSAR replies.

### 5.2 Taking a backup

```sh
node server/admin-cli.mjs backup [--out /backups/ommo] [--keep-days 30]   # default --out DATA_DIR/backups
node server/admin-cli.mjs verify /backups/ommo/ommo-backup-20261014T023000Z
```

A backup is a folder `ommo-backup-<UTC time>/` with `ommo.db` (consistent copy via `VACUUM INTO`, safe while the server runs), `uploads.tar`, `releases.tar`, `events.jsonl`, `manifest.json` (row counts per table, schema version, size and SHA-256 per file) and `SHA256SUMS` (`sha256sum -c SHA256SUMS` works too). It is written as `.partial` and renamed when complete. The live site is not in it: after a restore it is rebuilt from the database, or a release is restored.

Copy each new backup **off the host** to encrypted storage (for example `restic`, `age`-encrypted tarballs or an encrypted bucket). A backup that sits only next to the data does not survive losing the disk.

**Schedule (02:30 nightly):**

```sh
# Docker host, crontab -e
30 2 * * * cd /srv/ommo/app && docker compose exec -T ommo node server/admin-cli.mjs backup >> /var/log/ommo-backup.log 2>&1
# Bare Node
30 2 * * * cd /srv/ommo/app && DATA_DIR=/srv/ommo/data /usr/bin/node server/admin-cli.mjs backup --out /srv/ommo/backups >> /var/log/ommo-backup.log 2>&1
```

```bat
:: Windows Task Scheduler (run whether the user is logged on or not, as the service account)
schtasks /Create /TN "OMMO backup" /SC DAILY /ST 02:30 /RU "<service account>" ^
  /TR "cmd /c \"set DATA_DIR=D:\ommo\data&& cd /d D:\ommo\app&& C:\node24\node.exe server\admin-cli.mjs backup --out E:\ommo-backups >> E:\ommo-backups\backup.log 2>&1\""
```

### 5.3 Restoring

1. Stop the server: `docker compose stop ommo` (or `systemctl stop ommo`).
2. Verify the backup: `node server/admin-cli.mjs verify <backupDir>`.
3. Restore: `node server/admin-cli.mjs restore <backupDir> --target <DATA_DIR> --force`. Without `--force` it refuses to touch a folder that has a database. With `--force` the current `ommo.db` (and its `-wal`/`-shm`), `uploads/`, `releases/` and `events.jsonl` are **moved** to `<DATA_DIR>/pre-restore-<time>/`, not deleted. It refuses a backup whose checksums do not match, and it refuses while a publish holds the lock. After restoring it compares every table's row count with the manifest.
   In Docker, with the container stopped: `docker compose run --rm --entrypoint node ommo server/admin-cli.mjs restore /data/backups/<name> --target /data --force` (copy an off-host backup into the volume first).
4. Start the server. The live site still shows what was published before; bring it in line with the restored content: `node src/build.mjs --production` with the service's `DATA_DIR` and `SITE_DIR` (it reads the published content from the database and takes the publish lock), or Admin › Publish › Restore on the newest release.
5. Check `/readyz`, sign in, look at Leads and the home page. Delete `pre-restore-*` once you are sure (it holds PII).

### 5.4 Restore drill (quarterly, and after any change to backup code)

`node scripts/restore-drill.mjs` (also part of `npm run ci`) seeds a throwaway data folder, backs it up, restores it elsewhere, compares row counts and file checksums, and checks that a tampered backup and an overwrite without `--force` are refused. Record the result in the operations log. Once a quarter, also restore a **real** off-host backup onto a scratch host and open the admin.

## 6. Incident response

Open an incident note (time, who, what you see) before changing anything. Personal data involved? Start the GDPR clock: the supervisory authority must be told within 72 hours of awareness of a personal-data breach. Contact the privacy office (privacyofficers@indegene.com).

| Symptom | Checks | Actions |
|---|---|---|
| Site down (502/504 from nginx) | `docker compose ps`; `curl -i 127.0.0.1:4173/healthz`; `docker compose logs --tail 200 ommo` | Container restarting: see §9. Up but slow: check `/metrics` latency, CPU, disk. `docker compose restart ommo` (takes ~5 s). |
| `/readyz` 503 | The JSON names the failing check: `db`, `site` or `disk` | `db`: disk or permissions on `DATA_DIR`, database locked by a stray process. `site`: live folder missing, see §8 "Live site missing". `disk`: §8 "Disk full". |
| Forms fail / no leads | `ommo_leads_total` by result; access log for `POST /api/leads` statuses; Admin › Leads | 403 = origin not in `ALLOWED_ORIGINS` or a proxy changes `Origin`. 422 = validation or bot check (`POW_SECRET` changed while forms were open is harmless). 429 = rate limit (check `TRUST_PROXY=1`, else every client shares the proxy's address). |
| Lead alert e-mails missing | Admin › Settings › test alert; outbox table count on the dashboard; log lines with `[leads] alert` | SMTP credentials or TLS; alerts above `LEAD_ALERTS_MAX`/hour are skipped by design (leads are still stored). |
| Spam flood | `ommo_leads_total{result="spam"}`, Admin › Leads flagged | Raise `POW_DIFFICULTY` (e.g. 18), lower `LEADS_RATE_MAX`, add `limit_req` on `/api/` in nginx, enable the Turnstile adapter (`BOT_CHECK_PROVIDER`). Mark junk as spam; retention deletes it. |
| Someone guessing passwords | `ommo_lockouts_total`, Audit: `login.failed` / `login.locked` | Lockouts are per account (15 min). Restrict `/admin` by IP at nginx (`allow`/`deny`) during the attack. Check that MFA is on. |
| Suspected account compromise | Audit for the user: sign-ins, exports, publishes | `node server/admin-cli.mjs reset-password --email <e>` (ends their sessions), or `purge-sessions` for everyone (§7.3); rotate `ADMIN_SESSION_SECRET`; review what they changed and roll back content (Admin › Publish). Treat a leads export as a possible breach. |
| Partner misuse | Admin › Partner access log | `node server/admin-cli.mjs disable-partner --username <u>` (§7.4). |
| Publish stuck / "another build is running" | `cat $DATA_DIR/publish.lock` (pid, host, since) | A lock is ignored once its process is gone or it is 15 minutes old. If the pid is alive and not a build, stop that process; never delete the lock while a build runs. |
| Defacement / wrong content live | Admin › Publish history and Audit | Restore the last good release (Admin › Publish). Then find out who published (Audit) and rotate that account. |

## 7. Secrets and access

### 7.1 Secret rotation

Change the value in `.env` (or the secret store), then `docker compose up -d` (a restart). Effects:

| Secret | What rotation does | Notes |
|---|---|---|
| `ADMIN_SESSION_SECRET` | Every admin session cookie stops verifying: all admins sign in again. | Rotate after a suspected compromise and yearly. **Required in production**: the server refuses to start when it is unset, shorter than 32 characters, repetitive (fewer than 10 different characters), a placeholder, or equal to another secret. In development an unset value falls back to a generated key in `settings`. |
| `PARTNER_SESSION_SECRET` | Every partner is signed out. | Same (required in production). |
| `DOWNLOAD_SECRET` | Signed download links already emailed stop working (visitors request a new link; links are valid 72 hours anyway). | Required in production, same rules as the session secrets. |
| `MFA_ENCRYPTION_KEY` | **Existing TOTP enrolments can no longer be decrypted.** Order: (1) for every admin, `node server/mfa-cli.mjs reset --email <e>` (turns two-step off and signs them out; audited); (2) change the key and restart; (3) each admin enrols again at the next sign-in. | Rotate only after a key leak; announce it first. `node server/mfa-cli.mjs status --email <e>` shows the state. |
| `POW_SECRET` | The bot-check HMAC key that signs proof-of-work challenges (`/api/pow`). Rotation only invalidates challenges already handed out; open forms fetch a new one automatically. | Harmless; rotate with the others. Unset = random per process. |
| `SMTP_PASS` / `BOT_CHECK_SECRET` / `METRICS_TOKEN` | Change at the provider first, then here. | Update the Prometheus scrape config with a new `METRICS_TOKEN`. |

Never put a secret in `content/`, the repository, an image build argument or a log line. The pre-commit hook refuses staged secrets and data files.

### 7.2 One-time passwords

`create-admin` and `reset-password` print a one-time password once; send it over a different channel from the e-mail address.

### 7.3 Sign everyone out

```sh
node server/admin-cli.mjs purge-sessions              # admins and partners
node server/admin-cli.mjs purge-sessions --admins     # or --partners
```

Rotating the session secrets (§7.1) has the same effect for cookies already issued.

### 7.4 Disable a partner

`node server/admin-cli.mjs disable-partner --username <name>` deactivates the account and ends its sessions (re-enable in Admin › Partners). Their files stay; delete or reassign them in Admin › Partner resources.

## 8. Common faults

**Disk full.** `/readyz` reports `disk`. Check `du -sh $DATA_DIR/*`: `backups/` (prune with a smaller `--keep-days`, move old ones off-host), `cache/` (safe to delete: `rm -rf $DATA_DIR/cache`), `releases/` (five kept), `events.jsonl` (capped by `EVENTS_MAX_MB`), container logs (rotated by compose). Never delete `ommo.db-wal` by hand.

**Live site missing** (`/readyz` `site`). Restart the container (the entrypoint re-seeds an empty site folder from the image), or rebuild: `node src/build.mjs --production` with the service's `DATA_DIR`/`SITE_DIR`, or restore a release.

**Database locked / `SQLITE_BUSY` in the log.** Another process holds the database (a hand-run script, a stuck backup). `fuser $DATA_DIR/ommo.db` (Linux) and stop it. Backups use a read-only connection and do not block the server.

## 9. Server won't start

Run the server in the foreground to see the first error: `docker compose run --rm ommo` or `node server/server.mjs`.

1. **`Unsupported Node.js`**: install Node 24.11+ (below 25), or put it first on PATH (on the development workstation the default `node` is 22: see README "Run it"). The image pins `node:24-slim`.
2. **`[security] ADMIN_SESSION_SECRET is not set` (or `DOWNLOAD_SECRET` / `PARTNER_SESSION_SECRET`, or "is shorter than 32 characters", "is too repetitive", "looks like a placeholder", "must all be different") followed by `Refusing to start in production`**: generate a separate value for each (`node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`) and set them in `.env`. Setting `ADMIN_SESSION_SECRET` / `PARTNER_SESSION_SECRET` for the first time signs everyone out once.
3. **`[security] No bot verifier is active`**: remove `BOT_CHECK=mock` from production settings.
4. **`EADDRINUSE`**: something else listens on `PORT`; stop it or change `PORT` (and nginx's upstream).
5. **`EACCES` / `EPERM` on `/data`**: the volume must be writable by the `node` user (uid 1000): `docker compose run --rm --user root --entrypoint chown ommo -R node:node /data`.
6. **Migration error** (log names the migration): the database is newer than the code (a rollback without restore, see §3.2) or damaged: restore the last backup.
7. **`[init] rebuild failed`**: the server still starts with the previous site; read the build output in the log (usually content that fails validation) and fix it in the admin, then publish.
8. **Healthy locally but 502 through nginx**: upstream address/port, `proxy_pass`, firewall, and that compose publishes `127.0.0.1:4173`.
9. Still stuck: restore the last backup into a fresh volume on a scratch container and compare.

## 10. Routine checks

| When | What |
|---|---|
| Daily (automatic) | Backup job; lead retention job (server, daily); alert rules. |
| Weekly | Glance at error log lines, lockouts and spam counters; free disk. |
| Monthly | `npm audit` (also in `npm run ci`); Node 24 patch release: update `.nvmrc`, rebuild the image. |
| Quarterly | Restore drill on a real backup (§5.4); review admin and partner accounts; rotate secrets if staff changed. |
