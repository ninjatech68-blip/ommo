// Backup and restore of DATA_DIR (engineering audit P0-4, security audit #6). Zero dependencies.
//
//   node server/admin-cli.mjs backup  [--out <dir>] [--keep-days <n>]
//   node server/admin-cli.mjs verify  <backupDir>
//   node server/admin-cli.mjs restore <backupDir> [--target <dataDir>] [--force]
//
// A backup is one folder, <out>/ommo-backup-<UTC stamp>/, holding:
//   ommo.db         consistent copy of the live database (VACUUM INTO on a read-only connection;
//                   safe while the server runs)
//   uploads.tar     DATA_DIR/uploads (case images, partner files), without uploads/tmp
//   releases.tar    DATA_DIR/releases (the last five published sites + their content)
//   events.jsonl    the analytics event log, when present
//   manifest.json   format, time, schema version, row counts per table, size + SHA-256 per file
//   SHA256SUMS      the same checksums in `sha256sum -c` format
// The folder is written as <name>.partial and renamed when complete, so a crash never leaves a
// backup that looks whole. Not included: DATA_DIR/backups (archived lead files: their own retention),
// work/, preview/, cache/ (all rebuilt), and the live site (rebuilt from the database, or rolled back
// to a release, after a restore).
//
// Retention: backups older than --keep-days (default 30) are deleted after each backup, and never
// kept longer than the lead retention period set in the admin (a deleted lead must not live on in
// backups past that period). Backups hold lead PII: keep them on an encrypted volume (RUNBOOK.md).
import { createHash } from 'node:crypto';
import { closeSync, cpSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, renameSync, rmSync, statSync, writeFileSync, writeSync, copyFileSync, fstatSync } from 'node:fs';
import { hostname } from 'node:os';
import { join, resolve, sep, dirname, basename } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { vacuumInto, databaseSummary, privateDir, privateFile } from './db.mjs';
import { readLock, lockIsStale, describeLock } from './publish.mjs';
import { DB_NAME, LEGACY_DB_NAME, LEGACY_NAME, resolveDbFile } from '../src/lib/db-file.mjs';

