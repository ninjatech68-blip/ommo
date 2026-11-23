# 02 · UX and product design (Head of UX and Product Design)

Preview :4190 (commit 1805348), with live :4173 for reference. Headless Chrome at 1440 and 390 px. Scripts are in `docs/council-2026-11/scripts/ux-*.mjs`, and the evidence is in `docs/council-2026-11/shots-ux/`. Full-page shots are cut into numbered segments (`new-<page>-<width>-<n>.png`). Interaction shots start with `i-` and form shots with `f-`. The machine is shared, so I did not measure timings.

## 1. Score and verdict

**Score: 7.5 / 10. Verdict: SHIP WITH FIXES.**

The service and case pages are now the best-designed pages on the site.
- The kit v2 diagrams have real phone versions.
- The proof module is clear.
- Every main path works end to end.

It is held back for three reasons:
- **How we work is out of sync.** It is the page that explains the operating model, and it still uses the old visual language, which now contradicts the new one.
- **Home has none of the new diagram language.** Its two "how it runs" moments are text only.
- **Legibility and layout.** Diagram labels are too small at desktop, and the chart cards are mostly empty space.

## 2. In sync? Short answer: no, not yet

**Service and case pages: yes.** The colour meanings are applied consistently: cyan flow, gradient gates, magenta checkpoints, blue platforms. Icons, card shadows, gradient numerals and the proof module look the same on campaign-operations, marketing-operations, /ai/, /eventops/ and the cases.

**How we work: no.** It is the pre-rollout isometric assembly (`motion.mjs`, left untouched on purpose, per diagrams-log).
- **Approval symbol.** Human approvals are **small white squares**, and the caption says "Squares mark human approvals" (`i-hww-scroll-2.png`). Every kit diagram instead uses a **magenta person-check checkpoint**, and the /ai/ caption says "Magenta squares mark human checkpoints" (`new-ai-390-1.png`). A reader moving between pages learns two different symbols for the most important control in the story.
- **Run phase colour.** The run phase (Go live, Field, Measure) is tinted **pink/magenta**. The kit tints run in violet precisely so that magenta stays exclusive to approvals (diagrams-log, "Kit v2 rules").
- **Look.** It sits on a dark navy band, while every kit figure sits in a white frame card with a two-layer shadow.
- **Phone.** **There is no drawing at 390 px**: 0 SVGs wider than 200 px are visible, and you get only the stage list (`new-how-we-work-390-0.png`). Proposal §4 said "Kept as the reference. Gains a mobile version", and §5 said "No falling back to lists." Every service page now has a designed phone drawing. Only the flagship page doesn't.
- **What already matches.** The team cards, the governance cards and the icon tiles below the drawing (`new-how-we-work-1440-3/4.png`).

**Home: partly.**
- **In sync:** the proof module, which shows 1.9x with channel chips and a real-data chart, and the v2 icon tiles in "Why teams choose us".
- **Not in sync:**
  - "How it runs" (midnight band) is three sentences of large text plus a platform list. It is the place where a 3-gate release strip from D-06 would explain "every release approved" at a glance (`new-home-1440-3.png`).
  - The EventOps band is text on the left with an empty right half, although the D-11 event timeline exists (`new-home-1440-4.png`).
  - The offer accordion uses solid royal-blue slabs, with none of the gradient, depth or craft of the new layer (`i-home-offer-scroll-2.png`).
  - The mega menu numbers groups in a monospace face ("01 Campaign & Event…"), while the home and hub panels use gradient number badges (`i-mega-services-1440.png`).

**Elsewhere:** the What we do hub is a copy of the home offer accordion. The proposal's "visual map: four groups × eight services along nine stages" was not built (`new-what-we-do-1440-0.png`). The Trust page and AI Search Optimization page have no visual, although both were proposal targets. The Trust page in particular would benefit from the approval language (`new-trust-1440-0.png`).

## 3. Findings, ranked

### Blocker
None. Every main path works. I sent a test lead through RFP → contact on :4190: the topic was pre-selected, the error summary was linked, and I got a reference number on success (`f-contact-errors-390.png`, `f-contact-success-390.png`). No horizontal scroll on any of the 16 pages at 1440 or 390.

