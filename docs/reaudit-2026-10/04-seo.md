# 04 · SEO re-audit: technical, content, structured data and AI-answer readiness

**Date:** 15 Oct 2026 · **Auditor role:** SEO lead · **Code:** commit `bf431c0` · **Original:** [docs/audit-2026-10/04-seo.md](../audit-2026-10/04-seo.md) (13 Oct 2026, **80/100**)
**Scope:** the public site, on the real **production** build. Same benchmarks as before: Google Search Essentials, schema.org and Google structured-data guidelines, helpful-content and E-E-A-T guidance, and AI-answer readiness.

**Owner decisions applied (PLAN-TO-95 §5, not scored as gaps):** the indegene.com → OCO backlink and named experts or authors are out of scope. People profiles are dropped, case approvals are waived, the hero statement stays fixed, and each page has at most 2–3 indegene.com links. The two criteria that only measured these items (*Parent → OCO links* and *Experience: named people*) are marked **N/A**, and the score no longer counts them.

## How this was measured

| What | How |
|---|---|
| Production markup | `OCO_OUT=reaudit-seo node src/build.mjs --production` (Node 24.21.0). Content came from the database read-only. The build is now a real production build with no preview workaround: 45 pages, **0 placeholders, 0 verification flags**, `robots.txt` open, pages `index, follow`. The output was deleted after the audit. `git status` shows no tracked file changed. |
| Static crawl | The audit's own `seo-crawl.mjs` (copied unchanged to `docs/reaudit-2026-10/scripts/`). Raw output: `scripts/seo-prod.json`. |
| Structured data, sitemap, links | New `scripts/seo-ld-check.mjs`. It checks JSON-LD parsing, `@id` reference resolution on each page, Article fields and dates, matching dates across og, JSON-LD and the sitemap, FAQ text visibility, breadcrumbs against the visible nav, the sitemap against the indexable set, `/contact/?…` URL variants, links to redirected URLs and the home-page entity sentence. |
| HTTP behaviour | Own server: `NODE_ENV=production SITE_DIR=.out-reaudit-seo PORT=4291`, with a fresh throwaway `DATA_DIR` (deleted afterwards). Probed with `curl` for status, redirect target and `X-Robots-Tag`. The live :4173 server was not touched. |
| Parent site | `curl` of www.indegene.com `/` JSON-LD (15 Oct 2026), plus HTTP checks of both `sameAs` URLs. |
| CWV (lab, local) | `scripts/seo-cwv.mjs` is the audit's script, pointed at :4291. It runs at 412×915, 4× CPU, 150 ms RTT and 1.6 Mbps, on 5 pages. **About 165 node and Chrome processes from other re-audit agents were running at the time, so the timings are noisy and show direction only.** The performance report owns these numbers. |

## 1. Scorecard

Columns: **Was** = 13 Oct result, **Now** = this re-audit.

### Crawlability and indexing

