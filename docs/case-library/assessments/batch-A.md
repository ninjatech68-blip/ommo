# Case library assessment: batch A (internal)

**Scope:** 12 source files, 31 cases. DigSer_Global_All, EU_HCP_All, Generic_Global_Email, Marketo_Global_All, Marketo_Global_Email, Multi_Global_All, Omni_EU_All, Omni_Global_All, Omni_Global_All_2, Omni_Global_Email, PaRec_Global_All, Search_Global_All.
**Method:** I read every `txt/<name>.txt` in full. I opened the pptx chart XML for DigSer_Global_All and PaRec_Global_All because the outcome charts there had no text. Chart dates are stored as Excel serial numbers, and I converted them (for example 44470 = Oct 2021).
**Client names** appear only in `client (internal)` lines. Never publish them.

## Summary

| # | id | Short name | Best-fit offering | Evidence | Relevance | Rec. |
|---|----|-----------|-------------------|----------|-----------|------|
| 1 | Marketo_Global_Email#1 | Global Marketo campaign execution hub | campaign-operations, marketing-operations | Medium | High | **Use** |
| 2 | Omni_Global_Email#1 | Email QA governance, iOS 15 readiness, intake standardization | campaign-operations, marketing-operations | Medium-Strong | High | **Use** |
| 3 | Generic_Global_Email#3 | High-complexity medical + commercial HCP journey (NL) | omnichannel-activation, omnichannel-strategy-orchestration | Medium | High | **Use** |
| 4 | DigSer_Global_All#8 | Paid search CTR/CPC vs benchmark (US/UK) | media-planning-operations | Medium-Strong | Med | **Use** (context pending) |
| 5 | EU_HCP_All#1 | EU launch medical + commercial ops hub | marketing-operations, omnichannel-activation | Weak (targets only) | High | Consider |
| 6 | Generic_Global_Email#2 | UK conference promotion journey | event-operations, campaign-operations | Medium | Med-High | Consider |
| 7 | Marketo_Global_All#1 | Marketo HCP revenue-cycle model + Cvent integration | marketing-operations, event-operations | Medium (no baseline) | Med-High | Consider |
| 8 | Omni_EU_All#1 | Rare-disease awareness, EU paid + owned channels | media-planning-operations, omnichannel-activation | Medium (reach only) | Med-High | Consider |
| 9 | Omni_Global_All#2 | Multichannel planning and activation playbook | omnichannel-strategy-orchestration | Weak | Med | Consider |
| 10 | Omni_Global_All#3 | Late-lifecycle brand persona and omnichannel playbook | lifecycle-optimization, omnichannel-strategy-orchestration | Weak | Med-High | Consider |
| 11 | Search_Global_All#1 | France search + display, form submissions | media-planning-operations | Medium (no context) | Med | Consider |
| 12 | DigSer_Global_All#2 | On-page/technical SEO visibility | ai-search-optimization (adjacent) | Medium | Low-Med | Consider (composite) |
| 13 | DigSer_Global_All#4 | US medical information portal rebuild, SEO | ai-search-optimization (adjacent) | Strong | Med | Consider (composite) |
| 14 | DigSer_Global_All#9 | Medical information site SEO | ai-search-optimization (adjacent) | Strong | Med | Consider (composite) |
| 15 | DigSer_Global_All#10 | Disease-awareness site SEO (Slovakia) | ai-search-optimization (adjacent) | Strong (short window) | Low-Med | Consider (composite) |
| 16 | DigSer_Global_All#11 | Site migration traffic recovery (France) | ai-search-optimization (adjacent) | Medium | Low-Med | Consider (composite) |
| 17 | DigSer_Global_All#15 | SEO content optimization process | ai-search-optimization (adjacent) | Medium | Med | Consider |
| 18 | Generic_Global_Email#1 | Simple HCP email journey (Italy) | campaign-operations | Weak-Medium | Low | Do Not Use |
| 19 | Multi_Global_All#1 | Martech blueprint for a mid-size company | marketing-operations | Weak | Med | Do Not Use |
| 20 | Omni_Global_All#1 | Marketing strategy and engagement model workshops | omnichannel-strategy-orchestration | Weak | Med | Do Not Use (fold into #9) |
| 21 | Omni_Global_All#4 | Brand website content analytics | not an owned offering (content) | Weak | Low | Do Not Use |
| 22 | Omni_Global_All_2#1 | "Outside-in" omni campaign-ops strategy | omnichannel-strategy-orchestration, marketing-operations | Weak | Med | Do Not Use |
| 23 | PaRec_Global_All#1 | Clinical-trial patient recruitment | not an owned offering | Medium (inconsistent) | Low | Do Not Use |
| 24 | DigSer_Global_All#1 | SEO traffic and Page 1 footprint | ai-search-optimization (adjacent) | Weak | Low | Do Not Use |
| 25 | DigSer_Global_All#3 | Link hygiene and link building | ai-search-optimization (adjacent) | Medium (2018–20 data) | Low | Do Not Use |
| 26 | DigSer_Global_All#5 | Site architecture and content-gap analysis | ai-search-optimization (adjacent) | Weak | Low | Do Not Use |
| 27 | DigSer_Global_All#6 | 84K impressions, 147 keywords | ai-search-optimization (adjacent) | Weak-Medium | Low | Do Not Use |
| 28 | DigSer_Global_All#7 | Domain rating 40 vs target 38 | ai-search-optimization (adjacent) | Medium | Low | Do Not Use |
| 29 | DigSer_Global_All#12 | Corporate EU site, branded rankings | ai-search-optimization (adjacent) | Medium (2020–21) | Low | Do Not Use |
| 30 | DigSer_Global_All#13 | Disease-awareness site SEO (Italy) | ai-search-optimization (adjacent) | Medium (2020–21) | Low | Do Not Use |
| 31 | DigSer_Global_All#14 | Disease-awareness site SEO (France) | ai-search-optimization (adjacent) | Medium (2020–21) | Low | Do Not Use |

**Counts:** 4 Use, 13 Consider, 14 Do Not Use.

## Cross-batch observations

1. **This batch is operations-run proof. The site's existing cases are commercial-outcome proof.** All 15 cases in `content/case-studies.json` lead with Rx, TRx or revenue results, and 14 of them have `region: null` (in practice US). This batch adds things the site has almost none of:
   - throughput and SLA metrics: campaigns executed, turnaround time, CSAT, escalations, deliverability;
   - multi-market European operations: Germany, France, the Nordics, Italy, the UK, the Netherlands and Slovakia;
   - named platform work: Marketo, Salesforce Marketing Cloud with Einstein Send Time Optimization, Veeva tasks, Cvent, Monday-JIRA, Google Ads.

   This is exactly the "Campaign build/QA/release has thin evidence" gap in the brief.
2. **Known proof gaps:**
   - **Media Planning & Operations:** partly filled by DigSer#8, Search#1 and Omni_EU#1. All three need context (brand type, audience, objective) before they can carry a page.
   - **EventOps:** partly filled by Generic#2 (conference promotion and follow-up) and Marketo_All#1 (Cvent integration). Neither shows running the event itself.
   - **AI Search Optimization:** no case in this batch is about AI answer engines. The 15 DigSer cases are classic SEO and paid search. They can support a "search discoverability foundations" proof point only if the page labels them that way. Do not present them as AI search results.
3. **Metric-integrity issues to resolve before any use:**
   - Marketo_Global_Email: two different figures each for deliverability and cost savings on the same slide.
   - PaRec: 67% vs 50% time saving.
   - DigSer#2: text percentages do not match the chart data.
   - DigSer#4: 183 vs 248 indexed pages.
   - EU_HCP: all its metrics are labelled "Key Outcomes Expected".
   - Search#1: the stated 12% conversion rate does not reconcile with the raw counts.
4. **Template artifacts:**
   - Every slide of Omni_Global_All repeats "Enabled Bulk Upload, Webform, Email , SMS and Preference Centers" under "Client Experiences". It does not relate to the case text and looks like placeholder text.
   - Every slide also carries an unresolved note, "Sai to Confirm, probably AZ". Client identity and figures need confirming with the deck owner.
