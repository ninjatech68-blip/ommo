# Squad B2 log: engineering, CI, admin and portal UX

All 6 tasks are done. Final checks on 16 Oct: `node --test tests/*.test.mjs` gave 126 tests, 125 passed, 1 skipped (POSIX-only), 0 failed. Full CI with QA passed twice, once with no extra load (run 7) and once beside an 8-thread CPU burner (run 8). Temp folders, `.out-ci-*`, `.out-loadtest`, the probe build, the Docker container, volume and image are removed. `local-data/`, `site/` and the :4173 server were not touched. Nothing is committed.

Files changed or added by B2: `scripts/ci.mjs`, `scripts/loadtest.mjs` (new), `server/log.mjs`, `server/qr.mjs` (new), `server/admin-mfa.mjs`, `server/admin-views.mjs`, `server/admin-assets/admin.css`, `server/admin-assets/admin.js`, `server/partner.mjs`, `server/partner-assets/partner.css`, `server/partner-assets/partner.js` (new), `Dockerfile`, `tests/helpers/serve.mjs` (new), `tests/readyz.test.mjs`, `tests/qr.test.mjs`, `tests/partner-idle.test.mjs` (new), `tests/admin-e2e.mjs`, `tests/admin-a11y.mjs`, `tests/offer-scroll-e2e.mjs`, `tests/qa.mjs`, `docs/backend/CAPACITY.md` (new). The edits to other test files are small: `agent: false` in the `call` helper of 6 unit-test files, plus the publish-copy assertion in `tests/admin-ux-sprint3.test.mjs`.

## Task 2: /readyz with an absolute SITE_DIR (done)
- `server/log.mjs`: `createObservability` defaults now use `resolve(ROOT, SITE_DIR)` (as `server.mjs` does) instead of `join`.
- New test `tests/readyz.test.mjs`: absolute SITE_DIR gives 200, site ok and the build id; the relative form still works; a missing index.html still gives 503.

