# 03 · Alignment log: practice site vs indegene.com

Editor: content alignment (life-sciences content, compliance, front end). Applied 9–12 Oct 2026 against `01-parent-facts.md` (fetched 9 Oct 2026) and `02-case-studies.md`. The parent case pages for L02, the event case, the NPP case, pain relief, mBC and urology were re-read from indegene.com on 12 Oct 2026 to quote them exactly.

Rule applied: where indegene.com states a fact, the site now matches it (figure, label, timeframe, attribution). Anything the parent does not support was removed, or kept with a visible verify flag that says it is not on indegene.com. No client is named. "Tandem", "OCO", "OSO" and "OA" stay out of visible copy, so wherever the parent's exact label contains "Tandem" the label is shortened and a flag says so.

Verification: `OCO_OUT=align` build passed (51 pages, strict internal links). Unit tests: 32 of 32 passed, including one new test. QA suite against `.out-align`: 131 of 131 passed, including the new source-link check. `00-our-claims.md` was regenerated from the build. `.out-align` was deleted afterwards.

---

## 1. Corporate facts

| Where | Before | After | Parent source |
|---|---|---|---|
| Practice figures on About (`credentials.ocoStats`) | "1.8M+ HCP profiles at NPI level in Indegene's data assets" | Removed from the practice figures. Now shown as **"3.5M+ HCP profiles informing Indegene engagement decisions"** in a separate block, "Indegene data the practice works with", with a source link and a flag. | /solutions/campaign-operations-pharma ("3.5M+ HCP profiles informing Tandem") |
| Same | "80+ countries supported" (shown as a practice figure) | Removed from the practice figures. The parent's "80+ markets operational" is an Indegene figure and already shows in the Indegene trust band. `site.scale`, which is not rendered, now reads "markets operational (Indegene)". | /about/our-story |
| Same, and `site.scale` | "40+ languages" | **Removed.** The figure is not on indegene.com. | not on the parent |
| Trust strip / About org tree (`credentials.stats`) | "20 of 20 top global pharma companies served by Indegene"; "27+ years in life sciences"; "5,500+ Indegene professionals globally" | "20 of 20 · trusted by top 20 global pharma companies"; "27+ · years of life sciences expertise"; "5,500+ · professionals globally"; "80+ · markets operational" | /about/our-story |
| RFP "At a glance" | Hard-coded "20 of 20 top global pharma companies served by Indegene" | Reads from `credentials.stats[0]`, now with a link to indegene.com | /about/our-story |
| ISG badge | "ISG Provider Lens™ Life Sciences Digital Services 2026" | **"Leader in ISG's Provider Lens for Life Sciences Digital Services" (2025)** | /about/recognition |
| Everest Leader badge | "Everest Group's PEAK Matrix® Assessment 2025: …" | "Everest Group's PEAK Matrix Assessment® 2025: Life Sciences AI and Analytics Services for Commercial", with the ® placed where the parent places it | /about/recognition |
| Everest Front-runner badge | "Everest Group, Operationalizing Generative AI in Life Sciences" | "Operationalizing Generative AI Life Sciences - Everest Group" (2025), as the parent writes it | /about/recognition |
| CMMI badge | No year | "CMMI Level 5 Certified" (2026) | /about/recognition |
| ISO / SOC 2 badge, and three sentences (RFP security, Trust security, How we work governance) | "Indegene holds ISO/IEC 27001:2022 and ISO/IEC 27701 certification (BSI), SOC 2 and CMMI Level 5." | A single shared sentence (`certLine` in components.mjs): "Indegene's Technical and Organizational Measures (indegene.com policies) state ISO/IEC 27001:2022 and ISO/IEC 27701:2019 certification by BSI and list SOC 2 among its security audit certifications. CMMI Level 5 appears on Indegene's recognition page." It links to /policies and /about/recognition and carries a flag. | /policies (the TOM PDF returns 403 when linked directly, so the link goes to the policies page) |
| About, "Where programs are delivered" | "Coordinated activation across markets and languages" (flagged) | Heading changed to "Where Indegene works", with two parent facts and source links: "More than 5,500 Indegeons in 11+ countries support commercial, medical, regulatory, and clinical work across 80+ markets." and a list of office cities. The practice delivery-centre placeholder stays. | /careers ; /contact-us |
| Cortex: the four descriptions (ai.json meta description, /ai/ blockquote, mega-menu feature, AI service card and What-we-do "Built on" tile) | Four different wordings ("the context layer for regulated life sciences", "supports targeting…", "AI inside the workflow…") | Every one now uses the Cortex page's lead sentence: **"Indegene Cortex is the context layer that powers how modern life sciences operations run."** The /ai/ meta description is 135 characters. | /platform/cortex |

