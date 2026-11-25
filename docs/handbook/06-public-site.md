# 06. The public site

What this covers: how `src/build.mjs` turns the content documents into the public pages of the Omnichannel Marketing & Media Operations (OMMO) site, and the conventions every page follows. It covers the page and URL map, templates, CSS and JavaScript, motion, forms, consent and analytics, SEO, accessibility, performance, images, and the brand rules that `tests/qa.mjs` enforces. Content documents themselves are described in [05-content-model-and-data.md](05-content-model-and-data.md); build modes and commands in [03-getting-started.md](03-getting-started.md); the server routes in [09-http-api-reference.md](09-http-api-reference.md).

## 1. Owner rules for all public copy

These rules come from the practice owner. Several are enforced by tests (section 12). Follow them in every template and content change.

| Rule | What it means in practice |
|---|---|
| Use the full practice name | Write "Omnichannel Marketing & Media Operations" in copy. "OMMO" alone appears only as the structured-data `alternateName` and in code identifiers. The old code name and the old practice name must never appear. |
| No client names | Case studies describe the client ("Global biopharma company"). `tests/qa.mjs` scans the whole built site against a denylist of client and brand names (`CLIENT_DENYLIST`). |
| No fabricated claims | Every figure needs a source or a verify flag; a production build fails while any flag or placeholder remains. Platform names are plain text, never logos, so no partnership is implied, and every platform list carries the trademark line (`TRADEMARK_NOTE` in [src/templates/components.mjs](../../src/templates/components.mjs)). Certifications are stated in one sentence, as Indegene states them (`certLine`). |
| At most 2 to 3 indegene.com links per page | The footer endorsement link and the Privacy Policy on every page, plus one source link on a case page that has a `parentUrl`. Nothing else may link to the parent site (see `footer()` in [src/templates/layout.mjs](../../src/templates/layout.mjs)). |

## 2. Pages and URLs

The page list is the sequence of `add(path, key, define)` calls in [src/build.mjs](../../src/build.mjs). `key` becomes `<body data-page="…">` and selects the SEO date mapping. A path that is a source in `content/redirects.json` is never rendered, even if a template exists for it.

| URL | Key | Template function | Notes |
|---|---|---|---|
| `/` | `home` | `H.home` ([pages-home.mjs](../../src/templates/pages-home.mjs)) | Hero video, offer panels, featured cases |
| `/what-we-do/` | `services` | `S.servicesIndex` ([pages-services.mjs](../../src/templates/pages-services.mjs)) | Offer panels with the prefix `wwd` (`#wwd-<group id>`) |
| `/what-we-do/<slug>/` | `service` | `S.servicePage` | One per `services` entry without an `href` (7 today) |
| `/eventops/` | `eventops` | `S.eventopsPage` | The EventOps offering |
| `/ai/` | `ai` | `S.aiPage` | AI & Cortex |
| `/who-we-serve/` | `industries` | `O.whoWeServe` ([pages-org.mjs](../../src/templates/pages-org.mjs)) | Industries and buyer roles (`#role-<id>`) |
| `/who-we-serve/<slug>/` | `industry` | `O.industryPage` | One per industry (4) |
| `/how-we-work/` | `how` | `O.howWeWork` | Scroll-driven drawing and the stage list (`#stage-NN`) |
| `/about/` | `about` | `O.aboutPage` | |
| `/case-studies/` | `proof` | `P.proofIndex` ([pages-proof.mjs](../../src/templates/pages-proof.mjs)) | Case library with filter and outcomes band |
| `/case-studies/<slug>/` | `case` | `P.casePage` | One per visible case (19) |
| `/rfp/` | `rfp` | `E.rfpPage` ([pages-evaluate.mjs](../../src/templates/pages-evaluate.mjs)) | Planning an RFP? |
| `/trust/` | `trust` | `E.trustPage` | Trust Center |
| `/contact/` | `contact` | `E.contactPage` | The `expert` lead form |
| `/thanks/` | `thanks` | `E.thanksPage` | `noindex`; target of the no-JavaScript form post |
| `/cookies/` | `legal` | `E.legalPage(c, 'cookies')` | `noindex`; this site's own storage notice |
| `/404.html` | `notfound` | `E.notFoundPage` | Served with status 404 |
| `/partner-access/` | `partner-access` | `E.partnerAccessPage` | `noindex`; partner sign-in form posting to `/partner/login` ([08-partner-portal.md](08-partner-portal.md)) |
| `/design-system/` | `design-system` | `E.designSystemPage` | Review builds only; `noindex` |
| `/__review/` | `review` | inline in `build.mjs` | Review builds only: the content status table |

