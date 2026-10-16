# Squad C log: content, SEO, GTM and public accessibility (final round, 15 Oct 2026)

Reports worked from: docs/reaudit-2026-10/04-seo.md, 08-product-gtm.md, 02-accessibility.md (public part).
Nothing committed. The live server on :4173, site/ and local-data/ were not touched. Test build: `.out-squadc`
(throwaway DATA_DIR in the scratchpad), deleted at the end.

## 1. Accessibility statement (/trust/#accessibility) — done

- `content/trust.json` → `accessibility`: intro now says it is the accessibility statement. Facts added:
  - conformance status: "partially conformant with WCAG 2.2 level AA", which means some parts do not yet fully meet it;
  - assessment: 15 Oct 2026, internal review, with the method (automated checks on every page, plus manual keyboard, focus, contrast, zoom/reflow and reduced-motion checks);
  - contact route: the contact form, topic "Something else" (the old text said "Other", which is not a topic label). "We will reply to you", with **no response time**: the site states none (the 30 minutes on /contact/ is the length of the call, not a reply time).
- New `knownIssues` list (rendered as "Known issues" under the facts, `trustPage` in pages-evaluate.mjs), taken from the re-audit only:
  1. partner portal signs out after 30 minutes without activity with no warning (02 §1, 2.2.1 Partial, R3);
  2. /trust/ hero at narrow width with increased text spacing: the edge of the "Ask a security or compliance question" button is clipped, text still readable (02 R4);
  3. no screen-reader test yet (02 limits and R5).
  The `/rfp/` ARIA item (02 R2) is fixed below, so it is not listed.
- Footer: "Accessibility" link to `/trust/#accessibility` in the legal row (layout.mjs `footer`).
- **If Squad A/B fix R3 or R4**, remove that line from `trust.accessibility.knownIssues` (seed and DB).

## 2. /rfp/ team block — done
`pages-evaluate.mjs`: `<div class="rfp-team" role="group" aria-labelledby="rfp-team-h">` (was a div with aria-labelledby and no role).

## 3. Logo data — done
- New `src/assets/img/logo-square.png`, **512×512** (the mark above the OMMO wordmark, white ground), generated with `node tools/logo-image.mjs --square`. The tool's default mode still writes `logo.webp` (440×106) unchanged; it was not re-run.
- `organizationLd` (seo.mjs) uses the square logo (`site.logoSquare` if set) and **reads width and height from the file** (`imageSize`), so the JSON-LD always matches the real image. Built output: `{"url":".../assets/img/logo-square.png","width":512,"height":512}`.
- Indegene node: still no `logo`. No official Indegene asset is in the repo.

## 4. Case dates — done
- **Per-case model** (`server/case-schema.mjs`): each case has `addedAt` (entered the library) and `updatedAt` (last content change). `parseCaseForm` now ends with `stampCaseDates(existing, out)`. A new case gets both stamps. An edit that changes content stamps `updatedAt` on **that case only**. A save that changes nothing, or only the status, keeps the stored dates, so the admin's "no changes" path still sees an empty diff. Neither key is an editable field or shown on the page.
- **seo.mjs**: new `caseDates(k)`. Case pages pass `page.dates`, and `pageDates()` uses it for the Article `datePublished`/`dateModified`, `article:*` meta and sitemap `<lastmod>`. A date-only value stays a date (no invented time of day). The doc-level fallback for `case` no longer includes `industries`. The DB is read only if a case lacks its own dates.
- **Visible "Published" line removed** from the case snapshot (`components.mjs` `snapshot`). No honest per-case publication date exists for all 19. The parent-audit dates are a generic "12 May 2022" share date on most source pages and conflict on others (urology: 24 Apr 2024 vs datePublished 2024-09-05). Only 2 cases have a clear date (respiratory NPP 21 May 2026, mid-year vendor transition 24 May 2023).
- **Periods:** unchanged and checked. The 11 "Not stated" periods have no period in `content/_source/case-studies.raw.json`, and the stated ones match it ("one year" → "1 year" for metastatic breast cancer). "Program years" still appears only where the period names a year.
- Seed values (`content/case-studies.json`, all 19): `addedAt: "2026-10-12T08:12:35Z"` (the admin `content.import`, as measured by re-audit 04). For `updatedAt`:
  - `"2026-10-14T13:08:35Z"` (the sprint 4 `content.sync` publish) for the **12** cases whose JSON differs between git 5eef2ea and bf431c0;
  - `"2026-10-13"` (the dedup-sprint sync, which changed every case record, so the day is known but not the exact time) for the other **7**.
  - Note: the sprint 4 log says "16 of 19" cases were edited, but git shows 12 changed in the synced document.
