# Build notes · Offerings squad (8 Oct 2026)

Scope: the `/what-we-do/` index, 7 offering pages, `/eventops/`, `/ai/` and the drawings behind them. Copy comes from `04-copy-deck.md` §4–§5, verbatim except where noted below. Structure follows `03-architecture.md` §2.7.

## Files changed
| File | Change |
|---|---|
| `content/services.json` | Rewritten as 8 entries in `offer.json` order: campaign-operations, event-operations (`href: /eventops/`), omnichannel-strategy-orchestration, omnichannel-activation, media-planning-operations, marketing-operations, lifecycle-optimization, ai-search-optimization. Retired: audience-journey-strategy, content-mlr-operations, field-virtual-engagement, platform-integration-automation, measurement-analytics. Fields other code reads are kept (`slug, name, short, icon, oneLiner, intro, stages, menuDesc, imageId, facts, metricLabel, href`). New fields: `problemLine, stageLine, stageAll, parent, problem[], how{drawing, steps, channels, creative, ai, aiVerify}, runBy, contentReview, field, measurement, complianceNote, proof{featured, figures[], line, verify, also[{slug, value, verify}], insights[], needsProof}, cta, related[], lean`. |
| `content/eventops.json` | Copy deck §5.2: new SEO, `problemLine`, `intro`, `stages`/`stageLine`, `problem[]`, `extras[]` (field handoff, reporting), `runBy`, `featured` proof, `cta`. Phase, loop and FAQ wording now says "your field team" and "routed through your review". `connected[]` points to the new slugs. |
| `content/ai.json` | Removed content-ownership and "virtual touch" wording: intro, Create layer name/text, grounded-generation item, scenario 01 (routes to "your review system"), scenario 03 (DRE "digital touch"). SEO description ≤155. |
| `src/templates/pages-services.mjs` | `servicesIndex()` and `servicePage()` rebuilt; `eventopsPage()` gains why/extras/run-by/proof/CTA; `stageStrip()` now takes copy-deck wording and groups runs ("stages 01–03 and 09"). Kickers come from `offer.json` (`01 · Campaign & Event Operations`). |
| `src/templates/drawings.mjs` | Deleted `mlrFlow`, `locator`, `stageText` (dead). `activation()` → "Release gates" (Intake → Build → Proof → QA → Consent → Release; no "From MLR review"). `fieldHandoff()` rebuilt: response → next digital touch, or alert to your field team → rep-triggered email/call → CRM → plan; medical/safety exit. No virtual rep/MSL. New `mediaFlow()` (Plan → Buy → Traffic → Optimize). `measurement()`: "Virtual rep call"/"Virtual" removed. `eventOps()`: handoff label → "your field team". |
| `src/templates/bp.mjs` | Comment only (no MLR wording). |
| `src/assets/css/v4-services.css` | Appended: support card, run-by line, measurement list, compliance note, multi-figure proof, also-tiles, EventOps extras, index jump list, compact list, built-on tiles. `.svc-run` now auto-fits 2–3 columns. |

`content/offer.json` was **not** changed.

## Page anatomy
Hero (kicker, H1, problem line, promise, stage strip → `/how-we-work/#workflow`, Talk to our team, "Indegene's view" external link where one exists) → Why teams bring us in → How it runs (≤1 drawing, channels/platforms, AI bullets → `/trust/#ai`, "Who runs it" → `/how-we-work/#team`) → supporting block → What this service delivers. → A program that shows it → Questions buyers ask (+ FAQPage JSON-LD) → sibling row → one CTA band.

