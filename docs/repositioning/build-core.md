# Build note: core pages squad (8 Oct 2026)

Scope: homepage, How we work, Who we serve and industry pages, case studies, About. Sources: 00-client-decisions, 03-architecture (§1.4, §2.5, §3.1, §4.1, §6), 04-copy-deck (§1, §3, §6, §7).

## Changes

### Homepage (`pages-home.mjs`)
- The Plan / Build / Run tabs and `PHASE_COPY` are gone. `offerPanels(c.offer.groups, { prefix: 'home' })` now sits under the "What we do" kicker and the H2 "One team runs the whole operation.", on the same mist band, with the foot link "Explore what we do".
- Title is now "Omnichannel campaign, event and media operations" (48 characters). The meta description and the hero lead now include media, per copy deck §3.
- How it runs has a new link, "Who runs your program", to `/how-we-work/#team`.
- Proof tile: shows only the 12% control-group figure, with the label and body from copy deck §3.5. The tile no longer mentions virtual engagement. $87M and 9.5x are off the homepage. The publicity and virtual verify flags now show on the tile.
- Not touched: the hero video markup, the hero statement, and the section order.

### How we work (`pages-org.mjs`, `motion.mjs`, `lifecycle.json`, `company.json`)
- New section "Who runs your program" (`#team`), after the lifecycle and before the engagement models. It has 3 role cards: engagement managers, omnichannel orchestrators and liaisons, in copy-deck order. Each card has one line and 3 responsibilities, plus the support note. There are no sizes or numbers. Data lives in `company.json → team`.
- Stage ids are unchanged. Stage 05 is now "Content adaptation & review", marked `supporting`, with the label "With Indegene's Content team" (it links to indegene.com) and quiet styling. Stage 07 is now "Go live: campaigns, media & events". Stage 08 is now "Field handoff & follow-up", with the note "Your field team, coordinated by us" and tools "Rep-triggered email" and "CRM suggestions". Stage 08's proof case is oncology-dormant, and stage 05's is T2D. All stage services use the new slugs (§3.1). Stage 03 and 06 role text is updated.
- Assembly drawing: stage 05 is drawn dashed and fainter, labeled "with Indegene Content team". The field lane is labeled "with your field team". The caption explains both.
- The platforms card now links to Marketing Operations. The page description mentions the team.

### Who we serve and industries
- Each industry's `start` and `services` now use the new offerings, per architecture §6. Pharma: Strategy & Orchestration, Lifecycle, Activation. Biotech: Activation, Marketing Ops, Strategy & Orchestration, Campaign Ops. Medtech: Activation, EventOps, Campaign Ops. Animal health: Campaign Ops, EventOps; architecture §6 drops its content-mlr entry. The biotech pressure "virtual and digital engagement" now reads "digital channels and events".
- Role tiles: links on the brand and omnichannel tiles are remapped. The medical tile **stays as the D7 alternative**: it now links out only (Medical Affairs at Indegene, plus `/trust/#regulatory`), and the virtual-MSL text is gone.
- The page description now mentions media and is 153 characters.

### Case studies
- `services[]` in all 15 cases now follow §4.1. The filter lists the offerings in What-we-offer order, and only those that some case uses (AI Search Optimization has no cases, so it doesn't appear). `?service=event-operations` still works and shows 2 cases.
- V cases (CV-LOE, T2D, MS, pain-relief, oncology-dormant, MBC, specialty-diagnostic) are generalized using the §4.1 wording, and each has a new `flags.virtual` flag, shown in the method note. All results and all existing flags are kept.

### About and other content
- The About hero uses the `positioningLong` wording. The `about[1]` text drops "virtual channels". The person placeholder "Head of content operations and MLR" is now "Head of campaign and event operations". The People section links to `#team`.
- Old slugs are swapped in `capabilities`, `insights`, `resources` and `credentials`. The DRE insight and the resources video scripts no longer say "virtual", and the `credentials.whyOco` MSL line has been replaced. `whyOco` is not rendered.

## Verification
- `OCO_OUT=core node src/build.mjs` passes the strict build (no link warnings), and all 24 unit tests pass.
- Screenshots checked: home, how-we-work (`#team`, stages, drawing), who-we-serve, pharma and case studies, at 1440 and 390.
- Offer panels respond to both a click and the Enter key, and the cards are reachable with Tab.
- At 1440 the hero video plays (WebM, `readyState` 4). No console errors.

## Deferred and open
- Case "Digital and virtual channels (Digital Rep Equivalence model)" (restless-legs) is not a V case in §4.1, so it is unchanged. Compliance should confirm.
- Specialty-diagnostic (D4) is retagged and generalized. The 61% "detailed HCPs" figure stays with the new flag. Owner to decide whether to hide it.
- The home EventOps band copy is unchanged; the deck says no change.

## Handoffs
- **Platform:** `filter.js` could map old `?service=` values (audience-journey-strategy and similar) to the new slugs. Today those URLs show all cases.
- **Owner:** the medical role tile (D7). It is kept as a tile that only links out, because the brief said tiles stay. Remove it if D7 goes with the recommendation.