- **Handoffs:**
  - `server/admin-media.mjs` (case image upload/remove) writes the case without `parseCaseForm`, so an image change does not stamp `updatedAt`. Call `stampCaseDates(k, next)` (exported from case-schema.mjs) before `saveDraft` there.
  - Integrator: to replace the `2026-10-13` day with the exact time, check `audit_log` rows 21–28 in the live DB for any `case-studies` write between the dedup sync and sprint 4.

## 5. RFP path — done
- `src/lib/form-schema.mjs`: new contact topic `['rfp', 'RFP or vendor evaluation']` (before "Something else"). `validateSubmission` accepts it (unit-tested).
- `server/leads.mjs` `PRACTICE_GROUPS`: `rfp: 'general'` (one line; the routing test requires every topic to have a queue). Route = `practice:rfp`, owner = the general queue.
- `/rfp/` hero CTA and the /rfp/ sticky and drawer CTAs → `/contact/?topic=rfp` (preselects it). The procurement role card (`content/company.json` → `buyerRoles[procurement].cta.href`) → `/contact/?topic=rfp`. /contact/ "Other enquiries" now says choose "RFP or vendor evaluation".

## 6. Trust page ratings band — found and restored
- **Why it was missing:** in commit bf431c0 the `ratingsBlock(...)` call was placed in `rfpPage` (pages-evaluate.mjs:78), not in `trustPage`. The sprint 4 log's "on /trust/ and /about/" was wrong. It was on /rfp/ and /about/, which is what re-audit 08 found. It was never removed; it was never there.
- **Restored on /trust/:** the three ratings come from `credentials.ratings`, which are already present and verified against docs/parent-audit/01-parent-facts.md §E1 (indegene.com/about/recognition): Everest Life Sciences Sales and Marketing Operations PEAK Matrix 2023 Leader, Cybervadis Platinum 2025, EcoVadis Silver 2025. It is rendered after the certification badges, with source line "Source: Indegene's recognition page." and no link, so the indegene.com link count and the one-"Source: indegene.com"-per-page QA rule are unchanged.

## 7. SEO — done
- **Contact URLs without tracking parameters:** new `contactLink(q)` in components.mjs. The URL carries at most `?topic=<slug>` (a functional preselect). `src`, `case`, `industry` and `role` go in `data-contact-*` attributes. Sticky and drawer CTAs (`layout.mjs` `contactContext`/`contactHref`), offering pages, EventOps, AI, What we do, Who we serve, industry pages, About, case hero, compendium fallback, Trust, RFP and 404 all use it. Built site: **13 distinct contact URLs** (was 93): `/contact/` plus 12 `?topic=` values.
  - **Handoff to the JS owner (src/assets/js/forms.js, Squad B1):** the lead's hidden `src`/`caseRef`/`industry`/`persona` fields are still filled from the query string only, so they stay empty for new clicks until this lands. Analytics click attribution (`data-cta`) is unaffected. Suggested change:
    - in a delegated click handler on `a[href^="/contact/"]`, store `{src, case, industry, role}` from `data-contact-*` in `sessionStorage('ommo-contact-ctx')`;
    - in forms.js, after the `data-from-query` loop, fill any still-empty hidden field from that object, using the same `/^[a-z0-9-]{1,80}$/` check;
    - old `?src=` links keep working as they do now.
  - **Handoff to Squad A (How we work markup, pages-org.mjs ~266 and ~311):** those two CTAs use `contactHref({ src })`, which now returns `/contact/` with no src. To keep the attribution, change `href: contactHref({ src: 'how-we-work-hero' })` to `...contactLink({ src: 'how-we-work-hero' })`, and the same for `how-we-work-cta`.