Registered but not built today, because each path is a redirect source: `/case-studies/outcomes/` (folded into `/case-studies/`), `/privacy/` (goes to the Indegene Privacy Policy), `/insights/` and every `/insights/<slug>/` (go to `/case-studies/`).

Other files the build writes to the output folder:

| File | Contents |
|---|---|
| `sitemap.xml` | Every page that is not `noindex`, except `/404.html`, `/design-system/` and `/thanks/`. `<lastmod>` comes from content dates (section 8), never the build date. |
| `robots.txt` | Production: `Disallow: /api/`, `Disallow: /thanks/` and the sitemap URL. Review and preview builds: `Disallow: /`. |
| `_redirects.json`, `_redirects` | The redirect map plus one entry per case `sourceFile`. `_redirects` is Netlify format; it adds an `/api/*` proxy rule only when `BACKEND_URL` is set. |
| `_headers` | Security headers (mirrors [server/security-headers.mjs](../../server/security-headers.mjs)) and immutable caching for fingerprinted assets, for static hosts. |
| `downloads/` | PDFs with `gate: "open"`. Email-gated PDFs go to the private folder (`private/downloads/` beside `dist/`), never into the web root. |

The build also writes `reports/CONTENT-STATUS.md` and `reports/nginx-site.conf` (or into `OMMO_REPORTS_DIR`), and a private `build-info.json` that `/readyz` reports.

### Build-time checks that stop the build

| Check | Exit code |
|---|---|
| Content validation (`loadContent`), a service or offering missing from `SOLUTION_OPTIONS`, a JavaScript syntax error in the bundle | 1 |
| Production build with placeholders or verify flags left (without `--allow-placeholders`) | 2 |
| A broken internal link or `#anchor`, or a bad redirect target (chained, not built, or missing anchor). `OMMO_LINKS_WARN` turns this into a warning. | 3 |
| The new build could not be moved into place | 4 |
| The live site is locked by a publish (`DATA_DIR/publish.lock`) | 5 |

A link to a redirected URL still works but is listed as a warning, so the page owner can update it.

## 3. The template system

Templates are plain JavaScript modules that return HTML strings. There is no framework.

### 3.1 Escaping: `html` and `raw`

[src/lib/html.mjs](../../src/lib/html.mjs) provides an escape-by-default tagged template.

- `` html`…${value}…` `` escapes every interpolated value (`& < > " '`) unless the value is a `SafeHtml`. Arrays are rendered item by item. `null`, `undefined` and `false` render as nothing, so `${cond ? html`…` : ''}` is the normal way to write a condition.
- The result of `html` is itself a `SafeHtml`, so templates nest without double escaping.
- `raw(s)` marks a string as safe. Use it only for markup the code produced itself (icons, fixed attributes), never for content.
- `join(items, sep)`, `attrs(obj)` (an attribute string; `true` gives a bare attribute) and `jsonLd(obj)` (JSON for `<script type="application/ld+json">`, with `<` escaped so content cannot close the tag) complete the API.

```js
import { html } from '../lib/html.mjs';
const card = (s) => html`<a class="card" href="/what-we-do/${s.slug}/">${s.name}</a>`;   // s.name is escaped
```

### 3.2 The layout

`layout(c, assets, page)` in [src/templates/layout.mjs](../../src/templates/layout.mjs) wraps each page object in the full document. A page object is what a page function returns:

| Field | Use |
|---|---|
| `title`, `seoTitle` | `seoTitle` (or `title`) becomes the `<title>` base (section 8) |
| `description`, `seoDescription` | Meta and Open Graph description |
| `body` | The `<main>` content (a `SafeHtml`) |
| `breadcrumbs` | `[{ label, href }]`; also emitted as `BreadcrumbList` JSON-LD |
| `section` | The nav section to mark with `aria-current="true"` |
| `jsonLd` | Extra structured data for the page |
| `ogType` | `article` on case pages (adds `article:*` times) |
| `noindex` | `noindex, nofollow`, no canonical, no Open Graph tags, left out of the sitemap |
| `stickyCta` | `false` hides the sticky "Talk to our team" bar |
| `ctaTopic` | Overrides the topic the contact links preselect (`false` for none) |
| `dates` | Explicit dates (case pages use `caseDates`) |

The layout renders, in order: the head (title, description, robots, canonical, Open Graph, favicon, font preloads, the CSS file, the deferred JS bundle, JSON-LD), the skip link, the consent banner, a review or preview bar when relevant, the header with mega menus, `<main id="main">`, the footer, the mobile drawer (`<dialog id="drawer">`), the download dialog (only on pages with a `data-download-gate` button) and the sticky CTA. The body is passed through `expandAbbreviations()` first (section 8.4).

Navigation comes from content:

