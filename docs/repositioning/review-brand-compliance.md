# Brand and compliance sign-off review

Reviewer: Brand Director + Compliance. Date: 8 Oct 2026. Build reviewed: `dist/` as served at http://127.0.0.1:4173 (all 38 sitemap URLs plus 404, thanks, cookies, partner-access and the three draft insights). Method: visible text was taken from every built page's `<main>`, plus the header and footer once. Verify flags were kept inline as `[VF: …]`. Every page was checked against `00-client-decisions.md` rows 1–7, the team assumption, `03-architecture.md` (R2, D7, retired scope), `04-copy-deck.md`, `02-brand-copy.md` and `07-compliance.md`.

**Verdict: not ready for sign-off.** There are 4 P0s. Client decision 2 (Content not owned) is breached in five case studies. The retired "managed sales and marketing" scope is still offered on three pages. Fix the P0s and P1s, then re-run this review.

## What passes

- **Decisions 1, 6 and 7.** "Omnichannel Activation" is used throughout. "Tandem" does not appear anywhere. No OCO, OSO or OA appears in visible copy, titles or meta descriptions.
- **Decision 3 (media).** The practice owns planning, buying, trafficking and optimization. It is stated consistently on the media page, the RFP, the 404 page, `/what-we-do/` and the menu.
- **Decision 4 (liaisons).** Liaisons are described only as client-facing: "Your single point of contact between brand teams, agencies and Indegene delivery." That wording is consistent across `/how-we-work/#team`, the RFP and the offering pages. "Virtual rep", "virtual MSL" and "MSL" do not appear in visible copy (they appear only inside verify notes).
- **Decision 5 (AI Search Optimization).** The offering page, the `/what-we-do/` one-liner and the RFP each say "With Indegene's AI search specialists". The FAQ refuses to guarantee placement. Exceptions are listed below (P1-6).
- **Content on the offering pages.** The Campaign Operations, Trust, RFP and AI pages all say new content, medical writing and MLR review operations come from Indegene's Content team. The menu tile "With Indegene's Content team" links out correctly.
- **Medical vs commercial on Activation.** Medical requests and safety reports leave the commercial flow, and the field FAQ says "Do you provide field reps? No."
- **US English.** No British spellings were found. No banned AI-slop vocabulary was found (seamless, leverage, unlock, empower, robust, holistic, end-to-end, transform). No em dashes appear in visible copy.
- **CTA.** "Talk to our team" is used in the header, on every page close and on the offering pages.
- **Confidentiality.** No client or product names appear. Case pages say "Clients are not named for confidentiality."

---

## P0: block launch

### P0-1. Case studies say the practice wrote the content (decision 2)

Five cases credit the practice's own "medical writers", "creative teams" or "content strategy". That breaches decision 2: content is only adapted and routed, with Indegene's Content team. The offering pages and case pages contradict each other.

| URL | Current text | Replacement text | File / key |
|---|---|---|---|
| /case-studies/oncology-dormant-writer-reactivation/ | "Medical writers created campaigns on efficacy, safety, early diagnosis and patient profiles, grounded in clinical data on side-effect mitigation." | "Indegene's Content team created campaigns on efficacy, safety, early diagnosis and patient profiles. We adapted them for each segment and routed them through the client's review." | `content/case-studies.json` → `oncology-dormant-writer-reactivation.approach[1]` (line ~690) |
| /case-studies/ophthalmology-co-promotion/ | "Medical writers and designers created campaigns for each segment using NEXT HCP Journey Optimization insights." | "Campaigns for each segment were created with Indegene's Content team, using NEXT HCP Journey Optimization insights." | `content/case-studies.json` → `ophthalmology-co-promotion.approach[1]` (line ~455) |
| /case-studies/metastatic-breast-cancer-reactivation/ | "Built customized HCP journeys and channel mix; medical writers and creative teams produced assets for each segment." | "Built customized HCP journeys and channel mix. Assets for each segment were produced with Indegene's Content team." | `content/case-studies.json` → `metastatic-breast-cancer-reactivation.approach[2]` (line ~769) |
| /case-studies/restless-legs-syndrome-mature-brand/ | "Medical writers and marketers personalized campaigns for HCPs." | "Campaigns were personalized for each HCP segment from approved content, with Indegene's Content team." | `content/case-studies.json` → `restless-legs-syndrome-mature-brand.approach[2]` (line ~843) |
| /case-studies/dlbcl-launch-360-customer-view/ | "Built a personalized content strategy around HCP personas." | "Defined HCP personas and the content each one needed, with Indegene's Content team." | `content/case-studies.json` → `dlbcl-launch-360-customer-view.approach[1]` (line ~1061) |

