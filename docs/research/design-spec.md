# OCO Website Redesign: Design Specification

Version 1.0, 6 Oct 2026. Direction: **"Operations Engine"**. Deep-blue and midnight "engine room" bands alternate with crisp light content bands. Cyan marks signal, data and AI. Magenta is used only for action. The audience is enterprise pharma buyers, so the quality bar is IQVIA, Veeva and Syneos, not a startup.

Inputs: `competitor-research.md`, `indegene-brand-credentials.md`, `source-content-analysis.md`, and the renders in `src/assets/img/brand/`.

Tags used in this document:
- **[owner]**: a content item the business owner must supply or confirm.
- **[verify]**: a claim to check before launch.

---

## 1. Design principles

| # | Principle | Answers the owner's feedback | Rule it creates |
|---|---|---|---|
| 1 | **Say the job in five seconds** | "Could not establish what this business does" | The hero names the category and the verbs (plan, build, deploy, run, measure). Every nav item and card carries a one-line plain description. No label stands alone. |
| 2 | **Borrowed scale, labelled honestly** | "Could not trust the scale and credentials" | Indegene credentials appear directly under the hero, labelled "Indegene" with a footnoted source and year. OCO figures are labelled "OCO". Nothing is unsourced. |
| 3 | **Show where we come in** | "Propose an exploded workflow", "more graphic" | The 10-stage workflow is the signature graphic. Services, agents, platforms and proof all map to its stage numbers (01–10), on every page. |
| 4 | **AI and EventOps are first-class** | "AI and EventOps bleak or missing" | Both are top-level nav items with their own homepage band and template. AI is always named (Indegene Cortex, Agentforce, named agents) and is never a generic "AI-enabled". |
| 5 | **Proof supports, never navigates** | "Navigation all around case studies", "formatting looked weak" | Case studies live under Insights & proof and appear as metric-first tiles inside capability pages. The typographic hierarchy is strict, the grid is visible, and nothing is hidden behind ambiguous labels. |

---

## 2. Tokens

### 2.1 Colour

**Backgrounds and surfaces**

| Token | Hex | Role |
|---|---|---|
| `--bg-midnight` | `#050B1F` | Hero base, workflow band, footer, utility bar |
| `--bg-navy` | `#0A1530` | Trust strip, results band |
| `--bg-deep` | `#0A3D8F` | AI/Cortex band and render-backed bands. Matches the render ground. |
| `--bg-deep-2` | `#082F72` | Bottom stop of the deep gradient |
| `--surface-deep` | `#0B2F6E` | Solid cards on deep blue |
| `--bg-white` | `#FFFFFF` | Default light band |
| `--bg-mist` | `#F4F7FB` | Alternate light band |
| `--bg-cloud` | `#E8EEF7` | Icon tiles, hover fills, table header |
| `--glass` | `rgba(5,11,31,.45)` + `--line-dark` border | Cards on deep or midnight bands |
| `--line` | `#D5DCE8` | Decorative dividers and card borders on light (not used for meaning) |
| `--line-strong` | `#7A87A1` | Input borders and meaningful UI boundaries (3.62:1 on white) |
| `--line-dark` | `rgba(255,255,255,.14)` | Dividers and borders on dark bands |

**Brand and accent**

| Token | Hex | Role |
|---|---|---|
| `--blue-600` (OCO Blue) | `#004E9D` | Links, secondary buttons, icons, stat numerals on light |
| `--blue-650` (Indegene Blue) | `#003EA1` | Icon hover, pressed states |
| `--link` | `#0057B8` | Inline body links (underlined) |
| `--cyan-500` (Signal) | `#00C0F3` | Decoration, keylines, glows, live dots. Use as text on midnight/navy only. |
| `--cyan-300` | `#7FDCFF` | Cyan text, icons and focus ring on deep blue |
| `--cyan-700` | `#007FA3` | Cyan-family text on white, 14px+ only (4.60:1) |
| `--magenta-500` (brand) | `#ED0977` | Gradient end and large display accents (24px+ on white) |
| `--magenta-600` (Action) | `#D4006F` | Primary button fill (white text 5.21:1) |
| `--magenta-700` | `#B0005C` | Primary hover and pressed (7.00:1) |
| `--magenta-300` | `#FF8FC0` | Magenta text on dark |
| `--plum` | `#8B2A8F` | Gradient mid-stop, data series 4 |
| `--violet-300` | `#B07FE0` | AI accent on midnight/navy only |

**Text and status**

| Token | Hex | Role |
|---|---|---|
| `--ink` | `#0B1630` | Headings and body on light |
| `--slate` | `#3D4A63` | Secondary text on light |
| `--muted` | `#5B6780` | Captions and metadata on light |
| `--on-dark` | `#FFFFFF` | Text on dark |
| `--on-dark-2` | `#C3CDE0` | Secondary text on dark |
| `--on-dark-3` | `#A9B6CF` | Captions on dark |
| Status (light) | success `#0F7B4D`, warning `#A15C00`, error `#C62828` | |
| Status (dark) | success `#4FD18B`, warning `#FFB84D`, error `#FF7A7A` | |

Magenta takes no more than about 8% of any viewport. It is reserved for the primary CTA, the active-tab underline and the gradient end.

**Gradients**
```
--grad-signature: linear-gradient(110deg,#004E9D 0%,#00C0F3 45%,#ED0977 100%); /* 3px keylines, stat underlines, active tab */
--grad-signal:    linear-gradient(90deg,#00C0F3 0%,#ED0977 100%);             /* keylines on dark */
--grad-deep:      radial-gradient(120% 90% at 75% 15%,#2A5DB0 0%,#0A3D8F 45%,#082F72 100%);
--grad-midnight:  radial-gradient(60% 50% at 85% 0%,rgba(0,192,243,.14),transparent 70%),
                  radial-gradient(50% 40% at 0% 100%,rgba(237,9,119,.10),transparent 70%),#050B1F;
--grad-hero-scrim: linear-gradient(90deg,#050B1F 0%,rgba(5,11,31,.94) 32%,rgba(5,11,31,.55) 52%,rgba(5,11,31,0) 70%);
--grad-ai-halo:   radial-gradient(40% 40% at 50% 40%,rgba(176,127,224,.28),rgba(0,192,243,.12) 50%,transparent 75%);
```

**Data-viz series** (in this order; never rely on colour alone, always direct-label)

| # | On light (≥3:1 vs white) | On dark (vs `#0A1530`) |
|---|---|---|
| 1 | `#004E9D` (8.15) | `#7FDCFF` (11.68) |
| 2 | `#0089B8` (3.98) | `#FF8FC0` (8.55) |
| 3 | `#D4006F` (5.21) | `#B07FE0` (5.98) |
| 4 | `#8B2A8F` (7.43) | `#4FD18B` (9.31) |
| 5 | `#5B6780` (5.68) | `#FFB84D` (10.50) |