- `site.nav.primary` items with `menu: "services"` or `menu: "industries"` open a mega panel built in `menus()`. The other items are plain links.
- The "What we do" panel, the drawer and the footer column all come from `offerings(c)`, which reads the offer groups in `content/offer.json` (only items without `kind`).
- Contact links carry only `?topic=<slug>` in the URL. Where the click came from goes in `data-contact-src`, `data-contact-case`, `data-contact-industry` and `data-contact-role` (`contactLink()` in components, `contactContext()` in layout). `forms.js` keeps these for the tab and fills hidden form fields from them.

### 3.3 Components

[src/templates/components.mjs](../../src/templates/components.mjs) holds the shared pieces:

| Group | Exports |
|---|---|
| Build context | `setMode`, `isReview`, `setPreview`, `isPreview`, `setStaticReview`, `isStaticReview`, `resetIds`, `uid`, `getVerifyFlags` |
| Content status | `ph()` (a placeholder with an owner), `verify(note)` (a verify flag; always recorded for the production gate, shown only in review builds), `term()` (a glossary tooltip) |
| Primitives | `icon`, `button`, `contactLink`, `linkArrow`, `tag`, `stageChip`, `stagesLabel`, `gradLast`, `bandHead`, `breadcrumbs`, `stat`, `alert` |
| Images | `IMAGE_SLOTS` (photograph slots `IMG-02` to `IMG-15`), `renderFrame` |
| Cards and bands | `serviceCard`, `aiServiceCard`, `caseTile`, `insightCard`, `personCard`, `ctaBand`, `faqList`, `proofChip`, `cleanHeadline`, `snapshot`, `programYears` |
| Third parties | `platformList`, `logoWall` (both text only), `trademarkNote`, `TRADEMARK_NOTE` |
| Trust | `certLine`, `trustStrip` |
| Interactive | `workflow` (the tabbed lifecycle), `videoDialog`, `videoCard`, `offerPanels` |

`resetIds()` runs before each page is defined, so generated ids (`uid('vf')` and so on) are stable per page and match the `aria-*` references made in the same pass.

Other template modules:

- [src/templates/forms.mjs](../../src/templates/forms.mjs): `leadForm(type, site, …)` and `downloadDialog(site)` (section 6).
- [src/templates/bp.mjs](../../src/templates/bp.mjs): the "Technical Blueprint" SVG kit. Every drawing is server-rendered SVG with `aria-hidden="true"` and a text equivalent beside it (`figure({ drawing, textEq, … })`).
- [src/templates/drawings.mjs](../../src/templates/drawings.mjs): the drawings built from content (`activation`, `systemContext`, `measurement`, `fieldHandoff`, `mediaFlow`, `aiLayers`, `eventOps`).
- [src/templates/motion.mjs](../../src/templates/motion.mjs): `assembly(c)`, the exploded campaign drawing on `/how-we-work/` (section 5).

### 3.4 Build modes and what they change in the markup

| Mode | Set by | Effect |
|---|---|---|
| Review (default) | `node src/build.mjs` | `noindex` everywhere, a "DRAFT review build" bar, verify flags visible (class `show-flags`), `/__review/` and `/design-system/` built |
| Production | `--production` | Clean markup; fails on any placeholder or flag |
| Production preview | `--production --allow-placeholders` | Production markup, `noindex`, a "PREVIEW, NOT FOR DISTRIBUTION" bar; flags hidden |

## 4. CSS and JavaScript

### 4.1 CSS

All stylesheets in `src/assets/css/` are joined in this order (`cssOrder` in `src/build.mjs`), minified, and written as one fingerprinted file, `/assets/site.<hash>.css`. Later files override earlier ones.

| # | File | Role |
|---|---|---|
| 1 | `tokens.css` | Design tokens on `:root` (colours, type, spacing) and `@font-face` rules, including metric-matched fallback fonts so a font swap does not move text |
| 2 | `base.css` | Reset, base elements, `.prose`, global reduced-motion rule |
| 3 | `layout.css` | Containers, bands, grids. Breakpoints 600, 832, 1024, 1120 (desktop nav) and 1280 |
| 4 | `components.css` | Icons, buttons, cards, dialogs, forms and other components |
| 5 | `pages.css` | Home hero and shared page sections |
| 6 | `pages-services.css` | What we do, offering pages, EventOps, AI |
| 7 | `pages-org.css` | Who we serve, industries, How we work, About |
| 8 | `v3.css` | The "calm" layer, including the How we work scroll-driven drawing |
| 9 | `blueprint.css` | The blueprint drawing notation |
| 10 | `v4-offer.css` | Offer panels |
| 11 | `v4-services.css` | Service, EventOps and AI page patterns |
| 12 | `v4-org.css` | Who we serve, industry, How we work and About patterns |
| 13 | `v4-proof.css` | Case studies and home tweaks |
| 14 | `v4-platform.css` | Header, consent banner, sticky CTA, forms, review bar |
| 15 | `v4-viewport.css` | Short screens (600 to 760 CSS px tall); motion stays on down to 520px |
| 16 | `v4-type.css` | The lighter type scale |