| Page | Drawing | Supporting block | Featured proof | Words* |
|---|---|---|---|---|
| /what-we-do/ | none | offer panels (`prefix: 'wwd'`) | 3 tiles: urology 1.9x, pain-relief $45M, oncology $28.4M | 477 |
| Campaign Operations | Release gates | `#content-review` → indegene.com/solutions/ai-content-operations | ppi (1,715) | 673 |
| Strategy & Orchestration | measurement() in `#measurement` | `#measurement` | eu-channel-mix (20% / 10%) | 718 |
| Omnichannel Activation | fieldHandoff() | `#field` | urology (1.9x, 3,767, 99%) | 669 |
| Media Planning & Operations | mediaFlow() | — | none (needs proof) | 469 |
| Marketing Operations | systemContext() | — | dlbcl (75K) | 561 |
| Lifecycle Optimization | none (3 cards) | — | oncology-dormant ($28.4M, 12%) | 570 |
| AI Search Optimization | none (3 cards) | compliance note | none | 367 |
| EventOps | existing loop | formats + extras | pain-relief ($45M) | 575 |
| AI & Cortex | aiLayers() | — | — | 587 |

*Visible words in `<main>`, including the FAQ answers and template labels (kicker, strip, headings), excluding nav, footer, CTA band and sibling row. All offering pages are under 800. AI Search is 367 with template chrome; its content copy is the copy deck's ~330.

Featured cases are unique across offerings. Every figure is pulled from the case `headline` so its own verify note travels; each proof also shows `flags.publicity`, and V cases (T2D, MS, MBC, pain-relief, oncology-dormant) carry the "virtual detail generalized" verify note. Flagged figures named in the copy deck (31,626; 133%; 130,000; 101,160; $87M; 9.5x; 20.5x; $100M; 3 → 7; 15%; 800 → 300) are not used.

## Checks run
- `OCO_OUT=svc node src/build.mjs`: green, strict link check (no `OCO_LINKS_WARN` needed), no `[bp]` label-overflow warnings.
- `node --test tests/unit.test.mjs`: 24/24 pass.
- Screenshots at 1440 and 390 of all 10 pages: no horizontal overflow, no console errors. Drawings checked at full size.
- Offer panels on `/what-we-do/`: 01 open by default; clicking 04 opens it and closes 01 (`aria-expanded` follows); `#wwd-marketing-media` opens 03. Checked at both widths.
- Built-HTML scan of my 10 pages: no OCO/OSO/OA/Tandem, virtual rep/MSL, medical liaison, banned words or em dashes.

## Copy-deck deviations
- Why-section kicker "The problem" was added above the H2 "Why teams bring us in", to match the band pattern.
- AI Search "How it runs" title "Baseline, improve, monitor". The deck gives no `how.title`.
- Index: the deck has no copy for the compact list, so this was added: H2 "Every service in one line", lede "Each service runs inside your platforms and review process." Hero kicker: "Omnichannel Campaign Operations". The hero panel lists the 4 groups as jump links.
- Lifecycle FAQ "Can you run a whole brand?" carries the gain-share verify note (P2-11).

## Deferred / needs proof (not rendered)
Kept in `proof.needsProof` / `contentReview.needsProof`:
- A build/QA/release case.
- "20K+ campaigns" (removed from `facts`, verify only).
- Adaptation and review volumes.
- Activation operating metrics, and field proof without virtual reps.
- Any media case.
- C1–C5 practice delivery.
- All AI Search evidence.
- An EventOps case.

## Handoffs
- **Platform squad**
  - Icons `megaphone`, `trend` and `search` don't exist. I used existing ones: route (Activation), chart (Media), loop (Lifecycle), globe (AI Search). Swap them in `services.json` once the new icons land.
  - New photo IDs needed for Activation, Media, Lifecycle and AI Search. These currently reuse IMG-15, IMG-07, IMG-02 and IMG-10.
  - Group anchors on `/what-we-do/` are `#wwd-operations`, `#wwd-strategy-activation`, `#wwd-marketing-media` and `#wwd-growth`, not the bare `#operations` from the architecture. Mega-menu links should use these.
- **Org squad:** offering pages link `/how-we-work/#team` and `/how-we-work/#workflow`. Both resolve today.
- **Proof squad:** I rely on `flags.publicity` existing on each case. I add my own V verify note per tile, in case `flags.virtual` is not added.
- **Owner:** copy deck §9 items, especially patient media scope (verify on the Media hero), gain-share wording, and V-case wording.
