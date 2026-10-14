# 08: Product marketing and GTM benchmark

Audit date: 13 Oct 2026. Role: B2B product marketing and GTM strategist for life-sciences services.

**What was audited:** the public site as a GTM asset. Sources were `content/*.json`, the templates in `src/templates/`, and the built pages in `dist/` (this is a review build, so the "Verify" flags and placeholders are visible; `src/build.mjs:2-3`). Text was taken from the pages with `docs/audit-2026-10/scripts/08-text.mjs`. The live server at http://127.0.0.1:4173 returned 200 and was only read from.

**Peer set:** pages fetched on 13 Oct 2026 with WebFetch. Quotes come from the fetch tool's extracts of those pages.
- indegene.com (parent; the source of truth): home, `/solutions/campaign-operations-pharma`, `/about/recognition`, `/insights/case-studies` and `/contact-us`.
- IQVIA: `/solutions/commercialization/hcp-engagement`. The `/omnichannel` URL returned 404.
- ZS: `/capabilities/marketing`. The omnichannel URL returned 404, and ZS spreads that offering across its consulting pages and ZAIDYN.
- EVERSANA INTOUCH: `/services/omnichannel-activation/`.
- Syneos Health Communications.
- Real Chemistry: home.
- Publicis Health: home.
- Accenture: Life Sciences industry page.

Accenture Song and Publicis Sapient marketing-ops pages were not fetched separately. Where this report says a peer "has no X", it means X was not found on the pages reviewed.

---

## 1. Scorecard

Each criterion gets a peer rating (Leader, At par or Behind) and a brief rating (Pass, Partial or Fail).