Two build rules matter when you write CSS:

- The font is referenced as `__FONT_OUTFIT__`; the build replaces it with the fingerprinted font URL and stops on any other `__FONT_*__` placeholder. Outfit is the only public-site family (24 Nov 2026).
- The minifier removes the space before `:`, so a descendant selector such as `.a :focus` would become `.a:focus`. The build warns when it sees this; write `.a *:focus` instead.

Styles must be classes in the stylesheet, not inline `style` attributes: the Content Security Policy allows only same-origin styles and scripts (see [10-security.md](10-security.md)).

### 4.2 JavaScript

The files in `src/assets/js/` are joined in this order (`jsOrder`), wrapped in one strict-mode function, checked for syntax errors, and written as `/assets/site.<hash>.js`, loaded with `defer` on every page. Every feature is progressive: the page works and reads fully without JavaScript.

| # | File | Role |
|---|---|---|
| 1 | `core.js` | Helpers `$`, `$$`, `onReady`, a safe `store` wrapper for `localStorage`, and the `window.OMMO` namespace |
| 2 | `analytics.js` | Consent banner, consent-gated event tracking, GPC (section 7) |
| 3 | `nav.js` | Mega menus (disclosure pattern with hover intent), hero jump links, the sticky mobile CTA |
| 4 | `ui.js` | Dialogs and the drawer, tabs, tooltips, the review flag toggle, blueprint draw-on, hero video, offer panels, old-anchor aliases, the How we work drawing helper |
| 5 | `filter.js` | The case library filter on `/case-studies/` (all cards are in the HTML; the URL stays in sync so filtered views can be shared) |
| 6 | `forms.js` | Lead forms, proof of work, the partner sign-in proof of work, the download gate (section 6) |

`explode.js` and the vendor files `gsap.min.js` and `ScrollTrigger.min.js` are still copied with fingerprinted names, but no page loads them: no page sets `motion: true`, and `explode.js` itself says it has not been loaded since the How we work drawing moved to CSS.

## 5. Motion

All motion follows one rule: the markup is the finished state. Motion is added only when the browser and the visitor allow it, and the content is complete without it.

### 5.1 Offer panels

`offerPanels(groups, { prefix })` renders the four offer groups (home page prefix `home`, `/what-we-do/` prefix `wwd`). The markup ships every group open, with plain headings. `ui.js` then picks a mode per viewport and re-picks it on resize or when a media query changes:

| Mode | When | Behaviour |
|---|---|---|
| `scroll` | At least 64em wide, motion allowed, at least 520px tall | The row sits in a sticky frame inside a tall track. Scrolling through the track opens 01, 02, 03, 04 in turn. A title click scrolls to that group's place in the track. |
| `click` | At least 64em wide with reduced motion or a short viewport | Single-open accordion. Titles become buttons with arrow-key navigation. |
| `stack` | Under 64em | Every group open and stacked; titles stay headings. |

Details: a deep link such as `/what-we-do/#wwd-growth` opens that group; a 500 ms guard drops a pointer click on a card right after a panel opens (so a double click cannot navigate by accident); opening a group fires the `offer_panel_open` analytics event. Styles are in `v4-offer.css` and `v4-viewport.css`.

### 5.2 How we work: CSS scroll-driven drawing

The exploded campaign assembly on `/how-we-work/#workflow` (`assembly(c)` in [src/templates/motion.mjs](../../src/templates/motion.mjs)) is animated entirely in CSS with scroll-driven animations (`v3.css`):

- It runs only inside `@supports (animation-timeline: view())` and `@media (min-width: 64em) and (min-height: 520px) and (prefers-reduced-motion: no-preference)`.
- The pinned section gets a `view-timeline` (`--xp`), and each part animates on it with keyframes such as `xp-in`, `xp-rise`, `xp-slide` and `xp-drop`. Part offsets come from `data-dx` and `data-dy` through typed `attr()`.
- A small block at the end of `ui.js` helps where typed `attr()` is not supported (it writes `--dx` and `--dy` once) and writes the header height to `--hdr-h` when it differs from the 69px default (read with a `ResizeObserver`, so it forces no layout). There is no GSAP and no layout read.
- The drawing carries labels only. The nine stages are written out once in the stage list after it, which is the drawing's text equivalent.

### 5.3 Other motion and reduced motion

