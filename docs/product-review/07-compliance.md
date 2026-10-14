# 07 · Compliance, privacy and legal review

Reviewer role: Compliance, Privacy and Legal · Date: 7 October 2026 · Build reviewed: local review build at http://127.0.0.1:4173 plus the source files in `content/`, `src/templates/`, `src/lib/`, `src/assets/js/`, `server/`.

Scope: claims and substantiation, recognitions and certifications, client confidentiality in case studies, AI and process claims, third-party platform and trademark use, forms and consent, the cookie banner and analytics, footer and legal links, accessibility statement, and the verify-flag and production-gate mechanism.

What is already in good shape: no third-party requests at all (fonts self-hosted, strict CSP, no tags), so nothing leaves the browser before consent. Analytics events are held in memory and sent only after "Accept analytics". The marketing opt-in is a separate, unticked, optional checkbox. Consent wording versions are stored with each lead. Case pages say "Client identity withheld for confidentiality". No client company or product names appear anywhere in shipped content. The system-context drawing already carries a good nominative disclaimer ("Vendor names are examples of platforms we work with"). Review builds are `noindex` and the production build blocks on rendered verify flags and placeholders.

Priority key: **P0** fix before any external review (including client or analyst eyes). **P1** fix before launch. **P2** good practice and hardening.

---

## P0: must fix before any external review

### P0-1. Downloads go to a nurture track whether or not the visitor opted in to marketing
- **Where:** `server/leads.mjs` `route()` returns `'nurture:' + data.asset` for every `download` submission. `src/templates/forms.mjs` `downloadDialog`: "We may follow up once to ask whether it was useful."
- **Issue:** a visitor who leaves the marketing box unticked is still routed to nurture and told to expect a follow-up. That contradicts the separate opt-in and the form line "We use these details only to respond to this request."
- **Risk:** sending marketing email without consent (GDPR/ePrivacy in the EU and UK, CASL, DPDP). It also undermines the consent design the rest of the site gets right.
- **Fix:** route downloads to `download:<asset>`, and add `nurture` only when `data.marketing === true`. Replace the dialog note with: **"Enter your work email and we will start the download. We will only email you again if you tick the box below."**

### P0-2. Homepage proof claim mixes up two measurement bases
- **Where:** `src/templates/pages-home.mjs`, proof band: "$87M incremental revenue over 24 months for a multiple sclerosis launch, **measured against a control group**." The resource video script (`content/resources.json` `overview-30`) repeats the $87M at 9.5x.
- **Issue:** the case (`content/case-studies.json` `multiple-sclerosis-launch-whitespace`) reports the control-group result only for the 6-month test (12% incremental Rx). The $87M covers 24 months, and nothing says it was measured against control. The 9.5x ROI comes from a cost-ratio change, not from the control design.
- **Risk:** an unsubstantiated performance claim in the site's most prominent proof slot. A sophisticated pharma buyer or procurement reviewer will spot it.
- **Fix:** **"$87M incremental revenue over 24 months for a multiple sclerosis launch. In the 6-month pilot, the test group showed 12% more prescriptions than a control group."** Also add a `verify` on the MS headline: "Confirm the method behind the $87M and 9.5x ROI (control-based or as reported)."

### P0-3. Third-party logos are shown without confirmed permission or attribution
- **Where:** logo wall on `/how-we-work/#platforms` (`logoWall(PARTNER_GROUPS…)`), tool logos on service pages (`pages-services.mjs` line ~247), and event-platform logos on `/eventops/`. Files: `src/assets/img/partners/` (Salesforce, Adobe, Microsoft, Infobip, Cvent, SpotMe, Jira). `content/site.json` calls them `partners`.
- **Issue:** a logo wall implies a partnership or endorsement. Most of these brand owners allow logo use only under a partner programme or with written permission; Microsoft and Atlassian (Jira) are especially strict. The site has no trademark attribution line. The ON24 file shows a different company (already flagged).
- **Risk:** trademark complaints, plus a false implication of formal partnerships during an RFP.
- **Fix:** until Indegene alliances confirms each partnership tier and logo licence, show names as **text only** (the homepage already does this). Rename the data key and labels from "partners" to "platforms". Add under every platform list: **"Product names and logos are trademarks of their respective owners. Their use does not imply endorsement by, or partnership with, those companies unless stated."** Keep the logo for a company only where a signed partner agreement allows it, and then name the tier (for example "Salesforce [tier] Partner"), with wording supplied by alliances.

