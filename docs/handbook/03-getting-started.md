# Getting started

What this covers: how to get the Omnichannel Marketing & Media Operations (OMMO) website running on your own machine, from an empty clone to a signed-in admin. It lists the tools you need, the first-run steps, every npm script, the git hook, and ends with a 15-minute guided tour in which you edit a case-study figure in the admin, publish it, and see it on the public site.

For what the parts are and how they fit together, read [01-overview.md](01-overview.md) and [02-architecture.md](02-architecture.md) first. Every environment variable mentioned here is described in full in [14-configuration-reference.md](14-configuration-reference.md).

## 1. Prerequisites

| Tool | Version | Why | Where the code checks it |
|---|---|---|---|
| Node.js | Node 24 or later in the 24 line: `>=24.11 <25`. The pinned version is in [.nvmrc](../../.nvmrc) (`24.21.0`). | The build, server, CLI and CI use `node:sqlite` and Node 24 behavior. There are no runtime npm dependencies. | [server/runtime-check.mjs](../../server/runtime-check.mjs) `assertRuntime()` exits with code 1 on any other version. `package.json` `engines` plus [.npmrc](../../.npmrc) `engine-strict=true` make `npm install` refuse it too. |
| npm | The one that ships with Node 24 | Runs the scripts and installs the two dev-only packages (`playwright-core`, `axe-core`). | |
| Git | Any recent version | The repository is a local git repo. The pre-commit hook is a shell script, so on Windows use Git Bash (it ships with Git for Windows). | [scripts/pre-commit.sh](../../scripts/pre-commit.sh) |
| Google Chrome | Installed browser | Only for the browser test suites. Playwright drives your installed Chrome; it does not download its own browser. | See below. |
| Microsoft Edge | Installed browser | Only for the public QA suite (`npm test`), which runs a smoke pass in Edge. | [tests/qa.mjs](../../tests/qa.mjs) `BROWSERS.edge` |

> **Node 25 is refused.** "Node 24 or later" means a 24.x release from 24.11 up. To try another version on purpose, set `OMMO_SKIP_NODE_CHECK=1`; the check then only warns. Never do this in production.

### How the browser tests find Chrome

The browser suites call `chromium.launch({ executablePath })` from `playwright-core`, so they need the path to an installed Chrome:

| Suite | How the path is chosen |
|---|---|
| [tests/admin-e2e.mjs](../../tests/admin-e2e.mjs), [tests/admin-a11y.mjs](../../tests/admin-a11y.mjs), [tests/offer-scroll-e2e.mjs](../../tests/offer-scroll-e2e.mjs) | `process.env.CHROME`, else `C:/Program Files/Google/Chrome/Application/chrome.exe` |
| [scripts/ci.mjs](../../scripts/ci.mjs) | `process.env.CHROME`, else the Windows path above on Windows, or `/usr/bin/google-chrome` elsewhere. It passes `CHROME` on to each suite. If the file does not exist, each browser step **fails** with "Chrome not found at … (set CHROME)". |
| [tests/qa.mjs](../../tests/qa.mjs) | Fixed paths only: `C:/Program Files/Google/Chrome/Application/chrome.exe` and `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`. It does **not** read `CHROME`. On a machine with other paths, edit `BROWSERS` in the file. |

Example for Linux or macOS:

```bash
export CHROME="/usr/bin/google-chrome"            # Linux
export CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"   # macOS
```

### Putting Node 24 first on PATH

If your default `node` is another version, every `npm run …` fails with `Unsupported Node.js …`. Put Node 24 first on PATH in each new terminal, or use `nvm use` / `fnm use` (both read `.nvmrc`). [README.md](../../README.md) ("Run it") lists the commands for a portable install, for example in Git Bash:

```bash
export PATH="/path/to/node-v24.21.0:$PATH"
node -v        # v24.21.0
```

The pre-commit hook does this by itself: when the `node` on PATH is not Node 24, it looks for `$HOME/tools/node-v<.nvmrc>-win-x64` and `/c/Users/$USERNAME/tools/node-v<.nvmrc>-win-x64`.

## 2. First run

All commands run from the repository root.

1. **Install the dev dependencies.**

   ```bash
   npm install
   ```

   This installs only `playwright-core` and `axe-core`, which the browser tests use. The site, server and build need nothing from npm.

