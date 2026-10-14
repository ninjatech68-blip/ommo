# OCO website v2 — plan

Inputs: owner feedback (6 Oct 2026), `docs/research/competitor-research.md`, `docs/research/source-content-analysis.md`, `docs/research/indegene-brand-credentials.md`, `docs/research/design-spec.md`. Owner decisions: EventOps scope covers webinars & virtual events, congress & conference support, speaker programs & HCP meetings, registration / event apps / follow-up; AI branded "Powered by Indegene Cortex" with agentic workflows built on Salesforce Agentforce; Indegene parent credentials may be shown, labelled and sourced.

## What changes from v1 (and why)

| Owner feedback | v1 cause | v2 response |
|---|---|---|
| Looks old; scale and credentials not credible | Light, text-heavy, no imagery, no parent credentials | Dark "operations engine" hero with brand 3D renders; Indegene endorsement, trust strip and analyst/security badges in the first scroll; modern type (Outfit / Nunito Sans / Space Mono, the parent's system) |
| Navigation all around case studies | IA led by problems + proof; case metrics on every nav item | Nav led by services: What we do · EventOps · AI & Cortex · Who we serve · How we work · Case studies |
| Elements hidden in navigation | Mega menus with no descriptions; services buried in capability pages | Every service visible in the menu with a one-line description; services index page; footer lists everything |
| Follow the original site's direction | v1 replaced the original spine | Original backbone restored: Who we serve (4 segments + roles), Capabilities (Strategy → Analytics), Why choose us (3 proofs), GenAI top-level, case library with its 6 tags |
| Can't establish what the business does | Abstract operating-model language | One plain line: "We plan, build, deploy and measure omnichannel campaigns and events for life sciences brands." Seven concrete service lines taken from the case studies and the original CMS service lists |
| AI and EventOps bleak or missing | Source evidence weak; both buried | Top-level EventOps and AI & Cortex sections and pages; AI story joins GenAI operations with the AI/ML IP that has measured outcomes |
| Propose an exploded workflow | v1 had a 6-step loop | Interactive 10-stage "Where we come in" lifecycle with OCO role, services, IP/platforms and proof per stage |
| More graphic; formatting weak | Few visuals | Brand renders, glass panels, SVG lifecycle and DRE graphics, icon system, big-number bands, dark/light rhythm |

## Information architecture

Primary navigation (desktop mega menus, each item with a one-line description):

1. **What we do** → `/what-we-do/` + 7 service lines
   - Audience & Journey Strategy
   - Content & MLR Operations
   - Campaign Operations & Activation
   - Event Operations (also top-level)
   - Field & Virtual Engagement
   - Platform Integration & Automation
   - Measurement & Analytics
2. **EventOps** → `/eventops/` (webinars & virtual events · congress & conference · speaker programs & HCP meetings · registration, apps & follow-up; Plan / Run / Measure; Cvent, ON24, SpotMe)
3. **AI & Cortex** → `/ai/` (Powered by Indegene Cortex · agentic workflows on Salesforce Agentforce · Prompt Library · AI/ML targeting IP: NEXT, HCP Smart Profile, Invisage, DRE, Customer Scoring · responsible AI)
4. **Who we serve** → `/who-we-serve/` + Pharmaceuticals, Emerging biotech, Medical devices & diagnostics, Animal health (role entries: commercial, brand & marketing, medical affairs)
5. **How we work** → `/how-we-work/` (exploded lifecycle, the 6 capability stages Strategy → Analytics, engagement models, delivery & governance) and `/why-oco/` (Pharma-native expertise · Compliance-by-design · Omnichannel execution at scale · Indegene credentials)
6. **Case studies** → `/case-studies/` + 15 cases + outcomes
- Utility bar: Insights · Planning an RFP? · Trust Center · About · Careers (indegene.com)
- CTA: Talk to an expert

## Homepage (13 sections)

1. Hero (dark, `banner.webp`): plain statement of what OCO does + verbs; CTAs Explore what we do / Talk to an expert; floating OCO stat chips
2. Endorsement + trust strip: "A practice of Indegene" + 20 of top 20 pharma, 27+ years, 5,500+ professionals, 80+ markets; analyst and security badges (all labelled Indegene, sourced)
3. What we do: 7 service tiles with icons
4. Where we come in: interactive 10-stage exploded lifecycle
5. EventOps spotlight: 4 formats, Plan / Run / Measure, Cvent · ON24 · SpotMe
6. AI & Cortex: Powered by Indegene Cortex, AI across the lifecycle cards, governance principles
7. OCO by the numbers: 20K+ campaigns, 35+ organizations, 80+ countries, 40+ languages, 1.8M HCPs
8. Digital Rep Equivalence explainer (to-scale chart)
9. Platforms & partners wall
10. Who we serve: 4 segments + roles
11. Why OCO: 3 proofs (original site)
12. Results: 3 case tiles (supporting) + link to library
13. Insights + closing CTA band (expert + RFP)

## Content rules (unchanged)

No invented clients, results, volumes, certifications or testimonials. Parent facts are labelled "Indegene" with source URLs and a verify flag in review builds. EventOps volumes, delivery sites and named people remain owner-tagged placeholders. The release gate still blocks production until all are resolved.

## Team and sequence

1. Research (done): competitor, source content, brand/credentials.
2. Design spec (UX/UI design director): tokens, nav, homepage wireframe, templates, components.
3. Build (engineering): new content model (services, lifecycle, eventops, ai, credentials), new design system and templates on the existing engine (forms, security, analytics and tests kept).
4. QA + independent re-review: automated suite, buyer personas against the owner's 8 feedback points, content integrity.