5. **File-code resolution:**
   - **DigSer** = digital services: SEO and paid search.
   - **PaRec** = patient recruitment (clinical trials). The deck says "patient recruitment" and "study patients".
   - **Search_Global_All** probably belongs to the same deck family as PaRec: same template images, section-numbered slides ("3.2", "4.2"), and form-submission conversion KPIs. This is unconfirmed.
6. **Same-client clusters (internal):**
   - Viatris: Marketo_Global_All, Marketo_Global_Email, Omni_Global_All_2.
   - Amgen: Generic_Global_Email, and probably several DigSer disease-awareness sites. One DigSer case names Amgen.eu outright.
   - Incyte: Omni_Global_Email. It likely overlaps with the IncyteEU email playbook (= SFMC_EU_Email, another batch).
   - Generic#3 (PCSK9i, Netherlands) likely overlaps with "Germany Repatha C360 Case Study.pptx" (not in this batch).

   If several cases from one client appear on the site, the combined detail raises the risk of identifying that client.

---

## Recommended (Use)

### Marketo_Global_Email#1: Engagement Journey, Marketo Campaign Operations for a Global Pharma major
- **id:** Marketo_Global_Email#1 · **year:** © 2021 (slide 1) · **client (internal):** Viatris · **descriptor:** "a global pharma company" (avoid "generics" or "established brands" alongside the market count) · **region:** global, 8+ markets · **therapy area:** not stated
- **Challenge:** The client "was looking for run partner to drive integrated campaign operations on MAP". It wanted to standardize processes, scale operations across markets, improve adoption, and improve journeys and optimization (slide 1).
- **What we did:**
  - Set up a global campaign execution hub.
  - Used a "risk-free migration approach" and in-depth expertise on the marketing automation platform (Marketo).
  - Introduced a campaign briefing template to manage demand.
  - Onboarded more country teams, with liaison to drive adoption.
  - Built cross-channel integrations.
  - Process changes:
    - optimized the number of campaigns by removing redundancy;
    - turned batch-and-blast campaigns into multi-step campaigns with A/B testing;
    - targeted small batches to raise opens;
    - redesigned text-heavy mailers with visuals;
    - implemented RPA for campaign-request notifications.
  - Scale: 400+ campaigns, 8+ markets, 1200K+ emails in 7 months.
- **Capability → offering:** campaign-operations (primary), marketing-operations (platform, intake, RPA).
- **Outcomes (slide 1):**
  - "400+ Campaign Executed"
  - "8+ Markets Onboarded"
  - "1200K+ Email Sent in last 7 months"
  - "0 Escalations"
  - "4.5/5 CSAT Score"
  - "50% Reduction in Campaign TAT"
  - Delivery rate is stated twice, differently: ">95% Email Delivery rate" (header) and ">97% Email Delivery Rate" (outcome panel).
  - Cost savings is stated twice, differently: "40% Cost Savings through Ops Efficiency" (header) and "35% Cost Savings through Ops Efficiency" (outcome panel).
  - **Evidence: Medium.** There is a timeframe for email volume, but no baseline for TAT or cost, and the figures conflict.
- **Relevance:** **High.** Marketing-ops leaders and procurement evaluators buy exactly this: a run partner, SLAs, CSAT, scale across markets, TAT.
- **Distinctiveness:** It is the only case in the batch, and on the site, with run-model throughput metrics. It overlaps with Omni_Global_Email#1 (also a campaign-ops run model with CSAT 4.5/5), and the two make a strong pair. No overlap with existing site cases.
- **Story strength:** Good problem → solution → outcome arc. **Visuals:**
  - a service-activation roadmap (hub → migration → briefing → market onboarding → integrations);
  - a before/after of the campaign anatomy (batch-and-blast → multi-step with A/B testing);
  - an ops KPI dashboard tile row.
- **Missing info:**
  - Which delivery and cost-savings figures are correct.
  - The baseline and period for TAT and cost.
  - Whether the 7 months is the whole engagement.
  - Team size and model (onshore/offshore).
  - Whether the engagement is still current. The 2021 deck is somewhat old, but the capability is current.
  - Client publicity approval.
- **Recommendation:** **Use.** This is the best available proof for Campaign Operations' "built, checked, released" promise, once the conflicting figures are fixed.
- **Website-gap signals:**
  - The site has no throughput, SLA or CSAT proof, and no Marketo-specific proof.
  - "RPA for request notifications" and the "briefing template" are concrete intake mechanics that the Marketing Operations page can cite.

### Omni_Global_Email#1: Setting Foundation Right for Omnichannel Engagement
- **id:** Omni_Global_Email#1 · **year:** © 2022 (slide 1) · **client (internal):** Incyte · **descriptor:** "a global biopharma company" · **region:** not stated (the related Incyte EU playbook in another batch suggests EU; confirm) · **therapy area:** not stated
- **Challenge:** Three problems:
  - inefficient targeting and segmentation, with no quality and governance controls in asset production;
  - Apple iOS 15 Mail Privacy Protection, Privacy Relay and Hide My Email distorting email metrics;
  - no process standardization, legacy workflow management, and heavy manual intervention and error (slide 1).
- **What we did:**
  - **QA and targeting:**
    - "Reverse targeting brief"
    - seed lists for asset testing
    - a multipoint QA and governance framework
    - Indegene QA and proofing accelerators
  - **iOS 15:**
    - isolated, analyzed and baselined iOS user metrics
    - designed emails for clicks and web traffic
    - emphasized first-party data collection
    - maintained deliverability
  - **Intake:**
    - integrated the client's workflow tool with Indegene's tool ("Monday-JIRA Request Flow")
    - a standardized input playbook
    - a self-check mechanism with acceptance criteria
- **Capability → offering:** campaign-operations (QA and release governance), marketing-operations (intake, workflow integration, measurement integrity).
- **Outcomes (slide 1):**
  - "CSAT Improved from 3/5 to 4.5/5"
  - "0 Issues Reported (since March)"
  - "38% Effort Saving in input acceptance"
  - "24% improvement in Input Quality"
  - "Minimized Impact of IOS 15 on campaign performance metrics" (qualitative)
  - **Evidence: Medium-Strong.** The CSAT has a baseline. The "since March" period has no year or duration, and the 38% and 24% have no baselines.
- **Relevance:** **High.** QA rigor, intake SLAs and privacy-change readiness are core concerns for marketing-ops buyers.
- **Distinctiveness:** It is the only case showing QA governance mechanics (seed lists, multipoint QA) and a privacy-change response (iOS 15). It complements Marketo_Global_Email#1. No overlap with site cases.
- **Story strength:** Three mini problem → solution → result panels. **Visuals:**
  - a QA gate diagram (brief → build → seed-list test → multipoint QA → release);
  - an intake flow (client Monday → Indegene JIRA);
  - a before/after CSAT bar.
- **Missing info:**
  - The year behind "since March", and the campaign or asset volume.
  - Channels beyond email.
  - The platform (likely SFMC, given the related playbook; confirm).
  - The baselines behind 38% and 24%.
  - Region.
- **Recommendation:** **Use.** It directly fills the thin "build/QA/release" evidence. The iOS 15 detail is dated but shows readiness for platform change; reframe it as "privacy changes".
- **Website-gap signals:** The site does not show a QA framework, seed-list testing or tool-to-tool intake integration. It also says nothing on email measurement integrity after Apple MPP.

### Generic_Global_Email#3: Omni-Channel Cx, High Complexity HCP Journey (Netherlands)
- **id:** Generic_Global_Email#3 (slides 4–5) · **year:** © 2023 · **client (internal):** Amgen ("one of the world's largest independent biotechnology companies… recombinant DNA") · **descriptor:** "a global biotechnology company" · **region:** Netherlands · **therapy area:** cardiovascular. PCSK9i in ACS patients plus the Netherlands plus 2023 is identifying, so say "a cardiovascular therapy".
- **Challenge:** "To strengthen HCPs' confidence in using PCSK9i in ACS-patients within 4-6 weeks after a Cardiovascular Event" (slides 4–5).
- **What we did:**
  - Segment-wise personalized content.
  - Medical and commercial teams coordinating on one journey.
  - A channel mix: newsletters, CFEs, Veeva Tasks (field), webpages.
  - Funnel phases: awareness, engagement, consideration.
  - Einstein Send Time Optimization (SFMC).
  - Reminder emails with alternate subject lines.
  - Video content.