If the source cases show these parts were delivered outside the practice, add the same note used for the V cases: `verify: "Content work delivered by Indegene's Content team; confirm the wording."`

### P0-2. The retired "managed sales and marketing" scope is still offered

The architecture (§ retired lines, row `field-virtual-engagement`) removed "virtual sales reps, concierge, lead qualification, managed sales and marketing" from the practice offer. Three pages still sell running a brand's sales. There is no verify flag on two of them.

| URL | Current text | Replacement text | File / key |
|---|---|---|---|
| /how-we-work/ and /rfp/ (Engagement models) | "Managed brand operations: A self-sustaining team plans and runs sales and marketing for selected brands, limiting client infrastructure needs." | "Managed brand operations: Our team plans and runs the omnichannel marketing program for selected brands, alongside the field support you keep." Also add `verify: "Legal to confirm the public description of managed brand operations (compliance P2-11)."` | `content/resources.json` → engagement model `text` (line 84), plus its `verify` key |
| /what-we-do/lifecycle-optimization/ (What you get) | "Managed brand operations: Where it fits, we run a brand's commercial program, including gain-share models." | "Managed brand operations: Where it fits, we run a mature brand's omnichannel marketing program, including on gain-share terms." (keep the flag) | `content/services.json` → `lifecycle-optimization.whatWeDo[5].text` (line 406) |
| /what-we-do/lifecycle-optimization/ (FAQ) | Q: "Can you run a whole brand?" A: "Where it fits, yes. We can run a brand's commercial program, and some programs link fees to results." | Q: "Can you run the whole marketing program for a mature brand?" A: "Where it fits, yes. We plan and run the omnichannel program, and some programs link fees to results. Field coverage stays with your team." | `content/services.json` → `lifecycle-optimization.faq[3]` (line 422) |
| /case-studies/metastatic-breast-cancer-reactivation/ | "Established a marketing and sales operations hub to plan and run the omnichannel strategy." and the snapshot "Managed brand operations (marketing and sales operations hub)" | "Established a marketing operations hub to plan and run the omnichannel strategy." / "Managed brand operations (marketing operations hub)" | `content/case-studies.json` → `metastatic-breast-cancer-reactivation.approach[1]` (line ~768), `.engagementModel` (line ~745) |
| /case-studies/ophthalmology-co-promotion/ (summary, meta description, context) and /case-studies/ index tile | "a pharma company handed sales and marketing of mature ophthalmology and primary-care brands to Indegene" / "It wanted a partner to take over sales and marketing." | "a pharma company handed the omnichannel marketing of mature ophthalmology and primary-care brands to Indegene" / "It wanted a partner to run omnichannel marketing for those brands." Add `verify: "Source says partner took over sales and marketing. Confirm the practice did not provide field sales."` | `content/case-studies.json` → `ophthalmology-co-promotion.summary` (415), `.seoDescription` (481), `.context` (448) |

### P0-3. Medical teams shown following up on promotional programs (medical vs commercial)

Two reactivation cases put the client's medical team in the promotional follow-up path. Medical teams responding proactively to a promotional campaign is a separation breach, and it reads as the old virtual-MSL detail.

