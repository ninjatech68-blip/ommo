# Fix log: proof and claims

Owner: proof and claims (case studies, insights, credentials, resources, homepage copy). Date: 7 Oct 2026.
Files edited: `src/templates/pages-proof.mjs`, `src/templates/pages-home.mjs`, `content/case-studies.json`, `content/insights.json`, `content/credentials.json`, `content/resources.json`, `src/assets/css/v4-proof.css`.
Build checked with `OCO_OUT=proof node src/build.mjs`. It built 46 pages, and the insights are no longer in the sitemap. Unit tests: 6 of 7 pass. The failing test is `qualification and routing`, which still expects `nurture:` for downloads after the platform owner's P0-1 change in `server/leads.mjs`, so the platform owner needs to update it. Screenshots are in `docs/product-review/shots/proof/` (d-/m- × home, cases, case-ms, case-uro, insights, insight-dre). No horizontal overflow at 390px. The hero video section was not touched.

## New mechanisms

- **`flags` on each case** (`case-studies.json`). This holds verify notes for single fields, with keys `results.N`, `approach.N`, `challenge.N`, `ip.N`, `context`, `client`, `usdIncremental` and `publicity`. `casePage` and the outcomes table render each note with `verify()` beside that field, so the production gate sees all of them.
- **`publicity` flag on all 15 cases:** "Client publicity approval on file? (Y/N, date)…". This follows compliance P0-5.5. It shows in the method note on each case page.
- **`seoDescription` per case** (155 characters or fewer, no flagged figures). The case `<title>` is now `cardTitle` (48 characters or fewer). No figures go in the title or meta, because those surfaces can't carry a flag.
- **Insights `verify` per paragraph** (`body[].verify`). Each insight also gets `seoDescription`, and `noindex: true` while `status` is not `"approved"`. Layout reads `page.noindex`, so these pages drop out of robots, the canonical tag and the sitemap. `/insights/` is also `noindex` while every article is a draft.
- **Case breadcrumbs:** the last crumb (on the page and in BreadcrumbList) is now the card title, not the therapy area, which used to repeat.
- **Headline order:** `headline[0]` is now an unflagged figure for all 15 cases. This makes the mega menu "Featured", the proof chips and the case tiles safe without code changes.

## Claims changed (before → after)

### Homepage (`pages-home.mjs`)
| Where | Before | After |
|---|---|---|
| Proof figure | "$87M incremental revenue over 24 months for a multiple sclerosis launch, measured against a control group." (no flag rendered) | "$87M incremental revenue over 24 months for a multiple sclerosis launch." + verify: "Confirm the method behind the $87M and 9.5x ROI (control-based or as reported)…" |
| Proof body | "…and measured the lift against a control group." | "…We reached them with coordinated digital and virtual engagement. In the 6-month pilot, the test group showed 12% incremental Rx growth against a control group." |
| SHIFTS[2] | "Indegene Cortex drafts and routes the work; your teams approve every release." | "Indegene Cortex helps draft and route the work. Your teams approve content and journeys before they go live." |
| SHIFTS[3] | "Checks are built into every build and release, not added at the end." | "Checks are built into the build and release workflow, not added at the end." |
| run-lines 1 | "Every release passes the same checks." | "Every release goes through the same defined checks." |
| run-lines 2 | "People approve every step that reaches an HCP or patient." | "People approve content and journeys before they reach an HCP or patient." |
| run-lines 3 | "Indegene Cortex drafts and routes the work." | "Indegene Cortex helps draft and route the work." (compliance P1-6) |
| Run phase | "…results are read against control." | "…results are read against control groups or agreed baselines." |
| Title / description | "Omnichannel campaign and event operations for life sciences \| Indegene" (70); description 210 characters, clipped | "Omnichannel campaign and event operations \| Indegene"; 06 description (151 characters) |

