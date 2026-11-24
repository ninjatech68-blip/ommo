# Inner page banners: copy standard (build log)

**Status:** built, not committed. This round follows the light "ledger" banners in [hero-a-log.md](hero-a-log.md).
**Owner request:** "for some pages, the banner text is too much. we need to fix the content to standardize the banner size and feel."
**Screenshots:** [shots-banner-copy/](shots-banner-copy/) has `before-*` and `after-*` shots of every inner banner at 1440 and 390 px. The same folder holds `before-metrics.json` and `after-metrics.json`, with heights, line counts and every string. Both are made by [shoot-banner-copy.mjs](shoot-banner-copy.mjs).

## The standard

| Part | Rule | How it is checked |
|---|---|---|
| Kicker | Optional, one line, never a repeat of the breadcrumb | — |
| Title (H1) | About 50 characters at most: no more than **2 lines at 1440** and **3 lines at 390** | Title line count in `after-metrics.json` |
| Lede | **One sentence**, about 140 characters at most: 2 lines at 1440, 3 or 4 at 390 | Character count and lede line count |
| Actions | **2 at most**: one button, plus one secondary button or text link | — |
| Ledger | **3 rows at most**. Each value is **2 lines at most** at 1440. A long list shows its first items, in order, that fit in about 48 characters (`fitList()` in `components.mjs`). It never adds facts. | `ddLines` in `after-metrics.json` |
| Height | Within about **480 px on desktop** and **640 px on phones** | `height` in `after-metrics.json` |

Copy rules:
- The meaning and claims stay as they were: no new claims, numbers or facts, and no client names.
- The practice name is written in full: "Omnichannel Marketing & Media Operations".
- US English, in a calm enterprise tone.
- These stay unchanged: SEO titles, meta descriptions, case `cardTitle` and `seoDescription`, and service `oneLiner`.

**Two exceptions, kept on purpose:**
- **What we do** and **Who we serve** keep four ledger rows. These ledgers are navigation lists (jump links and industry links), each row is one line, and both banners are within the caps.
- **How we work, "Your team"** stacks three short role names, so it takes 3 lines. The row is hidden on phones, and the banner is 380 px tall.
  - Joining the names on one line would still take 3 lines.
  - Dropping a name would misstate the team.

## Results

Every inner banner is now within the caps.

| | Pages with a ledger, after | Before |
|---|---|---|
| Desktop | 328–420 px | up to 523 px |
| Phones | 452–629 px | up to 693 px |

The pages called out in the brief:

| Page | Before (1440 / 390) | After (1440 / 390) |
|---|---|---|
| AI | 517 / 661 | **410 / 513** |
| Industry pages | 462 / 671–693 | **410 / 531–629** |
| Case pages (19) | 420–523 on desktop | **420** on desktop, all 19 |

### Banner heights (px, 1440 / 390)