| # | Criterion | vs peers | Brief | Evidence |
|---|---|---|---|---|
| 1 | Clarity of positioning in 5 seconds | At par | Partial | The H1 is "Every campaign, every event, run well." (`src/templates/pages-home.mjs:37`). It does not mention life sciences, HCPs or outcomes, so the eyebrow "Omnichannel Campaign Operations" and the subhead ("…for life sciences brands, with one accountable team on your platforms") have to carry the category. The sharpest claim, "We measure the result in prescriptions and revenue" (`content/company.json` `about[1]`), appears only on /about/. Peers: EVERSANA INTOUCH is clearer, with "The Omnichannel That Activates Your Entire Commercial Lifecycle". The parent's campaign page leads with "Always-On Precision Engagement". IQVIA ("Empowering life sciences companies for more connection"), Real Chemistry ("'Can't' isn't in our vocabulary…") and Publicis Health ("In our world, one person's wellbeing is the responsibility of the many") are vaguer than ours. |
| 2 | Differentiation | Behind | Partial | The three "Why us" pillars are pharma-native, compliance-by-design and execution at scale (`content/credentials.json` `whyOco`). Every peer claims these, so they are table stakes. Peers instead differentiate with named IP: IQVIA's Next Best Action ("200+ extendible algorithms"), ZS's ZAIDYN, Personalize.AI and data from "40,000+ reps, 1.25M+ HCPs", EVERSANA's ACTICS and ORCHESTRATE plus "launch a fully orchestrated strategy in just eight weeks", Real Chemistry's MaestroHCP, and the parent's Tandem (Sense, Decide, Deliver, Learn). Our real differentiators are buried: results measured against a holdout in prescriptions, Digital Rep Equivalence, a gain-share model and whitespace HCP growth. DRE appears only in a draft insight and in case "IP" fields. Tandem is barred by owner decision 6 (`docs/repositioning/00-client-decisions.md:10`). |
| 3 | Offering architecture | Leader | Pass | `content/offer.json` has 8 offerings in 4 groups. Each group has its own proof tile and context tile, every offering maps to the 9-stage lifecycle (`/rfp/` "Stages 05–06" and so on), buyers are routed by role (`company.json` `buyerRoles`, which include Procurement), and the hand-offs to Indegene Content and Medical Affairs are stated outright. This is clearer than ZS (consulting capabilities plus separate ZAIDYN product pages) and the Syneos Communications agency list. The risk is cognitive load: 8 offerings, 9 stages, 3 phases and 5 engagement models. |
| 4a | Proof: quantity and measurement credibility | Leader | Pass | We publish 19 cases (`content/case-studies.json`). Each has `method`, `period`, `results` and `parentUrl`. The /rfp/ aggregate carries the caveat "Measurement methods differ by program; the figures are not directly comparable". Several cases are measured against a control group or holdout (MS launch, metastatic breast cancer, respiratory NPP). Peers: the IQVIA HCP Engagement page links 2 case studies among 14 resources; the EVERSANA page has one stat and one anonymous quote; the parent lists 12 cases with no dates and no method field. |
| 4b | Proof: recency, attribution and approval | Behind | Fail | 10 of 19 cases have the period "Not stated". Only 3 carry a year (2021–22, 2023, 2026), and no case shows a publication date. All 19 clients are anonymous. Every case has the flag "Client publicity approval on file? (Y/N, date)". The 3 testimonials are anonymous and flagged for approval (`site.json` `testimonials`). Three parent omnichannel cases are not in our library: the KOL-led mature brand (50% higher engagement), launch HCP engagement and field-force reach, and formulary engagement. |
| 5 | Trust signals for RFP evaluators | At par | Partial | **Present:** the parent stats (20 of 20 top pharma, 27+ years, 5,500+ people, 80+ markets), Everest PEAK Leader 2025 (AI and Analytics for Commercial), ISG Leader 2025, Everest GenAI Front-runner, ISO 27001/27701 and SOC 2 (cited to the parent's TOMs PDF and flagged), and CMMI Level 5 (`credentials.json` `badges`). **Missing although on indegene.com/about/recognition:** "Leader in Everest Group's Life Sciences Sales and Marketing Operations PEAK Matrix 2023", the most relevant analyst rating for this practice (logged in `docs/parent-audit/01-parent-facts.md:496` but not used), plus "Rated Platinum 2025 by Cybervadis" and "EcoVadis 2025 Silver", both of which procurement teams screen for. **Other gaps:** we show no client logos and publish no logo policy. The partner strip says names do "not imply… partnership", yet the parent lists Salesforce, Adobe and Veeva as strategic partners, and Veeva is missing from our strip (`site.json` `partners`). All 6 named leaders are placeholders (`company.json` `people`). Practice scale (20K+ campaigns, 35+ organizations) is unverified. |
| 6 | Security and compliance page | Leader (structure) / Behind (content) | Partial | /trust/ has 5 sections (security, privacy and HCP data, MLR and pharmacovigilance, responsible AI, accessibility), plus a document request form that asks "Is an NDA already in place?". No peer had a comparable trust page in the pages reviewed. But 12 of its items are placeholders (`content/trust.json`), and the information security section has no facts of its own beyond the cited parent certificates. |
| 7 | Thought leadership and insights | Behind | Fail | There are 3 insights. All show "Draft · not approved", all are dated 2026-10-06 and none has an author (`content/insights.json`). Peers: the IQVIA HCP page alone links 5 webinars and several white papers; ZS, Syneos ("Insights Hub") and the parent run large libraries. The draft topics (DRE, whitespace, governed GenAI) are well chosen and differentiating. |
| 8 | Conversion paths | Leader | Partial | **Strengths:** the contact form routes by topic across 10 options, sets a "30-minute conversation" expectation, warns against sending adverse events, and separates consent. The site also has an RFP hub with an evaluator checklist and status column, the security document request, a vendor pack and a partner portal with logged access. The parent's contact page offers only "Business Enquiry / Media Enquiry" with a 500-character limit, and EVERSANA offers "Let's Connect". **Gaps:** the RFP desk email, owner and response time are placeholders (`site.json` `contacts`), as is the media contact. 3 of 4 vendor-pack files are placeholders (`resources.json`). There is no packaged entry offer, while the parent sells "Book the Engagement Review" ("Bring us 6 months of engagement data. Within 3 weeks…"). |
| 9 | Messaging consistency with indegene.com | At par | Partial | **Aligned:** the endorsement line ("AI-native operating partner for modern life sciences"), Cortex, sourced parent stats, and 14 cases linked to parent URLs. **Divergent:** the parent's `/solutions/campaign-operations-pharma` sells *decisioning* ("Always-On Precision Engagement", the Tandem loop, "50% faster campaign deployment", "4:1 return on investment"), while our Campaign Operations sells *execution* ("brief, build, check and release"). Two Indegene URLs pitch "pharma campaign operations" to the same buyer with different frames. The HCP-data figure has three versions on the parent (3.5M+, 3.5M, "more than 3 million"; `credentials.json` `dataStats.verify`). Our home hero line "Always-on replaces the campaign wave" echoes the parent without naming Tandem. |

## 2. Overall score

**66 / 100.** The GTM structure is best in class: offering architecture, a transparent proof library, the evaluator hub and engagement models. It is not ready for launch because the trust and proof layer is still unverified, unattributed or placeholder: 42 placeholders and 115 verification flags (`docs/CONTENT-STATUS.md`).

## 3. Prioritized gaps

| Pri | Gap | Fix | Effort |
|---|---|---|---|
| P0 | No case has a confirmed client publicity approval, and none of 19 is dated | Get sign-off for each case. Add "Program year" and "Published" fields to every case, and drop or replace cases that are not approved. | M |
| P0 | RFP desk contact, owner and response time are placeholders | Publish the desk email, a named owner and a first-response commitment (for example, one business day) on /rfp/ and /contact/. | S |
| P0 | 12 Trust Center placeholders, and the security summary PDF does not exist | Have InfoSec and Legal fill the certificate scope and renewal dates, encryption and logging, pen-test cadence, BCP/DR, data residency, sub-processors, AE reporting and model providers. Publish the security summary gated by "request". | M |
| P0 | Insights show "Draft · not approved" with no authors | Name the authors, complete expert review and publish. Until then, hide /insights/ from the navigation. | M |
| P1 | The most relevant analyst rating and procurement ESG and cyber ratings are missing | Add the Everest 2023 Sales and Marketing Operations Leader rating, Cybervadis Platinum 2025 and EcoVadis Silver 2025 to /about/, /trust/ and /rfp/, after analyst relations confirms usage. | S |
| P1 | Generic differentiators | Replace `whyOco` with proof-backed pillars: "Measured against a holdout, in prescriptions", "Paid on results (gain-share)" and "Growth outside the field target list (whitespace)". Each links to one case. | M |
| P1 | Hero H1 does not name the category or the outcome | Example: "Campaign, event and media operations for life sciences, measured in prescriptions." Keep "run well" as the secondary line. | S |
| P1 | Conflicting "campaign operations" story with the parent page | Agree the split with corporate marketing (parent sells Tandem decisioning; the practice sells execution), cross-link both pages, separate their title and H1 keywords, and revisit decision 6 on Tandem. | M |
| P1 | No named people | Fill the 6 leadership slots with names, photos and one-line points of view. Byline the insights with the same people. | M |
| P2 | No entry offer | Package a fixed-scope "Operations readiness review" (inputs, a 3-week timeline and named deliverables) as a secondary CTA, modeled on the parent's Engagement Review. | S–M |
| P2 | Partner and logo policy | State partner tiers that can be verified (Salesforce, Adobe, Veeva per the parent) and add Veeva to the strip. Publish a one-line client logo policy ("Client names shared under NDA; references on request"). | S |
| P2 | Missing parent omnichannel cases | Add the KOL-led mature brand, launch field-reach and formulary cases from the parent library. | S |

## 4. The 10 highest-impact improvements, ranked by impact per effort

| Rank | Improvement | Impact | Effort | Owner |
|---|---|---|---|---|
| 1 | Publish the RFP desk email, owner and response-time SLA, and the media contact | High: unblocks every procurement path | S | Sales ops |
| 2 | Add Everest 2023 Sales and Marketing Operations Leader, Cybervadis Platinum and EcoVadis Silver | High: the most relevant third-party proof, already public on the parent | S | Analyst relations |
| 3 | Rewrite the hero H1 to name life sciences and the prescription outcome | High: passes the 5-second test | S | Marketing |
| 4 | Clear publicity approvals and add year and period to all 19 cases | Very high: the proof library is the main asset, and today none of it can be published | M | Marketing and Legal |
| 5 | Fill the 12 Trust Center placeholders and publish the security summary | Very high for RFP shortlisting | M | InfoSec and Legal |
| 6 | Replace the generic "Why us" pillars with proof-backed differentiators (holdout measurement, gain-share, whitespace, DRE) | High: moves differentiation from Behind toward At par | M | Product marketing |
| 7 | Name 6 leaders and byline and publish the 3 insights; reuse relevant parent insights | High: fixes thought leadership (Fail) and people (placeholders) | M | Marketing |
| 8 | Align with the parent `campaign-operations-pharma` page on naming, cross-links and keywords, and resolve Tandem | High: avoids buyer confusion and SEO cannibalization | M | Corporate marketing |
| 9 | Launch a packaged entry offer (readiness review) as the secondary CTA | Medium–High: converts browsers who are not yet ready for an RFP | S–M | Practice lead |
| 10 | Add verified partner tiers (with Veeva) and a client logo and reference policy | Medium: closes an evaluator checklist item | S | Alliances |

## 5. Already best in class

- **Evaluator hub (/rfp/):** a checklist with an honest status column ("Available / Partly available / Being prepared / On request"), a scope mapped to lifecycle stages, and a vendor pack. No peer page reviewed offers a procurement-specific path.
- **Engagement models, each backed by evidence:** five models, each tied to a published program or explicitly marked "not yet in a published case study". Gain-share is disclosed publicly, which is rare.
- **Measurement transparency:** a method field on every case, holdout results and an explicit "not directly comparable" caveat on totals. This is more credible than the bare ROI claims peers make, such as the parent's 4:1 and IQVIA's 35% Rx uplift.
- **Release gate:** `npm run build:prod` refuses to build while any placeholder or verify flag remains (`src/build.mjs:290`). That governance prevents unverified claims from reaching production.
- **Buyer-role routing** (brand, omnichannel, marketing ops, procurement), and a contact form that routes by topic and includes a pharmacovigilance-safe notice.