- Gridlines: `#E8EEF7` on light, `rgba(255,255,255,.08)` on dark.
- Baseline: `--line-strong` on light.

**Verified contrast pairs** (WCAG 2.x relative luminance, computed)

| Background | Body / normal text (needs 4.5) | Large text and UI only (needs 3.0) | Fails, never use |
|---|---|---|---|
| White `#FFF` | ink 17.92, slate 8.91, muted 5.68, blue-600 8.15, link 6.87, magenta-600 5.21, cyan-700 4.60, success 5.30, error 5.62 | magenta-500 4.28 | cyan-500 2.14 |
| Mist `#F4F7FB` | ink 16.68, slate 8.29, muted 5.29, blue-600 7.59, magenta-600 approx. 4.9 | magenta-500 3.98, line-strong 3.37 | cyan-700 4.28 for body |
| Cloud `#E8EEF7` | ink 15.37, slate 7.63, muted 4.87, blue-600 6.99 | | |
| Midnight `#050B1F` | white 19.55, on-dark-2 12.22, on-dark-3 9.57, cyan-500 9.16, cyan-300 12.65, magenta-300 9.26, violet-300 6.48, magenta-500 4.57 | | blue-600 2.40 |
| Navy `#0A1530` | white 18.06, on-dark-2 11.29, cyan-500 8.46, magenta-300 8.55 | | magenta-500 4.22 for body |
| Deep `#0A3D8F` | white 10.11, on-dark-2 6.32, on-dark-3 4.95, cyan-300 6.54, magenta-300 4.79 | cyan-500 4.73 (AA body, kept for 18px+), violet-300 3.35 (icons only) | magenta-500 2.36 |
| Surface-deep `#0B2F6E` | white 12.76, on-dark-2 7.98, on-dark-3 6.24, cyan-300 8.25 | | |
| Buttons | white on magenta-600 5.21, white on magenta-700 7.00, midnight on cyan-300 12.65, deep on white 10.11 | | white on magenta-500 4.28 |
| Render highlight `#2A5DB0` (lightest point of banner) | white 6.38 | | |

### 2.2 Typography

Keep the parent set. Shared fonts are the cheapest proof that OCO is "part of Indegene".

The parent uses Outfit for body and Nunito Sans for headings. **We invert that.**
- **Outfit** (geometric, confident) carries display, headings, nav and stats.
- **Nunito Sans** (humanist, open counters) carries long-form body copy and is more legible at 16px.
- **Space Mono** carries kickers, stage numbers, chips and source captions.

**Files** (self-hosted woff2, latin subset, `font-display: swap`):

| Family | File | Approx. size |
|---|---|---|
| Outfit | variable `wght` 400–700 (1 file) | 28 KB |
| Nunito Sans | static 400, 400-italic, 700 | approx. 20 KB each |
| Space Mono | 400 | 16 KB |

Preload Outfit-var and Nunito-400 only. Fallback stacks:
- `Outfit, "Segoe UI", system-ui, sans-serif`
- `"Nunito Sans", "Segoe UI", system-ui, sans-serif`
- `"Space Mono", ui-monospace, Consolas, monospace`

Generate metric-matched `@font-face` fallbacks (size-adjust and ascent-override) at build time with capsize or fontaine to keep CLS under 0.02.

**Fluid scale.** Every size interpolates linearly from a 390px viewport (minimum) to 1440px (maximum).

| Token | Family / weight | Size `clamp()` | LH | Tracking |
|---|---|---|---|---|
| `--fs-display` (hero H1) | Outfit 600 | `clamp(2.75rem, 1.821rem + 3.81vw, 5.25rem)` (44 to 84px) | 1.04 | -0.025em |
| `--fs-h1` (inner H1) | Outfit 600 | `clamp(2.375rem, 1.771rem + 2.476vw, 4rem)` (38 to 64px) | 1.08 | -0.02em |
| `--fs-h2` | Outfit 600 | `clamp(1.875rem, 1.457rem + 1.714vw, 3rem)` (30 to 48px) | 1.12 | -0.015em |
| `--fs-h3` | Outfit 600 | `clamp(1.375rem, 1.189rem + .762vw, 1.875rem)` (22 to 30px) | 1.2 | -0.01em |
| `--fs-h4` | Outfit 600 | `clamp(1.125rem, 1.032rem + .381vw, 1.375rem)` (18 to 22px) | 1.3 | -0.005em |
| `--fs-lead` | Nunito Sans 400 | `clamp(1.125rem, 1.032rem + .381vw, 1.375rem)` | 1.5 | 0 |
| `--fs-body` | Nunito Sans 400 | `clamp(1rem, .954rem + .19vw, 1.125rem)` (16 to 18px) | 1.6 | 0 |
| `--fs-small` | Nunito Sans 400/700 | `clamp(.875rem, .852rem + .095vw, .9375rem)` | 1.5 | 0 |
| `--fs-kicker` | Space Mono 400, uppercase | `clamp(.75rem, .727rem + .095vw, .8125rem)` | 1.4 | 0.12em |
| `--fs-stat-xl` | Outfit 600 | `clamp(3rem, 1.886rem + 4.571vw, 6rem)` (48 to 96px) | 1 | -0.035em |
| `--fs-stat-m` | Outfit 600 | `clamp(2.25rem, 1.786rem + 1.905vw, 3.5rem)` | 1 | -0.03em |
| `--fs-nav` | Outfit 500 | `0.9375rem` (15px) | 1 | 0.005em |

**Rules**
- Measure: 68ch for body, 22ch for H1, 28ch for H2.
- Use `text-wrap: balance` on H1 to H3 and `text-wrap: pretty` on paragraphs.
- **Big stats:**
  - Lining figures with `font-variant-numeric: lining-nums tabular-nums`. If Outfit's subset lacks `tnum`, fall back to proportional. The value is never animated digit by digit.
  - Units and suffixes (`+`, `M`, `x`, `%`) are set at 0.6em, weight 500, aligned to the cap height with `vertical-align: 0.32em`.
  - The `$` prefix is set at 0.6em.
  - Each stat gets a 48×3px `--grad-signature` underline and a Space Mono caption with its source and year.

### 2.3 Spacing, radii, shadows

**Spacing** (4px base):

| Token | `--sp-1` | `--sp-2` | `--sp-3` | `--sp-4` | `--sp-5` | `--sp-6` | `--sp-7` | `--sp-8` | `--sp-9` | `--sp-10` |
|---|---|---|---|---|---|---|---|---|---|---|
| Value | 4 | 8 | 12 | 16 | 24 | 32 | 48 | 64 | 96 | 128 |

