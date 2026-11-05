# 17. Troubleshooting and FAQ

This chapter covers the problems a new developer hits most often and how to fix them, plus short answers to common questions. Production faults (disk full, a missing live site, a server that won't start) are covered in more depth in [13-deployment-and-operations.md](13-deployment-and-operations.md).

## 17.1 Troubleshooting

### "Unsupported Node.js" or `node:sqlite` not found
The platform needs Node **24.11 or later, below 25** (`engines` in [package.json](../../package.json)), because it uses the built-in `node:sqlite`. Check with `node --version`. If an older Node comes first on your `PATH`, put Node 24 in front of it for the shell session, for example `export PATH="/path/to/node-v24/bin:$PATH"`.

### I edited `content/*.json` but the site did not change
`content/*.json` is only the **seed**. It is imported into the database on first run. After that, the site is built from the database (`content_docs.published_json`). Use one of these:
- Change the content in the admin and publish.
- Build from files for a quick local check: `CONTENT_SOURCE=files node src/build.mjs`.
- For a change that must reach an existing database, write a migration script like [scripts/migrate-final-round.mjs](../../scripts/migrate-final-round.mjs).

See [05-content-model-and-data.md](05-content-model-and-data.md).

### The production build stops with an exit code
[src/build.mjs](../../src/build.mjs) uses exit codes so scripts can tell failures apart:

| Code | Meaning | Fix |
|---|---|---|
| 1 | Bad flags, a JS syntax error in the site bundle, or a content validation failure | Read the message. Fix the content or code. |
| 2 | Production build blocked: placeholders or verification flags are unresolved | Run a review build (`node src/build.mjs`) to list them, then resolve or remove each one. Use `--allow-placeholders` only for previews. |
| 3 | Broken internal links or anchors | Fix the links. `OMMO_LINKS_WARN=1` downgrades this to a warning for local work. |
| 4 | The new build could not be moved into place | Usually a file lock on Windows. The previous build is unchanged and the new one is in `<out>.tmp/`. Close whatever holds the folder and rebuild. |
| 5 | Another build or publish holds the lock | Wait for it to finish, then retry. |

### Changes don't show on the running server
The server serves the built folder (`dist/` by default, or `SITE_DIR`). After a code or template change, rebuild with `node src/build.mjs --production`. The server picks up the new files without a restart. After a server code change, restart `node server/server.mjs`. Don't rebuild the live folder while someone else is editing the same files.

### I can't sign in to the admin over plain http
Admin cookies are `Secure` by default, so browsers drop them on plain http, except on localhost. On another plain-http development host, set `INSECURE_DEV_COOKIES=1`. It is ignored when `NODE_ENV=production`.

### An admin lost their password or authenticator
- Password: `node server/admin-cli.mjs reset-password --email <address>`
- Two-step login: `node server/mfa-cli.mjs reset --email <address>` turns it off and signs the user out. They enrol again at the next sign-in. Every reset is audited.
- Sign everyone out: `node server/admin-cli.mjs purge-sessions` (add `--admins` or `--partners` to limit it)

All CLIs use `DATA_DIR` (default `local-data/`). See [07-admin-cms.md](07-admin-cms.md).

### The server refuses to start in production
Production refuses to start without strong, distinct `DOWNLOAD_SECRET`, `ADMIN_SESSION_SECRET` and `PARTNER_SESSION_SECRET` values, or with `BOT_CHECK=mock`. The log names the problem. See [10-security.md](10-security.md) and [14-configuration-reference.md](14-configuration-reference.md).

### `EADDRINUSE` on start
Something else is using `PORT` (default 4173). Stop it or set another `PORT`.

### Browser tests fail to launch Chrome
The browser tests drive an installed Chrome (or Edge) through `playwright-core`. `tests/qa.mjs` looks in fixed Windows install paths. Install Chrome in the default location, or adjust the path in the test. See [12-testing-and-ci.md](12-testing-and-ci.md).

### Tests pass alone but fail in CI on a busy machine
The admin accessibility suite (session timeouts) and a few browser waits are timing-sensitive. CI gives each test server its own port and waits for readiness instead of sleeping. A failure that only happens under heavy CPU and passes when the suite runs on its own is usually load. Rerun the suite alone to confirm before you change code. See [12-testing-and-ci.md](12-testing-and-ci.md) §7.

### A form says it cannot be sent
Public forms need the Node server. They post to `/api/leads` after a proof-of-work challenge from `/api/pow`. They do not work on a static host such as Netlify. The `--netlify-review` build replaces them with a note (see §17.2).

### Where are leads stored? Can I copy the database to test?
Leads are in `DATA_DIR/ommo.db`. **Never copy the real database for testing**, because it holds personal data. Tests create throwaway data folders. To get an admin on a throwaway folder: `DATA_DIR=<tmp> node server/admin-cli.mjs create-admin …`.

## 17.2 FAQ

**Is this a static site or an app?** Both. The public pages are static HTML generated at build time. A small Node server serves them and adds lead capture, the admin CMS and the partner portal. See [02-architecture.md](02-architecture.md).

**Why no frameworks or npm dependencies?** It keeps the attack surface, upgrades and supply-chain risk small, and makes a strict Content Security Policy possible. The only packages are two development dependencies, `playwright-core` and `axe-core`, which only tests and tools use. Nothing from npm runs in production.

**Can editors change the page structure?** No. Editors change content (text, figures, images and case studies) within schemas ([server/content-schema.mjs](../../server/content-schema.mjs), [server/case-schema.mjs](../../server/case-schema.mjs)). Structure changes are code changes.

**Can editors publish?** Yes. The owner chose direct publishing. Every publish is recorded and can be rolled back from the admin.

**How do I make a copy for review on Netlify?** Run `node src/build.mjs --production --netlify-review`. It writes `review-netlify/`, which you can drag onto Netlify Drop. That build:
- is marked not to be indexed (meta tag, `robots.txt`, `X-Robots-Tag`, no sitemap)
- shows a "Review copy" banner
- switches the forms off with a note
- hides the partner and admin links
- skips the analytics and CSP-report endpoints
- leaves out the pre-compressed files

`dist/` is not affected. The copy is public to anyone with its link.

**Where is the practice name set?** `practiceName` (full name) and `brand` (OMMO) are in `content/site.json`. Visible copy must use the full name. See [15-decisions-and-history.md](15-decisions-and-history.md).

**How do I regenerate the logo or share image?** Run `node tools/logo-image.mjs`, then `--dark` and `--square`, and then `node tools/og-image.mjs`. They need Chrome. See [06-public-site.md](06-public-site.md).

**What does "a practice of Indegene" link to?** Nothing in the header. It is plain text. The footer links to indegene.com. Each page keeps to 2–3 indegene.com links at most.
