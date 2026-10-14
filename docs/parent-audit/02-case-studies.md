# 02 — Case study audit against indegene.com (source of truth)

Audit date: 9 Oct 2026. Auditor: case study audit (automated research pass).
Scope: `content/case-studies.json` (17 cases) and `content/_source/case-studies.raw.json`, compared with the live indegene.com case studies and their PDFs.

## How this was checked

- `https://www.indegene.com/what-we-think/case-studies/` now redirects (302 → insights.indegene.com → 308) to **`https://www.indegene.com/insights/case-studies`**. All case URLs are now `https://www.indegene.com/insights/case-studies/<slug>`. Any old `/what-we-think/case-studies/` links on our side or in source files are redirect hops.
- The listing page embeds **162 case studies**. All 105 in the Omnichannel, Commercial, Analytics, Biotech and Market Access categories were downloaded and read. Clinical, Regulatory, Safety and Medical were excluded.
- **PDFs:** each case page links a PDF on `resources.indegene.com`. The PDFs return **HTTP 403 unless the request carries the case page as Referer**, so in a browser they open from the page but a pasted link may fail. All 11 parent PDFs were read except cardiovascular, which links no PDF. The PDFs sometimes **differ from the HTML page**; those differences are listed below.
- **Dates:** most legacy pages carry a share date of "12 May 2022". It appears on dozens of pages, so it is probably a migration date rather than the publication date. Where a page shows a specific date (`datePublished` or a unique share date), it is given. "n/s" means no date is shown.
- Classification keys: **MATCH** · **DIFFERS** (our figure or wording differs; the parent's exact text is given) · **NOT ON PARENT** (we claim something the parent does not say) · **PARENT HAS** (the parent has something we lack) · **REMOVED** (the parent case is gone). Items marked *(deliberate)* reflect an earlier documented decision in our `flags`; they are listed so owners can re-confirm them against the parent.

---

## Executive summary

1. **All 11 adapted cases still have a live parent.** None has been removed or rewritten since import. The HTML text matches our raw import almost verbatim.
2. **Portfolio total $176.2M is consistent with the parents:** T2D $23M + MS $87M + pain $45M + rare disease $7M + mBC $14.2M = **$176.2M**. Each figure matches the parent. The $100M cardiovascular saving is correctly kept outside this total.
3. **Urology ROI.** The parent page and the PDF **both** show **"20.5x Cumulative ROI"** as a headline stat card. The body lists "Incremental ROI: 1.9x", "Cumulative ROI: ~20.5x" and "New Writers ROI: ~3x". Using 1.9x is accurate, and it is the parent's own title metric ("Driving 1.9x Incremental ROI"). However, our flag says 1.9x is "as reported in the indegene.com PDF", and that PDF's headline stat is 20.5x. Excluding cumulative ROI is a conservative choice, not a correction of the parent.
4. **T2D NBRx vs TRx.** The parent is internally inconsistent. The body says "130,000 new-to-brand prescriptions (NBRx) and generated 56,817 total prescriptions (Rx) within the first 6 months". NBRx cannot exceed TRx. The stat card says "130,000 NBRx generated in **12 months**". Our case omits both figures, which is the correct choice until the parent is fixed. We still lack the parent's title metric (NBRx).
5. **$100M cardiovascular saving: the parent evidence points to one engagement.** The live cardiovascular parent has the stat card "500 — Sales force reduced from 800 to 300" and the body text "reduced its sales force from 800 to approximately 300 reps … save over $100 million". The retired, still-live DRE case says "delivering the same impact as 800 field representatives with only 300 field representatives … savings of $100 million". Same saving, same 800→300 rep numbers. The cardiovascular parent also says "a growth brand approaching LOE", which conflicts with our "Growth" stage.
6. **MS $87M / 9.5x / 12%.** All three figures MATCH. The PDF lists them as separate bullets. The HTML runs them into one sentence ("6-month test group showed 12% incremental Rx growth versus the control group where … resulted in $87 million … in 24 months"). Neither version states a method for the $87M or the 9.5x, so our verify flag stands.
7. **1.8M+ vs 3.5M+.** Every parent case that cites a figure says **"about 1.8 million HCPs (NPI level)"** or "over 1.8 million HCPs" (cardiovascular, MS). The current indegene.com capability figure is **"3.5M+ HCP profiles informing Tandem"** (solutions/campaign-operations-pharma). Recommendation: keep 1.8M inside the case narratives because it is historically accurate to the engagement, and use 3.5M+ only for current-capability copy.
8. **Two scope rewrites change facts, not just wording.** The parents for pain relief and mBC say **Indegene-deployed VSLs/MLSs/VSRs/MSLs** engaged HCPs. We say "follow-up coordinated with / by the client's field team". mBC's "Medical questions went to the client's medical information process" is not on the parent.
9. **Internal library.** **L02 (mid-year-vendor-transition) is now public**: "Indegene helps top 10 global pharma improve intake efficiency by 65%" (24 May 2023). The public version wins: re-baseline the descriptor and metrics. **L01** has a strong partial analog: the EUCAN campaign operations data tower for a "global Japanese drugmaker" (27% / 40% / 75%). The descriptor conflicts, and the public page carries identifying details. L03, L04, L05 and L06 have no public parent.
10. **All four retired cases are still live** on indegene.com (DRE mature drug, dormant oncology, ophthalmology co-promotion, specialty diagnostic). Retiring them on our side does not remove them from the parent site. Keep our 301s, and expect visitors to find them on indegene.com.
11. **New since import (2026) and strong candidates:** EventOps (44% HCP email engagement, integrated event framework), Lifecycle (NPP 4.7–7:1 ROI vs holdout; KOL-led HIV 12:1 ROI; nephrology formulary 4:1 ROI), Launch (field-force reach 27.5% engagement), AI Content (Agentic AOR ~97% faster). **There is still no public AI Search / GEO case.** Only classic SEO cases exist.

---

## 1. Current indegene.com case studies relevant to the practice

Base URL: `https://www.indegene.com/insights/case-studies/` + slug. Metrics are verbatim from the stat cards (HTML or PDF). TA = therapy area.

### 1a. Omnichannel / lifecycle / launch / events (category "Omnichannel")

| # | Title (verbatim) | Slug | Date | TA | Headline metrics (verbatim) | Our status |
|---|---|---|---|---|---|---|
| 1 | Driving 44% HCP engagement with an integrated omnichannel event strategy | hcp-customer-journey-and-event-optimization | n/s (new) | not stated | "100% reach across target HCPs"; "44% HCP email engagement"; "18% growth in HCP opt-ins"; "25% reduction in asset creation time and cost" | **Candidate (EventOps)** |
| 2 | Delivering up to 7:1 ROI and mitigating share decline with an omnichannel white space NPP strategy | boosting-engagement-with-omnichannel-npp | 21 May 2026 | Respiratory (mature, approaching LOE) | "50%+↑ engagement above benchmark"; "4.7-7:1 return on investment"; "$2.4M total campaign return"; "3,335 incremental scripts (NBRx)" | **Candidate (Lifecycle)** |
| 3 | Driving 50% higher engagement for a mature brand through a KOL-led omnichannel strategy | improve-engagement-for-mature-pharma-brands | 29 Apr 2026 | HIV / infectious disease | "11.16% ↑ increase in prescriptions"; "12:1 return on investment"; "50%+ ↑ engagement above forecast" | **Candidate (Lifecycle)** |
| 4 | Boosting prescriptions through personalized formulary engagement | boost-prescriptions-with-omnichannel | 13 Aug 2026 | Nephrology | "3.9%↑ increase in prescribing behavior"; "4:1 return on investment"; "50%+ HCP engagement" | **Candidate (Lifecycle / Campaign Ops)** |
| 5 | Maximizing HCP Engagement and Field Force Reach for Pharma Launch Success | personalized-hcp-engagement-field-force-reach | n/s (new) | not stated (launch) | "27.5% engagement rate"; body: "51,583 HCP engagements across 38,202 targeted HCPs" | **Candidate (Launch)**, but scope check needed |
| 6 | Data-driven omnichannel strategies boost brand performance | data-driven-omnichannel-strategies-boost-brand-performance | 12 May 2022* | Cardiovascular | "9% Higher TRx sales performance YoY"; "500 Sales force reduced from 800 to 300"; "$100 million Savings by transitioning to digital-first strategy" | Parent of cardiovascular-digital-first-transition |
| 7 | Driving 1.9x Incremental ROI: How Indegene's Omnichannel Strategy Transformed a Urology Brand's Market Reach and Revenue Growth | how-indegenes-omnichannel-strategy-transformed-a-urology-brands-market-reach-and-revenue-growth | 24 Apr 2024 (datePublished 2024-09-05) | Urology | "99% Increase in reach"; "94% Increase in engagement"; "20.5x Cumulative ROI" | Parent of urology-whitespace-primary-care |
| 8 | Indegene drives new-to-brand prescriptions in whitespace | indegene-drives-new-to-brand-prescriptions-in-whitespace | 12 May 2022* | Type 2 diabetes (GLP-1 RA) | "$23 million Incremental revenue in 10 months"; ">101,160 New writers activated"; "130,000 NBRx generated in 12 months" | Parent of type-2-diabetes-nbrx-whitespace |
| 9 | Indegene Drives Specialty Neurology Product Sales in Whitespace Area | indegene-drives-specialty-neurology-product-sales-in-whitespace-area | 12 May 2022* | Relapsing MS | "199 New writers activated"; "$87 million Incremental sales"; "9.5x ROI" | Parent of multiple-sclerosis-launch-whitespace |
| 10 | Indegene Helps to Regain the Market Share for Mature Pain Relief Portfolio | indegene-helps-to-regain-the-market-share-for-mature-pain-relief-portfolio | 12 May 2022* | Pain / anti-inflammatory | "133% Rx growth in 2 years"; "$45 million Incremental sales"; "15,900 New HCPs engaged" | Parent of pain-relief-portfolio-market-share |
| 11 | Indegene raises awareness and diagnoses rare diseases faster | indegene-raises-awareness-and-diagnoses-rare-diseases-faster | 12 May 2022* | Pediatric auto-inflammatory rare disease | "$7 million incremental revenue generated in 12 month"; "15% Cost of sales"; "13K+ HCPs Engaged" | Parent of pediatric-rare-disease-awareness |
| 12 | Indegene Reactivates Inactive HCPs for a Mature Oncology Drug | indegene-reactivates-inactive-hcps-for-a-mature-oncology-drug | 12 May 2022* | Metastatic breast cancer | "936 Prescribers activated"; "$14.2 million Incremental sales"; "80% of target HCPs engaged" | Parent of metastatic-breast-cancer-reactivation |
| 13 | Indegene Revitalizes Sales for a Mature RLS Drug | indegene-revitalizes-sales-for-a-mature-rls-drug | 12 May 2022* | Parkinson's / RLS | "32% Avg. monthly Rx growth"; "8,300 Incremental Rx"; "25% Whitespace segment growth" | Parent of restless-legs-syndrome-mature-brand |
| 14 | Indegene Revitalizes Mature Brand Using Proprietary, Data-Driven Approach | indegene-revitalizes-mature-ppi-brand-using-proprietary-and-data-driven-approach | 12 May 2022* (PDF © 2024) | GI / PPI | "9,000+ whitespace HCP targets identified"; "1,715 unique new prescribers activated"; "31,626 total prescriptions" | Parent of ppi-mature-brand-revitalization |
| 15 | A global pharma increases brand sales with Indegene's omnichannel analytics | a-global-pharma-increases-brand-sales-with-indegenes-omnichannel-analytics | 12 May 2022* | Multiple (EU) | "~20%↓ Marketing spend"; "~10%↑ Brand sales"; "3 Brands optimized" | Parent of eu-channel-mix-optimization |
| 16 | Indegene Unlocks 360º Customer Insights for the Launch of an Oncology Brand | indegene-unlocks-360-customer-insights-for-the-launch-of-an-oncology-brand | 12 May 2022* | Oncology (DLBCL) | "75K Customer profiles unified"; "12% Average increase in engagement index"; "20% Increase in Next Best Action adoption" | Parent of oncology-co-commercialized-launch |
| 17 | Indegene's Digital Rep Equivalence model drives growth for a mature drug | indegenes-digital-rep-equivalence-model-drives-growth-for-a-mature-drug | 12 May 2022* | not stated | "30%↑ Coverage"; "$100 million Savings"; "10%↑ Prescriptions in whitespace" | **Retired by us; still live** |
| 18 | Indegene Reactivates Dormant and Inactive HCPs for an Oncology Brand | indegene-reactivates-dormant-and-inactive-hcps-for-an-oncology-brand | 12 May 2022* | Oncology | "$9.4 million Incremental sales from dormant writers"; "$19 million Incremental sales from new writers"; "629 HCPs activated" | **Retired by us; still live** (its PDF wrongly repeats the pain-relief outcomes, "$16 million … Year 1 … $29 million … Year 2") |
| 19 | Indegene Exceeds Co-promotion forecasts for 3 Ophthalmology Brands | indegene-exceeds-co-promotion-forecasts-for-3-ophthalmology-brands | 12 May 2022* | Ophthalmology / PCP | "3.5 million Touchpoints"; "4.2 million Incremental sales"; "4 New brands into the portfolio" | **Retired by us; still live** |
| 20 | Omnichannel lead generation campaign drives brand awareness and growth for specialty diagnostic test | omnichannel-lead-generation-campaign-drives-brand-awareness-and-growth-for-specialty-diagnostic-test | 21 Jun 2023 | Diagnostics | "125% achievement of program target sales lead goal"; "61% detailed HCPs converted to qualified triaged leads"; "55% increase in sales activity after leads were provided" | **Retired by us; still live** |

\* Generic share date that appears on many pages.

### 1b. Marketing / campaign operations, MarTech, consent (category "Commercial" or "Analytics")

| Title (verbatim) | Slug | Date | Headline metrics (verbatim) |
|---|---|---|---|
| Indegene helps top 10 global pharma improve intake efficiency by 65% | indegene-helps-top-10-global-pharma-improve-intake-efficiency-by-65-percent | 24 May 2023 | "65% improvement in lead intake quality"; "40% faster time to market"; "25% increase in MAP utilization" (**= our L02**) |
| Indegene transforms marketing operations and elevates customer engagement for a global biopharma leader | indegene-transforms-marketing-operations-and-elevates-customer-engagement-for-a-global-biopharma-leader | 24 Apr 2024 | "25%↑ improved open rates"; "99% ↑ improved deliverability"; "98% ↑ improved SLA compliance" |
| Indegene helps a major multinational pharmaceutical company to overcome complex campaign challenges by improving quality, automation, and engagement | indegene-helps-a-major-multinational-pharmaceutical-company-to-overcome-complex-campaign-challenges-by-improving-quality-automation-and-engagement | 24 Apr 2024 | "2%↑ increase in open rates"; "10.74% ↑ boost in deliveries"; "9% ↑ rise in registrants" |
| Indegene accelerates major drug launches with effective omnichannel orchestration and delivers a 28% boost in open rates | indegene-accelerates-major-drug-launches-with-effective-omnichannel-orchestration-and-delivers-a-28-percentage-boost-in-open-rates | 24 May 2023 | "30% reduction in unsubscribes"; "28% increase in open rates"; "9% higher conversion rate" |
| Indegene's MarTech expertise helps a leading biopharmaceutical organization to effectively execute their European commercial strategy | indegenes-martech-expertise-helps-a-leading-biopharmaceutical-organization-to-effectively-execute-their-european-commercial-strategy | 15 Mar 2023 | "33% reduction in email volumes"; "50% reduction in unsubscribes"; "3% increase in click-to-open rate" |
| Indegene helps a large biotech leapfrog the digital maturity curve | indegene-helps-a-large-biotech-leapfrog-the-digital-maturity-curve | 12 May 2022* | PDF: "56% Increase in global content reuse"; "33% Faster time to market"; "86% Reduction in campaign cost per touchpoint"; "40% Operations time saved through automation"; "26% Savings in agency cost"; "30% Faster project management cycle time"; "adoption across 31 markets" |
| Streamlines, secures, and optimizes marketing operations for a global biotech | streamlines-secures-and-optimizes-marketing-operations-for-a-global-biotech | 12 May 2022* | Qualitative only (PDF): "Improved effectiveness of customer engagement"; "Visibility and insight into asset performance"; "Improved efficiency of campaign operations" |
| Indegene Helps a Top 10 Pharma Leader Improve Campaign Engagement by 25% | improve-campaign-engagement | 2025-04-04 | "70% improvement in HCP insights"; "45% ↑ faster campaign workflows"; "25% ↑ increase in campaign engagement rate" (Veeva CRM) |
| Indegene's NEXT Campaign Collaboration transforms campaign planning for a leading European life sciences company | indegenes-next-campaign-collaboration-transforms-campaign-planning-for-a-leading-european-life-sciences-company | 24 May 2023 | "1.3x uplift in campaign time to market"; "30% improved global campaign reuse" |
| Indegene and Tealium enable personalized HCP journeys for a global pharma major | indegene-and-tealium-enable-personalized-healthcare-professional-hcp-journeys-for-a-global-pharma-major | 15 Mar 2023 | "5x increase in website conversions"; "40% increase in email open rate"; "1.5 weeks rapid time-to-market for new brands" |
| Indegene enables personalized campaign journeys | indegene-enables-personalized-campaign-journeys | 12 May 2022* | "Real-time Customer 360° profile"; "Behaviour based classification of HCPs"; "Personalized Automated actions" (14,000+ doctors) |
| Indegene boosts HCP engagement by 27% for a global Japanese drugmaker | indegene-boosts-hcp-engagement-by-27-percent-for-a-global-japanese-drugmaker | 24 May 2023 (PDF © 2024) | PDF: "220% increase in the volume of insights"; "40% increase in captured HCP preferences data"; "27% increase in HCP engagement"; "75% reduction in the cost per conversion" (EUCAN campaign operations) |
| Indegene helps an international biotech company leverage digital analytics for high-impact marketing campaigns | leveraging-digital-analytics-for-biotech-company | 12 May 2022* | "20% HCP engagement ↑"; "10% Prescription rate ↑"; "3x Engagement rate (Home Office emails)" |
| Indegene Enables a Biopharma Achieve 2x ROI with Data-driven Pharma Marketing Mix Strategy | double-roi-with-pharma-marketing-mix-strategy | 15 Mar 2023 (PDF © 2025) | "~15–20% ↑ Sales from channel mix recommendations powered by NEXT Channel Optimization"; "2x Return following 40% increase in investment in phone and virtual channels"; "~20% ↑ Potential sales with same investment using MMX recommendations" |
| Indegene Enables a Leading Consumer Brand to Expand Covered HCP Base for Prescriptions | indegene-enables-a-leading-consumer-brand-to-expand-covered-hcp-base-for-prescriptions | 12 May 2022* | "27,000+ HCPs engaged across 32+ US states"; "60% ↓ in costs compared with the rep-driven model"; "1,157 unique HCP opt-ins via email and tele" |
| An eyecare company successfully engages over 60% of its target audience during a brand re-launch | an-eyecare-company-successfully-engages-over-60-of-its-target-audience-during-a-brand-re-launch | 12 May 2022* | "20% Speed to market"; "63% HCPs engaged with the shared content"; "10% Volumes of NRx and NBRx" |
| How a global pharma bolstered HCP engagement with social media analytics | how-global-pharma-bolstered-hcp-engagement-social-media-analytics | 12 May 2022* | "12% Social engagement"; "60% Speed to insights"; "70% Time to persona building" |
| Indegene and Workato help a Global Pharma Major Streamline and Scale Consent Validation | streamline-and-scale-consent-validation | 2025-09-25 | "85% reduction in average HCP validation time"; "150 hours/month of manual processing eliminated"; "20,000+ HCP records processed" |
| Indegene enables enterprise consent management for a global biotechnology company | indegene-enables-enterprise-consent-management-for-a-global-biotechnology-company | 24 May 2023 | "17,000+ HCPs validated and consent managed"; "250+ DevOps requests supported"; "70,000+ global website visitors validated and consent managed" |
| Indegene enables enterprise consent management for a global pharma and medical device company | indegene-enables-enterprise-consent-management-for-a-global-pharma-and-medical-device-company | 24 May 2023 | OneTrust rollout (eye care pharma/device), counts in PDF |
| Indegene Helps Deliver Frictionless and Compliant HCP Access with CIAM | superior-hcp-access-with-ciam | n/s | "30% Shorter HCP validation and onboarding time"; "100% Authentication success rate" |

### 1c. Content operations / AI (Commercial)

| Title (verbatim) | Slug | Date | Headline metrics (verbatim) |
|---|---|---|---|
| Transforming Pharmaceutical Creative Development with Agentic AI Co-Creation | agentic-ai-campaign-development | n/s (new; featured on AI Content Operations page) | "~97% Reduction in creative development timeline (3 days vs. 3 months)"; "10x Increase in concept volume explored (~100 vs. 10–15)"; "~50% Reduction in concept development cost" |
| Indegene Helps a Top Biopharma Strengthen Global-to-Local Content Integrity at Scale | content-localization-strategy | n/s (new) | "5 Brands assessed"; "250+ Assets analyzed"; "10,000+ Content units assessed for integrity"; "25+ Markets evaluated" |
| Indegene transforms global content operations for global top-10 pharma to power commercial success | indegene-transforms-global-content-operations-for-global-top-10-pharma-to-power-commercial-success | 24 May 2023 | PDF: "100K+ / 35% / 60% / 45%"; "60+ markets, 30+ brands" |
| Indegene accelerates lead conversion for a global pharma major by 30% with AI-powered content personalization | indegene-accelerates-lead-conversion-for-a-global-pharma-major-by-30-percent-with-ai-powered-content-personalization | 24 May 2023 | "100% automated content personalization"; "30% increase in lead conversion" |
| Indegene leverages AI localization to help a global pharma leader accelerate video production by 32% | ai-localization-to-accelerate-video-production | 12 May 2022* | "13 markets serviced"; "7 languages localized"; "32% increase in production efficiency" |

### 1d. Search (closest to AI Search Optimization; no GEO/AI-search case exists)

| Title (verbatim) | Slug | Date | Headline metrics (verbatim) |
|---|---|---|---|
| Indegene helps a global pharmaceutical leader achieve an 83% increase in organic traffic and a 2.5x page 1 keyword growth | indegene-helps-a-global-pharmaceutical-leader-achieve-an-83-percent-increase-in-organic-traffic-and-a-25x-page-1-keyword-growth | 24 May 2023 | PDF: "342% increase in the total number of keyword rankings (Page 1)"; "245% increase in top 10 positions of Google SERP"; "83% growth in traffic from organic search" |
| Indegene drives a 30% increase in organic traffic to the e-commerce website of a global pharmaceutical leader | indegene-drives-a-30-percent-increase-in-organic-traffic-to-the-e-commerce-website-of-a-global-pharmaceutical-leader | 24 May 2023 | "30% increase in organic traffic"; "38% increase in transactions"; "35% increase in page 1 ranking keywords" |
| Indegene helps a pharmaceutical organization achieve a 17% increase in organic traffic and a 46% increase in page 1 keyword growth | indegene-helps-a-pharmaceutical-organization-achieve-a-17-percent-increase-in-organic-traffic-and-a-46-percent-increase-in-page-1-keyword-growth | 24 May 2023 | Title metrics (vaccines product website, US) |
| Indegene helps to elevate the domain authority of a scientific information website through off-page optimizations | indegene-helps-to-elevate-the-domain-authority-of-a-scientific-information-website-through-off-page-optimizations | 24 Apr 2024 | "167% increase in the number of backlinks"; "265% boost in ranked keywords"; "266% boost in domain rating" |

---

## 2. Our 17 cases, field by field against the parent

### 2.1 cardiovascular-digital-first-transition
**Parent:** https://www.indegene.com/insights/case-studies/data-driven-omnichannel-strategies-boost-brand-performance (no PDF linked). Status: **live**.

| Field | Ours | Parent (verbatim) | Class |
|---|---|---|---|
| Client | "Global biopharma company" | "a leading biopharma company" / "this global, biopharma company" | MATCH |
| TA | Cardiovascular | "stopping cardiovascular disease from being a leading cause of death" | MATCH |
| Stage | Growth | "entering the post-launch growth phase" **and** "a growth brand approaching LOE" | DIFFERS (parent is self-conflicting; existing flag correct) |
| Context / challenge (4 bullets) | in-person insufficient; content not timely; fragmented data; assurance digital = R&F model | Same four points ("Traditional engagement methods … insufficient and inefficient"; "struggled to deliver timely, relevant, and personalized content"; "fragmentation of data across multiple systems"; "How could this company be assured that their digital promotional efforts would prove to be as effective as the reach and frequency model") | MATCH |
| Approach: data | "Integrated data … including Indegene's dataset of more than 1.8 million HCPs at NPI level" | "unique data sets containing over 1.8 million HCPs and NPI-level data" | MATCH (current corporate figure is 3.5M+; see summary §7) |
| Approach: segmentation, managed care, journeys, DRE, optimization | 5 bullets | All present in the parent body | MATCH |
| Channels | Email, Social, Digital platforms, Field (resized) | "personalized email marketing, targeted social media outreach, and strategic use of digital platforms" | MATCH |
| Metric: 35% | "35% larger prescribing base" (headline) | Body only: "grew its prescribing base by 35%" (not a stat card) | MATCH (body figure promoted to headline) |
| Metric: 9% | "9% TRx growth year on year" | "9% Higher TRx sales performance YoY"; body "grow total prescription (TRx) sales performance by 9% year over year" | MATCH |
| Metric: $100M | "$100M saved by moving to a digital-first model" | "$100 million Savings by transitioning to digital-first strategy"; body "save over $100 million" | MATCH. Ours says "more than $100 million" in results, which also matches "over". |
| Sales-force reduction | "Field promotion was resized" | Stat card "500 Sales force reduced from 800 to 300"; body "reduced its sales force from 800 to approximately 300 reps" | PARENT HAS *(deliberate generalization)* |
| Outcome narrative | — | "Increased HCP Engagement … Enhanced Brand Awareness … Efficient Use of Resources … Data-driven Insights" (qualitative) | PARENT HAS (qualitative only) |
| Period / method | Not stated / YoY TRx | No period stated | MATCH |
| $100M duplication | flag asks whether the DRE case is the same engagement | Retired DRE case (live): "delivering the same impact as 800 field representatives with only 300 field representatives … savings of $100 million"; also "increased HCP coverage by 30%" and "prescriptions are on track to grow from 4.3 to 4.7 million" | **The parent evidence indicates the same engagement** (identical $100M and 800→300). Analytics should confirm, then the "30% coverage" can be added once. |

### 2.2 urology-whitespace-primary-care
**Parent:** https://www.indegene.com/insights/case-studies/how-indegenes-omnichannel-strategy-transformed-a-urology-brands-market-reach-and-revenue-growth · PDF `resources.indegene.com/indegene/pdf/case-studies/how-indegenes-omnichannel-strategy-transformed-a-urology-brands-market-reach-and-revenue-growth.pdf` (© 2024). Status: **live**.

| Field | Ours | Parent (verbatim) | Class |
|---|---|---|---|
| Client | "Global pharmaceutical company" | "A major urology brand" (no company descriptor) | NOT ON PARENT (harmless generalization) |
| TA / stage | Urology / In-market | urology; expanding "among a broader primary care audience" | MATCH |
| Challenge | 2 bullets | "expand awareness and adoption … cost-effective and impactful"; "key benefits and ease of use against the Standard of Care (SOC), which had a similar Mechanism of Action (MOA)" | MATCH |
| Approach | ~21,000 whitespace HCPs; journeys; 4 channels; unified messaging | "Identified approximately 21,000 whitespace HCPs based on writing potential, Invisage™ insights, and payor coverage" … | MATCH |
| Channels | Email, Programmatic, Social, EHR | "email, programmatic, social media, and EHR channels" | MATCH |
| 99% | "99% reach across targeted HCPs" | Body "99% reach and 94% engagement across targeted HCPs"; stat card "99% **Increase in reach**" | MATCH to body; the parent's stat label is inconsistent ("increase") |
| 94% | in results only | stat card "94% Increase in engagement" | MATCH (body) |
| 3,767 | new writers activated | "Activated 3,767 new writers" | MATCH |
| 1.2 TRx per DRE | yes | "TRx Generated per Digital Rep Equivalent (DRE): 1.2" | MATCH |
| 1.9x | "Incremental ROI of 1.9x" (headline) | "Incremental ROI: 1.9x"; title "Driving 1.9x Incremental ROI" | MATCH |
| **20.5x** | removed | **Stat card (HTML and PDF): "20.5x Cumulative ROI"**; body "Cumulative ROI: ~20.5x" | PARENT HAS *(deliberate)*. Our flag text "as reported in the indegene.com PDF" should note that the PDF headline is 20.5x cumulative. |
| ~3x | removed | "New Writers ROI: ~3x" | PARENT HAS *(deliberate)* |
| 4.4 | "Prescriber digital engagement per TRx among new writers: 4.4" | "Prescriber Digital Engagement (PDE)/TRx New Writers: 4.4" | MATCH |
| Period / method | Not stated | Not stated | MATCH |

### 2.3 type-2-diabetes-nbrx-whitespace
**Parent:** https://www.indegene.com/insights/case-studies/indegene-drives-new-to-brand-prescriptions-in-whitespace · PDF read. Status: **live**.

| Field | Ours | Parent (verbatim) | Class |
|---|---|---|---|
| Client | "Global biopharmaceutical company" | "a global, science-led biopharmaceutical organization" | MATCH |
| TA | Diabetes; GLP-1 RA | "Type II diabetes drug"; "non-insulin diabetes injectable in GLP-1-RA market" | MATCH |
| Challenge | 3 bullets incl. 150,000 HCPs | Same three bullets | MATCH |
| Approach | segmentation; repurposed content; NEXT HCP Journey Optimization; data capture | Same, plus "channel mix leveraging programmatic media, VSR, RTE, RTF and HER, 3rd party portals like Doximity, unbranded microsites" | MATCH |
| Channels | Programmatic, Rep-triggered email, EHR, Doximity, Unbranded microsites | "programmatic media, **VSR**, RTE, **RTF** and HER [sic], 3rd party portals like Doximity, unbranded microsites" | PARENT HAS (VSR, RTF omitted; *deliberate* under the scope decision) |
| $23M | "$23M incremental revenue in 10 months" | "$23 million Incremental revenue in 10 months"; body "incremental revenue of $23 million in 10 months" | MATCH |
| 101,160 | "101,160 new writers activated" (verify) | Stat ">101,160 New writers activated"; body "Activated more than 101,160 new writers" | DIFFERS (minor): the parent says **">101,160" / "more than"**. Our verify flag ("101160>") came from a scrape artifact; the live figure is clean. |
| **NBRx** | omitted | Stat "130,000 NBRx generated in **12 months**"; body "130,000 new-to-brand prescriptions (NBRx) … within the first **6 months**" | PARENT HAS. The parent conflicts with itself (6 vs 12 months). |
| **TRx** | omitted | Body "generated 56,817 total prescriptions (Rx) within the first 6 months" | PARENT HAS. NBRx 130,000 > total Rx 56,817 is impossible; keep both out until the parent is corrected. |
| Title | "$23M incremental revenue …" | Parent title leads on NBRx ("drives new-to-brand prescriptions") | DIFFERS (acceptable, given the NBRx inconsistency) |
| Other outcome | — | "Increase reach and improve HCP experiences with the launch of complete omnichannel engagements" | PARENT HAS (qualitative) |

### 2.4 multiple-sclerosis-launch-whitespace
**Parent:** https://www.indegene.com/insights/case-studies/indegene-drives-specialty-neurology-product-sales-in-whitespace-area · PDF read. Status: **live**.

| Field | Ours | Parent (verbatim) | Class |
|---|---|---|---|
| Client | "Global pharmaceutical company" | "a global pharmaceutical giant developing leading neurology products for relapsing forms of multiple sclerosis" | MATCH |
| TA / stage | Neurology / Launch | "The product was new to the market" | MATCH |
| Challenge: 3 segments, 28% cost | yes | "drive Rx from 3 underperforming segments … did not interact or prescribe … low face-to-face interactions … treated 3 or fewer patients"; "Reduce sales and marketing cost which was at 28% of the total revenue post launch" | MATCH |
| Challenge: pilot | "Pilot coordinated non-personal promotion with the whitespace audience" | "Pilot test the effectiveness of **tele, video detailing**, and coordinate nonpersonal initiatives on whitespace audience" | PARENT HAS *(deliberate scope generalization)* |
| Channels | Email, Brand microsites, Social | "automated direct emails, brand microsites, social media, and **on-demand concierge**"; "Developed a **Click-to-talk** feature" | PARENT HAS *(deliberate)* |
| CRM / MA | "Integrated CRM and marketing automation" | "Integrated an omnipresence CRM and marketing automation suite that enabled call conversion and automated campaigns" | MATCH |
| 1.8M | "about 1.8 million HCPs at NPI level" | "about 1.8 million HCPs (NPI level)" | MATCH |
| 12% | "12% incremental Rx growth vs control in the 6-month pilot" | "6-month test group showed 12% incremental Rx growth versus the control group" | MATCH |
| $87M | "$87M incremental revenue over 24 months" | Stat "$87 million Incremental sales"; body "$87 million incremental revenue for the specialty product in 24 months" | MATCH. Method not stated on parent; verify flag stands. |
| 9.5x | "9.5x ROI" | "reduced the overall sales and marketing cost to 10.7% delivering 9.5x ROI" | MATCH. The parent ties 9.5x to the cost reduction, not to a control. |
| 28%→10.7% | yes | as above | MATCH |
| 199 / 1,800 | results | Stat "199 New writers activated" (PDF misprints "199%"); body "199 new prescribers were onboarded writing 1,800 prescriptions" | MATCH. The parent makes 199 a headline stat; we do not. |
| Period | 24 months after 6-month pilot | "Extended the 6-month pilot success to 2 years of engagement" | MATCH |

### 2.5 pain-relief-portfolio-market-share
**Parent:** https://www.indegene.com/insights/case-studies/indegene-helps-to-regain-the-market-share-for-mature-pain-relief-portfolio · PDF read. Status: **live**.

| Field | Ours | Parent (verbatim) | Class |
|---|---|---|---|
| Client / TA / stage | Global pharma / Pain & inflammation / Mature | "A global pharmaceutical giant developing anti-inflammatory products … 3 pain relief products" | MATCH |
| Challenge | stabilize share; augment field force | "Stabilize market share for all 3 brands"; "Drive rapid top-line revenue growth by augmenting field force efforts" | MATCH |
| Channels / follow-up | "Live meetings", "HCP follow-up coordinated with the client's field team" | "emails, brand microsites, social media outreach, and live meeting environments, and **fully trained VSLs and MLSs to proactively engage and train HCPs**" | **NOT ON PARENT**. The parent says Indegene-trained VSLs/MLSs engaged HCPs; "client's field team" is our substitution *(deliberate scope rewrite; owner must accept that it changes who did the work)* |
| Gain-share | yes | "Indegene gain-share model extracted maximum potential across 2 years" | MATCH |
| $45M / $16M / $29M | yes | "$45 million Incremental sales"; "$16 million incremental sales in Year 1 … $29 million incremental sales in Year 2" | MATCH |
| 15,900 | "15,900 new HCPs engaged" | Web stat and body "15,900"; **PDF body "15,872 new HCPs over 2 years"** (PDF stat card 15,900) | MATCH to web; the PDF body differs |
| 56,419 / 10,331 | yes | "secured 56,419 new prescriptions through 10,331 new HCPs" | MATCH |
| 133% | "133% Rx growth in 2 years" (verify) | Stat "133% Rx growth in 2 years"; body "Prescriptions grew by 2.3 and 1.9 times weekly" | MATCH (the parent itself does not reconcile 133% with 2.3x/1.9x) |

### 2.6 pediatric-rare-disease-awareness
**Parent:** https://www.indegene.com/insights/case-studies/indegene-raises-awareness-and-diagnoses-rare-diseases-faster · PDF read. Status: **live**.

| Field | Ours | Parent (verbatim) | Class |
|---|---|---|---|
| Client | Global pharma | "a global pharmaceutical company" | MATCH |
| TA | "Rare disease"; "a rare disease in children" | "auto inflammatory rare-diseases in children"; "congenital auto-inflammatory rare disease" | MATCH (we are less specific, which is fine) |
| Challenge | 3 bullets | Same 3 | MATCH |
| Approach | 30,000 HCPs; 13,000+ engaged; HCP Smart Profile; patient and caregiver journeys | Same; "Personalized patient journeys created for faster enrollment"; plus "Improved awareness that helped identify patients and improve writing behaviors of whitespace HCPs" | MATCH / PARENT HAS (last bullet) |
| $7M | "in 12 months" | "$7 million incremental revenue generated in 12 month[s]" | MATCH |
| 13,000+ | "13,000+ high digital-affinity HCPs engaged" | Stat "13K+ HCPs Engaged"; body "over 13,000 high digital affinity HCPs" | MATCH |
| 15% | "15% cost of sales" (verify) | "15% Cost of sales" (no context in HTML or PDF) | MATCH. Verify flag stands. |

### 2.7 metastatic-breast-cancer-reactivation
**Parent:** https://www.indegene.com/insights/case-studies/indegene-reactivates-inactive-hcps-for-a-mature-oncology-drug · PDF read. Status: **live**.

| Field | Ours | Parent (verbatim) | Class |
|---|---|---|---|
| Client / TA | Global pharma / Oncology (mBC), acquired brand | "acquired an oncology brand treating metastatic breast cancer" | MATCH. Legal flag stands. **New risk:** the parent also says "13,300 potential HCP targets within the **NET indications**". mBC plus NET plus "acquired" narrows the product further. |
| Challenge | 3 bullets | "Maximize product revenue and engage the entire universe"; "Create an impactful brand recall by improving content and creative quality"; "Drive more prescriptions from existing and previous writers" | MATCH |
| Hub | "marketing operations hub" | "a marketing **and sales** operation hub" | DIFFERS (minor) |
| Content | "Assets … produced with Indegene's Content team" | "Medical writers and creative teams created compelling assets for each segment" | DIFFERS (wording; existing flag) |
| Channels | Webinars, Email, SEO, Programmatic, "Follow-up by the client's field team" | "through **VSRs, MSLs**, webinars, emails, SEO, programmatic ads, etc." | **NOT ON PARENT** (client field team) / PARENT HAS (VSRs, MSLs) *(deliberate scope rewrite)* |
| Med-info routing | "Medical questions went to the client's medical information process" | Not stated | **NOT ON PARENT** (compliance-driven addition; must stay framed as practice process, not a parent claim) |
| $14.2M | one year | "$14.2 million incremental sales in one year" | MATCH |
| 936 / 5,558 | yes | Web "936 new prescribers … 5,558 prescriptions"; **PDF body "938 new prescribers"** (PDF stat card 936) | MATCH to web; the PDF body differs |
| 20.6% | "above control group" | "positive impact of 20.6% over the control group" | MATCH |
| 43% / 43.6% | yes | "Reactivated inactive writers that accounted for 43% of total Rx (above baseline)"; "Segment 3 … 43.6% above the baseline" | MATCH |
| 80% of target HCPs engaged | — | Stat "80% of target HCPs engaged" | **PARENT HAS** (candidate headline) |
| Self-sustaining | — | "Indegene worked as a self-sustaining partner to limit client burden and infrastructure needs" | PARENT HAS |

### 2.8 restless-legs-syndrome-mature-brand
**Parent:** https://www.indegene.com/insights/case-studies/indegene-revitalizes-sales-for-a-mature-rls-drug · PDF read. Status: **live**.

| Field | Ours | Parent (verbatim) | Class |
|---|---|---|---|
| Client / TA | Global pharma / Neurology | "focused on … immunology and neurology"; "late-stage mature **Parkinson's/RLS** drug" | MATCH |
| Challenge | field moved to launches; stabilize decline | same | MATCH |
| Approach: targets | 1,065 whitespace HCPs | "Identified 1,065 HCP targets in whitespace" | MATCH |
| Approach: model | "Digital Rep Equivalence (DRE) model" | "Rep Equivalence Model across an integrated set of **digital and virtual channels**" | DIFFERS (existing flag); PARENT HAS "virtual channels" *(deliberate)* |
| Content | "with Indegene's Content team" | "Indegene's experienced medical writers and marketers created compelling campaigns" | DIFFERS (wording) |
| NBA | NEXT HCP Journey Optimization | same | MATCH |
| 32% | "32% increase in Rx" | Stat "32% **Avg. monthly Rx growth**"; body "delivered a 32% increase in Rx" | MATCH to body. Label should say "average monthly Rx growth" to match the stat. |
| 8,300 | "8,300 incremental Rx" | Web stat "8,300 Incremental Rx"; **PDF stat "8,300 million Incremental sales"** (PDF error) | MATCH to web |
| Share | 25% / 15% / −14% | "25% increase in the whitespace segment; 15% increase in the **greyspace** segment; 14% decrease among non-Indegene segments" | MATCH. "(partly covered)" is NOT ON PARENT (our gloss; existing flag). Parent spelling "greyspace". |

### 2.9 ppi-mature-brand-revitalization
**Parent:** https://www.indegene.com/insights/case-studies/indegene-revitalizes-mature-ppi-brand-using-proprietary-and-data-driven-approach · PDF © 2024 read. Status: **live**.

| Field | Ours | Parent (verbatim) | Class |
|---|---|---|---|
| Client | "Established PPI brand" | "A two-decades-old brand in a highly competitive Proton Pump Inhibitor (PPI) market" | MATCH |
| Challenge | 3 bullets | same 3 | MATCH |
| Targets | "9,000+" (headline), "9,000" (approach) | Stat "9,000+"; body "Identified 9,000 HCP targets" | MATCH |
| Channels | Email, Programmatic, Paid search, EHR banners | "emails, programmatic ads, paid search, and EHR banners" | MATCH |
| 1,715 / 7,525 | yes | "activation of 1,715 new prescribers, contributing to a total of 7,525 TRx" | MATCH |
| 31,626 | "total prescriptions generated" (verify) | Stat "31,626 total prescriptions" (no scope given) | MATCH. Verify flag stands; the parent does not reconcile it with 7,525. |
| Tactics | retention journeys; pruning; content refresh; geo-targeting | "gratitude and loyalty waves for consistent prescribers"; "non-responders were pruned"; "Regular content revamps"; "Geo-targeting in low-performing regions" | MATCH |

### 2.10 eu-channel-mix-optimization
**Parent:** https://www.indegene.com/insights/case-studies/a-global-pharma-increases-brand-sales-with-indegenes-omnichannel-analytics · PDF read. Status: **live**.

| Field | Ours | Parent (verbatim) | Class |
|---|---|---|---|
| Client / region | Global pharma / EU | "global manufacturer and distributor of medicines across a wide range of therapeutic areas … European Union markets" | MATCH |
| Markets | — | PDF: "3 Brands optimized **across the 10 EU markets**" | PARENT HAS |
| Challenge: sales data | "No HCP-level sales data" | HTML "Unavailability of sales data at an HCP-level"; PDF "available only at **brick-level**" | MATCH |
| Approach | Customer Scoring; Channel Effectiveness; promo mix optimizer; call plans | same four | MATCH |
| 20% | "20% lower marketing spend" | "**~20%↓** Marketing spend" | DIFFERS: the parent shows the figure as approximate ("~"); add "about" or "~" |
| 10% | "10% higher brand sales" | HTML "**~10%↑** Brand sales"; PDF "~10% Brand **revenue**" | DIFFERS: approximate on the parent; the PDF says revenue |
| 3 brands | yes | "3 Brands optimized" | MATCH |

### 2.11 oncology-co-commercialized-launch
**Parent:** https://www.indegene.com/insights/case-studies/indegene-unlocks-360-customer-insights-for-the-launch-of-an-oncology-brand · PDF read. Status: **live**.

| Field | Ours | Parent (verbatim) | Class |
|---|---|---|---|
| Client | "Pharmaceutical companies co-commercializing a launch" | "Two pharmaceutical companies share a licensing agreement to develop and co-commercialize an oncology drug in the United States and outside" | MATCH |
| TA | Oncology | "relapsed or refractory … **diffuse large B-cell lymphoma**" | MATCH. We correctly omit DLBCL: a co-commercialized r/r DLBCL launch is client-identifying, and **the parent already exposes this.** |
| Challenge | 4 bullets | same 4 | MATCH |
| Approach | NEXT Commercial Data Warehouse; personas plus content "with Indegene's Content team"; 3rd-party channels; journeys | same, plus PDF "**Leveraged channel effectiveness modeling** to assess the impact of HCP digital interactions on brand sales" | PARENT HAS (channel effectiveness modeling); "Content team" is NOT ON PARENT (wording) |
| 75K / 12% / 20% | yes | "75K Customer profiles unified"; "12% Average increase in engagement index"; "20% Increase in Next Best Action adoption [PDF: by field force]" | MATCH |
| Funnel | "Higher conversion across funnel stages" | "higher degree of conversion across various stages of the HCP funnel" | MATCH |

---

## 3. Internal library cases (L01–L06): public check

| Our case | Public parent? | Detail | Action |
|---|---|---|---|
| **L02 mid-year-vendor-transition** | **YES. Public now.** https://www.indegene.com/insights/case-studies/indegene-helps-top-10-global-pharma-improve-intake-efficiency-by-65-percent (24 May 2023; PDF © 2023) | Parent: "A **top 10 global pharmaceutical organization** faced challenges in its campaign intake process"; "Indegene successfully completed a midyear transition from the prior vendor, ensuring the marketing campaign schedule remained unaffected"; "optimized existing journeys"; "implemented automated Veeva suggestions based on healthcare professional (HCP) actions". Stats: "**65% improvement in lead intake quality**"; "**40% faster time to market**"; "**25% increase in MAP utilization**". | **The public version wins.** (a) Client: ours "Global life sciences company" → parent "top 10 global pharmaceutical organization" (the parent names no client, so no name exposure, but "top 10" plus the mid-year switch narrows it). (b) 65%: ours "higher intake quality" → parent "improvement in **lead** intake quality" (title says "intake efficiency"). (c) 40%: MATCH, but our "**within 3 months of onboarding**" is NOT ON PARENT. (d) PARENT HAS: 25% MAP utilization. (e) NOT ON PARENT: 0 post-deployment issues, 100% post-go-live quality, 200+ emails, 20+ non-BAU, 10+ improvements, 8 journeys, Ace/Accelerate/Innovate phases, SFMC (parent says only "marketing automation platform (MAP)"), Verso. Keep these deck-only or drop them. The publicity flag can cite the public case for the public subset. |
| L01 campaign-operations-hub-european-markets | **Partial analog, not confirmed** | https://www.indegene.com/insights/case-studies/indegene-boosts-hcp-engagement-by-27-percent-for-a-global-japanese-drugmaker. The PDF describes **EUCAN campaign operations** (Italy, UK, Canada, Belgium) with "taxonomy standardization", "Data warehousing for single-source-of-truth" and "Digital affinity scoring", the same building blocks as our L01 approach. Stats "220% … 40% … 27% … 75% reduction in the cost per conversion". **Descriptor conflict:** public "global Japanese drugmaker" vs ours "Top-10 global pharma". **Exposure risk:** the public page names "Japanese drugmaker", four countries and a quote from the "Head of Digital Excellence, **Global Portfolio Division**". Combined with our "top-10" and "25+ markets", this can identify the client. Other analog: "transforms marketing operations … global biopharma leader" ("98% ↑ improved SLA compliance", SFMC, GDPR consent) vs our ">97% SLA". The numbers differ, so it is not the same case. | Account lead to confirm whether L01 and the 27% case are the same account. If yes, do not link them, and keep "top-10" out of copy. Our >97% / >4/5 / 25+ / 81% figures have no public source. |
| L03 launch-ready-marketing-operations | No public parent | Related public cases with a similar profile: (1) "28% boost in open rates" names a "mid-size pharma company … collaborating with an industry counterpart to add a therapeutic Fc-modified antibody to their oncology portfolio … US and EU" (30% unsubscribes ↓, 28% open rates ↑, 9% conversion ↑). (2) "MarTech expertise … European commercial strategy": "A mid-sized biopharmaceutical company … newly launched product", SFMC plus OneTrust "across 18 European countries", Veeva CRM, "centralized marketing operations hub", "trained over 100 marketers". Our flag forbids naming the joint-venture launch; **if either public case is the same client, the parent already exposes that detail.** Our 50% / 75% / 36% / 18% figures are not public. ("Leapfrog" biotech shows 33% faster TTM / 86% lower cost per touchpoint for a different client.) | Confirm whether either is the same client. Our L03 numbers remain deck-only. |
| L04 segment-led-hcp-journeys | No public parent | No public case with 60K send-outs, a 28% open rate or a 3.2% click rate. (The "28% boost in open rates" case is a relative uplift for an oncology client, not this one.) | Keep as internal. |
| L05 npi-level-media-eye-care-launch | No public parent | Public eye care cases: "eyecare company … brand re-launch" (acquired brand; 20% / 63% / 10%), retired "co-promotion … 3 ophthalmology brands", and "enterprise consent management for a global pharma and medical device company" (European, eye care). None mentions 62,000 HCPs, 8 DMPs, 99.2% match or CTRs. | Keep as internal. The flag to confirm it is not the co-promotion client stands. |
| L06 hcp-consents-paid-social | No public parent | The only LinkedIn case is "social media analytics" (NLP listening for a Switzerland-based drugmaker; 12% / 60% / 70%), not paid social. | Keep as internal. |

---

## 4. Candidates to add (parent cases we do not have)

Ranked by fit to practice offerings. All are live on indegene.com, so publicity is already granted at parent level. Our own publicity flag still applies.

| Priority | Offering | Parent case | Why | Watch-outs |
|---|---|---|---|---|
| **1** | **EventOps** | Driving 44% HCP engagement with an integrated omnichannel event strategy (hcp-customer-journey-and-event-optimization) | The only public events case. Pre-event, event-day and post-event framework in SFMC; "2-click registration"; "QR-enabled consent capture"; "Digital event passports"; outcomes "100% reach", "44% … opening at least one Salesforce Marketing Cloud email and 13% demonstrating deeper engagement", "reduced enrollment time from five minutes to just 30 seconds", "templatized assets reduced campaign creation time and costs by 25%", "33% email open rate, 7.5% click rate, 21% registration rate, and 15% attendance rate", "expanded the approach to two additional country affiliates", "18% growth in HCP opt-ins". | Hybrid / **in-person** events with "Field representatives used QR code-enabled registration". Our flag says "EventOps does not run field events", so frame the practice's role as registration, consent, data and comms. |
| **2** | **Lifecycle Optimization** | Delivering up to 7:1 ROI … white space NPP strategy (boosting-engagement-with-omnichannel-npp) | Mature respiratory brand approaching LOE; "15,000 HCPs across 15 priority territories"; "15 unique journey designs"; "4.7:1 to 7:1 return on investment and a total return of $2.4M from a $597K investment, plus 3,335 incremental scripts (NBRx) measured against a holdout control". This is a **control-based method**, the strongest measurement in the set. | Delivered by **BioPharm Communications** ("an Indegene company") with its "Tandem" model. Attribute accordingly. Uses "1PP and 3PP communications". |
| **3** | Lifecycle Optimization | Driving 50% higher engagement for a mature brand through a KOL-led omnichannel strategy (improve-engagement-for-mature-pharma-brands) | Mature HIV brand; "11.16% increase in prescriptions (BioPharm Analysis) and a 12:1 return on investment (Client Analysis)"; "2,292 total HCP engagements"; open rates "13.7% to 32.4%". Featured on the Lifecycle Optimization solution page. | BioPharm-delivered; includes **direct mail** and **field sales detail aids**. Keep method labels (BioPharm vs client analysis) verbatim. |
| **4** | Lifecycle / Campaign Ops | Boosting prescriptions through personalized formulary engagement (boost-prescriptions-with-omnichannel) | Nephrology; "2,794 engagements from approximately 5,000 providers across digital and print channels"; "3.9% increase in prescribing behavior"; "4:1 return on investment". Featured on the Campaign Operations solution page. | BioPharm-delivered; print channel. |
| **5** | Launch / Marketing Ops | Maximizing HCP Engagement and Field Force Reach for Pharma Launch Success (personalized-hcp-engagement-field-force-reach) | Launch with a limited field force; "C.O.V.E.R. platform"; "51,583 HCP engagements across 38,202 targeted HCPs, achieving a 27.5% engagement rate"; CRM closed loop with MQLs. | Emails sent "on behalf of the assigned sales representative or sales leadership". Check against the 8 Oct 2026 HCP-facing rep scope decision. |
| **6** | Marketing Operations | Indegene transforms marketing operations … global biopharma leader | SFMC plus Veeva integration, GDPR consent, AI send-time optimization; "25%↑ improved open rates", "99% ↑ improved deliverability", "98% ↑ improved SLA compliance". | Do not merge with L01. |
| 7 | Marketing Operations | Indegene helps a large biotech leapfrog the digital maturity curve | Multi-channel service center (content hub, orchestration, automation), "adoption across 31 markets"; "56% … content reuse", "33% Faster time to market", "86% Reduction in campaign cost per touchpoint". | The HTML stat cards on related pages are inconsistent; cite the PDF. |
| 8 | Campaign Ops | 28% boost in open rates (major drug launches); complex campaign challenges (2% / 10.74% / 9%); Improve Campaign Engagement by 25% (Veeva CRM); NEXT Campaign Collaboration (1.3x / 30%); Tealium HCP journeys (5x / 40% / 1.5 weeks) | Solid operations proof points for build, QA, deliverability, consent and journeys. | The 28% case carries client-identifying detail (Fc-modified antibody collaboration). |
| 9 | **Media Planning & Ops** | Indegene Enables a Biopharma Achieve 2x ROI with Data-driven Pharma Marketing Mix Strategy (double-roi-with-pharma-marketing-mix-strategy) | The only public mix / investment case: "2x Return following 40% increase in investment in phone and virtual channels"; "~15–20% ↑ Sales … NEXT Channel Optimization"; "~20% ↑ Potential sales with same investment". | It is MMX analytics, not paid-media buying. **There is no public paid-media or programmatic execution case.** The site has a "Effective Paid Media for Pharma" report only. Our L05/L06 fill that gap but remain unapproved. |
| 10 | **AI Search Optimization** | No GEO / AI-search case exists. Nearest: 83% organic traffic (342% page-1 keywords, 245% top-10), 30% e-commerce organic traffic (38% transactions), 17% / 46% vaccines site, domain authority (167% / 265% / 266%). | Use only as "search heritage", labelled classic SEO. | Do not present SEO results as AI-search results. The solution page (solutions/ai-search-optimization-pharma) links no case study. |
| 11 | AI Content Ops | Transforming Pharmaceutical Creative Development with Agentic AI Co-Creation | "~97% Reduction in creative development timeline (3 days vs. 3 months)", "10x … concepts", "~50% Reduction in concept development cost". | Belongs to AI Content Operations / Agentic AOR. Add only if the practice sells creative. |
| 12 | Consent / data ops | Workato consent validation (85% / 150 h / 20,000+); enterprise consent management (17,000+ HCPs); CIAM (30% / 100%) | Supports L01 and L06 consent stories with public proof. | Partner-branded (Workato, OneTrust, Okta/Auth0). |

---

## 5. Recommended fixes (for case owners; no files edited)

1. **urology**: reword flag `results.3` to: "1.9x incremental ROI is the parent's title metric. The parent page and PDF also headline '20.5x Cumulative ROI' and '~3x New Writers ROI', excluded pending analytics definitions."
2. **type-2-diabetes**: change 101,160 to "more than 101,160" (parent ">101,160"); remove the "101160>" verify note. Keep NBRx/TRx out, and log the parent inconsistency (130,000 NBRx > 56,817 Rx; 6 vs 12 months) for the indegene.com content owner.
3. **eu-channel-mix**: add "about" to the 20% and 10% figures (parent "~20%↓", "~10%↑"). Optionally add "across 10 EU markets" (PDF).
4. **restless-legs**: relabel 32% as "average monthly Rx growth" (parent stat label).
5. **cardiovascular**: the parent shows the 800→300 rep reduction as a headline stat. Record that the $100M and 800→300 numbers are identical to the retired DRE case (strong evidence of one engagement). Stage conflict: the parent says "approaching LOE".
6. **mBC and pain relief**: the parents attribute HCP engagement to Indegene-deployed VSRs/VSLs/MSLs. Our "client's field team" wording changes the fact. The owner must explicitly accept this or reword (e.g. "with HCP follow-up outside the practice's scope"). mBC: consider adding "80% of target HCPs engaged" (parent stat). Note the "NET indications" exposure.
7. **1.8M vs 3.5M**: keep "about 1.8 million HCPs (NPI level)" inside case narratives (parent wording). Use "3.5M+ HCP profiles" only for current-capability claims (source: solutions/campaign-operations-pharma, "3.5M+ HCP profiles informing Tandem").
8. **L02**: re-baseline to the public case (client "top 10 global pharmaceutical organization"; "65% improvement in lead intake quality"; "40% faster time to market"; add "25% increase in MAP utilization"). Remove or keep internal-only the "within 3 months", 0 issues, 100% quality, volumes, phases, SFMC and Verso claims.
9. **Links**: update any `/what-we-think/case-studies/` references to `/insights/case-studies/`. PDF links need the case page as Referer (direct links return 403).
10. **Retired cases**: all four are still public on indegene.com. Our retirement is a practice choice, not a parent removal.
