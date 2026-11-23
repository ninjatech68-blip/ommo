# 03: Life-sciences buyer and content strategist

Review date: 23 Nov 2026. Reviewer lens: a former pharma brand director and omnichannel lead who has bought from IQVIA, ZS, Accenture, Publicis and Indegene.
Preview at :4190 (commit 1805348), compared against live at :4173. Read-only.

**Method:** I dumped the rendered text, chart aria-labels and captions of all 41 sitemap pages on both servers (`docs/council-2026-11/scripts/03-buyer-text.mjs`). I diffed home and How we work between the servers and checked every case figure and chart against `content/case-studies.json`. Full-page screenshots at 1440 and 390 px (reduced motion, consent rejected on :4190 only) and element crops are in `docs/council-2026-11/shots-buyer/` (scripts `03-buyer-shots.mjs` and `03-buyer-crops.mjs`). The machine is shared, so I did not time anything.

---

## 1. Score and verdict

**Score: 7.5 / 10 for proposition, proof and copy. Verdict: SHIP WITH FIXES.**

Would I shortlist this practice? **Yes.** No peer site I have bought from backs each differentiator with a named case figure and a measurement method. The new proof module makes that proof easier to see than it is on live.

The rollout does introduce some new risk. A chart is a stronger claim than a sentence, and three of the new charts say more than their data supports, or carry a measurement line that belongs to a different figure. Most visitors will never notice. The finance or analytics person on a buying committee will, and that person can veto a shortlist. None of the fixes needs new content: each one is a caption, a label, or dropping a chart.

---

## 2. In sync?

**Service pages and case pages: yes.** They now share one system: the proof module ("Result on record", gradient numeral, stats, source and method line), the "Case data" chart card beside it, the light kit-v2 drawings, and the "Illustrative" badge. A buyer moving from a service page to its case sees one consistent evidence format.

**Home: partly.**
- The Proof section is in the new language. It uses the proof module and a case-data chart (`shots-buyer/home--1440.png`, `zoom-home-proof.png`).
- The band that matters most to a buyer, "Four differences, each shown in a published case", is still the old pattern. Each proof figure is an underlined text link in small body type (for example "3,335 incremental scripts (NBRx), measured against a holdout control"). The page's strongest argument looks weaker than the single featured case further down.
- "How it runs" is a navy band of three large sentences with no drawing. Every service page now shows how it runs with a kit-v2 diagram. The home page, which should summarise the operating model, has none.
- The "What we do" accordion leaves a large empty white area inside the open panel at 1440 (`home--1440.png`, the panel for Campaign & Event Operations).

**How we work: no. This is the least in-sync page on the site, and it is the page buyers are sent to from home ("See how we work"), from every service page ("See the full lifecycle") and from the RFP CTA.**
- The lifecycle drawing is still the legacy dark navy isometric "campaign assembly" (`shots-buyer/how-we-work--1440.png`). The diagrams log confirms that `motion.mjs` was deliberately left untouched. The service pages use light white-frame kit-v2 figures with flat cards, cyan flow, gradient release gates and magenta circular checkpoints. Next to them the How we work page reads as a different product.
- **The visual grammar contradicts the service pages.** The How we work legend says "Squares mark human approvals". In kit v2 a human approval is a magenta circle checkpoint and a square means nothing. A reviewer who has just looked at the Campaign Operations release-gate drawing learns one notation there and a different one here. MLR and compliance reviewers care about exactly this: where the human approval sits.
- **No proof module and no chart on the page.** Each of the nine stages links to a case only as an underlined tag ("Neurology program (case study)"). The operating-model page, which is where a buyer decides whether the model works, has no evidence surface at all.
- "Five ways to work with us" includes Gain-share and "Pilot with control group" as plain text rows. These are the two most distinctive commercial offers on the site. The pain-relief case ($45M over 2 years, on gain-share) and the holdout-measured cases (3,335 NBRx; 12% vs control) are the natural proof cards here.
- The Governance card ends with a stray "Marketing Operations →" link under the platform list. With no lead-in it reads as an orphaned label.
- Copy and structure are unchanged from live (an empty diff). This page simply was not in the rollout.

**Cross-page story.** The narrative itself is consistent: nine stages, one accountable team, your platforms, people approve, measured against control. The platform lists are not consistent:
- Home lists Salesforce, Adobe, Microsoft, Infobip, Cvent, Zoom, Teams, ON24 and SpotMe.
- How we work adds Jira.
- Campaign Operations, the Pharmaceuticals page and three cases name **Veeva**, which home and How we work omit.

For a pharma buyer, Veeva is the first platform they look for. This gap was flagged in October (08-product-gtm, criterion 5) and is still open.

---

## 3. Top findings (ranked)

No blockers. Nothing breaks the law or function. Findings 1 to 3 are the ones a procurement or analytics reviewer would challenge in a pitch.

### Major