- Section padding: `--sp-section: clamp(4rem, 2.886rem + 4.571vw, 7rem)` (64 to 112px).
- Header-to-content gap inside a section: `clamp(2rem, 1.5rem + 2vw, 3.5rem)`.

**Radii:**

| Token | Value | Used for |
|---|---|---|
| `--r-xs` | 4px | chips inside tables |
| `--r-sm` | 8px | buttons, inputs, icon tiles |
| `--r-md` | 12px | small cards, menu items |
| `--r-lg` | 16px | cards |
| `--r-xl` | 24px | feature panels, media frames |
| `--r-pill` | 999px | tags, stage chips, toggles |

**Shadows and glows:**
```
--sh-1: 0 1px 2px rgba(11,22,48,.06), 0 1px 1px rgba(11,22,48,.04);
--sh-2: 0 4px 12px -2px rgba(11,22,48,.08), 0 2px 4px rgba(11,22,48,.04);
--sh-3: 0 16px 40px -12px rgba(11,22,48,.18), 0 4px 12px rgba(11,22,48,.06);
--sh-mega: 0 24px 48px -16px rgba(5,11,31,.28);
--glow-cyan: 0 0 0 1px rgba(0,192,243,.55), 0 0 28px rgba(0,192,243,.30);
--glow-magenta: 0 0 24px rgba(237,9,119,.32);
--inset-glass: inset 0 1px 0 rgba(255,255,255,.12);
```

### 2.4 Grid and breakpoints

**Breakpoints** (min-width, in em):

| Name | Width | Target |
|---|---|---|
| `sm` | 37.5em (600px) | |
| `md` | 52em (832px) | tablet, 834 |
| `lg` | 64em (1024px) | |
| `nav` | 70em (1120px) | desktop nav switches on |
| `xl` | 80em (1280px) | |
| `xxl` | 90em (1440px) | |

**Columns:**

| Range | Columns | Gutter |
|---|---|---|
| Below 600px | 4 | 16px |
| 600–1023px | 8 | 24px |
| 1024px and up | 12 | 32px |

**Containers:**
- Content container: `max-width: 82rem` (1312px).
- Side margin: `--gutter-x: clamp(1rem, -0.114rem + 4.571vw, 4rem)` (16 to 64px), set once as `padding-inline` on `.container`.
- `.container--wide`: 90rem (1440px) for media.
- `.container--text`: 45rem (720px).
- Full-bleed bands use `.band` with an inner `.container`.

### 2.5 Motion

```
--dur-1: 120ms;   /* colour and hover */
--dur-2: 200ms;   /* UI toggles, chips */
--dur-3: 320ms;   /* mega menu, drawers, panels */
--dur-4: 520ms;   /* scroll reveals, keyline draws */
--dur-loop: 14s;  /* workflow pulse */
--ease-out: cubic-bezier(.2,.7,.2,1);
--ease-in-out: cubic-bezier(.65,0,.35,1);
```

- **Reveal:** opacity 0 to 1 plus `translateY(16px)` to 0 over `--dur-4`. The trigger is the class `.is-in`, added by an IntersectionObserver at 15% visibility, once only.
- **Stagger:** utility classes `.d-1` to `.d-6` set 60ms steps. Never use inline styles.
- **Not allowed:** no parallax on text, no autoplay video, no bounce easing, and no digit count-ups.
- **Reduced motion:** under `@media (prefers-reduced-motion: reduce)`, all durations become 0.01ms, loops are removed (`animation: none`), reveals render in their final state, and only hover colour changes remain.

---

## 3. Global navigation

### 3.1 Header structure

**Utility bar.** 36px, `--bg-midnight`, `--fs-small`.
- Left: "Omnichannel Campaign Operations · a practice of **Indegene** (NSE: INDGN)".
- Right: Indegene.com ↗ · Careers · Partner access · Search (icon button with label) · Contact.
- Below `md`, only the endorsement line remains, truncated to "A practice of Indegene".
- The bar scrolls away. It is not sticky.

**Primary bar.** 72px on desktop, 64px on mobile. Sticky at `top: env(safe-area-inset-top,0)`.
- The bar starts transparent over the hero. Once a scroll sentinel leaves view it turns solid `rgba(5,11,31,.92)` with `backdrop-filter: blur(12px)` and a 1px `--line-dark` bottom border. Below the hero (on light pages) it is white with `--sh-2` and ink text.
- Toggle the class `.hdr--solid` or `.hdr--light` from JS.

Layout, left to right:
1. OCO lockup (wordmark plus "by Indegene", 32px tall).
2. Six items: **What we do · EventOps · AI & Cortex · Who we serve · How we work · Insights & proof**.
3. A ghost "Search" icon.
4. Primary CTA **"Talk to an expert"** (button-sm).

Each item is a `<button aria-expanded aria-controls>` (the disclosure pattern, not `role=menu`).
- **Active-section indicator:** a 2px `--grad-signal` underline, 24px wide, centred under the label.
- **Hover:** the underline animates from 0 to 100% of the label width over `--dur-2`.

### 3.2 Mega menu

**Panel**
- Full width under the header, `--bg-white`, `--sh-mega`.
- Opens with `clip-path: inset(0 0 100% 0)` going to `inset(0)` plus a fade, over `--dur-3`.
- The inner grid is 12 columns in the container: three link columns (span 3 each) plus a **featured panel** (span 3, `--bg-deep` with a render crop, white text, `--r-xl`).

**Every link item**
- Layout: 24px stroke icon, title (Outfit 600, 16px, ink), and a one-line description underneath (Nunito 14px, muted, at most 70 characters).
- Size: padding 12px, `--r-md`, minimum height 56px.
- Hover and focus: `--bg-cloud` fill, title turns `--blue-600`, and a → icon fades in on the right.

**Panel footer** (all menus)
- An **"I want to…"** row of five pill links: Scale campaign output · Cut MLR cycle time · Run a congress · Prove omnichannel ROI · Automate with AI agents.
- On the right: "View all services →".

**Opening and closing**
- Opens on click, Enter or Space. On pointer devices it also opens on hover with a 150ms intent delay, and closes 300ms after the pointer leaves the header and panel together.
- Esc closes the panel and returns focus to the trigger.
- Only one panel can be open at a time.
- Opening a panel puts a `rgba(5,11,31,.4)` scrim over the page. Clicking the scrim closes the panel.

