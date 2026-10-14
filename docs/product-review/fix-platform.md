# Fix log: platform (shell, navigation, forms, consent, server, build, SEO plumbing, security)

Owner: platform / tech lead · 7 Oct 2026 · Build checked with `OCO_OUT=plat node src/build.mjs` (46 pages, review mode), the server on :4184, `node --test tests/unit.test.mjs` (16/16 pass) and a Playwright keyboard script (29/29 checks pass; see "Verification"). I did not build into `dist/`, run `tests/qa.mjs`, touch :4173 or run any git command.

## Changes

### Compliance
| Finding | Change | Files |
|---|---|---|
| 07 P0-1 downloads go to nurture | Downloads now route to `download:<asset>`. A new `record.nurture` flag is true only when the marketing box was ticked. The mock CRM notifies nurture only for opted-in records. The dialog says: "Enter your work email and we will start the download. We will only email you again if you tick the marketing box below." | `server/leads.mjs`, `server/crm-adapter.mjs`, `src/templates/forms.mjs` |
| 07 P1-11 privacy checkbox worded as consent | The label is now an acknowledgement: "I have read the Indegene Privacy Policy, which explains how my details are used to respond to this request." The words "Privacy Policy" in the label are the link, so the label and the link always match. The consent wording version is bumped to `2026-10-v2`. The required-field and version-mismatch messages are reworded to match. | `content/site.json`, `forms.mjs`, `src/lib/form-schema.mjs`, `leads.mjs`, `src/assets/js/forms.js` |
| 07 P1-12 form promise | New fine print: "We use these details to respond to your request and route it to the right team. If you tick the marketing box, we will also send occasional insights. See the Privacy Policy." The marketing sentence appears only on forms that have the box. | `forms.mjs` |
| 07 P1-13 free text | Every textarea now carries this notice, linked through `aria-describedby`: "Please do not include patient information or other health data. To report a side effect or product complaint, contact the product's manufacturer or your local regulator." It gives no URLs. | `form-schema.mjs` (`FREE_TEXT_NOTICE`), `forms.mjs` |
| 07 P1-14 / 05 P1-5 profile in localStorage | Nothing is stored unless the visitor ticks the unticked "Remember my name, email and company on this device for 90 days" box, which is shown only when JavaScript runs. Only name, email and company are stored, never role. Stored details expire after 90 days, and "Not you?" deletes them. The /cookies/ page documents this. | `forms.mjs`, `forms.js`, `pages-evaluate.mjs` |
| 07 P1-15 banner links to the wrong policy | The banner and the footer "Cookie Policy" link now go to the local `/cookies/` page. I rewrote that page to describe what this site actually stores (`oco-consent`, the opt-in `oco-profile`, and `showFlags` in review builds only) and to link to the Indegene Cookie and Privacy policies. It is noindex and not in the sitemap. | `layout.mjs`, `pages-evaluate.mjs` |
| 07 P1-16 accessibility claim | Reworded to "We aim for this website to meet WCAG 2.2 level AA…". | `content/trust.json` |
| 07 P1-17 notes that never reach the gate | The build now scans `content/*.json` for every `verify` key and every `flags` object. Notes that are never rendered through `verify()` are listed on `/__review/` as "(not rendered) content/…" and counted by the production gate. That is 11 notes today: scale, testimonials, ticker, ON24 and one video. Result: `--production` is blocked with 37 placeholders and 53 flags. | `src/build.mjs` |
| 07 P1-18 flags hidden by default | In review builds, flags now show by default: the `html.show-flags` class is rendered on the server, so they appear even before JavaScript runs. The review bar now reads "DRAFT review build. Figures, recognitions and client details are unverified." It sits in the page flow at the top, so it no longer covers content. | `layout.mjs`, `ui.js`, `v4-platform.css` |
| 07 P1-19 preview build drops banners | The `--allow-placeholders` build now shows a "PREVIEW, NOT FOR DISTRIBUTION" bar, and its PDFs carry a "PREVIEW - NOT FOR DISTRIBUTION" banner. Preview builds remain noindex with `Disallow: /`. | `layout.mjs`, `build.mjs` |
| 07 P0-3 logo walls | `logoWall()` (same signature) now renders platform names as plain text with the line "Product and company names are trademarks of their respective owners. Their use does not imply endorsement." New exports `platformList(names)`, `trademarkNote()` and `TRADEMARK_NOTE` let other owners reuse it. | `components.mjs` |
| 07 P0-6 footer recognitions | The hard-coded, shortened analyst line is replaced with a link, "Indegene recognitions and certifications", to indegene.com/about/recognition. Badges in `trustStrip` and on `/trust/` now render `verify(b.verify)` and use `b.citation` as their accessible text. | `layout.mjs`, `components.mjs`, `pages-evaluate.mjs` |
| 07 P1-2 / P2-12 /rfp/ figures | The $ total carries the caption "Total of figures reported by seven programs. Measurement methods differ by program; the figures are not directly comparable." The verify flag is kept. "20 of 20" is labeled "Indegene (parent company)". The compendium PDF carries the same caveat. | `pages-evaluate.mjs`, `build.mjs` |
| 07 P2-1 consent prominence | Reject and Accept are now the same button style. | `layout.mjs` |
| 07 P2-2 consent expiry | Consent is asked again after 12 months. | `analytics.js` |
| 07 P2-7 PII in URLs | The lead `source.page` and `referer` now store the path only. UTM values are still extracted separately. | `leads.mjs` |
| 07 P2-14 contact promise | Now reads "…with examples from published programs." | `pages-evaluate.mjs` |

