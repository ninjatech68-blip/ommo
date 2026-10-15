// One-off content migration for the practice rename (OCO -> OMMO, Omnichannel Marketing & Media Operations).
//
//   node scripts/migrate-ommo.mjs <DATA_DIR> [--dry-run]
//
// Opens DATA_DIR/ommo.db through the normal server path (server/db.mjs), which first moves a pre-rename
// DATA_DIR/oco.db (+ -wal/-shm) into place, then rewrites draft_json and published_json of every
// content_docs row:
//   - the visible name "Omnichannel Campaign Operations" -> "Omnichannel Marketing & Media Operations"
//   - renamed content keys (whyOco -> whyOmmo, ocoStats -> ommoStats, and any other oco/Oco/OCO key)
//   - https://oco.indegene.com URLs -> https://ommo.indegene.com
//   - site: titleSuffix "Indegene" -> "OMMO · Indegene", and brand "OMMO" added
// published_at is left alone (the pages did not change for readers until the next publish); version is
// bumped so an editor open in the admin cannot silently overwrite the migrated draft.
// Idempotent: a second run finds nothing to change and writes nothing (no audit row either).
// Writes one audit_log row (action content.migrate) when anything changed. Stop the server first.
import { resolve, join } from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openDb } from '../server/db.mjs';
import { DB_NAME, LEGACY_DB_NAME } from '../src/lib/db-file.mjs';

const OLD_NAME = 'Omnichannel Campaign Operations';
const NEW_NAME = 'Omnichannel Marketing & Media Operations';
const OLD_HOST = /\boco\.indegene\.com\b/g;
const NEW_HOST = 'ommo.indegene.com';
const OLD_SUFFIX = 'Indegene';
const NEW_SUFFIX = 'OMMO · Indegene';

// Key rename, case-preserving, same rule as the code rename: whyOco -> whyOmmo, ocoStats -> ommoStats.
const renameKey = (k) => k
  .replace(/(?<![A-Za-z])oco(?![a-z])/g, 'ommo')
  .replace(/(?<![A-Za-z])OCO(?![A-Za-z])/g, 'OMMO')
  .replace(/(?<![A-Z])Oco(?![a-z])/g, 'Ommo');

export function migrateValue(value, key, stats) {
  const walk = (v) => {
    if (typeof v === 'string') {
      let s = v;
      if (s.includes(OLD_NAME)) { stats.names += s.split(OLD_NAME).length - 1; s = s.split(OLD_NAME).join(NEW_NAME); }
      s = s.replace(OLD_HOST, () => { stats.urls++; return NEW_HOST; });
      return s;
    }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') {
      const out = {};
      for (const [k, x] of Object.entries(v)) {
        const nk = renameKey(k);
        if (nk !== k) { stats.keys++; if (Object.hasOwn(v, nk)) throw new Error(`${key}: both "${k}" and "${nk}" exist; resolve by hand`); }
        out[nk] = walk(x);
      }
      return out;
    }
    return v;
  };
  let out = walk(value);
  if (key === 'site' && out && typeof out === 'object' && !Array.isArray(out)) {
    if (out.titleSuffix === OLD_SUFFIX) { out.titleSuffix = NEW_SUFFIX; stats.site++; }
    if (!out.brand) {
      // Insert brand before practiceName so the document reads in the same order as content/site.json.
      const entries = Object.entries(out);
      const at = entries.findIndex(([k]) => k === 'practiceName');
      entries.splice(at < 0 ? entries.length : at, 0, ['brand', 'OMMO']);
      out = Object.fromEntries(entries);
      stats.site++;
    }
  }
  return out;
}

export function migrate({ dataDir, dryRun = false, log = console.log }) {
  const dir = resolve(dataDir);
  if (!existsSync(dir)) throw new Error(`DATA_DIR ${dir} does not exist`);
  if (![DB_NAME, LEGACY_DB_NAME].some((f) => existsSync(join(dir, f)))) throw new Error(`No database in ${dir} (looked for ${DB_NAME} and ${LEGACY_DB_NAME}). Is DATA_DIR right?`);
  const repo = openDb({ dataDir: dir });
  try {
    const rows = repo.db.prepare('SELECT key, draft_json, published_json FROM content_docs ORDER BY key').all();
    const changed = [];
    const totals = { names: 0, keys: 0, urls: 0, site: 0 };
    const update = repo.db.prepare('UPDATE content_docs SET draft_json = ?, published_json = ?, version = version + 1 WHERE key = ?');
    repo.tx(() => {
      for (const r of rows) {
        const stats = { names: 0, keys: 0, urls: 0, site: 0 };
        const draft = JSON.stringify(migrateValue(JSON.parse(r.draft_json), r.key, stats));
        const published = JSON.stringify(migrateValue(JSON.parse(r.published_json), r.key, stats));
        if (draft === r.draft_json && published === r.published_json) continue;
        for (const k of Object.keys(totals)) totals[k] += stats[k];
        changed.push({ key: r.key, ...stats });
        if (!dryRun) update.run(draft, published, r.key);
      }
      if (changed.length && !dryRun) {
        repo.audit.add({ action: 'content.migrate', entityType: 'content', entityId: 'ommo-rename', diff: { migration: 'ommo-rename', docs: changed.map((c) => c.key), ...totals } });
      }
    });
    log(`Database: ${repo.path}`);
    log(`${rows.length} content documents checked; ${changed.length} ${dryRun ? 'would change' : 'changed'}.`);
    for (const c of changed) log(`  ${c.key.padEnd(16)} name ${c.names}, keys ${c.keys}, urls ${c.urls}${c.site ? `, site fields ${c.site}` : ''}`);
    log(`Totals (draft + published): name ${totals.names}, keys ${totals.keys}, urls ${totals.urls}, site fields ${totals.site}.`);
    log(changed.length ? (dryRun ? 'Dry run: nothing written.' : 'One audit_log row written (content.migrate). Publish from the admin, or rebuild, to put the change live.') : 'Nothing to do: already migrated.');
    return { checked: rows.length, changed, totals, path: repo.path };
  } finally { repo.close(); }
}

const isMain = !!process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isMain) {
  const argv = process.argv.slice(2);
  const dataDir = argv.find((a) => !a.startsWith('--'));
  if (!dataDir) { console.error('Usage: node scripts/migrate-ommo.mjs <DATA_DIR> [--dry-run]'); process.exit(2); }
  try { migrate({ dataDir, dryRun: argv.includes('--dry-run') }); } catch (e) { console.error(e.message); process.exit(1); }
}
