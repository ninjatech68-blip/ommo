# 06 · SEO and content operations review

Reviewer: SEO & Content Operations Lead · Date: 7 Oct 2026 · Scope: review build in `dist/` (50 HTML files, 43 in the sitemap), content JSON in `content/`, templates in `src/templates/`, tracker in `docs/CONTENT-STATUS.md`.

How this was checked: every built page was parsed for title, meta description, robots, canonical, OG/Twitter, H1 and heading order, JSON-LD (parsed for validity), `<img>` alt and internal links. Status codes and redirects were checked on the running server at `127.0.0.1:4173`. The indegene.com comparison uses a saved copy of `www.indegene.com/solutions/campaign-operations-pharma` and related pages from Oct 2026. Re-check those against the live pages before you act on them. Nothing in the project was modified apart from this file.

---

## 1. Scorecard

| Area | Status | Finding |
|---|---|---|
| Title tags | Fail | 7 titles over 60 chars (max 80). 22 of 50 have no `\| Indegene` suffix because `layout.mjs` drops it when the base is over 50 chars. `/about/` reads "...at Indegene \| Indegene". |
| Meta descriptions | Fail | 31 of 50 are cut mid-sentence with "…" by `clip()` at 158 chars. The sources are 200–300 chars (for example `${s.oneLiner} ${s.intro}`.slice(0,300)). |
| Uniqueness (title / description / H1) | Pass | No duplicates across the 50 pages. |
| Canonical | Pass, with a domain issue | Every indexable page has a self-referencing absolute canonical. The host is `oco.indegene.com`, so "oco" shows in SERP URLs (see P0-1). |
| Robots and sitemap | Pass for review | The review build correctly sends `noindex, nofollow` and `Disallow: /`. The production branch in `build.mjs` writes `index, follow` and a robots.txt that includes the sitemap. That build was not run (read-only), so verify it before launch. |
| OG / Twitter | Partial | Tags are present on every page with a valid 1200×630 image. All pages share one image, and its copy uses UK spelling ("programmes") with no Indegene name. `og:title` uses short nav labels ("About", "EventOps"). `og:locale`, `og:image:alt` and `twitter:site` are missing. |
| H1 | Pass, with keyword gaps | One H1 per page (except the internal `/design-system/`). Industry H1s are single words ("Pharmaceuticals"). The homepage H1 has no keyword. |
| Heading order | Pass | Only `/404.html` skips a level (h1 to h3). |
| Structured data | Partial | All JSON-LD parses. No ratings, reviews or AggregateRating anywhere (good). Problems: the Organization entity is a pseudo-legal "Indegene Omnichannel Campaign Operations"; Articles have no dates, author or image; the FAQ answer text has a casing bug; case-study breadcrumbs repeat names. |
| Internal linking | Partial | No broken internal links. Insights articles are linked only from `/insights/`. 7 case studies have 2–4 inbound links. `/privacy/` and `/cookies/` have zero inbound links but sit in the sitemap. |
| Image alt | Pass | Every `<img>` has an alt. Empty alts appear only on partner logos that have visible captions, which is correct. |
| hreflang | Not needed | Single language (`lang="en-US"`) with no regional variants. |
| "OCO" in visible copy, titles, meta | Pass, apart from the hostname | Zero visible or meta-text matches. The only occurrence is the `oco.indegene.com` host in canonical, og:url, sitemap and JSON-LD URLs. |
| Cannibalization with indegene.com | Risk | The campaign ops service page, `/ai/` and Content & MLR all overlap indegene.com solution and platform pages (see section 4). |

---

## 2. Prioritized SEO fixes

### P0: before any production build

**P0-1 · Production hostname (`content/site.json` → `baseUrl`)**
`https://oco.indegene.com` puts "oco" in every canonical, `og:url`, sitemap `<loc>`, JSON-LD `@id` and in the URL Google shows on the results page. That breaks the no-"OCO" rule in a place searchers see.
- Recommended: a subfolder of the main domain, for example `https://www.indegene.com/omnichannel-campaign-operations/`. It inherits indegene.com authority, sits in one Search Console property and makes the cannibalization fix (section 4) much easier.
- Fallback if hosting forces a subdomain: a descriptive one such as `omnichannel.indegene.com`.
- Owner: Indegene corporate (web / IT). The decision blocks the sitemap, canonicals and the redirect plan.