- **Capability → offering:** omnichannel-activation (Veeva field tasks, multichannel), omnichannel-strategy-orchestration (segmented funnel journey), campaign-operations.
- **Outcomes (slide 5):**
  - "3000+ Send-Outs"
  - "40% Open Rate (vs. 18% industry standard)"
  - "8.5% Click Rate (vs 3% industry standard)"
  - "700+ Unique Reach"
  - "1.4K+ Interactions"
  - "125+ Lead Generation"
  - "Sending Reminder Emails with a different subject helped boost the open rate by an additional 11%"
  - "83% videos were watched for at least 3/4 of the video duration and 86% HCPs watched at least one video for 3/4 or more"
  - **Evidence: Medium.** It has benchmark comparisons, but the benchmark source is unnamed, there is no timeframe, "lead" is undefined, and there is no business outcome.
- **Relevance:** **High.** It is a multichannel, medical-plus-commercial journey with field integration in an EU market, which matches the activation offering.
- **Distinctiveness:**
  - The only case showing medical and commercial co-orchestration and Veeva task triggering.
  - Clear "complexity tier" framing, with Italy (simple) and UK (medium) as siblings.
  - Overlaps with Generic#1 and #2 (same client and deck), and probably with the Germany Repatha C360 deck (other batch).
  - Site overlap: the cardiovascular cases on the site are US Rx-outcome cases, so this one is complementary, not duplicative.
- **Story strength:** Moderate. The goal and approach are clear, but the outcome is engagement, not behavior. **Visuals:**
  - a journey map across newsletter, CFE, Veeva task and web;
  - a benchmark comparison bar;
  - a "simple / medium / high complexity" tier graphic built from all three Generic cases.
- **Missing info:**
  - The campaign period.
  - The benchmark source.
  - What counts as a "lead".
  - HCP universe size (700+ unique reach out of how many?).
  - Any downstream field or Rx signal.
  - Publicity approval.
- **Recommendation:** **Use.** It is the strongest EU omnichannel-activation example with benchmarked engagement. Anonymize the product class.
- **Website-gap signals:**
  - The site has no EU-market activation proof and no medical and commercial co-orchestration proof.
  - The "complexity tier" framing could become a useful explainer on the Campaign Operations page.

### DigSer_Global_All#8: Google Search, Maintaining an Average CTR of 5%
- **id:** DigSer_Global_All#8 (slide 9) · **year:** data Apr '23–May '24 · **client (internal):** not stated · **descriptor:** "a life-sciences brand" (TBC) · **region:** US and UK · **therapy area:** not stated. The age targeting 25–65+ suggests a consumer or patient audience; confirm.
- **Challenge:** Grow paid search traffic through precise keyword targeting, keep CPCs below benchmark, and sustain CTR above benchmark (slide 9).
- **What we did:**
  - Keyword research.
  - Core-keyword targeting.
  - Intelligent bidding.
  - Ad copy.
  - Campaign execution on Google Search in the US and UK.
- **Capability → offering:** media-planning-operations (known proof gap).
- **Outcomes (slide 9):**
  - "5K plus monthly clicks are generated from paid search efforts"
  - "CPC (Cost Per Click) consistently maintained below $0.70"
  - "CTR (Click-Through Rate) exceeding 5%, surpassing industry benchmarks of 3.27%"
  - Benchmarks quoted on the slide: "CTR – 3.27% (US) 3.35% (UK), CPC – $2.69 (US), $2.08 (UK)"
  - Source: Google Ads, Apr '23–May '24.
  - **Evidence: Medium-Strong.** It has a timeframe and a benchmark, but the benchmark source is unnamed and there are no conversions or business outcome.
- **Relevance:** **Med.** It is media-ops proof, but likely a consumer or patient audience, while the site's buyers are HCP and brand marketers. It is still relevant to media planning buyers.
- **Distinctiveness:** It is the only paid search case with a cost-efficiency benchmark. It overlaps with Search_Global_All#1 (paid search) and DigSer#3 ("budget limitation for paid search"). Site cases mention programmatic, but none has paid search metrics.
- **Story strength:** Thin narrative but clean KPIs. **Visuals:** CTR and CPC vs benchmark bars, an ad preview mockup (anonymized), and a 13-month trend.
- **Missing info:**
  - Brand type and audience (HCP or consumer).
  - Objective and conversions.
  - Spend level.
  - The benchmark source (likely a WordStream-type industry report).
  - Whether Indegene planned and bought the media or only ran it.
- **Recommendation:** **Use** once audience and context are confirmed. It is the strongest available media-ops proof.
- **Website-gap signals:** Media Planning & Operations has no case and no stated paid search capability with benchmarks. Search engine marketing is not named on the site.

---

## Consider

### EU_HCP_All#1: Success Story 3, Integrated Medical & Commercial Operations to Support EU Launch for Cardiovascular Brand
- **id:** EU_HCP_All#1 (slide 1) · **year:** © 2021 · **client (internal):** Amarin · **descriptor:** "a US biopharma company launching its cardiovascular brand in Europe". Do not combine the US brand, Germany-first and 2021 details. · **region:** EU; Germany first, then France and the Nordics; "10 new EU markets" · **therapy area:** cardiovascular
- **Challenge:** An established US cardiovascular brand wanted "a centralized medical & commercial operations hub to drive launch excellence in EU markets", starting in Germany (slide 1).
- **What we did:**
  - **Medical operations:** EU-aligned medical content, MRC process alignment, in-house material review support.
  - **Assessment, playbook and SOPs.**
  - **Integrated customer journeys:** email, web, paid ads, webinars.
  - **Germany launch:** campaign execution and content development.
  - **Websites:** European regional and German sites live "in first 4 months", CMS migration.
  - **Consent management.**
  - **Market scale-up:** "Support launch 10 new EU markets – France, NORDICS", with market onboarding and adoption workshops.
- **Capability → offering:** marketing-operations (operations hub, SOPs, consent), omnichannel-activation and campaign-operations (EU campaign execution), event-operations (webinars, minor). Medical content, MRC review and website build are **not owned offerings** (Content team support).
- **Outcomes (slide 1):** All are labelled **"Key Outcomes Expected"**:
  - "2 months Accelerated launch in pilot market"
  - "50% reduced PMO costs (integrated)"
  - "40% faster onboarding for new markets"
  - "70% content reuse during localization"
  - "Personalized Customer engagement"

  The only delivered output stated is "Website go live… in first 4 months".
  - **Evidence: Weak.** These are targets, not results. Publishing them as results would breach the no-invention rule.
- **Relevance:** **High.** Launch operations across many EU markets is a top concern for the audience.
- **Distinctiveness:** It is the only multi-market EU launch-hub case. The site's launch cases (multiple-sclerosis, oncology-co-commercialized) are US and outcome-led. It overlaps with Generic#3 in being EU-focused.
- **Story strength:** Strong setup and scope, but no realized ending. **Visuals:** a hub diagram (Medical Ops + Content & Campaign Activation + Website → Launch → Scale) and a staggered market roll-out map.
- **Missing info:** Realized outcomes for all the expected metrics, how many markets actually launched, the campaign volume, and the team size.
- **Recommendation:** **Consider.** The scope is compelling, but only usable if actual results are obtained. Without them it could at most be an anonymized "how we work" example with no metrics.
- **Website-gap signals:** The site does not show multi-market EU roll-out, consent management or operations-hub proof. Consent management in particular may not be named on the Marketing Operations page; check.

### Generic_Global_Email#2: Omni-Channel Cx, Medium Complexity HCP Journey (UK)
- **id:** Generic_Global_Email#2 (slide 3) · **year:** © 2023 · **client (internal):** Amgen · **descriptor:** "a global biotechnology company" · **region:** United Kingdom · **therapy area:** oncology (bone health)
- **Challenge:** "To maximize the HCP participation for the National Cancer Bone Health Conference" (slide 3). Naming the conference would identify the client; generalize it to "a national oncology conference".
- **What we did:**
  - A pre-event email series teasing the event.
  - Reminders to unengaged HCPs.
  - Add-to-calendar, speaker and agenda details.
  - Post-event follow-up with downloadable participation certificates and extra resources.