### Major
1. **How we work and the kit use conflicting meanings for approval** (How we work, /ai/, all service pages).
   - **Evidence:** `i-hww-scroll-2.png` shows white squares plus a pink run phase. `new-ai-390-1.png` shows magenta checkpoints, and `new-what-we-do_campaign-operations-390-1.png` shows the magenta "Release approval".
   - **Fix:** without redrawing the assembly, swap the approval squares for the kit `check()` glyph (magenta), recolour the run phase to violet `#6B3FB0`, and update the caption to "Magenta marks human approval". This is the smallest change that makes the site tell one story.
2. **How we work has no drawing on phones** (How we work at 390).
   - **Evidence:** `new-how-we-work-390-0.png` and `-1.png`. Only the stage list shows.
   - **Fix:** add a vertical nine-stage spine in kit v2 (phase bands for plan, build and run, magenta checkpoints at the approval stages, a Cortex pill per stage), the same pattern as the /ai/ phone drawing. Keep the list below it as the text equivalent.
3. **Home doesn't show the new visual language above the proof** (Home).
   - **Evidence:** `new-home-1440-3.png` and `new-home-1440-4.png`.
   - **Fix:** put a compact, non-animated D-06 gate strip (Build → G1–G3 → magenta approval → channels) in "How it runs", linked to /how-we-work/. Put a slim D-11 timeline in the EventOps band's empty right column. Both reuse existing `drawings.mjs` output. No new claims, and the heroes are untouched.
4. **Desktop diagram labels are too small to scan** (all kit diagrams at 1440).
   - **Evidence:** I measured label sizes at 1440. Rendered labels have a median of **10.8 px** and a minimum of **9.6 px** on campaign-operations (33 labels), marketing-operations (52), /ai/ (54) and /eventops/ (31), against 16 px body text. They are readable in `new-what-we-do_campaign-operations-1440-0/1.png` only when zoomed. Mid-career procurement and MLR reviewers are exactly the readers who will squint.
   - **Fix:** set a 12 px rendered floor for secondary labels and 14 px for primary ones. Either raise the SVG font sizes by about 15% or let the frame card bleed to about 1260 px at ≥1440 so the viewBox renders at 1:1.
5. **The offer panels on Home and What we do scroll-jack and leave a hole** (Home and /what-we-do/ at 1440).
   - **Evidence:**
     - The pinned track takes **2,354 px of scrolling** to step through four panels.
     - Mid-step, two panels are open at once (open-state log "0110", then "0011"), and panel 03's right-hand cards are clipped by the 04 slab (`i-home-offer-scroll-2.png`).
     - Every open panel has about 250 px of empty white under its four cards (`i-home-offer-scroll-4.png`).
     - Without scroll-linking (full-page capture, print, some assistive tech), the section renders as a 1,400 px blank band (`new-home-1440-2.png`, `new-what-we-do-1440-1.png`). The previous audit already flagged "no blank band on home".
   - **Fix:** make the panels click or hover only (no scroll pinning) on Home, size the frame to its content, and on the What we do hub replace the duplicate accordion with the proposal's groups × stages map, or a static four-column grid.
6. **The medical/legal reviewer's journey ends thin** (Trust).
   - **Evidence:** `new-trust-1440-1.png`. The section is titled "Regulatory review and pharmacovigilance" and promises "how we handle safety information", but its two bullets cover only review routing. Safety information appears only as a notice on the contact form ("contact the product's manufacturer…", `/contact/`). The page also has no visual, although the approval-path story is the site's strongest asset.
   - **Fix:**
     - Bring the existing contact-form safety sentence onto Trust (re-using approved text, so this is not new legal text).
     - Add the D-06 release strip or a small kit "your review system → magenta approval → release" figure.
     - Add an anchor link from every "Release approval" diagram caption to `/trust/#regulatory`.

