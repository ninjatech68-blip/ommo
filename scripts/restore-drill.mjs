// Restore drill (engineering audit P0-4): proves that a backup can be restored, and measures it.
//
//   node scripts/restore-drill.mjs [--keep] [--json <file>]
//
// 1. Seeds a throwaway DATA_DIR (temp folder): content, an admin, fake leads, a partner with a
//    session and a private file, a case image, a release folder and an events log. No real data.
// 2. Runs `admin-cli backup` against it, then `verify`.
// 3. Restores into a second empty folder with `admin-cli restore --target`.
// 4. Compares every table's row count and every restored file's SHA-256 with the source.
// 5. Negative checks: a restore over an existing database is refused without --force; a tampered
//    backup fails verification and changes nothing; --force moves the old data aside.
// Prints a summary (backup and restore times are the RTO evidence) and exits 1 on any failure.
// The temp folders are deleted unless --keep.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, statSync, existsSync, rmSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomBytes } from 'node:crypto';
import { openDb, databaseSummary } from '../server/db.mjs';
import { run as cli } from '../server/admin-cli.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const keep = argv.includes('--keep');
const jsonOut = argv.includes('--json') ? argv[argv.indexOf('--json') + 1] : null;
const base = mkdtempSync(join(tmpdir(), 'ommo-drill-'));
const SRC = join(base, 'source'), BK = join(base, 'backups'), DST = join(base, 'restored');
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };
const quiet = { log: () => {}, error: (m) => console.error(`      ${String(m).split('\n')[0]}`) };
const capture = () => { const lines = []; return { lines, log: (m) => lines.push(String(m)), error: (m) => lines.push(String(m)) }; };

const treeHashes = (dir) => {
  const out = {};
  const walk = (d) => { if (!existsSync(d)) return; for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else out[relative(dir, p).replace(/\\/g, '/')] = createHash('sha256').update(readFileSync(p)).digest('hex'); } };
  walk(dir);
  return out;
};