| Menu | Column 1 | Column 2 | Column 3 | Featured panel |
|---|---|---|---|---|
| **What we do** | **Plan:** Audience & journey strategy · Content & medical communications · MLR & compliance operations | **Build & deploy:** Campaign build, QA & release · Omnichannel activation (email/RTE, programmatic, EHR, search, social, web, mobile/SMS/WhatsApp) · Platform integration & marketing automation | **Run & measure:** EventOps · Field & virtual engagement (VSRs, virtual MSLs) · Measurement, analytics & DRE | "Where we come in: the 10-stage workflow" (campops.webp) |
| **EventOps** | **Formats:** Webinars & virtual events · Congress & conference support · Speaker programs & HCP meetings · Registration, event apps & follow-up | **Lifecycle:** Plan (before) · Run (during) · Measure (after) · Event-to-campaign follow-up | **Platforms:** Cvent · ON24 · SpotMe (logos 20px, mono) | "EventOps overview" plus volume stat **[owner]** |
| **AI & Cortex** | Indegene Cortex for operations · Agentic workflows on Salesforce Agentforce · Agent library by stage | Prompt Library · AI/ML targeting IP (NEXT, HCP Smart Profile, Invisage, DRE) · Governance & human-in-the-loop | Proof: AI results in case studies · Agentforce Starter Kit ↗ | automation.webp, "See agents at work" |
| **Who we serve** | **Industries:** Pharmaceuticals · Emerging biotech · Medical devices · Animal health | **Roles:** Brand & marketing leaders · Commercial & sales operations · Omnichannel & digital leads · Medical affairs | **Channels:** By channel overview (email, media, EHR, events, field) | by-role.webp |
| **How we work** | Operating model (10 stages) · Engagement models (managed service, dedicated pod, CoE) | Global delivery & scale · Quality, security & compliance | Platforms & partners · Part of Indegene | integration.webp, "Platforms & partners" |
| **Insights & proof** | Case study library (filterable) · Results by service | Reports & playbooks · Webinars & events · News | Sources & notes for our figures | Top result tile: "$87M incremental · 9.5x ROI" |

### 3.3 Mobile and tablet navigation (below 1120px)

**Trigger:** a hamburger button, 44×44px, labelled "Menu", with `aria-expanded`.

**Drawer**
- Full screen, `--bg-midnight`, height `100dvh`. It slides from the right over `--dur-3`.
- While open, the class `html.nav-open` locks page scroll. Focus is trapped inside the drawer, and Esc or the close button closes it.

**Level 1:** an accordion of the six items. Each row is 56px tall, with the label in Outfit 600 20px and **its one-line description always visible** under the label.

**Level 2:** expands in place. All links stay visible and keep their descriptions. Featured panels collapse to a single "Featured: …" link.

**Footer:** a sticky drawer footer with a full-width "Talk to an expert" primary button, plus links to Indegene.com and Careers.

**Tablet (834px):** the same drawer, at 420px wide, anchored right, with a scrim behind it.

---

## 4. Homepage wireframe (14 sections)

Band rhythm, top to bottom: Midnight hero, navy trust strip, white, mist, midnight, white, deep, white, mist, white, navy, white, mist, deep CTA, midnight footer.

**S1. Hero** (`--grad-midnight` plus banner.webp)
- **Image:**
  - Desktop: banner.webp is placed absolutely, `object-fit: cover; object-position: 72% 0`. It covers the right 62% of the hero and bleeds off the right edge, with `--grad-hero-scrim` over it.
  - Mask: `mask-image: linear-gradient(to bottom,#000 78%,transparent 96%)`, which hides the watermark and fades into the next band.
  - Hero height: `min-height: min(86svh, 860px)`.
- **Copy** (columns 1–7):
  - Kicker: `OMNICHANNEL CAMPAIGN OPERATIONS · INDEGENE`.
  - H1 (`--fs-display`): **"Omnichannel campaign & event operations for life sciences, at enterprise scale."**
  - Lead (`--on-dark-2`, 52ch): "We plan, build, deploy, run and measure HCP and patient campaigns, from audience strategy, content and MLR to activation, events and analytics. One accountable team, powered by Indegene Cortex."
  - CTAs: "Talk to an operations expert" (primary) and "See where we come in" (secondary-dark, links to `#workflow`).
- **Operating bar:** pinned to the bottom of the hero across 12 columns. It has five segments (**Plan · Build · Deploy · Run · Measure**). Each segment shows the verb (Outfit 600, 20px) and a four-word descriptor (`--on-dark-3`, 14px), and links to its stage group in the workflow. Segments are divided by `--line-dark`. On load, a 2px `--grad-signal` keyline draws across the bar once over 900ms.
- **Mobile (390px):** text first. The image sits below the text in an `aspect-ratio: 4/3` frame with `--r-xl`, `object-position: 80% 30%` (tower and globe). The operating bar becomes a 2-column grid, with Measure spanning both columns.

**S2. Endorsement and trust strip** (`--bg-navy`, directly under the hero, no gap)
- **Row 1:** "A practice of **Indegene**, the AI-native operating partner to life sciences" sits on the left. Four Indegene stats sit on the right, in `--fs-stat-m`, white:
  - 20/20 top pharma¹
  - 27+ years¹
  - 5,500+ professionals²
  - 80+ markets²
- Each stat carries the caption `INDEGENE` in mono, `--on-dark-3`, followed by its footnote number.
- **Row 2:** a badge rail (48px tall cells, 1px `--line-dark` dividers):
  - Everest Group PEAK Matrix® Leader, LS Sales & Marketing Operations 2023
  - Everest Front-runner, Operationalizing GenAI 2025
  - ISG Provider Lens Leader 2025
  - ISO/IEC 27001:2022
  - ISO/IEC 27701
  - SOC 2
  - CMMI Level 5
- Badges use licensed artwork when available. Otherwise they are typographic lockups (Outfit 600 13px plus Space Mono 11px year).
- A `<details>` element labelled "Sources & notes" expands the footnotes with URLs and dates.
- **Mobile:** stats in a 2×2 grid. Badges become a horizontally scrollable rail with `scroll-snap`, a visible scrollbar, and a "7 recognitions" label.

**S3. OCO at scale** (white)
- Kicker: `OCO BY THE NUMBERS`. H2: "Built for volume. Governed for compliance."
- Four `stat-xl` blocks (span 3 each; 2×2 on tablet and mobile), numerals in `--blue-600`:
  - 20,000+ campaigns delivered
  - 35+ life sciences organisations
  - 80+ countries
  - 40+ languages
- Captions are labelled `OCO · cumulative to 2026` **[verify 80+ vs 60+]**.
- Below the stats: a dotted world map in SVG (dots in `#D5DCE8`, Indegene delivery hubs as `--cyan-700` pins with labels). It sits at 40% band height and is decorative (`aria-hidden`). A text list of hubs follows it.

**S4. What we do: services grid** (mist)
- H2: "Nine service lines. One operating model." Intro on the left (4 columns); grid on the right (8 columns, 3×3 of service cards).
- **Cards:**
  - Audience & journey strategy (stages 02–03)
  - Content & medical comms (04)
  - MLR & compliance ops (05)
  - Campaign build, QA & release (06)
  - Omnichannel activation (08)
  - Platform integration & automation (07)
  - EventOps (08)
  - Field & virtual engagement (09)
  - Measurement, analytics & DRE (10)