| Page | Before | After | Title lines (1440 / 390) | Lede lines (1440 / 390) |
|---|---|---|---|---|
| `/404.html` | 260 / 249 | 260 / 249 | 1 / 2 | 1 / 2 |
| `/about/` | 365 / 556 | 328 / 472 | 1 / 1 | 2 / 4 |
| `/ai/` | 517 / 661 | 410 / 513 | 2 / 2 | 2 / 4 |
| `/case-studies/` | 385 / 533 | 385 / 465 | 2 / 2 | 2 / 3 |
| `/case-studies/campaign-operations-hub-european-markets/` | 448 / 577 | 420 / 557 | 2 / 2 | 2 / 4 |
| `/case-studies/cardiovascular-digital-first-transition/` | 420 / 577 | 420 / 522 | 2 / 2 | 2 / 4 |
| `/case-studies/eu-channel-mix-optimization/` | 523 / 599 | 420 / 565 | 2 / 3 | 2 / 3 |
| `/case-studies/hcp-consents-paid-social/` | 448 / 522 | 420 / 496 | 2 / 2 | 2 / 3 |
| `/case-studies/integrated-hcp-event-framework/` | 499 / 640 | 420 / 515 | 2 / 3 | 2 / 4 |
| `/case-studies/launch-ready-marketing-operations/` | 499 / 638 | 420 / 565 | 2 / 3 | 2 / 3 |
| `/case-studies/metastatic-breast-cancer-reactivation/` | 471 / 586 | 420 / 516 | 2 / 2 | 2 / 3 |
| `/case-studies/mid-year-vendor-transition/` | 448 / 664 | 420 / 591 | 2 / 3 | 2 / 4 |
| `/case-studies/multiple-sclerosis-launch-whitespace/` | 420 / 557 | 420 / 522 | 2 / 2 | 2 / 4 |
| `/case-studies/npi-level-media-eye-care-launch/` | 448 / 583 | 420 / 557 | 2 / 3 | 2 / 4 |
| `/case-studies/oncology-co-commercialized-launch/` | 471 / 586 | 420 / 496 | 2 / 2 | 2 / 3 |
| `/case-studies/pain-relief-portfolio-market-share/` | 471 / 585 | 420 / 585 | 2 / 3 | 2 / 3 |
| `/case-studies/pediatric-rare-disease-awareness/` | 471 / 573 | 420 / 551 | 2 / 3 | 2 / 3 |
| `/case-studies/ppi-mature-brand-revitalization/` | 471 / 551 | 420 / 516 | 2 / 2 | 2 / 3 |
| `/case-studies/restless-legs-syndrome-mature-brand/` | 420 / 516 | 420 / 516 | 2 / 2 | 2 / 3 |
| `/case-studies/segment-led-hcp-journeys/` | 448 / 624 | 420 / 598 | 2 / 3 | 2 / 4 |
| `/case-studies/type-2-diabetes-nbrx-whitespace/` | 471 / 551 | 420 / 551 | 2 / 3 | 2 / 3 |
| `/case-studies/urology-whitespace-primary-care/` | 471 / 565 | 420 / 496 | 2 / 2 | 2 / 3 |
| `/case-studies/white-space-npp-mature-respiratory/` | 499 / 677 | 420 / 543 | 2 / 2 | 2 / 4 |
| `/cookies/` | 186 / 123 | 186 / 123 | 1 / 1 | 0 / 0 |
| `/eventops/` | 438 / 636 | 410 / 568 | 2 / 3 | 2 / 4 |
| `/how-we-work/` | 380 / 615 | 380 / 567 | 2 / 3 | 2 / 2 |
| `/partner-access/` | 230 / 188 | 230 / 188 | 1 / 1 | 1 / 2 |
| `/rfp/` | 382 / 501 | 382 / 501 | 2 / 2 | 1 / 2 |
| `/thanks/` | 186 / 123 | 186 / 123 | 1 / 1 | 0 / 0 |
| `/trust/` | 380 / 557 | 380 / 535 | 2 / 3 | 2 / 3 |
| `/what-we-do/` | 358 / 535 | 358 / 535 | 1 / 1 | 2 / 3 |
| `/what-we-do/ai-search-optimization/` | 438 / 539 | 410 / 513 | 2 / 2 | 2 / 4 |
| `/what-we-do/campaign-operations/` | 438 / 597 | 410 / 486 | 2 / 2 | 2 / 3 |
| `/what-we-do/lifecycle-optimization/` | 394 / 589 | 358 / 472 | 1 / 1 | 2 / 3 |
| `/what-we-do/marketing-operations/` | 358 / 520 | 358 / 452 | 1 / 1 | 2 / 3 |
| `/what-we-do/media-planning-operations/` | 358 / 527 | 358 / 527 | 1 / 2 | 2 / 3 |
| `/what-we-do/omnichannel-activation/` | 358 / 520 | 358 / 478 | 1 / 1 | 2 / 4 |
| `/what-we-do/omnichannel-strategy-orchestration/` | 458 / 667 | 410 / 533 | 2 / 2 | 2 / 4 |
| `/who-we-serve/` | 380 / 623 | 380 / 623 | 2 / 2 | 2 / 3 |
| `/who-we-serve/animal-health/` | 462 / 601 | 410 / 601 | 2 / 3 | 2 / 3 |
| `/who-we-serve/emerging-biotech/` | 462 / 693 | 410 / 629 | 2 / 3 | 2 / 4 |
| `/who-we-serve/medtech-diagnostics/` | 462 / 670 | 410 / 531 | 2 / 2 | 2 / 4 |
| `/who-we-serve/pharmaceuticals/` | 462 / 671 | 410 / 629 | 2 / 3 | 2 / 4 |

## Wording for review

How to read the table:
- New titles and ledes are in **bold**. The number in brackets is the character count.
- "=" means the field did not change.