| URL | Current text | Replacement text | File / key |
|---|---|---|---|
| /case-studies/oncology-dormant-writer-reactivation/ | Channels: "Follow-up by the client's field and medical teams". Approach: "…with follow-up by the client's field and medical teams." | "Follow-up by the client's field team" / "…with follow-up by the client's field team. Medical questions went to the client's medical information process." | `content/case-studies.json` lines ~666, ~692 |
| /case-studies/metastatic-breast-cancer-reactivation/ | Same two strings | Same replacements | `content/case-studies.json` lines ~743, ~770 |
| /what-we-do/lifecycle-optimization/ (proof card) | "…with follow-up by the client's field and medical teams." | "…with follow-up by the client's field team." | `content/services.json` line 411 |

### P0-4. Gratitude campaigns for prescribers

"Gratitude" campaigns aimed at prescribers based on how much they prescribe read as a reward for prescribing. That is an anti-kickback optics risk, and MLR will reject it.

| URL | Current text | Replacement text | File / key |
|---|---|---|---|
| /what-we-do/lifecycle-optimization/ | "Loyalty waves: Gratitude and loyalty campaigns for consistent prescribers." | "Retention journeys: Approved, educational follow-up for HCPs already treating with the brand." | `content/services.json` → `lifecycle-optimization.whatWeDo[3]` (line 404) |
| /case-studies/ppi-mature-brand-revitalization/ | "Built segment-specific journeys, including gratitude and loyalty waves for consistent prescribers." | "Built segment-specific journeys, including retention journeys for existing prescribers." | `content/case-studies.json` → `ppi-mature-brand-revitalization.approach[2]` (line ~920) |

---

## P1: fix before external review

### P1-1. "On-demand HCP support" and "virtual channels" still stand in for virtual reps

The team assumption retires virtual reps. These generic labels still describe an HCP-facing support service as a channel the practice ran. A flag sits on the case page, but there is none on the home feature.

| URL | Current text | Replacement text | File / key |
|---|---|---|---|
| / (Proof: A featured result) | "We reached them with coordinated email, microsites, social and on-demand HCP support." | "We reached them with coordinated email, brand microsites and social, measured against a control group." | `src/templates/pages-home.mjs` line 100 |
| /case-studies/multiple-sclerosis-launch-whitespace/ | Channels: "On-demand HCP support". Approach: "…automated email, brand microsites, social media and on-demand HCP support." | Delete the channel entry. Approach: "Deployed campaigns through automated email, brand microsites and social media." (keep the V flag) | `content/case-studies.json` lines ~347, ~376 |
| /case-studies/restless-legs-syndrome-mature-brand/ | "Digital and virtual channels (Digital Rep Equivalence model)" / "Orchestrated digital and virtual channels using the Digital Rep Equivalence (DRE) model." | "Digital channels (Digital Rep Equivalence model)" / "Orchestrated digital channels using the Digital Rep Equivalence (DRE) model." | `content/case-studies.json` lines ~819, ~842 |
| /case-studies/specialty-diagnostic-lead-generation/ | Headline label "of detailed HCPs converted to qualified leads". Results: "61% of detailed HCPs converted to qualified, triaged leads." Channels: "Direct outreach to HCP offices" | "of engaged HCPs converted to qualified leads" / "61% of engaged HCPs converted to qualified, triaged leads." / "Outreach to HCP offices (see note)", plus `verify: "Lead qualification was retired from the practice offer. Confirm who did the office outreach."` | `content/case-studies.json` lines ~1106, ~1115, ~1136 |

### P1-2. Indegene Cortex is described four different ways

Product marketing needs one sentence (compliance 07, item 6). Today the site says:

- Home: "helps draft and route the work".
- `/how-we-work/`: "drafts and routes the work". This drops "helps" and overclaims.
- Mega menu and `/ai/` meta description: "supports targeting, content adaptation and agentic workflows".
- System-context drawing on `/what-we-do/marketing-operations/`: routing is "Agentforce workflows", and Cortex supplies "Audiences and next best action".