- A tenth, full-width **dark AI card** spans under the grid: "Every service runs on Indegene Cortex", with an automation.webp thumbnail and a link to the AI page.
- Responsive: 2 columns at `md`, 1 column at `sm`.

**S5. Exploded workflow: "Where we come in"** (`--grad-midnight`, `id="workflow"`)
- Kicker: `THE OCO OPERATING MODEL`. H2: "Ten stages. Run all of them, or plug us into one."
- **Desktop (1024px and up), a racetrack:**
  - An SVG track, viewBox 1200×420. Row A runs left to right through stages 01–05. Row B runs right to left through stages 06–10. A curved return path carries a loop arrow from 10 back to 02 ("learning feeds strategy").
  - Above the track, five group labels align with the hero verbs: Plan (01–03), Build (04–07), Deploy (08), Run (08–09), Measure (10).
  - Under the track run two continuous **layer bands**:
    - "Indegene Cortex · agentic layer": a violet-to-cyan 1px line with an agent dot at each stage that has an agent.
    - "Platforms": small mono labels such as Salesforce, Veeva, Adobe, Cvent and ON24 at their stages.
  - The bands are drawn in perspective (`skewX(-8deg)` and 12px offsets). Together the layers read as an exploded stack.
- **Stages:**

| # | Stage |
|---|---|
| 01 | Brief & diagnosis |
| 02 | Audience & segmentation |
| 03 | Journey & channel mix |
| 04 | Content & modular assets |
| 05 | MLR & compliance |
| 06 | Build & QA |
| 07 | Platform setup & integration |
| 08 | Deploy & events |
| 09 | Field & virtual engagement |
| 10 | Measure & optimise |

- **Interaction:**
  - Nodes are `role="tab"` buttons inside a `role="tablist"` labelled "Campaign lifecycle stages".
  - Arrow keys move between nodes. Home and End jump to the first and last node.
  - On pointer devices, hovering for 120ms previews a stage. Click, tap or Enter pins it.
  - Default state: an **"Overview"** panel saying "OCO can own stages 01–10 end-to-end or embed into your agency and in-house model." Every node shows its ownership mark.
- **Detail panel** (`role="tabpanel"`): docked below the track, a glass card spanning 12 columns with four columns:
  1. **OCO's role:** 2–3 sentences.
  2. **Services:** 3–5 tags.
  3. **Platforms & IP:** for example "Invisage, HCP Smart Profile".
  4. **Proof:** a metric chip ("+20.6% vs control") and a case link, plus an agent chip that links into the AI band.
- The panel content for all 10 stages is server-rendered. JS toggles the `hidden` attribute. Without JS, all panels render as a stacked list.
- **Mobile and tablet (below 1024px):** a vertical timeline.
  - A 2px `--grad-signal` spine at x=24px. Each stage is an accordion row: a 40px node, the number, the title, and a one-line role. Expanding a row shows the four facets stacked.
  - Group labels become sticky mini-headers.
  - The list ends with a loop card: "↻ Measurement feeds stage 02".
- **Motion:** a 6px cyan pulse travels the SVG path (`stroke-dashoffset` over `--dur-loop`). It pauses while the band is offscreen and is removed under reduced motion.

**S6. EventOps spotlight** (white)
- H2: "Events that keep working after the session ends." 4/8 split.
  - **Left:** intro, the partner row (Cvent · ON24 · SpotMe), a volume stat slot **[owner]**, and a CTA "Explore EventOps".
  - **Right:** a **Plan / Run / Measure** timeline in three columns, each with a mono kicker:
    - BEFORE: strategy, registration, speaker logistics, content and MLR.
    - DURING: platform ops, moderation, live support, engagement capture.
    - AFTER: follow-up journeys, rep alerts (NBA), content repurposing, ROI report.
  - A return arrow runs from AFTER into a pill labelled "Feeds stage 08 campaigns & stage 09 field".
- Below that, four format cards (Webinars & virtual · Congress & conference · Speaker programs & HCP meetings · Registration, apps & follow-up). Each has an icon, a two-line description and a link.
- Proof chips: CS-PAIN "$45M incremental, incl. live meetings" and CS-ONC-M "$14.2M incl. webinars".
- **Mobile:** the timeline becomes three stacked cards with a vertical connector. Format cards stack in one column.

**S7. AI powered by Indegene Cortex** (`--grad-deep` with `--grad-ai-halo`)
- **Top, 6/6 split:**
  - Copy: kicker `POWERED BY INDEGENE CORTEX`; H2 "Agentic operations, with humans in control."; body explaining agentic workflows built on Salesforce Agentforce, with human checkpoints before every release.
  - Image: automation.webp. It needs no frame because its ground matches `--bg-deep`. Apply an edge mask (`radial-gradient(closest-side,#000 70%,transparent)`) and crop the bottom 10%.
- **Agent rail:** a thin 01–10 numeric rail. Six agent cards in a 3×2 grid sit under it. Hovering or focusing a card lights its stage number on the rail.
  - Brief Intake (01)
  - Audience Builder (02)
  - Content Adaptation (04)
  - MLR Pre-check (05)
  - Build & QA (06)
  - Insights & Reporting (10)
  - Agent names are **illustrative [owner]**. Show no metric unless it is verified. The interactive demo figures (72/61/54%) are illustrative and must never be published.
- **Principles row:** three items: Grounded generation · Human-governed workflows · Production-ready deployment.
- **IP strip:** "Proprietary AI/ML targeting IP": NEXT HCP Journey Optimization, HCP Smart Profile, Invisage™, Digital Rep Equivalence, Customer Scoring. Each is a chip linking to its case.
- **Mobile:** image above copy. Agent cards become a scroll-snap carousel with an 85% card width and the next card peeking, plus "1 of 6" text. The rail is hidden on mobile because cards carry stage chips.

**S8. Platforms & partners** (white)
- H2: "Certified depth on the platforms you already run." 5/7 split: copy plus integration.webp in a `--r-xl` frame, `object-position: 50% 0`, bottom 10% cropped.
- **Logo wall:** grouped cells with 1px `--line` dividers. Groups:
  - CRM & marketing automation: Salesforce, Veeva, Adobe, Microsoft
  - Messaging: Infobip
  - Events: Cvent, ON24, SpotMe
  - Work management: Jira
  - Cloud: AWS, Google Cloud
- Logos are monochrome `--slate` SVG, maximum 28px tall, with `<title>` elements. No colour on hover, following partner logo rules.
- Mobile: 2-column logo grid with group labels.