These pages are not listed because their copy did not change:
- 404, Cookies, Thank you and Partner portal
- RFP
- What we do
- Media Planning & Operations and Omnichannel Activation
- The restless legs syndrome case

| Page | Old title | New title | Old lede | New lede |
|---|---|---|---|---|
| `/about/` | = | A practice of Indegene (22, unchanged) | Omnichannel Marketing & Media Operations (OMMO) is a practice of Indegene. We run the campaigns, events and media behind life sciences brands, from the plan to the measured result, in the platforms you already use. (214) | **Omnichannel Marketing & Media Operations runs the campaigns, events and media behind life sciences brands, in the platforms you already use.** (140) |
| `/ai/` | AI inside marketing and media operations, powered by Indegene Cortex (68) | **AI inside marketing and media operations** (40) | AI works inside the workflow. Proprietary AI/ML suggests who to reach and what to do next. Your brand team decides. GenAI adapts approved content and speeds up operations tasks. Agentic workflows route the work, with human checkpoints before anything reaches an HCP or patient. (277) | **AI suggests who to reach, adapts approved content and routes the work; your brand team decides before anything reaches an HCP or patient.** (137) |
| `/case-studies/` | = | 19 programs, each with a reported result (40, unchanged) | Programs we ran across launch, whitespace and mature brands. Find one like yours by the service it used, the therapy area or the lifecycle stage. (145) | **Programs across launch, whitespace and mature brands; find one like yours by service, therapy area or lifecycle stage.** (118) |
| `/case-studies/campaign-operations-hub-european-markets/` | = | One campaign operations hub for 25+ markets (43, unchanged) | A global pharma company ran content, campaign and data services in separate silos. We set up one operations hub for campaigns, data and consent across its European markets. (172) | **We set up one operations hub for campaigns, data and consent across the European markets of a global pharma company that ran them in silos.** (139) |
| `/case-studies/cardiovascular-digital-first-transition/` | Cardiovascular brand moves to digital-first and grows TRx 9% (60) | **Digital-first cardiovascular brand grows TRx 9%** (47) | = | unchanged (136) |
| `/case-studies/eu-channel-mix-optimization/` | About 20% lower marketing spend and 10% higher brand sales from channel-mix optimization (88) | **~20% lower marketing spend, 10% higher brand sales** (50) | = | unchanged (109) |
| `/case-studies/hcp-consents-paid-social/` | = | Paid social brings 2.1K HCP consents in 2 months (48, unchanged) | A non-branded neuroscience education platform needed more HCPs to find it. A 2-month LinkedIn program in 7 countries brought 2.1K consented HCPs to its educational content. (172) | **A 2-month LinkedIn program in 7 countries brought 2.1K consented HCPs to a non-branded neuroscience education platform.** (119) |
| `/case-studies/integrated-hcp-event-framework/` | 44% of HCPs opened an email from an integrated omnichannel event framework (74) | **44% of HCPs opened an email from one event framework** (52) | A global pharma company ran HCP events through several vendors, with paper registration and follow-up up to a week late. Indegene connected registration, consent, the event day and follow-up in one framework. (208) | **Indegene connected registration, consent, the event day and follow-up in one framework, replacing several vendors and paper registration.** (137) |
| `/case-studies/launch-ready-marketing-operations/` | Launch-ready marketing operations for a mid-size biopharma (58) | **Launch-ready marketing ops for a mid-size biopharma** (51) | A mid-size biopharma company needed marketing operations ready for its oncology and immunology launches. We set up the platforms, an offshore hub and delivery liaisons, then scaled over 12 months. (196) | **We set up the platforms, an offshore hub and delivery liaisons for oncology and immunology launches, then scaled over 12 months.** (128) |
| `/case-studies/metastatic-breast-cancer-reactivation/` | $14.2M incremental sales and 936 new prescribers for an acquired oncology brand (79) | **$14.2M incremental sales and 936 new prescribers** (48) | = | unchanged (112) |
| `/case-studies/mid-year-vendor-transition/` | = | Mid-year vendor switch, 65% better lead intake quality (54, unchanged) | A top-10 global pharma company had gaps in its campaign intake and was not getting full use from its marketing automation platform. Indegene took over mid-year without moving the campaign schedule, then improved intake and journeys. (232) | **A top-10 global pharma company had campaign intake gaps; we took over mid-year without moving the schedule, then improved intake and journeys.** (142) |
| `/case-studies/multiple-sclerosis-launch-whitespace/` | 12% Rx lift against control for a multiple sclerosis launch (59) | **12% Rx lift against control for an MS launch** (44) | = | unchanged (144) |
| `/case-studies/npi-level-media-eye-care-launch/` | = | NPI-level media for a multi-brand eye care launch (49, unchanged) | A leading pharma company was launching several eye care brands to 62,000 US HCPs. We planned the media, negotiated the audience data and ran NPI-level programmatic and social campaigns. (185) | **We planned the media, negotiated the audience data and ran NPI-level programmatic and social campaigns for a launch to 62,000 US HCPs.** (134) |
| `/case-studies/oncology-co-commercialized-launch/` | 75,000 customer profiles unified for a co-commercialized oncology launch (72) | **75,000 customer profiles unified for a co-launch** (48) | = | unchanged (120) |
| `/case-studies/pain-relief-portfolio-market-share/` | $45M incremental sales over 2 years for a mature pain-relief portfolio (70) | **$45M incremental sales for mature pain-relief brands** (52) | = | unchanged (89) |
| `/case-studies/pediatric-rare-disease-awareness/` | $7M incremental revenue in 12 months for a pediatric rare-disease therapy (73) | **$7M incremental revenue for a pediatric rare-disease therapy** (60) | = | unchanged (110) |
| `/case-studies/ppi-mature-brand-revitalization/` | 1,715 new prescribers for a mature brand in a declining PPI market (66) | **1,715 new prescribers in a declining PPI market** (47) | = | unchanged (114) |
| `/case-studies/segment-led-hcp-journeys/` | = | Segment-led HCP journeys, four waves in 12 months (49, unchanged) | A global biotech company's cardiovascular brand wanted to stay top of mind with HCPs in a major European market. We ran segment-led email journeys in four waves, with the same release checks every wave. (202) | **We ran segment-led email journeys for a cardiovascular brand in a major European market in four waves, with the same release checks every wave.** (143) |
| `/case-studies/type-2-diabetes-nbrx-whitespace/` | $23M incremental revenue in 10 months for a type 2 diabetes brand (65) | **$23M incremental revenue for a type 2 diabetes brand** (52) | = | unchanged (126) |
| `/case-studies/urology-whitespace-primary-care/` | 1.9x incremental ROI and 3,767 new writers for a urology brand moving into primary care (87) | **1.9x incremental ROI and 3,767 new writers** (42) | = | unchanged (129) |
| `/case-studies/white-space-npp-mature-respiratory/` | 4.7–7:1 ROI against a holdout control for a respiratory brand approaching LOE (77) | **4.7–7:1 ROI against a holdout control** (37) | As a mature respiratory brand neared loss of exclusivity and field coverage fell, a whitespace non-personal promotion program kept HCPs engaged between rep calls. (162) | **As a mature respiratory brand neared loss of exclusivity, a whitespace non-personal promotion program kept HCPs engaged between rep calls.** (138) |
| `/eventops/` | = | HCP event operations, from registration to follow-up (52, unchanged) | We run the operations behind webinars, virtual and hybrid events, congress support and speaker programs. Each event connects to the campaigns around it, and engaged HCPs go to your field team. (192) | **We run webinars, virtual and hybrid events, congress support and speaker programs, tied to the campaigns around them and to your field team.** (140) |
| `/how-we-work/` | = | One operating model, from brief to measured result (50, unchanged) | Nine stages, run by one accountable team. Bring us in at one stage, or hand us the whole loop. (94) | **Nine stages run by one accountable team: bring us in at one stage, or hand us the whole loop.** (93) |
| `/trust/` | = | Security, privacy, compliance and responsible AI (48, unchanged) | How we protect data and route content through your review. How we govern AI, and how we keep this website accessible. (117) | **How we protect data, route content through your review, govern AI and keep this website accessible.** (99) |
| `/what-we-do/ai-search-optimization/` | = | AI search monitoring and operations (35, unchanged) | With Indegene's AI search (generative engine optimization, GEO) specialists, we check how AI assistants answer questions about your pharma brand and improve the approved content they draw on. (191) | **With Indegene's AI search specialists, we check how AI assistants answer questions about your brand and improve the approved content they use.** (142) |
| `/what-we-do/campaign-operations/` | = | Campaign build, QA and release operations (41, unchanged) | We brief, build, check and release HCP and patient campaigns for pharma and biotech brands inside your platforms, with the same quality gates on each release. (158) | **We brief, build, check and release HCP and patient campaigns inside your platforms, with the same quality gates on each release.** (128) |
| `/what-we-do/lifecycle-optimization/` | = | Lifecycle Optimization (22, unchanged) | Lifecycle management for mature pharma brands: we help them keep growing, including in the years before loss of exclusivity (LOE), with precise targeting, coordinated digital coverage and results measured against control. (221) | **We help mature pharma brands keep growing, including before loss of exclusivity, with precise targeting and results measured against control.** (141) |
| `/what-we-do/marketing-operations/` | = | Marketing Operations (20, unchanged) | We run HCP marketing operations for life sciences brands: the platforms, data and workflows behind your campaigns, inside the systems you license. (146) | **We run HCP marketing operations: the platforms, data and workflows behind your campaigns, inside the systems you license.** (121) |
| `/what-we-do/omnichannel-strategy-orchestration/` | = | Omnichannel Strategy & Orchestration (36, unchanged) | We set the omnichannel plan for your pharma brand: which HCPs matter, what each should hear next and through which channel, measured against a control group set before anything is built. (186) | **We set your brand's omnichannel plan: which HCPs matter, what each hears next and on which channel, measured against a control set first.** (137) |
| `/who-we-serve/` | = | Pharma, biotech, medtech and animal health teams (48, unchanged) | We run HCP and patient campaigns and events for four life sciences industries. Start with your industry, or with your role. (123) | **We run HCP and patient campaigns and events for four life sciences industries; start with your industry, or with your role.** (123) |
| `/who-we-serve/animal-health/` | Omnichannel marketing and media operations for animal health (60) | **Marketing and media operations for animal health** (48) | = | unchanged (101) |
| `/who-we-serve/emerging-biotech/` | Launch marketing and media operations for emerging biotech (58) | **Launch marketing and media operations for biotech** (49) | For biotechs launching their first or second product without a full commercial infrastructure, where every HCP and every dollar of launch budget counts. (152) | **For biotechs launching their first or second product without a full commercial infrastructure, where every HCP and launch dollar counts.** (136) |
| `/who-we-serve/medtech-diagnostics/` | Omnichannel marketing operations for medtech and diagnostics (60) | **Marketing operations for medtech and diagnostics** (48) | For medtech and diagnostics companies selling into longer, education-led cycles where awareness, reimbursement questions and qualified leads drive growth. (154) | **For medtech and diagnostics teams in longer, education-led cycles, where awareness, reimbursement questions and qualified leads drive growth.** (141) |
| `/who-we-serve/pharmaceuticals/` | Omnichannel marketing and media operations for pharmaceutical brands (68) | **Marketing and media operations for pharma brands** (48) | For pharma companies running launches and in-market brands across many markets, where field, marketing and digital teams need to work from one plan. (148) | **For pharma companies running launches and in-market brands across many markets, where field, marketing and digital teams need one plan.** (135) |