| Criterion | Was | Now | Evidence |
|---|---|---|---|
| robots.txt (production) | Pass | **Pass** | `Disallow: /api/`, `Disallow: /thanks/` and a `Sitemap:` line (`src/build.mjs:387-389`). CSS, JS and admin pages are not blocked. |
| robots.txt (review/preview) | Partial | **Partial** | Unchanged. Review and preview builds still emit `Disallow: /` plus meta noindex (`build.mjs:387-388`), so a crawler never fetches the page and never sees the noindex. *To close:* on any review host reachable from the internet, use HTTP auth, or allow crawling and send `X-Robots-Tag: noindex`. |
| Sitemap completeness + `<lastmod>` | Pass (no lastmod) | **Pass** | 41 URLs, 41 indexable pages, 0 missing, 0 extra and 0 noindex. **All 41 now have `<lastmod>`**, in valid `YYYY-MM-DD` format (`build.mjs:385-386`, from `layout()` via `src/lib/seo.mjs`). 40 show `2026-10-14` and `/ai/` shows `2026-10-13`. The dates come from content publish times, never the build time. On case pages, `lastmod` equals the Article `dateModified` date (19/19). |
| Canonicals | Pass | **Pass** | 41/41 have a self-referencing absolute canonical. Noindex pages have none. `/about/?utm_source=x` returns 200 with canonical `https://oco.indegene.com/about/`. |
| Redirects / chains | Pass | **Pass** | All single-hop 301s: `/about`, `/About/`, `/index.html`, `/about/index.html`, `/services.html` → `/what-we-do/`, `/indegene%20revitalizes.html` → case, `/privacy/` → indegene.com policy. The crawl finds 0 internal links to redirected URLs (51 rules). |
| Retired URLs: relevance of target | Partial | **Pass** | `/case-studies/ophthalmology-co-promotion/` → `/case-studies/npi-level-media-eye-care-launch/` and `/case-studies/specialty-diagnostic-lead-generation/` → `/case-studies/hcp-consents-paid-social/` (closest live case, 1 hop). The withdrawn `/insights/*` URLs 301 to `/case-studies/`. That is a hub target, but those pages were noindex drafts that were never public, so the soft-404 risk is negligible. |
| 404 / 410 | Partial | **Pass** | `/nope/` → 404. **A direct request for `/404.html` now returns 404** on Node, and nginx gets `location = /404.html { internal; }` (sprint 4 perf log). 410 is still unused. That is acceptable, since nothing indexed was removed. |
| noindex on admin/partner/utility | Pass | **Pass** | `/admin` 303, and `/admin/login`, `/partner/` and `/partner/login` send `X-Robots-Tag: noindex, nofollow`. `/partner-access/`, `/thanks/`, `/cookies/` and `/404.html` carry meta noindex. `/design-system/` and `/__review/` → 404 in production. |
| hreflang need | Pass (N/A) | **Pass (N/A)** | The site is single-language `en-US`. |
| URL design | Pass | **Pass** | URLs are lowercase, hyphenated, use a trailing slash and are at most 2 levels deep. Case variants get a 301. |
| Parameterised internal links | Partial | **Partial (worse)** | **93** distinct `/contact/?topic=…&src=…` URLs are linked (was 72), none with `rel="nofollow"`. The canonical consolidates them, but crawlers still have to fetch each one. *To close:* pass the context through `data-*` attributes and add it to the form in JS, or put `rel="nofollow"` on CTA and drawer links. |

### On-page

| Criterion | Was | Now | Evidence |
|---|---|---|---|
| Titles ≤60 chars, with brand | Pass | **Pass** | 43–59 chars. Each ends ` \| Indegene` exactly once. 0 duplicates. |
| Descriptions ≤155, unique | Pass | **Pass** | 127–155 chars, 0 duplicates. |
| One H1 | Pass | **Pass** | 45/45 pages. |
| Heading hierarchy | Pass | **Pass** | 0 skipped levels in `<main>`. |
| Image alt | Pass | **Pass** | 91 `<img>` elements, 0 without alt. One has an empty alt: the decorative hero poster on `/`, which is correct. |
| Anchor text | Pass | **Pass** | 0 generic anchors and 0 empty anchors in `<main>`. |
| Click depth / orphans | Pass | **Pass** | Every page is ≤2 clicks from `/`. 0 orphans. |
| Contextual internal links | Partial | **Pass** | Industry pages now get 6–27 in-body inlinks (was 1), from "Industries we run this for" on offering pages and the case snapshot. Each case gets 2–23. Remaining weak spots: `/about/` has 1 in-body inlink, and `metastatic-breast-cancer-reactivation` and `npi-level-media-eye-care-launch` have 2 each. |
| Home states the entity/topic | Partial | **Pass** | The H1 stays fixed by owner decision. The hero lead now reads "For life sciences brands, we plan, run and measure omnichannel campaigns, events and media…", and the body has the entity sentence "Omnichannel Campaign Operations is Indegene's practice for planning, running and measuring…" (verified in the built HTML). |
| Thin indexable pages | Partial | **Pass** | Words in `<main>` (same crawler as before): pharma 608, biotech 597, medtech 576, animal health 537 (were 205–367). Each has 3 matched cases and visible FAQs. The lowest indexable page is now `/trust/` at 389 words, which suits its purpose. |
| Open Graph / social | Partial | **Partial** | `article:published_time` and `article:modified_time` are now on all 19 cases and match the JSON-LD exactly. All 41 indexable pages still share `og-default.png`. *To close:* generate per-section OG images (at least one for cases, with headline and metric) and use them as the Article `image` too. |

### Structured data

All blocks parse (0 errors). Types: Organization 45, WebSite 45, BreadcrumbList 41, Article 19, FAQPage 13 (was 8), Service 8, WebPage 5, CollectionPage 3, AboutPage 1, ContactPage 1. **137 `@id` references, 0 unresolved** on their page. The only external target is `https://www.indegene.com/#organization`.