**M1. The respiratory case chart contradicts its own headline ROI.**
- **Page:** `/case-studies/white-space-npp-mature-respiratory/`, also surfaced on Lifecycle Optimization and the case hub.
- **Evidence:** `shots-buyer/case-respiratory--1440.png`. The headline is "4.7–7:1 return on investment". The chart beside it shows Investment $597K against Total return $2.4M. Any reader divides those and gets about 4.0:1, below the bottom of the stated range. The hero then leads with the top of the range ("Up to 7:1 ROI…").
- **Why it matters:** both figures are as published on indegene.com, and they probably measure different things (total return against incremental ROI, or a different period). But a chart drawn to scale puts the arithmetic in front of the reader. The finance member of a committee will ask about it in the first meeting.
- **Fix:**
  - Drop this chart (the case has other figures in the same units, but no comparable pair).
  - Or add a line that explains how the two relate, if the source says so.
  - Change the hero from "Up to 7:1 ROI" to "4.7–7:1 ROI", the range as published. Leading with the upper bound is the kind of oversell MLR teams are trained to strike.

**M2. Chart measurement lines name a method that did not produce the charted figure.**
- **Evidence:**
  - Urology case and the home Proof chart (`zoom-home-proof.png`): the chart is "Reach and engagement across targeted HCPs, 99% / 94%". Its caption says "Measurement: ROI and TRx per Digital Rep Equivalent". Reach and engagement are not measured in ROI or TRx per DRE. On home the same method line also appears twice, once on the card and once on the chart.
  - Multiple sclerosis case: the chart is "Sales and marketing cost as a share of revenue, 28% → 10.7%", labelled Before and After. Its caption says "Measurement: Test group vs control group (6-month pilot)…". That reads as if the cost reduction was a controlled result. It was a before/after figure.
- **Why it matters:** "Measured against a control group" is the site's headline differentiator. Putting the control-group method under a figure that was not controlled weakens the one claim that sets the practice apart from IQVIA and ZS.
- **Fix:** in `charts.mjs`, give each chart its own basis line instead of reusing the case's `method` field. For example: "Reach and engagement as reported in the case" and "Before and after, as reported; not a control-group comparison". Keep the case method on the proof card.

**M3. The hub's results-overview bar chart invites the comparison its caption forbids.**
- **Page:** `/case-studies/`, "Outcomes at a glance".
- **Evidence:** `shots-buyer/zoom-hub-chart.png` and `case-hub--1440.png`. The chart ranks $87M (24 months), $45M (2 years, gain-share), $23M (10 months), $14.2M (1 year) and $7M (12 months) as bars on one scale. The caption says "the bars are not directly comparable". A ranked bar chart is a comparison device, and the periods, which are the main reason the figures cannot be compared, appear only in a table further down. The figures themselves are correct and sum to $176.2M.
- **Fix:**
  - Put the period on each bar label (for example "$87M · 24 months").
  - Or replace the chart with the five figures as tiles that each show period and method. That is the honest form, and the proof module already provides it.

**M4. How we work is not in the new visual language, and its approval notation contradicts the service pages.**
- See section 2. **Evidence:** `shots-buyer/how-we-work--1440.png` against `docs/visual-rollout/shots-diagrams/desktop-1440--campaign-operations.png`.
- **Fix, in order of value:**
  1. Change the legend and the drawing so that human approvals use the kit-v2 magenta checkpoint, or at least change the legend wording so it does not contradict the kit.
  2. Add one proof module after the nine stages: the holdout result (3,335 NBRx, respiratory) or the MS 12%-vs-control pilot. That ties the operating model to evidence.
  3. Give the Pilot and Gain-share rows a small proof card each: the MS pilot and the pain-relief gain-share case.
  4. Port the assembly to kit v2 (light frame), or at least restyle its frame so it sits in the same family as the service drawings.
  5. Remove the orphan "Marketing Operations →" link or give it a lead-in ("See how we run your platforms").

**M5. Home's differentiator band shows its proof in body text while a lesser case gets the hero treatment.**
- **Page:** home, "Four differences, each shown in a published case".
- **Evidence:** `home--1440.png`.
- **Fix:** render each differentiator's proof as a compact stat (gradient numeral plus label plus case link): 3,335 NBRx vs holdout · 101,160+ writers / $23M · 25% MAP utilization · 25+ markets. The October GTM audit also recommended replacing "One accountable team", which every peer claims, with "Paid on results: gain-share" ($45M over 2 years). I still recommend that swap. It is the most differentiating fact the practice has, and it is buried on How we work.

**M6. Some charts plot unrelated metrics on one scale.**
- **Mid-year vendor transition** (`zoom-case-vendor-proof.png`): 65% lead-intake quality, 40% faster time to market and 25% MAP utilization are three different measures with no baselines (the method line admits it), drawn as comparable bars. The bars add nothing the three numbers do not already say, and they suggest a precision the source does not have. The label "Time to market (faster), 40%" also breaks the "+" pattern the other bars use. **Fix:** drop this chart; the proof module carries the figures.
- **Integrated HCP event framework** (`zoom-case-event-proof-chart.png`): the chart lists 33% open, 7.5% click, 21% registration and 15% attendance as a descending sequence that reads like a funnel. But registration (21%) is higher than click (7.5%), so the rates clearly have different denominators, and the obvious question has no answer on the page. The proof card beside it leads with "44% HCP email engagement", which looks like a second, different open rate. (The source says 44% of HCPs opened at least one email; 33% is the campaign open rate.) **Fix:** relabel the headline "44% of target HCPs opened at least one email", and either drop the chart or caption it "Rates have different bases, as reported".
- **Oncology** (+12% index, +20% adoption) and **cardiovascular** (+35% base, +9% TRx) put different units on one axis. These are milder because both are growth percentages, so they are acceptable.

