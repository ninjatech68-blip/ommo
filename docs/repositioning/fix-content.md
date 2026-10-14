# Content and compliance fixes (8 Oct 2026)

Scope: closes the copy findings in `review-brand-compliance.md` (all P0s, all P1s and the copy-level P2s), the content and SEO findings in `review-strategy-seo.md`, and the group-name and proof-block findings in `review-ux-a11y.md`. It also applies the new client decisions 8–11 on EventOps (added to `00-client-decisions.md`).

Verification:
- Build: `OCO_OUT=copy node src/build.mjs` ran green. 47 pages built, the strict link and anchor check passed, and no drawing labels overflow.
- Unit tests: `node --test tests/unit.test.mjs` passed 28 of 28.
- Built-HTML scan: no hits for OCO, OSO or OA (case-sensitive), Tandem, virtual rep, virtual MSL, virtual medical, medical writer, managed sales, gratitude, 20.5, fair-market, meals, 130,000, 800 → 300, "on-demand HCP support", "drafts and routes" or "medical teams". The only "sales and marketing" hits are the MS case's own cost-ratio metric and one verify note.
- `.out-copy` was deleted afterwards.

Verify flags were kept in every case except where the figure itself was removed. The shared virtual-support (V) flag text was reworded from "Virtual-rep/MSL detail generalized…" to "Detail on HCP-facing rep or liaison support generalized…". The meaning is the same, but the retired terms no longer appear in review-build tooltips.

## 1. Compliance P0

| ID | Where | Before → After |
|---|---|---|
| P0-1 | `case-studies.json` oncology-dormant `approach[1]` | "Medical writers created campaigns…" → "Indegene's Content team created campaigns on efficacy, safety, early diagnosis and patient profiles. We adapted them for each segment and routed them through the client's review." + flag `approach.1` |
| P0-1 | ophthalmology `approach[1]` | "Medical writers and designers created…" → "Campaigns for each segment were created with Indegene's Content team, using NEXT HCP Journey Optimization insights." + flag |
| P0-1 | metastatic-breast-cancer `approach[2]` | "…medical writers and creative teams produced assets…" → "Built customized HCP journeys and channel mix. Assets for each segment were produced with Indegene's Content team." + flag |
| P0-1 | restless-legs `approach[2]` | "Medical writers and marketers personalized…" → "Campaigns were personalized for each HCP segment from approved content, with Indegene's Content team." + flag |
| P0-1 | DLBCL case (now `oncology-co-commercialized-launch`) `approach[1]` | "Built a personalized content strategy around HCP personas." → "Defined HCP personas and the content each one needed, with Indegene's Content team." + flag |
| P0-2 | `resources.json` Managed brand operations | "A self-sustaining team plans and runs sales and marketing…" → "Our team plans and runs the omnichannel marketing program for selected brands, alongside the field support you keep." + `verify` (legal, P2-11), now rendered on /how-we-work/ and /rfp/ |
| P0-2 | `services.json` lifecycle `whatWeDo[5]` | "…we run a brand's commercial program, including gain-share models." → "…we run a mature brand's omnichannel marketing program, including on gain-share terms." (flag kept) |
| P0-2 | lifecycle FAQ | "Can you run a whole brand?" → "Can you run the whole marketing program for a mature brand?" / "Where it fits, yes. We plan and run the omnichannel program, and some programs link fees to results. Field coverage stays with your team." |
| P0-2 | MBC `approach[1]`, `engagementModel` | "marketing and sales operations hub" → "marketing operations hub" (both) |
| P0-2 | ophthalmology `summary`, `seoDescription`, `context` | "handed sales and marketing of…" → "handed the omnichannel marketing of…"; "take over sales and marketing" → "run omnichannel marketing for those brands" + `context` flag (confirm no field sales) |
| P0-3 | oncology-dormant and MBC `channels` and `approach[3]` | "…client's field and medical teams" → "…client's field team"; approach adds "Medical questions went to the client's medical information process." + flag `approach.3` (confirm routing) |
| P0-3 | lifecycle proof card | Removed with the oncology text (featured case swapped, §4) |
| P0-4 | lifecycle `whatWeDo[3]` | "Loyalty waves: Gratitude and loyalty campaigns for consistent prescribers." → "Retention journeys: Approved, educational follow-up for HCPs already treating with the brand." |
| P0-4 | PPI `approach[2]` | "…gratitude and loyalty waves for consistent prescribers." → "…retention journeys for existing prescribers." |

## 2. Compliance P1

