# 05. Content model and data

What this covers: every content document the site is built from, where the build reads it from, what the admin may change in it, and the full SQLite schema behind the admin, the lead inbox and the partner portal. It ends with recipes for adding a content field, a case study and a page. The admin screens are covered in [07-admin-cms.md](07-admin-cms.md), and the HTTP routes in [09-http-api-reference.md](09-http-api-reference.md).

## 1. The big picture

A *content document* is one JSON value (an object or an array) with a short key such as `site` or `case-studies`. There are 15 of them. Each one exists in two places:

- `content/<key>.json` in the repository. This is the **seed**. It is used to fill an empty database on first run, and by builds that have no database.
- the `content_docs` table in `DATA_DIR/ommo.db`. After the first run, this is the **source of truth**. Each row holds a `draft_json` (what editors are working on) and a `published_json` (what is live).

```mermaid
flowchart LR
  seed["content/*.json<br/>(seed)"] -- "first run only<br/>importContent()" --> db[("DATA_DIR/ommo.db<br/>content_docs")]
  admin["Admin editors<br/>/admin/content, /admin/cases"] -- "saveDraft()" --> db
  db -- "publish: exportDocs(draft)<br/>to a temp CONTENT_DIR" --> build["src/build.mjs"]
  db -- "hand-run build: published_json<br/>(resolveContentSource)" --> build
  seed -- "CONTENT_SOURCE=files<br/>or no database yet" --> build
  build --> site["dist/ (static site)"]
```

`src/lib/content.mjs` (`loadContent`) reads the 15 documents, checks every cross-reference (`validate`), and adds derived lookups (`derive`). A broken reference fails the build with a list of problems, for example `case foo: unknown service bar`.

Derived data that templates use (from `derive()` in [src/lib/content.mjs](../../src/lib/content.mjs)):

| Name | What it is |
|---|---|
| `serviceMap`, `stageMap`, `capabilityMap`, `caseMap`, `industryMap` | Lookups by `slug` (or `id` for lifecycle stages) |
| `phases`, `phaseOfStage(n)` | Lifecycle phases, and the phase that holds stage number `n` |
| `casesForService(slug)`, `casesForIndustry(i)` | Case studies for an offering or an industry |
| `totals` | `incrementalUsdM`, `incrementalPrograms`, `savingsUsdM` (a saving shared by cases with the same `savingsGroup` counts once), `caseCount`, `therapyAreas` |

Fixed vocabularies, also in `content.mjs`: `STAGES` (`Launch`, `Growth`, `In-market`, `Mature`, `Pre-LOE`) and `INDUSTRY_LABELS` (`pharma`, `biotech`, `medtech-diagnostics`, `animal-health`).

## 2. Content documents

Conventions that apply to every document:

- Keys that start with `_` (for example `_note`) are comments for people. Templates ignore them.
- `verify` (a string) or `flags` (an object of `field: note`) marks a figure or claim that still needs sign-off. Review builds show it; a production build fails while any remain (see `collectNotes` in [src/build.mjs](../../src/build.mjs)).
- `placeholder` and `owner` mark content that does not exist yet. These also block a production build.
- `source` fields hold the public page a figure comes from (usually on indegene.com).

The page column below comes from the template functions that read each document (`src/templates/*.mjs`). `site` is read on every page, because the header, footer, drawer and structured data use it.

| Key | Shape | Purpose | Used by (pages) |
|---|---|---|---|
| `site` | object | Site identity, navigation, analytics and consent settings, policy links, featured cases | Every page (layout), plus `/contact/`, `/cookies/`, `/case-studies/`, case pages, offering pages |
| `services` | array (8) | One offering page each | `/what-we-do/<slug>/`, `/what-we-do/`, menus, `/about/`, `/rfp/`, case and industry pages |
| `offer` | object | The four offer groups and their cards | `/`, `/what-we-do/`, mega menu, drawer, footer, `/404.html`, case filter order |
| `eventops` | object | The EventOps page | `/eventops/` |
| `ai` | object | The AI & Cortex page | `/ai/` |
| `lifecycle` | object | The nine program stages and three phases | `/how-we-work/`, `/about/`, industry pages, stage strips on offering pages, drawings |
| `case-studies` | array (19) | The case library | `/case-studies/`, `/case-studies/<slug>/`, proof blocks on `/`, offering, EventOps, AI and industry pages, `/rfp/` totals, the compendium PDF |
| `industries` | array (4) | One page per industry | `/who-we-serve/`, `/who-we-serve/<slug>/`, menus, footer, case pages |
| `company` | object | About text, team roles, footprint, buyer roles | `/about/`, `/how-we-work/` (team), `/who-we-serve/` and industry pages, "By role" menu column |
| `credentials` | object | Endorsement, statistics, recognitions, ratings, "why us" points | `/`, `/how-we-work/`, `/about/`, `/rfp/`, `/trust/` |
| `trust` | object | Trust Center sections | `/trust/` |
| `resources` | object | Downloads, video scripts, engagement models, evaluator checklist | `/rfp/`, `/how-we-work/`, `/case-studies/`, the PDF downloads |
| `insights` | array (3) | Articles | `/insights/` and `/insights/<slug>/`, but every one of these URLs is currently a redirect, so none is rendered |
| `capabilities` | array (6) | Capability areas | Loaded and validated only. No template reads it. |
| `redirects` | object | Old URL to new URL | The build (`_redirects`, `_redirects.json`, nginx config) and the server |

### 2.1 `site`