### Minor

- **m1. Approximation qualifiers are dropped.** The urology source says "Cumulative ROI: ~20.5x". The proof card shows "20.5x" with no tilde, on home and on the case. Home also puts 1.9x incremental and 20.5x cumulative ROI side by side with no explanation, and a 10x gap between two ROI figures will be challenged. **Fix:** show "~20.5x". Consider showing only the 1.9x incremental ROI on home, since it is the title metric on indegene.com.
- **m2. A restless-legs figure does not match its source.** The proof card says "32% average monthly Rx growth", but the case results say "a 32% increase in Rx" (Lifecycle Optimization and the hub). **Fix:** check against the parent case and use one wording. The diverging share chart (+25 / +15 / −14) is honestly captioned "Engaged vs non-engaged segments". Add "not a randomized control" so it is not read as lift, because the home page sells control-group rigour.
- **m3. A placeholder value shows as a tag on the hub.** The integrated HCP event framework card shows **"Not stated"** as its therapy-area tag (`case-hub--1440.png`; `content/case-studies.json` line 1273). **Fix:** hide the tag when the value is "Not stated".
- **m4. Illustrative charts are clear, but they share a skin with real data.** The "Illustrative" pill, the "Illustrative shape, not data. No numbers on either axis." caption and the empty axes are good enough (`zoom-strategy-illustrative.png`), and I would sign them off as a reviewer. But the lift curve uses the same magenta gradient "result" fill as real data, inside the same card as "Case data" charts. Someone skimming a screenshot that later appears in a deck could mistake it for a result. **Fix:** draw illustrative series in a neutral or hatched treatment, and keep gradient fills for case data only.
- **m5. HCP and MLR expansions.** "HCP" is never written out on home, /about/, the case hub or /contact/, and "MLR approval" appears unexpanded on /ai/ and inside the Marketing Operations drawing. A pharma audience knows both terms, so this is house-style consistency, not comprehension. **Fix:** expand once per page at first use, as the service pages already do.
- **m6. Veeva is missing from the home and How we work platform lists** (see section 2). **Fix:** add it.
- **m7. Activity metrics are charted as proof.** The segment-led journeys chart plots send-outs per wave, which is volume, not outcome. **Fix:** chart nothing, or chart the open and click rates against an industry benchmark only if the source gives one (it does not).
- **m8. The respiratory chart card has empty space.** The two bars float in a tall, mostly empty card (`case-respiratory--1440.png`). This goes away if the chart is dropped under M1.

**Practice name:** correct everywhere. "Omnichannel Marketing & Media Operations" is written in full, "OMMO" appears only as "(OMMO)" after the full name, and no banned names were found. **Tone:** minimal and US English, with no superlatives. "Up to 7:1" (M1) is the only oversell I found. The October fix for 19 identical "Published" dates holds: case pages now show the period, or "not reported in the source case study".

**Trust lens (MLR, legal, procurement).**
- *Positives:* human approval is stated on every service page, "Your medical, legal and regulatory reviewers approve the content" appears in the engagement models, there is a trademark disclaimer under every platform list, and every case links its source on indegene.com.
- *What MLR would flag:* M1 and M2. A charted figure with the wrong method attached is the classic "claim not supported by reference" finding.
- *What procurement would flag:* M3. They will paste the hub chart into an evaluation deck without its caption.

---

## 4. How it compares with peers

Peer set as in `docs/reaudit-2026-10/08-product-gtm.md`.
- **IQVIA, ZS and Accenture** show named IP (OCE/NBA, ZAIDYN, MaestroHCP) with almost no published, measured outcomes. **Publicis Health and Syneos** lean on awards and creative work.
- The proof module with a method line on every figure is ahead of all of them, and the illustrative/case-data distinction is something no peer bothers with.
- Where peers still win:
  - ZS and IQVIA publish point-of-view content and webinars. Here /insights/ stays withdrawn by owner decision. I would reconsider that one: a single practice-bylined piece built only from case figures.
  - Peers present one coherent operating-model visual across their pages. How we work currently breaks that coherence here.

---

## 5. What is genuinely strong

- The proof module is the best evidence format I have seen on a services site in this category: one headline number, a source, a method, and no client names, as required.
- Most real-data charts are correct to the source, to scale from zero, with every value in the aria-label. The build skips any chart whose wording no longer matches its source, and the eight cases where a chart would mislead were consciously skipped (see `proof-log.md`).
- The illustrative charts on Strategy & Orchestration, Lifecycle and Media are well labelled and teach the measurement idea well.
- Copy restraint, with no superlatives, and the full practice name are handled consistently.
