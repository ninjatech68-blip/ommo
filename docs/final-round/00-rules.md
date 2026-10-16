# Final fix round: rules for every squad (15 Oct 2026, HEAD 355c881)

## Background
- **What the site is:** a zero-dependency Node static-site generator (src/build.mjs) with an admin and partner-portal server (server/).
- **Where content lives:** the SQLite DB (DATA_DIR/ommo.db); content/*.json is only the seed.
- **Node 24:** prefix every command with `export PATH="/c/Users/Piyush.Sharma/tools/node-v24.21.0-win-x64:$PATH"`.
- **The practice is OMMO** (Omnichannel Marketing & Media Operations), a practice of Indegene. Never write "OCO", "OSO", "OA" or "Tandem".

## Reading
- docs/reaudit-2026-10/00-SCORECARD.md
- the re-audit reports for your area, docs/reaudit-2026-10/NN-*.md

## Owner decisions
These are not gaps to reopen:
- No thought-leadership article.
- Privacy and legal text: do NOT draft or add any new legal claims. Use only what the site and indegene.com already say.
- Nunito Sans headings with Outfit body.
- The hero statement "Every campaign, every event, run well." stays fixed.
- No people profiles or documentation packs.
- At most 2–3 indegene.com links per page.
- Client names never appear.
- Never fabricate clients, results, statistics, dates, certifications or partnerships. If a fact is not already in the content or on its cited indegene.com source, leave it out.

## Isolation
Four squads work in parallel, and each owns its files.
- **Ownership:** edit only files in your squad's list. If you need a change in another squad's file, write it down in your log instead.
- **Live site:** the live server on :4173 serves site/. Do NOT rebuild site/, do NOT stop the server, and do NOT touch local-data/: it holds real lead PII. Never copy ommo.db.
- **Test builds:** use `OMMO_OUT=<squad> node src/build.mjs --production` (output in .out-<squad>), served on your own port with a fresh throwaway DATA_DIR.
- **Git:** do not commit. I integrate and commit.
- **Commands:** keep each one short, write scripts to files, and give every command a timeout. The machine is shared.
- **Cleanup:** delete your temp folders and .out-* builds when done.

## Done
- `node --test tests/*.test.mjs` passes, plus the e2e suites your change touches.
- Write docs/final-round/<squad>-log.md recording what changed, how you verified it, and what is left.
- Final message ≤150 words.
