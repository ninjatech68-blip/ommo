# Inner page banners: critique and options

**Status:** proposal for owner approval. Nothing on the site has been changed.
**Scope:** the page hero (banner) on every inner page type. The home video hero is out of scope.
**Inputs:** the live preview at `:4190` (read only), [02-indegene.md](../02-indegene.md) §3–4 (what to share with indegene.com and what not to copy), the approved [style frame](../style-frame/index.html) (diagram kit v2, colour meanings, gradient only on numbers, gates and thin borders), and `src/assets/css/tokens.css`.
**Constraint carried forward:** the owner rejected the "signature hero motif" (D2 in [03-proposal.md](../03-proposal.md)). All four options below are static, with no animation, no generative background and no motif behind the title.

**Files**
- `current/`: the live banners, 13 page types at 1440 and 390 px (`<page>-d.png` / `<page>-m.png`), plus `metrics.json` (hero heights, column widths, H1 size, the section that follows).
- `index.html` + `hero-options.css`: a static mockup of the four options on three real pages. It opens over `file://`, and the fonts and logo are local copies.
- `shots/`: the mockup at 1440 and 390 px, one image per option and page (`A-service-1440.png` …) and one per option (`A-all-1440.png` …).
- `scripts/`: `shoot-current.mjs` (captures the preview), `build-mockup.mjs` (writes `index.html` from `content/*.json`, so all titles, copy and figures are the live ones) and `shoot-options.mjs` (captures the mockup).

---

## 1. The banners today

| Page type | Desktop 1440 | Mobile 390 | Hero height, desktop / mobile |
|---|---|---|---|
| What we do (hub) | [what-we-do-d](current/what-we-do-d.png) | [m](current/what-we-do-m.png) | 487 / 711 |
| Service: Campaign Operations | [service-d](current/service-d.png) | [m](current/service-m.png) | 408 / 408 |
| EventOps | [eventops-d](current/eventops-d.png) | [m](current/eventops-m.png) | 408 / 434 |
| AI & Cortex | [ai-d](current/ai-d.png) | [m](current/ai-m.png) | 464 / 520 |
| Who we serve (hub) | [who-we-serve-d](current/who-we-serve-d.png) | [m](current/who-we-serve-m.png) | 380 / 443 |
| Industry: Pharmaceuticals | [industry-d](current/industry-d.png) | [m](current/industry-m.png) | 408 / 484 |
| How we work | [how-we-work-d](current/how-we-work-d.png) | [m](current/how-we-work-m.png) | 352 / 443 |
| Case studies (hub) | [case-studies-d](current/case-studies-d.png) | [m](current/case-studies-m.png) | 361 / 388 |
| Case: oncology co-commercialized launch | [case-d](current/case-d.png) | [m](current/case-m.png) | 384 / 479 |
| About | [about-d](current/about-d.png) | [m](current/about-m.png) | 628 / 400 |
| Trust Center | [trust-d](current/trust-d.png) | [m](current/trust-m.png) | 380 / 415 |
| Planning an RFP? | [rfp-d](current/rfp-d.png) | [m](current/rfp-m.png) | 672 / 1013 |
| Contact | [contact-d](current/contact-d.png) | [m](current/contact-m.png) | no banner (white split with the form) |

![Service page banner today, 1440](current/service-d.png)

## 2. Critique

### 2.1 Consistency: one skin, three layouts
- Twelve of the 13 inner page types use the same navy gradient panel. Contact is the only one that is white, so a light inner page already exists on the site.
- Inside that one skin, the layouts differ:
  - **Split, with the title left and the lede and button right.** Nine pages: service, EventOps, AI, Who we serve, industry, How we work, Case studies, case and Trust.
  - **Copy left with a boxed panel right.** Three pages, each with a different panel style: What we do (a numbered jump list), About (a parent/practice tree inside a box inside a box) and RFP (an at-a-glance stat grid with 13 px footnotes).
  - **No banner.** Contact.
- So the banner looks identical across the site but does not behave the same way. That is the worst combination: no variety for the eye, and no single pattern for the reader to learn.

