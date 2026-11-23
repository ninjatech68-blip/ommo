# 02 · Indegene.com visual system review

**Scope:** the live public site https://www.indegene.com, captured 23 Nov 2026 with headless Chrome (playwright-core) at 1440 px and 390 px. Each page was scrolled through so lazy-loaded and animated content could load, and pages were captured one at a time. This is a review only. Nothing in the practice site was changed, and the local `Indegene_website` folder was not opened.

**Capture status:** all 8 pages returned HTTP 200, and the site did not block automation. The OneTrust cookie banner did not show during the main capture passes, but it did show in the later detail pass (blog article and hover crops), where it covers the bottom-left corner. The report page has an email gate, so only its blurred background and the gate modal could be captured. I did not submit an email.

Screenshots are in `indegene/`. Naming: `<page>-d-full.png` / `<page>-m-full.png` (full page, desktop / mobile), `<page>-d-hero.png` / `<page>-m-hero.png` (first viewport), `<page>-d-sNN.png` (desktop section crops, top to bottom), `<page>-data.json` (computed fonts, colours, gradients, radii, shadows, images, video and SVG inventory). The capture scripts are in `scripts/indegene-*.mjs`.

| Page | URL | Desktop | Mobile |
|---|---|---|---|
| Home | `/` | [full](indegene/home-d-full.png) · [hero](indegene/home-d-hero.png) | [full](indegene/home-m-full.png) |
| Solution: Campaign Operations | `/solutions/campaign-operations-pharma` | [full](indegene/campaign-ops-d-full.png) · [hero](indegene/campaign-ops-d-hero.png) | [full](indegene/campaign-ops-m-full.png) |
| Solution: AI Content Operations ("Agentic Content") | `/solutions/ai-content-operations` | [full](indegene/content-ops-d-full.png) | [full](indegene/content-ops-m-full.png) |
| Persona: Brand/Marketing Leader | `/brand-marketing-leader` | [full](indegene/brand-leader-d-full.png) | [full](indegene/brand-leader-m-full.png) |
| Case study (omnichannel formulary) | `/insights/case-studies/boost-prescriptions-with-omnichannel` | [full](indegene/case-omnichannel-d-full.png) | [full](indegene/case-omnichannel-m-full.png) · [hero](indegene/case-omnichannel-m-hero.png) |
| Report (gated) | `/insights/reports/strategic-omnichannel-for-pharma` | [hero + gate](indegene/report-omnichannel-d-hero.png) · [full](indegene/report-omnichannel-d-full.png) | [full](indegene/report-omnichannel-m-full.png) |
| Blog article | `/insights/blogs/enterprise-data-quality-generative-ai` | [hero](indegene/blog-article-d-hero.png) · [full](indegene/blog-article-d-full.png) | [full](indegene/blog-article-m-full.png) |
| About: Our Story | `/about/our-story` | [full](indegene/about-d-full.png) | [full](indegene/about-m-full.png) |
| Details | logo, card hover, blog listing | [logo](indegene/detail-logo.png) · [cards at rest](indegene/detail-proof-cards-rest.png) · [cards on hover](indegene/detail-proof-cards-hover.png) · [blog listing](indegene/detail-blogs-listing.png) | |

---

## 1. The system in one paragraph

The site is a dark-hero, light-body, typography-first system. Every page except home opens on the same black stage. A canvas animation of a dotted wave mesh, shading from cyan through violet to magenta, sits behind a very large page title set in **gradient-filled Outfit**. Below the hero the page turns white and becomes a calm run of text modules. In each `Nunito Sans 800` heading, the last word or two is filled with the cyan to magenta gradient ("Always-on Precision **Engagement**"). Gradient-filled stat numbers act as proof. Cards are white with soft shadows and 10 to 24 px radii. Photography is rare: about one image per page, and none on the two solution pages. One solid gradient CTA band and a light-grey footer close every page. Home is the exception: a full-bleed looping video of a fibre-optic "eye" and the "From Promise to Performance" statement.

---

## 2. Catalogue of visual elements