try {
  // ---------------------------------------------------------------- 1. seed
  const repo = openDb({ dataDir: SRC, contentDir: join(ROOT, 'content') });
  const adminId = repo.users.create({ email: 'drill-admin@example.invalid', name: 'Drill Admin', role: 'admin', passwordHash: 'scrypt$drill$not-a-real-hash', mustChangePassword: true });
  for (let i = 0; i < 25; i++) {
    repo.leads.insert({ id: randomBytes(8).toString('hex'), reference: `DRILL-${String(i).padStart(4, '0')}`, formType: 'expert', route: 'practice:general', grade: 'B', score: 50,
      data: { email: `lead${i}@example.invalid`, company: 'Example Pharma', fullName: `Drill Lead ${i}` }, consent: { version: 'drill' }, source: { path: '/contact/' }, spam: {}, receivedAt: new Date(Date.now() - i * 3600e3).toISOString() });
  }
  const pid = repo.partners.create({ name: 'Drill Partner', organisation: 'Example Agency', username: 'drill-partner', passwordHash: 'scrypt$drill$x', createdBy: adminId });
  repo.partnerSessions.create({ idHash: randomBytes(16).toString('hex'), userId: pid, csrf: 'x', expiresAt: Date.now() + 3600e3 });
  repo.audit.add({ userId: adminId, action: 'drill.seed', entityType: 'drill', entityId: 1 });
  repo.close();
  mkdirSync(join(SRC, 'uploads', 'media'), { recursive: true });
  mkdirSync(join(SRC, 'uploads', 'partner'), { recursive: true });
  mkdirSync(join(SRC, 'uploads', 'tmp'), { recursive: true });
  writeFileSync(join(SRC, 'uploads', 'media', `${randomBytes(12).toString('hex')}.png`), randomBytes(200 * 1024));
  writeFileSync(join(SRC, 'uploads', 'partner', `${randomBytes(16).toString('hex')}.pdf`), randomBytes(3 * 1024 * 1024));
  writeFileSync(join(SRC, 'uploads', 'tmp', 'half-upload.part'), 'excluded from backups');
  const deep = join(SRC, 'releases', 'r00001', 'site', 'case-studies', 'a-very-long-case-study-slug-that-pushes-the-path-past-one-hundred-characters', 'nested');
  mkdirSync(deep, { recursive: true });
  writeFileSync(join(deep, 'index.html'), '<!doctype html><title>release</title>');
  writeFileSync(join(SRC, 'releases', 'r00001', 'docs.json'), '{}');
  for (let i = 0; i < 50; i++) appendFileSync(join(SRC, 'events.jsonl'), JSON.stringify({ name: 'page_view', path: '/' }) + '\n');
  const before = databaseSummary(join(SRC, 'ommo.db'));
  check('seeded throwaway DATA_DIR', before.counts.leads === 25 && before.counts.partners === 1, `${Object.keys(before.counts).length} tables, ${before.counts.leads} leads`);

  // ---------------------------------------------------------------- 2. backup + verify
  let t = Date.now();
  const bout = capture();
  const bcode = await cli(['backup', '--out', BK], { dataDir: SRC, out: bout });
  const backupMs = Date.now() - t;
  const dir = existsSync(BK) ? readdirSync(BK).find((f) => /^ommo-backup-/.test(f)) : null;
  check('backup completes', bcode === 0 && dir, `${backupMs} ms`);
  const bdir = join(BK, dir);
  const manifest = JSON.parse(readFileSync(join(bdir, 'manifest.json'), 'utf8'));
  check('manifest lists checksums for every file', manifest.files.length >= 4 && manifest.files.every((f) => /^[0-9a-f]{64}$/.test(f.sha256)), manifest.files.map((f) => f.name).join(', '));
  check('verify passes on the fresh backup', await cli(['verify', bdir], { dataDir: SRC, out: quiet }) === 0);

  // ---------------------------------------------------------------- 3. restore into an empty folder
  t = Date.now();
  const rcode = await cli(['restore', bdir, '--target', DST], { dataDir: SRC, out: quiet });
  const restoreMs = Date.now() - t;
  check('restore into an empty DATA_DIR completes', rcode === 0, `${restoreMs} ms`);

  // ---------------------------------------------------------------- 4. compare
  const after = databaseSummary(join(DST, 'ommo.db'));
  const tables = Object.keys(before.counts);
  const diff = tables.filter((k) => before.counts[k] !== after.counts[k]);
  check('row counts match for every table', diff.length === 0 && tables.length === Object.keys(after.counts).length, diff.length ? diff.join(', ') : `${tables.length} tables`);
  check('restored database passes integrity_check', after.integrity === 'ok');
  check('schema version preserved', after.schemaVersion === before.schemaVersion, `v${after.schemaVersion}`);
  const srcFiles = treeHashes(join(SRC, 'uploads')); delete srcFiles['tmp/half-upload.part'];
  const dstFiles = treeHashes(join(DST, 'uploads'));
  check('uploads restored byte for byte (tmp/ excluded)', JSON.stringify(srcFiles) === JSON.stringify(dstFiles), `${Object.keys(dstFiles).length} files`);
  check('releases restored byte for byte (long paths included)', JSON.stringify(treeHashes(join(SRC, 'releases'))) === JSON.stringify(treeHashes(join(DST, 'releases'))));
  check('events log restored', readFileSync(join(SRC, 'events.jsonl'), 'utf8') === readFileSync(join(DST, 'events.jsonl'), 'utf8'));
  const r2 = openDb({ dataDir: DST, contentDir: join(ROOT, 'content') });
  check('restored data opens with the application (migrations, repository API)', r2.leads.count() === 25 && r2.users.byEmail('drill-admin@example.invalid') && r2.content.all().length > 0);
  r2.close();

  // ---------------------------------------------------------------- 5. negative checks
  const refuse = capture();
  check('restore over an existing database is refused without --force', await cli(['restore', bdir, '--target', DST], { dataDir: SRC, out: refuse }) === 2 && /--force/.test(refuse.lines.join(' ')));
  const tampered = join(BK, `${dir}-tampered`);
  mkdirSync(tampered);
  for (const f of readdirSync(bdir)) writeFileSync(join(tampered, f), readFileSync(join(bdir, f)));
  const tdb = readFileSync(join(tampered, 'uploads.tar')); tdb[tdb.length - 2048] ^= 0xff; writeFileSync(join(tampered, 'uploads.tar'), tdb);
  const fresh = join(base, 'tamper-target');
  check('a tampered backup fails verification', await cli(['verify', tampered], { dataDir: SRC, out: quiet }) === 2);
  check('a tampered backup is not restored (target untouched)', await cli(['restore', tampered, '--target', fresh], { dataDir: SRC, out: quiet }) === 2 && !existsSync(join(fresh, 'ommo.db')));
  check('--force restores and moves the previous data aside', await cli(['restore', bdir, '--target', DST, '--force'], { dataDir: SRC, out: quiet }) === 0 && readdirSync(DST).some((f) => f.startsWith('pre-restore-')));

  const summary = { at: new Date().toISOString(), node: process.versions.node, backupMs, restoreMs, backupBytes: manifest.files.reduce((n, f) => n + f.bytes, 0), tables: tables.length, rows: Object.values(before.counts).reduce((a, b) => a + b, 0), passed: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length };
  console.log(`\nRestore drill: ${summary.passed} passed, ${summary.failed} failed. Backup ${backupMs} ms, restore ${restoreMs} ms, ${summary.backupBytes} bytes, ${summary.rows} rows in ${summary.tables} tables.`);
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ ...summary, results }, null, 2) + '\n');
  process.exitCode = summary.failed ? 1 : 0;
} catch (e) {
  console.error(`Restore drill crashed: ${e.stack || e.message}`);
  process.exitCode = 1;
} finally {
  if (keep) console.log(`Kept ${base}`); else rmSync(base, { recursive: true, force: true });
}
