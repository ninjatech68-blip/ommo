# 08. Partner portal

What this covers: the private portal at `/partner/`, where named clients and partners download the decks, demos and documents shared with them. It covers partner accounts, signing in, the idle warning, how resources and files are served, what is logged, what happens when access expires or an account is deactivated, and the Admin screens that manage it all.

The portal is [server/partner.mjs](../../server/partner.mjs) `createPartnerPortal`. [server/server.mjs](../../server/server.mjs) mounts it for `/partner` and `/partner/*`. It shares the database and the password and session code ([server/auth.mjs](../../server/auth.mjs)) with the admin, but it keeps its own:

- tables
- cookie
- HMAC secret
- rate limiters

The Admin screens are in [server/admin-partners.mjs](../../server/admin-partners.mjs).

## Overview

```mermaid
flowchart LR
  A[Admin: /admin/partners] -->|creates account, one-time password| P[(partners)]
  A -->|uploads file or adds link| R[(partner_resources)]
  A -->|assigns| X[(partner_resource_access)]
  V[Partner browser] -->|/partner-access/ form, POST /partner/login| S[(partner_sessions)]
  V -->|GET /partner/| L[List: assigned and visible resources]
  V -->|GET /partner/r/id| C{accessibleBy?}
  C -- yes --> F[Stream file or 303 to link]
  C -- no --> N[Same 404 for hidden, unassigned or missing]
  F --> G[(partner_access_log)]
  N --> G
```

| Table | Holds |
|---|---|
| `partners` | Name, organisation, username, scrypt password hash, `active`, `expires_at`, `must_change_password`, `failed_attempts`, `locked_until`, `last_login_at` |
| `partner_sessions` | Partner sessions (only a SHA-256 of the session ID is stored) |
| `partner_resources` | Title, type, description, `sort_order`, `visible`, `kind` (`file` or `link`), the file fields (`file_path`, `original_name`, `mime`, `size`, `sha256`) or `url` |
| `partner_resource_access` | Which partner can see which resource |
| `partner_access_log` | Sign-ins, failures, downloads, link opens, refusals and sign-outs, with IP and browser |

## Partner accounts

Admins create accounts at `/admin/partners/new` with:

- **Contact name** (required, at most 120 characters) and **organisation** (optional, at most 160)
- **Username**: 3 to 50 characters, lower-case letters, digits, `.`, `_` and `-`, starting with a letter or digit (`USERNAME_RE`). It must be unique and cannot be changed later.
- **Access until** (optional): the last day of access, in UTC. The account stops working at 23:59:59.999 UTC on that day (`expiryFrom`). A date in the past is refused.
- The resources this partner can see.

On creation, the server generates a 20-character one-time password (`generatePassword`) and shows it **once** in the response. The response is sent with `Cache-Control: no-store`. Only the scrypt hash is stored. Send the password to the partner through a different channel from the username. `must_change_password` is set, so the partner must choose their own password at first sign-in.

Each account shows one of these states (`partnerState`): **Active**, **Locked** (too many failed sign-ins), **Expired** (past `expires_at`) or **Inactive** (`active = 0`).

## Signing in

There are two sign-in forms:

- The **public page `/partner-access/`**. It is built statically by `partnerAccessPage` in [src/templates/pages-evaluate.mjs](../../src/templates/pages-evaluate.mjs) and works without JavaScript. When JavaScript runs, [src/assets/js/forms.js](../../src/assets/js/forms.js) adds a proof-of-work value in a hidden `pow` field, using a challenge from `GET /api/pow?for=partner`.
- The **server-rendered `/partner/login`** page. It carries a `_login` token bound to the `ommo_plogin` cookie (`Path=/partner/login`).

`POST /partner/login` takes `username`, `password`, and optionally `_login` and `pow`. It is processed in this order:

1. A cross-site POST is refused with 403 (`Sec-Fetch-Site`, or else `Origin`).
2. **Form check.** If `_login` is present, it must match the `ommo_plogin` cookie. Without it, the request must be clearly same-origin (`sameOrigin`). Otherwise the response is 400, "Your sign-in form expired".
3. **Bot check.** A sign-in without a valid proof of work still works, but it counts against a stricter limit: 8 per IP per 15 minutes (`unverifiedIpMax`). Over the limit, the response is 429 and the log action is `login_failed:rate_limited_unverified`.
4. `attemptPartnerLogin` checks these in order:
   - the per-IP limit: 20 per 15 minutes
   - the per-account limit: 10 per 15 minutes
   - the lockout: 5 failures lock the account for 15 minutes (`LOCK_AFTER`, `LOCK_MS`)
   - the scrypt password check
   - whether the account is inactive or expired

   Every failure shows the same message (`PARTNER_LOGIN_ERROR`). Unknown and locked accounts run a dummy verification, so timing does not reveal them. The status code is 429 when rate-limited, otherwise 401.