### 2.1 Photography
| Where | Subject, treatment, crop | Job |
|---|---|---|
| Home "What We Offer" accordion ([s03](indegene/home-d-s03.png)) | A diverse team in a sunlit open-plan office, with a plant blurred in the foreground. Wide panoramic crop (≈4:1) inside the expanded card, 10 px radius | Mood: "people who work with you" |
| Home "Proof in Action" carousel ([s06](indegene/home-d-s06.png)) | Editorial stock: a presenter at a meeting, a lounge discussion, an HCP in a white coat on a smartphone, a scientist at a data wall. Warm natural light, shallow depth of field, landscape ≈3:2 card tops | Navigation into reports and videos. The photo signals the topic |
| About ([full](indegene/about-d-full.png), [s09](indegene/about-d-s09.png)) | Boardroom meeting (on black), a large portrait crop of the HCP-with-phone image filling half the band, and the office team bleeding off the left edge beside a black panel | Mood and credibility in split layouts |
| Brand Leader "How It Works" ([full](indegene/brand-leader-d-full.png)) | Overhead shot of a workshop with sticky notes, full-bleed to the right edge at half width | Explanation of the "ideation to measurement" process |
| Case study "The Customer" ([full](indegene/case-omnichannel-d-full.png)) | A smiling physician on the phone, portrait crop, 10 px radius | Gives the anonymous client a human face |
| Blog author card ([blog hero](indegene/blog-article-d-hero.png)) | Small author headshot | Byline credibility |

Treatment rules I could see: real-world, warm, daylight scenes. People mid-task, never posed at the camera. No duotone or colour grading toward the brand palette. Images sit full-bleed to one edge in split layouts, or in rounded rectangles inside cards. The same 6 to 8 images repeat across pages: the HCP with a phone appears on home and about, and the office stand-up on home and about. File names such as `doctor-using-smartphone.webp` and `open-office-standup.webp` point to a small licensed stock set.

### 2.2 Illustration
No illustration style was found. There are no spot illustrations, characters or hand-drawn elements. Explanation is carried by icons, numbered lists, accordions and tabbed "engine" modules. The blog article embeds technical **architecture diagrams and flow charts** (AWS-style boxes and arrows, coloured pills) as raster images ([blog full](indegene/blog-article-d-full.png)). These are content figures, not brand illustration.

### 2.3 3D, abstract and graphic shapes
| Element | Where | Job |
|---|---|---|
| **Fibre-optic iris video**: thousands of glowing blue and cyan strands radiating from a dark pupil (`hero-bg.mp4`, autoplay, loop, muted) | Home hero only ([hero](indegene/home-d-hero.png)) | Mood: "intelligence", "vision", a signature moment |
| **Dotted wave mesh on a canvas**: a perspective grid of dots bending like a ribbon, coloured cyan → violet → magenta across x, fading into black on the left | Every inner page hero (solutions, persona, case, blog, listing, about) ([campaign hero](indegene/campaign-ops-d-hero.png), [blog listing](indegene/detail-blogs-listing.png)) | Mood and template identity. It is the inner-page "skin" |
| Macro-eye corporate video in a rounded 16:9 frame with a caption pill ("begins with a promise.") | Home "Who We Are" ([s02](indegene/home-d-s02.png)) | Brand film, mood |
| Gradient numbered tiles (01, 02…) and vertical blue accordion pillars | Home "What We Offer" ([s03](indegene/home-d-s03.png)) | Navigation across four solution families |
| Dotted halftone glow in the bottom-right of the closing band | About CTA band ([about full](indegene/about-d-full.png)) | A quiet echo of the hero mesh |

### 2.4 Icons
- **Style:** line icons in a Lucide-like set, all `fill: none` with **1.5 px stroke** (2 px at 14 to 16 px sizes), rounded caps. Inventoried sizes are 14, 16, 18, 20, 22, 24, 26, 28, 32 and 34 px.
- **Colour:** ink `#07091D` or `#0F172A` on light grounds, white on dark, brand blue `#003EA1` in feature cards, and magenta `#C5007C` for small accordion chevrons and arrows.
- **Containers:** on dark, icons sit in **glossy dark circular "orbs"** (inset highlight plus an outer shadow) joined by a gradient connector line ([home Cortex s05](indegene/home-d-s05.png)). On light, they sit bare above card titles ([campaign full](indegene/campaign-ops-d-full.png)) or in solid blue circles (about "value chain"). One persona page breaks the style with a few filled two-tone icons ("What Changes" on [brand-leader](indegene/brand-leader-d-full.png)).
- **Job:** labelling and scanning, never decoration. The left rail uses icon above label (Home, Solutions, Platform, Company, Investors, Contact).
- Arrow glyphs: `↗` after "Read More" and in pills, and `→` in buttons.