- **H1s:** new optional `h1` field on offerings (template `${s.h1 || s.name}`). Campaign Operations → "Campaign build, QA and release operations". AI Search Optimization → "AI search monitoring and operations". Both match each page's title and intro; the breadcrumb, menu and name stay the same.

## 8. Cookie banner copy — done (copy only)
- `layout.mjs` `consentBanner`: title "Analytics cookies" → **"Site usage measurement"**. The text now says what really happens, checked against analytics.js, core.js and the server:
  - "Only if you accept, page views, clicks, scroll depth and form use are sent to this website's own server.
  - No cookies are set for this and nothing goes to third parties.
  - Your choice is kept in your browser's storage."
  - The link text is now "How this site uses cookies and browser storage". The buttons are unchanged.
  - No public-site cookie is set: the only cookies are partner (`ommo_plogin`, `ommo_partner`) and admin (`ommo_*`), all outside analytics.
- `content/site.json` `analytics.consentVersion` `2026-10-v1` → `2026-10-v2`. The Cookie Policy promises "We ask again … when the wording changes", so the visitor is asked again. The consent JS is not touched. **Squad B1:** confirm the re-prompt is intended. If not, revert this one value.

## 9. Download gate success text (extra task from Squad B1) — done
`src/lib/form-schema.mjs` `FORMS.download.success`: "Your download is ready." → "We have sent a link to the document to the email address you entered." The text promises no arrival time. The string exists only in form-schema.mjs, not in content/, so there is no DB change. `forms.js` (the `.download-ready` block, owned by B1) is not touched.

## Files changed
| File | Change |
|---|---|
| src/lib/seo.mjs | `caseDates`, `normDate`, `page.dates` in `pageDates`, `case` fallback without industries; square logo with dimensions read from the file |
| src/lib/form-schema.mjs | `rfp` topic |
| server/case-schema.mjs | `stampCaseDates`, `caseContentChanged`, `DATE_KEYS`; `parseCaseForm` stamps dates |
| server/leads.mjs | `rfp: 'general'` in PRACTICE_GROUPS (one line) |
| src/templates/components.mjs | `contactLink`, `CONTACT_CONTEXT`; snapshot without "Published" |
| src/templates/layout.mjs | `contactContext`, `contactHref` (topic only) and data attributes on sticky and drawer CTAs; /rfp/ topic; footer Accessibility link; banner copy |
| src/templates/pages-evaluate.mjs | RFP CTA `?topic=rfp`; Trust ratings band and known issues; `.rfp-team` role=group; contact copy; Trust and 404 CTAs |
| src/templates/pages-proof.mjs | per-case dates; case hero and compendium links via `contactLink` |
| src/templates/pages-services.mjs | `contactLink` CTAs; `s.h1` |
| src/templates/pages-org.mjs | `contactLink` CTAs (Who we serve, industries, About; not How we work) |
| tools/logo-image.mjs | `--square` mode |
| src/assets/img/logo-square.png | new, 512×512 |
| content/case-studies.json, trust.json, services.json, company.json, site.json | see DB content changes |
| tests/unit.test.mjs | contactHref expectations (topic only), `rfp` in the topic list |
| tests/qa.mjs | /rfp/ CTA checks: `?topic=rfp` plus `data-contact-src="rfp"`; the topic preselect check uses `rfp` |
| tests/squad-c.test.mjs | new: per-case dates, rfp topic, contactLink, logo size |