## 2. Case studies

Every case adapted from indegene.com now has a `parentUrl`. Its page shows **"Source: Indegene case study"** (external link, `rel="noopener"`, screen-reader note "opens indegene.com") with the line "Figures and labels as published on indegene.com." The styling is in `v4-proof.css`. This applies to 14 cases: the 11 original adaptations, L02, and the 2 new cases. The internal-deck cases L01 and L03–L06 have no parent, so they show no link.

| Case | Change (before → after) | Parent |
|---|---|---|
| urology-whitespace-primary-care | Headline: added **"20.5x · cumulative ROI"** with a flag saying it is undefined and not comparable. Results: "Incremental ROI of 1.9x" → "Incremental ROI: 1.9x (the title metric on indegene.com). Cumulative ROI: ~20.5x. New writers ROI: ~3x." Client "Global pharmaceutical company" → "Not described in the published case (a major urology brand)". Titles, menus and the homepage still lead with 1.9x, the parent's title metric. | …/how-indegenes-omnichannel-strategy-transformed-a-urology-brands-market-reach-and-revenue-growth |
| type-2-diabetes-nbrx-whitespace | "101,160" (flagged as a scrape artefact) → **">101,160 new writers activated"**, flag removed. Added the result "More than 101,160 new writers activated." NBRx and TRx stay out because the parent contradicts itself (see §6). | …/indegene-drives-new-to-brand-prescriptions-in-whitespace |
| multiple-sclerosis-launch-whitespace | The figures already matched. The method note now quotes the parent: $87M "in 24 months", with 9.5x ROI tied to cost falling to 10.7% of revenue. Measurement reads "Test group vs control group (6-month pilot); $87M and 9.5x as reported". The 1.8M flags were removed because "about 1.8 million HCPs (NPI level)" is the parent's own case wording. The IP chip now reads "Indegene HCP dataset at NPI level". | …/indegene-drives-specialty-neurology-product-sales-in-whitespace-area |
| cardiovascular-digital-first-transition | 1.8M flags removed (the figure matches the parent case). The IP chip no longer carries a figure. The $100M flag now records the parent evidence that this is the same engagement as the retired DRE case (identical $100M and 800→300). | …/data-driven-omnichannel-strategies-boost-brand-performance |
| eu-channel-mix-optimization | "20%" / "10%" → **"~20%" / "~10%"**. The title, results line, Strategy & Orchestration proof and What-we-do proof tile say "about". A flag notes that the PDF says "brand revenue" and "10 EU markets". | …/a-global-pharma-increases-brand-sales-with-indegenes-omnichannel-analytics |
| restless-legs-syndrome-mature-brand | Headline label "increase in Rx" → **"average monthly Rx growth"** (the parent's stat label). "grayspace (partly covered)" → "greyspace" (parent spelling; the gloss was ours). The approach now quotes the parent: "Rep Equivalence Model across an integrated set of digital and virtual channels", with a flag. Content credit changed from "Indegene's Content team" to "Indegene medical writers and marketers". | …/indegene-revitalizes-sales-for-a-mature-rls-drug |
| pain-relief-portfolio-market-share | **Attribution corrected.** "HCP follow-up coordinated with the client's field team" → "Trained Indegene virtual engagement and medical teams (VSLs and MLSs, as named on indegene.com) proactively engaged and trained HCPs." The channel list changed to match. Owner flag (§5) added. | …/indegene-helps-to-regain-the-market-share-for-mature-pain-relief-portfolio |
| metastatic-breast-cancer-reactivation | **Attribution corrected.** "Follow-up by the client's field team" → "Engaged HCPs through Indegene VSRs and MSLs (as named on indegene.com), webinars, email, SEO and programmatic ads." **Removed** "Medical questions went to the client's medical information process", which is not on the parent. "marketing operations hub" → "marketing and sales operations hub". Content credit changed to "Indegene medical writers and creative teams". Added the parent headline "80% of target HCPs engaged" and the result "Indegene worked as a self-sustaining partner…". Owner flag (§5) added. The legal flag now also notes the parent's "NET indications" exposure, which is not repeated on our page. | …/indegene-reactivates-inactive-hcps-for-a-mature-oncology-drug |
| oncology-co-commercialized-launch | Removed "with Indegene's Content team" (not on the parent). Added the PDF step "channel effectiveness modeling to assess the impact of HCP digital interactions on brand sales". | …/indegene-unlocks-360-customer-insights-for-the-launch-of-an-oncology-brand |
| pediatric-rare-disease-awareness, ppi-mature-brand-revitalization | Figures matched; only `parentUrl` added. The existing flags on 15% cost of sales and 31,626 stay, because the parent leaves both unexplained. | …/indegene-raises-awareness-and-diagnoses-rare-diseases-faster ; …/indegene-revitalizes-mature-ppi-brand-using-proprietary-and-data-driven-approach |
| **mid-year-vendor-transition (L02)** | **Re-baselined to the public case.** Client "Global life sciences company" → "Top-10 global pharmaceutical company". Headline "0 post-deployment issues / 40% within 3 months / 65% higher intake quality" → **"65% improvement in lead intake quality / 40% faster time to market / 25% increase in MAP utilization"**. Title → "Mid-year vendor switch, 65% better lead intake quality". Challenge, approach, delivered and results rewritten from the parent. Removed deck-only claims: 0 issues, 100% quality, 200+ emails, 20+ non-BAU, 10+ improvements, 8 journeys, the Ace/Accelerate/Innovate phases, "within 3 months", and the SFMC and Verso names. The slug is still accurate, so no 301 was needed. The offer cell and the Campaign Operations proof line were updated. | …/indegene-helps-top-10-global-pharma-improve-intake-efficiency-by-65-percent |
| campaign-operations-hub-european-markets (L01) | **Kept, with a note.** The audit rates the parent's "27% … global Japanese drugmaker" case as a partial analog, not confirmed as the same engagement, and the descriptors conflict. A flag asks the account lead to confirm. If it is the same, do not link the two, and drop "top-10". Figures unchanged and flagged as before. | analog: …/indegene-boosts-hcp-engagement-by-27-percent-for-a-global-japanese-drugmaker (not linked) |

**Totals.** Incremental revenue and sales are **$176.2M across five programs** (T2D $23M + MS $87M + pain $45M + rare disease $7M + mBC $14.2M). That is unchanged and re-confirmed: every component matches its parent. The "methods differ; not directly comparable" caveat stays on /case-studies/, /rfp/ and the compendium. The $100M saving is still counted once, outside the total. The NPP case's "$2.4M total return" is a return on spend, not incremental sales, so it stays out of the total (flagged). Case count is 17 → **19**, and therapy areas 9 → **10** (Respiratory added; "Not stated" is excluded from the count in `src/lib/content.mjs`).

## 3. New cases from the parent

| Slug | Parent | Placement | Why |
|---|---|---|---|
| `integrated-hcp-event-framework`: "44% HCP email engagement from an integrated omnichannel event framework" | …/hcp-customer-journey-and-event-optimization | **EventOps featured proof.** It replaces the interim pain-relief proxy; the "An EventOps case study…" placeholder was removed. Services: event-operations, campaign-operations, marketing-operations. | It is the only public events case. Headline figures as on the parent: 44% / 100% / 18% / 25%. Rates are given without the parent's unnamed-benchmark comparison. The in-person QR consent step carries a flag (EventOps does not run field events). |
| `white-space-npp-mature-respiratory`: "Up to 7:1 ROI against a holdout control for a respiratory brand approaching LOE" | …/boosting-engagement-with-omnichannel-npp | Lifecycle Optimization **"also"** tile, replacing mBC. RLS stays featured and keeps the offer cell, so the one-featured-home rule holds. Stage Pre-LOE, which adds a new filter value. | Chosen over the KOL-led HIV case (12:1) and the nephrology case (4:1). It is the only parent lifecycle case measured against a **holdout control**, and the only pre-LOE one. Our three mature-brand cases have neither. It is attributed to "BioPharm Communications, an Indegene company", as the parent does; the operating-model name is withheld. |

Both cases follow the existing schema and anonymization, carry a publicity flag, and have `parentUrl` set.

## 4. Solution pages vs parent solution pages

- **Campaign Operations.** The parent names Veeva and Salesforce Marketing Cloud for campaign operations, so Veeva was added to the platforms list and the FAQ. A second link was added to the content-review block: "Agentic Agency of Record at Indegene" (/solutions/ai-content-operations/agentic-aor). Agentic AOR belongs to Content, so the link is all that was added. Nothing on the page contradicts the parent.
- **AI Search Optimization.** The parent's metric covers presence, precision and prominence. Our baseline already covered the first two, so competitor ranking was added ("how it ranks against competitors"). No parent figures were added. "Share of Algorithm" is still not named, per the earlier practice decision in `needsProof`; see §6.
- **Lifecycle Optimization.** "LOE defense" was added as a deliverable (the parent lists "LOE Defense and Co-Commercialization"), backed by the new NPP case. The existing "Managed brand operations / gain-share" entry already corresponds to the parent's co-commercialization line. No contradictions.
- **Content.** The supporting-capability wording ("New content, medical writing and creative come from Indegene's Content team") is consistent with the parent. No change.
- **Parent figures not imported** (Indegene-wide, not practice proof): 50% faster campaign deployment, 500M interactions, the AI Search 40% / 30% / 2x, and the Agentic AOR 24–72 h / 5× / 40–70%.

## 5. Remaining flags and why

- **Attribution (pain relief, mBC):** "Parent credits Indegene reps/medical staff; confirm the case still belongs on the practice site." The VSL, MLS, VSR and MSL acronyms are kept as the parent writes them; they are not expanded, because the parent does not expand them.
- **Urology 20.5x and ~3x:** shown with the parent's labels, but neither the parent nor analytics defines them.
- **MS $87M and 9.5x:** the method is not stated on the parent.
- **Practice figures 20K+ campaigns and 35+ organisations:** not on indegene.com (flagged as practice figures).
- **3.5M+ label:** shortened from the parent's "…informing Tandem". The persona page's "more than 3 million" is noted in the flag.
- **ISO/SOC 2:** stated only in the TOM document. Scope and report type need information security's confirmation.
- **Recognition usage rights and ISG quadrant/region:** for analyst relations.
- **L02:** publicity confirmation, plus "top-10" narrowing.
- **L01, L03–L06:** internal decks with no public parent. Their unchanged figures remain flagged.
- **Event case:** whose field reps ran the in-person consent capture, and whether the practice delivered the case.
- **NPP case:** BioPharm attribution, and whether it belongs on the practice site.
- **Cardiovascular:** stage conflict (growth vs "approaching LOE") and the 800→300 reduction, which the parent headlines and we keep generalized.

## 6. Owner decisions needed

1. Keep the **pain-relief** and **mBC** cases now that they correctly show Indegene's own HCP-facing teams? Or retire them (301) because the practice does not sell that work?
2. Approve the **event case** as EventOps proof, and confirm the practice's role in it.
3. Approve the **NPP case** (delivered by BioPharm Communications) on the practice site.
4. **L01:** is it the same account as the public "global Japanese drugmaker" case? If yes, drop "top-10".
5. The **3.5M+ label** without the operating-model name, or lift the "Tandem" ban for this label only.
6. **Share of Algorithm:** may the AI Search page use the parent's metric name?
7. **For the indegene.com content owner:** the T2D case contradicts itself (130,000 NBRx "in 12 months" vs "within the first 6 months", and NBRx greater than the 56,817 total Rx), and the persona page says "more than 3 million" HCPs while the solution pages say 3.5M+.

## Files touched

- content/case-studies.json, credentials.json, company.json, site.json, services.json, eventops.json, offer.json, ai.json, insights.json
- src/templates/components.mjs (`certLine`, AI card), pages-org.mjs, pages-evaluate.mjs, pages-services.mjs, pages-proof.mjs, layout.mjs
- src/lib/content.mjs (one-line therapy-area count filter)
- src/assets/css/v4-proof.css
- tests/unit.test.mjs, tests/qa.mjs
- tools/claims-inventory.mjs (`CLAIMS_DIR` env var)
- docs/parent-audit/00-our-claims.md (regenerated)
- docs/CONTENT-STATUS.md was also rewritten by the build: 43 placeholders, 115 flags.