### 2.5 Data, stats, charts and diagrams
| Treatment | Where | Job |
|---|---|---|
| **Big gradient numerals**: Nunito Sans 800, ≈49 px, tight tracking (−0.98 px), filled with the cyan → magenta gradient, a small grey caption below, 3 to 5 across, no boxes | Solution intro ([campaign s02](indegene/campaign-ops-d-s02.png)), case outcomes, about "Built for the scale" ([about s08](indegene/about-d-s08.png)), brand leader "What It Unlocks" | Proof |
| **Proof card**: white card with a 1.5 px gradient border, a Space Mono "Proof" eyebrow in magenta, an H2, three gradient stats, a hairline rule, a gradient-outlined client tag ("Top 20 Pharma · Global Content Value Chain") and a short narrative | Solutions ([content-ops s08](indegene/content-ops-d-s08.png)) | Proof: the most "premium" module on the site |
| **"What the mismatch costs" ledger**: a bordered side card of label/value rows with values in magenta or blue ("~75%", "12+ weeks", "Shrinking") | Campaign Ops, Content Ops ([campaign full](indegene/campaign-ops-d-full.png)) | Explanation of the problem |
| Words used as stats ("Days", "Approaching zero") in the same numeral style | Content Ops proof card | Proof where hard numbers are not available |
| Gradient "what matters to you" tiles (cyan ↔ magenta fills, white icon and label) above white "where you are today" tiles | Brand Leader ([s01](indegene/brand-leader-d-s01.png)) | Explanation: desired versus current state |
| Linear process diagrams: orbs plus a gradient line (Cortex), circles plus `»` (about value chain) | Home, About | Explanation of the system |
| Tabbed "engine" module: a vertical numbered list (01 Sense / 02 Decide / 03 Deliver / 04 Learn) with the active tab ringed by a gradient border, and a detail panel to the right | Solutions ([campaign full](indegene/campaign-ops-d-full.png)) | Explanation of the operating loop |
| Charts | None found in brand modules. Charts appear only inside blog figures | |

### 2.6 Video and motion
- **Home hero video:** a full-bleed muted loop. **Home corporate film:** autoplay muted in a rounded frame with a play button.
- **Canvas wave mesh:** animated (the dots drift). The hero title gradient also appears to animate: the same H1 rendered blue in one capture and violet-magenta in the next ([brand-leader hero](indegene/brand-leader-d-s01.png) vs [full](indegene/brand-leader-d-full.png)).
- **Hero search bar** (home): a typewriter-style placeholder cycling prompts ("Build a connected operating model…"), with persona pills below. This is the AI-chat entry point.
- **Scroll cue:** three stacked chevrons, animated, at the bottom of every hero.
- **Card hover:** the hovered card lifts about 8 to 10 px, and the shadow and border change ([rest](indegene/detail-proof-cards-rest.png) vs [hover](indegene/detail-proof-cards-hover.png)).
- **Glass shine:** a 115° white highlight sweep gradient is present in the CSS, which suggests a sheen on buttons and pills on hover.
- **Carousels:** "Proof in Action" peeks a fifth card off the right edge, with circular prev/next buttons. On mobile, most card grids become swipe carousels with arrows ([campaign mobile](indegene/campaign-ops-m-full.png)).
- **Accordions** everywhere (shifts, challenges, FAQs), with gradient chevrons. **Sticky in-page tab bars** (The Promise · The Problem · How It Works · Proof · FAQs) sit below the hero, and the active tab is underlined with a gradient.
- No Lottie, AOS or GSAP scripts were detected. Motion is light and CSS/canvas based.

### 2.7 Background textures and gradients
Measured from computed styles:
- **Signature gradient:** `linear-gradient(135deg, #00C0F3 0%, #ED0677 100%)`, used on text fills, pills, borders and the active rail item.
- **Three-stop variant:** `#034EA2 → #00C0F3 → #ED0677`, used on CTA bands.
- **Deep 90° gradient** for text: `#003B71 → #0056B8 → #8B2A8F → #C5007C`.
- **Night grounds:** `linear-gradient(140deg, #07091D, #11154B 46%, #07091D)` and `#07091D → #11154B → #1D32B6 → #268DFF`. These are behind the home contact panel, which also carries magenta and cyan radial glows ([home s07](indegene/home-d-s07.png)).
- A **conic gradient** (cyan / magenta / blue) for the rotating border of the AI chat orb.
- Surfaces: pure white, mist `#F8F8F8` for alternate bands, near-black `#0F0A19` / `#07091D` for dark bands and pure `#000` for heroes.
- No noise, grain or pattern textures. All texture comes from the dot mesh, the video and glows.

