# Sprint 4: content, SEO and positioning

Date: 14 Oct 2026. Squad: content, SEO and product marketing.
Authority: PLAN-TO-95.md §3 Sprint 4 and §5 owner decisions (no Indegene inputs, no people or documents, nothing invented).
Evidence: 04-seo.md §3 gaps 3, 4, 7, 9–15; 06-ux-content.md P1-6, P1-7, P2-2, P2-3; 08-product-gtm.md §3 and top 10.

Nothing was committed. The live server on :4173 was not touched. All builds went to isolated folders (`.out-s4c`, `.out-s4c-prod`).

## Result

| Item | Before | After |
|---|---|---|
| Organization entity | `@id` `${baseUrl}/#org`, no logo, no sameAs | `@id` `https://www.indegene.com/#organization` (mergeable with the parent), `sameAs` LinkedIn and YouTube (Indegene's own profiles, 01-parent-facts §E2). The practice is its `department` with `@id` `https://oco.indegene.com/#practice`, logo, description and `parentOrganization`. WebSite, Service, Article and AboutPage point at `#practice`. `legalName` left out: "Indegene Limited" is not stated in content/ |
| Case Article markup | no dates, no author, no image | `datePublished` and `dateModified` from the admin publish timestamps, `author` and `publisher` = the practice, `image` (case image or the OG image); `article:published_time` and `article:modified_time` meta. "Published" shown in each case's snapshot |
| Sitemap `<lastmod>` | none | `page.lastmod` set on every indexable page object by `layout()`; the one-line call for `build.mjs` is a handoff (below) |
| Industry pages (visible words, main) | 205–367 | Pharma 608, biotech 597, medtech 576, animal health 537 (QA-measured; QA asserts 500+): overview, 3–4 industry FAQs shown open and marked up as FAQPage, 3 matched case studies each |
| Links back to industries | 1 contextual inlink each | every offering page and /eventops/ ("Industries we run this for"), every case page ("Industries" in the snapshot aside) |
| Readability, FK grade (audit method: leaf p/li/dd prose in `<main>`) | About 9.8–12.4, Trust 12.0–12.3, AI 9.6–11.0, cases up to 11.8 | About 9.6, Trust 8.6, AI 9.7, every case ≤ 9.8 (all 19), library 9.7 |
| Abbreviations | HCP never expanded | HCP(s), NBRx, TRx, NPI and LOE spelled out on first use in each page's running text (`src/lib/seo.mjs` `expandAbbreviations`, run by `layout()` on `<main>`) |
| Terminology | "white space" ×3, "Talk to the team" ×2 | one form each ("whitespace", "Talk to our team"); QA lint fails on banned variants |
| Differentiators | `whyOco` generic and never rendered | four proof-backed differentiators on the home page, each linking to the case that proves it |
| Retired case URLs | 2 pointed at hub pages (soft-404 risk) | each goes to the closest live case, in one hop |
| Procurement path | RFP and Trust only under "Who we serve" | also in the "What we do" mega-menu footer ("Evaluating us"): two clicks from any page; drawer already lists both |
| Case and Trust first-screen CTA | none in the hero | case hero "Discuss a similar challenge" (CTA bottom at 511 px, 1366×768); Trust hero "Ask a security or compliance question" (482 px) |
| Indegene public ratings | missing | Everest Group Life Sciences Sales and Marketing Operations PEAK Matrix 2023 Leader, Cybervadis Platinum 2025, EcoVadis Silver 2025, plain text on /about/ and /trust/ with a plain-text source, no link |

## What changed

### 1. Structured data and dates (`src/lib/seo.mjs`, new; `src/templates/layout.mjs`)

- `organizationLd(site)` and `entityIds(site)`: the entity is built only from site.json facts (name, parentSite, practiceName, logo, positioning, `sameAs`). `legalName` is emitted only if `site.legalName` exists; it does not, because content/ never states "Indegene Limited".
- `contentDates()` reads the admin database read-only. `modified` = the document's `published_at`; `published` = the first `content.import` audit row (12 Oct 2026), or `published_at` if older. With `CONTENT_SOURCE=files` or no database it uses the file time of content/<key>.json, else the build time. In the admin publish pipeline (`CONTENT_DIR`), a document whose exported draft differs from the published copy gets the build time, because it is being published now.
- `pageDates(page)` maps each page type to the documents that carry its main content (header, footer and menus are not content changes). `layout()` sets `page.lastmod` and adds the dates to any Article node on the page.
- BreadcrumbList and FAQPage unchanged in form; FAQPage now also on /what-we-do/ and the four industry pages. QA asserts at most one FAQPage per page and a question and answer in every entry.
- `/404.html` direct request: already returns 404 in `server/server.mjs` (line 467, "served with a 404 status, also when requested directly"). Not true for the nginx config: see handoffs.
- Per-section OG images: skipped (optional, and heavy).

### 2. Industry pages (`content/industries.json`, `src/templates/pages-org.mjs`)

Each industry now has `overview` (three short paragraphs), `matchedCases` (three slugs) and `faqs`. Every sentence restates what the site already says about its services (control groups set at the brief, work inside your platforms, MLR review stays with the client, EventOps formats) or a figure already in a case. Honesty notes:

| Industry | Matched cases | Note on the page |
|---|---|---|
| Pharmaceuticals | cardiovascular digital-first, whitespace NPP respiratory, pain-relief portfolio | all are pharma programs; "See all 19 relevant case studies" kept |
| Emerging biotech | MS launch, pediatric rare disease, launch-ready marketing operations | existing note: these ran for pharma clients in comparable launch conditions |
| Medtech & diagnostics | integrated HCP event framework, HCP consents via paid social, pediatric rare disease awareness | "We have not yet published a medtech or diagnostics program"; heading "Comparable programs from other industries" |
| Animal health | integrated HCP event framework, campaign operations hub, segment-led HCP journeys | "No animal health program is published yet" (the `noProof` flag was replaced by these matched cases and that note) |

The /who-we-serve/ cards still say "No published case study yet" for medtech and animal health (their own-industry count is 0). Industry FAQs render open (`<details open>`), so they are shown, not hidden in an accordion.

Back-links: offering pages and /eventops/ list the industries whose `services` include them (`industryRow` in pages-services.mjs). Case pages list the industries that match them (same industry, a matched case, or the biotech launch-stage filter).

### 3. Readability and terminology

Plain-language pass on the case studies above grade 10 (38 fields in 16 cases: context, challenge, approach, some results and 7 summaries). Same facts, figures, IP names and source labels; shorter sentences and plain verbs ("Brought data from separate systems into…" for "Unified data from siloed systems…"). Trust facts and intros rewritten the same way; the certification sentence (`certLine`, used on /trust/, /rfp/ and /how-we-work/) split into three short sentences with the same claims. About hero lede and the office list split into short sentences.

Measured with the audit's method (scratch script modelled on `docs/audit-2026-10/scripts/ux-public.mjs`, leaf p/li/dd/blockquote in `<main>`), review build `.out-s4c`:

| Page | Grade before | Grade after |
|---|---|---|
| /about/ | 9.8 (audit 12.4) | 9.6 |
| /trust/ | 12.0 (audit 12.3) | 8.6 |
| /ai/ | 9.6 (audit 11.0) | 9.7 (includes the new expansions) |
| EU channel mix | 11.8 | ≤ 9.3 |
| Oncology co-commercialized launch | 11.3 | ≤ 9.4 |
| Cardiovascular digital-first | 10.9 | ≤ 9.1 |
| Launch-ready marketing ops | 10.9 | ≤ 9.2 |
| Mid-year vendor transition | 10.8 | < 9 |
| PPI mature brand | 10.7 | < 9 |
| Integrated HCP event framework | 10.4 | < 9 |
| Highest page after the pass | 11.8 | 9.8 (type 2 diabetes) |

Terminology lint: `TERMINOLOGY` in `src/lib/seo.mjs` (whitespace, Talk to our team, healthcare professional, Trust Center); tests/qa.mjs fails on any banned variant in visible copy. "white space" became "whitespace" in the respiratory NPP case (the URL slug `white-space-npp-mature-respiratory` is an address and stays). "Talk to the team behind…" on case pages and the outcomes page became "Talk to our team about…".

### 4. Positioning (no new claims)

- **Hero:** the statement "Every campaign, every event, run well." is unchanged. Lead: "For life sciences brands, we plan, run and measure omnichannel campaigns, events and media, with results measured in prescriptions and ROI." ("Measured in prescriptions and ROI" was already a credentials point.)
- **Entity sentence** under "One team runs the whole operation.": "Omnichannel Campaign Operations is Indegene's practice for planning, running and measuring the campaigns, events and media behind life sciences brands, inside the platforms they already use."
- **Differentiators** (`credentials.whyOco`, rendered on home as "Why teams choose us"), each with its proof figure linking to the case:

| Differentiator | Proof shown (from the case) | Case |
|---|---|---|
| Measured against a control group | 3,335 incremental scripts (NBRx), measured against a holdout control | white-space-npp-mature-respiratory |
| Growth outside the field target list | More than 101,160 new writers activated and $23M incremental revenue in 10 months | type-2-diabetes-nbrx-whitespace |
| Run inside your platforms | 25% increase in MAP utilization after a mid-year vendor transition | mid-year-vendor-transition |
| One accountable team | 25+ markets supported from one operations hub | campaign-operations-hub-european-markets |

- **Definitional FAQ** on /what-we-do/ ("What is omnichannel campaign operations?" plus two existing answers), marked up as FAQPage.
- **Program years and Published:** the snapshot shows "Program years" only where the case's own period names a year (segment-led journeys 2021–2022, HCP consents 2023); "Not stated" periods never get one. "Published" is the date the case entered the admin.
- **First-screen CTAs:** case hero and Trust hero (above). The Trust CTA does not offer documents (QA keeps checking that no document request exists).

### 5. Navigation

"What we do" mega-menu footer: a second group, "Evaluating us: Planning an RFP? · Trust Center", wrapped as one unit so it never splits from its label (checked at 1366×768). The top bar is unchanged (five items and the CTA). The mobile drawer already lists both under its utility links. RFP and Trust stay in the "Who we serve" panel too.

### 6. Indegene public ratings

`credentials.ratings` holds the three ratings, worded from docs/parent-audit/01-parent-facts.md §E1 (indegene.com/about/recognition). They render as plain text (`ratingsBlock` in pages-evaluate.mjs) on /trust/ ("Source: indegene.com") and /about/ ("Source: Indegene's recognition page.": /about/ already has one "Source: indegene.com" line and QA allows one per page). No link was added; indegene.com link counts are unchanged.

### 7. Retired case URLs (`content/redirects.json`)

| Retired | Before | Now |
|---|---|---|
| /case-studies/ophthalmology-co-promotion/ and its source .html | /what-we-do/lifecycle-optimization/ | /case-studies/npi-level-media-eye-care-launch/ (same therapy area) |
| /case-studies/specialty-diagnostic-lead-generation/ and its source .html | /case-studies/ | /case-studies/hcp-consents-paid-social/ (same lead and consent capture goal) |

`RETIRED_CASES` updated in tests/qa.mjs and tests/unit.test.mjs (the unit test encoded the old targets; same kind of one-line change the dedup sprint made).

## Files changed

| File | Change |
|---|---|
| src/lib/seo.mjs (new) | content dates, page dates, `sitemapUrl`, `displayDate`, entity ids and Organization node, `expandAbbreviations`, `TERMINOLOGY` |
| src/templates/layout.mjs | JSON-LD from seo.mjs; Article dates; `page.lastmod`; article meta; abbreviation pass on `<main>`; "Evaluating us" group in the What we do mega footer |
| src/templates/pages-home.mjs | hero lead; entity sentence; differentiators band |
| src/templates/pages-proof.mjs | case hero CTA; Industries in the aside; Published date; Article author/image; "Talk to our team about…"; `#practice` ids |
| src/templates/pages-org.mjs | industry overview, matched cases, open FAQs, FAQPage; About ratings, hero lede; `#practice` id |
| src/templates/pages-services.mjs | definitional FAQ and FAQPage on /what-we-do/; "Industries we run this for" on offerings and EventOps; `#practice` ids |
| src/templates/pages-evaluate.mjs | Trust hero lede and CTA; `ratingsBlock` and its use on Trust |
| src/templates/components.mjs (non-banner) | `programYears`; snapshot Program years and Published; `certLine` shorter sentences |
| content/industries.json | overview, matchedCases, faqs, proofNotes; `noProof` removed from animal health |
| content/case-studies.json | plain-language pass (16 cases), "whitespace" |
| content/credentials.json | `whyOco` replaced by four proof-backed differentiators; `ratings` added |
| content/trust.json | plain-language intros and facts (same facts) |
| content/company.json | office list split into short sentences |
| content/site.json | `sameAs` (Indegene LinkedIn and YouTube) |
| content/redirects.json | two retired case targets; note |
| tests/qa.mjs | terminology lint; structured-data check; industry depth check; RETIRED_CASES targets |
| tests/unit.test.mjs | RETIRED_CASES targets (two lines) |

Not changed: src/assets/js/*, src/assets/css/*, src/build.mjs, server/*, the cookie banner.

## Database

1. Backup first: `local-data/backups/pre-sprint4-20261014-173320.db` (VACUUM INTO; 15 content docs, 4 leads, 1 user, 1 partner, 28 audit rows, integrity ok).
2. Before the sprint all 15 `content_docs` rows had `draft == published == content/*.json`. The sync script refused any document whose database copy differed from the pre-sprint seed (git HEAD).
3. One transaction: `content.setPublished(key, value, null, true)` and `audit.add({ action: 'content.sync', entityType: 'content', entityId: key, diff: { by: 'system', sprint: 'sprint 4…' } })` for case-studies, company, credentials, industries, redirects, site and trust: audit ids 29–35. Read back and compared.
4. After: 15/15 rows `draft == published == content/*.json`. Leads 4, users 1, partners 1, before and after. No migration ran.

## Tests

| Run | Result |
|---|---|
| `node --check` on every edited .mjs | pass |
| `node --test tests/unit.test.mjs tests/unit-wave2.test.mjs` | 52 / 52 pass |
| `CONTENT_SOURCE=files OCO_OUT=s4c-prod node src/build.mjs --production` | exit 0, 45 pages, 0 placeholders, 0 verification flags |
| `CONTENT_SOURCE=db OCO_OUT=s4c-prod node src/build.mjs --production` | exit 0, 45 pages, 0 placeholders, 0 verification flags (content from the database after the sync) |
| `node scripts/ci.mjs --qa`, run 1 (cut short by my own 590 s shell timeout during QA) | syntax, unit + security, production build, restore drill 16/16, **admin e2e 123/0**, **admin a11y 183/0**, offer-scroll 28/0 all pass; QA reached 57 checks, all pass |
| `node scripts/ci.mjs --qa`, run 2 (full) | **public QA suite 146/146 pass** (includes the new terminology, structured-data and industry-depth checks, axe, overflow and parent-link caps); syntax, unit + security, production build, restore drill, offer-scroll, SBOM and npm audit pass. **Admin e2e 33/1 and admin a11y 169/2 fail**: a publish-button click timeout, and "320px: navigation collapsed behind the Menu button" (`.menu-btn` not found in the admin). Neither touches this squad's files; both suites passed in run 1 with every change of this sprint in place. They line up with other squads' in-progress edits (git status shows src/assets/css/*, src/assets/js/* and src/build.mjs modified) and a busy machine. Reported, not chased |

## Handoffs

- **Performance squad, src/build.mjs (sitemap `<lastmod>`, one line).** `layout()` already sets `p.lastmod` (YYYY-MM-DD) on every indexable page object before the sitemap is written. Replace the `indexable.map(...)` in the sitemap line with `indexable.map((p) => sitemapUrl(c.site.baseUrl, p))`, after `import { sitemapUrl } from './lib/seo.mjs';`, and drop the comment "No <lastmod>: content has no real modification dates yet". Equivalent inline form: `` `  <url><loc>${c.site.baseUrl}${p.path}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}</url>` ``.
- **Platform owner, src/lib/nginx-conf.mjs (/404.html).** The Node server already returns 404 for a direct `/404.html`. The nginx config serves it with 200 through `location ~* "\.html$" { try_files $uri =404; }`. Add `location = /404.html { internal; }` (error_page still uses it) so a direct request returns 404 there too.
- **Design squad, CSS (optional).** New markup uses existing classes. Polish if wanted: `.home-diff` cards (icon tile is centered by the generic `.icon-tile` rule), `.ratings` band spacing (`band--tight` has no rule), `.mega__eval` (spacing between the two footer groups).
- **Form schema owner, src/lib/form-schema.mjs.** `FORMS.expert.title` is "Talk to an expert" (admin and lead records only, not on the public site). Rename it to "Talk to our team" for consistency; the public lint does not see it.
- **Admin schema owner, server/content-schema.mjs.** New content fields have no admin editor yet: `industries.*.overview`, `matchedCases`, `faqs`; `credentials.whyOco.*.case`, `proof`, `icon`; `credentials.ratings`; `site.sameAs`. They survive admin saves (the editor keeps unknown keys) but cannot be edited there. The "Why us" group still edits name, text and points.
