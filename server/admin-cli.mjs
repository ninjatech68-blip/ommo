// Admin account management from the command line.
//
//   node server/admin-cli.mjs create-admin --email admin@example.com --name "Admin" [--role editor]
//   node server/admin-cli.mjs reset-password --email admin@example.com
//   node server/admin-cli.mjs list-users
//
// Uses DATA_DIR (default local-data/). A random one-time password is printed
// once; the user must change it at first sign-in. It is never written to disk.
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.mjs';
import { hashPassword, generatePassword } from './auth.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const [k, v] = a.slice(2).split('='); out[k] = v ?? argv[++i]; } else out._.push(a);
  }
  return out;
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function run(argv, { dataDir = process.env.DATA_DIR || join(ROOT, 'local-data'), out = console } = {}) {
  const a = args(argv);
  const cmd = a._[0];
  const usage = 'Usage:\n  node server/admin-cli.mjs create-admin --email <email> --name <name> [--role editor]\n  node server/admin-cli.mjs reset-password --email <email>\n  node server/admin-cli.mjs list-users';
  if (!['create-admin', 'reset-password', 'list-users'].includes(cmd)) { out.error(usage); return 1; }
  const repo = openDb({ dataDir, contentDir: join(ROOT, 'content') });
  try {
    if (cmd === 'list-users') {
      for (const u of repo.users.list()) out.log(`${u.id}\t${u.email}\t${u.name}\t${u.role}${u.must_change_password ? '\t(must change password)' : ''}`);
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
if (isMain) run(process.argv.slice(2)).then((code) => process.exit(code), (e) => { console.error(e.message); process.exit(1); });