### 2.2 Hierarchy and the right column
- **In the split layout, the right column holds the lede and the button, not anything that supports the title.**
  - The eye zigzags: title top-left, then a jump of about 660 px to the lede, then down to the button.
  - The primary action ends up as far from the title as the layout allows.
  - At 1440 px the title column stops at about 520 px, which leaves a dead gap of about 320 px in the middle of every banner ([service](current/service-d.png), [trust](current/trust-d.png)).
- **The title is light and small for the space it gets.** It is Outfit 300 at 36 px in a 380–670 px panel. That fits the owner's "one step lighter than indegene.com" scale, but most of each banner is empty navy and it reads as unfinished rather than calm.
- **The pages that do use the right column put heavy boxes there.** About nests a box inside a box. RFP has eight lines of 13 px footnote text under its numbers. These panels are useful, but they are styled three different ways.

### 2.3 Height and whitespace
- Desktop heights run from 352 px (How we work) to 672 px (RFP), a spread of 1.9×. The right-column panels set the height, not the content hierarchy.
- On mobile, RFP is 1013 px and What we do is 711 px, so the first section starts well below the fold. Most other pages are 400–520 px, which is fine.
- The space inside the banners is not deliberate. The top padding is generous, but the empty space sits in the middle (the split gap), not around the title.

### 2.4 Pages don't differ from each other
- A service page, an industry page, a case study and the Trust Center look the same until you read the words. Nothing tells you which part of the site you are in.
- indegene.com also uses one inner template, but its template carries an identity element (the wave). Ours is a flat gradient with no identity element. That was accepted when D2 was withdrawn, but nothing replaced it.

### 2.5 Breadcrumb and kicker
- **The kicker repeats the breadcrumb on five pages:**
  - Who we serve: "Who we serve" twice
  - Industry: the kicker is "Who we serve", which the breadcrumb already shows
  - How we work: twice
  - Trust Center: twice
  - About: "About", then "About us"
- On service pages the kicker earns its place ("01 · Campaign & Event Operations" gives the group). Case pages use topic tags in its place, which works.
- On phones the long case breadcrumb wraps onto two lines and leaves a dangling "/" ([case-m](current/case-m.png)).
- Breadcrumb contrast on navy is fine (`#A9B6CF` on `#07091D`).

### 2.6 Mobile behaviour
- Stacking is clean, and the buttons and text sizes are right.
- **About loses its right panel on phones** (it measures 0 × 0), so the parent/practice relationship disappears on mobile.
- RFP's stat panel makes its banner 1013 px tall.
- AI's lede runs to six lines.

### 2.7 How the banner hands over to the first section
- **Dark meets dark on three pages:**
  - The case banner runs straight into the midnight results band.
  - How we work runs into the midnight lifecycle explorer.
  - Trust runs into the midnight certifications band.
  
  The gradient navy (`#07091D → #11154B`) and the flat midnight (`#0A1530`) are close but not the same, so a seam shows and the banner seems to go on for 700 px ([case-d](current/case-d.png), [how-we-work-d](current/how-we-work-d.png)).
- Everywhere else the banner cuts hard from navy to white with no rule or transition. That works, but it is abrupt.

---

## 3. Four options

All four keep:
- the site header and the "a practice of Indegene" endorsement
- Outfit for the title and body, and Nunito Sans for headings
- the token palette
- magenta only for human approvals (none of the options uses magenta on its own; it appears only as the end stop of the gradient, which the style frame allows on numbers and thin rules)

All four also fix the same structural problems:
- The title, lede and button stay together in one column.
- The kicker never repeats the breadcrumb. The mockup uses "Pharmaceuticals" on the industry page in place of "Who we serve".
- On phones the breadcrumb collapses to a single parent link ("← Case studies").
- No banner runs into a second dark band.

The mockup applies each option to the **Campaign Operations** service page, the **Pharmaceuticals** industry page and the **co-commercialized oncology launch** case study. Every title, line of copy and figure comes from `content/*.json`. Only the small UI captions are new and proposed: "At a glance", "Proof", "Where it sits in the nine-stage lifecycle" and the ledger row labels.