### 2.8 Cards and modules
- **Insight card:** white, 10 to 16 px radius, two-layer soft shadow (`0 1px 3px` + `0 4px 14px` at about 5% black), Space Mono-style small-caps eyebrow ("Report", "Case Study"), Nunito Sans 800 title, Outfit body, and a gradient "Read More ↗" link pinned to the bottom ([campaign s07](indegene/campaign-ops-d-s07.png)). The photo variant adds a gradient "Report" pill over the image ([home s06](indegene/home-d-s06.png)).
- **Trust tiles:** large light-grey "01 / 02 / 03" numerals, a small blue line icon top-right and a two-line claim (home "Why Our Partners Trust Us").
- **Numbered 2×2 grid** with hairline dividers and gradient 01 to 04 numerals ([brand-leader s02](indegene/brand-leader-d-s02.png)).
- **CTA band:** full-width three-stop gradient, a white Nunito Sans 900 headline and a white pill button, before every footer.
- **Related-solution cards:** two white cards with an eyebrow and "Explore ↗" link, just above the footer.
- **Buttons:** pill-shaped (999 px radius), solid brand blue `#0047AB` with white text and `→` on dark heroes. On dark sections, glassy outlined pills. On gradient bands, white pills.
- **Navigation:** a **fixed left icon rail** on desktop (80 px, black), where the active item is a gradient rounded square. A centred white wordmark sits on a black top bar. On mobile the rail becomes a hamburger in a rounded square.
- **Logos and partner walls:** none found on these pages. There are no client logos (pharma confidentiality). Proof is "20 of top 20 pharma" set as text or a stat. A partner credit appears only in copy ("co-written with AWS").

### 2.9 Section rhythm, colour use and typography with visuals
- **Rhythm (solution template):** dark hero → white intro + stats → mist problem band with ledger card → white accordion → mist tabbed engine → white proof card → white insight cards → white capability grid → white FAQ → gradient CTA band → related cards → mist footer. That is **about 11 modules with zero photographs**. Visual interest comes from the gradient words, numerals and the proof card about every 2nd module.
- **Home / about:** one image or video every 2 to 3 sections, alternating white / mist / near-black bands.
- **Colour proportions (estimated):** about 75% white or mist, 15% black or night, under 10% gradient (headline words, numerals, CTA band, active states). Blue `#003EA1` / `#0047AB` is the functional colour for buttons, links and icons. Magenta is the accent for eyebrows, chevrons and ledger values.
- **Type pairing:**
  - **Outfit** (300 to 700): display heroes (home H1 83 px / 300 weight with a 700 second word, −2 px tracking), body copy (16 to 18 px, slate) and UI.
  - **Nunito Sans** (800 to 900): section headings and stat numerals.
  - **Space Mono:** small eyebrows ("Proof"), breadcrumbs, tags.
  - **Raleway:** also loaded, but I did not see it in use.
  - Light-plus-bold contrast within one headline ("From **Promise** / to **Performance**") is the home signature. Gradient fill on the last word of an H2 is the signature everywhere else.

---

## 3. What makes it feel premium

1. **Restraint with one loud gesture per page.** A single cinematic hero (video or animated mesh), then calm white pages. The gradient is used at under 10% of the area, so it reads as signal, not decoration.
2. **Gradient as a typographic material.** The brand colour lives *inside* type (the last word of a heading, stat numerals, 1.5 px card borders, tab underlines) rather than as big coloured blocks.
3. **Big, tight, confident type.** An 80 to 110 px hero title with negative tracking, a light/bold weight contrast, and generous line height in the body (1.6 to 1.8).
4. **A black stage with luminous detail.** Pure-black heroes with glowing dots or fibres feel like product launches, not corporate brochures.
5. **Very soft depth.** Shadows are 4 to 8% opacity in two layers, radii are a consistent 10 / 16 / 24 px, and borders are hairlines. Nothing looks heavy.
6. **Proof designed as a hero moment.** The gradient-bordered proof card, with a Space Mono "Proof" label, three numbers and a client tag, gives evidence an editorial, almost financial-report finish.
7. **Generous whitespace and a narrow measure.** Content sits in an ≈1136 px column with 100 to 140 px vertical padding between modules.
8. **Monospace micro-labels** (Space Mono eyebrows and breadcrumbs) add a technical "lab" note that contrasts with the round geometric sans.
9. **Template consistency.** Every inner page uses the same hero, tab bar, proof card, CTA band and footer, so the site feels engineered.
10. **Few photos, chosen well.** Warm daylight, real tasks, and the same small set reused, so photography never cheapens the page.

