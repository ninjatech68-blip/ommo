// One-off content migration for the final fix round (docs/final-round/squad-c-log.md, "DB content changes").
//
//   node scripts/migrate-final-round.mjs <DATA_DIR> [--dry-run]
//
// Copies the fields the final round changed from the seed (content/*.json) into draft_json and
// published_json of the live database:
//   - case-studies: addedAt / updatedAt per case (matched by slug), only where the case has none yet
//   - trust: the accessibility section's intro, facts, knownIssuesTitle and knownIssues
//   - services: h1 of campaign-operations and ai-search-optimization
//   - company: buyerRoles[procurement].cta.href
//   - site: analytics.consentVersion
//   - every document: the full name as the visible name, e.g. 'OMMO, a practice of Indegene' ->
//     'Omnichannel Marketing & Media Operations, a practice of Indegene'; site.titleSuffix back to 'Indegene'
// Run scripts/migrate-ommo.mjs first. Idempotent: a second run changes nothing and writes no audit row.
// Writes one audit_log row (action content.migrate) when anything changed. Stop the server first.
import { resolve, join, dirname } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openDb } from '../server/db.mjs';
import { DB_NAME } from '../src/lib/db-file.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const seed = (key) => JSON.parse(readFileSync(join(ROOT, 'content', `${key}.json`), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const FULL = 'Omnichannel Marketing & Media Operations';
// Order matters: a longer string comes before any string that is its prefix.
const BRAND = [
  // The full name, not OMMO alone, is the visible name (owner decision, 16 Oct 2026).
  ['OMMO is a practice', `${FULL} is a practice`],
  ['OMMO, a practice of Indegene', `${FULL}, a practice of Indegene`],
  // Practice-level "campaign operations" phrasing (the Campaign Operations service keeps its name).
  ['Omnichannel campaign operations for pharmaceutical brands', 'Omnichannel marketing and media operations for pharmaceutical brands'],
  ['Omnichannel campaign operations for pharma', 'Marketing and media operations for pharma'],
  ['Launch campaign operations for emerging biotech', 'Launch marketing and media operations for emerging biotech'],
  ['Omnichannel campaign operations for animal health', 'Omnichannel marketing and media operations for animal health'],
  ['AI in pharma campaign operations', 'AI in pharma marketing and media operations'],
  ['See how AI supports campaign operations here.', 'See how AI supports marketing and media operations here.'],
  ['AI inside campaign operations, powered by Indegene Cortex', 'AI inside marketing and media operations, powered by Indegene Cortex'],
];
const brandWalk = (v, n) => {
  if (typeof v === 'string') { let x = v; for (const [a, b] of BRAND) if (x.includes(a)) { n.fields += x.split(a).length - 1; x = x.split(a).join(b); } return x; }
  if (Array.isArray(v)) return v.map((y) => brandWalk(y, n));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, y]) => [k, brandWalk(y, n)]));
  return v;
};

