// Privacy wording shared by the public forms (build time) and the server (Sprint 3, privacy audit P1-2, P1-4).
//
//   leadRetentionDays()   lead retention in days, as set in Admin › Settings (DATA_DIR/ommo.db, read-only),
//                         LEAD_RETENTION_DAYS when set, else 365. Read once per build.
//   SENSITIVE_NOTICE      shown to a visitor whose message looks like an adverse event or health data.
import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FREE_TEXT_NOTICE } from './form-schema.mjs';
import { resolveDbFile } from './db-file.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DEFAULT_LEAD_RETENTION_DAYS = 365;
const valid = (n) => Number.isInteger(n) && n >= 1 && n <= 3650;

// The first sentence is ours; the rest is the site's existing free-text notice, word for word.
export const SENSITIVE_NOTICE = `Your message may mention a side effect or health information. We have received it, but this form cannot be used to report side effects. ${FREE_TEXT_NOTICE}`;

let cached = null;
export function leadRetentionDays({ env = process.env, fresh = false } = {}) {
  if (cached != null && !fresh) return cached;
  let days = DEFAULT_LEAD_RETENTION_DAYS;
  const fromEnv = parseInt(env.LEAD_RETENTION_DAYS || '', 10);
  if (valid(fromEnv)) days = fromEnv;
  else {
    const file = resolveDbFile(resolve(env.DATA_DIR || join(ROOT, 'local-data')), { writer: false });
    if (existsSync(file)) {
      let db = null;
      try {
        db = new DatabaseSync(file, { readOnly: true });
        db.exec('PRAGMA busy_timeout = 2000');
        const has = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'settings'").get();
        const v = has ? parseInt(db.prepare("SELECT value FROM settings WHERE key = 'lead_retention_days'").get()?.value || '', 10) : NaN;
        if (valid(v)) days = v;
      } catch { /* unreadable or locked: the default applies */ } finally { try { db?.close(); } catch { /* closed */ } }
    }
  }
  cached = days;
  return days;
}