- Blueprint figures with `data-bp-draw` draw once when they scroll into view (an `IntersectionObserver` in `ui.js`), never under reduced motion.
- The home hero video is decorative and desktop only. It loads after the page and an idle moment, and never under reduced motion, data saver or 2G/3G connections; the poster image stays as the still. A button pauses and plays it.
- `base.css` sets near-zero animation and transition durations and `scroll-behavior: auto` under `prefers-reduced-motion: reduce`, and smooth scrolling only under `no-preference`. Component files add their own reduced-motion overrides (offer panels, blueprint, hero poster and video).

## 6. Forms

### 6.1 One schema for client and server

[src/lib/form-schema.mjs](../../src/lib/form-schema.mjs) is the single source of truth. The build renders the HTML constraints from it, and the server validates against the same rules with `validateSubmission(formType, input)`, so client and server cannot drift apart.

| Form (`FORMS` key) | Fields | Rendered on |
|---|---|---|
| `expert` | `topic` (one select), `fullName`, `email`, `company`, `role`, `message`, `privacy`, `marketing`, hidden context (`industry`, `src`, `caseRef`, `persona`) | `/contact/` |
| `download` | `email`, `company`, hidden `asset`, `privacy`, `marketing` | The download dialog |
| `subscribe` | `email`, `marketing` (required) | `/design-system/` only |
| `rfp`, `security` | Defined in the schema and accepted by the server | Not rendered on any public page today |

Rules: `SOLUTION_OPTIONS` are the eight offerings plus `ai-cortex`; the contact topics add `rfp` and `other`. Retired topic values (`LEGACY_TOPIC_ALIASES`) are mapped to their current offering and the original kept in `data.legacy` (review date `LEGACY_TOPICS_REVIEW_BY`). `expert`, `rfp` and `security` refuse free email domains (`FREE_EMAIL_DOMAINS`). Lengths are checked before any regular expression runs. Every free-text box shows `FREE_TEXT_NOTICE` (no patient information; side effects go to the manufacturer or regulator).

### 6.2 Rendering

`leadForm(type, site)` in [src/templates/forms.mjs](../../src/templates/forms.mjs) renders a `<form method="post" action="/api/leads" novalidate data-lead-form="<type>">` with:

- hidden `formType`, `sourcePage` and `pow` fields, and a honeypot field `website` inside an `aria-hidden` wrapper;
- an error summary (`.form__summary`), a live status region (`role="status"`, `aria-live="polite"`) and a success panel that shows the lead reference;
- the consent checkboxes, whose wording comes from `site.consentText`, and a collection notice with the retention period (`leadRetentionDays()` in [src/lib/privacy-notice.mjs](../../src/lib/privacy-notice.mjs)).  On `/contact/` (`collapseNotice: true`) the notice shows its first sentence plus a closed `<details>` "How we use your details" with the full, unchanged text. Textarea character counters stay hidden until 80% of the limit.

Without JavaScript the form posts natively and the server answers with a 303 to `/thanks/`.

### 6.3 Client behaviour (`forms.js`)

1. Inline validation on blur and change; on submit, an error summary that takes focus and links to each field, and `aria-invalid` on bad fields.
2. "Remember my details" (opt-in, on the download dialog; `/contact/` renders without the box via `leadForm(…, { remember: false })` but still applies a stored profile): name, email and company are kept in `localStorage` for 90 days, so known fields can be hidden next time ("Not you?" clears them). Role and free text are never stored.
3. Contact context from same-site link clicks is kept in `sessionStorage` and fills the hidden fields.
4. The submission is sent as JSON with `fillMs` (time since the form opened) and a proof-of-work token. A 422 with `retry: "pow"` gets one retry with a fresh token; 422 field errors are shown in place; 429 shows "Too many attempts".
5. Analytics events `form_start`, `form_submit`, `form_error` and `form_abandon` (only with consent, section 7).
6. The download gate: a `data-download-gate` button opens the dialog with the consent boxes unticked. On success the link is emailed through the outbox; the page shows no link.

### 6.4 Proof of work

The bot check is self-hosted ([server/bot-check.mjs](../../server/bot-check.mjs)). Layers: the honeypot, the time trap (`fillMs`), proof of work and an optional external provider (off by default).

```mermaid
sequenceDiagram
  participant B as Browser (forms.js)
  participant S as Server
  B->>S: GET /api/pow?for=lead (on first focus)
  S-->>B: { challenge (HMAC-signed, 30 min), difficulty: 16 }
  Note over B: find nonce so SHA-256("challenge:nonce")<br/>starts with 16 zero bits (about 65,000 tries)
  B->>S: POST /api/leads { …fields, fillMs, pow: "challenge:nonce" }
  S-->>B: 200 { ok, reference } or 422 { retry: "pow" }
```

