# Strategy + SEO sign-off review: repositioning

**Reviewer:** Product strategy director / SEO lead. **Date:** 8 Oct 2026. **Build reviewed:** `dist/` (review build) served at http://127.0.0.1:4173.
**Governing brief:** `00-client-decisions.md`, `03-architecture.md`, `04-copy-deck.md`.

## Verdict

**Ship-ready on IA and on-page SEO hygiene, with conditions on positioning and proof.** The 8-offering / 4-group model is fully implemented: the mega menu, drawer, footer, `/what-we-do/`, `/rfp/`, the case filter, JSON-LD and the sitemap all agree. The redirects are clean, and there are no broken links and no links to retired URLs. The client decisions are applied everywhere: content is supporting, media is owned in full, liaisons are client-facing, and AI Search Optimization is modest and delivered with the GEO specialists. The remaining risks are commercial:

1. The **homepage** still doesn't pass the 10-second test for the full scope.
2. Most offering pages **never say "pharma" or "life sciences" in body copy**, and three titles **compete head-on with indegene.com** for the head term.
3. The most visible proof slots depend on cases that still carry the **virtual-rep (V) verify flag**.

| | P0 | P1 | P2 |
|---|---|---|---|
| Count | 1 | 9 | 12 |

---

## What was verified (passes)

| Check | Result |
|---|---|
| Redirects: all 42 sources in `dist/_redirects` were requested with curl | Every one returns **one 301** to a target that returns **200**. The 5 retired service URLs land on the right offering or anchor: `#content-review`, `#measurement`, `#field`. The no-slash variants also 301 in one hop |
| Redirect anchors exist | `#content-review`, `#measurement`, `#field`, `/how-we-work/#team #models #governance #workflow #stage-01…09`, `/eventops/#congress`, `/about/#people` and `/trust/#ai` are all present |
| Internal links (full crawl of `dist/`) | 0 broken, 0 links to a redirect source, 0 bad in-page anchors |
| Orphans | None among indexable pages. Every offering has 44 inbound links (menu + footer). Weakest case: specialty-diagnostic (2 inbound), which is intended (D4) |
| Retired dirs | No `/what-we-do/{audience-journey-strategy,measurement-analytics,content-mlr-operations,field-virtual-engagement,platform-integration-automation}/` in `dist/` |
| Sitemap | 38 URLs: the 8 offerings and `/what-we-do/` are in; retired URLs are out; insights (all drafts) are out; noindex utility pages are out |
| Retired terms | No visible "virtual rep / MSL / Tandem / Content & MLR / Field & Virtual / Measurement & Analytics / Platform Integration" outside verify tooltips. The "MLR review operations" mention on /trust/ correctly attributes it to Indegene's Content team |
| Titles | All ≤ 59 characters including " \| Indegene", all unique |
| Descriptions | All ≤ 155 characters, unique, whole sentences |
| H1s | Exactly one per page and unique |
| Canonicals | Present and self-referencing on every indexable page; absent on noindex pages (correct) |
| JSON-LD | Parses on all pages. Offerings and EventOps: Organization + WebSite + BreadcrumbList + Service + FAQPage. `/what-we-do/`: CollectionPage with ItemList (8). Cases: Article. FAQ JSON-LD matches the visible Q&A |
| Case filter | 7 service values = the 7 offerings that have cases (AISO correctly absent). Legacy `?service=` values are aliased in `src/assets/js/filter.js` |
| `/what-we-do/` 10-second test | **Pass.** The intro line, 4 numbered group chips, the open panel and a one-line list of all 8 are above or near the fold |
| People model | `/how-we-work/#team` has the 3 roles with the client-facing definitions. Every offering has a "Who runs it" line naming liaisons, engagement managers or orchestrators as the architecture specifies (§1.4) |

---

## P0: blocks launch

### P0-1 · Production build not verified (robots/noindex)
- **Where:** all pages; `src/build.mjs` lines 310–315; `src/templates/layout.mjs:57`
- **Finding:** The served build is the review build. Every page is `noindex, nofollow` and `robots.txt` has `Disallow: /`. This is correct for review, but nothing in this review proves that `--production` passes. That build fails while verify flags remain, and dozens remain: publicity approvals, V flags, AISO/Agentforce/NEXT confirmations.
- **Fix:** Before go-live, run `node src/build.mjs --production` in CI and confirm:
  - `robots.txt` = `Allow` + `Sitemap:`
  - `index, follow` on the 38 sitemap URLs
  - `_redirects` is deployed to the host. Check the host keeps the `#fragment` (R7).

  Release gate: owner sign-off on the open verify flags, or remove the flagged items. This one is binary.