| URL | Current text | Replacement text | File / key |
|---|---|---|---|
| /how-we-work/#governance | "Indegene Cortex drafts and routes the work. Your teams approve every release, in your review system." | "Indegene Cortex helps draft and route the work. Your teams approve every release, in your review system." | `src/templates/pages-org.mjs` line 273 |
| /how-we-work/ (stage list footnote) | "Indegene Cortex supports the stages marked AI. It drafts and routes the work; people approve each release." | "Indegene Cortex supports the stages marked AI. It helps draft and route the work. People approve each release." | `src/templates/pages-org.mjs` line 203 |
| /ai/ (intro) | "Proprietary AI/ML decides who to reach and what to do next." | "Proprietary AI/ML suggests who to reach and what to do next. Your brand team decides." | `content/ai.json` → `intro` (line 7) |

Then confirm one approved Cortex sentence with product marketing and use it in the menu feature (`src/templates/layout.mjs` line 177), `content/ai.json` `description` and the drawing (`src/templates/drawings.mjs` line 97).

### P1-3. Trademark line is missing on pages that name platforms

These pages name third-party platforms with no trademark line:

- `/` (Salesforce, Adobe, Microsoft, Infobip, Cvent, ON24, SpotMe)
- `/ai/` (Salesforce Agentforce, 6×)
- `/rfp/` (Salesforce Agentforce)
- `/what-we-do/media-planning-operations/` (Doximity)
- `/case-studies/type-2-diabetes-nbrx-whitespace/` (Doximity)
- `/404` (Salesforce Agentforce)

**Fix:** after each platform list, render the shared note: "Product names are trademarks of their respective owners. Their use does not imply endorsement by, or partnership with, those companies unless stated."
- Files: `src/templates/pages-home.mjs` after line 79, `src/templates/pages-services.mjs` (AI page and media channels block), `src/templates/pages-evaluate.mjs`, and the case template in `src/templates/pages-proof.mjs`.
- Also merge the two constants into one. `TRADEMARK_NOTE` in `components.mjs` line 216 says "Product and company names…", while `TM_NOTE` in `pages-services.mjs` line 21 and `pages-org.mjs` line 282 say "Product names…". Use "Product names…" everywhere.

### P1-4. Medical teams placed inside the promotional plan

| URL | Current text | Replacement text | File / key |
|---|---|---|---|
| /who-we-serve/ and /who-we-serve/pharmaceuticals/ (lede and meta description) | "…where field, medical and digital teams need to work from one plan." | "…where field, marketing and digital teams need to work from one plan." | `content/industries.json` lines 11, 13 |
| /how-we-work/ and /rfp/ (Program delivery) | "A defined omnichannel program for a brand or launch, run with your brand and medical teams." | "A defined omnichannel program for a brand or launch, run with your brand and field teams. Your medical, legal and regulatory reviewers approve the content." | `content/resources.json` line 79 |

### P1-5. "Medical affairs" role entry offers a promotional sales conversation (architecture D7)

The mega menu's "By role → Medical affairs" and the `/who-we-serve/` role tile end in "Talk to our team". A practice that runs promotional programs should not invite medical affairs into a sales conversation. D7 allows a tile only if it only links out.

- **Fix:** on the tile, keep the text and the "Medical Affairs at Indegene" link, and remove the "Talk to our team" CTA. In the mega menu, either remove the "Medical affairs" role item or point it to https://www.indegene.com/solutions/medical-affairs-solutions as an external link.
- **Where:** `content/company.json` roles entry `id: "medical"` (line 123), and the role CTA rendering in `src/templates/pages-org.mjs` and `src/templates/layout.mjs` (By role list).

### P1-6. AI Search Optimization has an outcome promise in the menu and tiles, without "with Indegene's AI search specialists"

