# Full benchmark audit: shared brief (13 Oct 2026)

**System under audit** (C:\Users\Piyush.Sharma\Projects\oco-future-site): "Omnichannel Campaign Operations, a practice of Indegene". It has three parts:
- **Public website:** a static site built by `src/build.mjs` into `dist/`, with templates in `src/templates/`, CSS and JS in `src/assets/`, and content in a SQLite database (`local-data/oco.db`), seeded from `content/*.json`.
- **Node server:** `server/server.mjs` handles static serving, `/api/leads`, `/api/events`, gated downloads and `/healthz`.
- **Admin and partner portal:** the admin backend at `/admin` and the partner portal at `/partner-access/` and `/partner/`. Code is in `server/`.

Docs: `docs/backend/` (PLAN, ADMIN, WAVE1/2 logs, SECURITY-REVIEW.md), `docs/product-review/`, `docs/repositioning/`, `docs/parent-audit/`, `docs/HERO-VIDEO.md`.

**Live server:** http://127.0.0.1:4173. It serves the real data. Treat it as read-only and do NOT stop it.
- To test admin or partner flows, start your own server: `DATA_DIR=<temp dir> PORT=<your port> node server/server.mjs`, with a COPY of `local-data/oco.db` in the temp dir.
- Create a throwaway admin with `DATA_DIR=<temp dir> node server/admin-cli.mjs create-admin --email audit@local --name Audit`.
- Node: `/c/Users/Piyush.Sharma/tools/node-v24.21.0-win-x64/node.exe`.
- playwright-core and axe-core are in `node_modules`. Scripts must live inside the project, under `docs/audit-2026-10/scripts/`.
- Chrome: `C:/Program Files/Google/Chrome/Application/chrome.exe`. Edge: channel `msedge`.

**Rules**
1. This is an AUDIT. Do not change product code, content or the database. Write only to `docs/audit-2026-10/` (your report, scripts and screenshots).
2. Do NOT run `tests/qa.mjs` (port collision). Unit tests may be run: `node --test tests/*.test.mjs`.
3. Never touch `C:\Users\Piyush.Sharma\Projects\Indegene_website`.
4. Measure; don't guess. Cite file:line, URL, viewport and measured values. Lab numbers are local: say so, and use CPU and network throttling where relevant.

**Report format:** `docs/audit-2026-10/NN-<area>.md`
1. Scorecard: each benchmark criterion → Pass / Partial / Fail, with evidence.
2. Overall score for the area (0–100) and a one-line verdict.
3. Prioritized gaps (P0 launch blocker / P1 / P2), each with a concrete fix and effort (S/M/L).
4. What is already best-in-class.

Final message ≤180 words.