| ID | Where | Before → After |
|---|---|---|
| P1-1 | Home featured proof (`pages-home.mjs`) | MS case with "on-demand HCP support" → **urology case (no V flag)**: "1.9x incremental ROI for a urology brand moving into primary care, with 3,767 new writers activated." / "A urology brand reached mainly through its sales force needed a broader primary-care audience. We activated one journey across email, programmatic, social and EHR, with messaging kept unified across every channel." |
| P1-1 | MS case | "On-demand HCP support" channel deleted; approach → "Deployed campaigns through automated email, brand microsites and social media." (V flag kept) |
| P1-1 | RLS case | "Digital and virtual channels…" → "Digital channels…" (channel and approach) |
| P1-1 | Specialty diagnostic | "detailed HCPs" → "engaged HCPs" (headline and results); "Direct outreach to HCP offices" → "Outreach to HCP offices (see note)"; lead-qualification flag on headline and `approach.2` |
| P1-2 | `pages-org.mjs` governance card and stage footnote | "Indegene Cortex drafts and routes the work…" → "Indegene Cortex helps draft and route the work…"; "It drafts and routes the work; people approve…" → "It helps draft and route the work. People approve each release." |
| P1-2 | `ai.json` intro | "Proprietary AI/ML decides who to reach…" → "Proprietary AI/ML suggests who to reach and what to do next. Your brand team decides." |
| P1-3 | Trademark line | Added on: home (after the platform line), /ai/ (above the tools tabs), /rfp/ (scope), 404, the media page (channels column, when no tools column names marks), and every case page whose text names a platform (e.g. T2D/Doximity). Strategy and Lifecycle, which list only Indegene IP, now show "Invisage, NEXT and other named tools are Indegene products." (P2-14) |
| P1-4 | `industries.json` pharma lede and meta | "field, medical and digital teams" → "field, marketing and digital teams" |
| P1-4 | `resources.json` Program delivery | "…run with your brand and medical teams." → "…run with your brand and field teams. Your medical, legal and regulatory reviewers approve the content." |
| P1-5 | `company.json` buyerRoles | Medical affairs tile **removed** (the mega menu reads the same list, so it is gone there too). The Medical Affairs link remains in the footer. |
| P1-6 | `offer.json` and `services.json` AISO | menuDesc → "With Indegene's AI search specialists"; tile title → "How AI answers about your brand, checked"; group intro → "Growth for mature brands, and a check on what AI search says about them, with Indegene's AI search specialists."; problem change → "With Indegene's Content team, approved content is restructured as questions and answers, through your review." |
| P1-7 | Marketing Ops | "We unify siloed HCP data into one customer view." → "We connect HCP data from CRM, automation and partner sources into the view your campaigns run on, with Indegene's data teams where a warehouse is needed."; deliverable "Unified HCP view" → "Connected HCP view" + NEXT CDW flag; stage 04 role and the system drawing ("Connected HCP view") aligned |
| P1-8 | `insights.json` | Title "Governed GenAI in content operations" → "…in campaign operations" (seoTitle and description too; slug unchanged). `ai.json`: "Runs inside content operations…" → "Runs inside your review process, campaign calendars and delivery platforms." |
| P1-9 | Urology `results[3]` | **Removed** "cumulative ROI of about 20.5x; new-writer ROI of about 3x" → "Incremental ROI of 1.9x." Flag reworded with no 20.5x; offer-card flag "never 20.5x" dropped; the insight flag was reworded |
| P1-9 | T2D | **Removed** the 130,000 NBRx headline, result and flag |
| P1-9 | Pediatric rare disease | **Removed** "Improved writing behavior among whitespace HCPs." and its flag |
| P1-9 | CV LOE case, DRE insight, DRE video storyboard | **Removed** the 800 → 300 headline. "300 field representatives… impact of 800" → "a much smaller field force, supported by digital channels, delivering the impact of the original one" (flag: confirm the generalized wording). Internal key `savingsGroup` renamed `cv-digital-first-saving` |
| P1-10 | Gain-share | `verify` added (legal P2-11), rendered on /how-we-work/ and /rfp/ |
| P1-10 | /rfp/ Embedded specialists | Now shows "Evidence: not yet in a published case study." |
| P1-10 | Vendor pack | "The seven service lines, six capabilities…" → "The eight offerings in four groups, the nine-stage lifecycle, engagement models and how a program is run." |
| P1-11 | Case slug | `dlbcl-launch-360-customer-view` → **`oncology-co-commercialized-launch`**. 301 added in `redirects.json` (the existing 27 kept; no redirect pointed at the old slug). References updated in `offer.json`, `company.json`, `lifecycle.json` and `services.json` (×2) |
| P1-11 | Urology client | "Major urology brand" → "Global pharmaceutical company" |