**S9. Digital Rep Equivalence explainer** (mist)
- H2: "Measure omnichannel in the currency sales leaders trust."
- **Equation graphic** (SVG, three boxes joined by × and =): Digital interactions by channel × ML-weighted influence = Equivalent rep calls (DRE).
- **Chart** (right, 6 columns): two horizontal bars, "Field force 800 reps" and "~300 reps + omnichannel", plus annotation chips "TRx +9%" and "$100M saved" (CS-CV/DRE, **[verify the 500 label]**).
- CTA "How DRE works". Mobile: equation stacks vertically, then the chart.

**S10. Who we serve** (white)
- by-role.webp as a 21:9 banner, `--r-xl`, object-position top, bottom 10% cropped.
- Overlapping it by -64px: four segment cards (Pharma · Emerging biotech · Medical devices · Animal health), each listing three role links.
- Below: a row of role chips.

**S11. Results** (navy)
- H2: "Results our clients measured." Three metric-first case tiles:
  - $87M incremental · 9.5x ROI (Neurology launch)
  - $100M saved · TRx +9% (Cardiovascular)
  - $23M in 10 months · 101,160 new writers (Diabetes)
- Then "Explore 15 case studies →".
- One anonymous attributed quote is allowed only if verified **[owner]**.

**S12. How we work** (white)
- Three numbered proofs in columns: 01 Pharma-native expertise · 02 Compliance-by-design · 03 Omnichannel execution at scale.
- Engagement-model trio as tabs: Managed service · Dedicated pod · Centre of excellence.
- Security band on `--bg-cloud`: "Indegene holds ISO/IEC 27001:2022, ISO/IEC 27701 (BSI), SOC 2 and CMMI Level 5", with shield icons.

**S13. Insights** (mist)
- Three insight cards (report, playbook, webinar) with generated SVG pattern thumbnails, so no stock imagery. Link "All insights".

**S14. Closing CTA and footer**
- **CTA band** (`--grad-deep`):
  - H2: "Tell us where your operation needs to scale."
  - Primary button "Talk to an expert", secondary button "Request an RFP response".
  - The email oco@indegene.com is shown as text.
- **Footer:** see 6.17.

---

## 5. Page templates

Every template opens with the same three elements:
1. A dark page hero, with a breadcrumb, H1, a one-line "what it is", and a render or SVG.
2. A sticky in-page "On this page" chip bar at 1024px and up.
3. A related-stage chip ("Stages 04–05").

| Template | Section order and components |
|---|---|
| **Service page** (×9) | 1. Hero with a render crop chosen per service (campops for build/QA, integration for platform, by-channel for activation, by-function for MLR). 2. "What you get": deliverables in a 3-column check list. 3. Mini workflow showing the service's stages highlighted (static racetrack, other nodes at 30% opacity). 4. Channels and platforms as a logo and tag grid. 5. Agents that support this service (2–3 agent cards). 6. How we engage: a 3-step timeline. 7. Proof: two case tiles plus a stat block. 8. FAQ accordion (5–6 items). 9. Related services (3 service cards). 10. CTA band. |
| **EventOps** | 1. Hero (midnight, SVG event-timeline illustration). 2. Volume stats **[owner]**. 3. Formats: 4 large cards with anchor links. 4. Plan/Run/Measure tabs, each with a before/during/after task table. 5. "Events never end" loop diagram (event, content, campaign, field follow-up). 6. Platforms (Cvent, ON24, SpotMe) explaining OCO's role on each. 7. Event agent cards (Event Concierge, Follow-up Orchestrator **[owner]**). 8. Proof. 9. Gated guide CTA ("Four steps to a smarter congress"). 10. FAQ. 11. CTA. |
| **AI & Cortex** | 1. Hero (`--grad-deep` plus automation.webp). 2. "What Cortex is": a 4-part diagram (data foundation, connected workflows, AI decisioning, human governance), as an SVG hub with 4 spokes. 3. Agentic workflows on Agentforce: an orchestration diagram with human-checkpoint diamonds. 4. Agent library: 10 agent cards filterable by stage (chip filters). 5. Prompt Library sample: a table of five prompts by workflow. 6. AI/ML targeting IP: 5 cards, each with a proof metric. 7. Governance and security. 8. Proof. 9. FAQ. 10. CTA. |
| **Industry page** (×4) | 1. Hero (by-role crop). 2. Challenges: 3 cards. 3. Role tabs (3 roles per industry, from the source). 4. Relevant stages: a mini workflow. 5. Services grid filtered (6 cards). 6. Proof. 7. CTA. |
| **Case study** | 1. Hero: therapy-area tag, H1 as the outcome headline, and a **result bar** of 3–4 stat blocks directly under the H1. 2. Sticky side rail at 1024px and up (Context · Intervention · Outcomes · Stages used). 3. Context as prose. 4. Intervention as a stage-mapped timeline. 5. Outcomes as a chart plus stats with "vs control" annotation. 6. Services and platforms tags. 7. Related cases (3). 8. CTA. Do **not** use tabs for Context, Intervention and Outcomes. Use one long scannable page. |
| **Case library** | 1. H1 plus intro. 2. Filter bar of chip toggles: Service (6 tags), Stage, Therapy area, Outcome type. The result count is `aria-live="polite"`. 3. Grid of case tiles (3/2/1 columns). 4. "Sources & notes". No pagination at 15 items. |
| **About / How we work** | 1. Hero (by-function render). 2. Part of Indegene: endorsement, stats and badges (the trust-strip component, light variant). 3. Operating model: the full workflow component. 4. Three proofs. 5. Engagement models (tabs). 6. Global delivery: a map plus hub list. 7. Quality, security and compliance as a table. 8. Leadership (only if photography is supplied **[owner]**). 9. CTA. |
| **Contact / RFP** | A 5/7 split. Left: routing cards (Talk to an expert · RFP or vendor assessment · Partners · Careers · Media), oco@indegene.com, office hubs. Right: a form with name, work email, company, role (select), interest (checkbox chips: the 9 services plus EventOps and AI), timeline (select), message, an optional RFP file upload (PDF/DOCX ≤10MB) and consent. Single column, labels above fields. On submit the form shows an inline success state; no page reload is required. |

---

## 6. Component inventory

All interactive components show five states: default, hover, focus-visible, active and disabled. Focus always uses `outline: 3px solid var(--focus); outline-offset: 3px`. `--focus` is `#004E9D` on light bands and `#7FDCFF` on dark bands. Dark bands set `.on-dark`, which swaps the text, line and focus tokens.

