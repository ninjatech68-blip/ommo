# Product review council: brief (Nov 2026)

## What you're reviewing
The public website of **Omnichannel Marketing & Media Operations** (OMMO), a practice of Indegene: B2B services for pharma, biotech and medtech marketing teams.

- **Preview of the new version:** http://127.0.0.1:4190, commit 1805348 (the visual rollout).
- **Current live version, for comparison:** http://127.0.0.1:4173.
- Both are read-only. Don't stop either server and don't submit forms on :4173 (real data). Test submissions on :4190 are fine, since it uses a throwaway database.

## Context
- **Background reading:**
  - docs/visual-review/03-proposal.md (approved visual direction)
  - docs/visual-review/style-frame/ (approved style page)
  - docs/visual-rollout/*-log.md (what was just built)
  - docs/handbook/15-decisions-and-history.md (binding owner decisions)
  - docs/reaudit-2026-10/00-SCORECARD.md (last audit scores)
- **Owner decisions are not defects:**
  - heroes kept as they were (home video, navy page heroes)
  - full practice name in copy
  - no client names
  - no people profiles
  - no new legal text
  - no thought-leadership article
  - Nunito Sans headings with Outfit body
  - "sibling, not clone" of indegene.com

  You may recommend reconsidering one, but label it "owner decision".
- **The owner's specific question:** is the site visually IN SYNC? Do the How we work page and the homepage match the new visual language (diagram kit, proof module, charts, icons, craft) used on the service and case pages? Everyone looks at this from their own angle.

## How to work
- Use headless Chrome via playwright-core from the project's node_modules. Run scripts from inside the project folder, e.g. docs/council-2026-11/scripts/. Chrome is at C:/Program Files/Google/Chrome/Application/chrome.exe. Node 24: `export PATH="/c/Users/Piyush.Sharma/tools/node-v24.21.0-win-x64:$PATH"`.
- Look at screenshots at 1440 and 390 px. Save evidence to docs/council-2026-11/shots-<role>/.
- READ-ONLY on code, content and data. Never open local-data/. Don't touch C:\Users\Piyush.Sharma\Projects\Indegene_website.
- Keep each command short, with a timeout. The machine is shared with other reviewers, so timings are noisy; say so if you measure.

## Output
Write `docs/council-2026-11/NN-<role>.md` with:
1. **Score /10** for your discipline, and **verdict:** SHIP / SHIP WITH FIXES / DO NOT SHIP.
2. **In sync?** Specific findings on How we work, home and cross-page consistency.
3. **Top findings,** ranked by severity:
   - Blocker: breaks trust, function or law
   - Major: visibly hurts quality or conversion
   - Minor: polish

   For each finding give the page, the evidence (a screenshot path) and a concrete fix.
4. **What is genuinely strong:** keep this brief.

Final message ≤150 words: score, verdict and top 3 findings.