### Option A: Light ledger

![Option A on the service page, 1440](shots/A-service-1440.png)

| | |
|---|---|
| Shots | [service 1440](shots/A-service-1440.png) · [industry 1440](shots/A-industry-1440.png) · [case 1440](shots/A-case-1440.png) · [service 390](shots/A-service-390.png) · [industry 390](shots/A-industry-390.png) · [case 390](shots/A-case-390.png) · [all](shots/A-all-1440.png) |
| What it is | A white ground with a barely-there cool wash at the top. Ink title one step larger (48 px at 1440, 32 px on phones), slate lede and a blue pill button. The right column holds an **"At a glance" ledger**: three label/value rows on hairlines under a thin ink rule, like a financial-report sidebar. A 1 px hairline closes the banner, with a 96 px gradient segment at the content edge as the only colour. No panel and no box. |
| Rationale | This is the most direct answer to "enterprise: light, clean, premium". It borrows indegene.com's craft level (calm white pages, gradient as a thin material) without its black stage or wave, so it reads as a sibling. The ledger puts real facts where the dead gap is today. |
| Pros | Calm, premium and clearly different from indegene.com's black heroes. The right column carries facts, not decoration. Contact is already light, so the site becomes consistent. It frees navy for the moments that matter: the case results band, the lifecycle explorer and the CTA panels. The ledger is plain text, so it is easy to read and translate. |
| Cons | The biggest visual change of the four, and it reverses the 23 Nov decision to keep the navy heroes. A white header over a white banner relies on the hairline and the wash to separate them. The title is one step larger than the agreed scale (on inner banners only). Each page type needs its three ledger rows chosen. |
| Effort | **Medium, about 3–4 days.** A light `.phero` variant (on-light colours, focus ring, button style), a `heroLedger()` partial and a fact mapping per page type, plus restyling the three existing right panels (What we do, About, RFP) as ledgers. QA on 13 page types at two widths. |
| Accessibility | Ink on white is 17:1 and slate is 10:1. Muted labels (`#5D6A7E`) are 5.5:1. The button is white on `#0047AB` at 8.4:1. The ledger is a `<dl>`. The focus ring returns to the light-ground colour. The gradient segment is decorative and hidden from assistive tech. |
| Performance | Lighter than today: one CSS background gradient fewer, no images, no JS. The title is still the LCP element, with no layout shift. |

### Option B: Refined navy

![Option B on the case page, 1440](shots/B-case-1440.png)

| | |
|---|---|
| Shots | [service 1440](shots/B-service-1440.png) · [industry 1440](shots/B-industry-1440.png) · [case 1440](shots/B-case-1440.png) · [service 390](shots/B-service-390.png) · [industry 390](shots/B-industry-390.png) · [case 390](shots/B-case-390.png) · [all](shots/B-all-1440.png) |
| What it is | The current navy gradient. The title, lede and button sit together on the left, with the title at 40 px. The right column holds one **proof panel**: two or three gradient numbers with their labels and the program they came from, a hairline, and a 64 px gradient tab on the top edge. A faint static texture of **three nested squared arches** sits in the bottom-right corner at about 9% opacity. The arches take the right-angle idea from the mark's "n", never the wordmark itself. |
| Rationale | It keeps the owner's 23 Nov decision (navy stays) and fixes what is wrong inside it. On case pages the headline results move into the banner, which removes the dark-on-dark seam. |
| Pros | The smallest change of the four, and the safest with the owner. Proof appears in the first viewport on every service, industry and case page. The case page loses a whole band. The texture gives a quiet identity that is clearly ours and clearly not the wave. |
| Cons | It is still a dark template on every page, so the "light" brief is only half met. Only proof numbers vary by page, so a service page and an industry page still look alike. Hubs, Trust, About and Contact have no natural two numbers. The texture, however faint, is close to the motif idea that was turned down. Show it to the owner on its own. |
| Effort | **Low to medium, about 2–3 days.** CSS changes to the existing `.phero`, a `heroProof()` partial fed from `proof.figures` / `headline`, removal of `case-results` on case pages, and one inline SVG. |
| Accessibility | White and `#C3CDE0` on navy are 9:1 or better. The gradient numbers (cyan → magenta) on the panel are 4.0:1 at the magenta stop, which is fine because they are large text (≥ 28 px bold, threshold 3:1). Keep labels in `#C3CDE0`, never gradient. The arches are `aria-hidden`. |
| Performance | Neutral: about 300 bytes of inline SVG, no JS, no images. |

