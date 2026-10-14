# 02 · Visual alignment review: indegene.com vs the Omnichannel Campaign Operations site

Reviewed 7 Oct 2026, from a senior visual and brand design point of view. All measurements come from rendered pages at 1440×900 in headless Chrome, using `getComputedStyle` and a CSS custom-property dump from indegene.com's `:root`. Evidence is in `qa-artifacts/indegene/`.

## Evidence captured

| File | What it shows |
|---|---|
| `ind-home-first.png`, `ind-home-full.png` | indegene.com home, first view and full page (5,400 px tall) |
| `ind-detail-whoweare.png`, `ind-detail-offer.png`, `ind-detail-trust.png`, `ind-detail-cortex.png`, `ind-detail-proof.png`, `ind-detail-cta.png`, `ind-detail-footer.png` | Full-resolution crops of each home section |
| `ind-about-first.png`, `ind-about-full.png` | /about/our-story (inner-page template with the side rail) |
| `ind-campaign-ops-first.png`, `ind-campaign-ops-full.png` | /solutions/campaign-operations-pharma, Indegene's own page for this practice and the closest sibling to ours |
| `ind-cortex-first.png`, `ind-cortex-full.png` | /platform/cortex |
| `ind-contact-first.png`, `ind-contact-full.png` | /contact-us |
| `ind-styles.json`, `ind-styles-2.json`, `ind-home-detail.json` | Raw computed-style and token extracts |
| `our-home-*.png`, `our-whatwedo-*.png`, `our-about-*.png`, `our-ai-*.png`, `our-styles.json` | Our site at http://127.0.0.1:4173 |

These pages were also read with WebFetch: the home page and /about/our-story. The home-page link map covered the solutions, platform and footer URLs. Note: `qa-artifacts/shots/` and `qa-artifacts/lens/mark-rest.png` do not exist in the repo. The older `qa-artifacts/desktop-*.png` files were available but not needed.

---

## 1. What indegene.com actually uses (measured)

### Typography
indegene.com uses the same two typefaces as our site, but **gives them the opposite jobs**:

| Role | indegene.com (computed) | Our site |
|---|---|---|
| Body, nav, buttons, forms, footer | **Outfit** 400 (body 16px), nav 600 at 15px with +0.15px tracking, buttons 600 at 14–18px | Nunito Sans 400 / 600 / 700 |
| Section headings (h2/h3) | **Nunito Sans 800**, 36px (clamp(30px, 3.8vw, 36px)), line-height 1.2, letter-spacing −0.02em; h3 is Nunito Sans 700 at 24px | Outfit 500, 37.44px |
| Hero display | Outfit **300 + 700 mixed in one line** ("From **Promise** to **Performance**"), 83.5px, line-height 1.0, tracking −0.025em. Inner pages show a large Outfit headline with an animated blue→violet→magenta gradient fill | Outfit 500, 60px, −0.025em |
| Accent display | Raleway 600 (`--font-display`), used on the "Strategy & Consulting" panel titles | not used |
| Mono | Space Mono (rare) | ui-monospace |

Loaded faces: Outfit 300/400, Nunito Sans 900, Raleway 600. Usage counts on the home page are about 609 Outfit elements to 46 Nunito Sans. Outfit is the voice of the parent site, and Nunito Sans is used only as a heavy headline face.

### Colour (hex from computed RGB)