2. **Install the git hook** (once per clone, see [section 5](#5-the-git-hook)).

   ```bash
   npm run hooks:install
   ```

3. **Build the site.**

   ```bash
   npm run build
   ```

   This is a *review build* (see [section 4](#4-day-to-day-commands)). It writes the site to `dist/` and reports to `reports/`. It reads content from `content/*.json` because no database exists yet. The last lines look like this:

   ```text
   Built … pages in … ms (review mode), build <16-hex-digit id>
     … placeholders, … verification flags -> reports/CONTENT-STATUS.md
   ```

4. **Start the server.**

   ```bash
   npm start
   ```

   The server ([server/server.mjs](../../server/server.mjs)) listens on `http://127.0.0.1:4173/` by default (`HOST`, `PORT`). On the first start it creates `local-data/` (the default `DATA_DIR`), creates `local-data/ommo.db`, and imports `content/*.json` into the `content_docs` table. From then on the database, not the JSON files, holds the content ([05-content-model-and-data.md](05-content-model-and-data.md)). It prints:

   ```text
   Local site: http://127.0.0.1:4173/   (health: /healthz)
   Leads: database · admin inbox http://127.0.0.1:4173/admin/leads · email alerts: not configured (logged to the outbox)
   ```

   `npm run dev` does steps 3 and 4 in one command.

5. **Check it.** Open `http://127.0.0.1:4173/`, or:

   ```bash
   curl -s http://127.0.0.1:4173/healthz      # {"ok":true,"build":"…"}
   curl -s http://127.0.0.1:4173/readyz       # database, live site and free disk checks
   ```

In development (`NODE_ENV` unset) you do not need any secrets. The session, download and two-step keys fall back to values generated and stored in the database `settings` table, cookies work over plain `http://127.0.0.1`, and admin two-step verification is optional. Production is stricter: see [13-deployment-and-operations.md](13-deployment-and-operations.md).

## 3. Creating the first admin

There is no sign-up page. Accounts are created with the admin command-line tool, [server/admin-cli.mjs](../../server/admin-cli.mjs). It works on `DATA_DIR` (default `local-data/`), so run it with the same `DATA_DIR` as the server.

```bash
node server/admin-cli.mjs create-admin --email you@example.com --name "Your Name"
# or: npm run admin -- create-admin --email you@example.com --name "Your Name"
```

It prints a 20-character one-time password **once**:

```text
Created admin you@example.com (database: …/local-data/ommo.db).
One-time password (shown once, must be changed at first sign-in): …
```

The password is never written to disk. At first sign-in the admin must change it before any other page opens.

### All admin-cli commands

| Command | What it does | Exit codes |
|---|---|---|
| `create-admin --email <email> --name <name> [--role editor]` | Creates a user with role `admin` (default) or `editor`, a one-time password and `must_change_password` set. Refuses an e-mail that already has an account. Writes a `user.create` audit row. | 0 ok, 1 bad input or duplicate |
| `reset-password --email <email>` | Sets a new one-time password, signs out all of that user's sessions, writes a `password.reset` audit row. | 0, 1 |
| `list-users` | Prints `id`, `email`, `name`, `role` and "(must change password)" per user, tab separated. | 0 |
| `purge-sessions [--admins \| --partners]` | Deletes sessions (default: both admins and partners), writes a `sessions.purge` audit row. Everyone affected must sign in again. | 0 |
| `disable-partner --username <name>` | Sets the partner inactive and ends their sessions in one transaction (re-enable in Admin › Partners). | 0, 1 unknown partner |
| `backup [--out <dir>] [--keep-days <n>]` | Consistent backup of `DATA_DIR` (default `--out` is `DATA_DIR/backups`, `--keep-days` 30). See [13-deployment-and-operations.md](13-deployment-and-operations.md#6-backups-and-restores). | 0, 1 bad `--keep-days`, 2 failed |
| `verify <backupDir>` | Checks every file in a backup against its SHA-256. | 0 valid, 2 not valid |
| `restore <backupDir> [--target <dataDir>] [--force]` | Restores a backup into `--target` (default `DATA_DIR`). Refuses an existing database without `--force`. | 0, 2 refused or failed |

Any other command prints the usage text and exits with 1. Flags can also be written `--email=you@example.com`.

A second tool, [server/mfa-cli.mjs](../../server/mfa-cli.mjs), handles two-step verification:

| Command | What it does |
|---|---|
| `node server/mfa-cli.mjs status --email <email>` | Shows whether two-step verification is on and how many recovery codes are left. |
| `node server/mfa-cli.mjs reset --email <email>` | Turns two-step verification off for a user who lost their authenticator, signs out their sessions, writes an `mfa.reset` audit row. |

## 4. Day-to-day commands

Every script in [package.json](../../package.json):

| Script | Runs | What it does |
|---|---|---|
| `npm run build` | `node src/build.mjs` | Review build into `dist/`: placeholders and "Verify" flags are visible, every page is `noindex`, `robots.txt` disallows everything, and the internal pages `/__review/` (content status) and `/design-system/` are included. Writes `reports/CONTENT-STATUS.md` and `reports/nginx-site.conf`. |
| `npm run build:prod` | `node src/build.mjs --production` | Production build. **Fails with exit code 2** while any placeholder or verify flag remains. This is the release gate. |
| `npm run build:prod-preview` | `node src/build.mjs --production --allow-placeholders` | Production rendering with placeholders allowed. For preview only. |
| `npm start` | `node server/server.mjs` | Serves the built site and runs the lead API, admin (`/admin`), partner portal (`/partner`), `/healthz`, `/readyz` and `/metrics`. |
| `npm run dev` | `node src/build.mjs && node server/server.mjs` | Review build, then start the server. |
| `npm test` | `node tests/qa.mjs` | The public QA suite in Chrome and Edge (crawl, axe-core accessibility, layout, journeys) against `dist/`. Writes `reports/QA-REPORT.md` and `qa-artifacts/`. Build first. |
| `npm run test:unit` | `node --test tests/*.test.mjs` | All unit, security, privacy and SRE tests. No browser. |
| `npm run test:admin` | `node tests/admin-e2e.mjs` | Admin and partner journeys in Chrome, on its own build and throwaway data. |
| `npm run test:admin-a11y` | `node tests/admin-a11y.mjs` | Admin and partner accessibility in Chrome (axe, reflow, keyboard, session timeout). |
| `npm run test:offer` | `node tests/offer-scroll-e2e.mjs` | Offer-panel scroll test in Chrome on `dist/`, or on another build: `npm run test:offer -- .out-x`. |
| `npm run ci` | `node scripts/ci.mjs` | The full gate. See [12-testing-and-ci.md](12-testing-and-ci.md#3-ci-pipeline). |
| `npm run ci:full` | `node scripts/ci.mjs --qa` | The gate plus the public QA suite on an isolated review build. |
| `npm run admin` | `node server/admin-cli.mjs` | The admin CLI. Pass arguments after `--`, for example `npm run admin -- list-users`. |
| `npm run backup` | `node server/admin-cli.mjs backup` | Backs up `DATA_DIR`. |
| `npm run restore-drill` | `node scripts/restore-drill.mjs` | Backs up a seeded throwaway data folder, restores it elsewhere and compares. |
| `npm run hooks:install` | `git config core.hooksPath scripts/hooks` | Points git at the repository's hooks folder. |
| `npm run sbom` | `node scripts/sbom.mjs` | Writes a CycloneDX software bill of materials to `reports/sbom.json`. |

Useful variations:

```bash
OMMO_OUT=mywork npm run build          # isolated build into .out-mywork/ (dist/ untouched)
CONTENT_SOURCE=files npm run build     # build from content/*.json even when the database exists
```

**Where a hand-run build reads content.** Once `local-data/ommo.db` exists, `npm run build` reads the **published** content from the database, not `content/*.json` ([src/lib/content-source.mjs](../../src/lib/content-source.mjs) `resolveContentSource`). So a hand-run build never overwrites what the admin published. Drafts and hidden case studies never reach a plain build.

**The live-site lock.** A build into `dist/` takes `DATA_DIR/publish.lock`, the same lock the admin publish uses. If a publish is running, the build exits with code 5 and leaves `dist/` unchanged.

## 5. The git hook

The repository keeps its hooks in [scripts/hooks/](../../scripts/hooks/). `npm run hooks:install` runs `git config core.hooksPath scripts/hooks`, so git runs [scripts/hooks/pre-commit](../../scripts/hooks/pre-commit), which calls [scripts/pre-commit.sh](../../scripts/pre-commit.sh). The hook:

1. Finds Node 24 (see [section 1](#putting-node-24-first-on-path)) and stops if it cannot.
2. **Refuses data and secret files.** A staged path under `local-data/`, `private/` or `qa-artifacts/`, a file ending in `.db`, `.db-wal`, `.db-shm`, `.sqlite`, `.jsonl.bak`, `.pem` or `.key`, or any `.env*` file other than `.env.example` stops the commit.
3. **Refuses secret values in the diff.** Added lines that contain a private key header, or `ADMIN_SESSION_SECRET=`, `PARTNER_SESSION_SECRET=` or `DOWNLOAD_SECRET=` followed by 16+ characters, or `SMTP_PASS=` with a value, stop the commit.
4. Runs `node --check` on every staged `.mjs` file.
5. Runs the unit and security tests: `node --test --test-reporter=dot tests/*.test.mjs`.

The browser suites do not run in the hook; they run in `npm run ci`. In an emergency you can skip the hook with `git commit --no-verify`, then run `npm run ci` before anything ships.

## 6. A 15-minute guided tour

You will change a headline figure on a case study, preview it, publish it, see it live, and roll it back. This is the same journey that [tests/admin-e2e.mjs](../../tests/admin-e2e.mjs) automates. The admin itself is described in [07-admin-cms.md](07-admin-cms.md); the publish pipeline in [02-architecture.md](02-architecture.md).

```mermaid
sequenceDiagram
    participant You
    participant Admin as /admin (server/admin.mjs)
    participant DB as ommo.db content_docs
    participant Build as src/build.mjs (child process)
    participant Site as dist/ (live site)
    You->>Admin: edit figure, Save
    Admin->>DB: write draft_json
    You->>Admin: Publish
    Admin->>Build: export drafts to a temp folder, build (CONTENT_DIR, OMMO_OUT_DIR)
    Build-->>Admin: success
    Admin->>Site: swap the new build in, keep a release
    Admin->>DB: draft becomes published_json
    You->>Site: open /case-studies/…/
```

**Minute 0–3: start and sign in.**

1. Run `npm run dev` (build and start).
2. In a second terminal: `node server/admin-cli.mjs create-admin --email you@example.com --name "You"`. Copy the one-time password.
3. Open `http://127.0.0.1:4173/admin`. You land on `/admin/login`. Sign in with the e-mail and the one-time password.
4. You are sent to `/admin/account` and must set a new password. Short or common passwords are refused ([server/password-policy.mjs](../../server/password-policy.mjs)); a passphrase such as four random words works. After saving you see the dashboard at `/admin`.
5. Optional: Account › two-step verification shows a QR code to enrol an authenticator app. In development this is optional; in production admins must enrol.

**Minute 3–7: edit a figure.**

1. Open `/admin/cases`, search for `pain-relief`, and open the case `pain-relief-portfolio-market-share` (`/admin/cases/pain-relief-portfolio-market-share`).
2. The headline figures come from the case's `headline` list. In the seed ([content/case-studies.json](../../content/case-studies.json)) the first one is:

   ```json
   { "value": "$45M", "label": "incremental sales over 2 years" }
   ```

3. Change the first figure's label (field `fig_label_0`), for example to `incremental sales over two years (tour)`. Click the save button in the sticky bar at the bottom.
4. You see "Draft saved". The public page has **not** changed yet: open `http://127.0.0.1:4173/case-studies/pain-relief-portfolio-market-share/` and check. The edit is only in `draft_json`.

**Minute 7–10: preview.**

1. Open `/admin/publish`. The page lists the draft change in plain words ("Case studies").
2. Click the preview button. The server runs a build of the drafts into a separate preview folder. When it finishes you return with a "preview" message.
3. Open the preview of the case under `/admin/preview/case-studies/pain-relief-portfolio-market-share/`. It shows your new label and an admin preview banner. Only a signed-in admin can see it.

**Minute 10–13: publish and see it live.**

1. Back on `/admin/publish`, type a note (for example `tour`) and click Publish. The server exports the drafts, runs [src/build.mjs](../../src/build.mjs) in a child process, and swaps the new build into `dist/` only if the build passes. The page shows the steps (check, export, build, swap) as they run.
2. When it says the publish worked, reload the public case page. The new label is live. The publish page now says there are no draft changes.

In development the publish build runs without `--production`, so it is a review build. In production (`NODE_ENV=production`) it runs with `--production` and fails while any placeholder or verify flag remains (`PUBLISH_BUILD_ARGS` changes this).

**Minute 13–15: roll back.**

1. On `/admin/publish`, the release history lists the last five releases and a "Site before the first publish" baseline. Click its restore button, then click again to confirm.
2. Reload the public page: the original label is back, and the case in the admin shows the restored content.
3. Look at Admin › Audit log: your sign-in, the content change, the publish and the rollback are all recorded.

You have now seen the whole content loop. Next steps:

- How tests work and how to add one: [12-testing-and-ci.md](12-testing-and-ci.md).
- Running it for real: [13-deployment-and-operations.md](13-deployment-and-operations.md).
- Every setting: [14-configuration-reference.md](14-configuration-reference.md).