- **Capability → offering:** event-operations (known proof gap: event promotion and follow-up), campaign-operations.
- **Outcomes (slide 3):**
  - "200+ HCPs showed interest in the event"
  - "Excellent Click Rate of 8% and CTOR of up to 71%"
  - "Overall 15% open rate vs average open rate of 12% for the UK Market"
  - "By sending the reminder email with a different subject line, the open rate increased by additional 12%"
  - **Evidence: Medium.** It has a market benchmark, but "up to" for CTOR and no timeframe. An 8% click rate against a 15% open rate needs its definitions checked. There is no attendance number, and registrations vs "interest" is unclear.
- **Relevance:** **Med-High.** It is EventOps proof, but email promotion only; the slide shows no event platform or delivery role.
- **Distinctiveness:** It is the only case on event promotion and follow-up (certificates). It overlaps with Generic#1 and #3 (same deck) and with Marketo_All#1 (Cvent events).
- **Story strength:** Clear objective and journey, but the outcome stops at interest, not attendance. **Visuals:** a pre-event → reminder → event → post-event journey timeline.
- **Missing info:**
  - Registrations, attendance and attendance rate.
  - Whether Indegene ran the event platform.
  - Dates and send volume.
  - Metric definitions.
- **Recommendation:** **Consider.** It is a useful EventOps example if attendance figures can be obtained. Otherwise use it inside the composite "complexity tiers" story with Generic#3.
- **Website-gap signals:** EventOps has no case. This shows congress or conference promotion and follow-up journeys, which the EventOps page promises.

### Marketo_Global_All#1: How Indegene Enabled Advanced Modules on Marketo
- **id:** Marketo_Global_All#1 (slide 1) · **year:** © 2021 · **client (internal):** Viatris · **descriptor:** "a global pharma company" · **region:** global, "many regions" · **therapy area:** not stated
- **Challenge:** Two business asks (slide 1):
  - The client needed help moving anonymous HCP records through stages based on a defined score (revenue cycle model).
  - Sales depended on marketing to deliver "an ever-increasing number of events in many regions".
- **What we did:**
  - Built an HCP Revenue Cycle Model that moves records through stages to "WON".
  - Built a lead lifecycle program of smart campaigns.
  - Integrated Cvent with the markets.
  - Built custom configurations and integrations with CMS, CRM, web analytics and third parties.
  - Delivered integrated dashboards.
  - Differentiators listed: QA automation, martech integration, campaign planning and collaboration, demand governance across channels, "Campaign 360 Reporting Analytics".
- **Capability → offering:** marketing-operations (primary: MAP configuration, integrations, dashboards), event-operations (Cvent integration), lifecycle-optimization (HCP lead lifecycle, weak fit).
- **Outcomes (slide 1):**
  - "2% Increase in Conversion Rate"
  - "5% Increase in HCP retention"
  - "12% Increase in Brand Experience"
  - "7% Increase in HCP Engagement"
  - **Evidence: Medium-Weak.** There are no baselines or timeframe, "Brand Experience" is undefined, and it is unclear whether the 2% is relative or in percentage points.
- **Relevance:** **Med-High.** It is platform depth for marketing-ops buyers. HCP lead scoring is less common in pharma, which makes it distinctive but harder to explain.
- **Distinctiveness:** The only case with an HCP lead-scoring and revenue-cycle model and a Cvent integration. It shares a client with Marketo_Global_Email#1; consider merging the two into one Marketo program story.
- **Story strength:** Moderate. **Visuals:** a revenue-cycle stage diagram (anonymous → known → engaged → WON) and an integration architecture (Marketo ↔ Cvent, CRM, CMS, analytics).
- **Missing info:** Baselines and period, metric definitions, the number of events and markets on Cvent, and how "WON" is defined for an HCP.
- **Recommendation:** **Consider.** Merge it into the Marketo_Global_Email#1 story as the "advanced modules" chapter rather than publishing it alone.
- **Website-gap signals:** The site does not mention lead scoring or HCP lifecycle stage models. It does not show Cvent integration work, although Cvent is named on the EventOps page.

### Omni_EU_All#1: Case Study 3, Drive Awareness & Audience Engagement for Rare Disease Brand
- **id:** Omni_EU_All#1 (slides 1–2) · **year:** © 2021 · **client (internal):** BioMarin · **descriptor:** "a rare-disease biotech". Pediatrician + endocrinologist + orthopedics + EU + 2021 can point to a specific product, so drop the specialty list. · **region:** EU, with quick localization for France and Germany · **therapy area:** rare disease (pediatric growth or skeletal, inferred from specialties; do not state)
- **Challenge:**
  - A very small patient population and a narrow target HCP group.
  - The client needed strategic and execution support for awareness through paid, email, web and third-party channels.
  - It had no data strategy or defined journeys (slide 1).
- **What we did:**
  - A persona-based channel mix.
  - An integrated plan across paid media, social, email, webinars and web.
  - Forecasting and bidding strategy.
  - A KPI and measurement framework.
  - Campaign tagging, tracking and reporting.
  - Customer profiling and 360 insights, enabling next best action.
  - Ad and email copy, plus MLR submission.
  - A short, mid and long-term roadmap: France and Germany localization, consent growth, KOL webinars, HCP portal presence (slide 2).
- **Capability → offering:** media-planning-operations (paid search, social, programmatic, bidding), omnichannel-strategy-orchestration (persona channel mix, KPI framework), omnichannel-activation. Copy and MLR are **not owned**.
- **Outcomes (slide 2):**
  - ">4.5 Mn Impressions: More than 4.5 Million impressions for 110k+ targeted HCPs"
  - ">80% HCP Segment Outreach: Reach to 80% of the HCPs through right channel mix"
  - ">25 Impressions Per HCP"
  - **Evidence: Medium.** These are reach and frequency outputs with no timeframe, engagement or behavior result. Also, "110k+ targeted HCPs" sits oddly with "very small targeted HCP group"; clarify.
- **Relevance:** **Med-High.** Rare disease and EU reach planning matter to the audience.
- **Distinctiveness:**
  - The only case with EU paid media reach and frequency.
  - Overlaps with the site's `pediatric-rare-disease-awareness` ($7M revenue, US-style): same therapy type, possibly the same client. Check that combining the two does not identify the client.
  - Overlaps in batch with DigSer#8 and Search#1 (paid media).
- **Story strength:** Good problem and solution, weak outcome. **Visuals:**
  - the slide 2 impact/effort matrix of channels;
  - a short, mid and long-term roadmap;
  - a reach funnel (110k HCPs → 80% reached → 25 impressions each).
- **Missing info:** Campaign period, spend, engagement (CTR, site visits, consent growth), any diagnosis or referral signal, and whether the EU markets went beyond France and Germany.
- **Recommendation:** **Consider.** It is useful EU media-ops proof if engagement or outcome data and the period can be added.
- **Website-gap signals:** Media Planning & Operations proof is absent. This case also shows forecasting and bidding strategy plus campaign tagging and KPI frameworks, and the site does not show media measurement setup.

### Omni_Global_All#2: Define the path ahead and a standard way to work in new age marketing
- **id:** Omni_Global_All#2 (slide 2) · **year:** © 2023, "Omnichannel Strategy & Planning | 2023" · **client (internal):** unconfirmed. The slide note reads "Sai to Confirm, probably AZ". · **descriptor:** "a large global pharma company" · **region:** global · **therapy area:** n/a (brand-agnostic)
- **Challenge:** "The global commercial excellence team in a large pharmaceutical company was tasked with refining their multichannel strategy – planning and activation framework to ensure standard way of new age marketing" (slide 2).
- **What we did:**
  - Current-state deep-dive interviews.
  - Alignment on the multichannel vision.
  - A co-created playbook covering segment, content, channel and measurement strategy.
  - A roll-out plan with critical success factors for tracking adoption.