Notes on the wording:
- **Case titles** were shortened by dropping context that the tags, the lede or the ledger already give. Examples: the therapy area, the period ("over 2 years", "in 12 months"), or "for a urology brand moving into primary care".
  - Every figure keeps its qualifier: "against a holdout control", "against control", and "~" in place of the earlier "About".
- **Industry titles** drop "Omnichannel". On the biotech page, "emerging" is dropped too, because the kicker right above says "Emerging biotech".
- **About** no longer says "(OMMO)". It uses the full practice name.
- **Two earlier migrations come first.** Some old values in this table are the new values written by `migrate-final-round.mjs` (the AI headline) and `migrate-case-wording.mjs` (the white-space and event-framework case titles).

## Ledger values shortened (templates, existing content only)

| Page | Before | After |
|---|---|---|
| About: Parent company | Indegene plus two Indegene stats (4 lines) | Indegene. The stats are still in the About credentials band. |
| AI: Who decides | "…keep authority over release decisions." (3 lines) | "Brand, medical and market teams decide what is released." This is the Trust Center's sentence, read from `trust.json`. |
| Case studies hub: Brand stages | The five stage names (3 lines) | "5 brand stages". The stage filter lists them. |
| Cases: Channels | The first four channels (up to 5 lines) | `fitList`: the first channels that fit in two lines |
| Services and EventOps: Lifecycle stages | Two full names (3 lines), or 4–6 short names | 1 stage: its full name<br>2–3 stages: short names ("07 Go live · 08 Field")<br>4 or more: ranges ("Stages 01–03 and 07–09") |
| Services: Runs inside / Channels | Every tool (up to 8 lines) | `fitList` capped at about 36 characters: the build expands the first "HCP" on a page to "healthcare professional (HCP)", which makes the value longer |
| Industry: Where we usually start | One service per line (up to 5 lines) | 2 services or fewer: full names<br>3 or more: short names ("Strategy · Lifecycle · Activation") |
| Industry: Pressures we hear | Every pressure (up to 5 lines) | Shown only when the whole list fits in two lines, which today is Animal health only. Elsewhere the row is left out rather than cut short; the pressures appear in the "What we hear" band right below. |
| How we work: Phases | Phase name and stage range, one per line (3 lines) | "Plan · Build & release · Run & measure" |
| Trust: Certifications | "ISO/IEC 27001:2022 and ISO/IEC 27701:2019 (BSI)" plus "CMMI Level 5" (3 lines) | "ISO/IEC 27001, ISO/IEC 27701, CMMI Level 5". The years and BSI are in the certifications band below. |
| RFP | 4 rows | 3 rows. "Parent company" was dropped, along with its mention in the footnote. The Indegene figure is still on the page, in the ratings band. |