Weak spots worth not copying: the hero H1 is computed as transparent text (gradient clip) with `32px` reported, while the visual title is much larger, which suggests a decorative duplicate. Stats like "Days" or "Approaching zero" stretch the "proof" idea. Photography is generic stock. Light grey captions under stats are low contrast. The mobile hero loses most of the mesh, so it becomes flat black.

---

## 4. What NOT to copy: reusable brand DNA vs Indegene-specific assets

Our site must read as **"Omnichannel Marketing & Media Operations, a practice of Indegene"**. It should be a sibling, not a clone or a page that could be mistaken for indegene.com.

Note: `src/assets/css/tokens.css` already uses the Indegene palette (`#00C0F3`, `#ED0677`, `#003EA1`, `#C5007C`, `#07091D → #11154B` hero gradient) and the Outfit + Nunito Sans pairing. That is correct, shared brand DNA.

### Reusable brand DNA (OK to share, as parent-brand identity)
| Element | Guidance |
|---|---|
| Palette: cyan `#00C0F3`, magenta `#ED0677` / `#C5007C`, blue `#003EA1` / `#0047AB`, night `#07091D` / `#11154B` | Use. These are the parent brand colours |
| The 135° cyan → magenta signature gradient, including on text accents | Use, but find our *own* placement rule (for example, gradient only on numerals and rules, not on the last word of every H2), so pages don't look templated from Indegene |
| Outfit + Nunito Sans type pairing | Use (an owner decision already). Keep our lighter scale, which is a deliberate step below indegene.com |
| Line-icon style (1.5 px stroke, rounded, no fill) | Use the *style*. Draw or pick our own icon set |
| The mark's geometry: square-terminal lowercase wordmark, the square "i" dot, the **nested rectilinear "n"** (three concentric squared arches) ([detail-logo](indegene/detail-logo.png)) | Reuse only as an *idea*: right angles, nested or stepped rectangles, square dots as a graphic motif for the practice. **Never** redraw, crop, recolour or animate the Indegene wordmark itself. Use the official Indegene lockup only in the "a practice of Indegene" endorsement, as supplied |
| Soft two-layer shadows, 10 to 24 px radii, pill buttons, hairline rules | Generic craft, so fine to use |
| A gradient-bordered "proof" module with big numerals | The *pattern* is fine. Give it our own label, layout and data (ours: omnichannel and media operations outcomes) |
| Dark-hero / light-body rhythm | Fine as a principle |

### Indegene-specific assets (do NOT lift)
| Asset | Why |
|---|---|
| The fibre-optic iris hero video (`hero-bg.mp4`) and the macro-eye corporate film | Owned media and Indegene's signature moment |
| The **dotted wave mesh canvas** used on every Indegene inner page | Their inner-page template identity. Copying it makes our pages look like indegene.com sub-pages. If we want a generative background, design a distinct one (for example, built from the nested-rectangle geometry, or channel "signal" lines) |
| Their photography (`doctor-using-smartphone`, `open-office-standup`, `executive-meeting`, `creative-workshop-sticky-notes` …) | Licensed to Indegene, and repeated across their site |
| Product and platform names and their visuals: **Cortex**, Tandem, Komodo, NEXT Content AI, Agentic AOR, the gene chat orb/mark | Indegene product UI and IP. Reference them in words only where our practice genuinely uses them |
| Their hero AI search bar with persona pills, and the left icon rail with a gradient active tile | Distinctive Indegene navigation and interaction. Our nav should differ |
| Headline lines and copy patterns: "From Promise to Performance", "Proof In Action", "Why Our Partners Trust Us", "The Shifts That Will Decide the Next Five Years", "Everything The Engine Runs On" | Their copy and section names |
| Their stats (20/20 pharma, 5500+, 27+ years, 3.5M HCP profiles) and case-study figures | Only quote with attribution as parent-company facts, never as practice results |
| Page structure cloned module for module (hero → tab bar → stats → ledger → shifts accordion → engine tabs → proof → insights → capabilities → FAQ → CTA band) | Matching their template 1:1 would read as impersonation. Keep our own information architecture |

**Rule of thumb:** share the *genes* (colour, type, geometry, craft level) and change the *body* (backgrounds, imagery, nav, layouts, copy). Every page should carry the visible endorsement "a practice of Indegene", not the Indegene header.