### Option C: Navy with a stage rail

![Option C on the industry page, 1440](shots/C-industry-1440.png)

| | |
|---|---|
| Shots | [service 1440](shots/C-service-1440.png) · [industry 1440](shots/C-industry-1440.png) · [case 1440](shots/C-case-1440.png) · [service 390](shots/C-service-390.png) · [industry 390](shots/C-industry-390.png) · [case 390](shots/C-case-390.png) · [all](shots/C-all-1440.png) |
| What it is | The B navy banner, without the texture. The right column holds one quiet kit element: the **nine-stage rail**. It shows nine numbered squares in three phase groups (Plan / Build & release / Run & measure) on a hairline. The squares this page covers are lit white, and their short names are listed underneath. On case pages the results move to a light stat row directly under the banner. |
| Rationale | The operating model (nine stages, three phases) is the practice's real differentiator, and the rail is already in the approved kit language. It tells you where you are, in the practice's own terms, on every page that has stage data. It is static and small, so it is a fragment, not a motif. |
| Pros | The most "ours" of the four: no other site can show this. Pages differ for a reason (Campaign Operations lights 05–06, Pharmaceuticals 01–03 and 07–09, the oncology case 01–04 and 09). It links service, industry and case pages back to How we work. The data already exists (`services[].stages`, the industry's `start` services, the case's services). |
| Cons | Still navy. Pages with no stage data (hubs, About, Trust, RFP, Contact) need a fallback: no rail, or the full rail unlit on How we work. Readers who don't know the nine stages yet see a row of numbers. The short names help, but it is more abstract than a number. Phones get a fairly dense row. |
| Effort | **Medium, about 3 days.** A `stageRail()` partial with markup for assistive tech, mapping per page type, the light stat row for cases, and fallbacks. |
| Accessibility | The rail is an ordered list. Each square carries visually hidden text, for example "Stage 05 Content adaptation & review routing (included)", so lit squares are not signalled by colour alone (they also differ in fill, ring and weight, and are named in text below). Unlit numbers are `#A9B6CF` on navy at 8:1. |
| Performance | Neutral: about 1 KB of HTML, CSS only. |

### Option D: Typographic with a stat strip

![Option D on the industry page, 1440](shots/D-industry-1440.png)

| | |
|---|---|
| Shots | [service 1440](shots/D-service-1440.png) · [industry 1440](shots/D-industry-1440.png) · [case 1440](shots/D-case-1440.png) · [service 390](shots/D-service-390.png) · [industry 390](shots/D-industry-390.png) · [case 390](shots/D-case-390.png) · [all](shots/D-all-1440.png) |
| What it is | A white ground in a single column with no right column. The title is the largest of the four (52 px at 1440), with tight tracking. A full-width **stat strip** on a hairline closes the banner: gradient numbers, each with a label and its source program. |
| Rationale | An editorial, annual-report feel. The proof is the hero. It is closest to how indegene.com uses gradient numerals, but on white and in our own layout. |
| Pros | Confident and very clean. The numbers get the most room. Simple to build. It degrades gracefully to a pure type banner on pages with no figures. |
| Cons | The tallest of the four (590–700 px on desktop, up to 850 px for the industry page on phones), so the first section drops below the fold. The title is two steps above the agreed scale. On industry pages the strip mixes figures from different programs, which needs careful source labels (shown in the mockup). It leans on numbers, which hubs, About, Trust and Contact don't have, so those pages look plainer than the rest. |
| Effort | **Low to medium, about 2 days.** A light `.phero` variant, a `heroStrip()` partial and the case-results band folded in. |
| Accessibility | The gradient numbers on white use the light-ground gradient (`#0077B0 → #C5007C`, 4.6:1 at the weakest stop). Labels are slate, sources are muted (5.5:1). The strip is a `<dl>`. |
| Performance | Neutral to lighter: no background gradient, no images, no JS. |