## 3. Compliance P2 (copy level)

| # | Before → After |
|---|---|
| 1 | Home: "Always on. Never out of control." → "Always on, with every release approved." |
| 2, 3 | Group 02 `short` → "Omnichannel Strategy & Activation" (mega, drawer and footer now match the panels, which also closes UX P2-6); eyebrow → "Omnichannel Strategy & Orchestration" |
| 5 | /rfp/ AISO card: stage numbers → "Alongside the lifecycle" (via `stageAll`, in `pages-evaluate.mjs`) |
| 6 | Lifecycle: "Uses all nine stages" → derived "Runs at stages 01–03 and 07–09" (matches the RFP chip) |
| 7 | /rfp/ engagement models stat: source "Published programs" → "Engagement models (this page)"; the count is now derived |
| 8 | Checklist "Technology partners and platforms" → "Platforms we work in" |
| 9 | "Prompt Library prompts support…" → "Pre-validated prompts from the Prompt Library support…" |
| 10 | "A liaison turns…" → "A client-facing liaison turns…" |
| 11 | Stage 05 "Content adaptation & review" → "Content adaptation & review routing" (also the Campaign Ops stage line) |
| 12 | Pharma "MLR and localization drag" now ends: "We adapt approved content for each market and route it through your review, with Indegene's Content team." |
| 13 | Pain-relief and EventOps proof: "alongside the client's field force" → "coordinated with the client's field team" |
| 15 | Embedded specialists: "…or analytics capacity" → "…campaign, media or marketing operations capacity." |
| 16 | Lifecycle: "We keep mature brands growing…" → "…we help them keep growing…" |
| 18 | Media page: proof block added (see §5) |
| 19 | Unrendered industry roles: "content operations" → "campaign operations"; "Medical affairs leaders" and "Medical and KOL teams" entries deleted |
| 20 | Offering pages link draft insights only in review builds (filtered on `status` = approved) |
| Gap | /rfp/ "20 of 20 top global pharma" now carries the Indegene facts flag |

## 4. Strategy and SEO

- **P1-1 home.** The hero lead is now "We plan, run and measure omnichannel campaigns, events and media for life sciences brands, with one accountable team on your platforms." The "How it runs" link now reads "Your engagement manager, orchestrators and liaisons". Section order, hero video and hero statement are unchanged.
- **P1-2 category term.** The promise lines from the review were applied to `oneLiner` and to the hero `intro` (the hero renders `intro`) for all 7 offerings. Each now says pharma, biotech or life sciences in body copy.
- **P1-3 and P1-4 titles and descriptions.** Exact values from the review:
  - Campaign Ops: "HCP campaign build, QA and release operations"
  - AISO: "Pharma AI search visibility and monitoring"
  - Lifecycle: "Mature and pre-LOE brand growth for pharma"
  - Strategy: "Pharma omnichannel strategy and orchestration"
  - New descriptions on those pages plus Marketing Ops and Media.
- **P1-5 GEO.** "generative engine optimization, GEO" now appears in the AISO hero and one-liner. The new FAQ "Is this the same as generative engine optimization (GEO)?" also feeds the FAQPage JSON-LD. No figures and no placement promise.
- **P1-6 proof fallbacks (no V-flagged case in the most visible slots).**
  - Home featured: MS → urology
  - `featuredCases.home` and `.menu`: MS replaced by PPI
  - /what-we-do/ proof: pain-relief and oncology-dormant → EU channel-mix and restless-legs (urology kept)
  - Group 04 offer proof card: oncology-dormant → restless-legs ("32% more Rx for a mature brand")
  - Lifecycle featured: oncology-dormant → restless-legs (32%, 8,300), with ophthalmology and PPI as the extra tiles
  - Brand lead program: T2D → PPI
  - Procurement program: pain-relief → EU channel-mix
- **P1-7 buyer roles.**
  - Brand and commercial leaders start with Strategy, Media, Lifecycle and AI Search.
  - New "Omnichannel leads" tile (orchestrator text) starts with Strategy, Activation and EventOps, with the urology program.
  - New "Marketing operations leads" tile (liaison/SLA text) starts with Marketing Ops, Campaign Ops and Media, with the oncology launch program.
  - Medical affairs tile removed.