---

## P1: fix before launch

### P1-1 · Homepage does not sell the full scope in 10 seconds
- **URL:** `/` · **File:** `content/` home hero lead (copy deck §home, row "Hero lead"); `src/templates/pages-home.mjs` section order
- **Finding:** The H1 "Every campaign, every event, run well." is owner-approved and kept. The lead names only campaigns, events and media. Strategy & orchestration, marketing ops, lifecycle, AI search and the people model are invisible until section 3. Section 2 (What's changing, 4 accordion items) sits between the hero and the offer component. Visible copy never says "end to end" or "complete".
- **Fix (pick both if the owner allows):**
  1. Replace the hero lead with this text (21 words): **"We plan, run and measure omnichannel campaigns, events and media for life sciences brands, with one accountable team on your platforms."**
  2. Move the **What we do** section (offer component) above **What's changing**. If the owner won't reorder, add a single proof-of-scope line under the hero CTAs: "Strategy and orchestration · Activation · Campaign and event operations · Media planning and buying · Marketing operations · Lifecycle growth · AI search", with each item linked.
- **Also:** in "How it runs", change the link text "Who runs your program" to **"Your engagement manager, orchestrators and liaisons"**. The people model is a differentiator, and it is currently only a link label.

### P1-2 · Offering pages never say "pharma" / "life sciences" in body copy
- **URLs:** all 7 `/what-we-do/*/` offerings (body counts of "pharma" / "life sciences": 0; Activation has 2, but only through "pharmacovigilance")
- **Finding:** The titles carry "pharma", but the H1s are bare offering names and the hero, problem, deliverable and FAQ copy never uses the category term. This weakens relevance for every target query and gives AI answer engines nothing to anchor the category on.
- **Fix:** Add the term once, in the hero promise line (`oneLiner` / promise in `content/services.json`):

| Offering | Exact promise line |
|---|---|
| Campaign Operations | "We brief, build, check and release HCP and patient campaigns for pharma and biotech brands inside your platforms, with the same quality gates on each release." |
| Strategy & Orchestration | "We set the omnichannel plan for your pharma brand: which HCPs matter, what each should hear next and through which channel, measured against a control group set before anything is built." |
| Omnichannel Activation | "We take your pharma brand's omnichannel plan live across owned channels, change the sequence as HCPs respond and keep your field team in step." |
| Media Planning & Operations | "We plan, buy, traffic and optimize HCP media for pharma and biotech brands, and patient media where the brand runs it, in full or alongside your media agency." |
| Marketing Operations | "We run HCP marketing operations for life sciences brands: the platforms, data and workflows behind your campaigns, inside the systems you license." |
| Lifecycle Optimization | "Lifecycle management for mature pharma brands: we keep them growing, including in the years before loss of exclusivity (LOE), with precise targeting, coordinated digital coverage and results measured against control." |
| AI Search Optimization | "With Indegene's AI search (generative engine optimization, GEO) specialists, we check how AI assistants answer questions about your pharma brand and improve the approved content they draw on." |

### P1-3 · Head-term cannibalization with indegene.com (3 pages)
- **Finding:** The parent owns the category pages `/solutions/campaign-operations-pharma`, `/solutions/ai-search-optimization-pharma` and `/solutions/lifecycle-optimization-pharma`. Our titles target the same head terms on a sister host, so Google will rotate between the two. The practice should own the **operational long-tail** and send head-term authority up to the parent. The "Indegene's view" links already do half of this.
- **Fix: exact `seo.title` / `seo.description` in `content/services.json`:**

| URL | New title (with suffix) | New description |
|---|---|---|
| `/what-we-do/campaign-operations/` | **HCP campaign build, QA and release operations \| Indegene** (56) | **We build, QA and release HCP and patient campaigns for pharma brands inside your platforms, with the same release gates and service levels every time.** (150) |
| `/what-we-do/ai-search-optimization/` | **Pharma AI search visibility and monitoring \| Indegene** (53) | **With Indegene’s AI search (GEO) specialists, we baseline how AI assistants answer HCP and patient questions and improve the approved content behind them.** (153) |
| `/what-we-do/lifecycle-optimization/` | **Mature and pre-LOE brand growth for pharma \| Indegene** (53) | **Lifecycle management for mature and pre-LOE pharma brands: reactivate lapsed writers, reach whitespace HCPs and measure results against a control group.** (152) |

  Keep the H1s ("Campaign Operations", "AI Search Optimization", "Lifecycle Optimization") so the names match the parent menu. Ask the parent for the reverse links in §Parent below.

### P1-4 · Keyword fit: strategy and marketing ops titles miss the target phrase
| URL | Target query | Current | New title | New description |
|---|---|---|---|---|
| `/what-we-do/omnichannel-strategy-orchestration/` | omnichannel orchestration pharma | "HCP omnichannel strategy and orchestration" | **Pharma omnichannel strategy and orchestration \| Indegene** (56) | **Pharma omnichannel orchestration: HCP segments, whitespace, journeys, channel mix and next best action, with a control group set before anything is built.** (154) |
| `/what-we-do/marketing-operations/` | HCP marketing operations | "Pharma marketing operations and CRM integration" | keep title | **HCP marketing operations for pharma: CRM and marketing automation integration, consent-aware data, intake, workflow and SLA reporting on your platforms.** (152) |
| `/what-we-do/media-planning-operations/` | pharma media planning | "Pharma media planning, buying and operations" ✔ | keep | **We plan, buy, traffic and optimize programmatic, EHR, search, social and endemic HCP media for pharma brands, in full or alongside your media agency.** (149) |

### P1-5 · AI Search Optimization never uses the category's search terms
- **URL:** `/what-we-do/ai-search-optimization/`
- **Finding:** "Generative engine optimization" and "GEO" do not appear anywhere on the page. Buyers and the parent use those terms; the copy only says "AI search specialists". This is safe to name because client decision 5 itself calls them "AI search (GEO) specialists".
- **Fix:** Use the promise line in P1-2. Add the FAQ **"Is this the same as generative engine optimization (GEO)?" → "Yes. GEO is the method Indegene's AI search specialists lead. We connect it to your omnichannel plan and your review process. We don't promise placement in AI answers."** This also adds to the FAQPage JSON-LD. Keep the guardrails: no figures, no "Share of Algorithm", no LLMO.

### P1-6 · The most visible proof slots depend on V-flagged cases
- **Finding:** The cases with the virtual-rep (V) verify flag fill the most visible proof slots:
  - Homepage featured proof: multiple-sclerosis
  - Brand-lead "program to look at" on `/who-we-serve/`: type-2-diabetes
  - Procurement "program to look at": pain-relief
  - 2 of 3 `/what-we-do/` proof tiles: pain-relief, oncology-dormant
  - Lifecycle featured: oncology-dormant

  If the generalized wording isn't approved, the production gate (P0-1) blanks the home page, `/what-we-do/` and the buyer journeys at once.
- **Fix:** Pre-wire non-V fallbacks, all already published with no V flag (`featuredCases.home`, `company.json buyerRoles`, `WWD_PROOF`):

| Slot | Fallback |
|---|---|
| Home featured | urology-whitespace-primary-care (1.9x ROI, 3,767 new writers) |
| Brand lead | ppi-mature-brand-revitalization |
| Procurement | eu-channel-mix-optimization (20% lower spend, 10% higher sales) |
| `/what-we-do/` proof | urology, eu-channel-mix, restless-legs |
| Lifecycle featured | restless-legs-syndrome-mature-brand |

  Swap them in if V approval isn't in hand by the release date.

### P1-7 · Buyer journeys: the omnichannel lead and the marketing ops lead are merged, and media and AI search have no entry
- **URL:** `/who-we-serve/` (By role) · **File:** `content/company.json` → `buyerRoles`
- **Finding:** The brief names four buyers. The site has three relevant tiles plus Medical affairs. "Omnichannel and marketing operations leads" serves two different buyers. Media Planning & Operations and AI Search Optimization appear in **no** role's "Start with", so the brand lead, who usually controls media, is never sent to media.
- **Fix:**
  - **Brand and commercial leaders:** Strategy & Orchestration, Media Planning & Operations, Lifecycle Optimization, AI Search Optimization.
  - **Split** the operations tile into:
    - **"Omnichannel leads"**: "One plan across field, digital and media, run day to day by an omnichannel orchestrator." Start with Strategy & Orchestration, Omnichannel Activation, EventOps. Program: urology-whitespace-primary-care.
    - **"Marketing operations leads"**: "Platforms, intake and release run to service levels, with a liaison as your single point of contact." Start with Marketing Operations, Campaign Operations, Media Planning & Operations. Program: dlbcl-launch-360-customer-view.
  - Remove the Medical affairs tile (architecture D7). The Medical Affairs link already sits in the footer's Indegene column.

### P1-8 · Media Planning & Operations has no proof on the page, but the case filter claims 7 cases
- **URL:** `/what-we-do/media-planning-operations/` and `/case-studies/?service=media-planning-operations`
- **Finding:** The page has no proof block (correct, per §4.2). But the case filter returns 7 programs tagged Media. Architecture §4.1 says these tags are *not* evidence that the practice planned or bought the media. The two surfaces contradict each other, and a procurement evaluator will notice.
- **Fix (cheapest, no fabrication):**
  - On the media page, above the FAQ, add a context strip **"Programs where paid media ran"** with the line: **"Paid media ran alongside owned channels in these programs. Media-specific results will be published as they are approved."** Link it to `/case-studies/?service=media-planning-operations`.
  - Owner action: confirm whether the BioPharm or launch media work counts as the practice's own. That is the only route to a featured media case.

### P1-9 · Offering pages are over the 800-word hard cap in review rendering
- **URLs:** campaign-operations (968 words), strategy-orchestration (965), activation (917), marketing-operations (943)
- **Finding:** Part of each count is verify-flag text that won't ship. Re-measure on the `--production --allow-placeholders` build. If a page is still over 800, cut the "How it runs" drawing captions, which repeat the step list.
- **Fix:** Add the existing QA rule "≤ 800 words per `/what-we-do/*`" to the production build so it fails on breach.

---

## P2: improve after launch or with spare capacity

| # | URL / file | Finding | Fix |
|---|---|---|---|
| P2-1 | `/what-we-do/` group anchors | The architecture specifies `#operations #strategy-activation #marketing-media #growth`, but the build uses `#wwd-operations` etc. JS opens panels by hash, so these work. Nothing links to the spec anchors today | Pick one set. Document `#wwd-*` as the campaign deep-link format, or add aliases. Use them in the mega-menu "I want to" links |
| P2-2 | Offering pages → `/case-studies/` | "Browse all case studies" drops the visitor on the unfiltered index | Link to `/case-studies/?service={slug}` (already supported by `filter.js`) |
| P2-3 | `/what-we-do/` H1 "What we do" | A generic H1 on the most important hub page | H1 **"Campaign, media and marketing operations"**. Keep "What we do" as the nav label and breadcrumb |
| P2-4 | Footer, Indegene column (`layout.mjs footer()`) | Lifecycle Optimization (the parent page) is linked only from one page. Launch Excellence is never linked, but the parent's Launch Excellence page sells "media planning, buying… end-to-end" (research line 582), which is the closest overlap with our media offer | Add **Lifecycle Optimization** and **Launch Excellence** to the footer. On `/who-we-serve/emerging-biotech/` add "Part of Indegene Launch Excellence" → `/solutions/pharma-launch-excellence` (R2) |
| P2-5 | JSON-LD Organization (`layout.mjs`) | `@id` `oco.indegene.com/#org` describes Indegene with `url` www.indegene.com; there is no `sameAs` or `logo`. The practice is nested as `department` | Use `@id: https://www.indegene.com/#organization`, add `logo` and `sameAs` (LinkedIn, Wikipedia/Wikidata if they exist), and keep the practice as `department`. Ask the parent to emit the same `@id` so the entities merge |
| P2-6 | JSON-LD Service | `serviceType` repeats the name; no `areaServed`, no `category` | Set `serviceType` to the search phrase (e.g. "Pharmaceutical media planning and buying") and add `areaServed: "Worldwide"` (or the regions confirmed on About) |
| P2-7 | JSON-LD Article (cases, insights) | No `datePublished` or `image`, so Google Article rich results won't trigger | Add `image` (the hero media) and `datePublished` once real dates exist. The sitemap already avoids fake lastmod |
| P2-8 | FAQPage | Valid, but Google shows FAQ rich results only for authoritative gov/health sites since 2023 | Keep it for AI answer engines (it helps AISO credibility). Don't promise SERP features internally |
| P2-9 | `/insights/` | All 3 posts are drafts (noindex, excluded from the sitemap). The nav still links to the index (44 inbound links to a noindex page) | Publish the 3 verified posts, or hide "Insights" from the utility nav until at least one is live |
| P2-10 | `/rfp/` evaluator checklist | No row for the delivery team, the people model procurement asks about | Add the row "Delivery team and roles → How we work: Who runs your program (`/how-we-work/#team`) · Available" |
| P2-11 | `/what-we-do/measurement-analytics/index.html` | 2-hop chain (index.html → slash → offering). Local server only, harmless | Check on the production host. Add `/what-we-do/*/index.html` normalisation if the host doesn't do it |
| P2-12 | Offering H1s | Bare names (e.g. "Media Planning & Operations") | Acceptable for name parity with the parent. Once P1-2 lands, the hero lines carry the category term. No change needed unless rankings lag |

---

## Relationship with indegene.com

**What the practice site does today (correct):**

| Parent page | Linked from |
|---|---|
| Campaign Operations | "Indegene's view" on our Campaign Operations page |
| AI Search Optimization | "Indegene's view" on our AISO page; group 04 context card |
| Lifecycle Optimization | "Indegene's view" on our Lifecycle Optimization page |
| AI Content Operations | `#content-review` and the group 01 context card |
| Medical Affairs | Footer and the medical affairs tile |
| Cortex | Footer and `/ai/` |

None of our pages reuse parent statistics, "Tandem", "Second Growth Curve" or LLMO, so there is no copy duplication.

**Cannibalization:** handled by P1-3 (long-tail titles) plus P1-2 (category term once in body). The parent keeps the head terms "campaign operations pharma", "AI search optimization pharma" and "lifecycle optimization pharma". The practice takes "HCP campaign build/QA/release", "pre-LOE / mature brand", "AI search visibility and monitoring", "omnichannel orchestration", "pharma media planning/buying" and "HCP marketing operations".

**Cross-links the parent should add (request to the indegene.com web team):**

| Parent page | Add link | Anchor text |
|---|---|---|
| `/solutions/campaign-operations-pharma` | `oco.indegene.com/what-we-do/campaign-operations/` and `/what-we-do/marketing-operations/` | "How our campaign operations practice runs build, QA and release" / "Marketing operations and platform integration" |
| `/solutions/campaign-operations-pharma` (Omnichannel Orchestration block) | `/what-we-do/omnichannel-strategy-orchestration/` | "Omnichannel strategy and orchestration" |
| `/solutions/lifecycle-optimization-pharma` | `/what-we-do/lifecycle-optimization/` and `/case-studies/oncology-dormant-writer-reactivation/` | "Lifecycle programs in practice" |
| `/solutions/ai-search-optimization-pharma` | `/what-we-do/ai-search-optimization/` | "Connected to your omnichannel plan" |
| `/solutions/pharma-launch-excellence` ("Media and AOR Services") | `/what-we-do/media-planning-operations/` and `/who-we-serve/emerging-biotech/` | "HCP media planning, buying and operations" |
| `/solutions/ai-content-operations` | `/what-we-do/campaign-operations/#content-review` | "Adapting and releasing approved content" |
| What We Offer → Launch & Commercialization menu, or footer | `oco.indegene.com/` | "Omnichannel Campaign Operations, a practice of Indegene" |
| Original case pages / PDFs (15 legacy URLs) | the matching `/case-studies/{slug}/` | "Full program detail" (or 301 if the parent retires them) |

---

## Gaps that weaken the story, and the cheapest honest way to close each

| Gap | Effect | Cheapest close (no fabrication) | Owner |
|---|---|---|---|
| No media-specific result (P1-8) | Media is "owned in full" but has no proof | Context strip with the filtered link now. Confirm whether the BioPharm or launch media work is the practice's | Practice lead |
| Stage 06 (build/QA/release) has no case; SLA, intake and ops-hub deliverables are verify-flagged | The namesake offering is proven only by outcome cases, not by operating metrics | Confirm whether the practice delivered indegene.com cases C1–C5 (98% SLA, 99% deliverability). If yes, link them as "Delivered by this practice" | Practice lead |
| AISO has no proof (by design) | Lean page, low conversion | Publish a **sample baseline outline** (what the report contains: question set, appearance, accuracy, citations). It's a deliverable description, not a result. Add the GEO FAQ (P1-5) | AISO specialists |
| No dedicated EventOps case | Brand-name offering, borrowed proof | Ask for one event program with attendance-to-follow-up figures. Meanwhile keep pain-relief and MBC | EventOps lead |
| People model has no faces; "About: our people" is "Being prepared" on /rfp/ | Liaisons, engagement managers and orchestrators are the differentiator but stay abstract | Name the practice lead and 1–2 engagement managers with photos and LinkedIn once approved. Until then, add to `#team` the one-line team composition already approved in architecture §1.4 | Practice lead + HR/legal |
| No live insights | No thought-leadership surface for any offering; AI answer engines have little to cite | Publish the 3 existing drafts after verification. Next: one piece each for media and lifecycle, built from the existing case data | Marketing |
| V-flag cases (P1-6) | Proof slots could blank at launch | Fallback mapping in P1-6 | Compliance |

---

## Owner checklist (in order)

1. Settle the verify flags, or approve the P1-6 fallbacks, then run a green `--production` build (P0-1).
2. Approve the homepage lead and section order (P1-1).
3. Apply the title and description table (P1-3, P1-4) and the promise lines (P1-2).
4. Split the buyer-role tiles (P1-7) and add the media context strip (P1-8).
5. Send the parent cross-link request (table above).