### Case studies (`case-studies.json`)
| Case | Change |
|---|---|
| Cardiovascular digital-first | Title "$100M saved as a cardiovascular brand moved to digital-first, while TRx grew 9%" → "Cardiovascular brand moves to digital-first and grows TRx 9%". Client "Leading biopharma company" → "Global biopharma company". Headline was [$100M, 9%, 800 → ~300, 35%] → [35%, 9%, $100M (flag)]. The rep-count headline is removed (P0-5.4). Result "The sales force was reduced from 800 to approximately 300 representatives." → "Field promotion was resized while digital engagement expanded." Result "…while the brand, approaching loss of exclusivity, kept growing." → "…while the brand kept growing." + flag (duplicate engagement + LOE conflict). 1.8M+ approach line and IP chip flagged. "customized physician journeys" → "HCP journeys" (1.46). |
| Cardiovascular LOE / DRE | Title "300 reps delivering the impact of 800: Digital Rep Equivalence ahead of loss of exclusivity" → "30% higher HCP coverage for a cardiovascular drug nearing LOE". Client "Fast-growing therapeutics company (1,000+ employees)" → "Mid-size biopharma company". "$75M" brand revenue removed from the summary, context and challenge ("hold revenue among covered HCPs"). The 800 → 300 headline and result now carry the flag "client-confidential; keep only with written client approval". "$100M savings" → "$100M saved" + duplicate flag; "Savings of $100 million." → "$100 million saved." |
| Urology | Title "~20.5x cumulative ROI and 3,767 new writers…" → "1.9x incremental ROI and 3,767 new writers for a urology brand moving into primary care" (P1-1). Headline [~20.5x, 3,767, 1.9x, 99%] → [1.9x, 3,767, 99%]: 20.5x is kept out of headlines. The results line with 20.5x is kept, with a flag. |
| Type 2 diabetes | Title "…for a type 2 diabetes injectable" → "…for a type 2 diabetes brand". Summary/context "non-insulin type 2 diabetes injectable in the GLP-1 RA market" → "GLP-1 RA brand in type 2 diabetes". Client "Global science-led biopharmaceutical company" → "Global biopharmaceutical company". "based on patient and HCP behavior" → "based on HCP engagement and aggregated campaign response data" + flag (P1-9). The 130,000 NBRx result line is flagged, and the headline flags are kept. |
| Multiple sclerosis | Title "$87M incremental revenue at 9.5x ROI…" → "12% Rx lift against control for a multiple sclerosis launch". Headline reordered [12% (pilot, vs control), $87M (flag), 9.5x (flag), 28% → 10.7%]. The $87M and 9.5x result lines and the outcomes-table cell are flagged. 1.8M+ lines flagged. "Pilot tele, video detailing" → "Pilot tele-detailing, video detailing". |
| Ophthalmology | Per-brand revenue "$833,172 / $1,385,616 / $2,044,698" → "Each of the three brands exceeded its forecast; combined incremental revenue was $4.2M in six months." (P0-5.3) plus "More than 3.5 million HCP touchpoints were delivered." "Rep Equivalence Model" → "Digital Rep Equivalence (DRE) model" + flag. Engagement model → "Managed brand operations". Title "six months, beating" → "6 months, above". |
| Pain relief | Virtual medical liaison approach line flagged (0.19). |
| Pediatric rare disease | "congenital auto-inflammatory disease in children" → "a rare disease in children" (summary, context). "personalized patient journeys for faster enrollment" → "patient and caregiver journeys" + flag. "Increased awareness… faster routes to diagnosis…" → "Campaigns were designed to raise awareness of the disease and its symptoms among HCPs, patients and caregivers." (P1-7). "Improved writing behavior" flagged: no metric. |
| Oncology dormant writers | "re-prioritized" → "reassigned". |
| Acquired oncology brand | Card title drops "breast cancer". Engagement model renamed. Legal flag on "acquired brand + indication may point to a public transaction". |
| Mature neurology (RLS) | Title "32% Rx growth for a late-stage Parkinson's and restless legs syndrome therapy" → "32% Rx growth for a mature neurology brand". Client "(immunology and neurology)" removed. Context drops Parkinson's/RLS. "greyspace" → "grayspace (partly covered)" + flag. Rep Equivalence → DRE + flag. "next-best-action" → "next best action". |
| PPI | "20-year-old" / "two-decade-old" → "mature" (title, card, summary, context). |
| EU channel mix | Client "Global medicines manufacturer and distributor" → "Global pharmaceutical company". "hyper-personalized" → "personalized"; "Re-allocated" → "Reallocated"; "Multichannel promotion" → "Omnichannel promotion". |
| Co-commercialized oncology launch | "relapsed or refractory diffuse large B-cell lymphoma", "licensing agreement", "Two licensing partners launching a lymphoma therapy" → "Partners co-commercializing an oncology launch". Client → "Pharmaceutical companies co-commercializing a launch". "Next" → "NEXT Commercial Data Warehouse". |
| Specialty diagnostic | "certified profiling questions" → "agreed profiling questions" + flag. "All channel KPIs well above benchmark." removed (P1-8). "optimized imagery and rigorously A/B-tested" → "A/B-tested". |
| All | Card titles shortened to 48 characters or fewer. 15 new `seoDescription`s. |