## Task 1: CI under load (code done; runs below)
Causes and fixes:
- **Port clash (offer-scroll "fails in 1 s").** `ci.mjs` picks a port with listen(0)-then-close, and another process can take it before the child binds; the old harness loops then polled `/healthz` 50 x 200 ms and carried on regardless, so a clash meant testing someone else's server (or nothing). New shared helper `tests/helpers/serve.mjs` (`startServer`, `until`, `freePort`): it waits for the server's own "Local site:" line (printed only after a successful listen), retries on a fresh port on EADDRINUSE or an early exit, then polls `/healthz` until 200 (90 s deadline). Used by `offer-scroll-e2e.mjs`, `admin-e2e.mjs`, `admin-a11y.mjs` and `qa.mjs` (qa's old start-up promise hung forever on EADDRINUSE, and its rate-limit server assumed PORT+1 was free).
- **admin-a11y idle wait / redirect to sign-in.** The whole suite ran with `ADMIN_IDLE_MS=30 s`, so a 57 s publish under load outlived the session. The main server now keeps the normal 30-minute idle; the session-timeout section starts a second server on the same data with the 30 s idle and signs in there. Fixed sleeps after "Stay signed in" are replaced by polling (`until`). Waits for the dialog allow for late timers.
- **Publish click timeout (admin e2e).** `page.click` on publish/preview/rollback waited on its 30 s action timeout while the POST held the navigation. These clicks now use `noWaitAfter` and the following `waitForURL` owns the (120 s) wait.
- **ECONNRESET in the PoW unit test.** The unit-test HTTP helpers used Node's global keep-alive agent, so requests reused pooled sockets that the server's 5 s keep-alive timer can close just as the next request is written (the test runs a synchronous PoW solve between requests; under load that gap is long). An idle-loop sweep (3.8 to 5.4 s gaps) did not reproduce it, so the race is load-dependent. The helpers now pass `agent: false` (a fresh connection per request); no test relies on keep-alive. Applied to the `call` helpers in admin-ux-sprint3, privacy, security, security-sprint2, unit-wave2 and unit tests (one added option each). No retries were added: nothing here was a proven-transient error that a retry should hide.
- **Autofocus read too early (found in run 2).** "partner sign-in error summary receives focus" read `document.activeElement` right after the click returned; under load the new page's autofocus had not been applied yet. Focus checks after a navigation now poll (10 s): partner sign-in error, partner password errors, publish result.
- **Shared qa-artifacts/ (found in run 3).** Another QA run on the machine held `qa-artifacts/`, and `qa.mjs` crashed with EPERM clearing it. New `QA_ARTIFACTS_DIR` in `qa.mjs`; CI passes a per-run folder (`.out-ci-<pid>-qa-artifacts`, removed with the rest; kept with `--keep`).
- **ECONNRESET in admin e2e (found in run 5, under the burner).** The harness fetched `/api/pow`, solved the proof of work synchronously (seconds on a saturated machine), then POSTed the lead; the POST was reset before any response (the server never logged it). While the event loop is blocked, fetch's pooled keep-alive socket cannot expire on the client (about 3 s) before the server closes it (5 s), so the request can land on a closing socket. I could not reproduce the exact window in isolation (sweeps of 4.9 to 5.1 s and 6 s blocks passed), so this is the best-supported cause, not a proven one. Fix: `solvePow()` in `tests/helpers/serve.mjs` yields to the event loop every 2000 hashes; used in admin-e2e (2 places), admin-a11y and qa.mjs. No retry added.
- **Interrupted runs.** CI now cleans its folders on SIGINT/SIGTERM/SIGHUP too (run 1 was killed by my own 50-minute timeout and left `.out-ci-<pid>*`, which I removed).
- **Other CI isolation.** Build folders are per run (`.out-ci-<pid>`, e2e and a11y builds under it via `E2E_OUT` / new `A11Y_OUT`), all removed at the end; `tests/helpers` is in the syntax step; the CI production build no longer passes `--allow-placeholders` (re-audit 07 release-gate note).

### CI runs (`node scripts/ci.mjs --qa`, 11 steps)
| Run | Load | Result | Cause of any failure (fixed) |
|---|---|---|---|
| 1 | 8-thread SHA-256 burner + other squads | killed at SBOM by my 50-min timeout; a11y 186/1 | partner-idle axe injection blocked by CSP (test bug) |
| 2 | 6-thread burner | 10/11; a11y 190/1; QA 150/150 | autofocus read too early |
| 3 | 6-thread burner | 10/11 | QA crashed: shared `qa-artifacts/` held by another run |
| 4 | 6-thread burner | 10/11; a11y 190/1 | JS-revealed filter box read too early (now `waitFor`) |
| 5 | 6-thread burner | 10/11; admin e2e ECONNRESET | blocking PoW solve (now `solvePow`) |
| 6 | 6-thread burner | aborted: machine suspended overnight (`ERR_NETWORK_IO_SUSPENDED`) | not code |
| **7** | **tree stable, no extra load** | **CI passed, 11/11** (e2e 125/125, a11y 191/191, offer 36/36, QA 150/150, 23.5 min) | |
| **8** | **8-thread burner** | **CI passed, 11/11** (e2e 125/125, a11y 191/191, offer 36/36, QA 150/150, 26 min) | |

Across all runs, under load, the three original flakes did not recur: the a11y idle/publish expiry, the offer-scroll port clash and the PoW unit-test ECONNRESET.

## Task 3: load test (done)
- `scripts/loadtest.mjs` (zero dependencies): builds or takes a production site, starts its own production server on a free port with a throwaway DATA_DIR and random secrets, then runs static pages, `/api/pow` + lead submit (proofs prepared in worker threads beforehand), and admin sign-in (200 seeded editor accounts, scrypt). It uses an `X-Forwarded-For` per client and reports rps, p50/p95/p99/max, errors, 429s, machine and CPU busy %. Optional JSON output.
- Baseline in `docs/backend/CAPACITY.md` (16 Oct, laptop, 16 % busy before the run, client on the same machine): static 620 rps (p95 41 ms); lead POST 300 rps (p95 45 ms); admin sign-in 22 rps at concurrency 4 (p95 354 ms); 0 errors.

## Task 5: admin polish (done)
- Publish copy: "Usually under 10 seconds" replaced with "usually takes under a minute and can take longer when the server is busy; the steps and the elapsed time are shown while it runs" (publish view, preview view, progress announcement in admin.js). The preview line now shows how long the last preview took. Not sped up: the time is the full site build, not an easy change.
- MFA enrolment QR code: new zero-dependency encoder `server/qr.mjs` (byte mode, versions 1-40, ECC L/M/Q/H, mask chosen by penalty) rendered as one SVG `<path>` with `role="img"` and a `<title>`; no script or style attribute, so the admin CSP is unchanged. The manual key and the otpauth link stay. Verified once against an independent decoder (jsQR 1.4.0, downloaded to a temp folder, not a dependency): 80/80 samples decoded, versions 1-27, all ECC levels. `tests/qr.test.mjs` pins that output by hash and checks structure; admin e2e checks the QR is shown.
- "Menu" on desktop: `.menu-btn { display: none }` was overridden by the later `.btn { display: inline-flex }`. Now `.btn.menu-btn`. Checks added in admin e2e (desktop) and a11y (1440 px).

## Task 6: partner portal idle warning (done)
- `server/partner.mjs`: signed-in pages carry a modal `<dialog>` ("Are you still there?", "Stay signed in" focused, "Sign out"), a polite live region and `/partner/assets/partner.js` (no inline script). `GET /partner/session/status` is read-only; `POST /partner/session/keepalive` needs the CSRF token, works during the forced password change, and restarts the 30 minutes. After expiry the dialog says so, focuses its heading and links to sign-in. `PARTNER_IDLE_MS` (10 s to 30 min) shortens it for tests.
- Tests: `tests/partner-idle.test.mjs` (views, status read-only, keepalive CSRF and extension, expired keepalive refused); `admin-a11y.mjs` partner section (focus, announcement, axe on the open dialog, keepalive extends, expiry).

## Task 4: Docker (done)
- `docker info`: daemon up (Docker 29.8.1, linux, 14 CPUs); Compose v5.5.1.
- `docker build -t ommo-site:b2-test .` succeeded first time, release gate included (`--production` build inside the image).
- Run with `docker compose -p ommo-b2test -f docker-compose.yml -f <scratch>/compose.b2.yml up -d --no-build`. The override replaces `env_file` (no `.env` exists; `!reset []`), sets dev-only random secrets inline, publishes on 127.0.0.1:4371 and uses its own project volume `ommo-b2test_ommo-data`. Base hardening kept: `read_only`, `cap_drop: ALL`, `no-new-privileges`, user `node`.
- Results: init seeded `/data/site` from the image; `/healthz` 200 with the build id; `/readyz` 200 (db, site, disk ok, mode production; this is the relative `SITE_DIR=../data/site`); `/` 200 (Brotli), `/what-we-do/` 200, `/admin/login` 200; Docker health `healthy`. Inside the container: `admin-cli create-admin` and `admin-cli backup` worked. Over HTTP: sign-in with the one-time password, forced password change, MFA enrolment (QR shown), then **an admin publish took 5.2 s and went live as release 2** (so the build writing to `/data` under a read-only root works). Then `compose down -v` and `docker rmi`: container, network, volume and image removed.
- Dockerfile change: the base image is now pinned by digest to the image that was built and run (`node:24-slim@sha256:a5f4366e…daee5`), with a note on how to bump it. Nothing else needed fixing.

## Notes for other squads (not edited by B2)
- **qa.mjs "Offer panels … pinned below the header" (4 checks) failed in CI run 1 only.** A probe on a review build made at the same time showed the frame scrolled away at the very end of the track (top -133 / -217 px at 1440 x 900, header bottom 69 px), where the check measures. QA then passed 150/150 in runs 2, 4 and 5, so this matched in-flight `src/` edits by another squad, not load. Worth a glance at integration: the check reads the pin at the end of the track, which is fragile.
- `server/server.mjs` start-up: the two free-text start-up lines and `[fatal]` lines still use `console` (re-audit 07 XI). Not changed: not a B2 file.
- `tests/squad-c.test.mjs` and two `unit.test.mjs` content tests failed in my first full unit run while other squads were mid-edit; from CI run 1 on, the unit step passed (125 to 126 tests, 0 fail).
- `package.json` (not a B2 file): consider a `"loadtest": "node scripts/loadtest.mjs --build"` script, and `docs/backend/RUNBOOK.md` could link `docs/backend/CAPACITY.md`.