| Type | Was | Now | Evidence |
|---|---|---|---|
| Organization | Partial | **Partial (much improved)** | Now: `@id: https://www.indegene.com/#organization` and `sameAs` [LinkedIn, YouTube], both of which return 200. `department` is a full node with `@id: https://oco.indegene.com/#practice`, plus name, url, `logo`, description and `parentOrganization` → Indegene `@id`. WebSite.publisher, Service.provider, Article.author/publisher and AboutPage.mainEntity all point at `#practice`. **Remaining:** (a) the practice logo says `width:132,height:23`, but `logo.webp` is **300×53** (measured; the perf squad handed this off and it was not applied). The logo is also below Google's 112×112 px minimum for an Organization logo. (b) The top-level Indegene node has no `logo`, although indegene.com publishes one publicly (`resources.indegene.com/…/indegene-logo.svg`). (c) indegene.com lists 3 `sameAs` (including Instagram) and OCO lists 2. Its `url` is `https://www.indegene.com/` with a trailing slash, while OCO uses no slash. (d) `legalName`, `address` and `contactPoint` are absent. Leaving `legalName` out is honest, because content/ does not state it. The parent still declares no `@id`, so entities merge on url and sameAs, not on the `@id`. That part is out of scope. |
| WebSite | Pass | **Pass** | Now has `@id #website`, publisher → `#practice`, `inLanguage`. `alternateName` is still unset (optional). |
| BreadcrumbList | Pass | **Pass** | 41 pages. Every item name matches the visible breadcrumb nav and every `item` is absolute (0 issues). |
| Service | Pass | **Pass** | 8 offerings. Provider → `#practice`, with audience and serviceType. |
| FAQPage | Pass (policy) | **Pass (policy) / no rich result** | 13 pages: 8 offerings plus `/what-we-do/` (definitional) and the 4 industry pages. **All questions and answers are visible on the page** (0 issues). Industry FAQs render as `<details open>`. Google limits FAQ rich results to government and health sites, so there is no SERP feature, but the markup still helps AI-answer extraction. |
| Article (cases) | Partial | **Pass (2 quality caveats)** | All 19 have headline (≤110), description, `author` and `publisher` (→ `#practice`), `image` (absolute), `mainEntityOfPage`, and `datePublished` / `dateModified` as ISO 8601 with Z. og and JSON-LD agree, dateModified ≥ datePublished, and the sitemap lastmod matches. A visible "Published 12 Oct 2026" appears in each case snapshot. **Caveats:** (1) all 19 share one `datePublished` (`2026-10-12T08:12:35Z`, the import date) and one `dateModified` (`2026-10-14T13:08:35Z`). That is because dates are tracked for the whole `case-studies` document (`src/lib/seo.mjs` `contentDates`), so editing one case will move `dateModified` and `lastmod` on all 19. Google warns against changing dates without substantive changes. The values are true today: sprint 4 edited 16 of the 19. (2) `image` is `og-default.png` on all 19, not a case-specific image. Minor: `author` is an `@id`-only reference (Google resolves it, but an inline `name` and `url` is more robust), and the visible date is not wrapped in `<time datetime>`. |
| CollectionPage / AboutPage / WebPage / ContactPage | Partial | **Partial** | AboutPage now has `mainEntity` → `#practice` (good). Still: `ContactPage` has only `name` (no `url`). `WebPage.about` on industry pages is a plain string ("Pharmaceuticals"). *To close:* add `url` to ContactPage, and make `about` a `Thing` (or `MedicalBusiness`/`DefinedTerm`) with a Wikipedia `sameAs`. |

### Content quality / E-E-A-T