1. **Buttons**
   - Sizes: sm 40px, md 48px, lg 56px. Padding-inline 16/24/28px. `--r-sm`. Label in Outfit 600 15/16px. Optional 20px trailing arrow that moves `translateX(4px)` on hover.
   - **Primary:** `--magenta-600` fill, white label. Hover `--magenta-700`. Active `translateY(1px)`.
   - **Secondary (light):** 1.5px `--blue-600` border and text. Hover fill `--bg-cloud`.
   - **Secondary (dark):** 1.5px `rgba(255,255,255,.6)` border, white text. Hover fill `rgba(255,255,255,.08)`.
   - **Tertiary:** text link in `--blue-600` or `--cyan-300`, with an underline offset of 4px on hover.
   - **Disabled:** 40% opacity, `cursor: not-allowed`, `aria-disabled`.
2. **Header and nav:** see section 3. Nav labels are white or ink. Hover underline as specified there. The current section has `aria-current="page"` on its link.
3. **Mega menu item:** see 3.2. The featured panel is 100% clickable, and the image scales to 1.03 on hover over `--dur-3`.
4. **Service card**
   - White, 1px `--line`, `--r-lg`, padding 28px (24px on mobile).
   - Contents: 48px icon tile (`--bg-cloud`, `--r-sm`, `--blue-600` icon); stage chip; H4; a 2-line description (`--slate`); three tags; "Explore →".
   - Hover:
     - Border becomes transparent and the card takes `--sh-3`.
     - A 3px top keyline in `--grad-signature` appears with `scaleX(0)` going to 1 from the left.
     - The icon tile fills `--blue-600` and the icon turns white.
   - The whole card is a single link via `::after` on the heading link.
   - **Dark variant:** `--glass` on deep blue.
5. **Stat block:** numeral (`stat-xl` or `stat-m`), the 48×3px gradient underline, a label (Nunito 700 16px), and a source caption (mono 12px, uppercase, with the owner tag `INDEGENE` or `OCO`). Light and dark variants.
6. **Badge:** a 48px-tall cell, max width 220px. Artwork, or a typographic lockup (title in Outfit 600 13px, issuer and year in Space Mono 11px). It is not interactive unless it links to a source.
7. **Logo wall:** a CSS grid of `repeat(auto-fill,minmax(160px,1fr))` cells, 96px tall, with 1px dividers. Logos max 28×120px. Group labels in mono kicker style.
8. **Workflow node**
   - A 56px circle (40px on mobile). Number in Space Mono 13px. Label under the node in Outfit 600 14px, at most 2 lines.
   - **States:**
     - Default: 1.5px `rgba(255,255,255,.35)` stroke, `--bg-navy` fill.
     - Hover: stroke `--cyan-500`.
     - Selected: `--grad-signal` ring (2px), `--glow-cyan`, scale 1.08, label white, connector segments up to it brightened.
     - Focus: the focus outline around the circle plus label.
   - Ownership mark: a 10px dot at the top-right of the node. Filled cyan means OCO leads. A half-filled dot means OCO supports.
9. **Agent card:** `--glass`, `--inset-glass`, `--r-lg`, padding 24px.
   - Stage chip (mono, `--cyan-300`, "STAGE 05 · MLR").
   - Name in Outfit 600 20px.
   - Job line in `--on-dark-2`.
   - Divider.
   - "Human checkpoint: medical reviewer approves" with a person icon.
   - Status tag ("Live", "Pilot" or a metric).
   - Hover and focus: `--glow-cyan` border and the matching rail number lit.
10. **Timeline:** horizontal at 1024px and up, vertical below. 2px connector, 16px nodes, mono step label, H4, text. Before/during/after columns use the same component.
11. **Tabs:** `role=tablist`. Tab labels in Outfit 600 16px. The active tab has a 3px `--grad-signature` underline and ink text; inactive tabs use `--slate`. Arrow-key navigation. Tabs never nest inside carousels or accordions.
12. **Accordion:** each header is a `<button>` 56px tall with a + icon that rotates to ×. Panel open and close uses `grid-template-rows: 0fr` going to `1fr` over `--dur-3`. Built on `<details>`/`<summary>` when no JS is available.
13. **Forms**
   - Inputs: 48px tall, 1px `--line-strong`, `--r-sm`, padding 12px 16px.
   - Labels: Nunito 700 15px, placed above the input. Hint text in `--muted` 14px.
   - Focus: 2px `--blue-600` border plus the focus outline.
   - Error: `--error` border, an icon plus message linked via `aria-describedby`, and an error summary at the top on submit.
   - Checkbox chips: 40px tall pills.
14. **Tables:** header row in `--bg-cloud`, Outfit 600 14px. Rows 52px with `--line` dividers. Numbers right-aligned in tabular figures. The table sits in an `overflow-x: auto` wrapper with `tabindex=0` and a caption.
15. **Tags and chips:** pill, 28px tall, mono 12px uppercase or Nunito 13px. Tag: `--bg-cloud` fill with `--blue-600` text. Stage chip: outline style. Filter chip: `aria-pressed`, and when on it fills `--blue-600` with white text and a ✓.
16. **CTA band:** `--grad-deep`, padding `--sp-section`. Centre-aligned H2, maximum 22ch. Two buttons. A decorative 1px grid pattern (SVG, 6% white).
17. **Footer** (`--bg-midnight`)
   - Five link columns (What we do · EventOps · AI & Cortex · Who we serve · Company), each link with an `--on-dark-2` label.
   - Above the columns: the endorsement lockup plus "From Promise to Performance", and the "Talk to an expert" button.
   - Bottom row: © Indegene Limited, Privacy, Cookies, Accessibility statement, Sources & notes, NSE: INDGN · BSE: 544172.
   - Columns stack as accordions below 600px.
18. **Case tile:** metric first. Line 1 is the stat in `stat-m` (white on navy or `--blue-600` on light), line 2 a secondary stat in 18px. Then the therapy-area tag, a one-line title, 2–3 service tags and "Read case →". Same hover keyline as the service card.

---

## 7. Graphic system

### 7.1 Using the renders

| Render | Native size | Primary use | Crop rule |
|---|---|---|---|
| banner.webp | 1376×768 | Home hero, About hero | `object-position: 72% 0`. The left 40% is empty blue, so text sits there behind the scrim. |
| campops.webp | 1264×848 | Workflow featured panel, Campaign build/QA page | Frame `aspect-ratio: 1264/770` |
| integration.webp | 1264×848 | Platforms & partners, Platform integration page | 1264/770 |
| automation.webp | 1264×848 | AI band, AI page hero | 1264/770 plus radial edge mask |
| by-role / by-function / by-channel.webp | approx. 1536×688 | Who we serve, How we work / MLR, Activation & EventOps | Frame `aspect-ratio: 1536/625` |

- **Watermark rule.** The Gemini sparkle sits at about x 93–97%, y 90–96% in every render.
  - Every frame crops the bottom ≥9% with `object-fit: cover; object-position: <x> 0` inside an aspect-ratio box shortened as listed in the table.
  - Full-bleed uses also add the bottom mask-image fade.
  - Never use `object-position` with a y value above 0%, and never use `contain`.