```json
{
  "name": "Omnichannel Marketing & Media Operations, a practice of Indegene",
  "brand": "OMMO",
  "practiceName": "Omnichannel Marketing & Media Operations",
  "titleSuffix": "Indegene",
  "baseUrl": "https://ommo.indegene.com",
  "parentSite": "https://www.indegene.com",
  "defaultOgImage": "/assets/img/og-default.png",
  "scale": [{ "value": "80+", "label": "markets operational (Indegene)", "source": "https://www.indegene.com/about/our-story" }],
  "nav": {
    "primary": [{ "label": "What we do", "href": "/what-we-do/", "menu": "services" }, "…"],
    "utility": [{ "label": "Planning an RFP?", "href": "/rfp/" }, "…"],
    "cta": { "label": "Talk to our team", "href": "/contact/" }
  },
  "analytics": { "gtmId": null, "consentVersion": "2026-10-v2", "collector": "/api/events" },
  "consentText": { "version": "2026-10-v2", "privacy": "I have read the Indegene Privacy Policy, …", "marketing": "…" },
  "featuredCases": { "home": ["cardiovascular-digital-first-transition", "…"], "menu": ["…"] },
  "policies": { "privacy": "https://www.indegene.com/policies/privacy-policy", "cookies": "…", "all": "…", "accessibility": "…" },
  "sameAs": ["https://www.linkedin.com/company/indegene", "…"]
}
```

Other keys: `descriptor`, `positioning`, `positioningLong`, `logo`, `ogImageAlt`, `locale`, `testimonials` (empty), `partners` (platform names and logo files), `contacts.privacy`, `copyright`, `copyrightYear`.

Two version strings matter. `analytics.consentVersion` is the cookie banner's version (stored in the browser). `consentText.version` is the version of the form consent wording, recorded with each lead. A nav item with `menu` opens a mega panel built in `menus()` in [src/templates/layout.mjs](../../src/templates/layout.mjs).

### 2.2 `services`

One entry per offering. Trimmed first entry:

```json
{
  "slug": "campaign-operations",
  "name": "Campaign Operations",
  "short": "Campaign Ops",
  "icon": "release",
  "menuDesc": "Build, QA and release across channels",
  "h1": "Campaign build, QA and release operations",
  "seo": { "title": "HCP campaign build, QA and release operations", "description": "…" },
  "oneLiner": "…", "problemLine": "…", "intro": "…",
  "stages": ["content", "…"],
  "stageLine": "Content adaptation & review routing → Build, QA & release",
  "problem": [{ "title": "Briefs arrive incomplete", "text": "…", "change": "…" }],
  "how": { "title": "…", "lede": "…", "drawing": "activation", "ai": ["…"] },
  "runBy": "…",
  "tools": ["Salesforce", "…"],
  "contentReview": { "id": "content-review", "eyebrow": "…", "title": "…", "text": "…", "items": ["…"] },
  "whatWeDo": [{ "title": "Intake and brief qualification", "text": "…" }],
  "proof": { "featured": "mid-year-vendor-transition", "figures": ["65%", "…"], "line": "…", "also": [{ "slug": "…", "value": "…" }], "insights": ["…"] },
  "faq": [{ "q": "Can we use only this service?", "a": "Yes. Bring us in at {stages} …" }],
  "cta": { "title": "…", "text": "…" },
  "related": ["event-operations", "…"],
  "metricLabel": "Campaign delivery",
  "facts": [],
  "imageId": "IMG-04"
}
```

Rules worth knowing:

- An entry with an `href` (for example `event-operations`, `"href": "/eventops/"`) gets no `/what-we-do/<slug>/` page. Its page lives elsewhere.
- `stages` must name lifecycle stage ids. `{stages}` in an FAQ answer becomes the stage names.
- `proof.figures` and `proof.also[].value` pick headline figures from a case **by value**. The admin refuses a publish when that value no longer exists on the case (`figureRefProblems` in [server/case-schema.mjs](../../server/case-schema.mjs)).
- `imageId` names a photograph slot (`IMAGE_SLOTS` in [src/templates/components.mjs](../../src/templates/components.mjs)).
- Every slug must also be a form topic in `SOLUTION_OPTIONS` ([src/lib/form-schema.mjs](../../src/lib/form-schema.mjs)), or the build stops.

### 2.3 `offer`

The four groups that drive the home page panels, `/what-we-do/`, the mega menu, the drawer and the footer.

```json
{
  "_note": "What we offer: shared by the homepage, /what-we-do/ and the mega menu. …",
  "heading": "What we offer",
  "groups": [{
    "id": "operations",
    "name": "Campaign & Event Operations",
    "short": "Campaign & Event Operations",
    "intro": "Every campaign and every event, built, checked, released and followed up the same way.",
    "items": [
      { "slug": "campaign-operations", "href": "/what-we-do/campaign-operations/", "eyebrow": "Campaign Operations", "title": "Every release built and checked", "menuDesc": "Build, QA and release across channels" },
      { "kind": "proof", "slug": "mid-year-vendor-transition", "href": "/case-studies/mid-year-vendor-transition/", "eyebrow": "Case study · Vendor switch", "title": "Mid-year switch, 65% better lead intake quality" },
      { "kind": "context", "slug": "content-team", "href": "…" }
    ]
  }, "…"]
}
```

An item without `kind` is an offering and becomes a menu link. Items with `kind: "proof"` or `kind: "context"` are cards only. Every offering item must be a form topic in `SOLUTION_OPTIONS`.

### 2.4 `case-studies`

The largest document (19 cases). Trimmed first case:

