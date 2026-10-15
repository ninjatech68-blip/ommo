// Where the build reads content from (single source of truth).
//
//   CONTENT_DIR=<dir>      that folder (the admin publish pipeline exports drafts there)
//   otherwise              the PUBLISHED documents in DATA_DIR/ommo.db when it exists and
//                          holds content (what the admin last published), else content/*.json
//   CONTENT_SOURCE=files   force content/*.json (the seed for a fresh install, and tests)
//   CONTENT_SOURCE=db      require the database (fail if it is missing or empty)
//
// The database is opened without running migrations and nothing is written to it.
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, writeFileSync, readdirSync, copyFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { resolveDbFile } from './db-file.mjs';

// Published docs from the database, or null when there is no database or no content in it.
export function publishedDocs(dbFile) {
  if (!existsSync(dbFile)) return null;
  const db = new DatabaseSync(dbFile);
  try {
    db.exec('PRAGMA busy_timeout = 5000');
    const has = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'content_docs'").get();
    if (!has) return null;
    const rows = db.prepare('SELECT key, published_json FROM content_docs ORDER BY key').all();
    if (!rows.length) return null;
    return Object.fromEntries(rows.map((r) => [r.key, JSON.parse(r.published_json)]));
  } finally { db.close(); }
}

// Hidden (unpublished / archived) case studies never reach the build; admin-only keys are dropped.
const publicCases = (cases) => (cases || []).filter((k) => !['unpublished', 'archived'].includes(k?.adminStatus)).map((k) => { const { adminStatus, ...rest } = k; return rest; });

export function resolveContentSource({ root, env = process.env }) {
  const seed = join(root, 'content');
  if (env.CONTENT_DIR) return { dir: resolve(env.CONTENT_DIR), label: `directory ${resolve(env.CONTENT_DIR)}`, kind: 'dir' };
  const mode = (env.CONTENT_SOURCE || 'auto').toLowerCase();
  if (!['auto', 'db', 'files'].includes(mode)) throw new Error(`CONTENT_SOURCE must be auto, db or files (got "${env.CONTENT_SOURCE}")`);
  if (mode === 'files') return { dir: seed, label: 'files (content/*.json, CONTENT_SOURCE=files)', kind: 'files' };
  const dataDir = resolve(env.DATA_DIR || join(root, 'local-data'));
  const dbFile = resolveDbFile(dataDir, { writer: false });
  const docs = publishedDocs(dbFile);
  if (!docs) {
    if (mode === 'db') throw new Error(`CONTENT_SOURCE=db but ${dbFile} has no content. Start the server (or run the admin CLI) once to import content/.`);
    return { dir: seed, label: 'files (content/*.json; no admin database yet)', kind: 'files' };
  }
  const dir = join(tmpdir(), `ommo-content-${process.pid}-${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  for (const [key, value] of Object.entries(docs)) {
    if (!/^[a-z0-9-]+$/.test(key)) continue;
    writeFileSync(join(dir, `${key}.json`), JSON.stringify(key === 'case-studies' ? publicCases(value) : value, null, 2) + '\n');
  }
  // A content file added to the code after the database was created is read from content/.
  const missing = readdirSync(seed).filter((f) => f.endsWith('.json') && !existsSync(join(dir, f)));
  for (const f of missing) copyFileSync(join(seed, f), join(dir, f));
  return {
    dir, kind: 'db', dataDir, missing,
    label: `database (published) ${dbFile}${missing.length ? `; from content/: ${missing.join(', ')}` : ''}`,
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}
