# Indegene parent brand and credentials: research for the OCO redesign

Research date: 6 Oct 2026. Sources are indegene.com pages as live on that date unless a date is given. "Verbatim" means text copied from the page or its HTML. Third-party sources are labelled as such. Anything that only a third party reports is marked **[3rd-party, verify]** and should not go on the OCO site until Indegene Corporate Communications or IR confirms it.

---

## 1. Parent visual identity (as observed on www.indegene.com)

The site is a 2026 Next.js rebuild. The CSS comments carry dates from July to September 2026, so this is the current brand expression.

**Positioning and tone**
- Hero: "The AI-Native Operating Partner for Modern Life Sciences". Signature line: "From Promise to Performance". Footer: "We Are Indegene. From Promise to Performance." (https://www.indegene.com/, https://www.indegene.com/contact-us)
- Heritage line: "Life sciences is all we've ever done — for nearly thirty years." (https://www.indegene.com/)
- The tone is confident, outcome-led and focused on operating models. The site talks about accountability ("one accountable system that delivers outcomes", https://www.indegene.com/about/our-story) and avoids vague service lists. Navigation is organised by **buyer persona**: Transformation Leader, Technology & Data Leader, Commercial Leader, Brand Leader, Medical Affairs Leader, Regulatory Affairs Leader, Clinical Development Leader.

**Typography** (from CSS custom properties in https://www.indegene.com/_next/static/chunks/0.thf9o5zhbd6.css and inline styles on the home page)
- `--font-body: "Outfit"`
- `--font-heading: "Nunito Sans"`
- `--font-display: "Raleway"`
- `--font-mono: "Space Mono"` (used for kickers, labels and data)

All four are Google Fonts.

**Colour** (counted from hex values in the home page HTML and CSS)

| Role | Hex | Notes |
|---|---|---|
| Brand cyan | `#00C0F3` | Most-used brand accent (35 instances) |
| Brand magenta | `#ED0677` | Second accent (29). Very close to OCO's `#ed0977` |
| Deep magenta / purple | `#C5007C`, `#8B2A8F` | Used in gradient stops |
| Brand blues | `#003EA1` (`--color-icon-base`), `#0056B8`, `#003B71` | Icon and link blues. Close to OCO's `#004e9d` |
| Ink | `#0f172a` (slate-900), `#334155`, `#64748b` (muted) | Text |
| Light surfaces | `#ffffff`, `#f8f8f8`, `#f1f5f9` | |
| Dark-mode ground | `#020510`, `#0a1128`, `#060e24` (cards at 60% alpha) | Deep navy-black "space" sections |

The site ships light and dark token sets. Signature effects are cyan-to-magenta gradient underlines on tabs ("gradient bottom line via ::after"), glass cards with `inset 0 1px 0 rgba(255,255,255,.2)` highlights, and dark hero bands with a canvas "wave" or globe backdrop.

**Imagery and iconography.** There are three kinds of imagery:
- Documentary-style corporate photography: meetings, HCPs using devices, stand-ups (https://www.indegene.com/about/our-story).
- Formal neutral-background headshots (https://www.indegene.com/about/leadership).
- Product diagrams, for example a hub-and-spoke "AI Cortex" disc with orbiting icons.

Icons are single-colour line icons in `#003EA1`, white on dark backgrounds.

**Layout and motion.** The layout uses large full-bleed hero bands, sticky-overlap scroll "stages", accordion card groups (a "seven-card dense group"), carousels with a peek of the next card on mobile, and big-number stat rows. Motion is restrained. CSS comments say the team removed "twitching" and opacity transitions on photos, and they treat decorative layers as inert.

**How scale is displayed.** Scale appears as big-number stat strips: "27+ years", "20 / 20 Trusted by top 20 global pharma companies", "5500+ professionals globally", "80+ markets operational", "~1 in 3 with deep domain specialization" (https://www.indegene.com/about/our-story). Below that sits a logo wall of analyst badges and awards on https://www.indegene.com/about/recognition, arranged on tabs by year (2021–2026).

---

## 2. Publicly stated credentials

### 2a. Company facts

| Fact | Exact wording | Source |
|---|---|---|
| Experience | "27+ years" / "for nearly thirty years" | https://www.indegene.com/ |
| Clients | "20 of the top 20 global pharmaceutical companies" | https://www.indegene.com/ |
| Clients (alt.) | "20 / 20 Trusted by top 20 global pharma companies" | https://www.indegene.com/about/our-story |
| People and reach | "5500+ professionals globally"; "80+ markets operational"; "~1 in 3 with deep domain specialization" | https://www.indegene.com/about/our-story |
| People and reach (careers) | "More than 5500 Indegeons in 11+ countries support commercial, medical, regulatory, and clinical work across 80+ markets." | https://www.indegene.com/careers |
| Mission | "We are the strategic operating partner for the life sciences industry, bringing together strategy, technology, AI, and operations into one accountable system that delivers outcomes." | https://www.indegene.com/about/our-story |
| Offices (contact page) | **Americas:** Princeton NJ (Indegene, Inc., 150 College Rd W), Los Angeles/Calabasas CA, Oxford MS, Guadalajara (Mexico), Toronto. **Europe:** London (Indegene Healthcare UK Ltd), Binningen (Switzerland), Cork (Ireland), Frankfurt, Madrid. **Asia Pacific:** Bengaluru (two sites, Indegene Limited), Hyderabad, Pune, Mumbai, NCR, Singapore, Tokyo (two sites), Shanghai | https://www.indegene.com/contact-us |
| Leadership | "Manish Gupta – Chairman and Chief Executive Officer"; Viveksheel Ghai – "Executive Vice President - Enterprise Commercial Solutions"; Tarun Mathur – "Chief Technology Officer"; Suhas Prabhu – "Chief Financial Officer" | https://www.indegene.com/about/leadership |
| Founding year 1998 | Not found as text on the current indegene.com pages. Third parties say "founded in 1998"; Indegene Limited was incorporated 16 Oct 1998 | https://en.wikipedia.org/wiki/Indegene **[3rd-party, verify]**. "27+ years" on indegene.com is consistent with 1998 |
| Stock listing | NSE: INDGN, BSE: 544172. Listed 13 May 2024 at a ₹452 issue price | Investor site https://ir.indegene.com/ exists. Listing date from https://www.business-standard.com/amp/markets/news/indegene-makes-strong-stock-market-debut-lists-46-premium-over-issue-price-124051300230_1.html **[3rd-party; ticker is safe to use]** |
| FY26 scale | Revenue ₹35,105 Mn (+23.6% YoY); active clients 73→91; 53 clients above $1M | Reported via https://www.investywise.com/indegene-limited-q4-fy26-financial-results/ **[3rd-party; check the official FY26 investor presentation on ir.indegene.com before use]** |
| Annual report | "Annual Report FY 2024-25" ("AI Nuance / AI Noise — Tune out, Tune in") | https://ir.indegene.com/media/ur2n04nx/indegene-ar-2024-25_05062025.pdf |

**Out of date or inconsistent:**
- The careers page says "11+ countries". The contact page lists offices in about 12 countries (US, Mexico, Canada, UK, Switzerland, Ireland, Germany, Spain, India, Singapore, Japan, China). "11+" is accurate but understates the footprint.
- "5500+" may lag. Third-party trackers suggest about 5,700–6,700 people in 2026.
- Old "55 countries / 14 offices" statements found in third-party profiles should not be used.

### 2b. Analyst recognitions (https://www.indegene.com/about/recognition, verbatim)
- "Leader in Everest Group's Life Sciences Digital Services Specialists - PEAK Matrix Assessment ® 2024"
- "Leader in Everest Group's Life Sciences Sales and Marketing Operations - PEAK Matrix Assessment ® 2023" ← **the most relevant to OCO**
- "Leader in Everest Group's Life Sciences Commercial Services Specialists -PEAK Matrix Assessment® 2022"
- "Front-runner in Operationalizing Generative AI Life Sciences - Everest Group" (2025 tab)
- "Leader in ISG's Provider Lens for Life Sciences Digital Services" (2025 tab)
- "Market Leader in HFS Horizons: Life Sciences Service Providers, 2023 Report"
- Everest Group PEAK Matrix 2025 Leader, Life Sciences AI and Analytics Services for Commercial (summarised from the 2025 tab)

No Gartner or Forrester recognition was found. Do not claim one.

**Out of date:** the Sales and Marketing Operations Leader badge is from 2023. Check whether there is a 2025 or 2026 refresh before featuring it prominently, and always show the year.

### 2c. Awards (same page, selection)
- Stevie® Awards 2025: Bronze, Technology Breakthrough of the Year (Artificial Intelligence; Healthcare Technology)
- Stevie® Awards 2024: Silver, Technical Innovation; Bronze, Technology Breakthrough
- "Deloitte Technology Fast 50 India 2024 in HealthTech"
- "BIG Innovation Award 2025"
- "Analytics India Magazine: Data Engineering Company of the Year 2024"
- "AI Breakthrough 2024: Data Warehouse Solution of the Year"
- MM+M Awards 2025 (Use of Data and Analytics)
- Brandon Hall Gold 2025
- Great Place to Work India (multiple years)
- "CMO Asia 2022 - Best Multichannel Integrated Marketing Campaign in Digital Marketing" (relevant to campaigns, but dated 2022)

### 2d. Certifications and trust
- "CMMI Level 5 Certified" (2026 tab), "Rated Platinum 2025 by Cybervadis", "Ecovadis ESG Assessment 2025: Silver Medal", CDP Discloser 2026. Source: https://www.indegene.com/about/recognition
- ISO/IEC 27001:2022 and ISO/IEC 27701:2019, certified by BSI. The same document mentions SOC 2: "maintains current security audit certifications including SOC 2 and ISO/IEC 27001". Source: https://resources.indegene.com/indegene/pdf/policies/docs/technical-and-organizational-measures.pdf
- India delivery centres certified to ISO 9001, 14001, 45001, 27001 and 27701; ISO 27001 coverage at 100% of operational delivery centres in FY24 and FY25. Source: https://resources.indegene.com/indegene/pdf/policies/sustainability/indegene-limited-sustainability-report-fy-2024-25.pdf
- HIPAA: no explicit certification statement was found. Do not claim one.

### 2e. Technology partnerships
The recognition page has a partners section listing "Amazon Web Services (AWS)", "Microsoft", "Google Cloud", "Salesforce", "Adobe" and "Veeva" (https://www.indegene.com/about/recognition). No partner tier, such as "Salesforce Summit", is stated. Use the partner names only and follow each partner's logo-usage rules.

### 2f. Platforms and GenAI
- **Cortex**: "the intelligence layer that powers how modern life sciences operations run." "Cortex doesn't sit on top of operations. It is embedded inside them." Sources: https://www.indegene.com/, https://www.indegene.com/platform/cortex
- **Tandem**: an operating model and data system. "3.5M+ HCP profiles informing Tandem." Source: https://www.indegene.com/solutions/campaign-operations-pharma
- Other named offers: "Agentforce Starter Kit for Life Sciences", "Agentic Just-In-Time Content", "AI Search Optimization", "AI Content Operations" (https://www.indegene.com/, https://www.indegene.com/solutions/ai-content-operations), plus Platform AI and NEXT Technology Accelerators (https://www.indegene.com/platform/next-technology-accelerators).
- Cortex case: "AI avatars enabled personalized video localization across 13+ markets, boosting production efficiency by 32%." Source: https://www.indegene.com/platform/cortex

---

## 3. How indegene.com treats OCO, campaign and event operations

- **"Campaign Operations"** is a top-level solution in the global navigation, linking to https://www.indegene.com/solutions/campaign-operations-pharma. The page is positioned as **"Always-on Precision Engagement"**. It frames the problem as "The Calendar Mismatch" and runs a "Precision Engagement Engine" loop: **Sense → Decide → Deliver → Learn**. Capabilities listed: Tandem Operating Model, Next Best Action Decisioning, Omnichannel Orchestration, Campaign Operations (Veeva and Salesforce Marketing Cloud), Engagement Analytics, Field Enablement. Stats on the page: "50% faster campaign deployment", "500M customer interactions", "3.5M+ HCP profiles", and a case with "50%+ HCP engagement increase", "3.9% increase in prescribing", "4:1 ROI".
- Careers mentions "omnichannel engagement, campaign operations" as a job family (https://www.indegene.com/careers).
- Omnichannel thought leadership: "Execute Omnichannel as a Connected Operating Model" (https://www.indegene.com/what-we-think/reports/strategic-omnichannel-for-pharma) and "Building consent for omnichannel pharma" (https://www.indegene.com/what-we-think/reports/building-consent-for-omnichannel-pharma).
- **"Omnichannel Campaign Operations", "OCO", "event operations"/"EventOps" and links to oco.indegene.com: none found** in the HTML of the home, our-story, careers or contact pages, or in the navigation. The full practice name appears publicly only as a LinkedIn job title ("Director - Omnichannel Campaign Operations - Indegene", https://www.linkedin.com/in/nilesh-gokhale-b9844a23/).
- **Implication:** OCO's site should adopt the parent vocabulary: Campaign Operations, Always-on Precision Engagement, Tandem, Cortex-powered execution. Ask corporate to link oco.indegene.com from the Campaign Operations solution page. That cross-link is the strongest trust signal available.

---

## 4. Recommendations

### 4a. Credentials OCO can borrow, and how to attribute them

Use a persistent endorsement line in the header or footer and in the trust strip:

> **Omnichannel Campaign Operations, a practice of Indegene (NSE: INDGN · BSE: 544172)**, the AI-native operating partner to 20 of the top 20 global pharma companies.

**Trust strip (big numbers, each with a footnoted source):**
- "20 of top 20 global pharma" (indegene.com)
- "5,500+ Indegeons" (our-story)
- "80+ markets" (careers)
- "27+ years in life sciences" (home)
- "Listed on NSE & BSE since 2024" (verify the date with IR)

Label all of these as Indegene figures. OCO-specific volumes (campaigns per year, emails deployed, events run) must come from OCO's own data and be labelled "OCO".

**Badge row:**
- Everest Group PEAK Matrix® Leader, Life Sciences Sales & Marketing Operations 2023. Show the year, and get the badge from Everest under Indegene's licence.
- ISG Provider Lens Leader, Life Sciences Digital Services 2025.
- Everest Front-runner, Operationalizing GenAI 2025.

**Trust and security band:** ISO/IEC 27001:2022 and ISO/IEC 27701 (BSI), SOC 2, CMMI Level 5, EcoVadis Silver 2025. Write them as "Indegene holds…" so they are not presented as OCO-specific audits.

**Platform band:** "Powered by Indegene Cortex" and "Built on Salesforce Marketing Cloud & Veeva". The partner names appear on indegene.com, but use partner logos only per partner guidelines.

**Do not claim:** Gartner or Forrester recognition, HIPAA certification, partner tiers, or the 1998 founding year (until IR confirms it).

### 4b. Visual direction: "Precision Engine"

This direction keeps the parent brand's DNA (cyan-to-magenta energy, deep-navy stages, Outfit and Nunito Sans) and pushes it further toward graphic systems. The aim is to look like a large, global operation rather than a small agency.

**Palette**

| Token | Hex | Use |
|---|---|---|
| OCO Blue (primary) | `#004e9d` | Brand anchor, CTAs, links |
| Indegene Deep Blue | `#003EA1` | Icons, hover |
| Midnight | `#020510` / Navy `#0a1128` | Dark hero and "engine room" sections |
| Signal Cyan | `#00C0F3` | Data highlights, live states, gradient start |
| OCO Magenta | `#ed0977` | Accent and gradient end. Keep within ΔE of parent `#ED0677` |
| Plum | `#8B2A8F` | Gradient mid-stop, tertiary data series |
| Ink / Muted | `#0f172a` / `#64748b` | Text |
| Surface | `#ffffff` / `#f1f5f9` | Light sections |
| Signature gradient | `linear-gradient(110deg,#004e9d 0%,#00C0F3 45%,#ed0977 100%)` | Use sparingly: hero keyline, stat underline, active tab |

Use magenta as an accent only (at most about 10% of a view). On dark backgrounds, use cyan for text and data. Check AA contrast: magenta on white works only for large text.

**Type pairing (Google Fonts)**
- Primary option: **Outfit** for display and headlines (600–700, tight tracking −1 to −2%), **Nunito Sans** for body, **Space Mono** for kickers, stat labels and timestamps. This is the same set as the parent, which reinforces the "part of Indegene" link.
- Alternative for a sharper, more editorial feel: **Sora** display with **Inter** body. This departs further from the parent.

**Imagery, 3D and illustration**
- Replace stock photos of handshakes and laptops with a graphic system. The hero should be an abstract 3D "orchestration engine": glossy glass and particle rings in blue, cyan and magenta, with channel nodes (email, rep, web, event, social) orbiting a core. This echoes the parent's Cortex hub-and-spoke.
- Show the Sense → Decide → Deliver → Learn loop as an animated diagram.
- A world map or globe of delivery hubs drawn from the contact-page cities shows scale at a glance.
- When photography is needed, use real Indegene operations-floor and team shots with a navy duotone and a cyan rim-light grade. Use authentic HCP-in-context shots, never generic stock.
- Icons: 1.5px line icons on a 24px grid in `#003EA1`, with optional gradient fills on hover.

**Data visualisation**
- Make big numbers the hero element: Outfit at 64–120px, with a gradient underline and a Space Mono caption that includes the source.
- Use live-feeling dashboards: KPI tiles, sparklines and a "campaigns in flight" ticker. Animated Sankey charts work well for channel flows.
- Order series colours as OCO Blue, Cyan, Magenta, Plum, Slate. Use thin gridlines and direct labels instead of legends. Dark mode uses `#0a1128` cards with a 1px `rgba(255,255,255,.12)` border.

**Motion**
- Motion should be purposeful and quiet, in line with the parent's no-twitch rules. Scroll-linked reveals run at 200–400ms with ease-out (`cubic-bezier(.2,.7,.2,1)`). Numbers count up once when they enter view. The engine diagram loops slowly, about 20s per orbit. Sections use the parent's sticky-overlap pattern.
- Honour `prefers-reduced-motion`.
- Do not use parallax on text, autoplaying video with sound, or opacity flicker on photos.

**Layout**
- Use a 12-column grid with a 1280–1440px max width. Alternate light and Midnight bands.
- Organise navigation by persona, like the parent: Brand Leader, Commercial Ops, Digital/Omnichannel Lead.
- Give the endorsement line, trust strip and badge row a fixed position above the fold or directly beneath the hero, so scale and credentials are visible within the first scroll.
