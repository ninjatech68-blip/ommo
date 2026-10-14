# Case library build log (internal)

**Date:** 8 October 2026 · **Implements:** `CASE-LIBRARY-REVIEW.md` §2, §3, §4, §6 and Risks & approvals.
**Client names appear only in this log's "internal" notes. Never publish them.**

## Summary

| | Before | After |
|---|---|---|
| Live cases | 15 | **17** (11 kept + 6 new) |
| Reported incremental revenue and sales | $208.8M across 7 programs | **$176.2M across 5** (23 + 87 + 45 + 7 + 14.2), methods-differ caveat kept |
| Savings (counted once) | $100M | $100M |
| Offerings with featured proof | 6 of 8 (Media had none) | 7 of 8 (EventOps interim proxy unchanged; AI Search keeps "Proof in preparation") |

The totals are derived in `src/lib/content.mjs`, so `/case-studies/` (hero, outcomes band and table), `/rfp/` ("At a glance") and the compendium PDF text all pick up 17 / $176.2M / "five programs" automatically. No copy hard-coded $208.8M. The only hard-coded value was in `tests/unit.test.mjs`, which is now updated.

## Cases added (content/case-studies.json)

All six use the existing schema plus three new optional fields: `delivered` (rendered as "What we delivered"), `visual` (an image-slot placeholder for Design) and `sourceRef` (internal, not rendered). Each case has `region` set where the review asks for it, an empty `ip` list (the block is now hidden), a `flags.publicity` note ("internal sales deck, treat as unapproved") and context that opens with "In an earlier engagement" (Risks §6). Descriptors are anonymized per Risks §2.

| Library id | Slug | Client (website) | Client (internal) | services (filter) | therapyArea | stage | industry | region | channels |
|---|---|---|---|---|---|---|---|---|---|
| L01 | `campaign-operations-hub-european-markets` | Top-10 global pharma company | Takeda | marketing-operations, campaign-operations, omnichannel-strategy-orchestration | Multiple therapy areas | In-market | pharma | Europe | Personalized campaigns; Web; Web analytics and campaign tracking (no platform on source) |
| L02 | `mid-year-vendor-transition` | Global life sciences company | Bayer | campaign-operations, marketing-operations, omnichannel-activation | Multiple therapy areas (flagged) | In-market | pharma | not stated | Email journeys; Salesforce Marketing Cloud (SFMC); Veeva |
| L03 | `launch-ready-marketing-operations` | Mid-size multinational biopharma company | Incyte | marketing-operations, campaign-operations, omnichannel-activation | Multiple therapy areas | Launch | pharma | not stated | Email journeys; Web; Veeva; SFMC |
| L04 | `segment-led-hcp-journeys` | Global biotech company (cardiovascular brand, major European market) | Amgen | campaign-operations, omnichannel-activation, omnichannel-strategy-orchestration | Cardiovascular | In-market | pharma | Europe | Email; Webpages; Veeva tasks; Einstein STO |
| L05 | `npi-level-media-eye-care-launch` | Leading pharma company | not named on source | media-planning-operations | Ophthalmology ("eye care" in copy) | Launch | pharma | United States | Programmatic; Social |
| L06 | `hcp-consents-paid-social` | Non-branded neuroscience education platform for HCPs | "a Neuroscience Institute"; sponsor unknown | media-planning-operations, marketing-operations | Neurology | In-market | pharma | Europe and Canada | LinkedIn |

`solutions`/`capabilities` tags use the existing vocabularies (`launch-with-omnichannel` on L03 and L05). The trademark note now shows on L02, L03, L04 and L06 (`namesPlatform` extended to SFMC, Einstein, Veeva, Marketo, LinkedIn, Meta).

### Figures published, with source (all re-checked against `scratchpad/cs/txt/`)