### P0-4. Absolute human-approval claims that the site's own content contradicts
- **Where:**
  - `pages-home.mjs` SHIFTS[2] "your teams approve every release"
  - `run-lines`: "People approve every step that reaches an HCP or patient."
  - `content/credentials.json` `whyOco.compliance.points`: "Human checkpoints in every AI workflow"
  - `content/ai.json` `principles`: "Generated **only** from approved source material…" and "…authority over **every** release decision"
  - `pages-home.mjs` "Checks are built into every build and release"
- **Issue:** the case studies describe automated email, rep-triggered email and "optimized continuously on near real-time response data". Those sends happen without a person approving each step. "Only from approved source material" is not something a generative model can guarantee. In an RFP these sentences read as contractual promises.
- **Risk:** misrepresentation in procurement and in AI governance answers, and exposure if one automated send ever goes wrong.
- **Fix (exact copy):**
  - SHIFTS[2]: **"Indegene Cortex helps draft and route the work. Your teams approve content and journeys before they go live."**
  - run-lines bullet 2: **"Content and journeys are approved by people before they reach an HCP or patient."**
  - whyOco point: **"Role-based human checkpoints in AI-assisted workflows"**
  - ai.json Grounded: **"Grounded in approved source material and structured knowledge assets, with human review of outputs."**
  - ai.json Human-governed: **"Brand, medical and market teams keep authority over release decisions."**

### P0-5. Case-study details may identify clients and expose their commercial data
- **Where:** `content/case-studies.json`:
  - `type-2-diabetes-nbrx-whitespace`: client descriptor "Global science-led biopharmaceutical company" (a phrase one large pharma uses for itself), plus "non-insulin GLP-1 RA injectable"
  - `restless-legs-syndrome-mature-brand`: "Global pharmaceutical company (immunology and neurology)", plus Parkinson's and RLS
  - `dlbcl-launch-360-customer-view`: "two companies… licensing agreement… relapsed or refractory DLBCL"
  - `pediatric-rare-disease-awareness`: congenital auto-inflammatory disease in children
  - `ppi-mature-brand-revitalization`: "20-year-old PPI brand"
  - `ophthalmology-co-promotion`: exact revenue by brand ($833,172 / $1,385,616 / $2,044,698)
  - Cardiovascular cases: "800 → ~300" field-force reduction
- **Issue:** "Client identity withheld" does not hold when the descriptor, indication, mechanism and lifecycle facts together point to one product. Revenue to the dollar and headcount cuts are client-confidential commercial information.
- **Risk:** breach of client MSA confidentiality and publicity clauses, the most serious relationship risk on the site. These cases were published before on the source site, but republishing on a new property counts as a new publication decision.
- **Fix:**
  1. Confirm written publicity approval for each case (account leads plus legal).
  2. Where approval is not on file, generalise the descriptors. Use "Global pharmaceutical company" or "Mid-size biopharma company" and drop self-descriptive slogans. Use "a GLP-1 RA brand in type 2 diabetes" rather than combining indication, formulation and mechanism. Use "a mature neurology brand" for the RLS case and "a co-commercialized oncology launch" (no indication) for DLBCL.
  3. Replace the per-brand dollar figures with **"Each of the three brands exceeded its forecast; combined incremental revenue was $4.2M in six months."**
  4. Change "The sales force was reduced from 800 to approximately 300" to **"Field promotion was resized while digital engagement expanded."** Keep the 800 → 300 DRE comparison only if the client approves it.
  5. Add a `verify` on every case: "Client publicity approval on file? (Y/N, date)", so the production gate tracks it.