- **Capability → offering:** omnichannel-strategy-orchestration.
- **Outcomes (slide 2):** "The brand agnostic multichannel strategy – planning & activation playbook was used as the go-to framework for teams to follow the customer engagement framework." **Evidence: Weak** (adoption claim only). The repeated line "Enabled Bulk Upload, Webform, Email , SMS and Preference Centers" appears to be template residue and should not be quoted.
- **Relevance:** **Med.** Global commercial-excellence buyers care about playbooks, but procurement evaluators want results.
- **Distinctiveness:** Enterprise-level operating-model work. It overlaps heavily with Omni_Global_All#1, Omni_Global_All_2#1 and Multi_Global_All#1, which are all strategy and roadmap engagements with no metrics.
- **Story strength:** Weak outcome. **Visuals:** the playbook framework (segment → content → channel → measurement) and the roll-out with critical success factors.
- **Missing info:** Client confirmation, adoption metrics (number of brands or markets using the playbook), and the duration.
- **Recommendation:** **Consider.** Only as a composite "operating model and playbook" example combined with #1 and #3, and only after adoption numbers are obtained.
- **Website-gap signals:** None beyond what the strategy page likely already states.

### Omni_Global_All#3: Persona identification, definition and socialization for a late lifecycle brand
- **id:** Omni_Global_All#3 (slide 3) · **year:** 2023 · **client (internal):** unconfirmed ("probably AZ") · **descriptor:** "a global pharma company" · **region:** global, with local teams · **therapy area:** not stated
- **Challenge:** "Global pharma major needed support for its late lifecycle brand from stiff generic competition", covering persona workshops and converting the brand plan into an omnichannel plan (slide 3).
- **What we did:**
  - Reviewed materials and strategic imperatives.
  - Aligned with the existing omnichannel and tech capability.
  - Ran working sessions with brand leads to define personas, core touchpoints, and content and channel mapping.
  - Built an omnichannel playbook and socialized it with brand leads.
- **Capability → offering:** lifecycle-optimization (mature brand facing generics), omnichannel-strategy-orchestration.
- **Outcomes (slide 3):** "Local teams were enabled to effectively re-activate brand promotions with minimum effort and the playbook is widely in use." **Evidence: Weak.**
- **Relevance:** **Med-High.** Lifecycle Optimization is an owned offering, and generic-erosion defense is a common need.
- **Distinctiveness:** The playbook-led (strategy-only) approach to a mature brand. Site lifecycle cases (restless-legs, PPI, pain-relief) are execution plus Rx outcomes, so this one adds the planning front end but no proof.
- **Story strength:** Clear problem, weak result. **Visuals:** a persona → touchpoint → content/channel map.
- **Missing info:** Client confirmation, the markets that adopted the playbook, and any re-activation performance data.
- **Recommendation:** **Consider.** It could become a strong lifecycle story only if in-market results from the local re-activations exist.
- **Website-gap signals:** Weak. It suggests lifecycle work can start with persona workshops for local teams.

### Search_Global_All#1: 3.2 France, Creatives & Outcomes
- **id:** Search_Global_All#1 (slide 1) · **year:** © 2021 (template; possibly reused) · **client (internal):** not stated · **descriptor:** TBC · **region:** France · **therapy area:** not stated. The section numbering and form-submission KPIs suggest it is part of the PaRec patient-recruitment deck; unconfirmed.
- **Challenge:** Not stated.
- **What we did:** Google Display ads, Google Search ads and a landing page (creatives shown as images).
- **Capability → offering:** media-planning-operations. If the program is patient recruitment, it is **not an owned offering**.
- **Outcomes (slide 1):**
  - Set A: "Impressions 177K, Clicks 3.8K, Form Submissions 1.7K, CVR 45%"
  - Set B: "Impressions 12Mn, Clicks 18K, Form Submissions 1.9K, CVR 12%"
  - The text extraction does not say which set is Search and which is Display. Logic suggests A = Search, B = Display; confirm in the pptx.
  - 1.9K / 18K = about 10.6%, not 12%; reconcile.
  - **Evidence: Medium.** Funnel counts, but no timeframe, objective, cost or baseline.
- **Relevance:** **Med.** It is media proof, but the audience and purpose are unknown.
- **Distinctiveness:** The only full-funnel paid media case (impressions → clicks → form conversions). It overlaps with DigSer#8 and PaRec#1.
- **Story strength:** Outcome only. **Visuals:** a funnel chart per channel and anonymized ad and landing-page mockups.
- **Missing info:** Everything contextual: client, objective, audience (patient or HCP), period, spend and cost per conversion. Also which set is which channel.
- **Recommendation:** **Consider.** Use only if context confirms a commercial (non-trial) HCP or brand program. If it is trial recruitment, Do Not Use.
- **Website-gap signals:** Media Planning & Operations has no conversion-funnel proof.

### DigSer_Global_All#2: Improving SEO Visibility Through On-Page and Technical Optimization
- **id:** DigSer_Global_All#2 (slide 3) · **year:** chart data Oct 2021–Apr 2022 · **client (internal):** not stated · **descriptor:** "a pharma brand website" · **region / therapy area:** not stated
- **Challenge:** "Low organic SERP visibility"; the client needed the causes found and visibility improved (slide 3).
- **What we did:**
  - Data analysis (GA).
  - Technical factors (SEMrush, GSC).
  - A restoration strategy.
  - Bottleneck identification.
  - Supported the coding team's implementation.
  - Ongoing algorithm and competitor monitoring.
- **Capability → offering:** ai-search-optimization (**adjacent only**: classic SEO, not AI answer visibility).
- **Outcomes (slide 3):**
  - "57% growth in overall ranking keywords"
  - "37% growth in page 1 ranking keywords"
  - "13% growth in organic traffic"
  - The chart data in the pptx shows Page 1 keywords 281 → 401 (+43%) and total organic footprint 2,403 → 3,821 (+59%), Oct '21 → Apr '22. These do not match the text; reconcile.
  - **Evidence: Medium.**
- **Relevance:** **Low-Med.**
- **Distinctiveness:** Generic, and overlaps with DigSer #1, #9 and #10.
- **Story / visuals:** A keyword-growth line chart.
- **Missing info:** Site type, timeframe in the text, and reconciled figures.
- **Recommendation:** **Consider** only as a supporting data point in a composite search-discoverability story.
- **Website-gap signals:** See DigSer#15.

### DigSer_Global_All#4: Redesigning the MedInfo Portal for US-Based Life Sciences
- **id:** DigSer_Global_All#4 (slide 5) · **year:** Jun 2022 → Apr 2024 · **client (internal):** not stated · **descriptor:** "a US life-sciences company's medical information portal" · **region:** US · **therapy area:** not stated
- **Challenge:** The medical information portal needed a revamp to improve organic growth and rankings, indexability, technical SEO health and page load time (slide 5).
- **What we did:**
  - Keyword research.
  - Optimized meta tags with keywords and CTAs.
  - A full technical SEO audit, resolving 64 issues.
  - Internal linking and sitemap updates.
  - Script minification and next-gen image formats.
- **Capability → offering:** ai-search-optimization (adjacent: indexable, structured medical content is a precondition for AI answer visibility; but this case is SEO).
- **Outcomes (slide 5):**
  - "Clicks from 24 to 639" (June '22 → April '24)
  - "Impressions from 1.6K to 7.9K" (1634 → 7951, "improvement over 300%")
  - "Keywords-organic from 48 to 276"
  - "resolving all 64 technical issues and reducing them to 0"
  - Indexed pages are given two ways: "Indexation from 50 to 248 pages", and in the body "growing from 50 to 183 within a year".
  - **Evidence: Strong.** It has a baseline and dates, but the absolute numbers are small and the 183 vs 248 indexed-page figures conflict.
- **Relevance:** **Med.** Medical-information discoverability matters to medical and digital teams, and AI answers draw on this content.
- **Distinctiveness:** The best dated before/after in the SEO set, and the only medical information portal case besides #9.
- **Story / visuals:** Before/after stat tiles and a technical-issues-to-zero bar.
- **Missing info:** Whether Indegene also built the portal, the client type, and any AI search or answer-engine visibility data.
- **Recommendation:** **Consider.** It is the lead case for any "search discoverability" proof on the AI Search Optimization page, labelled honestly as SEO.
- **Website-gap signals:** The site claims AI search capability with no proof. This shows Indegene has a measured search-optimization track record in medical content.