| Case | Figure as published | Source text | File, slide | Flag on the site |
|---|---|---|---|---|
| L01 | >97% SLA compliance (headline 1) | ">97% SLA Compliance" | SFMC_EUCAN_All, 1 | Year-1 period; SLA definition |
| L01 | >4/5 CSAT since start | "> 4/5 CSAT Score Since Start Of Engagement" | SFMC_EUCAN_All, 1 | Period, survey basis |
| L01 | 25+ markets supported | "25+ Markets Supported" | SFMC_EUCAN_All, 1 | Year-1 (period flag) |
| L01 | Project uptake grew 81% | "81% Growth In Project Uptake" | SFMC_EUCAN_All, 1 | No baseline: owner may drop |
| L02 | 0 post-deployment issues (headline 1) | "0 Post-deployment issues" | SFMC_Global_Email_6, 1 | publicity only |
| L02 | 40% faster time to market within 3 months | "40% improvement in time to market achieved in just 3 months of on-boarding" | SFMC_Global_Email_6, 1 | No baseline (also on the H1) |
| L02 | 65% higher intake quality | "65% increase in intake quality…" | SFMC_Global_Email_6, 1 | No definition/baseline |
| L02 | 100% post-go-live quality | "100% post go live quality maintained by Indegene since transition" | SFMC_Global_Email_6, 1 | publicity |
| L02 | 200+ emails; 20+ non-BAU requests; 10+ improvements; 8 journeys optimized/fixed | "200+ Emails \| 20+ Non-BAU requests \| 10+ Improvements implemented"; "optimized / fixed 8 already existing journeys" | SFMC_Global_Email_6, 1 | Period of 200+ emails |
| L03 | 75+ campaign projects (headline 1) | "75+ Campaign Projects" | SFMC_Global_All_7, 3 | publicity |
| L03 | 50% faster TTM; 75% lower cost per touchpoint; 36% vs agency spend; 18% bandwidth freed | as on slide | SFMC_Global_All_7, 3 | No baselines; 12-month window; "vs agency spend" method |
| L03 | 10+ journey templates; 35 reusable web blocks; 4+ integrations | as on slide | SFMC_Global_All_7, 3 | publicity |
| L03 | 25 multi-touch journey campaigns for 3 brands (months 3–6) | "25 Multi-touch journey campaign execution for 3 Brands" | SFMC_Global_All_7, 2 | Brand/launch counts conflict |
| L03 | First brand launched within 6 weeks | "Supersonic Launch of within 6 Weeks of Engagement Start Date" | SFMC_Global_All_13, 1 | Garbled source: confirm |
| L04 | 60K send-outs (headline 1); 15,131 + 11,388 + 17,708 + 16,015 | "60K Send Outs"; per-wave send-outs | C360 deck, 2 and 4 | publicity |
| L04 | 28% open rate (28% in three waves, 26% in one); 3.2% click rate | "28% Open Rate", "3.2% Click Rate"; per-wave rates | C360 deck, 2 and 4 | Wave order unconfirmed (no trend shown) |
| L04 | 300+ leads; 4.2K+ HCP interactions per wave | "300+ Lead Generations"; "4.2K+ HCPs Interactions/Wave" | C360 deck, 2 | Lead definition; shown as interactions |
| L04 | Per wave 2,556–3,704 HCPs, 3–4 segments, 4–6 touchpoints, 18–31 emails, 3–24 webpages; Oct 2021–Oct 2022 | wave panels | C360 deck, 4 | publicity |
| L05 | 8 data providers negotiated, one selected (headline 1) | "Out of 8 different DMPs…" | SM_US_All, 1 | publicity |
| L05 | 99.2% match to the HCP list, at a lower CPM | "match ratio of 99.2% from one of the DMP with lower CPM price" | SM_US_All, 1 | 99.2% vs "99%+"; CPM saving size |
| L05 | Programmatic CTR 0.36%; social CTR 1.02%; CPC $4.25 | as on slide | SM_US_All, 1 | No period, spend or benchmark |
| L06 | 2.1K consents (form fills) in 2 months (headline 1) | "2.1K Form fills (Consents)", "2 Months (year 2023)" | SM_EUCAN_All, 1 | publicity |
| L06 | 1.2M impressions; 32K ad clicks; 7.8% engagement; $3.15 CPC; 2,000+ subscriptions | as on slide | SM_EUCAN_All, 1 | CRM flow to confirm |

**Not published, by rule:** L06 CTR 4.2% (32K ÷ 1.2M = 2.7%, recorded as a flag); L03 launch count, brand total ("6+"), reuse % (70%/60%), "$3Bn+", JV/dermatology launches; L01 asset-library (content) work and the individual markets; L05 condition name, ad copy (content) and the word "bought" (copy says "planned the media… ran"); L02 "Eloqua" header residue; Omni_Global_Email / Master#58 "CSAT 3/5 → 4.5/5" and "0 issues"; the $200M deal value, playbook contents and the "instead of an RFP" remark; any "expected" or benchmark figure. A unit test blocks the obvious strings.

## Cases retired and redirects (content/redirects.json)

| Retired slug | 301 target | Note |
|---|---|---|
| cardiovascular-loe-digital-rep-equivalence | /case-studies/cardiovascular-digital-first-transition/ | "HCP coverage +30%" **not** merged: analytics has not confirmed one engagement. Digital-first flags updated (the $100M now counted from one case). |
| ophthalmology-co-promotion | /what-we-do/lifecycle-optimization/ | |
| oncology-dormant-writer-reactivation | /case-studies/metastatic-breast-cancer-reactivation/ | Fallback (swap) if legal will not clear the MBC acquired-brand detail. |
| specialty-diagnostic-lead-generation | /case-studies/ | Medtech page now shows "No published case studies yet". |

The four old indegene.com source files (`/case-study-…html`) also redirect, in one hop, to the same targets (the build only derives source-file redirects for live cases). No existing redirect pointed at a retired slug; no chains (unit-tested).

## Mapping (review §3)