### P0-6. Analyst recognitions are shortened in the footer and on the trust strip
- **Where:** `src/templates/layout.mjs` footer `footer__recog`: "Leader, Everest Group PEAK Matrix® 2025 · Leader, ISG Provider Lens™ 2026 · ISO/IEC 27001 and SOC 2". The trust strip badges come from `content/credentials.json`.
- **Issue:** analyst firms license recognition citations and usually require the full assessment title and year, plus the quadrant and region for ISG. The footer drops the assessment names, so "Leader" reads as a general leadership claim for the practice. This line is **hard-coded with no verify flag**, so the production gate will never catch it. The per-badge `verify` notes in credentials.json are also never rendered. Only the general `credentials.verify` reaches the gate.
- **Risk:** breach of analyst citation policy. A practice site could be read as claiming the parent's recognition as its own.
- **Fix:** replace the footer line with **"Indegene recognitions and certifications"** linked to `https://www.indegene.com/about/recognition`, or render the full titles from credentials.json, for example **"Indegene named a Leader in Everest Group's Life Sciences AI and Analytics Services for Commercial PEAK Matrix® Assessment 2025"** plus the ISG quadrant and region. Render `verify(b.verify)` for each badge in `trustStrip` and on `/trust/`. Get the approved citation text and any required disclaimer from corporate marketing.

---

## P1: fix before launch

### Claims and substantiation
1. **Urology ROI conflict.** `urology-whitespace-primary-care` leads with "~20.5x cumulative ROI", but the indegene.com case PDF says 1.9x incremental. The title, menu tile, home menu feature, lens and insight `digital-rep-equivalence-explained` all use 20.5x. A cumulative ROI is not a recognised measure for buyers, and it inflates the result. **Fix:** lead with 1.9x incremental ROI. Title: **"1.9x incremental ROI and 3,767 new writers for a urology brand moving into primary care"**. Keep 20.5x out of headlines until analytics defines it. Also flag the 20.5x sentence in the insight separately: resolving the insight's draft flag should not clear this one.
2. **$208.8M total adds up figures measured in different ways** (control group, "as reported", "against forecast", gain-share). It appears on `/case-studies/outcomes/` and the `/rfp/` hero. Adding them gives a misleading total. **Fix:** add under the figure **"Total of figures reported by seven programs. Measurement methods differ by program (see table); the figures are not directly comparable."** Or drop the total from the RFP hero.
3. **"Results our clients measured"** (`layout.mjs` menus `cases.feature`). Indegene reported these results; the clients did not verify them. **Fix:** **"Results from client programs"**.
4. **"proprietary NPI-level data" / "1.8M+ HCPs".** NPI identifiers are public. "Proprietary" needs a basis, and the figure conflicts with the parent's 3.5M+ (already in the brief). **Fix:** **"1.8M+ HCP profiles at NPI level in Indegene's data assets"**, pending the claims register.
5. **AI capability labels.** `ai.json` calls NEXT and HCP Smart Profile "AI-powered" and describes DRE as "a machine-learning model". The DRE insight says it "predicts the most efficient path to activate a physician to prescribe". Each AI claim needs product-team substantiation (regulators are acting against overstated AI claims). The prescribing language is also ethically sensitive. **Fix:** confirm each label with the product team. Change the insight wording to **"…a model that estimates how much each interaction, digital or human, contributes to HCP engagement and prescribing outcomes, so impact can be expressed in rep-equivalent terms."**
6. **Cortex and Agentforce roles don't match.** The homepage says "Indegene Cortex drafts and routes the work". The system-context drawing says routing is done by Agentforce and Cortex supplies "Audiences and next best action". indegene.com calls Cortex "the context layer". **Fix:** use one product-marketing-approved sentence for Cortex across the site. Have alliances confirm "agentic workflows built on Salesforce Agentforce" is a deployed capability (not a roadmap item) and get the Salesforce trademark attribution.
7. **Rare-disease outcome claims without measurement.** `pediatric-rare-disease-awareness` results say "Increased awareness… faster routes to diagnosis" and "Improved writing behavior". No metric is given, and these are claims about clinical pathways. **Fix:** **"Campaigns were designed to raise awareness of the disease and its symptoms among HCPs, patients and caregivers."** Remove "faster routes to diagnosis" unless it is measured.
8. **"All channel KPIs well above benchmark"** (`specialty-diagnostic-lead-generation`) gives no benchmark. Remove it or name the benchmark source.
9. **Patient data references are close to HIPAA territory.** The T2D case says "optimize campaigns in real time based on **patient** and HCP behavior". The rare-disease case says "personalized patient journeys for faster enrollment". **Fix:** **"…based on HCP engagement and aggregated campaign response data"**. If patient-level data was used, first confirm it was processed under client authorisation and HIPAA/consent terms, and say nothing more on a public page.
10. **Duplicate $100M saving.** It is flagged, but both cases still headline it. Pick one case, or merge them, before any external review of `/case-studies/`.