No CSS or layout changed.

## Where each string lives

| Banner | Title source | Lede source |
|---|---|---|
| AI | `ai.json` `headline` | `ai.json` `intro` |
| EventOps | `eventops.json` `headline` | `eventops.json` `intro` |
| Service pages | `services.json` `h1`, or `name` when there is no `h1` | `services.json` `intro` |
| Industry pages | `industries.json` `h1`; the kicker is `name` | `industries.json` `intro` |
| Case pages | `case-studies.json` `title` | `case-studies.json` `summary` |
| What we do, Who we serve, How we work, About | Template literals in `pages-services.mjs` and `pages-org.mjs` | Template literals; the industry and stage counts are derived |
| Case studies hub, Outcomes, Insights | Template literals in `pages-proof.mjs`; the case count is derived | Template literals |
| Trust, RFP, Thank you, Partner portal, 404, Cookies | Template literals in `pages-evaluate.mjs` | Template literals |

## Migration

`scripts/migrate-banner-copy.mjs` follows the pattern of `migrate-case-wording.mjs`:
- **36 exact replacements** of whole field values, each keyed by document, item slug and field.
- **Documents covered:** `ai`, `eventops`, `services`, `industries` and `case-studies`.
- **Applied to** both `draft_json` and `published_json`.
- **One `content.migrate` audit row**, written only when something changed.
- **Run it after** `migrate-case-wording.mjs` and `migrate-final-round.mjs`.