### Minor
7. **The chart cards are mostly empty and repeat the proof card** (Home proof, case pages). Two bars sit in a card about 600 px tall: `new-home-1440-4.png`, `new-case-studies_multiple-sclerosis-launch-whitespace-1440-0.png`. The MS chart repeats "28% → 10.7%", which is already the third stat in the proof card. On home, "99% reach" appears in both. **Fix:** align the chart card to its content height (don't stretch to the proof card), and pick a chart that adds information rather than repeating it.
8. **One chart caption describes the wrong metric** (Home). The reach-and-engagement chart says "Measurement: ROI and TRx per Digital Rep Equivalent" (`new-home-390-5.png`). **Fix:** use a per-chart method line, or drop the method from the chart when it describes a different metric.
9. **The MS case's "Before the program" label conflicts with the copy,** which says cost "stood at 28% of revenue after launch" (`new-case-studies_multiple-sclerosis-launch-whitespace-1440-0.png`). **Fix:** use the label "At launch".
10. **The case hub shows a therapy chip reading "Not stated"** on Integrated omnichannel event framework (`new-case-studies-1440-1.png`). **Fix:** hide the chip when the value is unknown.
11. **The proof module layout on service pages is cramped.** The case narrative is squeezed into a column about 280 px wide, while the second stat floats alone in the right column (`new-what-we-do_campaign-operations-1440-2.png`). **Fix:** put the stats in a row under the headline numeral and let the narrative run the full card width.
12. **Returning partners have no way to find sign-in.** /partner-access/ is linked from no public page (0 links on /, /about/, /trust/, /rfp/, /how-we-work/), and the same is true on :4173. The sign-in card also has no spacing between its intro and "Username", and no "Lost your password? Ask your Indegene contact" line (`i-partner-access-1440.png`). **Fix:** add a small "Partner sign-in" link in the footer's legal row (the page stays noindex), add 16 px spacing, and add a recovery hint. If hiding the link was deliberate, record it as a decision.
13. **The connector strips in the phone system-context diagram read as run-on text:** "Operates in · Routing and checkpoints Audiences and next best action…" (`new-what-we-do_marketing-operations-390-1.png`). **Fix:** one flow per line, each with a small arrow.
14. **A few tap targets are under 24 px:** the breadcrumb link is 16 px, and some case-tile headline links are 23 px (`/case-studies/` at 390). **Fix:** add padding to reach 24 px or more.

## 4. Journeys tested

| Journey | Path | Result |
|---|---|---|
| Brand lead: "do they fit?" | Home → What we do mega menu → Campaign Operations → diagram → proof → "Talk to our team" | Works and reads well. The diagram plus the proof module answers "how" and "evidence" in two scrolls. The scroll-pinned offer panels on home are the main source of friction. |
| Procurement lead running an RFP | Home CTA band or mega menu "Evaluating us" → /rfp/ (ratings, checklist table, scope, models, security) → "Talk to our team" → contact pre-set to "RFP or vendor evaluation" → submitted | Strong. The checklist table maps each need to its page. The topic was pre-selected. On mobile the form sits below the contact details, so an anchor jump straight to the form from `?topic=rfp` would save a scroll. |
| Medical/legal reviewer | Trust → Regulatory review; AI → checkpoints; service diagrams → "Release approval" | The diagrams carry the compliance story well (magenta checkpoints, "Nothing reaches an HCP without MLR approval"). Trust under-delivers on pharmacovigilance and has no visual (finding 6), and How we work uses a different approval symbol (finding 1). |
| Returning partner | No entry point on the public site, so they need a bookmark or email link → /partner-access/ → sign in | Functional, but nothing on the site leads them there (finding 12). |

**Interaction checks:**
- **Mega menus:** open on click, close on Esc with focus returned to the trigger, and close on an outside click.
- **Mobile drawer:** opens as a dialog, its groups are `<details>`, and it closes on Esc.
- **Accordions:** native `<details>`, single-open on home.
- **Focus:** visible on every element in a 12-stop Tab pass (3 px solid outline), and skip-link first.
- **Sticky mobile CTA:** 70 px tall. It does not cover the drawer, because the drawer has its own footer CTA.

## 5. What is genuinely strong
- **Kit v2 phone diagrams.** D-06, D-08 and D-09 at 390 px are real redesigns, not shrunken desktops. They are the best mobile B2B diagrams I have seen on a services site (`new-what-we-do_campaign-operations-390-1.png`, `new-what-we-do_marketing-operations-390-1.png`).
- **The proof module.** A headline numeral, a method line, channel chips and "Result on record" make the evidence feel audited, not marketed.
- **Forms.** A linked error summary, plain messages, a pre-selected topic from context, and a reference number on success.
- **Wayfinding.** "I want to…" and "Evaluating us" chips in the mega menu, and clear breadcrumbs. The RFP checklist table is a model for procurement UX.