### Forms and privacy
11. **The required privacy checkbox is worded as consent, and the documents it points to don't match.** `site.json consentText.privacy` says "I agree that Indegene may process… as described in the **Privacy Notice**", but the link text is "Privacy Policy". Answering an enquiry normally relies on legitimate interest or pre-contract steps, not consent. A mandatory "consent" is bundled and could be withdrawn. **Fix (pending corporate alignment with OneTrust):** **"I have read the Indegene Privacy Policy, which explains how my details are used to respond to this request."** Use the same document name in the label and the link.
12. **The form promise doesn't match what the system does.** `forms.mjs` `form__fine` says "We use these details only to respond to this request." The server also scores and grades leads (`qualify()`), stores the user agent, referrer and UTM values, and offers marketing opt-in. **Fix:** **"We use these details to respond to your request and route it to the right team. If you tick the marketing box, we will also send occasional insights. See the Privacy Policy."** Make sure the Indegene Privacy Policy covers lead scoring and profiling.
13. **Free-text fields invite special-category data and adverse-event reports.** The expert `message`, RFP `message`, `therapy` and security `message` fields are open text. Indegene is a pharmacovigilance service provider, so a side-effect report sent through a marketing form may trigger reporting obligations. **Fix:** add a hint to every textarea: **"Please do not include patient information or other health data. To report a side effect or product complaint, contact the manufacturer of the product or your local regulator."** Route any AE-like text according to the Quality/PV SOP (placeholder already in trust.json).
14. **Undisclosed storage of personal data in the browser.** `forms.js` saves `oco-profile` (name, email, company, role) to localStorage after any submission, with no notice or expiry. The cookie notice says only the consent choice is stored. **Fix:** either drop progressive profiling, or ask first with an unticked "Remember my details on this device" box, give the data a 90-day expiry, and list it on the cookie notice as functional storage.
15. **The banner links to a cookie policy that doesn't describe this site.** The banner and footer link to the parent's OneTrust-based Cookie Policy, which does not cover this site's own banner and storage. The accurate local `/cookies/` page is not linked from anywhere. **Fix:** link the banner and footer "Cookie Policy" to `/cookies/` (which then links to the parent policy), or have corporate add this site to the parent policy. Add `oco-profile`, `showFlags` (review only) and the consent record to the list.
16. **The accessibility statement link points to the parent site,** whose statement covers www.indegene.com. Separately, trust.json says "This website is designed to WCAG 2.2 level AA", which reads as a conformance claim. **Fix:** **"We aim for this website to meet WCAG 2.2 level AA. Automated checks run on every page before release, and we are working to fix any issues reported to us."** Either publish a site-specific statement (with a contact, which is a placeholder today) or have corporate extend the parent statement to this host.

