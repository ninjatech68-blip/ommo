> **Historical record (October 2026). Current documentation: docs/handbook/.**

# Wave 1 log: admin backend (12 Oct 2026)

## Built
- **Data layer** `server/db.mjs`: SQLite (`node:sqlite`) at `DATA_DIR/ommo.db`, WAL, versioned migrations. Tables: users, sessions, audit_log, content_docs, publish_history, settings. All SQL sits behind one repository API so PostgreSQL can replace it later. First use imports all 15 `content/*.json` files.
- **Auth** `server/auth.mjs`: scrypt, HMAC-signed session ids (only hashes stored), 30 min idle / 12 h absolute, rotation at sign-in and password change, per-session CSRF, IP and account rate limits, lockout after 5 failures for 15 min, one generic error message.
- **CLI** `server/admin-cli.mjs`: `create-admin`, `reset-password`, `list-users`. The one-time password is printed once and must be changed at first sign-in.
- **Admin UI** (server-rendered, no inline script or style, site fonts and blue): dashboard, case studies, featured cases, publish, audit log, account. Leads, Partners and Content appear as "Soon".
- **Case manager**: schema-driven form covering every field of the current case model, validation matching the build, create/edit/unpublish/archive, guards for referenced cases and live slugs, field-level audit diffs. A featured-case screen covers each offering's `proof` and EventOps.
- **Publish pipeline** `server/publish.mjs`: drafts are exported and built in a child process (`CONTENT_DIR` and `OMMO_OUT_DIR` added to `src/build.mjs`; the defaults are unchanged). A build is swapped in only if it passes. The baseline plus the last 5 releases are kept for rollback. Preview builds are private.
- **Wiring**: `/admin*` and `/admin-assets/*` in `server/server.mjs`, loaded only when an admin URL is requested. Public routes are unchanged.

## Tests
- `node --test tests/unit.test.mjs`: **39/39 pass** (7 new admin tests: hashing, sessions and expiry, lockout, case validation, hidden-case export, failed publish keeps the live site plus rollback and pruning, HTTP routes with CSRF and rotation).
- `node tests/admin-e2e.mjs`: **43/43 pass** (sign-in → forced change → edit figure → validation → create case → preview → publish → public page → rollback → audit → sign-out, no CSP violations).
- `tests/qa.mjs` against a fresh isolated build: **131/131 pass**.

## Known gaps / next
- Featured screen does not yet edit `also` tiles, `site.featuredCases` (home/menu), lifecycle/AI proof references (they are protected by the reference check).
- Image slot is the existing placeholder brief only; no uploads yet (needs private storage, wave 2).
- No per-figure timeframe/method in the case model; timeframe and method are per case (`period`, `method`), as the templates render them.
- No user-management UI (CLI only); the editor role exists in the schema but is not used.
- Rate limits are in memory (single instance). Publish runs inside the request (~10–15 s) with one build at a time.
- Preview rewrites root links to `/admin/preview/`; CSS `url()` assets load from the live site (same hashes unless code changed).
- Publishing replaces `dist/` (or `SITE_DIR`) in place. Hand-run `npm run build` reads `content/`, not the database, so it would overwrite admin changes. Use the admin, or export first.
- Security review of the admin surface is still due before launch (PLAN quality gate).