- **Overlays.** Renders sit on `--bg-deep` so their edges vanish. In midnight sections, apply `--grad-hero-scrim` or a 120px edge feather (`mask-image`).
- **Glow.** Allow at most one cyan or violet halo (`--grad-ai-halo`) behind a render. Do not tint the renders and do not apply CSS filters to them.
- **Markup.** Each render is an `<img>` with `width`/`height` attributes, `alt=""` when decorative (most cases), `loading="lazy"` except the hero, and `decoding="async"`.

### 7.2 SVG diagram style

- **Stroke:** 1.5px for connectors and 1px for layer bands and guides, with `stroke-linecap: round` and `vector-effect: non-scaling-stroke`.
- **Nodes:**
  - Circles for stages.
  - Rounded rectangles (r=12) for systems and platforms.
  - Diamonds (16px) for human checkpoints.
  - Hexagons for agents, which echo the integration render.
- **Colour:** on dark, connectors use `rgba(255,255,255,.35)` and active paths use a `--grad-signal` linearGradient (`gradientUnits="userSpaceOnUse"`). On light, connectors use `#7A87A1` and active paths `--blue-600`.
- **Arrows:** an open chevron marker, 8px.
- **Text in SVG:** real `<text>` in Outfit or Space Mono, minimum 13px at rendered size. Every diagram has a `<title>`, a `<desc>`, and an adjacent text equivalent (list or table).
- **CSP:** SVG presentation is styled by classes in the main stylesheet. No `style` attributes, and no `<style>` inside inline SVG.

### 7.3 Iconography

- **Grid and stroke:** 24px grid, 1.5px stroke, round caps and joins, 2px corner radius, no fills. Colour is `currentColor`.
- **Sprite:** a single SVG sprite built at compile time and referenced with `<use href="#i-name">`.
- **Sizes:** 20px inline, 24px standard, 32px feature (the 32px size keeps the 1.5px stroke visually by drawing at 1.5×24/32).
- **Icons needed (44):**
  - **Workflow and services:** brief, audience, segment, journey, channel-mix, content, translate, mlr-check, compliance-shield, build, qa-check, release, platform, integration, email, rte, programmatic, ehr, search, social, web, mobile-sms, whatsapp.
  - **EventOps:** webinar, congress, speaker, hcp-meeting, registration, event-app, follow-up.
  - **Field and measurement:** vsr-headset, msl, field-rep, measure, dre, roi, dashboard.
  - **AI:** agent, cortex, prompt, human-checkpoint.
  - **UI:** arrow-right, external, chevron, plus, close, menu, search, check, download, globe.

### 7.4 Data visualisation

- Use direct labels instead of legends. Values sit in Outfit 600, axis labels in Space Mono 12px `--muted`.
- Bars are 24px thick with 4px end radius. Lines are 2px with 6px end dots.
- The highlight series is always series 1. Contrast series fade to 40%.
- Include no more than 5 series per chart. Every chart has a caption with its source and a visually-hidden data table.
- Charts are static SVGs rendered at build time. The only motion is a single bar or line draw (`--dur-4`), which is removed under reduced motion.

---

## 8. Accessibility and performance

**Accessibility (WCAG 2.2 AA)**
- **Contrast:** use only the pairs in 2.1. Cyan-500 never carries text on light. Magenta-500 never carries body text. On deep blue, small text uses `--cyan-300`.
- **Focus:**
  - Visible 3px rings, swapped on dark bands.
  - Set `scroll-padding-top: 96px` so focused elements are never hidden under the sticky header (2.4.11 Focus Not Obscured).
  - Add a skip link: "Skip to content", visible on focus.
- **Workflow diagram:** an ARIA tablist with roving tabindex. The panel has `aria-live="off"` because it is a tab panel. A no-JS list fallback exists, and an adjacent "View as list" toggle is provided. The hover preview never hides the pinned state (1.4.13 Content on Hover or Focus).
- **Menus:** disclosure buttons with `aria-expanded`. Esc closes, focus returns to the trigger, and the drawer traps focus. Hover-opened panels persist while the pointer is over them.
- **Target size:** minimum 44×44px for nav, chips and nodes. This exceeds the 24px minimum in 2.5.8.
- **Motion:** honour `prefers-reduced-motion` globally. There is no auto-advancing carousel. The pulse loop pauses when offscreen and has a pause button (2.2.2 Pause, Stop, Hide).
- **Content:** no digit count-ups, so screen readers read the final values. Stats sit in `<p>` elements with full text ("20,000 plus campaigns delivered, OCO, cumulative"). Footnote markers link to "Sources & notes" and back.
- **Reflow and text:** works at 320px and 200% zoom. No horizontal page scroll; only tables, the badge rail and the agent carousel scroll inside their own containers.
- **Consistent help (3.2.6):** "Talk to an expert" sits in the same place on every page, in the header and the footer.

**Performance and CSP**
- **Budgets** (homepage):

| Asset | Budget |
|---|---|
| HTML | ≤ 60 KB gz |
| CSS | ≤ 40 KB gz, a single file |
| JS | ≤ 18 KB gz, `defer`, a single module |
| Fonts | ≤ 4 files, approx. 85 KB |
| Images above the fold | ≤ 120 KB |

- **Targets:** LCP < 2.0s on 4G, CLS < 0.05, INP < 150ms.
- **Hero image:** preload `banner.webp` with `fetchpriority="high"`. If the build has `sharp`, emit 640/960/1376w variants with `srcset` and `sizes`; otherwise serve the originals (52–105 KB).
- **Below-fold bands:** use `content-visibility: auto; contain-intrinsic-size: auto 900px`.
- **CSP:**
  - No `style=""` attributes, `<style>` tags, inline handlers or inline JSON.
  - Dynamic state uses classes (`.is-open`, `.is-active`, `.is-in`, `.hdr--solid`) and `hidden`/`aria-*` attributes.
  - Where a computed value is unavoidable (the workflow pulse position, the active-node connector length), set it through CSSOM (`el.style.setProperty('--p', v)`). CSSOM is permitted under `style-src 'self'`; `setAttribute('style')` is not.
  - JS feature-detects `IntersectionObserver` and degrades to a static page.
- **Logos and badges:** inline SVG sprites, so none of them cost an HTTP request.
- **Open content dependencies:**
  - EventOps volumes **[owner]**.
  - Agent names and status **[owner]**.
  - 80+ vs 60+ countries **[verify]**.
  - A 2025/26 refresh of the Everest S&M Ops badge **[verify]**.
  - Partner and badge logo licences **[verify]**.
  - Verified testimonials **[owner]**.