### Verify flags and the production gate
17. **Some `verify` notes in the content never reach the gate.** It only counts notes passed through `verify()` at render time. Notes in `credentials.badges[].verify`, `credentials.ticker.verify`, `site.scale[].verify` and `site.testimonials[].verify` are never rendered. If someone later renders the testimonials or scale without `verify()`, nothing will stop them. **Fix:** in `src/build.mjs` production mode, also fail when any `"verify"` key remains in `content/*.json`, so content is only cleared by deleting the note after sign-off.
18. **Flags are hidden by default in review builds.** `components.css` hides `.vf` unless `html.show-flags` is set, and the toggle starts off. External reviewers will see unverified figures with no warning. **Fix:** default to showing flags whenever a review build is shared. Add a banner to the review bar: **"DRAFT. Figures, recognitions and client details are unverified."**
19. **`build:prod-preview` skips the whole gate.** It hides flags, drops the DRAFT banner from the generated case-study compendium PDF, and renders production markup with unverified figures. **Fix:** keep the PDF banner in preview mode and add a visible "PREVIEW, NOT FOR DISTRIBUTION" bar, so a preview build can't pass for production.

---

## P2: good practice and hardening

1. **Reject and accept buttons look different.** In the cookie banner, Reject is styled `btn--secondary` and Accept `btn--primary`. EDPB and CNIL guidance favours equal prominence. Use the same style for both.
2. **Consent never expires.** The consent record has a version but no expiry. Ask again after 12 months, or follow the parent OneTrust setting.
3. **No test for the Reject path.** Add a QA check: after "Reject", no `/api/events` requests are sent, and the `form_*` and `scroll_depth` events are dropped.
4. **Privacy-signal and CCPA readiness.** When GTM or GA4 is added, honour Global Privacy Control, and add "Your privacy choices / Do not sell or share" if any advertising tags are used. Keep `analytics.js` as the gate in front of GTM consent mode.
5. **DPDP (India).** Indian visitors will submit data. Confirm the parent Privacy Policy includes the DPDP notice items: purposes, how to withdraw consent, the grievance officer contact and the Data Protection Board route.
6. **Data minimisation.** Role is required on the expert, RFP and security forms, and is used only for scoring. Consider making it optional. The phone field (RFP) needs no change because it is already optional.
7. **Personal data in URLs.** `sourcePage` stores the full query string, which can carry an email from a campaign link. Store only the `utm_*` parameters.
8. **Copyright line.** Footer shows "© 2026 Indegene". Use the legal entity name (for example "Indegene Limited") once corporate confirms it.
9. **Inconsistent trademark marks.** "Invisage™" appears with the ™ in content but as "Invisage" in the menus and drawer. Use the mark on the first prominent mention on each page and confirm Indegene owns it. NEXT, HCP Smart Profile and Cortex need marks only if they are registered.
10. **Third-party channel names.** WhatsApp and Doximity are trademarks. The current text use is nominative and acceptable; just don't use their logos. WhatsApp and SMS to HCPs need client-held opt-in (TCPA in the US, plus Meta's policies). Add "subject to client consent records" to `services.json` "Mobile, SMS and WhatsApp engagement".
11. **Gain-share and managed sales.** "Fees linked to incremental results" and "self-sustaining team running brands" are lawful B2B models. Legal should still confirm they want them described publicly, especially wording that ties fees to prescriptions.
12. **"20 of 20 top global pharma companies served by Indegene"** on the `/rfp/` panel is attributed to "Indegene", but next to practice figures it reads as a practice claim. Label it **"Indegene (parent company)"**.
13. **Pilot evidence doesn't match.** In `resources.json`, "Pilot with control group" cites the ophthalmology pilot, which was measured against forecast, not a holdout. Cite only the MS pilot.
14. **Contact page promise.** "We talk for 30 minutes… with comparable programs" could be read as a promise to discuss other clients. Change it to **"…with examples from published programs."**
15. **Unused testimonials** in `site.json` have no named client approval. Keep them out of the site unless written approval is on file (see P1-17 so the gate enforces this).