```json
{
  "slug": "cardiovascular-digital-first-transition",
  "sourceFile": "case-study-data-driven-omnichannel-strategies-boost-brand-pe….html",
  "title": "Cardiovascular brand moves to digital-first and grows TRx 9%",
  "cardTitle": "Cardiovascular brand moves to digital-first",
  "summary": "…",
  "seoDescription": "…",
  "client": "Global biopharma company",
  "industry": "pharma",
  "therapyArea": "Cardiovascular",
  "stage": "Growth",
  "region": null,
  "solutions": ["reach-whitespace-hcps", "…"],
  "capabilities": ["data-and-ip", "…"],
  "channels": ["Email", "…"],
  "headline": [{ "value": "35%", "label": "larger prescribing base" }, "…"],
  "context": "…",
  "challenge": ["…"], "approach": ["…"], "results": ["…"], "ip": ["Digital Rep Equivalence", "…"],
  "usdIncremental": null, "usdSavings": 100, "savingsGroup": "cv-digital-first-saving",
  "period": "Not stated",
  "method": "Year-on-year TRx comparison",
  "services": ["omnichannel-strategy-orchestration", "…"],
  "flags": {},
  "parentUrl": "https://www.indegene.com/insights/case-studies/…",
  "addedAt": "2026-10-12T08:12:35Z",
  "updatedAt": "2026-10-14T13:08:35Z"
}
```

- `client` is a descriptor, never a client name.
- `sourceFile` is the case's old file name on the previous site. The build adds a 301 from `/<sourceFile>` to the case page.
- `parentUrl` is the matching case on indegene.com. The case page links it once as its source.
- Optional keys not shown: `delivered` (list), `engagementModel`, `sourceRef` (internal, not shown), `visual` (a placeholder brief), `image` (`{ "media": "<24 hex id>", "alt": "…" }`, an admin upload) and `adminStatus`.
- `adminStatus` (`published`, `unpublished` or `archived`) exists only in the database. Hidden cases and the key itself are removed before any build (`publicCases`).

### 2.5 `industries`

```json
{
  "slug": "pharmaceuticals",
  "name": "Pharmaceuticals",
  "h1": "Omnichannel marketing and media operations for pharmaceutical brands",
  "teamLabel": "pharma",
  "menuDesc": "Launches and in-market brands",
  "industryKey": "pharma",
  "seo": { "title": "Marketing and media operations for pharma", "description": "…" },
  "intro": "…",
  "pressures": [{ "title": "Field reprioritization", "text": "…" }],
  "start": [{ "service": "omnichannel-strategy-orchestration", "whyHere": "…" }],
  "roles": [{ "name": "Sales and commercial leaders", "text": "…" }],
  "services": ["omnichannel-strategy-orchestration", "…"],
  "imageId": "IMG-11",
  "overview": ["…"],
  "matchedCases": ["cardiovascular-digital-first-transition", "…"],
  "faqs": [{ "q": "Do you replace our field team?", "a": "…" }]
}
```

`industryKey` must be a key of `INDUSTRY_LABELS`. It links cases to the industry.

### 2.6 `lifecycle`

```json
{
  "intro": "Select a stage to see what we do there, …",
  "stages": [{
    "id": "brief", "n": 1, "name": "Brief & diagnosis", "short": "Brief", "capability": "Plan",
    "role": "Frame the commercial problem, constraints and success model. …",
    "services": ["omnichannel-strategy-orchestration"],
    "tools": ["Operating brief", "KPI architecture"],
    "ai": null,
    "proof": "multiple-sclerosis-launch-whitespace"
  }, "…8 more"],
  "phases": [{ "id": "plan", "name": "Plan", "from": 1, "to": 3 }, "…2 more"],
  "loop": { "label": "Results feed the next brief and segmentation.", "to": ["…"] }
}
```

Validation: stage `n` must run 1, 2, 3 … in order, and the phases must cover every stage exactly once, in order.

### 2.7 `eventops` and `ai`

`eventops` (the `/eventops/` page): `seo`, `headline`, `problemLine`, `intro`, `stages`, `stageLine`, `problem[]`, `formats[]`, `extras[]`, `phases[]`, `loop[]`, `runBy`, `partners[]`, `faq[]`, `connected[]`, `proof[]` (case slugs, validated), `featured` (`{ featured, figures, line }`), `proofNote`, `cta`, `platforms[]`, `platformsNote`.

```json
{
  "seo": { "title": "EventOps: event operations for life sciences", "description": "…" },
  "proof": ["integrated-hcp-event-framework", "…"],
  "featured": { "featured": "integrated-hcp-event-framework", "figures": ["…", "…"], "line": "…" },
  "proofNote": "Clients are not named for confidentiality.",
  "platforms": ["Cvent", "…"]
}
```

`ai` (the `/ai/` page): `seo`, `headline`, `intro`, `cortex` (`quote`, `source`, `sourceLabel`), `layers[]` (each with `items[]`, and an item may name a `proof` case), `principles[]`, `scenarios[]`, `scenariosNote`.

### 2.8 `credentials`, `company`, `trust`, `resources`

```json
{
  "endorsement": "A practice of Indegene, the AI-native operating pa…",
  "endorsementSource": "https://www.indegene.com/",
  "stats": [{ "value": "20 of 20", "label": "trusted by top 20 global pharma companies", "source": "https://www.indegene.com/about/our-story" }],
  "badges": [{ "title": "Leader", "detail": "…", "year": "2025", "source": "https://www.indegene.com/about/recognition", "citation": "…" }],
  "ommoStats": [],
  "whyOmmo": [{ "name": "…", "text": "…", "points": ["…"] }],
  "dataStats": [{ "value": "…", "label": "…" }],
  "ratings": { "title": "Independent ratings of Indegene", "source": "https://www.indegene.com/about/recognition", "sourceLabel": "indegene.com", "items": ["…"] }
}
```

