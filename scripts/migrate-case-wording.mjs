// One-off content migration: case-study wording made to match each case's own source figures
// (product review council, Nov 2026, docs/council-2026-11/03-buyer-content.md).
//
//   node scripts/migrate-case-wording.mjs <DATA_DIR> [--dry-run]
//   node scripts/migrate-case-wording.mjs --seed            # apply the same edits to content/case-studies.json
//
// Exact-string replacements inside one case each, in draft_json and published_json. Idempotent: a second
// run changes nothing and writes no audit row. One audit_log row (content.migrate) when anything changed.
// Stop the server first.
import { resolve, join, dirname } from 'node:path';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// [case slug, field path inside the case, from, to]
export const EDITS = [
  ['white-space-npp-mature-respiratory', 'title', 'Up to 7:1 ROI against a holdout control for a respiratory brand approaching LOE', '4.7–7:1 ROI against a holdout control for a respiratory brand approaching LOE'],
  ['white-space-npp-mature-respiratory', 'seoDescription', 'up to 7:1 ROI and 3,335 NBRx', '4.7–7:1 ROI and 3,335 NBRx'],
  ['integrated-hcp-event-framework', 'title', '44% HCP email engagement from an integrated omnichannel event framework', '44% of HCPs opened an email from an integrated omnichannel event framework'],
  ['integrated-hcp-event-framework', 'seoDescription', ': 44% HCP email engagement.', ': 44% of HCPs opened at least one email.'],
  ['integrated-hcp-event-framework', 'headline.label', 'HCP email engagement', 'of HCPs opened at least one email'],
  ['urology-whitespace-primary-care', 'headline.value', '20.5x', '~20.5x'],
  ['restless-legs-syndrome-mature-brand', 'headline.label', 'average monthly Rx growth', 'increase in Rx'],
];

function applyToCase(k, n) {
  const out = { ...k };
  for (const [slug, path, from, to] of EDITS) {
    if (k.slug !== slug) continue;
    if (path.startsWith('headline.')) {
      const key = path.split('.')[1];
      out.headline = (out.headline || []).map((h) => (h[key] === from ? (n.count++, { ...h, [key]: to }) : h));
    } else if (typeof out[path] === 'string' && out[path].includes(from) && !out[path].includes(to)) {
      out[path] = out[path].split(from).join(to); n.count++;
    }
  }
  return out;
}
export const applyToDoc = (doc, n) => (Array.isArray(doc) ? doc.map((k) => applyToCase(k, n)) : doc);

export async function migrate({ dataDir, dryRun = false, log = console.log }) {
  const { openDb } = await import('../server/db.mjs');
  const { DB_NAME } = await import('../src/lib/db-file.mjs');
  const dir = resolve(dataDir);
  if (!existsSync(join(dir, DB_NAME))) throw new Error(`No ${DB_NAME} in ${dir}. Check DATA_DIR.`);
  const repo = openDb({ dataDir: dir });
  try {
    const row = repo.db.prepare("SELECT draft_json, published_json FROM content_docs WHERE key = 'case-studies'").get();
    if (!row) { log('No case-studies document.'); return { changed: 0 }; }
    const n = { count: 0 };
    const draft = JSON.stringify(applyToDoc(JSON.parse(row.draft_json), n));
    const published = JSON.stringify(applyToDoc(JSON.parse(row.published_json), n));
    const changed = draft !== row.draft_json || published !== row.published_json;
    if (changed && !dryRun) {
      repo.tx(() => {
        repo.db.prepare("UPDATE content_docs SET draft_json = ?, published_json = ?, version = version + 1 WHERE key = 'case-studies'").run(draft, published);
        repo.audit.add({ action: 'content.migrate', entityType: 'content', entityId: 'case-wording', diff: { migration: 'case-wording', edits: n.count } });
      });
    }
    log(`Database: ${repo.path}`);
    log(changed ? `${n.count} edit(s) ${dryRun ? 'would be made (dry run, nothing written)' : 'made; one audit_log row written. Rebuild to put the change live.'}` : 'Nothing to do: already migrated.');
    return { changed: n.count };
  } finally { repo.close(); }
}

const isMain = !!process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isMain) {
  const argv = process.argv.slice(2);
  if (argv.includes('--seed')) {
    const f = join(ROOT, 'content', 'case-studies.json');
    const n = { count: 0 };
    const next = applyToDoc(JSON.parse(readFileSync(f, 'utf8')), n);
    if (n.count) writeFileSync(f, JSON.stringify(next, null, 2) + '\n');
    console.log(n.count ? `content/case-studies.json: ${n.count} edit(s).` : 'content/case-studies.json: nothing to do.');
  } else {
    const dataDir = argv.find((a) => !a.startsWith('--'));
    if (!dataDir) { console.error('Usage: node scripts/migrate-case-wording.mjs <DATA_DIR> [--dry-run] | --seed'); process.exit(2); }
    migrate({ dataDir, dryRun: argv.includes('--dry-run') }).catch((e) => { console.error(e.message); process.exit(1); });
  }
}
