# Visual rollout: rules for both squads (23 Nov 2026, HEAD after "Prepare visual rollout")

## What's approved
The owner approved style frame v1, except the hero:
- Reference page: docs/visual-review/style-frame/ (index.html, style-frame.css, style-frame.js, shots/)
- Proposal: docs/visual-review/03-proposal.md

**Approved:**
- diagram kit v2 and the colour meanings: cyan = flow, gradient = release gates, magenta = human checkpoint or approval ONLY, blue = systems/platforms
- redrawn diagrams with designed mobile versions
- the proof module
- data visuals: "Illustrative" charts, plus real-data case charts using only figures already in content
- icon set v2
- the craft layer: soft two-layer shadows, hover lift, gradient tab underline

**NOT approved:** the signature hero. Keep every hero exactly as it is now, including the home video and the navy page heroes. Do not touch hero markup or CSS.

## The site
- A zero-dependency Node 24 static-site generator: src/build.mjs, src/templates, src/assets.
- Content comes from the SQLite DB; build with CONTENT_SOURCE=files for isolated checks.
- Developer docs: docs/handbook/, especially 06-public-site.md and 04-codebase-tour.md.
- Node 24: prefix every command with `export PATH="/c/Users/Piyush.Sharma/tools/node-v24.21.0-win-x64:$PATH"`.

## Content rules (binding)
- Full practice name "Omnichannel Marketing & Media Operations"; OMMO only in parentheses. Never "OCO".
- No client names.
- Never fabricate figures. A real-data chart uses only numbers present in content; an illustrative chart has no numbers on its axes and is labelled "Illustrative".
- Don't use Indegene's videos, dotted wave, photos, product visuals or nav.
- US English.

## Technical rules
- **Strict CSP:** no inline style attributes and no inline script. SVG presentation attributes (fill, stroke) are fine.
- **Accessibility:** every visual has a text equivalent (role="img" plus title/desc, or adjacent text). Respect reduced motion: show the complete still state. Contrast meets WCAG 2.2 AA. Visible focus.
- **No libraries:** CSS and SVG only, plus a little vanilla JS where unavoidable.
- **Performance:** must not regress.
- **No horizontal scroll** at 320 px.

## Isolation
- **Live site:** the live server on :4173 serves dist/. Don't rebuild dist/, don't stop the server, and don't touch local-data/ (real lead data).
- **Test builds:** use `CONTENT_SOURCE=files OMMO_OUT=<squad> node src/build.mjs --production`, served on your own port, e.g. with `PORT=<port> SITE_DIR=.out-<squad> DATA_DIR=<fresh tmp> node server/server.mjs`.
- **Git:** don't commit.
- **Commands:** keep each one short, with timeouts. Write scripts to files.
- **File ownership:** edit only files your squad owns. If you need something in the other squad's file, write it in your log.

## Done
- `node --test tests/*.test.mjs` passes.
- `node tests/qa.mjs` passes on your build: QA_SITE_DIR=.out-<squad>, QA_PORT=<port>, CONTENT_SOURCE=files, and possibly a review build (see docs/handbook/12-testing-and-ci.md).
- `node tests/offer-scroll-e2e.mjs .out-<squad>` passes.
- Screenshots at 1440 and 390 px, plus reduced motion, for every page you changed, saved to docs/visual-rollout/shots-<squad>/. LOOK at them and fix overlaps, clipping and collisions.
- Write a log to docs/visual-rollout/<squad>-log.md.
- Final message ≤150 words.