The browser solves the challenge in short slices so the page stays responsive. Each challenge is accepted once. Without JavaScript there is no token: the submission is still accepted, but flagged for review and held to a stricter rate limit. The partner sign-in form gets the same treatment (`for=partner`), and is sent without a token if none is ready within 4 seconds. Lead handling on the server is in [09-http-api-reference.md](09-http-api-reference.md) and [10-security.md](10-security.md).

## 7. Consent and analytics

[src/assets/js/analytics.js](../../src/assets/js/analytics.js):

- **Nothing leaves the browser before consent.** Events are queued in memory until the visitor chooses. On "Accept analytics" the queue is sent; on "Reject" it is dropped.
- The choice is stored in `localStorage` under `ommo-consent` with the banner version (`data-consent-version` on `<body>`, from `site.analytics.consentVersion`) and a time. A changed version, or a choice older than 12 months, shows the banner again. "Cookie settings" in the footer reopens it.
- Events go to `window.dataLayer` and, with consent, to the collector in `data-collector` (`site.analytics.collector`, `/api/events`) with `navigator.sendBeacon`. Only names in the `EVENTS` list are sent, and URLs lose their query string and fragment. No cookies are set and no third-party tag is loaded; the Consent Mode default is "denied" for a future approved tag manager. `?debug=analytics` logs events to the console.
- Declarative tracking: any element with `data-track="<event>"` plus `data-*` parameters sends a click event. Scroll depth (25, 50, 75, 100) and a 75% case read are tracked too.
- **Global Privacy Control.** When `navigator.globalPrivacyControl` is `true`, consent is treated as "denied" whatever was stored, the banner is not shown, nothing is sent, and `<html data-gpc="1">` is set. The server also drops any `/api/events` request with the header `Sec-GPC: 1` (204, nothing recorded).
- The banner is a non-modal region right after the skip link, so keyboard and screen-reader users meet it first. While it shows, its height is reserved at the bottom of the page so focused controls and the last footer links are never hidden behind it.

The server stores accepted events in `DATA_DIR/events.jsonl`, up to a size cap. The privacy side (cookie notice, lawful basis) is in [11-privacy-and-compliance.md](11-privacy-and-compliance.md).

## 8. SEO

### 8.1 Titles and descriptions

From [src/templates/layout.mjs](../../src/templates/layout.mjs):

- `pageTitle(base, suffix)` ends every title with ` | Indegene` (`site.titleSuffix`) exactly once, within 60 characters (`TITLE_MAX`). A suffix the owner already typed is removed first. A longer base is cut at a colon or dash, or at a word boundary with "…", never mid-word. Aim for base titles of 48 characters or fewer (the admin limit, `TITLE_MAX` in [server/case-schema.mjs](../../server/case-schema.mjs)).
- `metaDescription(text)` uses the page's own description. Over 155 characters (`DESCRIPTION_MAX`), it keeps the whole sentences that fit and never cuts a sentence in the middle.
- Over-long titles and descriptions are printed as "SEO notes" during the build; they do not fail it.
- Case pages use `cardTitle` for the title and `seoDescription` for the description, so figures (which may carry verify notes) stay out of search snippets.
- `og:title` is the base title without the suffix. `og:image` is always `site.defaultOgImage` (1200 by 630).

### 8.2 Structured data (JSON-LD)

[src/lib/seo.mjs](../../src/lib/seo.mjs) builds the entity from facts in `site.json` only:

- `organizationLd(site)`: an `Organization` for Indegene with `@id` `https://www.indegene.com/#organization` (so the parent site can reuse the node), `sameAs`, and a `department` for the practice: `@id` `<baseUrl>/#practice`, `name` "Omnichannel Marketing & Media Operations", `alternateName` "OMMO", the square logo (`/assets/img/logo-square.png`, whose width and height are read from the file) and `parentOrganization`.
- The layout adds a `WebSite` (`@id` `<baseUrl>/#website`) and a `BreadcrumbList` when the page has breadcrumbs.
- Page types add their own: `CollectionPage` with an `ItemList` (`/what-we-do/`, `/who-we-serve/`, `/case-studies/`), `Service` (offering pages and EventOps), `FAQPage` (pages with FAQs), `WebPage` (industry pages, `/ai/`), `Article` (case pages, dated by the layout), `AboutPage` and `ContactPage`. All of them point at the practice as provider or publisher.

### 8.3 Dates and the sitemap

