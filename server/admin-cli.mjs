// Admin and operations from the command line.
//
//   node server/admin-cli.mjs create-admin --email admin@example.com --name "Admin" [--role editor]
//   node server/admin-cli.mjs reset-password --email admin@example.com
//   node server/admin-cli.mjs list-users
//   node server/admin-cli.mjs purge-sessions [--admins | --partners]     sign everyone out (default: both)
//   node server/admin-cli.mjs disable-partner --username <name>          block a partner and end their sessions
//   node server/admin-cli.mjs backup [--out <dir>] [--keep-days <n>]      see server/backup.mjs
//   node server/admin-cli.mjs verify <backupDir>
//   node server/admin-cli.mjs restore <backupDir> [--target <dataDir>] [--force]
//
// Uses DATA_DIR (default local-data/). A random one-time password is printed
// once; the user must change it at first sign-in. It is never written to disk.
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.mjs';
import { hashPassword, generatePassword } from './auth.mjs';
import { createBackup, verifyBackup, restoreBackup } from './backup.mjs';
import { assertRuntime } from './runtime-check.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const FLAGS = new Set(['force', 'admins', 'partners']);
function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) out[k] = v;
      else if (FLAGS.has(k)) out[k] = true;
      else out[k] = argv[++i];
    } else out._.push(a);
  }
  return out;
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COMMANDS = ['create-admin', 'reset-password', 'list-users', 'purge-sessions', 'disable-partner', 'backup', 'verify', 'restore'];
const USAGE = [
  'Usage:',
  '  node server/admin-cli.mjs create-admin --email <email> --name <name> [--role editor]',
  '  node server/admin-cli.mjs reset-password --email <email>',
  '  node server/admin-cli.mjs list-users',
  '  node server/admin-cli.mjs purge-sessions [--admins | --partners]',
  '  node server/admin-cli.mjs disable-partner --username <name>',
  '  node server/admin-cli.mjs backup [--out <dir>] [--keep-days <n>]',
  '  node server/admin-cli.mjs verify <backupDir>',
  '  node server/admin-cli.mjs restore <backupDir> [--target <dataDir>] [--force]',
  'DATA_DIR selects the data folder (default local-data/).',
].join('\n');

export async function run(argv, { dataDir = process.env.DATA_DIR || join(ROOT, 'local-data'), out = console } = {}) {
  const a = args(argv);
  const cmd = a._[0];
  if (!COMMANDS.includes(cmd)) { out.error(USAGE); return 1; }

  // Backup commands never open a database read-write, so no migration runs against a backup source.
  if (cmd === 'backup') {
    const keepDays = a['keep-days'] === undefined ? 30 : parseInt(a['keep-days'], 10);
    if (!(keepDays >= 1)) { out.error('--keep-days must be a whole number of days (1 or more).'); return 1; }
    try {
      const r = createBackup({ dataDir, outDir: a.out ? resolve(String(a.out)) : undefined, keepDays, log: (m) => out.log(m) });
      out.log(`Rows: ${Object.entries(r.manifest.counts).map(([t, n]) => `${t} ${n}`).join(', ')}`);
      return 0;
    } catch (e) { out.error(`Backup failed: ${e.message}`); return 2; }
  }
  if (cmd === 'verify') {
    if (!a._[1]) { out.error('Give the backup folder: verify <backupDir>'); return 1; }
    const v = verifyBackup(a._[1]);
    if (!v.ok) { out.error(`Backup is NOT valid:\n  ${v.problems.join('\n  ')}`); return 2; }
    out.log(`Backup OK: ${v.manifest.files.length} files match their checksums (created ${v.manifest.createdAt}, schema v${v.manifest.schemaVersion}).`);
    return 0;
  }
  if (cmd === 'restore') {
    if (!a._[1]) { out.error('Give the backup folder: restore <backupDir> [--target <dataDir>] [--force]'); return 1; }
    try {
      restoreBackup({ backupDir: a._[1], targetDir: a.target ? resolve(String(a.target)) : dataDir, force: !!a.force, log: (m) => out.log(m) });
      out.log('Next: start the server, then rebuild the live site from the restored content (node src/build.mjs --production), or roll back to the latest release in Admin > Publish.');
      return 0;
    } catch (e) { out.error(e.message); return 2; }
  }

  const repo = openDb({ dataDir, contentDir: join(ROOT, 'content') });
  try {
    if (cmd === 'list-users') {
      for (const u of repo.users.list()) out.log(`${u.id}\t${u.email}\t${u.name}\t${u.role}${u.must_change_password ? '\t(must change password)' : ''}`);
      return 0;
    }
    if (cmd === 'purge-sessions') {
      const both = !a.admins && !a.partners;
      let n = 0;
      if (both || a.admins) for (const u of repo.users.list()) n += Number(repo.sessions.deleteForUser(u.id).changes || 0);
      if (both || a.partners) for (const p of repo.partners.list()) n += Number(repo.partnerSessions.deleteForUser(p.id).changes || 0);
      const scope = both ? 'all' : a.admins ? 'admins' : 'partners';
      repo.audit.add({ action: 'sessions.purge', entityType: 'session', entityId: scope, diff: { deleted: n, via: 'cli' } });
      out.log(`Signed out ${n} session(s) (${scope}).`);
      return 0;
    }
    if (cmd === 'disable-partner') {
      const p = repo.partners.byUsername(a.username);
      if (!p) { out.error(`No partner with username ${a.username || '(none given)'}.`); return 1; }
      repo.tx(() => { repo.partners.update(p.id, { active: false }); repo.partnerSessions.deleteForUser(p.id); });
      repo.audit.add({ action: 'partner.update', entityType: 'partner', entityId: p.id, diff: { active: false, via: 'cli' } });
      out.log(`Partner ${p.username} is disabled and signed out. Re-enable it in Admin > Partners.`);
      return 0;
    }
    const email = String(a.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) { out.error('A valid --email is required.'); return 1; }
    const password = generatePassword();
    if (cmd === 'create-admin') {
      const name = String(a.name || '').trim();
      if (!name) { out.error('--name is required.'); return 1; }
      if (repo.users.byEmail(email)) { out.error(`An account for ${email} already exists. Use reset-password.`); return 1; }
      const role = a.role === 'editor' ? 'editor' : 'admin';
      const id = repo.users.create({ email, name, role, passwordHash: await hashPassword(password), mustChangePassword: true });
      repo.audit.add({ action: 'user.create', entityType: 'user', entityId: id, diff: { email, role, via: 'cli' } });
      out.log(`Created ${role} ${email} (database: ${repo.path}).`);
    } else {
      const user = repo.users.byEmail(email);
      if (!user) { out.error(`No account for ${email}.`); return 1; }
      repo.users.setPassword(user.id, await hashPassword(password), true);
      repo.sessions.deleteForUser(user.id);
      repo.audit.add({ userId: null, action: 'password.reset', entityType: 'user', entityId: user.id, diff: { via: 'cli' } });
      out.log(`Reset the password for ${email}; their sessions were signed out.`);
    }
    out.log(`One-time password (shown once, must be changed at first sign-in): ${password}`);
    return 0;
  } finally { repo.close(); }
}

const samePath = (x, y) => (process.platform === 'win32' ? x.toLowerCase() === y.toLowerCase() : x === y);
const isMain = !!process.argv[1] && samePath(resolve(process.argv[1]), fileURLToPath(import.meta.url));
if (isMain) {
  assertRuntime();
  run(process.argv.slice(2)).then((code) => process.exit(code), (e) => { console.error(e.message); process.exit(1); });
}