### Case templates (`pages-proof.mjs`)
- Method note: "Client identity withheld for confidentiality." → "Clients are not named for confidentiality." "Period: Not stated." → "Period: not reported in the source case study." The link now goes to `/case-studies/#method`.
- `/case-studies/`: H1 "…each with a measured result" → "…each with a reported result". A new **Outcomes at a glance** band (`#outcomes`, `#method`) shows programs, therapy areas and $208.8M + verify ("Sum of figures measured in different ways…"), with this caveat as visible text: "Total of figures reported by seven programs. Measurement methods differ by program (see the table); the figures are not directly comparable." A collapsible table gives each program's figure, period and method, followed by the method list and the analytics placeholder. The $100M saving stat was not carried over. The empty-state line "share comparable work" → "share examples from published programs" (P2-14).
- `outcomesPage` is still exported, with the same caveat, the flags and a CTA band added (UX 15).
- Insights: the hub cards show "Read →", and in review builds also a "Draft · not approved" pill. The status text is no longer used as the CTA. Article pages get a review-only draft banner.
- Base titles: case studies "Omnichannel pharma marketing case studies"; insights "Omnichannel pharma marketing insights"; insight seoTitles "Whitespace HCP targeting: where growth hides" and "Governed GenAI in pharma content operations".

### Insights (`insights.json`)
- DRE: title → "Putting field and digital engagement in the same unit". "a machine-learning model that predicts the most efficient path to activate a physician to prescribe" → "a model that estimates how much each interaction, digital or human, contributes to HCP engagement and prescribing outcomes…" + flag (P1-5). Urology paragraph: "cumulative ROI of about 20.5x" removed, with its own flag (it stays when the draft flag is cleared). 800 → 300 paragraph flagged (client approval).
- Whitespace: "130,000 new-to-brand prescriptions" removed (0.12). "two-decade-old" → "mature". "RLS therapy" → "Mature neurology brand". H2 "artefact" → "Target lists are sized for the field".
- GenAI: title "…: the layer around the model" → "Governed GenAI in content operations".
- **Article structured data:** no `datePublished` or `author` added. `date: 2026-10-06` is a draft date, not a publication date, and the author is a placeholder. `mainEntityOfPage` was added.

### Credentials (`credentials.json`)
- Everest: detail → "Everest Group's PEAK Matrix® Assessment 2025: Life Sciences AI and Analytics Services for Commercial"; new `citation` "Leader in Everest Group's PEAK Matrix Assessment® 2025: Life Sciences AI and Analytics Services for Commercial" (indegene.com wording).
- ISG: `citation` "Leader, ISG Provider Lens™ Life Sciences Digital Services 2026" + verify: the quadrant and region are unknown, so none were invented.
- Front-runner: `citation` "Front-runner in Operationalizing Generative AI Life Sciences - Everest Group" + verify (full title and year not on file).
- whyOco: "Human checkpoints in every AI workflow" → "Role-based human checkpoints in AI-assisted workflows".
- ocoStats: "HCPs in proprietary NPI-level data" → "HCP profiles at NPI level in Indegene's data assets" (the 3.5M+ verify is kept).

### Resources (`resources.json`)
- Video overview-30: "$87M… at 9.5x ROI" → "$87M in incremental revenue over 24 months…" + verify. The closing line is now "Omnichannel Campaign Operations, a practice of Indegene. Talk to our team."
- DRE video: "grey" → "gray"; verify added for $100M and 800 → 300.
- "Pilot with control group" evidence now cites only the MS pilot (P2-13). Checklist "Event operations" → "EventOps".
- Download copy: nothing in `resources.json` promises follow-up. The promise is in `forms.mjs` (see Handoffs).

