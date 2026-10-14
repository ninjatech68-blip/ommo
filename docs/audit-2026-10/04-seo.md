# 04 · SEO audit: technical, content, structured data and AI-answer readiness

**Date:** 13 Oct 2026 · **Auditor role:** SEO lead · **Scope:** public site only (`dist/` review build, served at http://127.0.0.1:4173, plus an emulated **true production** build).

## How this was measured

| What | How |
|---|---|
| Production markup | `dist/` is a review build: `robots.txt` = `Disallow: /`, and every page has `noindex, nofollow` (`src/templates/layout.mjs:58`, `src/build.mjs:350-352`). `--production --allow-placeholders` is a *preview* and still emits noindex/disallow (`isPreview()`), so it does not show what launch would output. `docs/audit-2026-10/scripts/seo-prod-build.mjs` is a byte-for-byte copy of `src/build.mjs` with two changes: the import paths are rewritten, and line 46 is forced to `setPreview(false)`. This gives the exact markup `--production` will emit once the content gate passes. It was built into `OCO_OUT_DIR=docs/audit-2026-10/seo-prod-out` (isolated: no write to `dist/` or `docs/CONTENT-STATUS.md`). Result: 49 pages, 41 placeholders and 114 verify flags still open. The output was deleted after analysis. |
| Static crawl | `docs/audit-2026-10/scripts/seo-crawl.mjs` covers titles, descriptions, robots, canonicals, H1s and heading skips inside `<main>`, JSON-LD, image alt, the internal link graph, click depth from `/`, and anchor text. Raw results are in `scripts/seo-prod.json`. |
| HTTP behaviour | `curl -D -` against the live server covers redirects, 404s, `X-Robots-Tag` on `/admin` and `/partner`, and trailing-slash and case handling. |
| Parent site | `curl` of www.indegene.com `/`, `/solutions/campaign-operations-pharma` and `/solutions/ai-search-optimization-pharma` (13 Oct 2026). |
| CWV (lab, local) | `scripts/seo-cwv.mjs` uses Chrome via playwright-core at 412×915 mobile, 4× CPU, 150 ms RTT and 1.6 Mbps, on 5 pages × 2 runs. **The machine was shared with parallel audit agents, so the LCP figures are noisy.** Use them only to show direction. The performance report owns these numbers. |

## 1. Scorecard

### Crawlability and indexing (Google Search Essentials, technical)

| Criterion | Result | Evidence |
|---|---|---|
| robots.txt (production) | **Pass** | `User-agent: * / Disallow: /api/ / Disallow: /thanks/ / Sitemap: https://oco.indegene.com/sitemap.xml`. It does not block CSS/JS or admin pages, which is correct: admin is protected by `X-Robots-Tag`, and a robots.txt block would stop crawlers from seeing that header. |
| robots.txt (review/preview) | **Partial** | `Disallow: /` plus meta noindex. A disallowed URL is never fetched, so its noindex is never seen. If the review host leaks a link, its URLs can still be indexed as URL-only results. |
| Sitemap completeness | **Pass** | Production sitemap has 41 URLs, and the crawl finds 41 indexable pages. 0 indexable pages are missing, 0 noindex URLs are listed and 0 redirected URLs are listed. There is no `<lastmod>`: this is deliberate (`build.mjs:348`), but it is a lost signal. |
| Canonicals | **Pass** | All 41 indexable pages have a self-referencing absolute canonical. Noindex pages have none (`layout.mjs:90`). `/about/?utm_source=x` returns 200 with a clean canonical. |
| Redirects / chains | **Pass** | Every redirect is a single-hop 301. The build fails on chains or missing anchors (`build.mjs:322-329`). Tested: `/about` → `/about/`, `/About/` → `/about/`, `/index.html` → `/`, `/about/index.html` → `/about/`, `/services.html` → `/what-we-do/`, `/indegene%20revitalizes.html` → case page, `/privacy/` → indegene.com privacy policy. |
| Retired URLs: relevance of target | **Partial** | `/case-studies/specialty-diagnostic-lead-generation/` → `/case-studies/` and `/case-studies/ophthalmology-co-promotion/` → `/what-we-do/lifecycle-optimization/` (`content/redirects.json:33,35`). Google tends to treat a redirect from a specific page to a generic hub as a soft 404. |
| 404 / 410 | **Partial** | Unknown URLs return a real `404` with a noindex 404 page. Retired content uses 301s only; nothing uses 410. `/404.html` requested directly returns `200` (it is noindex, so this is harmless). |
| noindex on review/admin/partner pages | **Pass** | `/admin`, `/admin/login`, `/partner/` and `/partner/login` send `X-Robots-Tag: noindex, nofollow` (`server/admin-http.mjs:11`, `server/admin.mjs:103`) and meta robots noindex. `/partner-access/`, `/thanks/`, `/cookies/`, `/404.html` and draft insights are noindex in production. `/design-system/` and `/__review/` are not built in production (`build.mjs:187,274`). |
| hreflang need | **Pass (N/A)** | The site is single-language `en-US` with no locale variants, so it needs no hreflang. |
| URL design | **Pass** | URLs are lowercase, hyphenated, trailing-slash and at most 2 levels deep (`/what-we-do/<slug>/`, `/case-studies/<slug>/`). Case variants are folded with a 301. |
| Parameterised internal links | **Partial** | Sticky, drawer and CTA links go to `/contact/?topic=…&src=…`. The crawl found **72 distinct `/contact/?…` URLs**. The canonical consolidates them, but they waste crawl budget. |

### On-page

| Criterion | Result | Evidence |
|---|---|---|
| Titles ≤60 chars, with brand | **Pass** | Indexable titles are 43–59 chars; every one ends ` \| Indegene` exactly once (`layout.mjs:19-33`). 0 duplicates. |
| Descriptions ≤155 chars, unique | **Pass** | 127–155 chars, 0 duplicates, and trimming always stops at a sentence end (`layout.mjs:37-44`). |
| One H1 | **Pass** | 49 of 49 pages have exactly one H1. |
| Heading hierarchy | **Pass** | 0 skipped levels inside `<main>` on all 49 pages. |
| Image alt | **Pass** | 98 `<img>`, 0 with no alt, 0 with empty alt. |
| Anchor text | **Pass** | 0 generic anchors ("learn more", "read more" and similar) and 0 empty anchors in `<main>`. |
| Click depth / orphans | **Pass** | Every indexable page is ≤2 clicks from `/`, and there are 0 orphans. |
| Contextual internal links | **Partial** | The 4 industry pages and `/about/` get exactly 1 in-body link each. 7 case studies get only 2 (hub + 1). Everything else comes from the nav and footer. |
| Home H1 states the entity/topic | **Partial** | H1 is "Every campaign, every event, run well." and the eyebrow is "Omnichannel Campaign Operations". The visible hero never says "a practice of Indegene"; that only appears in the footer. |
| Thin indexable pages | **Partial** | Words in `<main>`: `/who-we-serve/animal-health/` 205, `/medtech-diagnostics/` 250, `/emerging-biotech/` 351, `/pharmaceuticals/` 367. The services pages, by comparison, run 560–930. |
| Open Graph / social | **Partial** | Every indexable page has og:title, og:description, og:url and og:image. All of them use the same `og-default.png` (262 KB). Case studies set `og:type=article` but have no `article:published_time`. |

### Structured data (schema.org and Google guidelines)

All blocks parse (0 JSON errors). Types found: Organization and WebSite on all 49 pages, BreadcrumbList on 44, Service+FAQPage on 8, Article on 22 (19 cases + 3 insights), plus CollectionPage, AboutPage, ContactPage and WebPage.

| Type | Result | Evidence |
|---|---|---|
| Organization | **Partial** | `{"@id":"https://oco.indegene.com/#org","name":"Indegene","url":"https://www.indegene.com","department":{…}}` (`layout.mjs:66-70`). It is missing `logo`, `sameAs`, `legalName`, `address` and `contactPoint`. The Indegene entity gets its `@id` on the subdomain, so it cannot merge with the node at www.indegene.com (which has `logo` and 3 `sameAs` but no `@id`). The `department` node has no `@id`, so the practice itself cannot be referenced. |
| WebSite | **Pass** | Has name, url, inLanguage and publisher. It is on the subdomain home, which Google's site-name system supports. `alternateName` is not set. |
| BreadcrumbList | **Pass** | Each item has position, name and absolute `item`, and matches the visible `nav[aria-label="Breadcrumb"]` on every page that carries it. |
| Service | **Pass** | Has name, description, serviceType, provider→#org, url and audience. `areaServed` is optional and absent. (Service is not a Google rich-result type, but it carries entity value.) |
| FAQPage | **Pass (policy) / no rich result** | 8 pages × 4 Q&As. Every question and answer text is visible on the page (checked by script), so the policy is met. Since Aug 2023 Google shows FAQ rich results only for authoritative government and health sites, so expect **no SERP feature**. Keep the markup for AI-answer extraction. |
| Article (case studies, insights) | **Partial** | `headline` and `description` are present (`pages-proof.mjs:187,269`). `image`, `author`, `datePublished` and `dateModified` are all missing. Google lists none of these as required, but all are recommended, and dates and author are core E-E-A-T and freshness signals. schema.org has no "CaseStudy" type, so Article is the right choice. |
| CollectionPage / AboutPage / WebPage / ContactPage | **Partial** | ItemList on `/case-studies/` is correct. `ContactPage` has only `name` (no `url`). `WebPage.about` uses plain strings; this is valid, but Thing nodes with `sameAs` would be stronger. |

### Content quality / E-E-A-T (helpful-content guidance)

| Criterion | Result | Evidence |
|---|---|---|
| People-first, specific content | **Pass** | Services pages answer concrete buyer questions: which platforms you build in, who approves a release, and what the practice does *not* do (it does not create or approve content). |
| Claims sourced | **Pass** | `/about/` labels each Indegene figure "Source: indegene.com" and separates practice figures from group figures ("These figures describe the practice, not Indegene as a whole"). |
| Experience / expertise: named people | **Fail** | The practice-lead block is a placeholder ("Practice lead … Placeholder · Marketing · Name, photo, one-line point of view"). No case study or insight has an author. |
| Trust: verified figures | **Partial (gated)** | 114 verify flags and 41 placeholders are open. The production gate correctly blocks launch while they remain (`build.mjs:290-294`). |
| Dates / freshness | **Fail** | No visible or structured publish or update date on any case study or insight. |
| Spam policies | **Pass** | There is no hidden text, doorway pages, scaled boilerplate, cloaking or link schemes. The industry pages are short but distinct. |

### Brand consistency and cannibalization with indegene.com

| Criterion | Result | Evidence |
|---|---|---|
| Endorsement consistency | **Pass** | "A practice of Indegene" appears in the footer of every page, in `og:image:alt` and in about/RFP copy. Titles carry the brand "Indegene". |
| OCO → parent links | **Pass** | 7 footer links per page go to indegene.com, plus in-body links to the parent counterpart (for example, `/what-we-do/campaign-operations/` → `/solutions/campaign-operations-pharma`, `/ai/` → `/platform/cortex`). |
| Parent → OCO links | **Fail** | `oco.` appears 0 times in the HTML of indegene.com `/`, `/solutions/campaign-operations-pharma` and `/solutions/ai-search-optimization-pharma`. The subdomain gets no authority or entity link from the parent. |
| Cannibalization | **Partial** | The same topics compete across both hosts. OCO "HCP campaign build, QA and release operations" (`/what-we-do/campaign-operations/`) overlaps indegene.com "Campaign Operations for Pharma \| AI-Powered Engagement". OCO "Pharma AI search visibility and monitoring" (`/what-we-do/ai-search-optimization/`) overlaps indegene.com "AI Search Optimization for Pharma \| GEO & AEO by Indegene", and both carry FAQPage. The OCO titles already lean towards execution, but nothing says which URL is primary for the head term. |

### AI answer engines (GEO)

| Criterion | Result | Evidence |
|---|---|---|
| Clear entity statement | **Partial** | `/about/` opens with "Omnichannel Campaign Operations, a practice of Indegene, runs the campaigns, events and media behind life sciences brands…", which is a strong, extractable sentence. The home page has no equivalent sentence in the hero. |
| FAQ coverage | **Partial** | Q&As exist on 8 services pages. There is no FAQ on home, `/about/`, `/how-we-work/`, `/rfp/` or the industry pages, and no definition-style Q&A ("What is omnichannel campaign operations?"). |
| Citations to indegene.com | **Pass** | Sourced figures and in-body links to the parent are present. |
| Machine-readable entity graph | **Partial** | See the Organization finding: there is no `sameAs` or `logo`, and the practice node has no `@id`. |
| Crawler access | **Pass** | Production robots.txt allows all agents and all content is server-rendered HTML. (`llms.txt` is absent. It is optional and not a Google signal.) |

### Core Web Vitals impact (lab, local, noisy)

| Metric | Result | Measured |
|---|---|---|
| CLS | **Pass** | 0.000 on all 5 pages × 2 runs. |
| LCP (throttled mobile) | **Partial** | 2.5–7.2 s. The LCP element is text (`P.lead` or `H1`) and FCP equals LCP on every run, which means render-blocking CSS sets LCP (CSS 123.7 KB raw). Transfer is about 148 KB per page. The spread between runs comes from a shared CPU, so this needs confirming in the performance report. |
| Long-task total (TBT proxy) | **Partial** | 281–3,054 ms across runs. Noisy. |

## 2. Overall score

**80 / 100.** The technical SEO is excellent and enforced by the build: titles, descriptions, canonicals, the sitemap, redirects and noindex surfaces are all correct in the true production output. The score is held back by E-E-A-T gaps (no named authors, no dates, placeholder leaders), an under-specified Organization entity, thin industry pages, and a parent site that does not link back to the subdomain.

## 3. Prioritized gaps

| # | Pri | Gap | Fix | Effort |
|---|---|---|---|---|
| 1 | **P0** | Launch is blocked by 41 placeholders and 114 verify flags (also an E-E-A-T trust risk) | Clear `docs/CONTENT-STATUS.md`. The gate already enforces this. | L (content owners) |
| 2 | **P0** | Parent site has 0 links to oco.indegene.com, so a new subdomain launches with no discovery or authority path | Add links from indegene.com: the `/solutions/campaign-operations-pharma` and `/solutions/ai-search-optimization-pharma` bodies, the solutions navigation and the footer. Submit the subdomain in Search Console as its own property, with the sitemap. | S (parent web team) |
| 3 | P1 | Organization entity is not mergeable and has no logo or sameAs | In `layout.mjs:66-70`, set `@id` to `https://www.indegene.com/#organization` (and ask the parent site to use the same `@id`). Add `legalName: "Indegene Limited"`, `logo`, and `sameAs` (LinkedIn, YouTube, Wikipedia/Wikidata if they exist). Give the department `@id: ${baseUrl}/#practice` and reference it from WebSite.publisher, AboutPage.mainEntity and Service.provider (with `parentOrganization` pointing to Indegene). | S |
| 4 | P1 | Case studies and insights have no author, dates or image | Add `datePublished`, `dateModified` (from admin publish timestamps), `author` (Organization `#practice`, or a named Person once leaders are approved) and `image` (case image or OG image) in `pages-proof.mjs:187,269`. Show the dates on the page, and add `article:published_time`. | S–M |
| 5 | P1 | No named experts | Fill the practice-lead block on `/about/` with names, roles and photos, plus `Person` markup linked to LinkedIn through `sameAs`. Put a reviewer or owner line on each case study. | M (content) |
| 6 | P1 | Cannibalization with indegene.com on "campaign operations" and "AI search optimization" | Decide which URL owns each head term. Keep OCO pages execution-specific: they already are in titles, so extend that to H1 and intro ("build, QA and release"). The parent page targets the umbrella term and links to OCO as "how we run it". Do not let both pages use the same FAQ questions. For AI search optimization, consider making the parent the canonical owner and narrowing the OCO page to "monitoring and operations". | M |
| 7 | P1 | Thin industry pages (205–367 words) with 1 contextual inlink each | Add 2–3 matched case studies, industry-specific FAQs (shown on the page and marked up) and links from relevant service pages and case pages back to each industry. | M |
| 8 | P1 | Review host: `Disallow: /` hides noindex from crawlers | On any internet-reachable review or preview host, either use HTTP auth, or allow crawling and rely on `X-Robots-Tag: noindex` (`build.mjs:350-352`). | S |
| 9 | P2 | Home hero lacks an entity sentence; few definitional FAQs | Add a one-line hero sub-statement: "Omnichannel Campaign Operations is Indegene's practice for…". Add a short "What is omnichannel campaign operations?" FAQ on home or `/how-we-work/`. | S |
| 10 | P2 | Soft-404 risk on two retired case URLs | `content/redirects.json:33,35`: point them to the closest live case study, or return 410. | S |
| 11 | P2 | 72 parameterised `/contact/?…` internal URLs | Pass the context with `data-*` attributes and set it in JS, or add `rel="nofollow"` to the sticky and drawer CTAs. The canonical already protects indexing. | S |
| 12 | P2 | No `<lastmod>` in the sitemap | Emit the admin publish timestamp for each document (`build.mjs:348-349`). | S |
| 13 | P2 | One OG image for every page; `/insights/` (noindex) linked sitewide | Generate per-section OG images (case headline plus metric). Hide the Insights nav and footer links until at least one article is approved (`pages-proof.mjs:233`). | M / S |
| 14 | P2 | Render-blocking CSS sets LCP (FCP = LCP) | Inline critical CSS for above-the-fold content, or split page-specific CSS. Confirm against the performance report. | M |
| 15 | P2 | `/404.html` returns 200 when requested directly | Return 404 for direct requests in `server/server.mjs`. | S |

## 4. Already best-in-class

- **The build enforces SEO hygiene.** It warns on long titles and descriptions and trims them only at sentence or word boundaries (`layout.mjs:19-56`). It fails on broken links, missing anchors, redirect chains and redirects to unbuilt targets (`build.mjs:296-337`).
- **Sitemap and robots are generated from page state.** Noindex and draft pages can never enter the sitemap. Production robots.txt stays minimal and correct.
- **noindex is layered.** Admin and partner surfaces send both the `X-Robots-Tag` header and meta robots. Internal tools are not built in production. Preview builds stay noindex even in production rendering mode.
- **Legacy-site migration is complete.** There is a single-hop 301 for every old `.html` and case-study file, generated for static hosts (`_redirects`) and nginx alike.
- **On-page is clean everywhere.** One H1 and no heading skips on all 49 pages. 100% of images have alt text. No generic anchors. Every page is within 2 clicks of home. Titles and descriptions are unique.
- **FAQ markup matches the visible text exactly, and figures are cited.** Both are well placed for AI-answer extraction once the entity graph is completed.