| URL | Current text | Replacement text | File / key |
|---|---|---|---|
| Mega menu (every page) | "AI Search Optimization: Accurate brand answers in AI search" | "AI Search Optimization: With Indegene's AI search specialists" | `content/offer.json` → `groups[3].items[1].menuDesc` |
| / and /what-we-do/ (tile) | "AI Search Optimization: Accurate answers in AI search" | "AI Search Optimization: How AI answers about your brand, checked" | `content/offer.json` → `groups[3].items[1].title` |
| / and /what-we-do/ (group intro) | "Growth for mature brands, and accurate answers in AI search." | "Growth for mature brands, and a check on what AI search says about them, with Indegene's AI search specialists." | `content/offer.json` → `groups[3].intro` |
| /what-we-do/ai-search-optimization/ | "What changes: We restructure approved content as questions and answers." This conflicts with the FAQ "Rewrites come from Indegene's Content team." | "What changes: With Indegene's Content team, approved content is restructured as questions and answers, through your review." | `content/services.json` line 450 |

### P1-7. Overlap with Data & Analytics

`/what-we-do/marketing-operations/` says "We unify siloed HCP data into one customer view." It also lists "Unified HCP view" as a deliverable, delivered through the NEXT Commercial Data Warehouse. A single customer view and data warehousing are Indegene Data & Analytics territory (R2: "Data, Analytics & AI").

- **Replacement:** "We connect HCP data from CRM, automation and partner sources into the view your campaigns run on, with Indegene's data teams where a warehouse is needed."
- **Where:** `content/services.json` line 316, and the "Unified HCP view" `whatWeDo` text.
- **Flag:** add `verify: "Confirm NEXT Commercial Data Warehouse is practice-delivered, not Indegene Data & Analytics."`

### P1-8. Insight presents "content operations" as the practice's own topic

The insight title "Governed GenAI in content operations" is linked from Campaign Operations. Content operations is the Content team's offering.

- **Replacement title:** "Governed GenAI in campaign operations". Change the meta description the same way.
- **Where:** `content/insights.json` line 108 (title, seoTitle, description).
- **Also on `/ai/`:** "Production-ready. Runs inside content operations, campaign calendars and delivery platforms." → "Production-ready. Runs inside your review process, campaign calendars and delivery platforms." (`content/ai.json` line 106)

### P1-9. Figures that should be removed now, not merely flagged

| URL | Current text | Action | File / key |
|---|---|---|---|
| /case-studies/urology-whitespace-primary-care/ | "Incremental ROI of 1.9x; cumulative ROI of about 20.5x; new-writer ROI of about 3x." | Replace with "Incremental ROI of 1.9x." Analytics hasn't defined the other two, and compliance says 20.5x is not a buyer-recognized measure. | `content/case-studies.json` line 222 |
| /case-studies/type-2-diabetes-nbrx-whitespace/ | "130,000 new-to-brand prescriptions reported (period to be confirmed)." | Delete until the figure is confirmed. NBRx cannot exceed total Rx (56,817), so the published figure is internally impossible. | `content/case-studies.json` line 299 |
| /case-studies/pediatric-rare-disease-awareness/ | "Improved writing behavior among whitespace HCPs." | Delete. The source has no metric, and an unmeasured claim is a promise. | `content/case-studies.json` line 623 |
| /case-studies/cardiovascular-loe-digital-rep-equivalence/ and insight digital-rep-equivalence-explained | "The DRE model showed 300 field representatives, supported by digital channels, delivering the impact of 800." | Replace with "The DRE model showed a much smaller field force, supported by digital channels, delivering the impact of the original one." Field-force size is client-confidential and identifying. | `content/case-studies.json` line 142; `content/insights.json` line 35 |

### P1-10. Engagement-model claims need flags and accurate evidence labels

