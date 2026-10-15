// Privacy re-audit follow-ups on the PRIVATE throwaway DATA_DIR. Usage: node ...followup.mjs <dataDir>
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { openDb } from '../../../server/db.mjs';
import { importLeadsJsonl } from '../../../server/lead-store.mjs';
const DATA = process.argv[2]; const R = {};
const repo = openDb({ dataDir: DATA });
// 1. Close the open access request, then look for the erased address in every table and the raw file.
repo.db.prepare("UPDATE dsar_requests SET status='completed', email=NULL WHERE status='open'").run();
const needle = 'dsar.subject@audit-pharma.example';
R.tablesWithAddress = [];
for (const { name } of repo.db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()) {
  const cols = repo.db.prepare(`PRAGMA table_info(${name})`).all().map((c) => c.name);
  for (const c of cols) { const n = repo.db.prepare(`SELECT COUNT(*) n FROM ${name} WHERE lower(CAST(${c} AS TEXT)) LIKE ?`).get(`%${needle}%`).n; if (n) R.tablesWithAddress.push(`${name}.${c}:${n}`); }
}
repo.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
const hit = (f) => existsSync(f) && readFileSync(f).includes(Buffer.from(needle));
R.rawAfterClose = { db: hit(join(DATA, 'oco.db')), wal: hit(join(DATA, 'oco.db-wal')) };
repo.db.exec('VACUUM');
R.rawAfterVacuum = { db: hit(join(DATA, 'oco.db')) };
// 2. Single-lead delete (admin "Delete", no DSAR) of legacy Bob, then a changed copy of the legacy file.
const bob = repo.leads.byReference('IND-250101-BBBB02');
if (bob) { repo.leads.delete(bob.id); repo.audit.add({ action: 'lead.delete', entityType: 'lead', entityId: bob.reference, diff: { by: 'reaudit simulation of admin delete' } }); }
const bdir = join(DATA, 'backups');
const bak = readdirSync(bdir).filter((n) => n.startsWith('leads-imported-')).sort()[0];
const text = readFileSync(join(bdir, bak), 'utf8');
writeFileSync(join(DATA, 'leads.jsonl'), text.trim() + '\n\n');           // same records, one extra blank line: new hash
R.reimportVariant = importLeadsJsonl(repo, DATA);
R.bobBack = !!repo.leads.byReference('IND-250101-BBBB02');
R.aliceBack = !!repo.leads.byReference('IND-250101-AAAA01');
repo.close();
writeFileSync('docs/reaudit-2026-10/scripts/privacy-reaudit-followup-results.json', JSON.stringify(R, null, 2));
console.log(JSON.stringify(R, null, 2));