| Surface | Change |
|---|---|
| Campaign Operations proof | featured **L02** (was PPI); also L04 (60K), type-2-diabetes ($23M) |
| Marketing Operations proof | featured **L01** (was oncology-co-commercialized); also L03 (75+), multiple-sclerosis (12%). FAQ "How do you handle consent?" mentions the L06 program as text only, no figure, with a verify flag |
| Omnichannel Activation proof | featured urology (unchanged); also pediatric, **L04** (28%) (RLS removed: it is Lifecycle featured) |
| Media Planning & Operations proof | featured **L05**, also **L06**; "Proof in preparation" block removed |
| Lifecycle Optimization proof | featured RLS; also PPI, metastatic-breast-cancer (ophthalmology removed) |
| Strategy, EventOps, AI Search | unchanged (EventOps interim pain-relief; AI Search "Proof in preparation") |
| offer.json group 01 cell | **L02** "Mid-year switch, no post-deployment issues" (was PPI) |
| offer.json group 03 cell | **L01** ">97% SLA compliance across 25+ markets" (was 75,000 profiles) |
| site.json featuredCases.home / .menu | digital-first, multiple-sclerosis, type-2-diabetes (no overlap with the four offer cells; drives the Pharmaceuticals industry page order) |
| lifecycle.json stage proofs | 01 Brief: multiple-sclerosis (was ophthalmology); 06 Build, QA & release: **L02** (was none); 08 Field: **L04** (was oncology-dormant) |
| ai.json Digital Rep Equivalence proof | digital-first (was the LOE case) |
| resources.json managed brand operations evidence | ophthalmology removed |

Featured cases are unique across the six offering pages; each offer cell holds a different case. One case per client holds (one Incyte, one Amgen case).

## Template and test changes

- `src/templates/pages-proof.mjs`: case pages read Context → The challenge → Our approach → What we delivered (+ visual placeholder) → Impact; `flags.title`, `flags.delivered.N` and `flags.period` render; Proprietary IP hidden when empty; trademark regex extended; Industry select hidden while all cases share one industry (review §3c.1); library description adds "speed to market and service levels". Headings "What we did"/"Results" were renamed site-wide for consistency.
- `src/build.mjs`: compendium PDF includes "Delivered" lines.
- `src/assets/css/v4-proof.css`: `.delivered` and the visual-slot spacing.
- `tests/unit.test.mjs`: 17 cases, $176.2M across 5; new tests for retired slugs + one-hop redirects, new-case schema/flags and banned figures, unique featured cases and offer cells.
- `tests/qa.mjs`: counts derived from content; new checks: retired case URLs 301 in one hop; each offering's featured case renders, exists and is unique; EventOps/AI Search proof state; new case-page structure + trademark note; Industry filter visibility; **no client or brand name in the built site** (denylist from the assessments' "client (internal)" lines: Takeda, Bayer, Incyte, Amgen, Repatha, Lilly, Novartis, Ilaris, Viatris, Sanofi, BioMarin, BeiGene, Brukinsa, Amarin, Genmab, Ipsen, Dysport, Alcon, AstraZeneca, BD, Becton Dickinson, two disease-site domains, plus PCSK9, hyperlipidemia, EUCAN, dry eye, Eloqua).

## Results

- `OCO_OUT=cases node src/build.mjs`: 49 pages, strict link check passed; new case meta descriptions shortened to 155 characters or fewer.
- Unit tests: **31/31 pass**.
- QA (`QA_SITE_DIR=.out-cases QA_PORT=4188`): **124/124 pass** (report in `qa-artifacts/QA-REPORT.md`).
- Screenshots at 1440 and 390 of /case-studies/, the six new case pages and the proof bands of the four affected offering pages: no horizontal overflow; layout matches existing case pages.
- `.out-cases/` and `.out-cases.private/` deleted. Note: the build regenerates `docs/CONTENT-STATUS.md` (108 flags, 43 placeholders).

## Not done (by design or open)

- Homepage proof feature still hard-codes urology, which also sits in the group 02 offer cell. The review moves `featuredCases.home` only; changing the home feature needs owner sign-off on a flag-free replacement.
- No RFP "transition" section exists, so L02 is not added there as a proof line.
- Visuals are placeholders (one per case, owner "Design"); no new drawings.

## Owner approvals still needed

1. Written client publicity approval for all six new cases (account leads + legal). Until then they are review-build only.
2. L01: confirm year-1 timing, SLA definition, whether "81% project uptake" may stay; engagement status.
3. L02: TTM and intake-quality baselines; period of 200+ emails; "Verso" name; markets/therapy areas.
4. L03: reconcile launch and brand counts; baselines and the 12-month window; "vs agency spend" method; Campendium still current; CESO = delivery liaisons; 6-week launch wording.
5. L04: confirmed wave order; lead definition; interaction definition; benchmark.
6. L05: **confirm Indegene bought the media** (until then no "bought"); 99.2% vs 99%+; period, spend, CTR benchmarks; not the retired ophthalmology client.
7. L06: CTR fix (4.2% vs 2.7%); spend or cost per consent; whether consents flowed to CRM/email.
8. Analytics: whether the retired LOE case and digital-first are one engagement (then add "HCP coverage +30%").
9. Legal: MBC acquired-brand detail (else swap with oncology-dormant per the review fallback).
