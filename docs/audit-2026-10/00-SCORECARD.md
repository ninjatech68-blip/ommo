# Benchmark audit: consolidated scorecard (13 Oct 2026)

Eight specialist audits. Full reports: 01–08 in this folder. Lab figures were measured locally on a shared machine.

| # | Area | Benchmarks | Score |
|---|---|---|---|
| 04 | SEO | Google Search Essentials, structured data, crawlability | **80** |
| 02 | Accessibility | WCAG 2.2 AA, EN 301 549, Section 508 (public site 90, partner portal 88, admin 68) | **83** |
| 03 | Security | OWASP ASVS L2, Top 10, header grading | **78** |
| 05 | Privacy & pharma compliance | GDPR, ePrivacy, CCPA/CPRA, DPDP, PhRMA/EFPIA spirit | **72** |
| 06 | UX & content | Nielsen heuristics, B2B buyer journeys, readability | **71** |
| 08 | Product & GTM | Indegene, IQVIA, ZS, Syneos, EVERSANA and others | **66** |
| 01 | Performance | Core Web Vitals, Lighthouse metrics | **62** |
| 07 | Engineering & operations | Twelve-Factor, SRE readiness, DORA | **54** |
| | **Overall (unweighted mean)** | | **71** |

## Launch blockers (P0)

**Bugs we can fix now**
1. Editing a partner or partner resource returns HTTP 500 (nested transaction). (06)
2. Deleted leads reappear, re-imported from the old `leads.jsonl`. (05)
3. The focus ring on public form fields is 1.53:1 (needs 3:1); a CSS rule conflict. (02)
4. Start-up JavaScript forces layout before first paint; the hero video becomes the LCP element on desktop. (01)
5. GSAP refreshes repeatedly on How we work; GSAP downloads on mobile where the animation is off. (01)

**Engineering / operations we can build now**

6. No version control or CI; `security.test.mjs` is not in `npm run test:unit`. (07)
7. No container or service definition; the Node version isn't pinned (needs ≥ 22.13). (07)
8. No scheduled backups or restore drill; no structured logs, metrics or alerts. (07, 03)
9. Production security settings depend on `NODE_ENV`; the nginx snippet doesn't route `/admin` and `/partner`. (03)

**Needs Indegene**

10. A real bot check (Turnstile or reCAPTCHA keys). (03)
11. Written client approval for all 19 case studies, and verify flags resolved (114). (05, 08, 04)
12. Legal sign-off on cookie and privacy text, lawful basis, and retention. (05)
13. A link from indegene.com to the practice site. (04)

## Strongest areas
- Zero third-party runtime dependencies or trackers; consent before anything is collected.
- Public site: 0 axe violations and CLS ≤ 0.043; about 150 KB and 7 requests per page.
- Technical SEO close to textbook; offering architecture and case library lead the peer set.
- Atomic build, publish and rollback.