```
node scripts/migrate-banner-copy.mjs <DATA_DIR> --dry-run   # report only
node scripts/migrate-banner-copy.mjs <DATA_DIR>             # apply (stop the server first), then rebuild
node scripts/migrate-banner-copy.mjs --seed                 # the same edits on content/*.json (already applied)
```

If an editor has changed a field since, its value no longer matches the old text, so the script leaves it alone.

**Test run.** This ran on a throwaway database, never on `local-data/`. The database was seeded with `openDb({ dataDir, contentDir })` from the `content/` in git HEAD.
1. `--dry-run` reported 72 edits (36 fields, each in draft and published) and wrote nothing.
2. The real run made the 72 edits and wrote one audit row.
3. A second run reported "Nothing to do".
4. Afterwards, draft and published both matched the new seed in all five documents, `version` was 2, and there was exactly one `content.migrate` row.
5. Running `--seed` again also reports nothing to do.

## Verification

- **Build:** `CONTENT_SOURCE=files OMMO_OUT=bcopy node src/build.mjs --production` built 45 pages with 0 placeholders and 0 flags. It was served on :4189 with a throwaway `DATA_DIR`.
- **Unit tests:** `node --test tests/*.test.mjs` gave 134 pass, 1 skipped, 0 fail. No test asserted the old copy, so no test changed.
- **QA:** `qa.mjs` ran on a review build (`.out-bcopy-review`, `QA_PORT=4188`, artifacts in `.out-bcopy-qa-artifacts`). Result: **151 / 151 checks pass**, including axe, no console errors or CSP violations, and no client names.
