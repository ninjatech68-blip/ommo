# Council fix round: rules for all three squads (HEAD f6c6bda)

## Read first
- the council verdict, docs/council-2026-11/00-VERDICT.md, and the five reports in that folder
- the visual rollout rules, docs/visual-rollout/00-rules.md (still binding)
- the approved style frame, docs/visual-review/style-frame/

## Owner decisions
- Fix all six must-fix items.
- Redesign the "What we do" offer panels in our own visual language (not indegene.com's module).
- Heroes stay unchanged.
- Magenta is used ONLY for human checkpoints and approvals.
- The gradient goes only on numbers, release gates, active paths and 1.5 px borders.

## File ownership (strict)
**Squad A, diagrams:**
- src/templates/drawings.mjs, bp.mjs, motion.mjs
- the `howWeWork` function in src/templates/pages-org.mjs (nothing else in that file)
- src/assets/css/blueprint.css, v5-kit.css
- src/assets/js/kit.js, explode.js

**Squad B, proof and colour:**
- src/templates/charts.mjs, components.mjs, pages-home.mjs, pages-proof.mjs, pages-services.mjs (except where it calls offerPanels)
- src/assets/css/v5-proof.css, plus heading-gradient and card-arrow CSS rules (but not .offer-card)
- tests you add

**Squad C, offer panels:**
- src/templates/offer.mjs
- src/assets/css/v4-offer.css
- the offer-panel section of src/assets/js/ui.js (you may move it to a new src/assets/js/offer.js; then edit ONLY the jsOrder line in src/build.mjs)
- tests/offer-scroll-e2e.mjs
- Keep group ids, and the anchors layout.mjs links to (#wwd-<group>, #home-<group>), working.

If you need a change in another squad's file, put it in your log under "Handoffs". The integrator applies it.

## Verify (each squad)
- Isolated build: `OMMO_OUT=<squad> node src/build.mjs --production` (live content, read-only), served on your own port with a fresh tmp DATA_DIR.
- Screenshots at 1440 and 390 px, with reduced motion, into docs/visual-rollout/shots-fix-<squad>/. LOOK at them and fix issues.
- Run `node --test tests/*.test.mjs`, qa.mjs on a review build, and offer-scroll-e2e.
- Don't rebuild dist/, don't stop :4173 or :4190, never touch local-data/, and don't commit.
- Keep each command short, with a timeout.
- Write a log to docs/visual-rollout/fix-<squad>-log.md. Final message ≤150 words.
