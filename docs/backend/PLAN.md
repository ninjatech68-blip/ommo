> **Historical record (October 2026). Current documentation: docs/handbook/.**

# Backend phase 1: admin, case studies, leads, partner portal

Status: agreed scope, 12 Oct 2026. The site is independent of indegene.com: its own service, database and admin.

## Owner decisions
| Topic | Decision |
|---|---|
| Who edits | An admin team updates **content only**. Pages, sections, layout and navigation are fixed in code. |
| Publishing | **Editors publish directly.** Every change is logged and can be rolled back. |
| Admin sign-in | **Local accounts now**, Microsoft SSO later. |
| Lead alerts | **One shared inbox** (address set by an Admin). |
| Partner resources | **Uploads and links.** Files are served privately, only to permitted partners. |

## Architecture
- The public site stays **static**: pre-built pages, unchanged speed and security.
- One Node service (the current `server/`) adds `/admin`, partner sign-in and database-backed leads.
- **Publish** rebuilds the site (~10 s) into a new folder and swaps it in. A failed build never goes live, and the previous build is kept for one-click rollback.
- Storage uses Node 24's built-in **SQLite** (`node:sqlite`), so there are no third-party dependencies. The data layer is behind one module, so it can move to PostgreSQL later.
- Uploads (partner files, case images) go to private storage outside the web root.
- The current `content/*.json` is imported as the starting data.

## Roles
- **Admin:** manages users, partners, partner resources, the lead-alert address and retention. Everything an Editor can do.
- **Editor:** edits content and case studies, publishes, rolls back, and views and exports leads.

## 1. Admin accounts and security
- Named accounts with scrypt password hashing, minimum strength and a forced change on first sign-in.
- Signed, HttpOnly, SameSite=Strict session cookies with idle and absolute timeouts. Sign-in is rate-limited, with lockout after repeated failures.
- CSRF tokens on every admin form, and strict CSP on admin pages (no inline script).
- **Audit log:** who changed what (field-level diff), when, publishes and rollbacks.

## 2. Content editing (content, not structure)
- A form per content type, generated from a field schema: page copy, offering pages, FAQs, figures, images and alt text, site facts.
- Field validation matches the build's rules (title ≤ 48, description ≤ 155, required fields, figure label and timeframe).
- Saves are drafts. **Preview** renders the real page from the draft, and **Publish** makes it live.
- No add, remove or reorder of pages, sections or navigation.

## 3. Case study management
- List, filter, create, edit, unpublish and archive cases.
- Fields follow the current case model: descriptor, industry, therapy area, lifecycle stage, offerings (tags and filters), challenge, approach, what we delivered, impact, headline and stat figures (value, label, timeframe, method), verify flags, indegene.com source URL, image.
- Publishing is blocked when a figure lacks a label or a required field is empty. Verify flags stay visible in review builds.
- Offering-page "featured case" selection: one case per offering, chosen in the admin.

## 4. Lead capture
- `/api/leads` writes to the database (the current validation, consent, spam checks and routing are kept).
- **Admin inbox:** list, filter (form, offering group, date, status), view, set a status (new, contacted, closed), add notes, export CSV.
- Email alert to the shared inbox on each new lead (minimal content; full details stay in the admin).
- Retention: leads are deleted after an Admin-set period. The CRM stays a pluggable adapter for phase 2.

## 5. Partner portal
- Admins create partner credentials (username, generated password, optional expiry, active flag).
- Resources: an uploaded file or a link, with type (deck, demo, document, other), title, description and order. Each one is assigned to specific partners.
- `/partner-access/`: working sign-in, a session, then only that partner's resources. Files stream through the server after an access check. Rate limits and lockout apply.
- Access log (partner, resource, time) visible to Admins.

## Needed from Indegene before launch (not blocking the build)
- **Email sending:** an SMTP relay or mail API, plus a sender address. Until then, alerts are logged and the inbox works.
- **The shared inbox address** for lead alerts.
- **Lead retention period** (legal/privacy).
- **Hosting:** where the Node service runs, plus backup of the database and uploads.
- **First admin users.**

## Phase 2 (later)
Microsoft SSO · CRM integration · OneTrust/GTM/GA4 · approval workflow · scheduling · PostgreSQL / multi-instance.

## Quality gates
- Unit tests for auth, sessions, CSRF, validation and access control.
- End-to-end tests for edit → preview → publish → rollback, case lifecycle, lead flow and partner sign-in/access isolation.
- A security review of the admin and partner surfaces before launch.