- **`/how-we-work/` gain-share.** "Gain-share: Fees linked to incremental results over an agreed period." has no legal flag here, though `/what-we-do/lifecycle-optimization/` carries one. Add the same `verify` (compliance P2-11). Where: `content/resources.json` gain-share entry.
- **`/rfp/` evidence claim.** "Each model has been used in a published program unless noted." is not true as written: Embedded specialists has no evidence and no note. Add to that model: "Evidence: not yet in a published case study." Where: `src/templates/pages-evaluate.mjs` line 105 / `content/resources.json`.
- **`/rfp/` vendor pack.** "The seven service lines, six capabilities, engagement models and how a program is run." → "The eight offerings in four groups, the nine-stage lifecycle, engagement models and how a program is run." Where: `content/resources.json` line 15.

### P1-11. Client-identifying detail

- **Case slug.** `/case-studies/dlbcl-launch-360-customer-view/` names the indication (DLBCL) in the URL, although the page itself says only "oncology". A co-commercialized DLBCL launch in the US is a short list. Rename the slug to `oncology-co-commercialized-launch` and add a 301 in `content/redirects.json`. Update `content/offer.json` `groups[2].items[2].href` and `.slug`.
- **Urology client descriptor.** "Client: Major urology brand" is the only snapshot that doesn't follow the "Global pharmaceutical company" pattern. Change it to "Global pharmaceutical company". Where: `content/case-studies.json` line 172.

---

## P2: polish and consistency

| # | URL | Current text | Replacement text | File / key |
|---|---|---|---|---|
| 1 | / | "Always on. Never out of control." | "Always on, with every release approved." | `src/templates/pages-home.mjs` line 73 |
| 2 | Mega menu | Group label "Strategy & Activation" | "Omnichannel Strategy & Activation" (as on home, `/what-we-do/` and the offering eyebrows) | `content/offer.json` → `groups[1].short` |
| 3 | / and /what-we-do/ tiles | Eyebrow "Strategy & Orchestration" | "Omnichannel Strategy & Orchestration" (exact offering name) | `content/offer.json` → `groups[1].items[0].eyebrow` |
| 4 | /contact/ topic list | "Campaigns · Strategy & orchestration · Channel activation · Media · Mature brands · AI search · AI" | Use exact offering names: "Campaign Operations · EventOps · Omnichannel Strategy & Orchestration · Omnichannel Activation · Media Planning & Operations · Marketing Operations · Lifecycle Optimization · AI Search Optimization · AI & Cortex · Something else" | `content/services.json` → each service `short` (e.g. line 433), or have the form use `name` |
| 5 | /rfp/ vs /what-we-do/ai-search-optimization/ | RFP says "Stages 02 · 05 · 09". The offering page says "Runs alongside the lifecycle". | Make the RFP say "Alongside the lifecycle" (stage 05 ties AI search to content, which is not owned) | `content/services.json` line 443 `stages` |
| 6 | /rfp/ vs /what-we-do/lifecycle-optimization/ | RFP says "Stages 01 · 02 · 03 · 07 · 08 · 09". The page says "Uses all nine stages for mature brands". | Pick one. Recommended: page text "Runs at stages 01–03 and 07–09" | `content/services.json` line 380 / lifecycle `stageNote` |
| 7 | /rfp/ (At a glance) | "5 engagement models, including gain-share", sourced "Published programs" | Source label "Engagement models (this page)" | `src/templates/pages-evaluate.mjs` line 77 |
| 8 | /rfp/ checklist | "Technology partners and platforms" | "Platforms we work in" (compliance 07: no implied partnerships) | `content/resources.json` line 145 |
| 9 | /what-we-do/campaign-operations/ | "Prompt Library prompts support build, QA and deployment tasks." | "Pre-validated prompts from the Prompt Library support build, QA and deployment tasks." | `content/services.json` line 28 |
| 10 | /what-we-do/campaign-operations/ | "A liaison turns your brand goals into briefs." | "A client-facing liaison turns your brand goals into briefs." (makes decision 4 explicit on the first mention) | `content/services.json` campaign-operations `team` |
| 11 | /how-we-work/, /ai/, offering pages | Stage 05 name "Content adaptation & review" | "Content adaptation & review routing". "Review" alone reads as if the practice runs MLR review. | `content/lifecycle.json` stage `content` label |
| 12 | /who-we-serve/pharmaceuticals/ | Pain point "MLR and localization drag: Content reaches markets late after review and adaptation." No practice service answers it. | Add an answer line: "We adapt approved content for each market and route it through your review, with Indegene's Content team." | `content/industries.json` line 24 |
| 13 | /eventops/ (proof) | "…with HCP follow-up coordinated alongside the client's field force." | "…with HCP follow-up coordinated with the client's field team." Same fix on the pain-relief case channel "HCP follow-up alongside the client's field force". | `content/services.json` event-operations proof; `content/case-studies.json` pain-relief `channels` / `approach` |
| 14 | /what-we-do/omnichannel-strategy-orchestration/ and /what-we-do/lifecycle-optimization/ | Generic trademark line placed under a list of Indegene IP only (Invisage™, NEXT, DRE…) | "Invisage, NEXT and other named tools are Indegene products." Confirm marks with product marketing (compliance 07, item 9). | `src/templates/pages-services.mjs` `TM_NOTE` usage |
| 15 | /how-we-work/ and /rfp/ (Embedded specialists) | "…for campaign, media, marketing operations or analytics capacity." | "…for campaign, media or marketing operations capacity." Analytics staffing is Indegene Data & Analytics. | `content/resources.json` embedded specialists |
| 16 | /what-we-do/lifecycle-optimization/ | "We keep mature brands growing, including in the years before loss of exclusivity (LOE)." | "We help mature brands keep growing, including in the years before loss of exclusivity (LOE)." (no promised outcome) | `content/services.json` lifecycle `lede` |
| 17 | /what-we-do/ai-search-optimization/ and /ai/ image placeholders | "IMG-10 Content lead reviewing AI-drafted variants" | Brief a non-content image for AI search, e.g. "Specialist reviewing AI assistant answers against approved content". | `content/services.json` `imageId` / `docs/IMAGE-SPECS.md` |
| 18 | /what-we-do/media-planning-operations/ | No proof block. It is the only offering page without one. | Add the urology case (Media Planning & Operations is in its services). | `content/services.json` media `proof` |
| 19 | `content/industries.json` buyers | Unrendered data: "HCP engagement, content operations and launch activation" and "Medical affairs leaders…" | Delete, or align with decisions 2 and D7 so it can't be re-surfaced later. | `content/industries.json` lines 52–58 |
| 20 | /insights/ and links from offering pages | Draft insights ("Draft · not approved") are linked from production pages | Hide the insight links in the production build until each draft is approved. | `src/templates/pages-services.mjs` insight links, `content/insights.json` `status` |