- **P1-8 and media tags.** The media page claims planning and buying of programmatic, EHR, search, social and endemic media. `media-planning-operations` was removed from **eu-channel-mix-optimization**, which ran no paid channel; the other 6 tagged cases all list paid channels. The media page now has the "Programs where paid media ran" proof strip linked to `/case-studies/?service=media-planning-operations`.

## 5. UX

- **Group names.** All groups now use `name` = `short`, so the panels, mega menu, drawer and footer match.
- **Proof in preparation.** Media Planning & Operations and AI Search Optimization now have an honest proof block (`proof.pending` in `services.json`, rendered by `pendingProof` in `pages-services.mjs`). Neither block invents results.
  - Media: says paid media ran in tagged programs and that results will be published when approved. Links to the filtered case list and all case studies.
  - AISO: "No AI search program is published yet…". Links to the parent AISO page and all case studies.

## 6. EventOps client decisions 8–11

| Item | Change |
|---|---|
| 8. No platforms in format boxes | `platforms` removed from each format, and the "Runs on" line removed from the template. One line on the EventOps page (`#platforms`) reads "Event platforms we run on: Cvent, Zoom, Microsoft Teams, ON24 and SpotMe", followed by the trademark line |
| 9. Compliance-rules line | Removed the dashed box from the EventOps drawing (height 520 → 476), its text-equivalent line, the "Compliance rules are set by the client…" scope sentence, and the FAQ "Who sets the compliance rules for an event? …eligibility, fair-market value, meals and transparency reporting…" |
| 10. Exact platform set | `eventops.json` (`platforms`, `partners`, FAQ), `services.json` event-operations `tools`, `lifecycle.json` stage 07 tools (+ Infobip for messaging), home platform line and PARTNER_GROUPS (also used on /how-we-work/), the system-context drawing and its text equivalent, and `site.json` partners (Zoom and Microsoft Teams added, no logo). The Activation `tools` list no longer repeats the event platforms; events are reached "through EventOps" |
| 11. No field events | Formats and copy now say "webinars, virtual and hybrid events, congress support and speaker programs" (EventOps intro and SEO, services entry, home EventOps band, lifecycle stage 07, Activation channels, the two industry "whyHere" lines). "HCP meetings" and "peer meetings" are gone from scope copy. **Speaker wording neutralized:** "Logistics and live meeting environments for speaker-led HCP education and peer meetings" → "Speaker-led HCP education, run as virtual or hybrid sessions on our event platforms, with speaker materials routed through your review." "Live and virtual delivery support" → "Live-session support for virtual and hybrid events". The FAQ now reads "Do you run field events or rep-hosted meetings? No. …stay with your field team. We run webinars, virtual and hybrid events, congress support and speaker programs, and hand engaged HCPs to your field team." The field handoff is kept |

## Handoffs (platform fixer: files not mine)

1. `src/lib/form-schema.mjs` lines 23 and 27. The contact topic labels "Strategy & orchestration" and "Mature brands" should use exact offering names (compliance P2-4).
2. `src/templates/components.mjs`:
   - Merge `TRADEMARK_NOTE` ("Product and company names…") into the "Product names…" wording (P1-3). My templates use their own local copy of the "Product names…" text.
   - `serviceCard` could show "Alongside the lifecycle" for `stageAll` services wherever it is used outside /rfp/.
   - IMG-10 slot label for AISO (P2-17).
3. CSS: optional style for `.ev-platforms` (EventOps platforms line) and `.run-plat--tm` (home trademark line on the midnight band). Both reuse existing classes and render without new CSS. Check contrast for `.run-plat--tm` on midnight.
4. `src/templates/layout.mjs` line 177. The mega-menu Cortex feature sentence waits on the approved Cortex sentence (P1-2).
5. QA (`tests/qa.mjs` is not run here): re-measure the 800-word cap on the offering pages. The promise lines added about 10 words each, and the new proof blocks add a few dozen words on Media and AISO.

## Owner items

- Approve one Cortex sentence. Then update the menu feature, `ai.json` `description` and the system drawing ("Audiences, next best action").
- Confirm the new case flags:
  - Content work by Indegene's Content team (5 cases)
  - Medical-information routing (oncology-dormant, MBC)
  - Ophthalmology "no field sales"
  - Specialty-diagnostic office outreach
  - The generalized field-force wording (CV LOE, DRE insight)
- Pain-relief and EventOps proof: confirm the "live meeting environments" were virtual, since EventOps does not run field events (flagged).
- Optional proof-of-scope line under the hero CTAs (SEO P1-1 alternative). Not added: it needs hero styling, and the hero copy block was kept stable.
- Zoom and Microsoft Teams logos, if a logo wall is reintroduced.
