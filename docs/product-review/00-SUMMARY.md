# Product review and fix pass: summary

Date: 7 October 2026. Seven specialist reviews (01–07), then five fix passes with separate file ownership (fix-*.md). Snapshots before the fixes: `archive/v4-pre-review/` and `archive/v4-pre-fix/`.

## Result
- QA 59/59 (Chrome and Edge, axe-core); unit tests 16/16; no console errors; no sideways scroll at 390 px.
- Source repository untouched (0 changes, HEAD 2faa1f8). Nothing committed, pushed or deployed. No production connections.
- Production build still blocked by design: 38 placeholders and 54 verify flags. The flag count went up because reviewers flagged disputed figures that weren't flagged before.

| Page | Visible words before → after | Sections |
|---|---|---|
| What we do | 929 → ~460 | 6 → 4 |
| Service pages | ~1,100 → ~580–680 | 9 → 7 |
| EventOps | ~1,160 → ~520 | 8 → 6 |
| AI | ~1,040 → ~640 | 8 → 6 |
| How we work | ~1,150 → ~750 | 7 → 5 |
| Who we serve | 969 → ~470 | 5 → 4 |
| Industry pages | 650–880 → 210–350 | 7 → 5 |

CSS bundle: 147.5 KB → 107.6 KB (about 18 KB brotli). LCP under 0.7 s on every page tested (local).

## Fixed
- **Structure:** each service page has one buyer problem, one drawing, one curated case, an FAQ and one CTA. The nine stages appear once, on How we work (#stage-01…09). Role entry points sit on Who we serve. Outcomes is folded into Case studies (301).
- **Accuracy:** stage numbers derived from data, so no more "stage 08/09/10" errors. Medical and commercial wording separated. Contradictions removed.
- **Compliance:**
  - Downloads join nurture only with opt-in.
  - The privacy box is an acknowledgement.
  - Free-text fields carry a no-health-data notice.
  - "Remember me" is opt-in.
  - Platform names are plain text with a trademark line.
  - Client-identifying case details generalized.
  - Disputed figures flagged everywhere.
  - The homepage proof claim now matches what was measured.
  - Human-approval claims made accurate.
- **Accessibility:**
  - Small labels: 6.2:1 or better.
  - Field borders: 3.6:1.
  - The menu trigger is a real button.
  - The consent banner comes early in tab order and never hides focus.
  - Sticky bars never cover focus.
  - Esc closes menus.
  - The hero video has a pause control and honors reduced motion.
- **SEO:**
  - Every title ends " | Indegene" and is ≤60 chars.
  - Descriptions are whole sentences.
  - Structured data names Indegene as the organization.
  - Drafts are noindex.
  - The share image is redone.
- **Engineering:**
  - Lead inbox off by default.
  - Trusted-proxy IP handling and an Origin check.
  - /healthz and graceful shutdown.
  - A safe build swap.
  - The analytics consent default is "denied".
  - .gitignore added.
  - Dead code archived.
  - Server routing tests added.
- **Hero video:** 39 MB → 1.9 MB, desktop only, loaded after the page. See ../HERO-VIDEO.md.

## Needs Indegene (cannot be fixed by the team)
1. Web address (the base URL currently contains the internal abbreviation; oco.indegene.com serves an "IndegenexBMS" page).
2. Claims register: urology 20.5x vs 1.9x, 1.8M+ vs 3.5M+, $87M, the T2D NBRx figure, the $208.8M total, client publicity approvals.
3. Legal: consent wording, /cookies/ text, trademark use of platform names.
4. Brand: the official logo SVG, commissioned photography (IMAGE-SPECS.md), the hero video licence.
5. Scope confirmations: patient journeys, content and events; Tandem wording; animal health page; per-industry service lines; role tiles.
6. Ops: hosting/CDN, CRM adapter (mock today), OneTrust/GTM on a CSP plan, monitoring.

Full detail: 01–07 (reviews), fix-services.md, fix-org.md, fix-proof.md, fix-platform.md, fix-visual.md.