**P0-2 · Title rule (`src/templates/layout.mjs` line 13)**
Current: `base.length > 50 ? base : \`${base} | ${site.titleSuffix}\``. Long titles lose the brand suffix, and short ones with "Indegene" already in them get it twice.
- Fix: always append ` | Indegene` (indegene.com's own convention, for example "AI Content Operations for Pharma | Indegene"). Make the build warn when `seoTitle` is over 49 chars (49 + 11 = 60). Hard-code nothing in `pages-home.mjs:38`; give the home page a `seoTitle` like every other page.
- Set `og:title` to the SEO title without the suffix instead of `page.title` (line 41).

**P0-3 · Move SEO fields into the CMS and stop truncating descriptions**
Descriptions are built from body copy and clipped. Add explicit fields, then make `layout.mjs` fail the build (not clip) when a description is over 155 chars:
- `content/services.json` → `services[].seo.{title,description}` (replaces `pages-services.mjs:186-187`)
- `content/eventops.json` → `seo` (replaces `pages-services.mjs:325-326`)
- `content/ai.json` → `seo` (replaces `pages-services.mjs:442-443`)
- `content/industries.json` → `[].seo` (replaces `pages-org.mjs:149-150`)
- `content/case-studies.json` → `[].seo` (replaces `pages-proof.mjs:57-58`)
- `content/insights.json` → already has `seoTitle`; add `seoDescription` (replaces `dek` at `pages-proof.mjs:165`)
- Hub and utility pages (`pages-home.mjs:38-39`, `pages-services.mjs:91-92`, `pages-org.mjs:71-72, 225-227, 295-296`, `pages-proof.mjs:21-22, 109-110, 151-152`, `pages-evaluate.mjs:28-29, 113-114, 144-145`): add to `content/site.json` → `seo.pages["/path/"]`.

Proposed values for every indexable page are in section 3. All titles are 60 chars or less including ` | Indegene`, all descriptions are 155 chars or less, none contains "OCO", and every claim comes from existing page copy.

**P0-4 · Keep draft and gated content out of the index**
- The 3 insights articles carry "Draft for expert review: needs a named author and approval" but are in the sitemap. The production build is blocked while verify flags remain. If anyone uses `--allow-placeholders` for a public preview, that build must stay `noindex` (it does, because `isPreview()` forces noindex). Add a per-article `status !== 'approved'` → `noindex` and sitemap exclusion so an article can be held back without blocking the whole site.
- Case-study titles and descriptions carry flagged figures (the $100M saving, the ~20.5x urology ROI, the T2D NBRx figures). The proposed titles in section 3 reuse the current headline figures, so regenerate them once the verify flags are closed.

**P0-5 · `/privacy/` and `/cookies/` (`src/build.mjs:113`)**
Both are thin placeholder pages ("Approved privacy text" goes to Legal), have zero inbound links (the footer already points to indegene.com policies) and are in the sitemap.
- Recommended: drop them from the build and 301 `/privacy/` to `https://www.indegene.com/policies/privacy-policy` and `/cookies/` to `https://www.indegene.com/indegene-cookie-policy`.
- If Legal wants local pages: `noindex` and exclude them from the sitemap.

### P1: first release

**P1-1 · Structured data (`layout.mjs:17-27`, page `jsonLd` arrays)**
- **Organization:** stop declaring "Indegene Omnichannel Campaign Operations" as an Organization; it is a practice, not a legal entity. Emit Indegene as the Organization (`name: "Indegene"`, `url: https://www.indegene.com`, logo as PNG at least 112 px, `sameAs` from corporate). Give it a stable `@id` agreed with the indegene.com web team; the saved indegene.com pages carry no JSON-LD today, so this site would set the pattern. Make it the `provider` of every Service and the `publisher` of WebSite and Articles. Keep the practice name as `WebSite.name` and as `Service.brand`/`name`.
- **AboutPage** (`pages-org.mjs`): replace the inline Organization in `mainEntity` with `{"@id": <Indegene org id>}`.
- **Article** (case studies `pages-proof.mjs:100`, insights `:184`): add `datePublished` and `dateModified` from real content dates (add `published` and `updated` fields to the JSON; do not use build dates). Add `image` (1200 px wide), `author` (Indegene Organization for case studies; the named Person once the author placeholders are filled for insights) and `mainEntityOfPage` on insights (currently missing).
- **Service:** add `audience` to EventOps (only the service pages have it). On `/what-we-do/`, add an `ItemList` of the 7 services, mirroring `/case-studies/`.
- **FAQPage** (`/eventops/`, `pages-services.mjs:318`): valid, and it matches visible content. Fix the answer generator: `.toLowerCase()` produces "hcp meetings", and joining with "and" makes the list ambiguous. Use "Four formats: webinars and virtual events; congress and conference support; speaker programs and HCP meetings; registration, event apps and follow-up." Note: since 2023 Google shows FAQ rich results only for well-known government and health sites. Keep the markup, but do not add FAQPage elsewhere expecting a SERP feature.
- **BreadcrumbList** (case studies): the last crumb is the therapy area, so "Cardiovascular" (×2), "Oncology" (×3) and "Neurology" (×2) repeat. Use a short case name (for example "Urology: primary-care expansion").
- **Do not add** Review, AggregateRating or `ratingValue`. None exist, and the testimonials are anonymous and unverified.

**P1-2 · OG and Twitter (`layout.mjs:39-45`, `content/site.json`)**
- Add `og:locale` = `en_US`, `og:image:alt`, `og:image:width/height`, and `twitter:site` (the Indegene handle, confirmed by corporate social).
- Replace `og-default.png`. Current copy: "Omnichannel programmes for life sciences, measured in prescriptions", in UK spelling on an en-US site, with no Indegene name and a tagline that no longer matches the homepage. Create per-section images (services, EventOps, AI, industries, case studies with the headline figure), since LinkedIn is the main share channel for B2B pharma buyers.
- `/404.html` emits `og:url` `/404.html`. Drop OG from noindex utility pages.

**P1-3 · H1 keyword fit**
| Page | Current H1 | Proposed H1 |
|---|---|---|
| `/` | Every campaign, every event, run well. | Keep as the brand line. Put "Omnichannel campaign and event operations for life sciences" in the H1 (for example as a visually small first line) or in the first visible sentence. |
| `/who-we-serve/pharmaceuticals/` | Pharmaceuticals | Omnichannel campaign operations for pharmaceutical brands |
| `/who-we-serve/emerging-biotech/` | Emerging biotech | Launch campaign operations for emerging biotech |
| `/who-we-serve/medtech-diagnostics/` | Medical devices & diagnostics | Omnichannel marketing operations for medtech and diagnostics |
| `/who-we-serve/animal-health/` | Animal health | Omnichannel campaign operations for animal health |
| `/about/` | A practice of Indegene | About Indegene's Omnichannel Campaign Operations practice (pending V-10, the confirmed practice name) |
| `/what-we-do/campaign-operations/` | Campaign Operations & Activation | Keep, but make the lede start "Pharma campaign execution: build, QA and deploy..." |

Service-page H2s are generic sentences ("6 things this service delivers.", "What we work with."). Work the service keyword into one or two of them (for example "What our MLR content operations team delivers"). Also drop the trailing periods from headings.

**P1-4 · Internal linking**
- Insights: each article is linked only from `/insights/`. Add contextual links: DRE article ← `/what-we-do/measurement-analytics/` and the two DRE case studies; whitespace article ← `/what-we-do/audience-journey-strategy/` and the four whitespace cases; governed GenAI article ← `/what-we-do/content-mlr-operations/` and `/ai/`.
- Case studies with only 2–4 inbound links (not counting the review bar): `ppi-mature-brand-revitalization`, `eu-channel-mix-optimization`, `restless-legs-syndrome-mature-brand`, `specialty-diagnostic-lead-generation`, `metastatic-breast-cancer-reactivation`, `oncology-dormant-writer-reactivation`, `dlbcl-launch-360-customer-view`. Make sure each case appears in at least one service-page "Programs that used this service" block and one industry page.
- Cross-domain: the link to `indegene.com/solutions/campaign-operations-pharma` exists only in the footer. Add an in-body link (see section 4).
- `/__review/` is linked from all 47 pages by the review bar. That is fine for review builds (it is removed in production), but confirm in the production output.

**P1-5 · URL hygiene (`docs/nginx-snippet.conf`, `server/`)**
- `/<path>/index.html` returns 200, so the same page is reachable at two URLs (for example `/what-we-do/campaign-operations/index.html`). The canonical handles it, but add a 301 to the trailing-slash URL for every path, not only `/index.html`.
- `/eventops/` is one of the seven services but sits outside `/what-we-do/`. Before launch, while the URL has no link equity yet, consider `/what-we-do/event-operations/` with a 301 from `/eventops/`. That also puts "event operations" in the URL; the descriptive phrase beats the "EventOps" label for search. Low effort; decide together with P0-1.

### P2: hygiene

- hreflang: not required. Keep `lang="en-US"` and align `content/site.json` `locale: "en"` to `en-US`. Revisit only if localized variants are added.
- `/404.html` heading skips from h1 to h3; `/design-system/` has 2 H1s (review-only, excluded from production).
- Old-site redirects (`content/redirects.json`) send 6 lifecycle URLs to `/how-we-work/#workflow`. Fragments are fine, but they consolidate to a single URL. OK as is.
- The sitemap correctly has no `<lastmod>`. Add one once real `updated` dates exist (P1-1).
- After launch, submit the sitemap in Search Console under the property chosen in P0-1, and track queries containing "campaign operations" for both domains for 8 weeks (section 4).

---

## 3. Proposed titles and descriptions (every indexable page)

Lengths are in brackets. Titles include ` | Indegene`. "Truncated" means the current description is cut with "…".

| Page | Current title len | Current desc len | Proposed title | Proposed description |
|---|---|---|---|---|
| `/` | 70 | 149 (truncated …) | Omnichannel Campaign Operations for Life Sciences \| Indegene (60) | Indegene runs omnichannel campaign and event operations for pharma, biotech and medtech: strategy, MLR content, activation, HCP events and measurement. (151) |
| `/what-we-do/` | 75 (no suffix) | 150 (truncated …) | Omnichannel Campaign Services for Pharma \| Indegene (51) | Seven services that plan, build, run and measure omnichannel HCP and patient campaigns and events for life sciences, with Indegene Cortex AI built in. (150) |
| `/what-we-do/audience-journey-strategy/` | 52 (no suffix) | 153 (truncated …) | HCP Segmentation & Journey Strategy \| Indegene (46) | Find the HCPs that matter, including whitespace, then design the journey and channel mix to reach them, with segmentation by prescribing potential. (147) |
| `/what-we-do/content-mlr-operations/` | 60 | 149 (truncated …) | MLR Content Operations for Pharma \| Indegene (44) | Medical writing, modular and localized assets, and MLR review coordination in one workflow, run by medical writers, designers and content operators. (148) |
| `/what-we-do/campaign-operations/` | 57 (no suffix) | 152 (truncated …) | Pharma Campaign Execution: Build, QA, Deploy \| Indegene (55) | Build, QA and deploy HCP and patient campaigns across email, programmatic, EHR, search, social, mobile and web, run by campaign and automation specialists. (155) |
| `/what-we-do/field-virtual-engagement/` | 51 (no suffix) | 154 (truncated …) | Virtual Sales Reps & Virtual MSLs for Pharma \| Indegene (55) | Virtual sales reps, virtual MSLs, concierge and lead qualification that extend the field force and pick up engaged HCPs from campaigns and events. (146) |
| `/what-we-do/platform-integration-automation/` | 58 (no suffix) | 155 (truncated …) | CRM & Marketing Automation Integration \| Indegene (49) | CRM and marketing automation integration, data capture and unified HCP data on the platforms you already license, such as Salesforce and Adobe. (143) |
| `/what-we-do/measurement-analytics/` | 59 | 152 (truncated …) | Omnichannel Measurement & ROI Analytics \| Indegene (50) | Test-versus-control measurement, Digital Rep Equivalence and channel effectiveness that prove the incremental impact and ROI of HCP campaigns. (142) |
| `/eventops/` | 76 (no suffix) | 156 (truncated …) | HCP Event Operations for Pharma \| Indegene (42) | Event operations for webinars, virtual events, congresses and speaker programs, from registration to follow-up, connected to campaigns and field teams. (151) |
| `/ai/` | 53 (no suffix) | 150 (truncated …) | AI in Pharma Campaign Operations \| Indegene (43) | AI inside the campaign workflow: AI/ML decides who to reach and what to do next, and governed GenAI speeds up content. Powered by Indegene Cortex. (146) |
| `/who-we-serve/` | 56 (no suffix) | 151 (truncated …) | Campaign Operations for Pharma, Biotech, Medtech \| Indegene (59) | Omnichannel campaign and event operations for commercial, brand, medical and analytics teams in pharma, biotech, medtech, diagnostics and animal health. (152) |
| `/who-we-serve/pharmaceuticals/` | 51 (no suffix) | 150 (truncated …) | Omnichannel Campaign Operations for Pharma \| Indegene (53) | For pharma companies running launches and in-market brands across many markets, with field, medical and digital teams working from one plan. (140) |
| `/who-we-serve/emerging-biotech/` | 52 (no suffix) | 152 (truncated …) | Launch Campaign Operations for Emerging Biotech \| Indegene (58) | For biotechs launching a first or second product without full commercial infrastructure, where every HCP and every dollar of launch budget counts. (146) |
| `/who-we-serve/medtech-diagnostics/` | 65 (no suffix) | 154 (truncated …) | Omnichannel Marketing for Medtech & Diagnostics \| Indegene (58) | For medtech and diagnostics companies in longer, education-led sales cycles where awareness, reimbursement questions and qualified leads drive growth. (150) |
| `/who-we-serve/animal-health/` | 60 | 154 (truncated …) | Omnichannel Marketing for Animal Health \| Indegene (50) | For animal health companies engaging veterinarians and practice teams across audiences and territories: services, lifecycle stages and proof. (141) |
| `/how-we-work/` | 43 | 157 (truncated …) | How We Work: Campaign Operating Model \| Indegene (48) | One accountable operating model: nine lifecycle stages, six capabilities from strategy to analytics, five engagement models and security certifications. (152) |
| `/about/` | 60 | 143 | About Our Omnichannel Campaign Practice \| Indegene (50) | Omnichannel Campaign Operations is a practice of Indegene. Who we are, the scale behind us, our people and our delivery footprint. (130) |
| `/case-studies/` | 23 | 151 | Omnichannel Pharma Marketing Case Studies \| Indegene (52) | 15 omnichannel programs with measured outcomes: incremental sales, new writers, NBRx, TRx and ROI. Filter by service, therapy area and lifecycle stage. (151) |
| `/case-studies/outcomes/` | 31 | 112 | Omnichannel Campaign Outcomes at a Glance \| Indegene (52) | Totals across 15 published omnichannel programs, with the figures behind each outcome, the period covered and how it was measured. (130) |
| `/case-studies/cardiovascular-digital-first-transition/` | 73 (no suffix) | 155 (truncated …) | $100M Saved Going Digital-First: Cardiovascular \| Indegene (58) | A post-launch cardiovascular brand facing two new competitors replaced most field promotion with digital HCP engagement: $100M saved while TRx grew 9%. (151) |
| `/case-studies/cardiovascular-loe-digital-rep-equivalence/` | 61 | 158 (truncated …) | 300 Reps, Impact of 800: Cardiovascular LOE \| Indegene (54) | A mature cardiovascular brand nearing LOE had to protect $75M in revenue while expanding into whitespace. Digital Rep Equivalence lifted HCP coverage 30%. (154) |
| `/case-studies/dlbcl-launch-360-customer-view/` | 61 | 157 (truncated …) | 75K Customer Profiles Unified: Oncology Launch \| Indegene (57) | Two partners launching a lymphoma therapy had no HCP personas, no content strategy and siloed channel partners. Result: 75K customer profiles unified. (150) |
| `/case-studies/eu-channel-mix-optimization/` | 60 (no suffix) | 154 (truncated …) | Channel-Mix Optimization Cut EU Spend 20% \| Indegene (52) | A global manufacturer wanted faster HCP conversion across EU markets without channel visibility. Result: 20% lower marketing spend, 10% higher brand sales. (155) |
| `/case-studies/metastatic-breast-cancer-reactivation/` | 57 (no suffix) | 155 (truncated …) | $14.2M Incremental Sales: Breast Cancer Brand \| Indegene (56) | An acquired metastatic breast cancer brand needed growth across its entire HCP universe: $14.2M incremental sales and 936 new prescribers in one year. (150) |
| `/case-studies/multiple-sclerosis-launch-whitespace/` | 61 (no suffix) | 150 (truncated …) | $87M Incremental Revenue for an MS Launch \| Indegene (52) | A relapsing MS therapy amplified its launch in three underperforming segments: $87M incremental revenue at 9.5x ROI, and lower sales and marketing cost. (152) |
| `/case-studies/oncology-dormant-writer-reactivation/` | 80 (no suffix) | 153 (truncated …) | $28.4M From Reactivating Lapsed Oncology Writers \| Indegene (59) | With field reps reassigned to new launches, a mature oncology brand protected its writers and won back lapsed ones: $28.4M in incremental sales. (144) |
| `/case-studies/ophthalmology-co-promotion/` | 79 (no suffix) | 155 (truncated …) | $4.2M in 6 Months: Ophthalmology Co-Promotion \| Indegene (56) | A pharma company handed sales and marketing of mature ophthalmology and primary-care brands to Indegene: $4.2M in six months, above forecast. (141) |
| `/case-studies/pain-relief-portfolio-market-share/` | 69 (no suffix) | 157 (truncated …) | $45M Incremental Sales: Pain-Relief Portfolio \| Indegene (56) | A gain-share program first stabilized, then grew, share for three mature anti-inflammatory brands, delivering $45M in incremental sales over two years. (151) |
| `/case-studies/pediatric-rare-disease-awareness/` | 61 (no suffix) | 156 (truncated …) | $7M in 12 Months: Pediatric Rare Disease \| Indegene (51) | Marketing a therapy for a congenital auto-inflammatory disease in children, where low awareness slowed diagnosis: $7M incremental revenue in 12 months. (151) |
| `/case-studies/ppi-mature-brand-revitalization/` | 60 (no suffix) | 148 (truncated …) | 1,715 New Prescribers for a Mature PPI Brand \| Indegene (55) | A two-decade-old proton pump inhibitor brand losing share to competition re-engaged under-engaged prescribers and activated 1,715 new ones. (139) |
| `/case-studies/restless-legs-syndrome-mature-brand/` | 51 | 152 | 32% Rx Growth for a Mature Neurology Brand \| Indegene (53) | With its sales force moved to new launches, a mature Parkinson's and restless legs syndrome brand reversed its decline: 32% more Rx, 8,300 incremental Rx. (154) |
| `/case-studies/specialty-diagnostic-lead-generation/` | 61 (no suffix) | 154 (truncated …) | 125% of Lead Target: Nephrology Diagnostic \| Indegene (53) | A nephrology diagnostic facing low awareness and perceived reimbursement issues reached 125% of its sales-lead target through omnichannel HCP engagement. (153) |
| `/case-studies/type-2-diabetes-nbrx-whitespace/` | 58 (no suffix) | 155 (truncated …) | $23M in 10 Months: Type 2 Diabetes Whitespace \| Indegene (56) | A GLP-1 RA brand faced an unengaged whitespace of 150,000 potential HCPs. Omnichannel engagement delivered $23M incremental revenue in 10 months. (145) |
| `/case-studies/urology-whitespace-primary-care/` | 52 | 152 (truncated …) | ~20.5x ROI: Urology Brand Moves Into Primary Care \| Indegene (60) | A urology brand reached mainly through its sales force expanded into primary care with a four-channel journey: ~20.5x cumulative ROI and 3,767 new writers. (155) |
| `/insights/` | 19 | 130 | Omnichannel Pharma Marketing Insights \| Indegene (48) | Points of view on omnichannel measurement, whitespace growth, Digital Rep Equivalence and AI in life sciences campaign operations. (130) |
| `/insights/digital-rep-equivalence-explained/` | 44 | 128 | Digital Rep Equivalence Explained \| Indegene (44) | Why a rep-equivalent value for every digital touch changes the field-versus-digital conversation, with two programs as examples. (128) |
| `/insights/whitespace-is-where-growth-hides/` | 43 | 124 | Whitespace HCP Targeting: Where Growth Hides \| Indegene (55) | Four programs where engaging HCPs outside the original target list produced measurable growth, and what they have in common. (124) |
| `/insights/governed-genai-in-content-operations/` | 47 | 108 | Governed GenAI in Pharma Content Operations \| Indegene (54) | Regulated teams cannot release what they cannot trace. Three design rules for GenAI in pharma content operations that reaches production. (137) |
| `/rfp/` | 27 | 153 (truncated …) | RFP Guide: Omnichannel Campaign Operations \| Indegene (53) | Everything a sourcing team needs to evaluate Indegene omnichannel campaign operations: services, evidence, engagement models, security and the RFP desk. (152) |
| `/trust/` | 23 | 133 | Trust Center: Security, Privacy & AI \| Indegene (47) | Information security, privacy and HCP data, regulatory and pharmacovigilance processes, responsible AI and accessibility at Indegene. (133) |
| `/contact/` | 27 | 126 | Contact Our Campaign Operations Team \| Indegene (47) | Talk to an Indegene practice lead about campaigns, events, AI or analytics, or reach the RFP desk, media relations or careers. (126) |

Notes:
- Case-study rows reuse current headline figures. Rows for the cardiovascular digital-first case (V-1), urology (V-2) and type 2 diabetes (V-17/V-18) must be re-checked once those flags close. A figure-free fallback for urology: "Urology Brand Expands Into Primary Care | Indegene" (50).
- `/privacy/` and `/cookies/` are omitted (see P0-5). Noindex utility pages (`/thanks/`, `/partner-access/`, `/404.html`, `/design-system/`, `/__review/`) need no SEO copy.

---

## 4. Cannibalization with indegene.com and the linking strategy

**Overlap (titles from the saved indegene.com copy, Oct 2026):**

| indegene.com URL | Its title and intent | Overlapping page here | Risk |
|---|---|---|---|
| `/solutions/campaign-operations-pharma` | "Campaign Operations for Pharma \| AI-Powered Engagement". Strategic and platform-led (Tandem, next best action) | `/what-we-do/campaign-operations/` (current title "Campaign Operations & Activation for life sciences brands"), `/` | High |
| `/solutions/ai-content-operations` | "AI Content Operations for Pharma \| Indegene" | `/what-we-do/content-mlr-operations/`, `/insights/governed-genai-in-content-operations/` | Medium |
| `/platform/cortex` | Indegene Cortex brand page | `/ai/` (current title "AI in campaign operations, powered by Indegene Cortex") | Medium (brand query) |

**Strategy:**
1. **Split by intent, not by canonical.** indegene.com keeps the head terms "campaign operations for pharma" / "pharma campaign operations" and "AI content operations", which are strategic or platform intent. This site owns "omnichannel campaign operations" (the practice name) on the homepage and execution-level long-tail on service pages: campaign build/QA/deployment, MLR content operations, HCP event operations, virtual reps and MSLs, test-versus-control measurement. The titles in section 3 are written to that split; no title here starts with "Campaign Operations for Pharma".
2. **No cross-domain canonicals.** The pages are different documents, and a canonical to indegene.com would remove these pages from the index. Keep self-canonicals. Use a cross-domain canonical only if a page here ever copies an indegene.com page in substance. Short attributed quotes, such as the Cortex quote on `/ai/`, are fine.
3. **Reciprocal contextual links, with descriptive anchors:**
   - `/what-we-do/campaign-operations/` body links to `indegene.com/solutions/campaign-operations-pharma` with an anchor like "Indegene's AI-led campaign operations for pharma".
   - `/ai/` body links to `indegene.com/platform/cortex` as the Cortex source of record.
   - `/what-we-do/content-mlr-operations/` links to `indegene.com/solutions/ai-content-operations`.
   - Ask the indegene.com web team to link from the Campaign Operations solution page to this site's home or campaign ops page with an anchor like "omnichannel campaign and event operations services". Today the link runs one way, and only from the footer.
4. **Hosting:** the subfolder option in P0-1 removes most of the risk, because Google then sees one site with a clear hierarchy. With a subdomain, both properties compete as separate sites and step 3 becomes essential.
5. **Monitoring:** for 8 weeks after launch, compare Search Console query reports for both URLs on "campaign operations", "content operations" and "Cortex". If the two URLs swap positions on the same queries, tighten the titles and H1s here toward execution terms.

**Keyword targets per page.** These are limited to what the site already claims. The site names Salesforce (including Agentforce), Adobe, Microsoft, Infobip, Cvent, ON24, SpotMe and Doximity. It does not name Veeva, Salesforce Marketing Cloud or Marketo, so do not target "Veeva" or "Marketing Cloud" terms until delivery leadership confirms them and the copy says so.

| Page | Primary | Secondary |
|---|---|---|
| `/` | omnichannel campaign operations | life sciences campaign and event operations, pharma omnichannel marketing operations |
| `/what-we-do/` | omnichannel campaign services pharma | HCP campaign management, life sciences marketing operations |
| `.../audience-journey-strategy/` | HCP segmentation | HCP journey strategy, whitespace targeting, channel mix |
| `.../content-mlr-operations/` | MLR content operations | MLR review coordination, modular content pharma, medical writing |
| `.../campaign-operations/` | pharma campaign execution | campaign QA and deployment, HCP email campaigns, marketing automation pharma; patient campaigns (secondary only, see below) |
| `.../field-virtual-engagement/` | virtual sales reps pharma | virtual MSL, HCP engagement, lead qualification |
| `.../platform-integration-automation/` | CRM marketing automation integration pharma | Salesforce/Adobe integration (as claimed), unified HCP data |
| `.../measurement-analytics/` | omnichannel measurement pharma | test vs control, campaign ROI, Digital Rep Equivalence |
| `/eventops/` | event operations for pharma | HCP event management, speaker programs, congress support, webinar operations (Cvent, ON24, SpotMe as claimed) |
| `/ai/` | AI in pharma campaign operations | governed GenAI content, agentic workflows on Salesforce Agentforce (as claimed) |
| industry pages | omnichannel campaign operations for [pharma / biotech launch / medtech / animal health] | vet marketing (animal health), diagnostic lead generation (medtech) |
| case studies | [therapy area] omnichannel case study | NBRx growth, HCP reactivation, LOE strategy |

Content gap: "patient engagement programs" has no supporting page. The site mentions "HCP and patient campaigns" only in passing. Do not make it a primary target without real patient-program content and proof.

---

## 5. Content-ops inventory: all 44 placeholders and 25 verify flags

The source is `docs/CONTENT-STATUS.md` (review build), cross-checked against the `verify` keys in `content/*.json`. "Function" is the owner the build records. "Owner group" maps it to Indegene corporate / Legal / Marketing / Photography. A production build is blocked until every row except the review-only ones is closed.

### 5a. Placeholders (44)

| # | Page(s) | What's needed | Function (build) | Owner group | SEO impact |
|---|---|---|---|---|---|
| P-1 | `/case-studies/outcomes/` | Formal measurement methodology statement approved by analytics leadership | Analytics | Marketing | Medium (trust/E-E-A-T on outcome claims) |
| P-2 | `/what-we-do/audience-journey-strategy/` | Photo IMG-02: planning session, segmentation and journeys | Brand and creative | Photography | Low (alt text and OG image candidate) |
| P-3 | `/what-we-do/content-mlr-operations/` | Photo IMG-03: medical and regulatory content review | Brand and creative | Photography | Low |
| P-4 | `/what-we-do/campaign-operations/`, `/design-system/` | Photo IMG-04: campaign build and QA desk | Brand and creative | Photography | Low |
| P-5 | `/what-we-do/field-virtual-engagement/` | Photo IMG-05: virtual rep in conversation with an HCP | Brand and creative | Photography | Low |
| P-6 | `/what-we-do/platform-integration-automation/` | Photo IMG-06: engineers connecting CRM and automation platforms | Brand and creative | Photography | Low |
| P-7 | `/what-we-do/measurement-analytics/` | Photo IMG-07: analyst reviewing test-versus-control results | Brand and creative | Photography | Low |
| P-8 | `/eventops/` | Photo IMG-08: webinar production control desk | Brand and creative | Photography | Low |
| P-9 | `/ai/` | Photo IMG-10: content lead reviewing AI-drafted variants | Brand and creative | Photography | Low |
| P-10 | `/who-we-serve/pharmaceuticals/` | Photo IMG-11: pharmaceutical manufacturing corridor | Brand and creative | Photography | Low |
| P-11 | `/who-we-serve/emerging-biotech/` | Photo IMG-13: biotech start-up lab office | Brand and creative | Photography | Low |
| P-12 | `/who-we-serve/medtech-diagnostics/` | Photo IMG-14: device engineering bench | Brand and creative | Photography | Low |
| P-13 | `/who-we-serve/animal-health/` | Photo IMG-12: veterinary clinic | Brand and creative | Photography | Low |
| P-14 | `/how-we-work/` | Photo IMG-15: delivery team stand-up | Brand and creative | Photography | Low |
| P-15 | `/contact/` | Media and analyst relations email | Corporate communications | Indegene corporate | Low |
| P-16 | `/about/` | Delivery center locations, time-zone coverage and headcount | Delivery leadership | Indegene corporate | Medium (about-page substance) |
| P-17 | `/rfp/` | Typical timelines from contract to first campaign, by engagement model | Delivery leadership | Marketing (with delivery input) | Low |
| P-18 | `/eventops/` | An EventOps case study with attendance and follow-up outcomes | EventOps lead | Marketing | High (no proof on the "event operations for pharma" page) |
| P-19 | All 47 pages (header/footer) | Official Indegene logo (SVG) for the header and footer lockup | Indegene brand | Indegene corporate | Medium (also needed as PNG for the Organization `logo` in JSON-LD) |
| P-20 | `/rfp/` | Security document content (vendor pack PDF) | Information security | Indegene corporate | Low |
| P-21 | `/trust/` | Security certifications and attestations held, with scope and renewal dates | Information security | Indegene corporate | Medium |
| P-22 | `/trust/` | Access control, encryption and logging standards | Information security | Indegene corporate | Low |
| P-23 | `/trust/` | Penetration testing and vulnerability management cadence | Information security | Indegene corporate | Low |
| P-24 | `/trust/` | Business continuity and disaster recovery summary | Information security | Indegene corporate | Low |
| P-25 | `/trust/` | GenAI model providers used and client data handling with those providers | Information security / GenAI lead | Indegene corporate (+ Legal review) | Low |
| P-26 | `/privacy/` | Approved privacy text | Legal | Legal | Resolve by redirect (P0-5) |
| P-27 | `/cookies/` | Approved cookie policy text | Legal | Legal | Resolve by redirect (P0-5) |
| P-28 | `/trust/` | Data protection framework (for example GDPR, HIPAA where applicable) and lawful bases | Legal / Privacy | Legal | Low |
| P-29 | `/trust/` | Data residency and sub-processor list | Legal / Privacy | Legal | Low |
| P-30 | `/trust/` | Data subject request process | Legal / Privacy | Legal | Low |
| P-31 | `/who-we-serve/emerging-biotech/` | Biotech-specific case study | Marketing | Marketing | High (industry page has no proof) |
| P-32 | `/who-we-serve/medtech-diagnostics/` | Medical device case study | Marketing | Marketing | Medium (one diagnostic case exists) |
| P-33 | `/who-we-serve/animal-health/` | Animal health case study or client reference | Marketing | Marketing | High (industry page has no proof) |
| P-34 | `/about/`, `/design-system/` | Practice leader name, photo and one-line point of view | Marketing | Marketing (+ Photography for headshot) | Medium (E-E-A-T) |
| P-35 | `/insights/digital-rep-equivalence-explained/` | Author name and role (practice lead) | Marketing | Marketing | High (Article `author`; blocks publication) |
| P-36 | `/insights/whitespace-is-where-growth-hides/` | Author name and role | Marketing | Marketing | High |
| P-37 | `/insights/governed-genai-in-content-operations/` | Author name and role (GenAI lead) | Marketing | Marketing | High |
| P-38 | `/trust/` | Accessibility contact for reporting issues | Marketing | Indegene corporate (align with indegene.com accessibility statement) | Low |
| P-39 | `/design-system/` | Sample "content that does not exist yet" (demo) | Marketing | n/a (review-only page, excluded from production) | None |
| P-40 | `/trust/` | Training records and SOP summary for staff engaging HCPs | Quality | Legal (compliance / quality) | Low |
| P-41 | `/trust/` | Adverse event and product complaint reporting procedure for program staff and channels | Quality / Pharmacovigilance | Legal (compliance / PV) | Low (high compliance importance) |
| P-42 | `/rfp/` | Committed first-response time (for example, one business day) | Sales leadership | Marketing | Low |
| P-43 | `/rfp/` | RFP desk email and named owner | Sales operations | Marketing | Low |
| P-44 | `/partner-access/` | Connection to the existing partner-access sign-in (source site backend) | Technology leadership | Indegene corporate | None (noindex) |

By owner group: Photography 13 (P-2 to P-14), Indegene corporate 11, Legal 7, Marketing 12, n/a 1.

### 5b. Verify flags (25)

| # | Page(s) | Content key | What must be confirmed | Owner group | SEO impact |
|---|---|---|---|---|---|
| V-1 | 21 pages showing the card (service pages, `/what-we-do/`, case studies) | `case-studies.json[0].headline[0]` ($100M, digital-first) | The $100M saving and 800→300 rep change also appear in the DRE case. Confirm whether it is one engagement. | Marketing (with client services) | High (title/H1 figure) |
| V-2 | 22 pages showing the card | `case-studies.json[2].headline[0]` (~20.5x ROI, urology) | An indegene.com PDF reports 1.9x incremental ROI. Reconcile the basis. | Marketing | High (title/H1 figure) |
| V-3 | `/what-we-do/content-mlr-operations/` | `services.json[1].facts[0]` (40+ languages) | Scale figure from the source homepage | Marketing | Low |
| V-4 | `/what-we-do/campaign-operations/` | `services.json[2].facts[0]` (20K+ campaigns) | Counting method | Marketing | Low |
| V-5 | `/eventops/`, `/how-we-work/` | `eventops.json.partners[1]`, `site.json.partners[5]` (ON24) | The logo file shows "ON24 Home & Living", a different company. Supply the correct logo. | Marketing (brand) | Low (wrong-entity logo is a reputational risk) |
| V-6 | `/ai/` | `ai.json.cortex` | Quote from indegene.com/platform/cortex. Confirm with product marketing. | Indegene corporate | Medium (cannibalization: keep it an attributed quote) |
| V-7 | `/how-we-work/`, `/about/`, `/rfp/`, `/trust/` | `credentials.json` (Indegene facts, badges, ticker) | Current figures and badge usage rights (Everest PEAK, ISG) | Indegene corporate | Medium |
| V-8 | `/about/` | `credentials.json.ocoStats[0]` (20K+ campaigns) | Counting method | Marketing | Low |
| V-9 | `/about/` | `credentials.json.ocoStats[1]/[3]` (35+ orgs, 40+ languages) | Confirm | Marketing | Low |
| V-10 | `/about/` | `company.json` (practice name) | Preferred public name and the approved one-line description of Indegene | Indegene corporate (brand) | High (drives titles, H1, WebSite name) |
| V-11 | `/about/` | `credentials.json.ocoStats[2]` (80+ countries) | indegene.com says 80+ markets. Align wording. | Indegene corporate | Low |
| V-12 | `/about/` | `credentials.json.ocoStats[4]` (1.8M+ HCPs) | indegene.com cites 3.5M+ HCP profiles. Pick one figure. | Indegene corporate | Medium (conflicting figures across domains) |
| V-13 | `/about/` | `company.json.footprint.verifiedFacts[0]` | Scale figures (industry pages said 60+ markets) | Indegene corporate | Low |
| V-14 | `/case-studies/outcomes/` | outcomes totals | Sum of published figures | Marketing | Medium |
| V-15 | `/case-studies/outcomes/` | outcomes totals | A figure appears in two cases and is counted once. Confirm the treatment. | Marketing | Low |
| V-16 | `/case-studies/cardiovascular-loe-digital-rep-equivalence/` | `case-studies.json[1].headline[3]` | Duplicate $100M figure, counted once site-wide | Marketing | Medium |
| V-17 | `/case-studies/type-2-diabetes-nbrx-whitespace/` | `case-studies.json[3].headline[1]` | 130,000 NBRx vs 56,817 TRx, 6 vs 12 months; NBRx cannot exceed TRx | Marketing | High (factual error risk) |
| V-18 | `/case-studies/type-2-diabetes-nbrx-whitespace/` | `case-studies.json[3].headline[2]` | "101160>" against a 150,000-HCP universe. Confirm figure and unit. | Marketing | Medium |
| V-19 | `/case-studies/ophthalmology-co-promotion/` | `case-studies.json[5].headline[2]` | "4 new brands" vs "7-brand portfolio" | Marketing | Low |
| V-20 | `/case-studies/pain-relief-portfolio-market-share/` | `case-studies.json[6].headline[3]` | 133% vs 2.3x/1.9x weekly Rx growth | Marketing | Low |
| V-21 | `/case-studies/pediatric-rare-disease-awareness/` | `case-studies.json[7].headline[3]` | "15% cost of sales": ratio or reduction? | Marketing | Low |
| V-22 | `/case-studies/ppi-mature-brand-revitalization/` | `case-studies.json[11].headline[2]` | 31,626 total Rx vs 7,525 TRx: scope of each | Marketing | Low |
| V-23 | 3 insights articles | `insights.json[0-2]` | Draft: needs a named author and approval | Marketing (+ Legal/MLR-style review recommended) | High (index eligibility, P0-4) |
| V-24 | `/rfp/` | RFP totals | Sum of published figures | Marketing | Low |
| V-25 | `/design-system/` | demo flag | Shown only in review builds | n/a | None |

By owner group: Marketing 18, Indegene corporate 6, n/a 1 (V-23 is counted under Marketing with Legal review recommended).

### 5c. Not in the tracker but needed (from this review)

| # | Need | Owner group | Why |
|---|---|---|---|
| N-1 | Final production hostname or subfolder | Indegene corporate (web / IT) | P0-1; blocks canonicals, sitemap and the redirect plan |
| N-2 | Organization `@id` convention, `sameAs` profile URLs and a PNG logo | Indegene corporate | P1-1 structured data |
| N-3 | Official X/Twitter handle for `twitter:site` | Indegene corporate (social) | P1-2 |
| N-4 | Real `published` and `updated` dates for case studies and insights | Marketing | Article `datePublished`/`dateModified`, sitemap `lastmod` |
| N-5 | Per-section OG images (1200×630) and a new default OG image in en-US with the Indegene name | Photography / Marketing (brand) | P1-2 |
| N-6 | A link from indegene.com's Campaign Operations solution page to this site | Indegene corporate (web) | Section 4, step 3 |
| N-7 | Client approval to publish each case study's figures, even anonymized | Legal | Case studies are the main ranking and conversion asset; unapproved figures cannot go live |
| N-8 | Confirmation of which platforms delivery actually runs (for example Veeva, Marketing Cloud) before keyword targeting | Marketing (delivery input) | Section 4 keyword map; nothing is claimed today |

Latent items: `site.json.scale[0-3]` and `site.json.testimonials[0-2]` carry `verify` notes but are not rendered in the current build, so they are not in the 25. If a template starts rendering them, they enter the tracker automatically. The testimonials are anonymous and must never be marked up as Review.