### DigSer_Global_All#9: Improvement in Ranking & Organic Traffic (Medical Info website)
- **id:** DigSer_Global_All#9 (slide 10) · **year:** Nov 2022 → Apr 2024 · **client / descriptor:** not stated; "a medical information website" · **region / therapy area:** not stated
- **Challenge:** "Improve rankings of the Medical Info Website and Improve its traffic" (slide 10).
- **What we did:** On-page SEO, content optimization, technical improvements.
- **Capability → offering:** ai-search-optimization (adjacent).
- **Outcomes (slide 10):**
  - "Monthly traffic grew by 3.21 times (340/month in Nov-22 to 1,093/month in Apr-24)"
  - "Overall ranking keywords observed 274% growth (131 in Nov 22 to 503 in Apr-24)"
  - "Growth in page 1 ranking keywords (19 in Nov-22 to 55 in Apr-24)"
  - Rich results: "Before SEO PAA – 0, Image Result – 2, Sitelinks - 1; After SEO PAA – 20, Image Result -17, Sitelinks - 1"
  - **Evidence: Strong** (dated baseline).
- **Relevance:** **Med.**
- **Distinctiveness:** The "People Also Ask" growth (0 → 20) is the closest proxy in the deck to answer-engine visibility. It overlaps with #4 (medical information portal; possibly the same site, so check).
- **Story / visuals:** A before/after rich-results table and a traffic line.
- **Missing info:** Client, whether this is the same portal as #4, and the period of the engagement.
- **Recommendation:** **Consider** for the composite with #4.
- **Website-gap signals:** As #4.

### DigSer_Global_All#10: Improvement in Website Traffic (Slovak osteoporosis site)
- **id:** DigSer_Global_All#10 (slide 11) · **year:** Sep 2023 → Mar 2024 · **client (internal):** not stated; site named on slide (krehkekosti.sk); likely the same osteoporosis franchise as #11 and #13 · **descriptor:** "a disease-awareness website in Central Europe" · **region:** Slovakia · **therapy area:** osteoporosis (do not combine with the market on the site)
- **Challenge:** Improve rankings and traffic (slide 11).
- **What we did:** On-page SEO and schema, content optimization, technical improvements, off-page SEO.
- **Capability → offering:** ai-search-optimization (adjacent; schema markup is relevant to AI answer visibility).
- **Outcomes (slide 11):**
  - "Organic traffic has increased by 792% from September 2023 (181 sessions) to March 2024 (1,614 sessions)"
  - "In October 2023, overall website traffic surged by 245% compared to September 2023"
  - Page 1 rankings for osteoporosis terms (search volume up to 3,600)
  - "Before SEO Sitelinks – 2, Featured Snippet – 2; After SEO Sitelinks – 10, Featured Snippet- 31"
  - **Evidence: Strong** but over a short 6-month window. The month-one jump of 245% suggests other drivers; check for seasonality or campaigns.
- **Relevance:** **Low-Med.** It is patient-facing awareness.
- **Distinctiveness:** Featured snippets 2 → 31 is the strongest "answer box" signal in the set. Overlaps with #11, #13 and #14.
- **Story / visuals:** A snippet count before/after.
- **Missing info:** Whether paid or other campaigns also drove traffic, and the client.
- **Recommendation:** **Consider** for the composite (featured-snippet proof).
- **Website-gap signals:** As #15.

### DigSer_Global_All#11: Long-term Performance Impact of SEO (French osteoporosis site)
- **id:** DigSer_Global_All#11 (slide 12) · **year:** domain migration Aug 2020; data to Q1 2023 · **client (internal):** not stated; site named (toutsurosteoporose.fr) · **descriptor:** "a disease-awareness website in France" · **region:** France · **therapy area:** osteoporosis
- **Challenge:** Regain traffic and rankings lost in a domain migration (slide 12).
- **What we did:** Migration work (redirects, duplicate content removal, indexing and crawl fixes), on-page SEO, content optimization, technical work, off-page SEO.
- **Capability → offering:** ai-search-optimization (adjacent).
- **Outcomes (slide 12):**
  - "Organic traffic started restoring from 0 to ~200 visits/month within a couple of months of website migration and current Q1 23 traffic is 64X that of Q1 21"
  - "Domain Rating increased to 28 (0 in Oct'2020)"
  - **Evidence: Medium.** The 64X is measured from a post-migration near-zero base.
- **Relevance:** **Low-Med.** Migration risk is relevant to site owners.
- **Distinctiveness:** The only migration-recovery case.
- **Visuals:** A recovery curve.
- **Missing info:** Absolute traffic in Q1 '23, and the client.
- **Recommendation:** **Consider** only as a composite sub-point (migration safeguarding).
- **Website-gap signals:** None for current offerings.

### DigSer_Global_All#15: How we influence content optimization and content structuring (process) + results
- **id:** DigSer_Global_All#15 (slides 16–17) · **year:** © 2022 · **client / descriptor:** "the 'life and science section' of the corporate website", client not stated; "a global pharma corporate website" · **region / therapy area:** n/a
- **Challenge:** Increase the discoverability of the corporate site's science content section (slide 16).
- **What we did:**
  - Gap analysis and benchmarking with 10+ tools (SEMrush, Ahrefs, Screaming Frog, Buzzsumo, Brandwatch, Talkwalker).
  - A content roadmap and calendar.
  - A competitor attack plan.
  - Detailed content briefs for writers.
  - UAT content checks.
  - Optimization of existing articles on 30+ parameters.
  - Trend optimization, backlinking, and content reuse after 6 months.
  - Process stages: Research → Roadmap → Content Briefs → UAT optimization → Live optimization → Content re-use.
- **Capability → offering:** ai-search-optimization (adjacent: content structuring for discoverability). Content writing itself is **not owned** (Content team).
- **Outcomes (slide 17):**
  - "2.5 times increase in organic traffic and 3 times increase in Google ranking within 1 year"
  - "30%-50% more efficiency in the content development time" ("7-12 working days per article" → "5-8 working days per article")
  - "Optimized content contributes 70% in the overall natural traffic and brought 65% of the high authority links in last 8 months"
  - "Average 8k monthly incremental traffic from SEO articles"
  - "110 high authority backlinks from SEO articles"
  - **Evidence: Medium.** It has a timeframe ("within 1 year", "last 8 months") but no dated baseline.
- **Relevance:** **Med.** The process is directly reusable as an AI search optimization method.
- **Distinctiveness:** The only process-and-method case. It shows a pre-, during- and post-development workflow with writers and developers.
- **Story / visuals:** The 6-stage process diagram on slide 16 converts well into a site diagram. Also an optimized vs un-optimized traffic share chart (70/30).
- **Missing info:** Dates, client permission, and whether the process has since been extended to AI answer engines.
- **Recommendation:** **Consider.** It is the best candidate to illustrate *how* the AI Search Optimization offering works, if the AI search specialists confirm the method carries over.
- **Website-gap signals:**
  - The AI Search Optimization page has no method proof.
  - This shows a mature content-discoverability workflow, including the 30–50% faster article development.
  - Signal: the practice (or Indegene digital services) has an SEO and paid search track record that the site does not mention at all. All 15 DigSer cases are absent from the site.

---

## Do Not Use

### Generic_Global_Email#1: Omni-Channel Cx, Simple Complexity HCP Journey (Italy)
- **id:** Generic_Global_Email#1 (slide 2) · **year:** © 2023 · **client (internal):** Amgen · **descriptor:** "a global biotechnology company" · **region:** Italy · **therapy area:** oncology
- **Challenge:** "To reassure safety and underline efficacy outcome in order to overcome fears and skeptical attitude of the Italian HCPs towards the brand" (slide 2).
- **What we did:** Not described on the slide; the Solution text on slide 3 belongs to the UK case. Implied: an email journey.
- **Capability → offering:** campaign-operations.
- **Outcomes (slide 2):** "122 Send Outs", "49% Open Rate", "4.5% Click Rate", "8 Lead Generations". **Evidence: Weak-Medium.** The scale is tiny, with no benchmark or timeframe.
- **Relevance:** **Low** as a standalone case.
- **Distinctiveness:** Only as the "simple" tier in the complexity framing.
- **Missing info:** The solution, the period, and the HCP universe.
- **Recommendation:** **Do Not Use** standalone. It can appear only as the "simple" example in a complexity-tier explainer.
- **Website-gap signals:** None.