| Token | indegene.com | Ours | Match |
|---|---|---|---|
| Primary text | **#0F172A** (slate-900), headings #0A0F1E, nav ink #07091D | #0B1630 | Close (the same idea, a slightly different hex) |
| Muted text | **#64748B** | #5B6780 / #3D4A63 | Close |
| Page background | #FFFFFF | #FFFFFF | Same |
| Light surface | **#F8F8F8** (neutral grey), plus #F1F5F9 | #F4F7FB (blue-tinted mist) | Different tint |
| Brand blue (links, icons) | **#003EA1** (`--color-icon-base`) | #004E9D, with #003EA1 already present as `--blue-650` | Partly |
| Brand blue (solid pill buttons) | **#0047AB**, plus #034EA2 | #004E9D | Close |
| Cyan | **#00C0F3** | #00C0F3 | **Exact** |
| Magenta | **#ED0677** (gradient end), #C5007C (magenta text and stats) | #ED0977 / #D4006F | Off by a few points, and used differently |
| Signature gradient | `linear-gradient(135deg, #00C0F3 0%, #ED0677 100%)` on accent words, eyebrows, "Read More" links and "Report" pills | none (`--grad-signature` is flattened to #004E9D) | **Divergent** |
| Heading gradient | `--heading-gradient: linear-gradient(90deg, #003B71 0%, #0056B8 35%, #8B2A8F 70%, #C5007C 100%)` | not used (we do have #8B2A8F as `--plum`) | Divergent |
| Dark grounds | #07091D → #11154B → #07091D (hero, 140deg); Cortex band #0F0A19; inner heroes #000000 | #050B1F midnight, #0A1530 navy | Close in spirit |
| CTA band | `linear-gradient(135deg, #07091D, #11154B 40%, #1D32B6 75%, #268DFF)` plus magenta and cyan radial glows | flat #0A3D8F / #004E9D | Divergent |

**Magenta is never a solid button fill on indegene.com.** It shows up only as the end of the cyan→magenta gradient, or as #C5007C text. Our primary action colour is solid magenta #D4006F.

### Shape, spacing, components
- **Radii:** 10px is the most common value (`--radius-card: 10px`, nav items and panels). Cards use 16px, solution-page cards 24px, and 12px appears on the panel cards. **999px pills are used for every button, input and select.** `--radius-btn: 3px` exists as a token but is not visible in use. Ours: 8px buttons and 12px cards.
- **Buttons:** pill-shaped, 42–48px tall, 0 28px padding, Outfit 600. Solid #0047AB with white text (campaign-ops hero). White with #0A0828 text on dark or gradient grounds ("Start the Conversation"). Ghost pill with rgba(255,255,255,.28) border on dark ("See Cortex at Work", persona chips). Small gradient pills for content tags ("Report", 13px/700, 6px 10px).
- **Forms:** pill inputs 42px tall, 1px rgba(10,15,30,.18) border, white fill, 14px Outfit, 16px side padding. Checkboxes have a 3px radius.
- **Cards:** #F8F8F8 fill, 16px radius, 28px padding, shadow `0 2px 8px -2px rgba(0,0,0,.06), 0 1px 3px rgba(0,0,0,.04)`. On hover they lift (transform plus shadow, 0.28s). Big ghost index numbers ("01") in Outfit 300 at 36px, colour rgba(15,23,42,.18).
- **Section heading pattern:** "What We **Offer**", "Why Our Partners **Trust Us**", "Proof In **Action**". Title case, Nunito Sans 800, and the last word filled with the cyan→magenta gradient. This is the single most recognisable parent-brand device.
- **Spacing:** sections use 68px vertical padding on the home page and 80–100px on inner pages. Content width is `--page-max-width: 1200px`, 1280px wide, with a 152px left edge at 1440. Density is low, with large white gaps between modules.

### Logo
`https://resources.indegene.com/indegene/v2/images/nextjs12/images/logo/indegene-logo.svg` (direct fetch returns 403, so the evidence is visual only). The lowercase "indegene®" wordmark has a stylised "in" mark that is blue, cyan and magenta on dark headers and white over the video hero. The logo is **centred** in the top bar: 184×37 on the home page and 98×20 on inner pages.

### Header and footer
- **Header:** the home page has a fixed, transparent bar (rgba(10,15,30,.18), 1px rgba(255,255,255,.08) bottom border) with a round hamburger on the left and the logo centred. There is no horizontal nav. Inner pages have a **left icon rail, 80px wide** (Lucide icons: Home / Solutions / Platform / Company / Insights / Contact, the active item on a gradient tile) plus a 49px dark top bar with the logo centred.
- **Footer:** light **#F8F8F8**, four columns. Headings are Outfit 600 at 13px with wide tracking, links Outfit 400 at 12px in #64748B. There is a hairline divider, a legal row and LinkedIn/YouTube/Instagram icons. The light footer sits directly under a saturated gradient CTA band (`ind-detail-footer.png`).

### Imagery, iconography, motion
- **Imagery:** real photography (webp files such as `open-office-standup`, `doctor-using-smartphone` and `executive-meeting`), a looping particle video hero (`hero-bg.mp4`), a corporate video, and abstract tech stills on Cortex (`abstract-data-flow`, `capsule-dna-helix`). Inner heroes use an animated **dot-wave particle field** on black, in the cyan→violet→magenta gradient (`ind-about-first.png`).
- **Icons:** Lucide line icons, stroke 1.5 (1.75 for chevrons), 20–22px, stroke #07091D or `currentColor`. Cortex steps sit in 96px dark circular badges joined by a cyan→magenta gradient line (`ind-detail-cortex.png`).
- **Motion:** heavy. Keyframes include orb float/glow/spin/sheen, `brand-grad-shift` (an animated gradient), headline gradient animation, a scroll-cue chevron bounce, a caret blink in the hero "Build a connect" AI search, stat fade, and CTA arrow nudge. There are also an accordion-expanding solutions panel (flex-grow 0.6s `cubic-bezier(.22,1,.36,1)`), swipers and two canvas animations on the About page.

---

## 2. Our site (measured)
Measured from `our-home-first.png`, `our-whatwedo-first.png`, `our-about-first.png` and `our-ai-first.png`.

- White, sticky 69px header with a utility bar above it ("a practice of Indegene"). Full horizontal mega-nav in Nunito Sans 600 at 14.5px, and a solid magenta "Talk to an expert" button.
- Logo: our own lockup, the "Omnichannel / CAMPAIGN OPERATIONS" wordmark with a cyan/blue/magenta L-mark, plus "by Indegene" in text. The L-mark is also used large in the home hero.
- Headings in Outfit 500, body in Nunito Sans. Primary button solid #D4006F with 8px radius, secondary a 1.5px #004E9D outline.
- Light-first and calm: flat surfaces, no gradients ("v3 calm layer"), blue-tinted mist bands (#F4F7FB). Dark midnight (#050B1F) bands carry blueprint and isometric diagrams. The footer is dark midnight.
- Imagery: line-art "technical blueprint" diagrams and isometric blocks. Photo slots are still dashed placeholders (for example "IMG-10 … Photograph to be produced" on /ai/).
- Icons: custom 24px line icons, stroke 1.5, round caps. These match Lucide's look.
- Motion: restrained. Blueprint line-draw, ops fill/rise/pulse and button-arrow nudge, all gated by `prefers-reduced-motion`.

---

## 3. Verdict per dimension

| Dimension | Verdict | Should the sub-brand match? | Notes |
|---|---|---|---|
| Logo and lockup | **Partly** | Sub-brand may differ, but the parent must be legible | Our L-mark echoes the parent's tri-colour "in" mark, which is good. However, the Indegene wordmark itself never appears, only the text "by Indegene" and "a practice of Indegene". Indegene's own Campaign Operations page uses only the Indegene logo. |
| Colour palette | **Partly** | Should match the core; accents may differ | Cyan matches exactly. Blue is close (#004E9D vs #003EA1/#0047AB). Magenta is a near-miss (#ED0977 vs #ED0677). The parent's defining element, the cyan→magenta gradient, is missing. We use magenta as a solid button fill, which the parent never does. |
| Typography | **Divergent (roles inverted)** | Must match | Same two families, opposite jobs. The parent uses Outfit for body and UI and Nunito Sans 800 for headings. Ours uses Outfit 500 for headings and Nunito Sans for body. At a glance our headlines read lighter and rounder, and the parent's heavier. |
| Layout grid and density | **Aligned / Partly** | May differ | Both use about a 1200px container and generous whitespace. Ours is somewhat denser (list rows, a utility bar, an always-visible nav). Acceptable for a practice site with more depth. |
| Imagery style | **Divergent** | Should partly match | The parent uses photography, a particle video and dot-wave fields. Ours uses blueprint line art and placeholders. Blueprint diagrams are a legitimate sub-brand signature, but some parent-style photography and one particle or gradient moment are needed to read as family. |
| Buttons, forms, components | **Divergent** | Should match | The parent uses pill-shaped buttons and inputs (999px), 10–16px cards on #F8F8F8 with soft lift, gradient tag pills and gradient text links. Ours uses 8px rectangles, flat cards with no shadow, and solid magenta. |
| Iconography | **Aligned** | Match | Both use 24px line icons with stroke 1.5 and round joins. Swapping to Lucide would make them identical. |
| Motion | **Partly** | May differ, and calmer is fine | Ours is deliberately calmer and accessible. Adding one gradient or particle accent and the card-lift hover would close the gap without the parent's excess. |
| Dark/light usage | **Partly** | May differ | The parent opens dark (video or black heroes) and then runs a light body. Ours opens light on every page. Indegene's own Campaign Operations page opens on a black hero with a gradient headline. Our light hero is the most visible "different site" signal. |
| Header | **Divergent** | May differ structurally, but should borrow the cues | The parent uses a centred logo, hamburger or icon rail, and a dark translucent bar. Ours is a conventional white mega-nav. For a deep practice site a horizontal nav is defensible. Bring over the parent's nav type (Outfit 600 at 15px) and pill CTA. |
| Footer | **Divergent** | Should match | The parent footer is light #F8F8F8 with small slate links under a gradient CTA band. Ours is dark midnight. |

---

## 4. Prioritised recommendations

### Must
1. **Swap the type roles to match the parent.** Body, nav, buttons and forms: `--font-body: "Outfit", system-ui, sans-serif` at 400/600 (nav 600, 15px, letter-spacing .01em). Headings h2/h3: `--font-display: "Nunito Sans"` at **800**, h2 `clamp(30px, 3.8vw, 36px)`/1.2, letter-spacing −0.02em; h3 at 700, 24px. Hero h1: Outfit **300** with the key phrase in Outfit **700**, about 72–84px, line-height 1.0, letter-spacing −0.025em. Load Outfit 300/400/600/700 and Nunito Sans 700/800.
2. **Bring back the parent signature gradient** as a token, and use it the way the parent does: `--grad-signature: linear-gradient(135deg, #00C0F3 0%, #ED0677 100%)`. Apply it as `background-clip:text` to the last word of section headings ("What we **do**"), to eyebrows/kickers, to "Read more" text links and to content-type pills. Keep body text solid for contrast.
3. **Correct the brand hex values:** set `--magenta-500: #ED0677` (from #ED0977), add `--magenta-text: #C5007C` for magenta stats and labels, and make the link/icon blue `#003EA1` (`--link`, `--blue-600` for icons) with the solid button blue `#0047AB`.
4. **Show the Indegene wordmark** in our header and footer lockup, for example "Omnichannel Campaign Operations | indegene®" with a 1px divider, or the Indegene logo in the utility bar. Use the official SVG from Indegene brand, not the 403-protected CDN.

### Should
5. **Restyle buttons as pills to match the parent:** `border-radius: 999px; min-height: 46px; padding: 0 28px; font: 600 15px Outfit`. Primary: `#0047AB` fill with white text, or white with `#0A0828` text on dark and gradient grounds. Secondary: transparent with a 1px `rgba(15,23,42,.18)` border on light or `rgba(255,255,255,.28)` on dark. Drop solid magenta as the button fill; if a magenta CTA is wanted, use the gradient.
6. **Forms:** pill inputs, 42–48px tall, 1px `rgba(10,15,30,.18)` border, 0 16px padding, Outfit 14–16px. Checkboxes at 3px radius.
7. **Cards and surfaces:** card radius 16px (`--r-lg: 16px`), panel radius 10px (`--r-md: 10px`), light surface `#F8F8F8` in place of #F4F7FB. Card shadow `0 2px 8px -2px rgba(0,0,0,.06), 0 1px 3px rgba(0,0,0,.04)`, with hover `translateY(-4px)` over .28s.
8. **Text colours:** `--ink: #0F172A`, `--muted: #64748B`. Heading ink `#0A0F1E`.
9. **Switch to a light footer** to match the parent: `#F8F8F8` background, headings Outfit 600 at 13px with .04em tracking, links Outfit 400 at 12–13px `#64748B`, a hairline `rgba(15,23,42,.18)` divider. Put the final CTA band directly above it on `linear-gradient(135deg, #07091D 0%, #11154B 40%, #1D32B6 75%, #268DFF 100%)`.
10. **Start key pages on a dark hero**, at minimum the home page and the service hubs, to match Indegene's own Campaign Operations page: `#07091D` / `linear-gradient(140deg, #07091D 0%, #11154B 46%, #07091D 100%)`, a white Outfit 300/700 headline, and the gradient headline fill on inner pages. Our blueprint and isometric artwork already works on dark.
11. **Imagery:** produce the placeholder photography in the parent's style. Use natural-light, candid office and HCP scenes, as webp files with 16px radius. Keep the blueprint diagrams as our sub-brand signature.

### Could
12. Add one parent-style motion accent per page, such as a slow `brand-grad-shift` on the hero headline gradient or a static dot-wave texture, plus the arrow-nudge on CTAs. Gate everything behind `prefers-reduced-motion`.
13. Adopt Lucide as our icon source (24px, stroke 1.5, `currentColor`) so icons match the parent exactly.
14. Use the parent's ghost index numerals ("01", Outfit 300, 36px, `rgba(15,23,42,.18)`) on numbered service and lifecycle lists.
15. Use Title Case section headings to match the parent ("What We Do"). This is optional; sentence case is defensible for readability.

### Where we may and should differ
- A horizontal mega-nav and utility bar: our practice site has deeper navigation than the parent's hub pages.
- Blueprint diagrams and the isometric "campaign, taken apart" figure: a clear, ownable practice signature that should stay.
- Calmer motion and stronger accessibility than the parent.
