# How we work declutter: log (24 Nov 2026)

Owner feedback: /how-we-work/ is "too cluttered, does not look clean". The goal was to match the approved language: diagram kit v2 on a light, premium page with generous whitespace, in the spirit of indegene.com. The owner had already rejected the over-explanatory, "educational" look (20-pare-back-rules.md).

## 1. Audit of the page before (section by section)

Before: `shots-hww/before--*`. The page was 5,768 px tall at 1440 and 10,149 px at 390.

| # | Section | Purpose | Clutter found |
|---|---|---|---|
| 1 | Hero | Promise and entry points | None. Kept exactly as it was. |
| 2 | `#workflow` head (dark midnight band) | Says nine stages | The lede listed every idea on the page (platforms, AI, approvals, the loop, "always-on between waves"), and the drawing and stage list then said it all again. |
| 3 | Beat strip (desktop motion) | Narrated the scroll | Five numbered "tabbed steps" above the drawing, which competed with the drawing and repeated its parts. |
| 4 | Assembly drawing | The one diagram | The white frame sat on a dark band, a heavy block that did not match the light service pages. On the canvas: sub-lines on cards ("With Indegene's Content team"), a three-line "Brand approves the plan" label, a long Cortex sentence, and a list of seven vendors in the platform plate. |
| 5 | Figure caption | Legend | A five-clause legend paragraph explaining every symbol (the "educational" tone). |
| 6 | Stage list (3 columns, dark) | Nine stage descriptions plus anchors | Each stage had its role, supporting labels that duplicated the role, service links, AI tool names and a case-study link: four kinds of small text per stage, 36 small links in all. |
| 7 | Stage-list footnote | AI note | Said "Cortex supports the stages marked AI… People approve… Results feed the next brief". This was the third time for each point. |
| 8 | `#team` | Who runs it | Three bordered cards, each with an icon tile, a role line and three checklist bullets. That was nine more bullet lines in a third visual style. |
| 9 | `#models` | Five engagement models | A full band repeating /rfp/#models, which it already linked to. It is not one of the page's core points. |
| 10 | `#governance` | Approvals and platforms | Two tall cards with icon tiles, a certification paragraph, a vendor list by group and a trademark disclaimer. Approvals and platforms were already in the drawing, and the detail lives on /trust/ and Marketing Operations. |
| 11 | CTA band | Conversion | None. Kept. |

The page used three ground colours and four component styles (dark sheet, dark text grid, white cards, rows) with no rhythm, and it said "people approve each release" five times.

## 2. What was removed or merged, and why

**Lifecycle band (`#workflow`)**
- Moved from midnight to the light mist band, with the white kit frame, to match every service page (owner: light, clean, premium). The `xp` dark class was dropped. `data-xp` stays for the header-height helper in ui.js.
- The head is now the standard `bandHead` split layout. The lede was cut to one sentence covering the page's points: one campaign, nine stages, AI inside, people approve, results feed the next brief. "Always-on between waves" was a duplicate and was dropped.
- **Removed the beat strip** (the five tabbed steps) along with its CSS and keyframes. The scroll assembly itself is unchanged: the owner approved it.
- **Drawing, fewer words on the canvas** (motion.mjs):
  - The card sub-line "With Indegene's Content team" is gone. The dashed card already marks team work.
  - "Brand approves the plan" became "Plan approval", which pairs with "Release approval".
  - The gate note is one line: "Proof · QA · consent".
  - The Cortex plate reads "AI inside the stages it is tied to".
  - The platform plate reads "Set up once on your platforms, checked before each build", with no vendor list.
  - On the phone: no Content or Field sub-lines, no "Named person on your side", short gate names, and two-line plates.
  - The canvas is 20 units shorter.
- **Caption:** the legend paragraph became "Schematic, not to scale."
- **Text equivalent ("Show as list" and screen readers):** it now holds the detail that left the canvas: who works on stages 05 and 08, the AI stage numbers and the vendor list. Nothing was lost for assistive technology.
- **Stage list:**
  - Each stage is now its number, name and its one role line, in three phase columns with phase-coloured hairlines (plan blue, build cyan, run violet).
  - Removed the service links, AI tool names and case links. They are secondary detail, and service pages, /ai/ and the case library carry them.
  - Removed the supporting and field-team labels, because the role text already says it.
- **Removed the footnote**, the third repeat.

**Team (`#team`)**
- Three quiet columns with a hairline: name and role sentence.
- Removed the card chrome, icon tiles and checklist bullets. The supporting-specialists note stays as one line.
- Ids `team-<role>` are kept.

**Governance + engagement models: merged** into one closing band, "Governed, on your platforms.", using the existing `lite` rows pattern:
- Your approvals: links to the Trust Center.
- Your platforms (`#platforms`): links to Marketing Operations.
- Five ways to work with us (`#models`): the five model names on one line, linking to /rfp/#models.
- Removed the certification paragraph (detail on /trust/), the vendor-group list and the trademark disclaimer (no vendor names are now shown on the page), and the icon tiles.

**No new claims.** All copy is existing copy, shortened or reused.

## 3. Kept
- The hero, unchanged.
- The anchors `#workflow`, `#stages` (the old-anchor alias target), `#stage-01` to `#stage-09` (all inside `#workflow`), `#team`, `#models`, `#platforms`, `#governance`, `#assembly`.
- The phone drawing and "Show as list" (kfigure), print (the desktop drawing and the list print, and stages don't break), forced colours (the kit frame plus CanvasText rules), and reduced motion (the finished drawing with no animation).
- The scroll-driven assembly on wide screens. Its track is shorter (260svh instead of 300svh) and the frame is centred in the sticky viewport, with a smaller reserve for the caption, which is shorter now.

## 4. Result
- The page is 4,248 px at 1440 (it was 5,768) and 7,189 px at 390 (it was 10,149). It goes white, then mist, then white, then mist, then the CTA, with one diagram and one text style per band.
- Shots are in `shots-hww/`:
  - `before--*` / `after--*`: `reduced-1440--full|figure`, `reduced-390--full|figure|figure-list`, and `motion-1440--track-{0,25,50,80}`.
  - `after--print-1440--full` and `after--forced-1440--workflow`.
- Scripts: `shoot-hww.mjs <base> <prefix>` and `scripts/_hww-modes.mjs` (anchors, print, forced colours).

## 5. Files changed
- `src/templates/pages-org.mjs`: only the `howWeWork` function. The `stageList` and `teamSection` helpers are now unused but were left in place, as the brief limited this file to `howWeWork`.
- `src/templates/motion.mjs`: the assembly copy, the beats and the caption.
- `src/assets/css/blueprint.css`: the How we work block (light band, stage list, team, governance links, motion, print, forced colours). No other diagram's rules changed.
- `v5-kit.css` and `tests/` were not changed: the existing qa checks for How we work still hold.

## 6. Verification
- `node --test tests/*.test.mjs`: 135 tests, 134 pass, 0 fail, 1 skipped (pre-existing).
- `node tests/offer-scroll-e2e.mjs .out-hww`: 36 passed, 0 failed.
- qa.mjs on the review build (`.out-hww-review`, :4199, artifacts in a scratch folder): **151/151** checks passed. These include the How we work deep links (`#workflow`, `#team`, `#stage-07`), the short-screen sticky frame, the reduced-motion still drawing, the stage anchors, axe, overflow and CSP.
- Not committed.