### Multi_Global_All#1: Case 1, Design, Define & Enable the Right Multi-Channel Marketing Infrastructure
- **id:** Multi_Global_All#1 (slide 1) · **year:** 2022 ("Beigene |2022|campaign") · **client (internal):** BeiGene. The slide calls it "A US headquartered SMB organization"; check, because that description seems inaccurate. · **descriptor:** "a mid-size biopharma company" · **region:** "regions/markets" · **therapy area:** not stated
- **Challenge:** Evaluate the martech landscape, address critical gaps, and design a data-centric multichannel ecosystem (slide 1).
- **What we did:**
  - A 2-month engagement: vision, as-is maturity, gaps and pain points, to-be capabilities, rationalization roadmap, an omni martech blueprint and activation roadmap, onboarding and adoption.
  - Key observations: no robust consent collection and management, and no infrastructure (marketing automation platform, WCMS) to run brand campaigns.
- **Capability → offering:** marketing-operations, omnichannel-strategy-orchestration.
- **Outcomes (slide 1):** "Fit for purpose, innovative MarTech ecosystem blueprint allowed regions/markets to move at a faster pace in a standardized way". **Evidence: Weak.**
- **Relevance:** **Med.**
- **Distinctiveness:** Low. It overlaps with Omni_Global_All_2#1 and Omni_Global_All#1 and #2.
- **Visuals:** Maturity assessment → blueprint → roadmap.
- **Missing info:** Any implementation results.
- **Recommendation:** **Do Not Use.** It is an advisory deliverable with no measured outcome.
- **Website-gap signals:** The martech assessment and blueprint service may be unnamed on the Marketing Operations page. Evidence is thin.

### Omni_Global_All#1: Setting vision for a great customer experience and developing marketing strategy
- **id:** Omni_Global_All#1 (slide 1) · **year:** 2023 · **client (internal):** unconfirmed ("probably AZ") · **descriptor:** "a Europe-based pharma company" · **region:** Europe, affiliates and regions
- **Challenge:** The client needed a marketing strategy and customer engagement model (slide 1).
- **What we did:** Co-creation workshops, competitor insights, and discovery interviews with affiliates and regions to define the "North Star" for customer engagement and the commercial operations changes needed.
- **Capability → offering:** omnichannel-strategy-orchestration.
- **Outcomes (slide 1):** "The model has helped to create a framework that pulls the affiliate in the same direction but allowed them to still innovate at pace". **Evidence: Weak.**
- **Relevance:** **Med.** **Distinctiveness:** Low; it duplicates Omni_Global_All#2.
- **Missing info:** Client confirmation and adoption or results.
- **Recommendation:** **Do Not Use.** Fold it into the Omni_Global_All#2 composite if that goes ahead.
- **Website-gap signals:** None.

### Omni_Global_All#4: Leveraging analytics to drive website traffic & inform strategy
- **id:** Omni_Global_All#4 (slide 4) · **year:** 2023 · **client (internal):** unconfirmed ("probably AZ")
- **Challenge:** Make sure content resonates with the target audience and is shareable on the brand's social channel (slide 4).
- **What we did:** Keyword research, social listening, content-gap and competitor analysis to inform stories on brand.com, and a portal for HCP interaction.
- **Capability → offering:** **not an owned offering** (content strategy and web). It is marginally adjacent to ai-search-optimization.
- **Outcomes:** "We created a portal that drives deeper interactions with HCPs…" **Evidence: Weak** (no metrics).
- **Relevance / distinctiveness:** Low. It overlaps with DigSer#5 and #15.
- **Recommendation:** **Do Not Use.**
- **Website-gap signals:** None.

### Omni_Global_All_2#1: Case in Point 2, "Outside-In" View Driven Strategy Design for Omni Campaign Operations Transformation
- **id:** Omni_Global_All_2#1 (slide 1). Labelled "Case In Point 2"; only this case is in the file. · **year:** © 2022 · **client (internal):** Viatris · **descriptor:** "a US-headquartered global pharma company" · **region:** global, then a pilot geography
- **Challenge:** Gain insight into customer preferences and behaviors to unlock omnichannel engagement with next-gen data and technology (slide 1).
- **What we did:**
  - A 4-month engagement: as-is tech stack analysis.
  - Findings: fragmented personas across markets, reporting and analytics gaps, and a need for a marketing automation platform.
  - A pilot implementation roadmap.
  - Onboarding workshops for internal and regional alignment.
- **Capability → offering:** omnichannel-strategy-orchestration, marketing-operations.
- **Outcomes (slide 1):** "Dynamic delivery framework & 3 pronged solutions resonated to enhance personalized CX"; "Pilot Success: The client applied the resulting recommendation in selected geography". **Evidence: Weak.**
- **Relevance:** **Med.**
- **Distinctiveness:** It is valuable as the *prequel* to Marketo_Global_Email#1 (same client: strategy → MAP need → global execution hub). If that link is confirmed, a strategy → build → run narrative becomes possible.
- **Missing info:** Confirmation that the Marketo run program followed this strategy work, and the pilot results.
- **Recommendation:** **Do Not Use** standalone. Mention it as the first chapter of the Marketo_Global_Email#1 story if confirmed.
- **Website-gap signals:** A strategy → platform → run continuity story is not evidenced on the site.

### PaRec_Global_All#1: Optimization levers & Outcomes, 67% Less Time in Completing the Targeted Patient Leads
- **id:** PaRec_Global_All#1 (slide 1, section "4.2") · **year:** chart data Jun–Nov 2023 (from pptx chart: monthly leads 197, 463, 700, 499; site referrals 62, 116, 153, 88) · **client (internal):** not stated · **descriptor:** "a clinical-trial sponsor" · **region:** not stated (possibly linked to Search_Global_All France) · **therapy area:** not stated
- **Challenge:** Implied: accelerate patient recruitment for a study that the client had been recruiting slowly.
- **What we did:**
  - Set-up: digital asset creation, approval, translation, training, process set-up, platform integration.
  - Pre-screening and secondary-screening qualification systems ("PS & SS").
  - Competing-trial visibility.
- **Capability → offering:** **not an owned offering** (clinical-trial patient recruitment). It is adjacent to media-planning-operations.
- **Outcomes (slide 1):**
  - "Delivered 50% of the overall study patients in just 4 months whereas client took 2+ years to recruit remaining 50% of the patients"
  - "Reduced overall set-up timelines from 12 weeks to 6 weeks"
  - "Completed 8 months patient recruitment in just 4 months"
  - "deliver the patient recruitment at 60% less per patient recruitment cost"
  - **Evidence: Medium,** but internally inconsistent: the headline says "67% less time", while 8 → 4 months is 50%. Attribution against the client's own recruitment is also unclear.
- **Relevance:** **Low** for this audience (clinical operations, not brand or marketing ops).
- **Distinctiveness:** High within the library, but off-strategy.
- **Missing info:** Study and indication, the cost baseline, and the source of the 67%.
- **Recommendation:** **Do Not Use** on the practice site. Pass it to the relevant Indegene clinical or patient team.
- **Website-gap signals:** None for owned offerings.

### DigSer_Global_All#1: Increasing Traffic and Page 1 Footprint (keyword research, technical fixes, on-page)
- **id:** DigSer_Global_All#1 (slide 2) · **year:** chart data Jan–Apr 2021 vs 2022 · **client (internal):** Sanofi ("We teamed up with Sanofi ITS") · **descriptor:** "a top-10 global pharma company"
- **Challenge:** "Organic traffic is dependent on seasonality and the website is unable to attract/gain new users" (slide 2).
- **What we did:**
  - Analyzed data with SEMrush and Screaming Frog.
  - Identified keyword, technical and on-page opportunities.
  - Aligned with sprint timelines and supported the developers.
  - Quarterly KPI reporting.
- **Capability → offering:** ai-search-optimization (adjacent).
- **Outcomes:** The text is qualitative only: "helped us increase traffic and the website's keyword rankings and gain new users". Chart data in the pptx (Jan–Apr, 2022 vs 2021):
  - organic traffic 2505 vs 1831 (Jan), 1469 vs 1524 (Feb), 1243 vs 1105 (Mar), 1017 vs 890 (Apr);
  - Page 1 footprint 573 vs 353 (Jan) … 427 vs 311 (Apr).

  February traffic was lower year on year. **Evidence: Weak.**
- **Relevance / distinctiveness:** Low; generic.
- **Recommendation:** **Do Not Use.** The outcome is not stated in text and the chart is mixed.
- **Website-gap signals:** None.