## DB content changes (apply through the admin or a migration)
| Doc key | Field | Change |
|---|---|---|
| case-studies | every case: `addedAt` | add `"2026-10-12T08:12:35Z"` |
| case-studies | `updatedAt`, 12 cases (cardiovascular-digital-first-transition, urology-whitespace-primary-care, pediatric-rare-disease-awareness, metastatic-breast-cancer-reactivation, restless-legs-syndrome-mature-brand, ppi-mature-brand-revitalization, eu-channel-mix-optimization, oncology-co-commercialized-launch, mid-year-vendor-transition, launch-ready-marketing-operations, integrated-hcp-event-framework, white-space-npp-mature-respiratory) | add `"2026-10-14T13:08:35Z"` |
| case-studies | `updatedAt`, 7 cases (type-2-diabetes-nbrx-whitespace, multiple-sclerosis-launch-whitespace, pain-relief-portfolio-market-share, campaign-operations-hub-european-markets, segment-led-hcp-journeys, npi-level-media-eye-care-launch, hcp-consents-paid-social) | add `"2026-10-13"` |
| trust | `sections[id=accessibility].intro` | "Our accessibility statement for this website: the standard we aim for, where we are today and how to report a problem." |
| trust | `sections[id=accessibility].facts` | replace with the 5 facts in content/trust.json (adds conformance status and assessment date and method; contact topic "Something else"; "We will reply to you") |
| trust | `sections[id=accessibility].knownIssuesTitle`, `.knownIssues` | add: "Known issues" and the 3 items in content/trust.json |
| services | `[slug=campaign-operations].h1` | add "Campaign build, QA and release operations" |
| services | `[slug=ai-search-optimization].h1` | add "AI search monitoring and operations" |
| company | `buyerRoles[id=procurement].cta.href` | `/contact/?topic=other&src=procurement` → `/contact/?topic=rfp` |
| site | `analytics.consentVersion` | `2026-10-v1` → `2026-10-v2` |

Copy all of these from the seed: the seed values are exactly the values above. Until the case dates are in the DB, case pages fall back to the document-level dates, which is the old behaviour (all 19 the same).

## Verification
- `node --check` on every edited .mjs: pass.
- `DATA_DIR=<throwaway> node --test tests/*.test.mjs`: 117 tests.
  - unit.test.mjs passes 39/39, and squad-c.test.mjs passes 5/5.
  - One failure, "admin two-step verification", is in security-sprint2.test.mjs. It passes when run alone, and it sits in files other squads are editing (admin-mfa.mjs, the new qr.mjs). Not caused by this squad.
- `OMMO_OUT=squadc CONTENT_SOURCE=files node src/build.mjs --production`: exit 0, 45 pages, 0 placeholders, 0 verification flags.
- Checked in the built HTML (scratch script):
  - 0 "Published" lines;
  - each case's Article dates and sitemap lastmod come from its own dates (12 cases on 2026-10-14, 7 on 2026-10-13);
  - logo 512×512 matches the file;
  - 13 contact URLs;
  - /trust/ has the ratings band and Known issues;
  - footer link present;
  - `.rfp-team` has role=group;
  - the /rfp/ CTA is `/contact/?topic=rfp` with `data-contact-src="rfp"`;
  - both new H1s render;
  - the banner copy is correct;
  - the rfp topic is on /contact/.
- QA: see below.

## QA (tests/qa.mjs on .out-squadc, port 4293)
QA runs on a **review** build (`OMMO_OUT=squadc-review`, as scripts/ci.mjs does). The production build fails on `/design-system/` (not built in production) and on `/__review/`.

Final run: **145/150 pass.** The 5 failures are outside this squad's files:
- **4 × "Offer panels … pinned below the header"** at 1440 and 1024 on `/` and `/what-we-do/` (mode scroll, opens 0–3, `pinned false`). These are Squad A's offer-panel markup, CSS and JS.
- **1 × CSP `require-trusted-types-for` violation** on `/contact/?topic=measurement-analytics`. Trusted Types comes from the security headers (server/security-headers.mjs, modified by another squad) and a forms.js sink. Squad C did not touch either.

Squad C's own changes needed these QA checks updated:
- footer legal row now includes `/trust/#accessibility`;
- QA D3: the topic is in the URL and src is in `data-contact-src`;
- /rfp/ CTA `?topic=rfp` and its preselect.

All three pass. The download-text change (§9) was made after this QA run. It is text only and the unit tests were re-run after it: `node --test tests/*.test.mjs` gives **125 pass, 0 fail** (126 tests, 1 POSIX-only skip).

## Left / not done
- JS attribution handoff (forms.js) and the two How we work CTAs (Squad A), above.
- admin-media `stampCaseDates` handoff, above.
- Exact time for the 7 cases dated `2026-10-13` (needs the live audit_log).
- Re-audit 08 items outside this brief were not done: Veeva in the home strip, gain-share differentiator, entry offer, thought leadership, and the 3 missing parent cases.
