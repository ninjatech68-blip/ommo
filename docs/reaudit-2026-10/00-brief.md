# Re-audit brief (15 Oct 2026)

Re-run the same audit as docs/audit-2026-10/ (same benchmarks, same scoring method, same report format), after Sprints 1–4. Read:
- docs/audit-2026-10/00-brief.md (rules), your area's original report (docs/audit-2026-10/NN-*.md)
- docs/audit-2026-10/PLAN-TO-95.md §5 (owner decisions)
- the sprint logs (sprint1-log.md, sprint-dedup-log.md, sprint2-*-log.md, sprint3-*-log.md, sprint4-*-log.md)

Code is at commit bf431c0 (local git).

**Differences from the first audit**
- **Node 24 is required.** Prefix commands with `export PATH="/c/Users/Piyush.Sharma/tools/node-v24.21.0-win-x64:$PATH"`.
- **Audit the PRODUCTION build** in an isolated folder: `OCO_OUT=reaudit-<area> node src/build.mjs --production`. Serve it on your own port with a FRESH throwaway DATA_DIR. Never copy local-data/oco.db: it holds real lead PII. To get an admin, create a throwaway one: `DATA_DIR=<tmp> node server/admin-cli.mjs create-admin ...`. Delete your temp folders when done.
- **Live server on :4173:** read-only. Don't stop it.
- **Owner decisions are not gaps:**
  - No dependency on Indegene inputs.
  - No people profiles or documentation.
  - Case approvals waived.
  - Nunito Sans headings.
  - Hero statement fixed.
  - ≤2–3 indegene.com links per page.
- **Score the criteria honestly.** Don't inflate. Show the original score, the new score and the delta. For every criterion still under Pass, say what would close it.

**Output:** docs/reaudit-2026-10/NN-<area>.md. Final message ≤150 words: old score → new score and the top 3 remaining gaps.

Don't change product code, content or the database. Never touch C:\Users\Piyush.Sharma\Projects\Indegene_website.
