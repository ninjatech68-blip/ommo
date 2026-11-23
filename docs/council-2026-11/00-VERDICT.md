# Product review council: verdict

**Reviewed:** the visual rollout (commit `1805348`) on the preview at :4190, compared with live (:4173).
**Council:** five specialists, each reviewing independently. Their full reports are in this folder.

## Verdict: SHIP WITH FIXES (not yet)

| Member | Score | Verdict |
|---|---|---|
| Creative director | 6.5 / 10 | Ship with fixes |
| Head of UX and product design | 7.5 / 10 | Ship with fixes |
| Life-sciences buyer and content strategist | 7.5 / 10 | Ship with fixes |
| Accessibility lead | 9 / 10 (overall ≈ 94, down from 95) | Ship with fixes |
| Principal front-end engineer | 6.5 / 10 | Ship with fixes |
| **Council** | **7.4 / 10** | **Ship with fixes** |

No member found a blocker. Every member said the site is better than live, and the buyer would shortlist the practice on its proof.

The council does not want it to go live as it stands, for two reasons:
- three charts misrepresent their data
- the site teaches two different visual languages

## Is the site in sync? No.

| Area | Status |
|---|---|
| Service pages, EventOps, AI, case studies | In sync: new diagrams, proof cards and charts |
| Homepage | Partly. The proof card and icons are new. "How it runs", the EventOps band and the differences band are text only. The proof chart card is about 60% empty |
| How we work | Out of sync, flagged by all five members. It still uses the old drawing code and style: white squares for approvals instead of magenta checkpoints, a pink run phase, no gates or icons, a separate motion system, and no drawing on phones |
| Who we serve, industry pages, About, Trust | Not yet touched by the new visual language |

## Must fix before going live

| # | Fix | Raised by |
|---|---|---|
| 1 | **Chart honesty:**<br>• Remove the respiratory case chart, which works out to about 4:1 against the stated 4.7–7:1.<br>• Give every case chart its own correct measurement caption: urology/home reach and multiple sclerosis cost.<br>• Stop ranking revenue figures with different periods on the case hub. Put the period on each bar, or use tiles. | Buyer |
| 2 | **Port How we work to the diagram kit:**<br>• magenta checkpoints for approvals<br>• a violet run phase<br>• gates and icons<br>• a designed phone version<br>• the shared motion system | All five |
| 3 | **Colour discipline:**<br>• magenta only for approvals: remove it from card arrows and chart fills, and fix the AI page's black-square checkpoint<br>• remove the gradient from the last word of headings (the approved proposal ruled this out) | Creative, UX, accessibility |
| 4 | **Readable diagrams:**<br>• minimum label size of about 12 px on desktop<br>• a "Show as list" option on phones | UX, accessibility |
| 5 | **Print and high contrast:**<br>• diagrams must not print blank: a print reset plus a `beforeprint` hook<br>• labels must stay visible in forced-colours (high-contrast) mode | Engineering, accessibility |
| 6 | **Homepage:**<br>• one kit visual for "How it runs"<br>• fill or tighten the proof chart card | Creative, UX |

## Should fix next

- **Marketing Operations diagram:** the "Indegene Cortex" link uses the gate diamond. Make it a system node.
- **Draw-on performance:** about 43 fps on a slow CPU. Drop the drop-shadow filters from the animating groups.
- **Icons:** one icon module. Two tables share 20 names, and 15 of them draw differently.
- **Tests:** add tests for the kit and charts. The rollout added none.
- **Case figures:** store each chart's figures in structured fields, so a case chart can't vanish when an editor rewords a case.
- **Offer panels:** shorten the pinned panels on home and What we do (2,354 px of scroll, with empty space).
- **Remaining pages:** extend the visual language to Who we serve, the industry pages, About and Trust (proposal phase 4).

## Owner decision needed

- The creative director thinks the home **What we do accordion and panels** look too close to a module on indegene.com's homepage. They were built earlier in the project. Do you want them redesigned to sit clearly in our own visual language?

## Reports
- [01 Creative director](01-creative-director.md)
- [02 UX and product design](02-ux-product.md)
- [03 Life-sciences buyer and content](03-buyer-content.md)
- [04 Accessibility](04-accessibility.md)
- [05 Front-end engineering](05-frontend-engineering.md)
