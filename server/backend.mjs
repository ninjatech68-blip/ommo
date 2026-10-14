// Shared server state: one database connection, the lead store (CRM adapter),
// the mailer and the daily retention job. Used by the public lead endpoint,
// the admin and the partner portal (server/server.mjs creates it once).
import { join } from 'node:path';
import { rmSync } from 'node:fs';
import { createMailer, mailerConfigFromEnv } from './mailer.mjs';
import { openDb, privateDir } from './db.mjs';
import { createLeadStore, importLeadsJsonl, runRetention, DAY_MS } from './lead-store.mjs';

export function createBackend({ dataDir, contentDir, log = console, mailer, adminBase = process.env.ADMIN_BASE_URL || '', retention = true, now = () => Date.now() } = {}) {
  const repo = openDb({ dataDir, contentDir, now });
  // Upload temp files left by an interrupted request (nothing is uploading while the server starts).
  rmSync(join(dataDir, 'uploads', 'tmp'), { recursive: true, force: true });
  privateDir(join(dataDir, 'uploads'));
  const mail = mailer || createMailer(mailerConfigFromEnv());
  const leadStore = createLeadStore({ repo, mailer: mail, adminBase, log });
  let timer = null;
  try {
    const r = importLeadsJsonl(repo, dataDir, { now: now() });
    if (r.archive) log.log?.(`[leads] ${r.already ? 'leads.jsonl was already imported; not imported again' : `imported ${r.imported} lead(s) from leads.jsonl`}; file moved to ${join('backups', r.archive)} (deleted by retention)`);
  } catch (e) { log.error?.(`[leads] leads.jsonl import failed: ${e.message}`); }
  const retentionRun = () => {
    try { const r = runRetention(repo, { now: now(), dataDir }); if (r.deleted) log.log?.(`[leads] retention: deleted ${r.deleted} lead(s) older than ${r.days} days`); return r; } catch (e) { log.error?.(`[leads] retention failed: ${e.message}`); return null; }
  };
  if (retention) {
    retentionRun();
    timer = setInterval(retentionRun, DAY_MS);
    timer.unref();
  }
  return {
    repo, mailer: mail, leadStore, dataDir, uploadsDir: join(dataDir, 'uploads'),
    runRetention: retentionRun,
    close() { if (timer) clearInterval(timer); repo.close(); },
  };
}
