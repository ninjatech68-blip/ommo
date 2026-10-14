# 03 · Navigation, information architecture and page structure

Parent: https://www.indegene.com · Practice site: Omnichannel Campaign Operations (local build at http://127.0.0.1:4173/)
Reviewed 7 Oct 2026. The parent was rendered with headless Chrome at 1440px desktop and 390px mobile, and its sitemap was read (https://www.indegene.com/sitemap.xml, 369 URLs). For the practice site I read `src/templates/layout.mjs`, `src/build.mjs` and `content/site.json`.

---

## 1. indegene.com: what the parent does

### 1.1 Global chrome

| Element | What indegene.com does | Evidence |
|---|---|---|
| Header | Centered logo bar (`header.top-logo-bar`), plus a **hamburger button** on desktop and a left **side rail** (`nav.sidenav-rail`) with icons: Home · Solutions · Platform · Company · Investors · Contact Us · "Gene" AI assistant orb. A flyout opens from the rail. There is no horizontal top nav and no header CTA button. | https://www.indegene.com/ |
| Primary IA (drawer) | **Solutions**: Strategy & Consulting; *Discovery & Development* (Clinical Development, Regulatory Affairs, Pharmacovigilance, Medical Affairs); *Launch & Commercialization* (Launch Excellence, AI Content Operations, **Campaign Operations**, AI Search Optimization, Lifecycle Optimization, Market Access & Pricing, Patient Services); *Technology & Operational Accelerators* (Technology Services, Data, Analytics & AI, Global Capability Centers, Enterprise Operations). **Platform**: Platforms & AI, Cortex Platform, Next Technology Accelerators. **Company**: About (Our Story, Leadership, Recognition, Social Responsibility, News); Impact (ESG / Sustainability); Insights (Industry Council, Blogs, Reports, Videos, Case Studies); Events (Indegene Digital Summit, at digitalsummit.indegene.com); Careers (Careers, Opportunities, Employees Portal). Then **Investors** (ir.indegene.com) and **Contact Us**. | Mobile drawer `nav.sidenav-mobile-drawer` |
| Mega menu content | Desktop Solutions flyout: numbered groups "01 Strategy & Consulting … 04 Technology & Operational Accelerators". Each item has a one-line promise, for example "Campaign Operations: Always-On Precision Engagement · Explore", plus a "See Cortex at Work" promo and five featured reports. | https://www.indegene.com/ |
| Persona entry | A homepage "tab ticker" links to role pages: Transformation, Technology & Data, **Commercial**, **Brand**, Medical Affairs, Regulatory Affairs and Clinical Development Leader. More role pages are in the sitemap (`/launch-commercialization-leader`, `/rd-medical-transformation-leader`). | https://www.indegene.com/brand-marketing-leader |
| Industry pages | **None.** The parent segments by role and by value-chain stage, not by industry (pharma, biotech, medtech, animal health). | sitemap |
| Search | No keyword site search. The homepage hero has an "Ask a question" box (Gene AI assistant), which also sits in the rail, with a privacy notice under the input. | https://www.indegene.com/ |
| Language / region | None. No selector and no `hreflang`. The whole site is English. | all pages |
| Breadcrumbs | Visible on almost every inner page ("Home / Solutions / Campaign Operations") and backed by `BreadcrumbList` JSON-LD. The contact page has none. | https://www.indegene.com/solutions/campaign-operations-pharma |
| Cookie consent | **OneTrust**, gated by geography (a request goes to `geolocation.onetrust.com`). No banner appeared from the test location (India), and GA4, UA, GTM `GTM-WVXKCDK`, Clarity, LinkedIn Insight, Google Ads, Bing and Zoho cookies were all set on first load. The footer has a "Cookie Settings" button and a "Cookies" link to `/indegene-cookie-policy`. | https://www.indegene.com/indegene-cookie-policy |
| Footer | Columns: **Solutions** (all 16) · **Platform** (3) · **Investors** · **Company** (Our Story, Leadership, Recognition, Social Responsibility, ESG / Sustainability, Careers, Contact Us, Global Ethics Committee). Legal row: "© 2026 Indegene — All rights reserved" · Policies · Indegene Speak Up · Cookies · Cookie Settings · Accessibility Statement. Social icons for LinkedIn, YouTube and Instagram. | footer |
| Legal URLs | Privacy: `/policies/privacy-policy` (and `/privacy-policy` 301s to it). Policies hub: `/policies`. Cookies: `/indegene-cookie-policy`. Accessibility: `/policies/accessibility-statement`. **No Terms of Use page** (`/policies/terms-of-use` returns 404). | https://www.indegene.com/policies |

### 1.2 Page templates

| Template | URL pattern | Structure |
|---|---|---|
| Solution | `/solutions/{slug}` (SEO slugs, for example `campaign-operations-pharma`) | Breadcrumb → H1 (the solution name) → promise H2 → problem → "shifts" → engine/method → proof → **Featured Insights** (3 cards) → capabilities → FAQ (with `FAQPage` schema) → closing CTA band → "Explore" cards linking sibling solutions. The CTA is solution-specific: "Book the Engagement Review", which goes to `/contact-us#contact-form-section`. |
| Platform | `/platform/{slug}` | https://www.indegene.com/platform/cortex: breadcrumb "Home / Platform / Cortex" → H1 "Cortex" → how it works → differentiators → Featured Insights → "Talk to Our Team" (`/contact-us`). `/platform` returns 404, so there is no hub. |
| Role page (stands in for industry) | `/{role}-leader` at the root | https://www.indegene.com/brand-marketing-leader: H1 role → problem H2 → "How It Works" (Ideation, Content creation, MLR, Activation, Measurement) → What Changes → What It Unlocks → Featured Insights → "Talk to Our Team". |
| Insights listing | `/insights/{type}` (blogs, reports, videos, case-studies, industry-councils) | https://www.indegene.com/insights/case-studies: breadcrumb, H1, card grid, a single "Filter" control. `/insights` 301s to the homepage, so there is no hub. |
| Case study | `/insights/case-studies/{slug}` | The Customer → The Challenge → The Solution → Outcomes → Featured Insights. "Download PDF" points to resources.indegene.com and "Talk to Us" is an in-page anchor. |
| Insight cross-links | `/what-we-think/{type}/{slug}` → **302 to insights.indegene.com** | Featured-insight cards on solution and role pages still use the legacy `/what-we-think/` paths. This is a parent inconsistency. |
| About | `/about/{slug}` (our-story, leadership, recognition, social-responsibility, strategic-advisory-board) | `/about` returns 404, so there is no hub. Our Story ends with "Talk to Our Team". |
| Careers | `/careers` → "Explore Open Roles" goes to careers.indegene.com | |
| Contact | `/contact-us` | One form (Full name, Email, Company, Type of enquiry = *Business Enquiry / Media Enquiry*), followed by office listings for the Americas, Europe and APAC. |

**CTA conventions:** the nav and footer say **"Contact Us"**. Inner-page CTA bands mostly say **"Talk to Our Team"**, case studies say "Talk to Us", and solution pages use a named offer ("Book the Engagement Review"). All of them route to `/contact-us`.

**Subdomain precedent:** the parent already spreads content across subdomains: insights.indegene.com, resources.indegene.com, careers.indegene.com, ir.indegene.com, gec.indegene.com and digitalsummit.indegene.com.

### 1.3 Where this practice sits in the parent IA

- **Solutions › Launch & Commercialization › Campaign Operations**, at https://www.indegene.com/solutions/campaign-operations-pharma ("Always-on Precision Engagement"). Its capability list overlaps ours almost entirely: Tandem Operating Model, Next Best Action Decisioning, Omnichannel Orchestration, Campaign Operations, Engagement Analytics, Field Enablement.
- Neighbours in the same group: AI Content Operations (overlaps our Content & MLR operations), Launch Excellence and Lifecycle Optimization.
- Role pages that cover the same ground: `/brand-marketing-leader`, `/medical-commercial-leader`, `/launch-commercialization-leader`.
- Parent case studies that overlap ours: "Driving 44% HCP engagement with an integrated omnichannel event strategy", "Delivering up to 7:1 ROI … omnichannel white space NPP" and "Boosting prescriptions through personalized formulary engagement" (all under https://www.indegene.com/insights/case-studies).
- **The parent links to the practice site nowhere.** No nav, footer, solution-page or case-study link points to it.
- No parent label uses "Omnichannel Campaign Operations", "EventOps" or "events services". The only "Events" item on the parent is its own Digital Summit.
- **What the subdomain serves today:** `https://oco.indegene.com/` returns 200 from S3/CloudFront, and the page title is **"IndegenexBMS"**. That is a client-named single-page app. Treat it as a risk before cutover. Confirm what it is, and that no client-specific content stays public.

---

## 2. Practice site: current structure

| Element | Current build |
|---|---|
| Utility bar | "Omnichannel Campaign Operations · a practice of **Indegene**", then Insights · Planning an RFP? · Trust Center · About · indegene.com |
| Logo | Practice wordmark with "by Indegene". Clicking it goes to the practice home `/`. |
| Primary nav (horizontal, mega menus) | What we do · EventOps · AI & Cortex · Who we serve · How we work · Case studies (the menu panel is labelled "Insights & proof"). Every panel shares an "I want to…" pill row. |
| Header CTA | "Talk to an expert" → `/contact/`. The same CTA repeats as a sticky mobile CTA, in the drawer and in the footer. |
| Routes (`src/build.mjs`) | `/what-we-do/{service}/`, `/eventops/`, `/ai/`, `/who-we-serve/{industry}/`, `/how-we-work/`, `/about/`, `/case-studies/{slug}/`, `/case-studies/outcomes/`, `/insights/{slug}/`, `/rfp/`, `/trust/`, `/contact/`, `/privacy/`, `/terms/`, `/cookies/`, `/partner-access/` |
| Footer | Endorsement line + two CTAs. Columns: What we do · EventOps · AI & Cortex · Who we serve · Company (How we work, Case studies, Insights, About, Trust Center, Contact, Partner portal, Careers ↗ indegene.com/careers). Legal: © Indegene · Privacy notice · Terms of use · Cookie policy (all local placeholders) · Cookie settings · Accessibility (`/trust/#accessibility`) |
| Breadcrumbs | `BreadcrumbList` JSON-LD on inner pages. Organization JSON-LD declares `parentOrganization: Indegene`. |
| Consent / analytics | Own banner, "Reject / Accept analytics", with a first-party collector at `/api/events`. `gtmId: null`. |
| Search | None. The case-study filter is the only search-like control. |
| Base URL | `site.json` `baseUrl: https://oco.indegene.com` |

---

## 3. Comparison and gaps

### 3.1 Moving between the two sites
- **Parent → practice: no path at all.** The parent Campaign Operations solution page is the obvious entry point, and it neither mentions nor links the practice site. This is the largest structural gap. The practice site can only be found by search or by direct link.
- **Practice → parent:** good. There is a utility-bar "indegene.com" link, the About page links "More about the parent company" (our-story, leadership, recognition, careers), Careers points out, and Cortex claims cite `/platform/cortex`. But the AI & Cortex menu items point only at local anchors (`/ai/#cortex`), not at https://www.indegene.com/platform/cortex.
- **Logo:** going to the practice home is correct for a sub-brand. The Indegene endorsement should also be clickable to the parent, either in the utility bar (now plain text inside `<strong>`) or as a separate Indegene mark, so the parent stays one click away on every page.

### 3.2 Labels and grouping against parent conventions

| Ours | Parent convention | Note |
|---|---|---|
| What we do | Solutions | Fine for a single practice. "Services" reads closer to the parent and is still distinct from "Solutions". |
| AI & Cortex | Platform › Cortex Platform | Keep it, but link out to the canonical Cortex page and use the parent's name, "Cortex Platform", where we refer to it. |
| Who we serve (by industry) | Role pages (Brand / Commercial / Medical Affairs Leader) | The parent has no industry axis. Our "By role" entries should deep-link to, or mirror, the parent's role pages. |
| Case studies / "Insights & proof" | Company › Insights › Case Studies | The top-level label "Case studies" and the panel title "Insights & proof" disagree. Use one label. |
| Talk to an expert | Contact Us (nav) / Talk to Our Team (body) | We add a third CTA verb. Prefer "Talk to our team" to match the parent. |
| Trust Center | Policies (footer) | No parent equivalent. Keep it, but link the parent Policies hub from inside it. |
| Planning an RFP? | none | A good practice-specific addition. Keep it. |

The parent uses a hamburger and side rail with no horizontal nav. **We should not copy that pattern.** A focused practice site with six items does better with a visible top nav. The parity that matters is in labels, legal, consent, contact routing and the Indegene endorsement, not in the shape of the menus.

### 3.3 Footer and legal parity
- Our `/privacy/`, `/terms/` and `/cookies/` pages are **placeholder stubs** with "Approved … text" owned by Legal. The parent has an approved **Privacy Policy** (`/policies/privacy-policy`) and **Cookie Policy** (`/indegene-cookie-policy`), but **no Terms of Use**.
- **Recommendation:** link Privacy and Cookies straight to the parent pages, labelled "Privacy Policy" and "Cookie Policy" to match. Add "Policies" (`/policies`), "Accessibility Statement" (`/policies/accessibility-statement`) and "Indegene Speak Up". Delete the local Terms stub or ask Legal for a site terms page. Keep only a short local "Cookies on this site" annex if this site sets different cookies from the parent's list.
- Missing from our footer compared with the parent: Investors (ir.indegene.com), the parent socials (LinkedIn, YouTube, Instagram), Global Ethics Committee and Speak Up. Our copyright line "© 2026 Indegene. All rights reserved." matches the parent's.

### 3.4 Contact routing
- We have our own `/contact/` and the parent has `/contact-us` with Business / Media enquiry types. Keeping our own form is right, because it qualifies the lead for the practice. But the form must (a) feed the same CRM queue with a practice source tag, (b) send media enquiries on to the parent's media route, and (c) use the same consent wording. The parent wording is "I agree to share my information with Indegene and understand it will be used as described in its Privacy Policy. I agree to receive communication from Indegene."
- The parent Campaign Operations CTA ("Book the Engagement Review") lands on the generic parent contact page. Agree with corporate marketing whether practice-qualified enquiries from that page should come to our `/contact/` instead.

### 3.5 Insights and case studies (duplicate or link)
- We host 3 insights and 15 case studies locally. The parent hosts omnichannel case studies under `/insights/case-studies/` and reports on insights.indegene.com. The practice's own results (the whitespace, Digital Rep Equivalence and launch cases) do not seem to be on the parent, so **keeping them local is justified**.
- Where a programme appears on both sites, keep one canonical URL and link to it from the other site, so the two never carry duplicate bodies.
- **Insights:** keep only practice-authored points of view here. Add a "More from Indegene" rail that links to parent omnichannel content, such as https://www.indegene.com/insights/videos/achieve-omnichannel-excellence-with-indegenes-hyper-automated-ai-platform and the strategic-omnichannel report. Do not copy them over.

### 3.6 About and careers
- About is practice-scoped and points to the parent's story, leadership and recognition pages. **This is the right model; keep it.** Rename the menu item "Part of Indegene" and keep "About" scoped to the practice. Do not reproduce parent leadership or corporate history.
- Careers already links out. Point it at https://careers.indegene.com (open roles) or `/careers`, with no local careers page.

### 3.7 URL strategy: subdomain or path
| | `oco.` subdomain (current `baseUrl`) | `www.indegene.com/{path}` (for example `/omnichannel-campaign-operations/`) |
|---|---|---|
| SEO | Starts with its own domain authority and competes with `/solutions/campaign-operations-pharma` for "campaign operations pharma" | Inherits parent authority. Cannibalisation can be managed as a parent and child of one section. |
| Brand | Reads as a separate microsite | Reads as part of Indegene |
| Operations | Independent stack, deploys and consent (what we have now) | Needs reverse-proxy or CMS integration with the parent's stack, plus shared GTM and OneTrust |
| Visible copy risk | **The hostname exposes the abbreviation the brand rules ban from visible copy** (address bar, link previews, email signatures, canonical tags) | No abbreviation |
| Precedent | Parent already uses insights., resources., careers. and digitalsummit. | Solutions all live under `/solutions/` |

**Recommendation:** the long-term target is a path under the parent, for example `https://www.indegene.com/solutions/campaign-operations-pharma/…` as a section, or `/omnichannel-campaign-operations/` reverse-proxied to this build. If the subdomain has to stay for operational reasons, **do not use the abbreviation**. Pick a readable host such as `omnichannel.indegene.com` or `campaignops.indegene.com`, and 301 the current host to it. Either way, this is a technical decision for corporate marketing and IT, and nothing in visible copy should name the host. The current subdomain serving "IndegenexBMS" needs an owner decision before cutover in any case.

### 3.8 Analytics, consent and search
- **Consent:** the parent uses OneTrust (geo-gated) with a "Cookie Settings" footer button. We have a custom banner with our own consent version. One brand should not show visitors two different consent experiences. **Must:** reuse the parent's OneTrust domain script (or a sibling property) so a choice made on the parent carries over, or document why it cannot. Our stricter pattern (nothing fires before Accept) is better practice than what the parent shows from India. Keep it, and align the categories with the parent's: Strictly necessary, Performance, Functional, Targeting.
- **Analytics:** the parent runs GTM `GTM-WVXKCDK` with GA4 `G-J820RLJN1N` and still fires UA `UA-33610717-1`. We have `gtmId: null` and a first-party collector. **Should:** use a GA4 property shared with the parent (or a roll-up property) with cross-domain linking, so journeys from the parent to the practice can be attributed. Without that, we cannot measure the parent→practice link recommended above.
- **Search:** neither site has keyword search. The parent offers an AI "Ask a question" assistant. We don't need site search at our size (about 40 pages). **Could:** later add the parent's Gene assistant, scoped to practice content, if corporate supports it.
- **Breadcrumbs:** the parent shows visible breadcrumbs on every inner page. We emit JSON-LD, and visible crumbs appear on some heroes through `phero`. Make them visible on every inner template, including service, industry, case and insight pages.

---

## 4. Recommendations

### Must
1. **Create the parent→practice link.** Add a "Explore the Omnichannel Campaign Operations practice" block and CTA to https://www.indegene.com/solutions/campaign-operations-pharma, and list the practice under Solutions › Launch & Commercialization in the parent nav and footer, either nested under Campaign Operations or as a sibling item. The owner is Indegene corporate web. Without this the sub-site is orphaned.
2. **Settle positioning against the parent Campaign Operations page.** Agree which page owns which query: the parent page for the category, the practice site for depth (services, EventOps, proof, RFP). Cross-link both ways and align capability names (Tandem, NBA, Orchestration, Engagement Analytics, Field Enablement) so a buyer doesn't see two different stories.
3. **Legal links go to the parent.** Privacy Policy → `/policies/privacy-policy`. Cookie Policy → `/indegene-cookie-policy`. Add Policies, Accessibility Statement and Speak Up. Retire the placeholder `/privacy/` and `/terms/` (keep 301s to the parent).
4. **Consent parity:** use the same OneTrust (or an equivalent with the same categories and wording) and the same form-consent text as the parent contact form.
5. **URL decision:** make an explicit decision on host and path, recorded with IT and corporate marketing. Do not launch on a hostname that contains the banned abbreviation without sign-off, and resolve what `oco.indegene.com` currently serves ("IndegenexBMS").

### Should
6. Make the Indegene endorsement clickable to the parent on every page (utility bar), and add an Indegene mark in the footer.
7. Align CTA language to "Talk to our team", with named offers kept for contextual CTAs ("Planning an RFP?"). Drop "Talk to an expert" so the parent and practice don't use three verbs between them.
8. Point Cortex mentions and the AI menu "Indegene Cortex" item at https://www.indegene.com/platform/cortex as the canonical page, and keep `/ai/` for practice-specific AI.
9. Route contact through the shared CRM with a practice source tag, and send media enquiries to the parent.
10. Shared or roll-up GA4 with cross-domain linking. Tag the parent→practice CTA.
11. Show visible breadcrumbs on every inner page, matching the parent's "Home / Section / Page" pattern.
12. Merge the "Case studies" and "Insights & proof" labels into one. Make "By role" link to the parent role pages where they exist.

### Could
13. A "More from Indegene" insight rail that pulls parent omnichannel reports, videos and case studies by link.
14. Add the parent socials and Investors link to the footer.
15. A scoped Gene AI assistant later, in place of keyword search.

---

## 5. Proposed navigation (sub-brand of indegene.com)

**Utility bar** (every page)
`[Indegene logo ↗ indegene.com]  Omnichannel Campaign Operations · a practice of Indegene` …… `Insights · Trust Center · Planning an RFP? · Indegene Solutions ↗`

**Header**
`[Omnichannel Campaign Operations · by Indegene] → practice home`

| Primary | Contents |
|---|---|
| Services | Plan (Audience & journey strategy, Content & MLR operations) · Build & deploy (Campaign operations, Event operations, Platform integration & automation) · Run & measure (Field & virtual engagement, Measurement & analytics) · *Featured:* the lifecycle |
| EventOps | Formats · Plan, run, measure · Event platforms |
| AI & Cortex | Cortex Platform ↗ indegene.com/platform/cortex · Agentic workflows · Prompt library · Targeting IP · Responsible AI |
| Who we serve | Industries (4) · By role → Brand leader ↗, Commercial leader ↗, Medical affairs leader ↗ (parent role pages) |
| How we work | Lifecycle · Engagement models · Why Indegene · Trust Center |
| Proof | Case studies · Outcomes at a glance · Insights |
| **CTA** | **Talk to our team** → `/contact/` |

## 6. Proposed footer

```
[Indegene logo]  Omnichannel Campaign Operations — a practice of Indegene.        [Talk to our team] [Planning an RFP?]

Services            EventOps          AI & Cortex                  Who we serve        Practice            Indegene ↗
– 7 service lines   – Overview        – AI overview                – Pharma            – How we work       – Solutions (Campaign Operations)
                    – Formats         – Cortex Platform ↗          – Emerging biotech  – Case studies      – Our Story
                                      – Agentic workflows          – Medtech & Dx      – Insights          – Leadership
                                                                   – Animal health     – About the practice– Recognition
                                                                                       – Trust Center      – Careers (careers.indegene.com)
                                                                                       – Contact           – Investors (ir.indegene.com)
                                                                                       – Partner portal    – Contact Indegene (/contact-us)

© 2026 Indegene — All rights reserved · Privacy Policy ↗ · Cookie Policy ↗ · Cookie Settings · Policies ↗ · Accessibility Statement ↗ · Indegene Speak Up ↗      [LinkedIn] [YouTube] [Instagram]
```

All ↗ links go to the indegene.com URLs listed in section 1.1.
