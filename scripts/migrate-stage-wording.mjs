// One-off content migration: stage references read as names, not numbers (numbering reduced, Nov 2026).
// The {stage:id} token now renders the stage NAME, so wording written for a number ("at stage {stage:field}")
// is reworded ("at the {stage:field} stage").
//
//   node scripts/migrate-stage-wording.mjs <DATA_DIR> [--dry-run]
//
// Exact-string replacements anywhere inside the listed documents, in draft_json and published_json.
// Idempotent; one audit_log row (content.migrate) when anything changed. Stop the server first.
import { resolve, join } from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// [doc key, from, to]
export const EDITS = [
  ['eventops', 'Engaged HCPs go to your field team at stage {stage:field}.', 'Engaged HCPs go to your field team at the {stage:field} stage.'],
];

const walk = (v, from, to, n) => {
  if (typeof v === 'string') { if (v.includes(from)) { n.count++; return v.split(from).join(to); } return v; }
  if (Array.isArray(v)) return v.map((x) => walk(x, from, to, n));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, from, to, n)]));
  return v;
};
export const applyToDoc = (key, doc, n) => EDITS.filter(([k]) => k === key).reduce((d, [, from, to]) => walk(d, from, to, n), doc);

export async function migrate({ dataDir, dryRun = false, log = console.log }) {
  const { openDb } = await import('../server/db.mjs');
  const { DB_NAME } = await import('../src/lib/db-file.mjs');
  const dir = resolve(dataDir);
  if (!existsSync(join(dir, DB_NAME))) throw new Error(`No ${DB_NAME} in ${dir}. Check DATA_DIR.`);
  const repo = openDb({ dataDir: dir });
  try {
    const n = { count: 0 };
    const updates = [];
    for (const key of [...new Set(EDITS.map(([k]) => k))]) {
      const row = repo.db.prepare('SELECT draft_json, published_json FROM content_docs WHERE key = ?').get(key);
      if (!row) continue;
      const draft = JSON.stringify(applyToDoc(key, JSON.parse(row.draft_json), n));
      const published = JSON.stringify(applyToDoc(key, JSON.parse(row.published_json), n));
      if (draft !== row.draft_json || published !== row.published_json) updates.push([key, draft, published]);
    }
    if (updates.length && !dryRun) {
      repo.tx(() => {
        const up = repo.db.prepare('UPDATE content_docs SET draft_json = ?, published_json = ?, version = version + 1 WHERE key = ?');
        for (const [key, draft, published] of updates) up.run(draft, published, key);
        repo.audit.add({ action: 'content.migrate', entityType: 'content', entityId: 'stage-wording', diff: { migration: 'stage-wording', docs: updates.map(([k]) => k), edits: n.count } });
      });
    }
    log(`Database: ${repo.path}`);
    log(updates.length ? `${n.count} edit(s) ${dryRun ? 'would be made (dry run, nothing written)' : 'made; one audit_log row written. Rebuild to put the change live.'}` : 'Nothing to do: already migrated.');
    return { changed: n.count };
  } finally { repo.close(); }
}

const isMain = !!process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isMain) {
  const argv = process.argv.slice(2);
  const dataDir = argv.find((a) => !a.startsWith('--'));
  if (!dataDir) { console.error('Usage: node scripts/migrate-stage-wording.mjs <DATA_DIR> [--dry-run]'); process.exit(2); }
  migrate({ dataDir, dryRun: argv.includes('--dry-run') }).catch((e) => { console.error(e.message); process.exit(1); });
}
