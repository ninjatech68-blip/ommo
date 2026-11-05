# 16. Go-live checklist

This chapter lists everything that must be in place before the platform runs in production, and who supplies each item. It also gives the order of the technical steps. The commands and settings it refers to are explained in [13-deployment-and-operations.md](13-deployment-and-operations.md) and [14-configuration-reference.md](14-configuration-reference.md).

## 16.1 Status today

| Part | Status |
|---|---|
| Public site, admin, lead capture, partner portal | Built and tested locally. The full CI passes. |
| Docker image | Built and run successfully once with a throwaway volume. |
| Production server, domain, TLS, email | **Not set up.** These need the inputs below. |
| Re-audit after the final fix round | Not done. The last scores were measured on a heavily loaded machine (see [15-decisions-and-history.md](15-decisions-and-history.md)). |

Static hosts such as Netlify serve only files. They can show the public pages, but forms, the admin and the partner portal need the Node server. Use a host that runs Node 24 or Docker for the real platform.

## 16.2 Inputs needed (and from whom)

### Approvals (business owner, Brand, Legal)
- [ ] Brand sign-off on the name "Omnichannel Marketing & Media Operations", the logo and publishing under the Indegene brand.
- [ ] Legal review of the shipped text:
  - the `/cookies/` page
  - the notices on each form ([src/lib/privacy-notice.mjs](../../src/lib/privacy-notice.mjs))
  - the accessibility statement on `/trust/`

  The text uses only what indegene.com already says.
- [ ] Final check that the 19 anonymised case studies may be published.
- [ ] A named site owner who approves publishes.

### Infrastructure (IT)
- [ ] The production hostname. The content currently uses `https://ommo.indegene.com` (`baseUrl` in `content/site.json`; it is not an admin field, so changing it needs a content change and a rebuild).
- [ ] A DNS record for that hostname.
- [ ] A host that runs Docker, or Node 24 with systemd, with:
  - a persistent, encrypted disk for `DATA_DIR`, which holds lead personal data
  - nightly off-host backup storage
- [ ] A TLS certificate (corporate or Let's Encrypt). `deploy/nginx.conf` expects it at `/etc/ssl/ommo/fullchain.pem` and `privkey.pem`.
- [ ] InfoSec approval, if company policy requires it for a new public system.

### Email (IT)
- [ ] An SMTP account: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`. Without one, lead alerts and emailed download links stay in the admin outbox and are never delivered.
- [ ] The lead alert inbox address, set in admin Settings.
- [ ] The safety review address, for leads that may describe an adverse event. This should be the pharmacovigilance or drug safety team. It is set in admin Settings.

### People
- [ ] Names and work emails of the admins and editors. Each account gets TOTP two-step login.
- [ ] Partner accounts needed on day one.
- [ ] An operations contact for downtime alerts and the quarterly restore drill.

### Optional
- [ ] An analytics container ID (`analytics.gtmId` in `content/site.json`), or a decision to keep no analytics. The site sets no tracking cookies today.
- [ ] Cloudflare Turnstile or reCAPTCHA keys (`BOT_CHECK_PROVIDER`, `BOT_CHECK_SECRET`) on top of the built-in proof-of-work check.

## 16.3 Technical steps (in order)

1. Set the production hostname in the content (`baseUrl`) and run the full CI: `node scripts/ci.mjs --qa`.
2. Generate the secrets on the server and never commit them. You need `DOWNLOAD_SECRET`, `ADMIN_SESSION_SECRET` and `PARTNER_SESSION_SECRET`: 32+ characters each, all different. Production refuses to start without them. `MFA_ENCRYPTION_KEY` and `POW_SECRET` are recommended. Generate each with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
3. Fill in `.env` from `.env.example`: `NODE_ENV=production`, `DATA_DIR`, `SITE_DIR`, `TRUST_PROXY`, `ALLOWED_ORIGINS` and the SMTP settings.
4. Deploy with Docker Compose (or systemd) behind nginx with TLS. Check `/healthz` and `/readyz`.
5. Create the first admin with `node server/admin-cli.mjs` (see [03-getting-started.md](03-getting-started.md)). Enrol two-step login, then create the other accounts.
6. Set the lead alert and safety review addresses in admin Settings and send a test alert.
7. Submit a test lead through each public form. Confirm the alert arrives and the lead appears in the admin, then delete it.
8. Publish once from the admin and confirm the live site updates. Test a rollback.
9. Schedule the nightly backup and run the restore drill on the production host.
10. Rerun the specialist audit against the live site on a quiet machine.
11. Hand over the runbook ([13-deployment-and-operations.md](13-deployment-and-operations.md)) to the operations contact.