### How each option varies by page type

| Page type | A: Light ledger (right column) | B: Refined navy (proof panel) | C: Stage rail | D: Stat strip |
|---|---|---|---|---|
| What we do (hub) | Ledger: the four groups as rows (replaces the boxed jump list) | Panel: "Four groups, eight services" as a list, no numbers | Full rail, unlit, captioned "Every service sits on these nine stages" | No strip: type only, with the group list below |
| Service (×8), EventOps | Lifecycle stages · runs inside (platforms) · how it runs | The featured proof case: two figures | Lit stages from `stages` | The featured proof case: three figures |
| AI & Cortex | Where AI works (stages) · what people approve · platform | Panel omitted (no practice figures) | Rail with the AI-touched stages lit | No strip |
| Who we serve (hub) | The four industries with their case counts | Panel: case counts per industry | No rail | Strip: case counts per industry |
| Industry (×4) | Relevant programs · where we usually start · pressures | Case count plus one matched result | Stages of the `start` services | Case count plus matched results, each with its source |
| How we work | Nine stages · three phases · one accountable team | No panel | Full rail, all lit (it *is* the page) | No strip |
| Case studies (hub) | Programs · therapy areas · lifecycle stages covered | Program total plus the headline total | No rail | The outcome totals already on the page |
| Case (×19) | Client · region · services used | Headline results (the results band is removed) | Stages used, results in a light row below | Headline results (the band is removed) |
| About | Parent · practice · eight services / nine stages / three phases (replaces the tree box, and now also on phones) | The parent-company facts, sourced | No rail | No strip |
| Trust Center | Certifications · AI governance · accessibility | No panel | No rail | No strip |
| RFP | The at-a-glance figures as ledger rows, footnotes moved under the banner | The current four figures, footnotes moved out | No rail | The four figures, footnotes moved out |
| Contact | Unchanged: already light | Unchanged | Unchanged | Unchanged |

---

## 4. Fixes worth making whichever option is chosen

1. **Stop the kicker repeating the breadcrumb** on Who we serve, industry, How we work, Trust and About. Use the group, the industry name or nothing.
2. **Keep the title, lede and button together** in the left column. Use the right column for supporting content or leave it out.
3. **Never stack the banner on a second dark band.** Either fold the band in (B, D) or make the banner light (A).
4. **On phones, collapse the breadcrumb to the parent link,** and keep the full trail in the `BreadcrumbList` structured data.
5. **Show About's parent/practice relationship on phones too.**
6. **Cap banner height** at about 480 px on desktop and about 640 px on phones by moving footnotes (RFP) below the banner.

---

## 5. Recommendation

> **Recommendation: Option A, Light ledger, as the inner-banner standard, with Option C's stage rail kept as a later addition inside the ledger on service and case pages.**
>
> - A is the only option that fully meets the brief: an enterprise, light, clean and premium sibling of indegene.com that cannot be mistaken for it.
> - It turns the empty right column into useful facts, makes the site consistent with the already-light Contact page, and gives navy back a job. The case results band, the lifecycle explorer and the CTA panels become the one dark moment per page, which is the "restraint with one loud gesture" that makes indegene.com feel premium (02-indegene.md §3.1).
> - It uses no motif, texture or animation, which respects the 23 Nov decision.
>
> **If the owner wants to keep navy banners,** choose **Option C** over B. The stage rail differentiates pages by what the practice actually does, while B's arch texture risks reopening the motif discussion.
>
> **Whichever option is chosen,** the six fixes in §4 should go in with it.