### DigSer_Global_All#3: Improving Traffic Through External Link Hygiene & Link Building
- **id:** DigSer_Global_All#3 (slide 4) · **year:** chart data Jul 2018 – May 2020 (from pptx chart serial dates) · **client:** not stated
- **Challenge:** Low organic traffic contribution, and a limited paid search budget (slide 4).
- **What we did:** Link profile hygiene, technical optimization, external link building.
- **Capability → offering:** ai-search-optimization (adjacent).
- **Outcomes (slide 4):**
  - "192% growth in organic traffic"
  - "54 links added"
  - "300% growth in overall ranking keywords"
  - "80% growth in page 1 ranking keywords"
  - The chart shows total keywords falling from 1,098 (Jul '18) to 308 before rising to 2,843 (May '20), and Top-10 keywords ending at 335 vs 336 at the start. The growth figures appear to be measured from the trough (my inference; confirm).
  - **Evidence: Medium** but the baseline is questionable, and the data is 2018–2020.
- **Recommendation:** **Do Not Use.** The data is old and the baseline is ambiguous.
- **Website-gap signals:** None.

### DigSer_Global_All#5: Increasing traffic with Website Architecture & Content Gap Analysis
- **id:** DigSer_Global_All#5 (slide 6) · **year:** not visible · **client (internal):** not stated (flu-awareness websites, with an agency of record) · **descriptor:** "a vaccine-awareness website"
- **What we did:** Keyword and content-gap analysis, a site-architecture recommendation, and implementation with the agency of record.
- **Outcomes (slide 6):** Ranked for "what is the flu" (14,800 searches/month) and "how does the flu spread" (4,400 searches/month); "increased the natural search traffic by double digits". **Evidence: Weak** (no figures).
- **Capability → offering:** ai-search-optimization (adjacent).
- **Distinctiveness:** It shows partnership with another agency (AOR), but there is no proof.
- **Recommendation:** **Do Not Use.**
- **Website-gap signals:** None.

### DigSer_Global_All#6: 84K Google Search Impressions (Jan–May 2024), 147 Keywords
- **id:** DigSer_Global_All#6 (slide 7) · **year:** Mar '23 – May '24 · **client:** not stated
- **Challenge:** The site had been offline, which reduced visibility and technical health (slide 7).
- **What we did:** Keyword research, technical fixes, backlink campaigns, on-page recommendations.
- **Outcomes:** The title claims "84K Google Search Impressions from Jan 2024 to May 2024. Appears for 147 Keywords in Google SERP". The body has no baseline figures. **Evidence: Weak-Medium.**
- **Recommendation:** **Do Not Use.** There is no baseline, and #4 and #9 are stronger.
- **Website-gap signals:** None.

### DigSer_Global_All#7: Surpassing the 2024 Domain Rating target (DR 38 → 40)
- **id:** DigSer_Global_All#7 (slide 8) · **year:** Mar '23 – May '24 · **client:** not stated
- **Outcomes (slide 8):**
  - "The website has achieved a 40-domain rating" against a 2024 target of 38
  - "Built 334 unique high-authority domains backlinks"
  - "30 - 40 links added from high authority websites every month"
  - **Evidence: Medium.** It is measured against a target, but domain rating is a vanity metric for this audience.
- **Capability → offering:** ai-search-optimization (adjacent; authority signals matter for AI citations, but that is not shown here).
- **Recommendation:** **Do Not Use.** Link-building metrics carry little weight with pharma marketing-ops buyers and may raise compliance questions.
- **Website-gap signals:** None.

### DigSer_Global_All#12: Improvement in Website Traffic (EU corporate site)
- **id:** DigSer_Global_All#12 (slide 13) · **year:** Jun 2020 → May 2021 · **client (internal):** Amgen (the slide title names the client's .eu site) · **descriptor:** "a global biotech's European corporate website"
- **Outcomes (slide 13):**
  - "65% growth in monthly organic traffic (623/month in Jun-20 to 1k/month in May-21)"
  - "Overall ranking keywords improved 10 times (101 in Jun-20 to 1,031 in May-21)"
  - Page 1 keywords "1 in Jun-20 to 190 in May-21"
  - Page 1 rankings for branded terms
  - "Post implementation ROI is 4 times from where we started ($2.7K monthly as of now)". The ROI basis is undefined; it is likely equivalent paid-traffic value.
  - **Evidence: Medium.**
- **Recommendation:** **Do Not Use.** The data is from 2020–21, the client is named on the slide, and the ROI is undefined.
- **Website-gap signals:** None.

### DigSer_Global_All#13: Improvement in Website Traffic (Italian osteoporosis site)
- **id:** DigSer_Global_All#13 (slide 14) · **year:** Aug 2020 → Aug 2021 · **client:** not stated; site named on slide (ossafragili.it)
- **Outcomes (slide 14):**
  - "Monthly organic traffic improved 120 times (86/month in Aug-20 to 10K/month in Aug-21)"
  - "299% growth in overall ranking keywords (92 … to 367)"
  - Page 1 "3 … to 67"
  - Page speed "63/100 … to 83/100"
  - "Post implementation ROI is 55 times from where we started ($27K monthly as of now)" (ROI undefined)
  - **Evidence: Medium.**
- **Recommendation:** **Do Not Use.** The data is old, the ROI is undefined, and the case duplicates #10 and #14.
- **Website-gap signals:** None.

### DigSer_Global_All#14: Improvement in Website Traffic (French hypercholesterolemia site)
- **id:** DigSer_Global_All#14 (slide 15) · **year:** SEO started Dec 2020; data Jul 2020 → Aug 2021 · **client:** not stated; site named on slide (hypercholesterolemie.fr)
- **Outcomes (slide 15):**
  - "Monthly traffic grew by 277 times (18/month in Jul-20 to 5k/month in Aug-21)"
  - "293% growth (82 … to 322)" in keywords
  - Page 1 "1 … to 30"
  - Rich results: PAA 0 → 6, Featured Snippet 0 → 1, Image 0 → 4
  - "Post implementation ROI is 287 times from where we started (14K monthly as of now)" (ROI undefined)
  - **Evidence: Medium.** The near-zero baseline inflates the multiples.
- **Recommendation:** **Do Not Use.** The data is old and the multiples could mislead.
- **Website-gap signals:** None.

---

## Batch-level website-gap signals (evidence-backed)

1. **Run-model operations metrics** (TAT, CSAT, escalations, deliverability, campaigns per period, markets onboarded) are absent from the site. Sources: Marketo_Global_Email#1 and Omni_Global_Email#1.
2. **Campaign QA mechanics** (seed lists, multipoint QA, proofing accelerators, acceptance criteria) are not evidenced. Source: Omni_Global_Email#1.
3. **Multi-market EU execution** (staggered launch hub, localization, consent management) is not shown anywhere. 14 of the 15 site cases have no region and the 15th is an analytics case. Sources: EU_HCP_All#1, Generic_Global_Email#2 and #3, Omni_EU_All#1.
4. **Medical and commercial co-orchestration with field (Veeva tasks)** is not evidenced. Source: Generic_Global_Email#3.
5. **Paid search and display performance with benchmarks**, the media proof gap. Sources: DigSer#8, Search#1, Omni_EU#1.
6. **Search discoverability track record** (15 SEO and paid search cases, 2018–2024) is entirely absent. It is the nearest available evidence for AI Search Optimization, but it is not AI search; it needs reframing or new proof from the AI search specialists.
7. **Event promotion and Cvent integration** is the partial EventOps evidence. Sources: Generic#2 and Marketo_All#1.

## Open questions for the deck owners
- Marketo_Global_Email: are the correct figures >95% or >97% delivery, and 40% or 35% cost saving?
- EU_HCP_All: what were the realized values for the four "expected" outcomes?
- Omni_Global_All: who is the client ("Sai to Confirm, probably AZ")? Is the "Enabled Bulk Upload…" line template residue?
- Search_Global_All: which metric set is Search and which is Display? Is this part of the patient-recruitment program?
- PaRec: where does "67% less time" come from?
- DigSer: what is the basis for the "ROI" multiples? Is #9 the same portal as #4? Do the SEO and paid search teams sit within this practice or elsewhere at Indegene?
- Publicity approval status for every Use and Consider case.