---

## Verify-flag audit (review build, 7 Oct 2026)

- `docs/CONTENT-STATUS.md`: 25 verify flags and 44 placeholders. The production build correctly blocks on both (`src/build.mjs` lines 194–199).
- Live pages with flags: `/about/` 10, `/rfp/` 2, `/case-studies/urology…` 2, `/trust/` 1, `/ai/` 1, `/eventops/` 1. The homepage shows **0 flags**, yet it carries the MS proof claim (P0-2), the footer recognitions (P0-6), the platform list and the absolute process claims (P0-4).
- Notes in the content that never reach the gate: per-badge recognition wording (2), ticker (1), `site.scale` (4), testimonials (3). See P1-17.
- Flags are present in the DOM but hidden until "Show verify flags" is pressed (P1-18).

---

## Items only Indegene legal or corporate can resolve

1. **Client publicity approval** for each of the 15 case studies, and a decision on how far to generalise descriptors (P0-5). Owner: account leadership plus legal.
2. **Claims register:** HCP data figure (1.8M+ vs 3.5M+), markets vs countries (80+), urology ROI basis, MS $87M method, practice figures (20K+ campaigns, 35+ organisations, 40+ languages) and their counting methods. Owner: corporate marketing plus analytics.
3. **Analyst citation approval:** exact Everest Group and ISG wording, quadrant and region, any required disclaimer, and whether the practice site may show them. Also confirm the "Front-runner" (Everest, Operationalizing GenAI) badge. Owner: analyst relations.
4. **Certification scope:** ISO/IEC 27001:2022 and 27701 certificate scope (which entities and sites cover OCO delivery), SOC 2 type and report period, CMMI Level 5 appraisal date and organisational unit. If the scope excludes this practice, the site must say "Indegene holds…" and not imply practice coverage. Owner: information security.
5. **Platform partnerships and logo licences:** Salesforce (including Agentforce), Adobe, Microsoft, Infobip, Cvent, ON24, SpotMe, Atlassian. Which are signed partnerships, at what tier, with what logo rights? Owner: alliances.
6. **Consent platform and form wording:** adopt OneTrust (same categories as the parent) or keep the local banner. Decide whether the form uses notice-acknowledgement or consent wording. Confirm the parent Privacy Policy covers lead scoring, CRM nurture, GDPR/CCPA/DPDP notices and this host. Owner: legal and privacy.
7. **Privacy contact:** confirm `privacyofficers@indegene.com` is the right published contact, and name a DPO or grievance officer for DPDP. Owner: privacy.
8. **Speak Up URL** for the footer, and whether a Terms of Use page is needed (the parent has none). Owner: legal and compliance.
9. **Accessibility statement:** a site-specific statement and contact, or extend the parent statement. Owner: marketing plus legal.
10. **Adverse-event and product-complaint handling** for web forms and virtual-rep channels (trust.json placeholder). Owner: quality and pharmacovigilance.
11. **Web address:** oco.indegene.com currently serves a page titled "IndegenexBMS", which names a client on a public host. Remove or restrict it now, independent of this site. Choose the approved address. Owner: corporate IT plus legal.
12. **Legal entity name** for the copyright line and the Organization JSON-LD. Owner: corporate secretarial.
13. **Public description of gain-share and managed brand operations** (P2-11). Owner: legal.
14. **Cortex positioning and AI claims sign-off** (AI-powered labels, DRE as ML, Agentforce deployment status), plus model-provider disclosure for the Responsible AI section. Owner: product marketing plus the GenAI lead.