// Each rule returns a new document (or the same object when nothing changes) and counts what it set.
const RULES = {
  'case-studies': (doc, src, n) => {
    if (!Array.isArray(doc)) return doc;
    const bySlug = new Map(src.map((k) => [k.slug, k]));
    return doc.map((k) => {
      const s = bySlug.get(k.slug);
      if (!s) return k;
      const out = { ...k };
      for (const f of ['addedAt', 'updatedAt']) if (!out[f] && s[f]) { out[f] = s[f]; n.fields++; }
      return out;
    });
  },
  trust: (doc, src, n) => {
    const s = (src.sections || []).find((x) => x.id === 'accessibility');
    if (!s || !Array.isArray(doc?.sections)) return doc;
    return { ...doc, sections: doc.sections.map((x) => {
      if (x.id !== 'accessibility') return x;
      const out = { ...x };
      for (const f of ['intro', 'facts', 'knownIssuesTitle', 'knownIssues']) if (f in s && !same(out[f], s[f])) { out[f] = s[f]; n.fields++; }
      return out;
    }) };
  },
  services: (doc, src, n) => {
    if (!Array.isArray(doc)) return doc;
    const slugs = ['campaign-operations', 'ai-search-optimization'];
    return doc.map((x) => {
      const s = src.find((y) => y.slug === x.slug);
      if (!slugs.includes(x.slug) || !s || !s.h1 || x.h1 === s.h1) return x;
      n.fields++;
      return { ...x, h1: s.h1 };
    });
  },
  company: (doc, src, n) => {
    const s = (src.buyerRoles || []).find((x) => x.id === 'procurement');
    if (!s?.cta || !Array.isArray(doc?.buyerRoles)) return doc;
    return { ...doc, buyerRoles: doc.buyerRoles.map((x) => {
      if (x.id !== 'procurement' || !x.cta || x.cta.href === s.cta.href) return x;
      n.fields++;
      return { ...x, cta: { ...x.cta, href: s.cta.href } };
    }) };
  },
  site: (doc, src, n) => {
    let out = doc;
    const v = src.analytics?.consentVersion;
    if (v && out?.analytics && out.analytics.consentVersion !== v) { n.fields++; out = { ...out, analytics: { ...out.analytics, consentVersion: v } }; }
    if (out?.titleSuffix && src.titleSuffix && out.titleSuffix !== src.titleSuffix) { n.fields++; out = { ...out, titleSuffix: src.titleSuffix }; }
    return out;
  },
};

export function migrate({ dataDir, dryRun = false, log = console.log }) {
  const dir = resolve(dataDir);
  if (!existsSync(join(dir, DB_NAME))) throw new Error(`No ${DB_NAME} in ${dir}. Run scripts/migrate-ommo.mjs first, or check DATA_DIR.`);
  const repo = openDb({ dataDir: dir });
  try {
    const get = repo.db.prepare('SELECT draft_json, published_json FROM content_docs WHERE key = ?');
    const update = repo.db.prepare('UPDATE content_docs SET draft_json = ?, published_json = ?, version = version + 1 WHERE key = ?');
    const changed = [];
    repo.tx(() => {
      const keys = repo.db.prepare('SELECT key FROM content_docs ORDER BY key').all().map((r) => r.key);
      for (const key of keys) {
        const row = get.get(key);
        const rule = RULES[key] || ((d) => d);
        const src = RULES[key] ? seed(key) : null;
        const n = { fields: 0 };
        const draft = JSON.stringify(brandWalk(rule(JSON.parse(row.draft_json), src, n), n));
        const published = JSON.stringify(brandWalk(rule(JSON.parse(row.published_json), src, n), n));
        if (draft === row.draft_json && published === row.published_json) continue;
        changed.push({ key, fields: n.fields });
        if (!dryRun) update.run(draft, published, key);
      }
      if (changed.length && !dryRun) {
        repo.audit.add({ action: 'content.migrate', entityType: 'content', entityId: 'final-round', diff: { migration: 'final-round', docs: changed } });
      }
    });
    log(`Database: ${repo.path}`);
    log(`${changed.length} document(s) ${dryRun ? 'would change' : 'changed'}.`);
    for (const c of changed) log(`  ${c.key.padEnd(14)} fields set (draft + published): ${c.fields}`);
    log(changed.length ? (dryRun ? 'Dry run: nothing written.' : 'One audit_log row written (content.migrate). Rebuild to put the change live.') : 'Nothing to do: already migrated.');
    return { changed, path: repo.path };
  } finally { repo.close(); }
}

const isMain = !!process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isMain) {
  const argv = process.argv.slice(2);
  const dataDir = argv.find((a) => !a.startsWith('--'));
  if (!dataDir) { console.error('Usage: node scripts/migrate-final-round.mjs <DATA_DIR> [--dry-run]'); process.exit(2); }
  try { migrate({ dataDir, dryRun: argv.includes('--dry-run') }); } catch (e) { console.error(e.message); process.exit(1); }
}