## Deferred, with reasons
- **Duplicate $100M (P1-10):** both cases are flagged, but choosing one case or merging them needs marketing and client services.
- **Slugs that name indications** (`restless-legs-syndrome-…`, `dlbcl-…`, `metastatic-breast-cancer-…`, `type-2-diabetes-nbrx-…`): the URLs still identify them. Renaming waits on a legal decision; it would need 301s and reference updates in site.json, lifecycle, eventops and ai.
- **Generalized descriptors** ("Mid-size biopharma company", "Global pharmaceutical company" for the EU case): these are generalizations, not new facts. Restore the source wording only if publicity approval allows it.
- **Removed confidential details** ($75M brand revenue, per-brand revenues, the 800 → ~300 headline in the digital-first case, the DLBCL indication): restore only with written client approval.
- **The $208.8M total** is kept, with the caveat and a flag. Dropping it is the safer alternative if legal prefers.

## Handoffs (exact strings)
**Platform: layout.mjs**
1. Footer recognitions. This is already replaced with "Indegene recognitions and certifications" (seen in build). If titles are wanted, use: "Indegene: Leader in Everest Group's PEAK Matrix Assessment® 2025: Life Sciences AI and Analytics Services for Commercial · Leader, ISG Provider Lens™ Life Sciences Digital Services 2026". Pair the ISG part with `verify()` until analyst relations confirms the quadrant and region (`credentials.badges[].citation`).
2. Menu `cases.feature` "Results our clients measured" → "Results from client programs" (compliance P1-3).
3. Menu link to outcomes → `/case-studies/#outcomes`. The route drop and 301 are already in `redirects.json`; also drop `add('/case-studies/outcomes/'…)` in build.mjs when convenient.
4. Title rule: home passes `title: 'Omnichannel campaign and event operations | Indegene'`, because layout skips the suffix for `/`. If you make the suffix universal, keep the `/` exception or tell the proof owner to drop " | Indegene". Also set `og:title` to `seoTitle || title` (case H1s are long).
5. Menu "Featured" and `proofChip`: `headline[0]` is now clean for all cases. Still render `verify(m.verify)` as defence (02 0.10).

**Platform: components.mjs / pages-evaluate.mjs / forms.mjs / build.mjs / tests**
6. `trustStrip` and `/trust/` badges: render `verify(b.verify)` per badge, and prefer `b.citation` as the accessible text.
7. `/rfp/` hero $208.8M: add the caption "Total of figures reported by seven programs. Measurement methods differ by program; the figures are not directly comparable." plus `verify()`, or drop the stat.
8. `forms.mjs` download dialog: "Enter your work email and we will start the download. We will only email you again if you tick the box below." (P0-1)
9. Compendium (`build.mjs`): it uses `k.title`, the headline and the results with no flags. Keep the DRAFT banner, and add the totals caveat to the line "Incremental sales documented across…".
10. Production gate (P1-17): also fail on any `verify` key or non-empty `flags` object in `content/*.json` (new: `case-studies[].flags`, `insights[].body[].verify`, `resources.videos[].verify`, `credentials.badges[].verify`).
11. `tests/unit.test.mjs:47` still expects `nurture:case-study-compendium`.
12. Engagement-model "Evidence" for Embedded specialists ("No published case study yet."): hide it when there is no evidence (pages-evaluate:69).
13. `.tip` (components.css): on phones, a tooltip can overflow the viewport when flags are shown. I patched the home proof locally; a general fix is needed.

**Services owner**
14. `drawings.mjs dreResult`: render `verify(m.verify)` for the 800 → 300 figure (now client-approval flagged).
15. `services.json` / `lifecycle.json`: "1.8M+ HCP" tools need the 3.5M+ verify note (02 0.13). The `/ai/` proof link uses `headline[0]`, which is clean now.
16. A featured insight on service pages (IA P2): link only once the insights are approved; they are noindexed drafts.

## For Indegene legal and corporate
1. Written publicity approval for each of the 15 cases (the flag is on every case page), and sign-off on the generalized descriptors.
2. Whether indication-bearing slugs and the "acquired brand + metastatic breast cancer" detail can stay.
3. The 800 → 300 rep comparison (DRE case, DRE insight, DRE video, service drawing): client approval.
4. The method behind the MS $87M / 9.5x. Reconcile urology 1.9x vs ~20.5x, and confirm the T2D NBRx/TRx figures and period.
5. The HCP data figure (1.8M+ vs 3.5M+) and its basis.
6. Analyst citations: the exact Everest and ISG wording, the ISG quadrant and region, the full title of the Everest "Front-runner" and practice-site usage rights.
7. Whether the $208.8M total may be shown at all.
8. The role of virtual medical liaisons (pain-relief case) and patient-data handling (T2D and rare-disease cases).
9. Real publication dates and named authors for the insights, before `datePublished` and `author` are added.
