// Two-step verification from the command line (server/mfa.mjs).
//
//   node server/mfa-cli.mjs status --email admin@example.com
//   node server/mfa-cli.mjs reset  --email admin@example.com
//
// `reset` turns two-step verification off for a user who lost their authenticator and
// their recovery codes, and signs out their sessions. If Admins must use it, they set it
// up again at the next sign-in. Uses DATA_DIR (default local-data/). Every reset is audited.
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.mjs';
import { createMfa } from './mfa.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export async function run(argv, { dataDir = process.env.DATA_DIR || join(ROOT, 'local-data'), out = console } = {}) {
  const cmd = argv[0];
  const i = argv.indexOf('--email');
  const email = String((i !== -1 ? argv[i + 1] : argv.find((a) => a.startsWith('--email='))?.slice(8)) || '').trim().toLowerCase();
  const usage = 'Usage:\n  node server/mfa-cli.mjs status --email <email>\n  node server/mfa-cli.mjs reset --email <email>';
  if (!['status', 'reset'].includes(cmd) || !email) { out.error(usage); return 1; }
  const repo = openDb({ dataDir, contentDir: join(ROOT, 'content') });
  try {
    const user = repo.users.byEmail(email);
    if (!user) { out.error(`No account for ${email}.`); return 1; }
    const mfa = createMfa({ repo });
    const s = mfa.status(user.id);
    if (cmd === 'status') { out.log(`${email}: two-step verification ${s.enabled ? `on (${s.recoveryLeft} recovery codes left)` : 'off'}.`); return 0; }
    mfa.disable(user.id);
    repo.sessions.deleteForUser(user.id);
    repo.audit.add({ userId: null, action: 'mfa.reset', entityType: 'user', entityId: user.id, diff: { via: 'cli', wasEnabled: s.enabled } });
    out.log(`Two-step verification reset for ${email}; their sessions were signed out.`);
    return 0;
  } finally { repo.close(); }
}

const samePath = (x, y) => (process.platform === 'win32' ? x.toLowerCase() === y.toLowerCase() : x === y);
const isMain = !!process.argv[1] && samePath(resolve(process.argv[1]), fileURLToPath(import.meta.url));
if (isMain) run(process.argv.slice(2)).then((code) => process.exit(code), (e) => { console.error(e.message); process.exit(1); });