### Navigation and IA (01 P1-1, 03 P0-3, 02 0.15/0.21/0.22/1.24/1.51/2.46/2.47)
- Only **What we do** and **Who we serve** open mega panels. EventOps, AI & Cortex, How we work and Case studies are plain links with `aria-current`. The six top-level labels are unchanged.
- The "I want to" row now appears once, in What we do, in lowercase: "measure omnichannel ROI", "use agentic workflows". About is linked once (Who we serve → "Also" row). No menu links to `/case-studies/outcomes/`, `/privacy/` or into the retired how-we-work explorer.
- The feature tile is text on a dark gradient (AI & Cortex; Planning an RFP?), so the empty grey box is gone. Industry descriptors are static ("Launches and in-market brands", …). "By role" lists the four buyer roles from `company.json buyerRoles` and links to `/who-we-serve/#role-<id>` (org handoff). Service items use `menuDesc` when present, falling back to `oneLiner`.
- The drawer mirrors the header: two accordions plus plain links and utility links. The drawer brand now reads "a practice of Indegene".
- The footer CTA buttons are removed. The CTA band above already carries them (03 P1-8, org handoff).

### SEO
- **Titles:** `pageTitle()` always ends " \| Indegene" exactly once. It strips an existing suffix and a trailing "at Indegene", and stays within 60 characters by cutting at a colon or dash, otherwise at a word boundary. The build prints a non-blocking note when a base title is over 48 characters. All 46 titles now end correctly, with none over 60 and no duplicates.
- **Descriptions:** pages use `seoDescription` if given, otherwise `description`. Anything over 155 characters is trimmed to whole sentences, never mid-sentence, and the build prints a note. Today no page is over 155.
- `og:title` is now the base title. Added `og:locale`, `og:image:width/height` and `og:image:alt` ("Omnichannel Campaign Operations, a practice of Indegene"). Noindex pages emit no OG tags.
- **JSON-LD:** the Organization is now **Indegene** (`url` www.indegene.com), with the practice as a `department`. It keeps the node id `${baseUrl}/#org`, because Service and Article markup already points there as `provider`/`publisher`. A WebSite node (practice name, `publisher` → org) is emitted unless the page has its own. No logo, sameAs or other unconfirmed data.
- `site.name` is now "Omnichannel Campaign Operations, a practice of Indegene", plus a new `practiceName` field. `locale` is `en-US`.
- **Insights:** any article whose `status` is not "approved"/"published" is rendered noindex and left out of the sitemap. All three are drafts today, so the sitemap has 36 URLs.
- The server 301s `/path/index.html` to `/path/` (06 P1-5).