5. On success, any old session is destroyed and a new one is created. The partner is redirected to `/partner/password` if a password change is due, otherwise to `/partner/`.

**Session cookie:** `ommo_partner` (`__Secure-ommo_partner` on HTTPS), `HttpOnly; SameSite=Lax; Path=/partner`. The HMAC key is `PARTNER_SESSION_SECRET`. Production requires it ([server/runtime-check.mjs](../../server/runtime-check.mjs)). In development, if unset, a key is generated and stored in `settings.partner_session_secret`.

| Timeout | Value |
|---|---|
| Idle | 30 minutes (`PARTNER_IDLE_MS`). The environment variable `PARTNER_IDLE_MS` (10 s to 30 min) shortens it for tests. |
| Absolute | 8 hours (`PARTNER_ABSOLUTE_MS`) |

**Password change** (`/partner/password`): the form takes `current`, `password` and `confirm`. It is limited to 5 attempts per 15 minutes. The new password must pass `passwordProblems`, with the username, name and organisation added as forbidden words (see [10-security.md](10-security.md#passwords)). After a change, every session for the account ends and a new session starts. While a change is required, every other page redirects to `/partner/password`, and other POSTs get 403.

**Sign out:** `POST /partner/logout` (with `_csrf`). It redirects to `/partner-access/`.

## Idle warning

Signed-in pages include a `<dialog>` built by `idleDialog`, driven by [server/partner-assets/partner.js](../../server/partner-assets/partner.js). The script polls `GET /partner/session/status`, which returns `{ signedIn, remainingMs, idleMs, warnMs }`. The poll is read-only, so it does not extend the session, and it reflects activity in every tab.

The dialog "Are you still there?" opens `warnMs` before the sign-out: 5 minutes, or a third of a shortened timeout. It offers:

- **Stay signed in**: `POST /partner/session/keepalive` with `_csrf`. It touches the session and returns the new status as JSON. Without a session it returns 401.
- **Sign out**

When the session has ended, the dialog switches to "You have been signed out" with a "Sign in again" link. Without JavaScript, the dialog never shows. This feature exists to meet WCAG 2.2.1 (Timing Adjustable).

## Resources and files

`GET /partner/` lists the partner's assigned, visible resources (`repo.partnerResources.forPartner`), in `sort_order`. Each item shows its type (Deck, Demo, Document or Other), the file extension and size or "External link", and a **Download** or **Open link** button pointing to `/partner/r/<id>`.

`GET /partner/r/<id>`:

1. `repo.partnerResources.accessibleBy(partnerId, id)` checks the assignment and visibility in a single SQL query. A resource that is hidden, unassigned to this partner, or missing returns the **same** 404 page, so one partner cannot discover another partner's resources. The attempt is logged as `denied:<id>`.
2. **Link:** the server checks the URL again and answers 303 to it with `Referrer-Policy: no-referrer`. Log action: `open_link`.
3. **File:**
   - the path must stay inside `DATA_DIR/uploads/partner/`
   - the response streams the file with `Content-Disposition: attachment` (an ASCII filename plus a UTF-8 `filename*`), `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store` and `Content-Security-Policy: default-src 'none'; sandbox`
   - the `Content-Type` is the MIME type the server detected at upload, never the client's
   - log action: `download` (not written for `HEAD` requests)

All portal pages are sent with the admin header set (`ADMIN_HEADERS`): `no-store`, `noindex, nofollow` and the strict admin CSP.

## Access logging

Every portal event writes a row to `partner_access_log` (`log_` in [server/partner.mjs](../../server/partner.mjs)), with the partner (when known), the resource, the action, the IP and the browser:

| Action | When |
|---|---|
| `login` | Successful sign-in |
| `login_failed:<reason>` | `rate_limited`, `unknown`, `locked`, `locked_now`, `bad_password`, `inactive`, `expired`, `rate_limited_unverified` |
| `password_set` / `password_changed` | First-time password or a later change |
| `download` / `open_link` | Resource served |
| `denied:<id>` | 404 for a resource the partner may not see |
| `logout` | Sign-out |

Admins read the log at `/admin/partner-access-log`, 100 rows per page, optionally filtered with `?partner=<id>`. The retention job deletes rows older than the "Partner access log" period (default 365 days; see [11-privacy-and-compliance.md](11-privacy-and-compliance.md#retention-job)).

## Expiry and deactivation

- `partnerBlocked(p)` is true when the account is inactive, or when `expires_at` has passed. On every request, `current()` checks this and destroys the session of a blocked partner. Expiry and deactivation therefore take effect at once, even for open sessions.
- When an Admin saves a partner as inactive or expired, the server also deletes all of that partner's sessions.
- From the command line: `node server/admin-cli.mjs disable-partner --username <name>` deactivates the account and ends its sessions (audit `partner.update` with `via: "cli"`). Re-enable it in Admin > Partners. The partner's files are kept.
- **Delete partner** removes the account. Their access log entries are kept, but shown without the name.

## The admin side

All partner screens are **Admin only**. Editors get 404, and an Editor's upload to a partner-resource route is refused with 415 before anything is written to disk (`uploadLimit` in [server/admin.mjs](../../server/admin.mjs)).

| Screen | Route | What it does | Audit |
|---|---|---|---|
| Partners | `GET /admin/partners` | List with state, expiry, resource count and last sign-in | |
| New partner | `GET/POST /admin/partners/new` | Create an account; the one-time password is shown once (201) | `partner.create` |
| Partner | `GET/POST /admin/partners/<id>` | Edit the name, organisation, `active`, expiry and assigned resources. Making the partner blocked ends their sessions. | `partner.update` (with resources added and removed) |
| Reset password | `POST /admin/partners/<id>/password` | Issues a new one-time password (shown once), ends sessions and clears a lockout | `partner.password_reset` |
| Delete partner | `POST /admin/partners/<id>/delete` | Removes the account | `partner.delete` |
| Partner resources | `GET /admin/partner-resources` | List with order, type, file or link, visibility and partner count | |
| New resource | `GET/POST /admin/partner-resources/new` (multipart) | Upload a file or add a link, and assign partners. `?partner=<id>` pre-ticks one partner. | `partner_resource.create` (includes the SHA-256) |
| Resource | `GET/POST /admin/partner-resources/<id>` (multipart) | Edit the details, replace the file (the old file is deleted) and reassign partners | `partner_resource.update` |
| Delete resource | `POST /admin/partner-resources/<id>/delete` | Removes the row and its file | `partner_resource.delete` |
| Access log | `GET /admin/partner-access-log[?partner=<id>]` | See [Access logging](#access-logging) | |

**Resource rules** (`parseResource`, `storeUpload`):

- **Title:** required, at most 140 characters.
- **Type:** `deck`, `demo`, `document` or `other`.
- **Description:** at most 600 characters.
- **Order:** a whole number from 0 to 9999. Lower numbers are listed first.
- **Visible:** a checkbox.
- **Kind:** `file` or `link`, chosen at creation only.
- **Link:** must be `https:`, with no user name or password in the URL, and at most 2000 characters (SR-08). The portal itself re-checks `http:` and `https:` at redirect time.
- **File:**
  - allowed types: `.pdf`, `.pptx`, `.docx`, `.xlsx`, `.mp4`, `.png`, `.jpg` and `.zip` (`PARTNER_TYPES`), up to 50 MB (`PARTNER_MAX_BYTES`)
  - the extension must be allowed **and** the bytes must match it. Office files are recognized by their internal part names (`detectType` in [server/file-types.mjs](../../server/file-types.mjs)).
  - files are stored as `DATA_DIR/uploads/partner/<32 hex>.<ext>` in an owner-only folder
  - the client's file name is kept for display and as the download name only
  - ZIP files are stored as uploaded and never extracted

**Typical flow:**

1. **New resource**: upload the file, tick the partners and save.
2. **New partner**: fill the details, tick the resources and create the account. Copy the password.
3. Send the username and the password through two different channels. The partner signs in at `/partner-access/` and chooses their own password.
4. Check the **Access log** to confirm the partner has signed in and downloaded the file.