- `company`: `about[]` (paragraphs), `team` (`title`, `lede`, `roles[]`, `note`), `people[]` (empty), `footprint` (`facts[]`, `placeholders[]`, `verifiedFacts[]`), `buyerRoles[]` (each has an `id`, anchored as `/who-we-serve/#role-<id>`).
- `trust`: `sections[]`, each `{ "id": "security", "title": "Information security", "intro": "…", "facts": [], "placeholders": [] }`.
- `resources`:

```json
{
  "downloads": [{ "id": "case-study-compendium", "title": "Case-study compendium", "description": "…", "gate": "email", "file": "case-study-compendium.pdf", "generated": true, "owner": "Marketing" }],
  "videos": ["…"],
  "engagementModels": [{ "name": "Pilot with control group", "text": "…", "evidence": "…" }],
  "evaluatorChecklist": [{ "need": "Company overview and parent company", "where": "/about/" }]
}
```

A download with `generated: true` is built as a PDF by `src/lib/pdf.mjs`. `gate: "email"` puts the file in the private folder (served only through a signed link after the download form); `gate: "open"` puts it in `dist/downloads/`. Entries with `placeholder` are skipped.

### 2.9 `insights`, `capabilities`, `redirects`

`insights` (array): `slug`, `title`, `dek`, `date`, `readMinutes`, `topic`, `status`, `body` (blocks such as `{ "h": "…" }` and `{ "p": "…" }`), `seoTitle`, `seoDescription`, `services`. An article whose `status` is not `approved` or `published` is `noindex` and left out of the sitemap. All three are `Draft for expert review`, and `/insights/` plus every article URL are in the redirect map, so no insight page is built today.

`capabilities` (array): `slug`, `name`, `title`, `summary`, `points[]`, `services[]`, `stages[]`. `loadContent` checks its references, but no template renders it.

`redirects`:

```json
{
  "note": "Old URL on the source site (or a retired URL on this site) -> new URL. …",
  "map": {
    "/index.html": "/",
    "/services.html": "/what-we-do/",
    "/case-studies/outcomes/": "/case-studies/",
    "/privacy/": "https://www.indegene.com/policies/privacy-policy",
    "/what-we-do/measurement-analytics/": "/what-we-do/omnichannel-strategy-orchestration/#measurement",
    "/insights/": "/case-studies/"
  }
}
```