### Routes
- `/case-studies/outcomes/` → 301 `/case-studies/`. `/privacy/` → 301 to https://www.indegene.com/policies/privacy-policy. Both are in `content/redirects.json`, so `_redirects`, the nginx snippet and the local server all pick them up. The build now skips rendering any path that is a redirect source.
- The link checker reports links to redirected URLs as non-blocking warnings, so the build does not break while page owners update links. There are none today.

### Accessibility
- The mobile menu trigger is now `<button type="button" aria-haspopup="dialog">`. Space opens it and does not scroll. A `<noscript>` "Skip to site links" link is kept as the no-JS fallback.
- The consent banner is now a non-modal region directly after the skip link, so it is tab stop 2. Its title is a `<p>`, not an `h2`, so it never precedes the h1. While it is visible, `scroll-padding-bottom` is set to its height. After a choice, focus returns to "Cookie settings" or moves to `#main`. On phones the banner is compact, with the buttons side by side.
- **Focus not obscured (2.4.11):** a `focusin` guard in `nav.js` scrolls a focused control out from under the banner or the sticky CTA, including controls already on screen, where `scroll-padding` alone did not help. The sticky CTA slides away while a form, the footer or a dialog has focus. `html:has(.jump)` gets `scroll-padding-top: 148px`.
- **Mega menus:** Esc closes a hover-opened menu wherever focus is. A click- or keyboard-opened menu no longer closes on mouseleave. Tabbing out of the owning item closes its panel. Missing panels are guarded. The current section is announced as "(current section)".
- The drawer close selector bug is fixed (`#drawer`; it also closes on any link).
- The 404 page has a visually hidden h2 "Good places to start". Its lede now reads "This page may have moved. Start with one of these."
- `/cookies/` uses links, not raw URLs, and `.prose { overflow-wrap:anywhere }`. Measured `scrollWidth` is 320 at 320 px.
- The error summary is `role="group"`, named by its title. The success panel is named by its heading. Textareas announce their character limit ("Up to 2,000 characters.").
- Stage numerals in the workflow component are `aria-hidden`. Stage kickers show the phase name, not the retired capability (01 P0-1).
- **/rfp/** checklist link text uses page names ("About the practice", "Engagement models (on this page)"). **/trust/** source links name the source ("Source: Indegene recognition page").

### Engineering and security
- **Lead inbox** is off by default: it needs `LOCAL_INBOX=1`, is never available with `NODE_ENV=production` or behind a proxy, and logs a startup warning when on.
- **Client IP:** `TRUST_PROXY=<n>` takes the n-th X-Forwarded-For entry from the right. The client-controlled left-most entry is never trusted.
- **Origin check** on `POST /api/leads` and `/api/events`: a request is refused with 403 when `Sec-Fetch-Site` is cross-site or `Origin` is not on the allow-list (`site.baseUrl`, this server's loopback origins and `ALLOWED_ORIGINS`). Same-origin no-JS posts still work.
- **Operations:** added `GET /healthz` (no PII) and graceful SIGTERM/SIGINT shutdown with a 10 s cap. `uncaughtException` and `unhandledRejection` now log and `exit(1)`. Redirects reload when `_redirects.json` changes. `events.jsonl` is capped (`EVENTS_MAX_MB`, default 50). Unknown `/api/*` returns 404.
- `server.mjs` now exports `createHandler()` plus pure helpers, and only listens when run as main.
- **Build swap:** the old output is renamed aside, the new one is renamed in, then the old one is deleted, with retries on EPERM/EBUSY. The live output is never removed first, and on failure the previous build is restored.
- **Ids:** `resetIds()` runs before each page is generated, because page definitions are now lazy thunks. Ids are stable per page and still generated in the same pass as the aria references that use them.
- The footer year now comes from `site.copyrightYear`, so builds are deterministic.
- **Analytics:** added a Consent Mode v2 default (all denied) and an update on choice. No tags are loaded and nothing leaves the browser. Query strings and fragments are stripped from `referrer`, `url` and `href` on the client. The server now also strips them from `page`. The `nav_click` selector is fixed.
- **Security headers:** `interest-cohort` is replaced with `browsing-topics=()`. `_headers` now marks the hashed GSAP, ScrollTrigger and explode files as immutable. The nginx snippet gains `server_tokens off`, gzip, `error_page 404`, HTML `no-cache`, a `_redirects` deny and commented `/api/` and `/healthz` proxy blocks.
- **Validation:** control characters are stripped from all text fields (05 P2-9, partial). Contact context from `?industry=`, `?src=`, `?case=` and `?role=` is carried in hidden, slug-validated fields (`industry`, `src`, `caseRef`, `persona`). Invalid values are dropped silently (org handoff 1).
- **CSS:** the build warns on descendant pseudo-class selectors that the regex minifier would merge (05 P2-12).
- Brand labels in the form schema are Title Case service names, "EventOps" and "AI and Indegene Cortex". The success copy no longer says "Thank you" twice. `/thanks/` H1 is "Thank you".
- Added `.gitignore` (dist, `.out-*`, private, local-data, node_modules, qa-artifacts, undefined). No `git init`.
- **Dead code** moved to `archive/dead-code/` after confirming nothing imports it: `hero-lens.mjs`, `hero-mark.mjs`, `lib/lens.mjs` and `assets/js/hero-lens.js`. The stray `undefined/` folder held 8 screenshots from a tool run with no output dir, and was moved to `archive/dead-code/undefined-screenshots/`.
- **Copy (02):** /rfp/ H1 "What evaluators need, in one place". Checklist lede updated. Trust lede "support MLR compliance". Security-request lede "Tell us what you need…". Trust privacy section "Privacy, HCP and patient data" plus a patient-data placeholder (02 1.14). Engagement-model evidence is hidden when there is none.
- **Hero video:** untouched. I verified that media copying, the Range response (206) and `media-src` still work, and that the video loads and plays on desktop.

### Tests (`tests/unit.test.mjs`, 7 → 16)
New tests cover:
- download routing and nurture
- source path stripping
- control characters
- the title and description rules
- proxy-hop IP
- the cross-site check
- event sanitising
- prototype-safe parsing
- a server routing test on an ephemeral port: health, 301s (legacy, `/privacy/`, `/index.html`), traversal and dot-file 404s, 405s, inbox off, Origin 403, 200/422/429 on leads

## Verification
Playwright on :4184 (390 and 1440 px). All of these pass:
- banner within the first 4 tab stops, with 0 of 30 stops covered
- focus after a consent choice
- Space opens the drawer, and a link closes it
- only two panels
- the feature tile is filled
- Esc closes a hover-opened menu
- a click-opened menu survives mouseleave
- tab-out closes the panel
- no links to removed pages
- the sticky CTA steps aside for forms
- flags shown by default
- checklist names
- remember-me unticked
- free-text notice linked
- acknowledgement label
- context fields filled
- a same-origin lead submits
- no profile stored without opt-in
- 404 heading order
- /cookies/ fits at 320 px

## Owner decisions
1. **`/cookies/` kept; `/privacy/` redirected.** The local cookies page is the only accurate description of this site's own storage (the parent OneTrust policy does not cover it), so it stays, noindex and out of the sitemap, linked from the banner and footer, and it links to the parent policies. `/privacy/` added nothing beyond the parent policy, so it 301s there. Legal still has to approve the cookies text (the placeholder stays, so the gate blocks).
2. **Logos → text everywhere I own.** Compliance prefers text until alliances confirms partner tiers and logo rights.
3. **JSON-LD org id.** The id stays `${baseUrl}/#org` but now describes Indegene. Replace it with the corporate `@id` once the indegene.com web team sets one (06 N-2).
4. **Footer recognitions** link out rather than restate citations. Full citations need analyst-relations approval.
5. **Consent wording version bumped** to `2026-10-v2`, because the privacy label changed.
6. **The review bar moved into the page flow** (review builds only), so it never covers footer links or focus.

## Deferred, with reasons
- The `site.partners` key was not renamed to `platforms` (07 P0-3). `pages-home`, `pages-services` and `pages-org` read it, so renaming would break other owners mid-flight. Rename it in one coordinated change.
- **Persistent queue for CRM, real bot verifier, Redis/WAF rate limits, CSP for GTM/OneTrust (05 P0-3/P0-4, P1-3, P1-4):** these need an infrastructure decision and credentials. The interfaces are unchanged.
- **Moving `_redirects.json` out of the web root:** it is already blocked by the server and the nginx snippet. Moving it means changing the deploy layout, so I left it.
- **CSV formula neutralising (05 P2-9):** belongs in the real CRM adapter or export.
- **nginx `/index.html` → `/` generic rule:** the Node server does it. The nginx snippet is regenerated only by a `dist/` build, which I was told not to run, so `docs/nginx-snippet.conf` will pick up my generator changes on the next official build.
- **An SVG icon sprite and per-page CSS (05 P2-2):** structural, and not needed for launch.

## Handoffs
- **tests/qa.mjs (unassigned):**
  - Set `LOCAL_INBOX: '1'` in the spawned server env (line ~31). The inbox is now off by default.
  - Update the expected consent version on line ~198 to `2026-10-v2`.
  - The banner `h2` is now `p.consent__title`.
  - `.menu-btn` is a button.
  - Downloads route to `download:<asset>`.
- **README (unassigned):** document `LOCAL_INBOX=1`, `TRUST_PROXY=<n>`, `ALLOWED_ORIGINS`, `EVENTS_MAX_MB` and `/healthz`.
- **Proof (pages-home.mjs):**
  - Home emits its own WebSite JSON-LD. Drop it, or add `publisher: { '@id': `${c.site.baseUrl}/#org` }`; layout then skips its own.
  - Keeping " | Indegene" in the home title is fine; it is stripped and re-added once.
- **Services (pages-services.mjs, services.json):**
  - Partner logos are already gone from your templates. Wherever platform names appear, `platformList(names)` and `trademarkNote()` from components.mjs give the standard trademark line (07 P0-3).
  - Add a short `menuDesc` (about 60 characters) per service for the mega menu (03 P2-9).
- **Org (pages-org.mjs):** `/how-we-work/#platforms` no longer calls `logoWall`. Its own platform list already carries an attribution line, so no action is needed. If you reuse the wall, it is now text-only.
- **Visual system:**
  - `.tip` overflow on phones (proof handoff 13): the JS clamp exists, but a CSS fallback is advisable.
  - `components.css:501-504` consent overrides are still in the cascade. My file only adds to them.
  - `base.css` could take `.prose { overflow-wrap:anywhere }` permanently; it currently lives in `v4-platform.css`.
- **tools/og-image.mjs (unassigned):** the OG image itself still says "Omnichannel programmes…" (UK spelling, no Indegene name). Regenerate it with en-US copy and the Indegene name (06 P1-2).
- **Corporate/legal:**
  - approve the /cookies/ text and the acknowledgement wording
  - confirm the organization `@id`, `sameAs` and PNG logo
  - confirm the Twitter handle
  - confirm the legal entity name for the copyright line
  - confirm the production hostname (06 P0-1)
