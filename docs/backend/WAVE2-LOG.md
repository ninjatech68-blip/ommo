> **Historical record (October 2026). Current documentation: docs/handbook/.**

# Wave 2 log: leads, partner portal, content editor (12 Oct 2026)

Same rules as wave 1: no npm dependencies (node:sqlite, node:crypto, node:http, node:net, node:tls, node:fs), strict CSP with no inline script or style, CSRF on every POST (multipart included), audit log for every change, server-rendered accessible admin. How to run and operate: `docs/backend/ADMIN.md`.

## Built

**0. Single source of truth.** `src/lib/content-source.mjs`: without `CONTENT_DIR`, `src/build.mjs` reads the **published** documents from `DATA_DIR/ommo.db` when it exists (hidden cases dropped, drafts ignored), else `content/*.json`. `CONTENT_SOURCE=files|db` forces either. The build prints `content source: database (published) ... | files ...`. A hand-run `npm run build` no longer overwrites admin edits.

**1. Leads in SQLite.** Migration 2 adds `leads` (reference, form, route, offer group, grade/score, data/consent/source/spam JSON, status, notes, legal hold, import marker, timestamps) and `outbox`. `server/lead-store.mjs` is the default CRM adapter: every existing validation, consent, spam, routing and reference behaviour is unchanged (same `server/leads.mjs` pipeline). `leads.jsonl` is imported once at start-up (idempotent by reference; file kept). Admin `/admin/leads`: filters (form, offer group, status, dates, search), detail (all fields, consent record, source, spam checks), status, notes, legal hold and delete (Admin), CSV export that follows the filters with formula-injection prefixing. Settings (Admin): one shared alert address and retention days; outbox; test alert; "run retention now". `server/mailer.mjs`: SMTP over node:net/tls with STARTTLS or implicit TLS, AUTH PLAIN/LOGIN, header-injection-safe, refuses clear text unless `SMTP_ALLOW_INSECURE=1`. Alerts carry reference, form, offer group, grade and an admin link only, and are sent in the background; not configured or no address is recorded in the outbox. Retention (default 365 days, flagged for Legal) at start-up and daily, audit logged. `/__local/leads` retired. The lead endpoint reads the consent version from the published site facts.

**2. Partner portal.** Tables `partners`, `partner_sessions`, `partner_resources`, `partner_resource_access`, `partner_access_log`. Admin: partners (password generated and shown once, edit, deactivate, expiry, reset, delete, assignments), resources (file upload up to 50 MB with a streaming multipart parser `server/multipart.mjs`, allow-list checked by extension and content `server/file-types.mjs`, random names under `DATA_DIR/uploads/partner/`, SHA-256; or a link), access log. Public: `/partner-access/` now has a real sign-in form (no JavaScript needed) posting to `/partner/login`; separate session cookie (HttpOnly, SameSite=Lax, Path=/partner); `/partner/` lists only assigned visible resources; `/partner/r/<id>` re-checks access, logs, streams as an attachment (nosniff, sandbox CSP) or redirects to the link; logout with CSRF; rate limits, lockout, inactive/expired blocked. Request access goes to `/contact/?topic=partner-access`.

**3. Content editor.** `server/content-schema.mjs` + `server/admin-content.mjs`: field-schema forms for site facts (positioning and consent wording Admin only, with a version rule), offering pages, EventOps, AI, offer cards, industries, about/team, credentials, trust and resources. Only existing text leaves named by the schema can change (structure guaranteed by construction and re-checked before saving); FAQs can be added or removed (max 12). Same limits as the build. Drafts, preview and publish via the wave-1 pipeline. Wave-1 gaps closed: **case images** (upload with required alt text, stored in `DATA_DIR/uploads/media`, copied by the build to `dist/assets/uploads/` with hashed names and width/height; production build fails on a missing image) and the **Featured cases** screen now edits each offering's "also see" tiles and the home/menu featured lists.

Also: shared backend (`server/backend.mjs`: one DB connection for leads, admin and partner portal); admin navigation grouped (no more "Soon" items); dashboard shows new leads and partners; publish summary lists changed pages for array documents.

## Tests

- `node --test tests/unit.test.mjs tests/unit-wave2.test.mjs` (`npm run test:unit`): **39/39 + 10/10 pass**. New: mailer against a mock SMTP server (AUTH PLAIN and LOGIN, no AUTH without TLS, SMTP errors, header injection, dot-stuffing), CSV escaping, multipart limits and temp-file cleanup, lead store (no PII in alerts, outbox states, jsonl import, filters, retention with legal hold), partner isolation (A cannot fetch B's file by id, hidden resources), expiry/deactivation/lockout/logout CSRF, content editor cannot change structure (and current content passes its own validation), build content source, admin HTTP roles and upload guards.
- `node tests/admin-e2e.mjs`: **81/81 pass** (wave-1 journey plus: public lead -> admin inbox -> filter -> status -> notes -> CSV -> outbox; two partners + uploads + assignment -> partner signs in on `/partner-access/` -> sees only theirs -> downloads -> cannot fetch the other file -> sign-out -> access log; case image with alt text; home featured list; offering FAQ edit -> validation -> preview -> publish -> public page; no CSP violations).
- `tests/qa.mjs` against an isolated seed build (`CONTENT_SOURCE=files OMMO_OUT=w2`, `QA_SITE_DIR=.out-w2 QA_PORT=4194`): **137/137 pass** (the 131 wave-1 checks plus 6 new). Leads are now read from the database; the escaping check uses the admin inbox; new checks for the partner sign-in form, its generic error, the session requirement, CSV export and the retired inbox.

## For the lead

- **Restart the `:4173` server** to load wave 2. On start it applies migration 2 to `local-data/ommo.db` and imports `local-data/leads.jsonl` (kept as a backup). Nothing in `local-data/` was touched during development (throwaway `DATA_DIR`s, ports 4192-4195).
- `npm run build` now builds from the published database content when `local-data/ommo.db` exists. To QA the seed: `CONTENT_SOURCE=files`.
- Set `SMTP_*`, the alert address (Admin > Settings) and the retention period once Indegene provides them; set `ADMIN_SESSION_SECRET` and `PARTNER_SESSION_SECRET` in production.

## Open items

- Legal to confirm the retention period (default 365 days) and whether the outbox/access log need their own periods.
- No user-management screen yet (the CLI now takes `--role editor`); no partner self-service password change (`must_change_password` column exists, unused).
- Verify notes inside services/EventOps/credentials are not editable in the content editor (they are review flags; clear them in content or via a later screen). Navigation labels are intentionally not editable.
- Rate limits and the publish lock are in memory (single instance). Upload size is enforced while streaming; very large uploads still occupy a request for their duration.
- Security review of admin and partner surfaces remains a launch gate (PLAN quality gate).