`pageDates(page)` maps each page key to the documents that carry its main content (`DOCS_BY_KEY`) and uses their dates (`contentDates()`: the database's `published_at`, or file times without a database). Case pages use their own `addedAt` and `updatedAt` (`caseDates`), so editing one case never re-dates another. The layout sets `page.lastmod`, which the sitemap writes as `<lastmod>`. Pages without a mapping get no `<lastmod>`.

### 8.4 Abbreviation expansion

`expandAbbreviations(markup)` runs over every page body. In running text (`p`, `li`, `dd`) it expands the first use of each abbreviation on the page: HCP and HCPs (healthcare professional, healthcare professionals), NBRx (new-to-brand prescriptions), TRx (total prescriptions), NPI (National Provider Identifier) and LOE (loss of exclusivity). "HCPs" becomes "healthcare professionals (HCPs)", and "an HCP" becomes "a healthcare professional (HCP)". It never expands inside headings, links, buttons, labels, figures, hidden elements or a set of component classes (`SKIP_TAGS`, `SKIP_CLASS`), and it leaves an abbreviation that is already explained. Write copy with the short form; the build adds the expansion.

### 8.5 Redirects

`content/redirects.json` maps old URLs to new ones, and each case `sourceFile` adds one more. The build checks them (section 2). They are served as 301s:

- by the Node server, from `_redirects.json`, re-read within 2 seconds after a build replaces it (`findRedirect`, `redirectLocation` in [server/server.mjs](../../server/server.mjs)). A request without a trailing slash, an encoded form, a `…/index.html` form and an upper-case form all match. The query string is carried over and placed before the target's `#fragment`.
- by static hosts from `_redirects`, and by nginx from the generated config (`src/lib/nginx-conf.mjs`; see [13-deployment-and-operations.md](13-deployment-and-operations.md)).

The server also sends `/path/index.html` to `/path/` and upper-case page URLs to lower case, in one hop.

## 9. Accessibility conventions

The automated bar is no serious or critical axe-core violation on any page at desktop, tablet and mobile sizes (`tests/qa.mjs`). The conventions in the code:

- **Structure.** `<html lang="en-US">`; a skip link to `<main id="main" tabindex="-1">`, and a no-JavaScript skip link to the footer; breadcrumbs as `<nav aria-label="Breadcrumb">` with `aria-current="page"` on the last item.
- **Current page.** `aria-current="page"` on the link to the current page and `aria-current="true"` inside its section; a mega-menu button for the current section adds a visually hidden "(current section)".
- **Menus and dialogs.** Mega menus are disclosure buttons with `aria-expanded` and `aria-controls`, closed by Escape. Dialogs use native `<dialog>`. The mobile drawer opens without a modal reflow, then makes the rest of the page inert, moves focus in, closes on Escape or an outside click, and returns focus to the menu button.
- **Widgets.** Tabs follow the WAI-ARIA pattern (roving `tabindex`, arrow keys). Tooltips show on hover and focus, toggle on tap, stay inside the viewport, and close with Escape (WCAG 1.4.13). Offer panel titles become buttons only in click and scroll modes.
- **Forms.** Every field has a label; errors are written in words, linked from a focused error summary and marked with `aria-invalid`; status messages use a live region; the honeypot is `aria-hidden` and out of the tab order.
- **Images and drawings.** Decorative SVG icons are `aria-hidden` and not focusable. Blueprint drawings are `aria-hidden` SVG with a text equivalent beside them. The hero video is `aria-hidden` with a labelled pause button. The logo's alt text is the full practice name.
- **Links.** A link that opens a new tab says so in visually hidden text; an offer card that leaves the site says "(indegene.com)".
- **Tables** sit in a focusable, labelled scroll region (`.table-wrap`, `tabindex="0"`, `role="region"`).
- **Colour and contrast.** Tokens are chosen for contrast; for example `--line-strong` gives 3.6:1 on white for form borders and other UI boundaries (WCAG 1.4.11). `tools/contrast.mjs` runs axe contrast checks in Chrome.
- **Motion** respects `prefers-reduced-motion` everywhere (section 5).
- **Abbreviations** are expanded on first use (section 8.4).

## 10. Performance

- **Fingerprinting.** CSS and JS bundles (`site.<hash>.css`, `site.<hash>.js`), fonts, hero media, uploaded case images and the vendor motion files get a content hash in the name (the first 10 hex characters of SHA-256). Images in `src/assets/img/` (and `partners/`) are copied twice: under their own name (so the admin, the partner portal and absolute `og:image` URLs keep working) and as `name.<hash>.ext`. `fingerprint()` rewrites site-relative image references in the pages to the hashed copies.
- **Caching.** Fingerprinted files are served with `Cache-Control: public, max-age=31536000, immutable` (the server checks for a 10-hex segment under `/assets/`; `_headers` lists them for static hosts). HTML is `no-cache`, other files one hour. The server sends a weak `ETag` and answers 304s.
- **Fonts.** Outfit is the one public-site family (body, headings and hero since 24 Nov 2026): a self-hosted variable font with `font-display: swap` and a metric-matched fallback. `preloadFonts()` preloads it on every page. The consent bar uses an "Outfit UI" face with `font-display: optional`, so a late font never re-wraps it.
- **Compression.** The build writes `.br` and `.gz` copies of text files of 1 KB or more: Brotli quality 11 for assets, 9 for HTML and other per-build files, gzip level 9. Results are cached by content hash in `OMMO_CACHE_DIR`, else `DATA_DIR/cache/compress` when `DATA_DIR` is set, else `.cache/compress`; entries unused for 30 days are pruned. The server serves `.br`, else `.gz`, when the browser accepts it.
- **Loading.** One CSS file and one deferred script per page; no motion library is loaded; the hero video loads only after the page is idle and only where allowed.
- **Budgets.** The code enforces no numeric size or speed budget. The build prints the CSS, JS and font sizes, and `tools/perf.mjs` measures LCP, page weight and word counts for key pages in Chrome against a server on port 4173. Target numbers are not determined from the code.

## 11. Images and logos

- **Logos** are rendered images, made by [tools/logo-image.mjs](../../tools/logo-image.mjs) with headless Chrome and the Outfit font:
  - `node tools/logo-image.mjs` writes `src/assets/img/logo.webp` (the horizontal lockup, used in the header and by the OG image);
  - `--dark` writes `logo-on-dark.webp` (white word, for the menu drawer);
  - `--square` writes `logo-square.png` (512 by 512, the structured-data logo; Google wants at least 112 by 112).
  The header shows the logo at 172 by 34 (`brandLockup()` in `layout.mjs`); update those attributes if the logo's proportions change. The tool's own comment refers to a `LOGO` constant in `layout.mjs` that no longer exists.
- **Open Graph image.** [tools/og-image.mjs](../../tools/og-image.mjs) renders `src/assets/img/og-default.png` (1200 by 630) from the logo and the home hero style. Run it after `logo-image.mjs`.
- **Photograph slots.** Pages name photographs by slot id (`IMAGE_SLOTS`, `IMG-02` to `IMG-15`, specified in `docs/IMAGE-BRIEF.md` and `docs/IMAGE-SPECS.md`). A slot renders as a labelled placeholder figure and counts as a placeholder for the production gate.
- **Case images** are uploaded in the admin (metadata stripped, at least 320 by 180), stored in `MEDIA_DIR`, and copied into `assets/uploads/` with a hashed name and their real width and height (`imageSize()` in `src/lib/image-size.mjs`). A production build fails if an image is missing or has no alt text.
- **Partner logos** in `src/assets/img/partners/` are copied, but public templates show platform names as text only.

## 12. Brand and terminology rules enforced by `tests/qa.mjs`

`npm test` builds nothing itself: it serves the existing `dist/` on its own port (4174) with its own data folder, crawls every sitemap page in Chrome and Edge, and fails on these copy and brand checks (among many functional ones; see [12-testing-and-ci.md](12-testing-and-ci.md)):

| Check | Rule |
|---|---|
| Banned names (`BANNED`) | None of the old code name, the old practice name, the internal abbreviations OSO and OA, "Tandem", "virtual MSL" or "virtual rep" in visible text |
| Client names (`CLIENT_DENYLIST`) | No client or brand name from the case library in any built HTML, XML, text, JSON, JS or CSS file, or in `_redirects` and `_headers` |
| Old code name in URLs and files | No built file or folder name, and no URL the site emits (links, assets, canonical, sitemap, JSON-LD, CSS `url()`), contains the old code name |
| Parent-site links | At most 3 indegene.com links on a page; only the endorsement (exactly once), the Privacy Policy and the case's own `parentUrl`; at most 2 destinations, or 3 on a case page with a source; one "Source: indegene.com" line at most |
| Terminology (`TERMINOLOGY` in `seo.mjs`) | "whitespace" (not "white space"), "Talk to our team" (not "Talk to the team", "an expert", "a specialist" or "us today"), "healthcare professional" (not "health care professional"), "Trust Center" (not "Trust Centre" or lower case) |
| Header lockup | The logo is the link home with alt text starting "Omnichannel Marketing & Media Operations"; "a practice of Indegene" is plain text beside it; the footer keeps the endorsement |
| Content status | No placeholder, photograph slot, person slot or verify flag on any page |
| Word cap | Each offering page under `/what-we-do/` stays within 850 words of main content |
| Structured data | One Organization with the indegene.com `@id`, the practice department and logo; dated case Articles; valid FAQPage |

`tests/rename-ommo.test.mjs` adds unit checks: the practice entity uses the full name with OMMO as `alternateName`, and no old identifier or old visible name remains in content, templates or assets.
