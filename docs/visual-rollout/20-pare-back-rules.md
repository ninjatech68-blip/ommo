# Pare-back round: rules (24 Nov 2026, HEAD 8463eac)

## Owner feedback (binding)
After reviewing the rollout, the owner was NOT happy:
- The site feels "educational", when it must be an ENTERPRISE representation: light, clean and premium, like indegene.com.
- The previous home "What we do" panels are preferred. They have now been restored on home and /what-we-do/, with the heading gradients back. Do not touch them: src/templates/offer.mjs, v4-offer.css, the offer code in ui.js, tests/offer-scroll-e2e.mjs.

## Decision: "pare back, keep the fixes"
- Start from the PREVIOUS pages: their look before the visual rollout, commit aa435a9 (`git show aa435a9:<file>`).
- Keep ONLY what fixes real problems:
  - one cleaner, QUIETER redrawn diagram per service page
  - honest figures (the case wording fixes are already in content/case-studies.json)
  - colour rules (magenta only for human approvals)
  - readability: labels ≥ 12 px, a phone version, "Show as list", print and forced-colors support
- REMOVE: the illustrative charts, the case charts, the case-hub chart and tiles, the stage strips and the heavy proof cards. Proof goes back to a few big numbers, as the previous pages had it.
- More whitespace, less on each page. When in doubt, take it out.
- Heroes stay unchanged.
- The full practice name "Omnichannel Marketing & Media Operations" is used. Never write "OCO". No client names. Never fabricate.

## Isolation
- **Builds:** run your isolated build with `CONTENT_SOURCE=files OMMO_OUT=<squad> node src/build.mjs --production`, on your own port, with a fresh tmp DATA_DIR.
- **Shared servers:** don't touch dist/, the :4173 or :4190 servers, or local-data/.
- **Git:** don't commit.
- **Commands:** keep each one short, with a timeout.
- **Verify before you finish:**
  - `node --test tests/*.test.mjs`
  - `node tests/offer-scroll-e2e.mjs .out-<squad>`
  - qa.mjs on a review build
  - screenshots at 1440 and 390 px in docs/visual-rollout/shots-pare-<squad>/, and LOOK at them
- **Log:** write docs/visual-rollout/pare-<squad>-log.md. Keep your final message to 150 words or fewer.