export const BACKUP_FORMAT = 'ommo-backup/1';
// Backups written before the practice rename (src/lib/db-file.mjs) keep their old folder prefix, format
// and database file name. They are still verified and restored, and above all pruned on schedule:
// they hold lead PII and must not outlive the retention period.
const LEGACY_FORMAT = `${LEGACY_NAME}-backup/1`;
export const BACKUP_RE = new RegExp(`^(?:ommo|${LEGACY_NAME})-backup-(\\d{8}T\\d{6}Z)(?:-\\d+)?$`);
const DAY = 864e5;
const stamp = (t) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const stampTime = (s) => Date.parse(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T${s.slice(9, 11)}:${s.slice(11, 13)}:${s.slice(13, 15)}Z`);

export function sha256File(file) {
  const h = createHash('sha256');
  const fd = openSync(file, 'r');
  try {
    const buf = Buffer.allocUnsafe(1 << 20);
    for (let n; (n = readSync(fd, buf, 0, buf.length, null)) > 0;) h.update(buf.subarray(0, n));
  } finally { closeSync(fd); }
  return h.digest('hex');
}

// ---------------------------------------------------------------- minimal tar (POSIX ustar + pax long names)
const BLOCK = 512;
function header({ name, size = 0, mode = 0o644, mtime = 0, type = '0' }) {
  const h = Buffer.alloc(BLOCK);
  const put = (str, off, len) => h.write(String(str), off, len, 'utf8');
  const octal = (n, off, len) => h.write(Math.floor(n).toString(8).padStart(len - 1, '0') + '\0', off, len, 'ascii');
  put(name, 0, 100);
  octal(mode, 100, 8); octal(0, 108, 8); octal(0, 116, 8);
  octal(size, 124, 12); octal(mtime, 136, 12);
  h.fill(0x20, 148, 156);                       // checksum field counts as spaces
  put(type, 156, 1);
  h.write('ustar\0', 257, 6, 'ascii'); h.write('00', 263, 2, 'ascii');
  let sum = 0; for (const b of h) sum += b;
  h.write(sum.toString(8).padStart(6, '0') + '\0 ', 148, 8, 'ascii');
  return h;
}
function paxRecord(key, value) {
  const body = ` ${key}=${value}\n`;
  let len = Buffer.byteLength(body) + 1;
  while (String(len).length + Buffer.byteLength(body) !== len) len = String(len).length + Buffer.byteLength(body);
  return `${len}${body}`;
}
const pad = (n) => (BLOCK - (n % BLOCK)) % BLOCK;

// Write the tree under `dir` into a tar file (paths relative to dir, "/" separated). Returns entry count.
export function tarCreate(dir, file, { exclude = () => false } = {}) {
  const fd = openSync(file, 'w', 0o600);
  let entries = 0;
  const write = (buf) => writeSync(fd, buf);
  const entry = (rel, st, data) => {
    const isDir = !data;
    const name = isDir ? `${rel}/` : rel;
    if (Buffer.byteLength(name) > 100) {
      const pax = Buffer.from(paxRecord('path', name));
      write(header({ name: `PaxHeader/${entries}`, size: pax.length, type: 'x' }));
      write(pax); write(Buffer.alloc(pad(pax.length)));
    }
    write(header({ name: name.slice(0, 100), size: isDir ? 0 : data.length, mode: isDir ? 0o700 : 0o600, mtime: st.mtimeMs / 1000, type: isDir ? '5' : '0' }));
    if (!isDir) { write(data); write(Buffer.alloc(pad(data.length))); }
    entries++;
  };
  const walk = (abs, rel) => {
    for (const f of readdirSync(abs).sort()) {
      const p = join(abs, f);
      const r = rel ? `${rel}/${f}` : f;
      if (exclude(r)) continue;
      const st = statSync(p);
      if (st.isDirectory()) { entry(r, st, null); walk(p, r); } else if (st.isFile()) entry(r, st, readFileSync(p));
    }
  };
  try {
    if (existsSync(dir)) walk(dir, '');
    write(Buffer.alloc(BLOCK * 2));
  } finally { closeSync(fd); }
  privateFile(file);
  return entries;
}

// Extract a tar written by tarCreate (or any plain ustar/pax file) into dir. Refuses unsafe paths.
export function tarExtract(file, dir) {
  const fd = openSync(file, 'r');
  const size = fstatSync(fd).size;
  const read = (pos, len) => { const b = Buffer.alloc(len); readSync(fd, b, 0, len, pos); return b; };
  const root = resolve(dir);
  privateDir(root);
  let pos = 0, longName = null, entries = 0;
  try {
    while (pos + BLOCK <= size) {
      const h = read(pos, BLOCK);
      pos += BLOCK;
      if (h.every((b) => b === 0)) break;
      const str = (off, len) => h.toString('utf8', off, off + len).replace(/\0.*$/s, '');
      const num = (off, len) => parseInt(str(off, len).trim() || '0', 8);
      let sum = 0; for (let i = 0; i < BLOCK; i++) sum += i >= 148 && i < 156 ? 0x20 : h[i];
      if (sum !== num(148, 8)) throw new Error(`tar: bad header checksum at byte ${pos - BLOCK} in ${basename(file)}`);
      const len = num(124, 12);
      const type = str(156, 1) || '0';
      const prefix = str(345, 155);
      let name = longName || (prefix ? `${prefix}/${str(0, 100)}` : str(0, 100));
      longName = null;
      const data = len ? read(pos, len) : Buffer.alloc(0);
      pos += len + pad(len);
      if (type === 'x') { const m = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(data.toString('utf8')); longName = m ? m[1] : null; continue; }
      if (type === 'g') continue;
      name = name.replace(/\/+$/, '');
      if (!name || name.startsWith('/') || /^[A-Za-z]:/.test(name) || name.split('/').includes('..')) throw new Error(`tar: unsafe path "${name}" in ${basename(file)}`);
      const target = resolve(root, ...name.split('/'));
      if (target !== root && !target.startsWith(root + sep)) throw new Error(`tar: path escapes the target: ${name}`);
      if (type === '5') privateDir(target);
      else if (type === '0') { mkdirSync(dirname(target), { recursive: true }); writeFileSync(target, data, { mode: 0o600 }); privateFile(target); }
      else continue;   // links and devices are never written by tarCreate
      entries++;
    }
  } finally { closeSync(fd); }
  return entries;
}

// Lead retention (days) from a database, read-only. null when unknown.
function leadRetentionDays(dbPath) {
  try {
    const db = new DatabaseSync(dbPath, { readOnly: true });
    try { const r = db.prepare("SELECT value FROM settings WHERE key = 'lead_retention_days'").get(); const n = parseInt(r?.value || '', 10); return Number.isFinite(n) && n >= 1 ? n : 365; } finally { db.close(); }
  } catch { return null; }
}

// ---------------------------------------------------------------- backup
export function createBackup({ dataDir, outDir = join(dataDir, 'backups'), keepDays = 30, now = Date.now(), log = () => {} }) {
  const data = resolve(dataDir);
  const dbPath = resolveDbFile(data, { writer: false });
  if (!existsSync(dbPath)) throw new Error(`No database at ${dbPath}. Is DATA_DIR right?`);
  const out = resolve(outDir);
  privateDir(out);
  let name = `ommo-backup-${stamp(now)}`;
  for (let n = 1; existsSync(join(out, name)) || existsSync(join(out, `${name}.partial`)); n++) name = `ommo-backup-${stamp(now)}-${n}`;
  const partial = join(out, `${name}.partial`);
  const final = join(out, name);
  privateDir(partial);
  const t0 = Date.now();
  try {
    vacuumInto(dbPath, join(partial, DB_NAME));
    const summary = databaseSummary(join(partial, DB_NAME));
    if (summary.integrity !== 'ok') throw new Error(`integrity_check of the copy failed: ${summary.integrity}`);
    const uploads = tarCreate(join(data, 'uploads'), join(partial, 'uploads.tar'), { exclude: (r) => r === 'tmp' || r.startsWith('tmp/') });
    const releases = tarCreate(join(data, 'releases'), join(partial, 'releases.tar'));
    if (existsSync(join(data, 'events.jsonl'))) { copyFileSync(join(data, 'events.jsonl'), join(partial, 'events.jsonl')); privateFile(join(partial, 'events.jsonl')); }
    const files = readdirSync(partial).sort().map((f) => ({ name: f, bytes: statSync(join(partial, f)).size, sha256: sha256File(join(partial, f)) }));
    const manifest = { format: BACKUP_FORMAT, createdAt: new Date(now).toISOString(), host: hostname(), node: process.versions.node, source: data, schemaVersion: summary.schemaVersion, counts: summary.counts, entries: { uploads, releases }, files };
    writeFileSync(join(partial, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { mode: 0o600 });
    writeFileSync(join(partial, 'SHA256SUMS'), files.map((f) => `${f.sha256}  ${f.name}`).join('\n') + '\n', { mode: 0o600 });
    renameSync(partial, final);
    log(`Backup written to ${final} (${files.reduce((a, f) => a + f.bytes, 0)} bytes, ${Date.now() - t0} ms).`);
    const pruned = pruneBackups({ outDir: out, keepDays: Math.min(keepDays, leadRetentionDays(join(final, DB_NAME)) ?? keepDays), now, keep: name });
    if (pruned.length) log(`Deleted ${pruned.length} backup(s) past the retention period: ${pruned.join(', ')}`);
    return { dir: final, manifest, ms: Date.now() - t0, pruned };
  } catch (e) {
    rmSync(partial, { recursive: true, force: true });
    throw e;
  }
}

// Delete ommo-backup-* folders (and pre-rename ones) older than keepDays (by the stamp in the name), and stale .partial folders.
export function pruneBackups({ outDir, keepDays, now = Date.now(), keep = '' }) {
  if (!existsSync(outDir) || !(keepDays > 0)) return [];
  const removed = [];
  for (const f of readdirSync(outDir)) {
    const m = BACKUP_RE.exec(f.replace(/\.partial$/, ''));
    if (!m || f === keep) continue;
    const age = now - stampTime(m[1]);
    if (age > keepDays * DAY || (f.endsWith('.partial') && age > DAY)) { rmSync(join(outDir, f), { recursive: true, force: true }); removed.push(f); }
  }
  return removed;
}

// ---------------------------------------------------------------- verify
export function verifyBackup(dir) {
  const d = resolve(dir);
  let manifest;
  try { manifest = JSON.parse(readFileSync(join(d, 'manifest.json'), 'utf8')); } catch { return { ok: false, problems: [`no readable manifest.json in ${d}`] }; }
  const problems = [];
  if (manifest.format !== BACKUP_FORMAT && manifest.format !== LEGACY_FORMAT) problems.push(`unknown format ${manifest.format}`);
  for (const f of manifest.files || []) {
    const p = join(d, f.name);
    if (!/^[A-Za-z0-9._-]+$/.test(f.name)) { problems.push(`bad file name ${f.name}`); continue; }
    if (!existsSync(p)) { problems.push(`${f.name} is missing`); continue; }
    if (statSync(p).size !== f.bytes) { problems.push(`${f.name}: size ${statSync(p).size}, expected ${f.bytes}`); continue; }
    if (sha256File(p) !== f.sha256) problems.push(`${f.name}: checksum mismatch`);
  }
  if (!(manifest.files || []).some((f) => f.name === DB_NAME || f.name === LEGACY_DB_NAME)) problems.push(`manifest lists no ${DB_NAME}`);
  return { ok: problems.length === 0, problems, manifest };
}

// ---------------------------------------------------------------- restore
// Restores into targetDir. An existing database there is refused unless force; with force, the
// current ommo.db (+ -wal/-shm, or a pre-rename database), uploads/, releases/ and events.jsonl are moved to
// <target>/pre-restore-<stamp>/ first (nothing is deleted). Refused while the live-site lock is held.
export function restoreBackup({ backupDir, targetDir, force = false, now = Date.now(), log = () => {} }) {
  const t0 = Date.now();
  const v = verifyBackup(backupDir);
  if (!v.ok) throw new Error(`Backup failed verification, nothing was changed:\n  ${v.problems.join('\n  ')}`);
  const src = resolve(backupDir);
  const target = resolve(targetDir);
  privateDir(target);
  const holder = readLock(target);
  if (holder && !lockIsStale(holder)) throw new Error(`A publish or build is running against ${target} (${describeLock(holder)}). Stop the server first.`);
  const dbFiles = [DB_NAME, LEGACY_DB_NAME].flatMap((f) => [f, `${f}-wal`, `${f}-shm`]);
  const live = [...dbFiles, 'uploads', 'releases', 'events.jsonl'].filter((f) => existsSync(join(target, f)));
  let movedTo = null;
  const liveDb = [DB_NAME, LEGACY_DB_NAME].find((f) => live.includes(f));
  if (liveDb) {
    if (!force) throw new Error(`${join(target, liveDb)} exists. Stop the server, then run restore again with --force (the current data is moved to ${join(target, 'pre-restore-<time>')}/, not deleted).`);
  }
  if (live.length) {
    movedTo = join(target, `pre-restore-${stamp(now)}`);
    privateDir(movedTo);
    for (const f of live) {
      try { renameSync(join(target, f), join(movedTo, f)); } catch (e) {
        throw new Error(`Could not move ${f} aside (${e.code}). Is the server still running? Files already moved are in ${movedTo}.`);
      }
    }
  }
  // Database first (to a temp name, then rename), then the file trees.
  const srcDb = v.manifest.files.some((x) => x.name === DB_NAME) ? DB_NAME : LEGACY_DB_NAME;   // a pre-rename backup holds the old name
  copyFileSync(join(src, srcDb), join(target, `${DB_NAME}.restoring`));
  renameSync(join(target, `${DB_NAME}.restoring`), join(target, DB_NAME));
  privateFile(join(target, DB_NAME));
  const has = (f) => v.manifest.files.some((x) => x.name === f);
  const uploads = has('uploads.tar') ? tarExtract(join(src, 'uploads.tar'), join(target, 'uploads')) : 0;
  const releases = has('releases.tar') ? tarExtract(join(src, 'releases.tar'), join(target, 'releases')) : 0;
  if (has('events.jsonl')) { cpSync(join(src, 'events.jsonl'), join(target, 'events.jsonl')); privateFile(join(target, 'events.jsonl')); }
  const summary = databaseSummary(join(target, DB_NAME));
  const diffs = Object.entries(v.manifest.counts || {}).filter(([t, n]) => summary.counts[t] !== n).map(([t, n]) => `${t}: ${summary.counts[t]} restored, ${n} in the backup`);
  if (summary.integrity !== 'ok' || diffs.length) throw new Error(`Restored database does not match the backup: ${summary.integrity !== 'ok' ? summary.integrity : diffs.join('; ')}`);
  log(`Restored ${basename(src)} into ${target} in ${Date.now() - t0} ms (${uploads} upload entries, ${releases} release entries).${movedTo ? ` Previous data moved to ${movedTo}.` : ''}`);
  return { target, movedTo, counts: summary.counts, entries: { uploads, releases }, ms: Date.now() - t0 };
}
