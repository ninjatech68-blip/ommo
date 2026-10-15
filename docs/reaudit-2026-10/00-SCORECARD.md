# Re-audit scorecard (15 Oct 2026, commit bf431c0)

| # | Area | First audit | Re-audit | Delta | Report |
|---|---|---|---|---|---|
| 01 | Performance | 62 | 74 | +12 | 01-performance.md |
| 02 | Accessibility | 83 | 95 | +12 | 02-accessibility.md |
| 03 | Security | 78 | 91 | +13 | 03-security.md |
| 04 | SEO | 80 | 91 | +11 | 04-seo.md |
| 05 | Privacy & compliance | 72 | 87 | +15 | 05-privacy-compliance.md |
| 06 | UX & content | 71 | 88 | +17 | 06-ux-content.md |
| 07 | Engineering & ops | 54 | 81 | +27 | 07-engineering.md |
| 08 | Product & GTM | 66 | 80 | +14 | 08-product-gtm.md |
| | **Overall (unweighted mean)** | **71** | **86** | **+15** | |

All reports measured the production build on isolated servers with throwaway data. The machine was under heavy load, with CPU at a median of about 83%. That load made the lab performance timings look worse than they are.

## Final round: what each area needs to reach 95

**Fixes in code (no owner input needed)**
- **Accessibility:**
  - complete the accessibility statement and link it from the footer
  - warn partners before they are signed out for being idle
  - fix the label on the /rfp/ team block
- **Security:**
  - refuse to start in production without the session secrets
  - make the download email gate a real gate
  - harden admin preview isolation
  - add Trusted Types
- **SEO:**
  - make the logo data match the real file and meet the size minimum
  - date each case separately
  - stop linking contact URLs with tracking parameters
  - change the head terms in the two service-page H1s
- **Privacy:**
  - erasure also purges the legacy archive and the audit log
  - Delete is final against re-imports
  - record when adverse-event alerts are reviewed and forwarded
  - honor GPC
  - fix the cookie banner wording
- **UX:**
  - a plain-text "a practice of Indegene" in the header lockup
  - smoother offer panels and no blank band on home
  - accurate publish-time copy, a QR code for two-step setup, no desktop Menu button, and wider inner heroes
- **Engineering:**
  - make the CI tests robust under load
  - fix the /readyz bug with an absolute SITE_DIR
  - a load-test baseline
  - consolidate the CSS patch layers
- **Product & GTM:**
  - real case dates or stated periods
  - an RFP topic on the contact form
  - the /trust/ ratings band

**Needs an owner decision or environment**
- **Performance:** replace the scroll-measured How we work drawing with CSS scroll-driven animation or a one-shot reveal. That saves about 1.5 s of TBT. Also subset and preload Nunito Sans, and re-measure on a quiet machine plus field data (RUM).
- **Thought leadership:** publish one article under a practice byline, built only from case figures.
- **Privacy notice:** legal entity, lawful bases, recipients and transfers. Draft text needs Legal's confirmation.
- **Docker:** build and run the image. This needs Docker Desktop running.
