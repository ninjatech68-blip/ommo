# Requirements matrix

Every finding from the audit ("OCO Shortlist Blueprint") converted to a requirement. Status is updated after QA in `docs/DELIVERY-REPORT.md`.

| # | Finding (audit ref) | Recommendation | Priority | Implementation | Validation |
|---|---|---|---|---|---|
| R1 | Proof invisible at decision points (D1) | Metric on every case card; proof strip on home and solution pages | P0 | `caseCard` component always renders headline metric; home proof strip; each solution and industry page pulls matching cases by tag | QA: every case card has a metric; visual check |
| R2 | Published figures contain errors (D2, ledger) | Correct and add review step | P0 | Figures normalised in `content/case-studies.json`; conflicts carry `verify` notes; build lists them in `docs/CONTENT-STATUS.md`; production build blocks unresolved flags | Build report; spot-check vs source |
| R3 | No RFP path (D3) | "Planning an RFP?" hub + vendor pack | P0 | `/rfp/` with engagement models, evaluator checklist, downloads, dedicated RFP form | Functional test of RFP form and downloads |
| R4 | No security/compliance info (D4) | Trust Center | P0 | `/trust/` with sections and owner-tagged placeholders; security summary request flow | Page exists; placeholders tagged |
| R5 | Zero measurement (D5) | GTM/GA4-ready analytics, consent, events | P0 | `analytics.js` event bus, consent banner, `dataLayer`, mock collector `/api/events`, taxonomy doc | Test asserts events fire after consent and not before |
| R6 | CMS security defects (D6) | Sanitise, strip hashes, fix nginx | P0 (source) | Not applicable to the local build (no CMS reproduced). Local server: strict CSP, input validation, escaping by default. Source fixes listed as pre-production work | Security review section |
| R7 | Anonymous trust layer (D7) | Named experts; partners labelled | P1 | Expert slots (placeholders, owner: Marketing); partners labelled; testimonials flagged | Visual check |
| R8 | Contact form loses consent and routing (D8) | Store consent; route by type | P0 | Separate forms; consent stored with wording version and timestamp; server routing rules | Test inspects stored lead record |
| R9 | Positioning abstract (A, C) | Buyer-language positioning | P0 | New hero, solution names, headings stating outcome + audience + mechanism | Persona review |
| R10 | IA follows internal process (C) | Problem-led IA | P0 | New sitemap (audit G) implemented | Link crawl; nav review |
| R11 | Industry claims without proof (E) | Honest coverage | P1 | Industry pages show only matching proof; animal health page states no published cases yet | Content review |
| R12 | Filler/templated stats (C) | Remove | P0 | Removed; build validator warns on stats without source | Grep for removed figures |
| R13 | Agentforce trademark (E) | Legal review | P1 | Neutral naming on site; verify flag | Content status report |
| R14 | Duplicate $100M claim (E) | Confirm if one engagement | P0 | Both cases kept, verify flag; aggregate counts it once | Aggregate logic test |
| R15 | Split identity oco vs indegene.com (E) | Domain decision | P2 | Base URL configurable; company page explains relationship; decision left to business | Documented |
| R16 | No consent framework (E) | CMP | P0 | Consent banner + settings, analytics blocked until accepted | Test |
| R17 | Netlify lacks headers (E) | Security headers on every host | P0 | Server headers + generated `_headers` + nginx snippet | Header check in QA |
| R18 | Cold-start backend (E) | Static first | P1 | All content static at build time; only forms call the server | No runtime content fetch |
| R19 | Weak spam control (E) | Score thresholds, rate limits | P1 | Honeypot, time trap, rate limit, verifier interface with threshold | Test bot submission rejected |
| R20 | DRE is the differentiator (F8) | Flagship page + explainer | P1 | DRE section on home, whitespace solution, insight article, chart, video placeholder | Persona review |
| R21 | Case studies inconsistent (F10) | One template, tagged | P0 | Case template: outcome, snapshot, challenge, approach, results, related | Visual check of all 15 |
| R22 | Multi-path CTAs + CRM (F12, J) | CTA architecture | P0 | Expert, RFP, vendor pack, case pack, subscribe; CRM adapter interface + mock | Functional tests |
| R23 | Video missing (K) | 30s overview, 90s DRE | P1 | Video component with storyboard placeholders and analytics | Visual + event test |
| R24 | Technical SEO (F18) | robots, sitemap, schema, clean URLs | P0 | Generated robots/sitemap; JSON-LD per page type; clean URLs; redirects from old URLs | Validator script |
| R25 | Insights hub (F19) | On-site POVs | P1 | `/insights/` with three draft articles grounded in case data, flagged for byline | Content review |
| R26 | Performance hygiene (F20) | Small CSS, no third parties | P1 | One fingerprinted CSS and JS, self-hosted font, no CDNs, immutable caching only for hashed assets | Size report; Lighthouse-style timing |
| R27 | Accessibility gaps (motion, tab stops) | WCAG 2.2 AA | P0 | Semantic HTML, skip link, keyboard nav, focus states, reduced motion, axe-core tests | axe run across pages and viewports |
| R28 | Mobile treated as small desktop | Independent mobile hierarchy | P1 | Mobile nav dialog, stacked tables, sticky mobile CTA, vertical diagram | Mobile screenshots |
| R29 | Design system | Tokens + components | P1 | `/design-system/` living style guide rendered from the same components | Page review |
| R30 | Content governance (O) | Proof refresh owner | P2 | `CONTENT-STATUS.md` generated each build; content guide in README | Documented |