| Criterion | Was | Now | Evidence |
|---|---|---|---|
| People-first, specific content | Pass | **Pass** | Industry overviews and FAQs restate concrete service facts (control groups set at the brief, work inside the client's platforms, MLR review stays with the client). |
| Claims sourced | Pass | **Pass** | Unsourced claims were removed, not flagged (dedup sprint). Indegene ratings carry a plain-text source on `/about/` and `/trust/`, and each case links its indegene.com source. |
| Experience: named people | Fail | **N/A (owner decision 2)** | No people profiles or authors. Article author is the practice (Organization), which is a valid E-E-A-T signal for organisational content. |
| Trust: verified figures | Partial (gated) | **Pass** | The production build reports **0 placeholders and 0 verification flags**. The gate that blocked launch passes. |
| Dates / freshness | Fail | **Pass** | Visible "Published" date on every case, plus `datePublished`/`dateModified`, `article:*` meta and sitemap `lastmod` (see the Article caveats). "Program years" is shown only where the source names a year. |
| Spam policies | Pass | **Pass** | No hidden text. The industry FAQs are open, not hidden. No doorways, cloaking or scaled boilerplate: each industry page is distinct and states honestly when no case of its own is published. |

### Brand consistency and cannibalization

| Criterion | Was | Now | Evidence |
|---|---|---|---|
| Endorsement consistency | Pass | **Pass** | "A practice of Indegene" in the footer, `og:site_name` and `og:image:alt`. The home body has the entity sentence. |
| OCO → parent links | Pass | **Pass** | Within the owner cap: 2 links on most pages (indegene.com home and privacy policy), plus the source case on case pages. |
| Parent → OCO links | Fail | **N/A (owner decision 1)** | Checked anyway: www.indegene.com `/` still has 0 `oco.` references. |
| Cannibalization | Partial | **Partial** | Unchanged in substance. The OCO titles are execution-specific ("HCP campaign build, QA and release operations", "Pharma AI search visibility and monitoring"), but the H1s are still the bare head terms "Campaign Operations" and "AI Search Optimization", the same terms as the indegene.com solution pages. The FAQ questions no longer duplicate the parent's (checked against the parent's AI search page). *To close (no Indegene input needed):* make the H1s execution-specific (for example "Campaign build, QA and release operations"; "AI search monitoring and operations"), and open each intro with the execution scope. |

### AI answer engines (GEO)

| Criterion | Was | Now | Evidence |
|---|---|---|---|
| Clear entity statement | Partial | **Pass** | One extractable sentence on home and one on `/about/`. |
| FAQ coverage | Partial | **Pass** | 13 FAQ pages, including the definitional "What is omnichannel campaign operations?" on `/what-we-do/`. None yet on `/how-we-work/` or `/rfp/` (nice to have). |
| Citations to indegene.com | Pass | **Pass** | Case source links and sourced ratings. |
| Machine-readable entity graph | Partial | **Pass** | A connected graph: Indegene (`@id`, sameAs) → department `#practice` → WebSite, Service×8, Article×19, AboutPage, with 0 dangling references. The logo dimensions are wrong (see Organization). |
| Crawler access | Pass | **Pass** | Open robots.txt and fully server-rendered HTML. `llms.txt` returns 404 (optional). |

### Core Web Vitals impact (lab, local, very noisy)

| Metric | Was | Now | Measured (this run) |
|---|---|---|---|
| CLS | Pass | **Pass** | 0.000 on all 5 pages. |
| LCP (throttled mobile) | Partial | **Partial** | 3.2–7.9 s. The LCP element is still `P.lead` or `H1` and **FCP = LCP on every page**, so render-blocking CSS still decides LCP. Production HTML links one stylesheet (`site.<hash>.css`, 127.5 KB raw) and has **no inline `<style>`**, so the sprint 4 plan item "critical CSS inline" does not show in this build. The machine was saturated, so defer to 01-performance for the figure. *To close:* inline above-the-fold CSS and load the rest without blocking. |
| Long-task total (TBT proxy) | Partial | **Partial** | 92–2,125 ms (home is highest). Noisy. |

## 2. Overall score

**80 → 91 / 100 (+11).** Verdict: technical SEO was already strong. The E-E-A-T and entity gaps that were within scope are now closed: real dates, a connected entity graph, industry depth, a passing content gate and an entity sentence on home. What is left is polish: wrong logo metadata, one shared OG image, document-level dates, parameterised CTA URLs, H1-level overlap with indegene.com, and render-blocking CSS.

Tally of scored criteria (N/A excluded):

| | Pass | Partial | Fail |
|---|---|---|---|
| 13 Oct (47 criteria) | 26 | 18 | 3 |
| 15 Oct (45 criteria; 2 now N/A) | 37 | 8 | 0 |

Delta by area: crawl +2 Pass (retired URLs, 404), on-page +3 (contextual links, entity, thin pages), structured data +1 (Article), E-E-A-T +2 (trust, dates) with 1 Fail moved to N/A, GEO +3 (entity statement, FAQ coverage, graph), brand 1 Fail moved to N/A. The parameterised-URL criterion got worse (72 → 93) but stays Partial.