---

## Verify-flag coverage check

- Every case figure shown on home, `/what-we-do/`, offering proof cards, case tiles and case pages carries the publicity flag.
- Every V case carries the 8 Oct scope flag.
- $87M and 9.5x, the 1.8M+ HCP figure, $100M (duplicate), $208.8M, 20.5x, the Indegene parent figures and the analyst citations are all flagged.
- **Gaps:**
  - Home featured MS block: flagged, but the text still carries the virtual-support wording (P1-1).
  - `/how-we-work/` gain-share and managed brand operations: unflagged (P0-2, P1-10).
  - `/rfp/` "20 of 20 top global pharma companies served by Indegene": sourced but unflagged here, though flagged on `/about/`. Add the same Indegene facts flag.
  - `/about/` practice figures "Eight services · Nine lifecycle stages · Three phases": no flag needed.

## Order of work

1. P0-1 to P0-4 (content JSON edits, about 20 strings).
2. P1-2 and P1-3 (template edits for the Cortex wording and the trademark line).
3. P1-1 and P1-4 to P1-11.
4. Rebuild, then re-run this text sweep. Grep for: "medical writ", "sales and marketing", "medical teams", "gratitude", "on-demand HCP support", "virtual channels", "detailed HCPs", and "drafts and routes" without "helps".