The map has 40 entries. A path in the map is never rendered, even when a template exists for it (`add()` in `src/build.mjs` skips it). The build fails when a redirect target is itself redirected (no chains), is not a built page, or names a `#fragment` that does not exist on the target page. See [06-public-site.md](06-public-site.md#85-redirects) for how redirects are served.

`content/_source/case-studies.raw.json` is not a content document. It is the raw extract that `tools/extract-source.mjs` pulled from the previous site. Neither the build nor the database import reads it (both read only `*.json` files at the top level of the folder).

## 3. Content sources

[src/lib/content-source.mjs](../../src/lib/content-source.mjs) (`resolveContentSource`) decides where a build reads content from. It is called once at the start of `src/build.mjs`.

| Setting | Source | Notes |
|---|---|---|
| `CONTENT_DIR=<dir>` | That folder | Wins over everything else. The admin publish and preview pipelines set it ([server/publish.mjs](../../server/publish.mjs), `runBuild`) after `exportDocs` writes the drafts there. |
| `CONTENT_SOURCE=auto` (default) | `published_json` from `DATA_DIR/ommo.db` if the database exists and has rows in `content_docs`; otherwise `content/*.json` | A hand-run build never overwrites admin edits with the seed. |
| `CONTENT_SOURCE=db` | The database | Fails if the database is missing or empty ("Start the server (or run the admin CLI) once to import content/."). |
| `CONTENT_SOURCE=files` | `content/*.json` | For a fresh install and for tests. The build flag `--content=files` does the same. |

Any other value of `CONTENT_SOURCE` stops the build with an error. The build prints the chosen source as `content source: …`.

How the pieces interact:

1. **First run.** `openDb({ dataDir, contentDir })` in [server/db.mjs](../../server/db.mjs) calls `importContent(contentDir)`. If `content_docs` is empty, it inserts every `content/*.json` file with draft = published = the file contents, and writes one `content.import` audit row. The server ([server/server.mjs](../../server/server.mjs), via `createBackend`) and the admin CLI ([server/admin-cli.mjs](../../server/admin-cli.mjs)) both pass `content/` as `contentDir`. After this, `content/` is no longer read by the admin.
2. **Hand-run build (auto).** The database is opened read-only, with no migrations. The published documents are written to a temporary folder (`ommo-content-<pid>-<time>` in the OS temp folder), with hidden cases and `adminStatus` removed. The folder is deleted when the build exits.
3. **A document added to the code later.** If `content/` has a `.json` file that the database lacks, the auto mode copies it from `content/` into the temporary folder and names it in the label (`from content/: …`). Note that the admin publish path does not do this: `exportDocs` writes only the documents that are in the database, so `loadContent` would fail on the missing file. See [Recipe 7.1](#71-add-a-new-content-field-or-document).
4. **Dates.** [src/lib/seo.mjs](../../src/lib/seo.mjs) (`contentDates`) follows the same rules to date pages: `published_at` from the database, the first `content.import` audit row as the earliest publish date, or the file time of `content/<key>.json` when there is no database.

`DATA_DIR` defaults to `local-data/` in the repository. Never open that folder by hand on a real install: it holds lead data. Uploaded case images come from `MEDIA_DIR` (default `DATA_DIR/uploads/media`). Environment variables are listed in [14-configuration-reference.md](14-configuration-reference.md).

## 4. Schemas and validation

Three layers check content:

| Layer | File | When it runs | What it checks |
|---|---|---|---|
| Build validation | [src/lib/content.mjs](../../src/lib/content.mjs) `validate()` | Every build | Unique slugs, every cross-reference, required case fields, lifecycle numbering |
| Content editor schema | [server/content-schema.mjs](../../server/content-schema.mjs) | Admin save on `/admin/content/...` | Which text an editor may change, and its limits |
| Case schema | [server/case-schema.mjs](../../server/case-schema.mjs) | Admin save on `/admin/cases/...`, and before every publish (`checkDocs`) | Every case field, status, dates, references |

### 4.1 `server/content-schema.mjs`: editors change words, not structure

`CONTENT_DOCS` lists the documents the content editor can open, and the fields in each: `site`, `services`, `eventops`, `ai`, `offer`, `industries`, `company`, `credentials`, `trust` and `resources`. Case studies have their own editor. `lifecycle`, `capabilities`, `insights` and `redirects` have no editor; they change only in code.

Each field is a dot path pattern, a label and limits:

```js
{ p: 'problem.*.title', label: 'Problem {n}: title', max: 60 }
```

- `*` matches every **existing** array index. `{n}` in the label is that index plus one.
- `max` is a character limit. `multiline: true` gives a text box. `pattern` and `patternHelp` add a format rule (for example `consentText.version` must look like `2026-10-v2`, and a badge year must be four digits).
- `type: 'figure'` is a short value (12 characters unless `max` says otherwise, `FIGURE_MAX`). `type: 'image'` must be a key of `IMAGE_SLOTS`.
- `adminOnly: true` fields are skipped for the `editor` role (for example `positioning` and the consent wording).
- Shared field sets: `SEO` (`seo.title` at most `TITLE_MAX` = 48, `seo.description` at most `DESCRIPTION_MAX` = 155), `PROBLEMS`, `CTA` and `FAQ`.

The structure is locked by construction. `applyContentForm()` writes a submitted value only to a path that already holds a string in the saved document. Every other key is copied unchanged, so an editor cannot add, remove or reorder pages, sections, links or list items. The one exception is a field of `type: 'list'` (the FAQs: `faq` on offering pages and EventOps), whose rows may be added or removed between `min` and `max`. As a second guard, [server/admin-content.mjs](../../server/admin-content.mjs) calls `sameStructure()` before saving and throws if the structure changed anyway.

`siteConsentProblems()` adds two rules for `site`: if the privacy or marketing consent text changes, `consentText.version` must change too, and the privacy text must contain the words "Privacy Policy" (they become the link).

### 4.2 `server/case-schema.mjs`: case fields, status and dates

`CASE_GROUPS` defines the case form in six groups:

| Group | Fields (key, type, rules) |
|---|---|
| Identity | `slug` (text, required, `SLUG_RE`, unique, fixed once published), `cardTitle` (required, at most 48), `title` (H1, required, at most 120), `summary` (required, at most 400), `seoDescription` (required, at most 155) |
| Classification | `client` (required, never the client name), `industry` (select from `INDUSTRY_LABELS`), `therapyArea`, `stage` (select from `STAGES`), `region` (nullable), `services` (multi, must be known offerings), `solutions` and `capabilities` (comma-separated tags), `channels` (one per line), `engagementModel` |
| Story | `context` (required, at most 2000), `challenge`, `approach`, `results` (required lists), `delivered`, `ip` |
| Figures | `headline` (required; at most 6 figures; each needs a value of at most 24 characters and a label of at most 160; values must be unique), `period`, `method` (required), `usdIncremental` (nullable number), `usdSavings`, `savingsGroup` |
| Sources and verification | `parentUrl` (must start with `https://www.indegene.com/`), `sourceFile` (a plain `.html` name), `sourceRef` (internal), `flags` (field key such as `results.2` plus a note) |
| Visual brief | `visual` (`placeholder` and `owner`) |

`parseCaseForm()` turns a submitted form into a case. Keys the form does not edit are kept, in their order. A headline figure is removed only by its "Remove figure" button; clearing its boxes is refused by validation instead of silently dropping it.

**Visibility and status.** `STATUSES` has three values, stored in `adminStatus`:

| Status | Meaning |
|---|---|
| `published` (also the default when the key is missing) | On the site |
| `unpublished` | Hidden from the site. New cases start here. |
| `archived` | Hidden and filed away |

`isVisible()` is true only for `published`. `publicCases()` drops the other two and removes `adminStatus`; both `exportDocs` (publish) and `resolveContentSource` (hand-run build) apply it. Before a publish, `checkDocs()` in [server/publish.mjs](../../server/publish.mjs) blocks hidden cases that other documents still reference (`findCaseRefs`) and figure references that point at a missing value (`figureRefProblems`).

**Per-case dates.** Each case carries `addedAt` (when it entered the library) and `updatedAt` (its last content change). `stampCaseDates()` sets both on a new case, keeps `addedAt` afterwards, and moves `updatedAt` only when `caseContentChanged()` sees a real change (status changes and the date keys themselves are ignored). Editors never see or edit these fields. `caseDates()` in [src/lib/seo.mjs](../../src/lib/seo.mjs) uses them for the case page's Article `datePublished` and `dateModified`, the `article:*` meta tags and the sitemap `<lastmod>`. A case without its own dates falls back to the dates of the `case-studies` document.

Other helpers in the same file: `diffObjects()` (field-level diff for the audit log, values cut at 600 characters), `placeName()` and `figureUsage()` (plain-language descriptions of where a case or figure is shown, so editors never see JSON paths).

## 5. The SQLite schema

The database is `DATA_DIR/ommo.db`, opened with `node:sqlite` (built into Node 24 or later). [server/db.mjs](../../server/db.mjs) owns every SQL statement; callers use the repository object that `openDb()` returns (`repo.users`, `repo.content`, `repo.leads` and so on), so the store could move to another database by re-implementing that API.

Settings applied on open: `journal_mode = WAL`, `foreign_keys = ON`, `busy_timeout = 5000`, `synchronous = NORMAL` and `secure_delete = ON` (deleted rows are overwritten). On POSIX systems the folder is made `0700` and the database files `0600` (`privateDir`, `privateFile`). All times are integer milliseconds since the epoch.

**Migrations.** `MIGRATIONS` is an append-only list. Each entry runs once, inside a transaction, and is recorded in the `migrations` table (`version`, `name`, `applied_at`).

| Version | Name | Adds |
|---|---|---|
| 1 | initial schema | `users`, `sessions`, `audit_log`, `content_docs`, `publish_history`, `settings` |
| 2 | leads, outbox, partner portal, media | `leads`, `outbox`, `partners`, `partner_sessions`, `partner_resources`, `partner_resource_access`, `partner_access_log`, `media` |
| 3 | privacy: sensitive leads, consent ledger, data requests, erasure tombstones | `leads.sensitive`, `leads.screen_json`, `consent_ledger`, `dsar_requests`, `erasure_tombstones` |

`tx()` is re-entrant: the outer call opens `BEGIN IMMEDIATE`, and a nested call becomes a `SAVEPOINT`.

```mermaid
erDiagram
  users ||--o{ sessions : "user_id"
  users ||--o{ audit_log : "user_id"
  users ||--o{ content_docs : "updated_by / published_by"
  users ||--o{ publish_history : "user_id"
  users ||--o{ partners : "created_by"
  users ||--o{ media : "created_by"
  users ||--o{ dsar_requests : "created_by / completed_by"
  partners ||--o{ partner_sessions : "partner_id"
  partners ||--o{ partner_resource_access : "partner_id"
  partner_resources ||--o{ partner_resource_access : "resource_id"
  partners ||--o{ partner_access_log : "partner_id"
  partner_resources ||--o{ partner_access_log : "resource_id"
  leads ||..o{ outbox : "reference = ref"
  leads ||..o{ consent_ledger : "reference = lead_ref"
```

(Dotted lines are matches by value, not foreign keys.)

### 5.1 Tables

| Table | Purpose | Key columns |
|---|---|---|
| `migrations` | Applied schema versions | `version` (PK), `name`, `applied_at` |
| `users` | Admin users | `id`, `email` (unique, lower case), `name`, `role` (`admin` or `editor`), `password_hash`, `must_change_password`, `failed_attempts`, `locked_until`, `created_at`, `last_login_at` |
| `sessions` | Admin sessions | `id_hash` (PK, a hash of the session id), `user_id`, `csrf`, `created_at`, `last_seen_at`, `expires_at`, `ip`, `ua` |
| `audit_log` | Who did what, when | `id`, `user_id` (null for system actions), `action`, `entity_type`, `entity_id`, `diff_json`, `created_at` |
| `content_docs` | The 15 content documents | `key` (PK), `draft_json`, `published_json`, `updated_by`, `updated_at`, `published_by`, `published_at`, `version` (bumped on every draft save) |
| `publish_history` | Publishes, rollbacks and the baseline release | `id`, `user_id`, `created_at`, `note`, `snapshot_dir` (release folder such as `r00012`), `status` (`building`, `live`, `superseded`, `failed`), `kind` (`publish`, `rollback`, `baseline`), `error` |
| `settings` | Key-value store | `key` (PK), `value` |
| `leads` | Lead submissions | `id`, `reference` (unique, for example `IND-…`), `form_type`, `route`, `offer_group`, `grade`, `score`, `nurture`, `suspect`, `email`, `company`, `full_name`, `data_json`, `consent_json`, `source_json`, `spam_json`, `status` (`new`, `contacted`, `closed`, `spam`), `notes`, `legal_hold`, `imported_from`, `sensitive`, `screen_json`, `created_at`, `updated_at` |
| `outbox` | Every email the server tried to send | `id`, `kind` (`lead_alert`, `download_link`, `pv_forward`), `to_addr`, `subject`, `body`, `ref` (lead reference), `status` (`sent`, `failed`, `not_configured`, `no_recipient`), `error`, `created_at` |
| `partners` | Partner portal accounts | `id`, `name`, `organisation`, `username` (unique), `password_hash`, `active`, `expires_at`, `must_change_password`, `failed_attempts`, `locked_until`, `created_by`, `created_at`, `last_login_at` |
| `partner_sessions` | Partner sessions (same shape as `sessions`) | `id_hash`, `partner_id`, `csrf`, `expires_at`, … |
| `partner_resources` | Files and links shared with partners | `id`, `title`, `type` (`deck`, `demo`, `document`, `other`), `description`, `kind` (`file` or `link`), `url`, `file_path`, `original_name`, `mime`, `size`, `sha256`, `visible`, `sort_order`, `created_by`, `created_at`, `updated_at` |
| `partner_resource_access` | Which partner sees which resource | `partner_id`, `resource_id` (composite PK) |
| `partner_access_log` | Partner activity | `id`, `partner_id`, `resource_id`, `action` (`login`, `logout`, `download`, `open_link`, `login_failed:…`), `ip`, `ua`, `at` |
| `media` | Uploaded case images (metadata removed before storage) | `id` (24 hex characters, also the file name stem), `file_name`, `original_name`, `mime`, `size`, `sha256`, `width`, `height`, `created_by`, `created_at` |
| `consent_ledger` | Proof of consent, kept apart from leads | `id`, `email_hash` (HMAC, never the address), `consent_type` (`privacy`, `marketing`), `text_version`, `action` (`given`, `withdrawn`), `source`, `lead_ref`, `created_at` |
| `dsar_requests` | Data subject requests | `id`, `reference` (unique), `type` (`access`, `erasure`, `rectification`, `objection`, `other`), `email` (cleared on completion), `email_hash`, `received_at`, `due_at`, `status` (`open`, `completed`, `rejected`), `notes`, `result_json`, `created_by`, `created_at`, `completed_at`, `completed_by` |
| `erasure_tombstones` | Erased people, by hash only, so an old import cannot bring them back | `email_hash` (PK), `request_ref`, `created_at` |

Indexes: `sessions_user`, `audit_created`, `leads_created`, `leads_status`, `leads_sensitive`, `leads_email`, `outbox_created`, `partner_sessions_partner`, `partner_access_log_at`, `consent_ledger_hash` and `dsar_requests_status`.

`settings` keys used in the code:

| Key | Written by | Holds |
|---|---|---|
| `session_secret`, `partner_session_secret` | [server/admin.mjs](../../server/admin.mjs), [server/partner.mjs](../../server/partner.mjs) | Generated signing secrets |
| `mfa_key`, `mfa:user:<id>` | [server/mfa.mjs](../../server/mfa.mjs) | The master key for second-factor data, and each user's sealed record |
| `privacy_hmac_secret` | [server/privacy.mjs](../../server/privacy.mjs) | Secret for email hashes |
| `lead_alert_to`, `pv_review_to` | Admin settings ([server/admin-leads.mjs](../../server/admin-leads.mjs)) | Alert recipients |
| `retention_last_run`, `retention_last_result` | [server/lead-store.mjs](../../server/lead-store.mjs) | Last retention job |
| `leads_jsonl_imports`, `leads_jsonl_imported` | [server/lead-store.mjs](../../server/lead-store.mjs) | Import of the older JSONL lead file |
| `preview` | [server/publish.mjs](../../server/publish.mjs) | The latest preview build |

How secrets, retention and erasure work is covered in [10-security.md](10-security.md) and [11-privacy-and-compliance.md](11-privacy-and-compliance.md).

### 5.2 `audit_log` actions

Collected from every `audit.add` call in `server/` and `scripts/`:

| Area | Actions |
|---|---|
| Sign-in and accounts | `login.success`, `login.failed`, `login.locked`, `login.password_ok`, `login.rate_limited`, `account.locked`, `logout`, `csrf.rejected`, `form.restored`, `password.changed`, `password.change_rate_limited`, `password.reset`, `user.create`, `sessions.purge` |
| Second factor | `mfa.setup_started`, `mfa.enabled`, `mfa.disabled`, `mfa.reset`, `mfa.failed`, `mfa.rate_limited` |
| Content | `content.import`, `content.update`, `content.migrate`, `draft.discard`, `featured.update` |
| Case studies | `case.create`, `case.update`, `case.publish`, `case.unpublish`, `case.archive`, `case.image`, `case.image_remove` |
| Publishing | `publish`, `publish.failed`, `publish.rollback`, `preview.build`, `preview.failed` |
| Leads | `lead.status`, `lead.notes`, `lead.hold`, `lead.unhold`, `lead.reveal`, `lead.delete`, `lead.pv_review`, `lead.pv_forward`, `leads.export`, `leads.export_denied`, `leads.import`, `leads.archive` |
| Partners | `partner.create`, `partner.update`, `partner.delete`, `partner.password_reset`, `partner_resource.create`, `partner_resource.update`, `partner_resource.delete` |
| Privacy | `consent.withdrawn`, `dsar.create`, `dsar.export`, `dsar.erase`, `dsar.complete`, `retention.run` |
| Settings and drills | `settings.update`, `settings.test_alert`, `drill.seed` |

The `diff_json` of `content.update` and `case.update` is a field-level `{ from, to }` diff. Retention anonymises old rows (`anonymizeOlderThan`) and erasure scrubs identifying keys (`scrubEntity`); the action, user and time stay.

### 5.3 The `oco.db` to `ommo.db` rename

The practice was renamed. Installs from before the rename have their database at `DATA_DIR/oco.db`. [src/lib/db-file.mjs](../../src/lib/db-file.mjs) (`resolveDbFile`) handles this in one place, so the server, the build and the CLI tools all find the same file:

- `LEGACY_NAME = 'oco'`, `DB_NAME = 'ommo.db'`, `LEGACY_DB_NAME = 'oco.db'`. `LEGACY_NAME` is kept on purpose: it names files that already exist on disk (the database and older backups) and key-derivation labels that existing second-factor data was sealed with ([server/mfa.mjs](../../server/mfa.mjs)). Changing it would orphan that data.
- If `ommo.db` exists, or there is no `oco.db`, nothing happens.
- A **writer** (the server and the CLI, `writer: true`) renames `oco.db-wal`, `oco.db-shm` and then `oco.db` to the new names. The main file goes last, so a crash part-way leaves the old main file in place and the next start finishes the job. If a rename fails (on Windows, a file another process holds open cannot be renamed), it undoes what it moved and returns the old path.
- A **reader** (the build, `writer: false`) leaves the files alone if `oco.db-wal` is not empty (a server may still have it open) and reads the old name. The server moves it on its next start.

`tests/rename-ommo.test.mjs` covers this behaviour.

### 5.4 One-off migration scripts

Both scripts open the database through `openDb()` (so the file rename above runs first), rewrite `draft_json` and `published_json` of `content_docs` rows, bump `version`, and leave `published_at` alone. Both are idempotent and write one `content.migrate` audit row only when something changed. Stop the server before running them.

| Script | Usage | What it changes |
|---|---|---|
| [scripts/migrate-ommo.mjs](../../scripts/migrate-ommo.mjs) | `node scripts/migrate-ommo.mjs <DATA_DIR> [--dry-run]` | The old visible practice name becomes "Omnichannel Marketing & Media Operations"; content keys that used the old code name are renamed (for example the credentials list now called `whyOmmo`, and `ommoStats`); the old subdomain becomes `ommo.indegene.com`; `site.brand` is added. |
| [scripts/migrate-final-round.mjs](../../scripts/migrate-final-round.mjs) | `node scripts/migrate-final-round.mjs <DATA_DIR> [--dry-run]` | Copies fields the final fix round changed from the seed: `addedAt`/`updatedAt` per case (only where missing), the Trust accessibility section, two service `h1` values, the procurement buyer-role link, `site.analytics.consentVersion`, and replaces "OMMO, a practice of Indegene" style phrases with the full name. Run `migrate-ommo.mjs` first. |
| [scripts/migrate-banner-copy.mjs](../../scripts/migrate-banner-copy.mjs) | `node scripts/migrate-banner-copy.mjs <DATA_DIR> [--dry-run]` (or `--seed`) | Shorter banner titles and ledes (36 exact whole-value replacements in `ai`, `eventops`, `services`, `industries` and `case-studies`; see [banner-copy-log.md](../visual-rollout/banner-copy-log.md)). Run after `migrate-final-round.mjs` and `migrate-case-wording.mjs`. |

## 6. Where content goes during a publish

This is a summary. The full pipeline, locking and rollback are in [07-admin-cms.md](07-admin-cms.md).

1. `docsOf(repo, 'draft')` reads every draft.
2. `checkDocs()` validates cases and references. Problems stop the publish.
3. `exportDocs()` writes the drafts as `<key>.json` to a temporary folder, through `publicCases()`.
4. `runBuild()` runs `src/build.mjs` in a child process with `CONTENT_DIR` (that folder), `OMMO_OUT_DIR` (a release folder) and `MEDIA_DIR`.
5. On success, the release is swapped into the live folder, and `content.setPublished()` stores each exported draft as that document's `published_json` (with `published_by` and `published_at`). The new `publish_history` row becomes `live` and the previous one `superseded`.

## 7. Recipes

### 7.1 Add a new content field or document

**A new field in an existing document:**

1. Add the field to `content/<key>.json` (the seed).
2. Read it in the template, with a safe default for databases that do not have it yet, for example `${s.newField || ''}`.
3. If the build should require it or check a reference, add the rule to `validate()` in [src/lib/content.mjs](../../src/lib/content.mjs).
4. If editors should change it, add a field to that document in `CONTENT_DOCS` ([server/content-schema.mjs](../../server/content-schema.mjs)), for example `{ p: 'newField', label: 'New field', max: 120 }`. The editor only shows paths that already hold a string, so the field appears only once the value exists in the database draft.
5. Existing installs keep their database documents. Add the value there with a one-off script modelled on [scripts/migrate-final-round.mjs](../../scripts/migrate-final-round.mjs) (copy from the seed, idempotent, one `content.migrate` audit row), then publish.
6. Run `node src/build.mjs --content=files` and `npm run test:unit`.

**A new document:** add `content/<key>.json` (key in lower case, letters, digits and hyphens), read it in `loadContent()` (`<name>: read(dir, '<key>')`), and use it in templates. A fresh install imports it automatically, and a hand-run auto build fills it in from `content/`. An existing database does not get it: `importContent` runs only when `content_docs` is empty, and the admin publish exports only database documents, so the publish build would fail on the missing file. Insert the row with a one-off script (for example with `repo.content.insert(key, value)`) before the next publish. There is no built-in command for this.

### 7.2 Add a new case study

On a running install, use the admin:

1. Go to `/admin/cases/new`. The form follows `CASE_GROUPS`; the case starts as `unpublished`.
2. Fill in the required fields. Use a descriptor for the client (never the client name) and give each figure a value, a label, a `period` and a `method`. Add a verify flag for anything not yet signed off.
3. Optionally upload an image (with alt text) and set `parentUrl` to the matching case on indegene.com.
4. Set the status to `published`, preview, and publish from `/admin/publish`.
5. To feature it, use `/admin/featured` (offering proof blocks, `site.featuredCases`, EventOps).

For the seed (fresh installs and tests), add an object to `content/case-studies.json` with every field that `validate()` requires: `slug`, `title`, `summary`, `context`, `challenge`, `approach`, `results`, `period`, `method`, at least one `headline` figure, a known `stage`, `industry` and at least one known `services` slug. Add `cardTitle`, `seoDescription`, `addedAt` and `updatedAt` too. Then run `node src/build.mjs --content=files`; the page appears at `/case-studies/<slug>/` and in the sitemap.

### 7.3 Add a new page

1. Write a page function in the matching `src/templates/pages-*.mjs` file. It returns a page object: `title`, `description` (at most 155 characters), `body` (built with `html`), and optionally `seoTitle`, `breadcrumbs`, `section`, `jsonLd`, `ogType`, `noindex`, `stickyCta`, `ctaTopic` or `dates`.
2. Register it in `src/build.mjs` with `add('/your-path/', '<key>', () => X.yourPage(c))`. The `key` becomes `data-page` on `<body>`.
3. To date it in the sitemap, add the key and its documents to `DOCS_BY_KEY` in [src/lib/seo.mjs](../../src/lib/seo.mjs).
4. Link to it from navigation (`site.nav` or the footer in `layout.mjs`). The build fails on any internal link to a page that is not built.
5. If the page needs CSS, add rules to the matching stylesheet in `src/assets/css/`.
6. Run `node src/build.mjs`, then `npm test` (the crawl, accessibility and copy checks in `tests/qa.mjs`). See [06-public-site.md](06-public-site.md) for the template and SEO rules, and [12-testing-and-ci.md](12-testing-and-ci.md) for the tests.