## 3. Prioritized gaps (remaining)

No P0s. The launch gate passes.

| # | Pri | Gap | Fix | Effort |
|---|---|---|---|---|
| 1 | P1 | Organization logo metadata is wrong and the logo is below Google's minimum. The Indegene node has no logo. | `src/lib/seo.mjs` / `layout.mjs`: set the practice logo to `width:300,height:53`, and add a square ≥112×112 logo variant (for example the favicon mark at 512×512) as the `logo`. Add the parent's public logo URL as `logo` on the Indegene node, add the Instagram `sameAs` that indegene.com lists, and use `url: "https://www.indegene.com/"` (trailing slash) to match the parent. | S |
| 2 | P1 | Case dates are tracked per document: one edit will refresh `dateModified` and `lastmod` on all 19 cases | Track `updatedAt` per case (admin case save → per-slug timestamp, or a hash of each case's JSON compared at publish time) and use it in `pageDates()` for case pages. Keep `datePublished` per case as well. | M |
| 3 | P1 | Head-term overlap with indegene.com at H1 level | Make the H1s execution-specific on `/what-we-do/campaign-operations/` and `/what-we-do/ai-search-optimization/`, to match their titles. Record which host owns each umbrella term in the content guide. | S |
| 4 | P2 | 93 parameterised `/contact/?…` URLs in internal links | Use `data-topic`/`data-src` attributes plus JS, or `rel="nofollow"` on CTA, sticky and drawer links. | S |
| 5 | P2 | One OG image for all 41 pages; Article `image` is generic | Generate OG images per section, or per case at build time (headline plus the main metric), and reuse them as the Article `image`. | M |
| 6 | P2 | Render-blocking CSS still sets LCP (FCP = LCP) | Inline critical CSS. Confirm against 01-performance. | M |
| 7 | P2 | Review/preview host: `Disallow: /` hides noindex | HTTP auth, or allow crawling plus `X-Robots-Tag: noindex` on review hosts. | S |
| 8 | P2 | `ContactPage` has no `url`; `WebPage.about` is a plain string | Add `url`. Use `about: {"@type":"Thing","name":"Pharmaceutical industry","sameAs":"https://en.wikipedia.org/wiki/Pharmaceutical_industry"}` and similar for the other industries. | S |
| 9 | P2 | Article `author` is an `@id`-only reference; visible date not machine-readable | Inline `{"@type":"Organization","@id":…,"name":…,"url":…}` in Article author and publisher. Wrap the snapshot date in `<time datetime="2026-10-12">`. | S |
| 10 | P2 | Weak contextual inlinks to `/about/` (1) and two cases (2) | Link `/about/` from the home entity sentence or from `/how-we-work/`. Add the two cases to `matchedCases` or to the relevant offering proof blocks. | S |

## 4. Already best-in-class

- **SEO hygiene enforced by the build:** title and description limits, sentence-safe trimming, and failure on broken links, missing anchors, redirect chains and unbuilt redirect targets. Sitemap and robots are generated from page state, and the sitemap now carries content-derived `lastmod`, never the build date.
- **Entity graph:** a fully connected JSON-LD graph (137 `@id` references, 0 dangling), with the practice modelled as a department of Indegene and every page-level node attributed to it.
- **Date consistency:** for every case, the visible date, `article:*` meta, JSON-LD and sitemap `lastmod` agree.
- **FAQ markup matches the visible text exactly** on all 13 FAQ pages, including the open industry FAQs.
- **Clean on-page across 45 pages:** one H1, no heading skips, alt text on every image, no generic anchors, depth ≤2, unique titles and descriptions.
- **An honest production gate:** 0 placeholders and 0 verification flags. Unsourced claims were removed, not hidden.
- **Layered noindex:** `X-Robots-Tag` plus meta on admin and partner pages. Internal tools are not built and return 404 in production, and so does a direct `/404.html`.

## Artifacts

- `docs/reaudit-2026-10/scripts/seo-crawl.mjs` (the audit's crawler, unchanged), `seo-prod.json` (raw crawl), `seo-ld-check.mjs` (structured-data, sitemap and link checks), `seo-cwv.mjs` (the audit's CWV script on the re-audit port).
- Cleanup: `.out-reaudit-seo/`, its `.private/` folder and the throwaway `DATA_DIR` were deleted, and the :4291 server was stopped. The live :4173 server kept running. `git status` shows only `docs/reaudit-2026-10/`.
