// Data layer for the admin backend. One module owns every SQL statement, so the
// store can move from SQLite (node:sqlite, built in) to PostgreSQL later by
// re-implementing this repository API; callers never see SQL.
//
//   const repo = openDb({ dataDir, contentDir });   // DATA_DIR/oco.db, WAL mode, migrations applied
//   repo.users.byEmail('a@b.c'); repo.content.saveDraft('case-studies', [...], userId); ...
//
// Times are stored as integer milliseconds since the epoch.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readdirSync, readFileSync, chmodSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// Versioned migrations: append only. Each runs once inside a transaction.
const MIGRATIONS = [
  {
    version: 1,
    name: 'initial schema',
    sql: `
      CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'editor')),
        password_hash TEXT NOT NULL,
        must_change_password INTEGER NOT NULL DEFAULT 1,
        failed_attempts INTEGER NOT NULL DEFAULT 0,
        locked_until INTEGER,
        created_at INTEGER NOT NULL,
        last_login_at INTEGER
      );
      CREATE TABLE sessions (
        id_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        csrf TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        last_seen_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        ip TEXT,
        ua TEXT
      );
      CREATE INDEX sessions_user ON sessions(user_id);
      CREATE TABLE audit_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        action TEXT NOT NULL,
        entity_type TEXT,
        entity_id TEXT,
        diff_json TEXT,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX audit_created ON audit_log(created_at);
      CREATE TABLE content_docs (
        key TEXT PRIMARY KEY,
        draft_json TEXT NOT NULL,
        published_json TEXT NOT NULL,
        updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        updated_at INTEGER NOT NULL,
        published_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        published_at INTEGER,
        version INTEGER NOT NULL DEFAULT 1
      );
      CREATE TABLE publish_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at INTEGER NOT NULL,
        note TEXT,
        snapshot_dir TEXT,
        status TEXT NOT NULL,
        kind TEXT NOT NULL DEFAULT 'publish',
        error TEXT
      );
      CREATE TABLE settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `,
  },
  {
    version: 2,
    name: 'leads, outbox, partner portal, media',
    sql: `
      CREATE TABLE leads (
        id TEXT PRIMARY KEY,
        reference TEXT NOT NULL UNIQUE,
        form_type TEXT NOT NULL,
        route TEXT NOT NULL,
        offer_group TEXT,
        grade TEXT,
        score INTEGER,
        nurture INTEGER NOT NULL DEFAULT 0,
        suspect INTEGER NOT NULL DEFAULT 0,
        email TEXT,
        company TEXT,
        full_name TEXT,
        data_json TEXT NOT NULL,
        consent_json TEXT NOT NULL,
        source_json TEXT NOT NULL,
        spam_json TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed', 'spam')),
        notes TEXT NOT NULL DEFAULT '',
        legal_hold INTEGER NOT NULL DEFAULT 0,
        imported_from TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX leads_created ON leads(created_at);
      CREATE INDEX leads_status ON leads(status);
      CREATE TABLE outbox (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        kind TEXT NOT NULL,
        to_addr TEXT,
        subject TEXT NOT NULL,
        body TEXT NOT NULL,
        ref TEXT,
        status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'not_configured', 'no_recipient')),
        error TEXT,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX outbox_created ON outbox(created_at);
      CREATE TABLE partners (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        organisation TEXT NOT NULL DEFAULT '',
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        active INTEGER NOT NULL DEFAULT 1,
        expires_at INTEGER,
        must_change_password INTEGER NOT NULL DEFAULT 0,
        failed_attempts INTEGER NOT NULL DEFAULT 0,
        locked_until INTEGER,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at INTEGER NOT NULL,
        last_login_at INTEGER
      );
      CREATE TABLE partner_sessions (
        id_hash TEXT PRIMARY KEY,
        partner_id INTEGER NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
        csrf TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        last_seen_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        ip TEXT,
        ua TEXT
      );
      CREATE INDEX partner_sessions_partner ON partner_sessions(partner_id);
      CREATE TABLE partner_resources (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('deck', 'demo', 'document', 'other')),
        description TEXT NOT NULL DEFAULT '',
        kind TEXT NOT NULL CHECK (kind IN ('file', 'link')),
        url TEXT,
        file_path TEXT,
        original_name TEXT,
        mime TEXT,
        size INTEGER,
        sha256 TEXT,
        visible INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE partner_resource_access (
        partner_id INTEGER NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
        resource_id INTEGER NOT NULL REFERENCES partner_resources(id) ON DELETE CASCADE,
        PRIMARY KEY (partner_id, resource_id)
      );
      CREATE TABLE partner_access_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        partner_id INTEGER REFERENCES partners(id) ON DELETE SET NULL,
        resource_id INTEGER REFERENCES partner_resources(id) ON DELETE SET NULL,
        action TEXT NOT NULL,
        ip TEXT,
        ua TEXT,
        at INTEGER NOT NULL
      );
      CREATE INDEX partner_access_log_at ON partner_access_log(at);
      CREATE TABLE media (
        id TEXT PRIMARY KEY,
        file_name TEXT NOT NULL,
        original_name TEXT,
        mime TEXT NOT NULL,
        size INTEGER NOT NULL,
        sha256 TEXT NOT NULL,
        width INTEGER,
        height INTEGER,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at INTEGER NOT NULL
      );
    `,
  },
];

const row = (r) => (r ? { ...r } : null);

// Private storage (security review SR-02): DATA_DIR holds PII (leads), password hashes and
// private uploads, so it is created owner-only (0700) and the database files are 0600.
// POSIX only; on Windows the folder inherits the ACL of its parent (keep it in a private profile folder).
export function privateDir(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (process.platform !== 'win32') { try { chmodSync(dir, 0o700); } catch { /* not the owner: leave as is */ } }
  return dir;
}
export function privateFile(file) {
  if (process.platform !== 'win32' && existsSync(file)) { try { chmodSync(file, 0o600); } catch { /* not the owner */ } }
}

export function openDb({ dataDir, file, contentDir, now = () => Date.now() } = {}) {
  let path = file;
  if (!path) {
    if (!dataDir) throw new Error('openDb: dataDir or file is required');
    privateDir(dataDir);
    path = join(dataDir, 'oco.db');
  }
  const db = new DatabaseSync(path);
  if (path !== ':memory:') { db.exec('PRAGMA journal_mode = WAL'); for (const f of [path, `${path}-wal`, `${path}-shm`]) privateFile(f); }
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL');

  // Re-entrant transactions: the outermost call opens BEGIN IMMEDIATE; a nested call (a repo helper
  // such as partnerAccess.setForPartner used inside a route's tx) becomes a SAVEPOINT, so an inner
  // failure rolls back only its own work and the outer caller decides. SQLite rejects a nested BEGIN
  // ("cannot start a transaction within a transaction"), which made partner and resource edits 500.
  let txDepth = 0;
  const tx = (fn) => {
    if (txDepth > 0) {
      const sp = `sp_${txDepth}`;
      db.exec(`SAVEPOINT ${sp}`);
      txDepth++;
      try { const out = fn(); txDepth--; db.exec(`RELEASE ${sp}`); return out; } catch (e) {
        txDepth--;
        try { db.exec(`ROLLBACK TO ${sp}`); db.exec(`RELEASE ${sp}`); } catch { /* outer rollback will clean up */ }
        throw e;
      }
    }
    db.exec('BEGIN IMMEDIATE');
    txDepth = 1;
    try { const out = fn(); txDepth = 0; db.exec('COMMIT'); return out; } catch (e) { txDepth = 0; try { db.exec('ROLLBACK'); } catch { /* already rolled back */ } throw e; }
  };

  // ---------------------------------------------------------------- migrations
  db.exec('CREATE TABLE IF NOT EXISTS migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at INTEGER NOT NULL)');
  const applied = new Set(db.prepare('SELECT version FROM migrations').all().map((r) => r.version));
  for (const m of MIGRATIONS) {
    if (applied.has(m.version)) continue;
    tx(() => {
      db.exec(m.sql);
      db.prepare('INSERT INTO migrations (version, name, applied_at) VALUES (?, ?, ?)').run(m.version, m.name, now());
    });
  }

  const q = (sql) => db.prepare(sql);

  const users = {
    create({ email, name, role = 'admin', passwordHash, mustChangePassword = true }) {
      const r = q('INSERT INTO users (email, name, role, password_hash, must_change_password, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(String(email).trim().toLowerCase(), name, role, passwordHash, mustChangePassword ? 1 : 0, now());
      return Number(r.lastInsertRowid);
    },
    byEmail: (email) => row(q('SELECT * FROM users WHERE email = ?').get(String(email || '').trim().toLowerCase())),
    byId: (id) => row(q('SELECT * FROM users WHERE id = ?').get(id)),
    list: () => q('SELECT id, email, name, role, must_change_password, locked_until, created_at, last_login_at FROM users ORDER BY id').all().map(row),
    count: () => q('SELECT COUNT(*) AS n FROM users').get().n,
    setPassword(id, passwordHash, mustChangePassword) {
      q('UPDATE users SET password_hash = ?, must_change_password = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?').run(passwordHash, mustChangePassword ? 1 : 0, id);
    },
    recordFailure(id, lockUntil) {
      if (lockUntil) q('UPDATE users SET failed_attempts = 0, locked_until = ? WHERE id = ?').run(lockUntil, id);
      else q('UPDATE users SET failed_attempts = failed_attempts + 1 WHERE id = ?').run(id);
      return users.byId(id);
    },
    recordLogin(id) { q('UPDATE users SET failed_attempts = 0, locked_until = NULL, last_login_at = ? WHERE id = ?').run(now(), id); },
  };

  const sessions = {
    create({ idHash, userId, csrf, expiresAt, ip, ua }) {
      const t = now();
      q('INSERT INTO sessions (id_hash, user_id, csrf, created_at, last_seen_at, expires_at, ip, ua) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(idHash, userId, csrf, t, t, expiresAt, ip || null, ua ? String(ua).slice(0, 300) : null);
    },
    get: (idHash) => row(q('SELECT * FROM sessions WHERE id_hash = ?').get(idHash)),
    touch: (idHash, t) => q('UPDATE sessions SET last_seen_at = ? WHERE id_hash = ?').run(t, idHash),
    delete: (idHash) => q('DELETE FROM sessions WHERE id_hash = ?').run(idHash),
    deleteForUser: (userId, exceptHash = '') => q('DELETE FROM sessions WHERE user_id = ? AND id_hash <> ?').run(userId, exceptHash),
    purge: (t, idleMs) => q('DELETE FROM sessions WHERE expires_at <= ? OR last_seen_at <= ?').run(t, t - idleMs),
    count: () => q('SELECT COUNT(*) AS n FROM sessions').get().n,
  };

  const audit = {
    add({ userId = null, action, entityType = null, entityId = null, diff = null }) {
      q('INSERT INTO audit_log (user_id, action, entity_type, entity_id, diff_json, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(userId, action, entityType, entityId == null ? null : String(entityId), diff == null ? null : JSON.stringify(diff), now());
    },
    list({ limit = 50, offset = 0, action = '' } = {}) {
      const where = action ? 'WHERE a.action LIKE ?' : '';
      const args = action ? [`${action}%`, limit, offset] : [limit, offset];
      return q(`SELECT a.*, u.email AS user_email, u.name AS user_name FROM audit_log a LEFT JOIN users u ON u.id = a.user_id ${where} ORDER BY a.id DESC LIMIT ? OFFSET ?`).all(...args).map(row);
    },
    count: () => q('SELECT COUNT(*) AS n FROM audit_log').get().n,
  };

  const parse = (r) => (r ? { ...r, draft: JSON.parse(r.draft_json), published: JSON.parse(r.published_json) } : null);
  const content = {
    keys: () => q('SELECT key FROM content_docs ORDER BY key').all().map((r) => r.key),
    count: () => q('SELECT COUNT(*) AS n FROM content_docs').get().n,
    get: (key) => parse(q('SELECT * FROM content_docs WHERE key = ?').get(key)),
    all: () => q('SELECT * FROM content_docs ORDER BY key').all().map(parse),
    // Keys whose draft differs from what is live.
    pending: () => q('SELECT key, updated_at, updated_by FROM content_docs WHERE draft_json <> published_json ORDER BY key').all().map(row),
    insert(key, value) {
      const json = JSON.stringify(value);
      q('INSERT INTO content_docs (key, draft_json, published_json, updated_at, published_at, version) VALUES (?, ?, ?, ?, ?, 1)').run(key, json, json, now(), now());
    },
    saveDraft(key, value, userId) {
      const r = q('UPDATE content_docs SET draft_json = ?, updated_by = ?, updated_at = ?, version = version + 1 WHERE key = ?').run(JSON.stringify(value), userId, now(), key);
      if (!r.changes) throw new Error(`unknown content doc ${key}`);
    },
    // Make every draft live (called after a successful build).
    publishAll(userId) { q('UPDATE content_docs SET published_json = draft_json, published_by = ?, published_at = ? WHERE draft_json <> published_json').run(userId, now()); },
    setPublished(key, value, userId, alsoDraft) {
      const json = JSON.stringify(value);
      if (alsoDraft) q('UPDATE content_docs SET published_json = ?, draft_json = ?, published_by = ?, published_at = ?, updated_by = ?, updated_at = ?, version = version + 1 WHERE key = ?').run(json, json, userId, now(), userId, now(), key);
      else q('UPDATE content_docs SET published_json = ?, published_by = ?, published_at = ? WHERE key = ?').run(json, userId, now(), key);
    },
  };

  const publishes = {
    add({ userId, note = '', snapshotDir = null, status, kind = 'publish', error = null }) {
      return Number(q('INSERT INTO publish_history (user_id, created_at, note, snapshot_dir, status, kind, error) VALUES (?, ?, ?, ?, ?, ?, ?)').run(userId, now(), note, snapshotDir, status, kind, error).lastInsertRowid);
    },
    update(id, fields) {
      for (const [k, v] of Object.entries(fields)) {
        if (!['status', 'snapshot_dir', 'error', 'note'].includes(k)) throw new Error(`publishes.update: ${k}`);
        q(`UPDATE publish_history SET ${k} = ? WHERE id = ?`).run(v, id);
      }
    },
    get: (id) => row(q('SELECT p.*, u.email AS user_email FROM publish_history p LEFT JOIN users u ON u.id = p.user_id WHERE p.id = ?').get(id)),
    list: (limit = 20) => q('SELECT p.*, u.email AS user_email, u.name AS user_name FROM publish_history p LEFT JOIN users u ON u.id = p.user_id ORDER BY p.id DESC LIMIT ?').all(limit).map(row),
    lastLive: () => row(q("SELECT p.*, u.email AS user_email, u.name AS user_name FROM publish_history p LEFT JOIN users u ON u.id = p.user_id WHERE p.status IN ('live', 'superseded') ORDER BY p.id DESC LIMIT 1").get()),
    markSuperseded: () => q("UPDATE publish_history SET status = 'superseded' WHERE status = 'live'").run(),
  };

  const settings = {
    get: (key) => q('SELECT value FROM settings WHERE key = ?').get(key)?.value ?? null,
    set: (key, value) => q('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, String(value)),
  };

  // ---------------------------------------------------------------- leads
  const LEAD_STATUSES = ['new', 'contacted', 'closed', 'spam'];
  const leadWhere = (f = {}) => {
    const where = []; const args = [];
    if (f.form) { where.push('form_type = ?'); args.push(f.form); }
    if (f.group) { where.push("(',' || IFNULL(offer_group, '') || ',') LIKE ?"); args.push(`%,${f.group},%`); }
    if (f.status) { where.push('status = ?'); args.push(f.status); }
    if (f.from != null) { where.push('created_at >= ?'); args.push(f.from); }
    if (f.to != null) { where.push('created_at < ?'); args.push(f.to); }
    if (f.q) {
      const like = `%${String(f.q).replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      where.push("(reference LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR company LIKE ? ESCAPE '\\' OR full_name LIKE ? ESCAPE '\\')");
      args.push(like, like, like, like);
    }
    return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', args };
  };
  const leadRecord = (r) => (r ? {
    id: r.id, reference: r.reference, receivedAt: new Date(r.created_at).toISOString(), formType: r.form_type, route: r.route,
    ...(r.offer_group ? { offerGroup: r.offer_group } : {}),
    nurture: !!r.nurture, score: r.score, grade: r.grade,
    data: JSON.parse(r.data_json), consent: JSON.parse(r.consent_json), source: JSON.parse(r.source_json), spam: JSON.parse(r.spam_json),
    status: r.status, notes: r.notes, legalHold: !!r.legal_hold, importedFrom: r.imported_from, createdAt: r.created_at, updatedAt: r.updated_at,
  } : null);
  const leads = {
    STATUSES: LEAD_STATUSES,
    // Insert a lead record (server/leads.mjs shape). Returns false when the reference already exists.
    insert(rec, { importedFrom = null } = {}) {
      const created = Date.parse(rec.receivedAt) || now();
      const d = rec.data || {};
      const r = q(`INSERT OR IGNORE INTO leads (id, reference, form_type, route, offer_group, grade, score, nurture, suspect, email, company, full_name,
        data_json, consent_json, source_json, spam_json, status, notes, imported_from, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(String(rec.id), String(rec.reference), String(rec.formType), String(rec.route), rec.offerGroup || null, rec.grade ?? null, Number.isFinite(rec.score) ? rec.score : null,
          rec.nurture ? 1 : 0, rec.spam?.suspect ? 1 : 0, d.email ? String(d.email).slice(0, 254) : null, d.company ? String(d.company).slice(0, 200) : null, d.fullName ? String(d.fullName).slice(0, 200) : null,
          JSON.stringify(d), JSON.stringify(rec.consent || {}), JSON.stringify(rec.source || {}), JSON.stringify(rec.spam || {}),
          LEAD_STATUSES.includes(rec.status) ? rec.status : 'new', String(rec.notes || ''), importedFrom, created, now());
      return r.changes > 0;
    },
    get: (id) => leadRecord(q('SELECT * FROM leads WHERE id = ?').get(String(id))),
    byReference: (ref) => leadRecord(q('SELECT * FROM leads WHERE reference = ?').get(String(ref))),
    list(filters = {}, { limit = 50, offset = 0, order = 'DESC' } = {}) {
      const { sql, args } = leadWhere(filters);
      return q(`SELECT * FROM leads ${sql} ORDER BY created_at ${order === 'ASC' ? 'ASC' : 'DESC'}, rowid ${order === 'ASC' ? 'ASC' : 'DESC'} LIMIT ? OFFSET ?`).all(...args, limit, offset).map(leadRecord);
    },
    count(filters = {}) { const { sql, args } = leadWhere(filters); return q(`SELECT COUNT(*) AS n FROM leads ${sql}`).get(...args).n; },
    countByStatus: () => Object.fromEntries(q('SELECT status, COUNT(*) AS n FROM leads GROUP BY status').all().map((r) => [r.status, r.n])),
    update(id, fields) {
      const cols = { status: 'status', notes: 'notes', legalHold: 'legal_hold' };
      for (const [k, v] of Object.entries(fields)) {
        if (!cols[k]) throw new Error(`leads.update: ${k}`);
        if (k === 'status' && !LEAD_STATUSES.includes(v)) throw new Error('leads.update: bad status');
        q(`UPDATE leads SET ${cols[k]} = ?, updated_at = ? WHERE id = ?`).run(k === 'legalHold' ? (v ? 1 : 0) : String(v), now(), String(id));
      }
    },
    delete: (id) => q('DELETE FROM leads WHERE id = ?').run(String(id)).changes > 0,
    // Retention: delete leads created before `cutoff` (legal hold excepted). Returns the deleted references.
    deleteOlderThan(cutoff) {
      return tx(() => {
        const refs = q('SELECT reference FROM leads WHERE created_at < ? AND legal_hold = 0').all(cutoff).map((r) => r.reference);
        if (refs.length) q('DELETE FROM leads WHERE created_at < ? AND legal_hold = 0').run(cutoff);
        return refs;
      });
    },
  };

  const outbox = {
    add({ kind, to = null, subject, body, ref = null, status, error = null }) {
      return Number(q('INSERT INTO outbox (kind, to_addr, subject, body, ref, status, error, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(kind, to, subject, body, ref, status, error, now()).lastInsertRowid);
    },
    list: (limit = 50) => q('SELECT * FROM outbox ORDER BY id DESC LIMIT ?').all(limit).map(row),
    count: () => q('SELECT COUNT(*) AS n FROM outbox').get().n,
    purgeOlderThan: (cutoff) => q('DELETE FROM outbox WHERE created_at < ?').run(cutoff).changes,
  };

  // ---------------------------------------------------------------- partner portal
  const PARTNER_COLS = 'id, name, organisation, username, active, expires_at, must_change_password, failed_attempts, locked_until, created_by, created_at, last_login_at';
  const partners = {
    create({ name, organisation = '', username, passwordHash, expiresAt = null, createdBy = null, mustChangePassword = false }) {
      return Number(q('INSERT INTO partners (name, organisation, username, password_hash, expires_at, must_change_password, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(name, organisation, String(username).trim().toLowerCase(), passwordHash, expiresAt, mustChangePassword ? 1 : 0, createdBy, now()).lastInsertRowid);
    },
    byId: (id) => row(q('SELECT * FROM partners WHERE id = ?').get(Number(id))),
    byUsername: (u) => row(q('SELECT * FROM partners WHERE username = ?').get(String(u || '').trim().toLowerCase())),
    list: () => q(`SELECT ${PARTNER_COLS}, (SELECT COUNT(*) FROM partner_resource_access a WHERE a.partner_id = partners.id) AS resource_count FROM partners ORDER BY active DESC, name COLLATE NOCASE`).all().map(row),
    update(id, fields) {
      const cols = { name: 'name', organisation: 'organisation', active: 'active', expiresAt: 'expires_at' };
      for (const [k, v] of Object.entries(fields)) {
        if (!cols[k]) throw new Error(`partners.update: ${k}`);
        q(`UPDATE partners SET ${cols[k]} = ? WHERE id = ?`).run(k === 'active' ? (v ? 1 : 0) : v, Number(id));
      }
    },
    setPassword(id, passwordHash, mustChange = false) { q('UPDATE partners SET password_hash = ?, must_change_password = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?').run(passwordHash, mustChange ? 1 : 0, Number(id)); },
    recordFailure(id, lockUntil) {
      if (lockUntil) q('UPDATE partners SET failed_attempts = 0, locked_until = ? WHERE id = ?').run(lockUntil, Number(id));
      else q('UPDATE partners SET failed_attempts = failed_attempts + 1 WHERE id = ?').run(Number(id));
    },
    recordLogin(id) { q('UPDATE partners SET failed_attempts = 0, locked_until = NULL, last_login_at = ? WHERE id = ?').run(now(), Number(id)); },
    delete: (id) => q('DELETE FROM partners WHERE id = ?').run(Number(id)).changes > 0,
    count: () => q('SELECT COUNT(*) AS n FROM partners').get().n,
  };
  // Same shape as `sessions` (auth.mjs createSessions works with either).
  const partnerSessions = {
    create({ idHash, userId, csrf, expiresAt, ip, ua }) {
      const t = now();
      q('INSERT INTO partner_sessions (id_hash, partner_id, csrf, created_at, last_seen_at, expires_at, ip, ua) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(idHash, userId, csrf, t, t, expiresAt, ip || null, ua ? String(ua).slice(0, 300) : null);
    },
    get: (idHash) => { const r = row(q('SELECT * FROM partner_sessions WHERE id_hash = ?').get(idHash)); if (r) r.user_id = r.partner_id; return r; },
    touch: (idHash, t) => q('UPDATE partner_sessions SET last_seen_at = ? WHERE id_hash = ?').run(t, idHash),
    delete: (idHash) => q('DELETE FROM partner_sessions WHERE id_hash = ?').run(idHash),
    deleteForUser: (partnerId, exceptHash = '') => q('DELETE FROM partner_sessions WHERE partner_id = ? AND id_hash <> ?').run(Number(partnerId), exceptHash),
    purge: (t, idleMs) => q('DELETE FROM partner_sessions WHERE expires_at <= ? OR last_seen_at <= ?').run(t, t - idleMs),
    count: () => q('SELECT COUNT(*) AS n FROM partner_sessions').get().n,
  };
  const RES_COLS = ['title', 'type', 'description', 'kind', 'url', 'file_path', 'original_name', 'mime', 'size', 'sha256', 'visible', 'sort_order'];
  const partnerResources = {
    create(fields, createdBy = null) {
      const cols = RES_COLS.filter((c) => fields[c] !== undefined);
      const t = now();
      return Number(q(`INSERT INTO partner_resources (${cols.join(', ')}, created_by, created_at, updated_at) VALUES (${cols.map(() => '?').join(', ')}, ?, ?, ?)`)
        .run(...cols.map((c) => fields[c]), createdBy, t, t).lastInsertRowid);
    },
    update(id, fields) {
      const cols = RES_COLS.filter((c) => fields[c] !== undefined);
      if (!cols.length) return;
      q(`UPDATE partner_resources SET ${cols.map((c) => `${c} = ?`).join(', ')}, updated_at = ? WHERE id = ?`).run(...cols.map((c) => fields[c]), now(), Number(id));
    },
    get: (id) => row(q('SELECT * FROM partner_resources WHERE id = ?').get(Number(id))),
    list: () => q('SELECT r.*, (SELECT COUNT(*) FROM partner_resource_access a WHERE a.resource_id = r.id) AS partner_count FROM partner_resources r ORDER BY sort_order, id').all().map(row),
    delete: (id) => q('DELETE FROM partner_resources WHERE id = ?').run(Number(id)).changes > 0,
    // Resources a partner may see: assigned to them and visible.
    forPartner: (partnerId) => q('SELECT r.* FROM partner_resources r JOIN partner_resource_access a ON a.resource_id = r.id WHERE a.partner_id = ? AND r.visible = 1 ORDER BY r.sort_order, r.id').all(Number(partnerId)).map(row),
    accessibleBy: (partnerId, resourceId) => row(q('SELECT r.* FROM partner_resources r JOIN partner_resource_access a ON a.resource_id = r.id WHERE a.partner_id = ? AND r.id = ? AND r.visible = 1').get(Number(partnerId), Number(resourceId))),
  };
  const partnerAccess = {
    resourcesOf: (partnerId) => q('SELECT resource_id FROM partner_resource_access WHERE partner_id = ?').all(Number(partnerId)).map((r) => r.resource_id),
    partnersOf: (resourceId) => q('SELECT partner_id FROM partner_resource_access WHERE resource_id = ?').all(Number(resourceId)).map((r) => r.partner_id),
    // Replace a partner's assignments; returns { added, removed }.
    setForPartner(partnerId, resourceIds) {
      return tx(() => {
        const before = new Set(partnerAccess.resourcesOf(partnerId));
        const after = new Set(resourceIds.map(Number));
        const added = [...after].filter((x) => !before.has(x)); const removed = [...before].filter((x) => !after.has(x));
        for (const r of removed) q('DELETE FROM partner_resource_access WHERE partner_id = ? AND resource_id = ?').run(Number(partnerId), r);
        for (const r of added) q('INSERT OR IGNORE INTO partner_resource_access (partner_id, resource_id) VALUES (?, ?)').run(Number(partnerId), r);
        return { added, removed };
      });
    },
    setForResource(resourceId, partnerIds) {
      return tx(() => {
        const before = new Set(partnerAccess.partnersOf(resourceId));
        const after = new Set(partnerIds.map(Number));
        const added = [...after].filter((x) => !before.has(x)); const removed = [...before].filter((x) => !after.has(x));
        for (const p of removed) q('DELETE FROM partner_resource_access WHERE partner_id = ? AND resource_id = ?').run(p, Number(resourceId));
        for (const p of added) q('INSERT OR IGNORE INTO partner_resource_access (partner_id, resource_id) VALUES (?, ?)').run(p, Number(resourceId));
        return { added, removed };
      });
    },
  };
  const accessLog = {
    add({ partnerId = null, resourceId = null, action, ip = null, ua = null }) {
      q('INSERT INTO partner_access_log (partner_id, resource_id, action, ip, ua, at) VALUES (?, ?, ?, ?, ?, ?)').run(partnerId, resourceId, action, ip, ua ? String(ua).slice(0, 300) : null, now());
    },
    list({ limit = 100, offset = 0, partnerId = null } = {}) {
      const where = partnerId ? 'WHERE l.partner_id = ?' : '';
      const args = partnerId ? [Number(partnerId), limit, offset] : [limit, offset];
      return q(`SELECT l.*, p.name AS partner_name, p.username AS partner_username, r.title AS resource_title FROM partner_access_log l
        LEFT JOIN partners p ON p.id = l.partner_id LEFT JOIN partner_resources r ON r.id = l.resource_id ${where} ORDER BY l.id DESC LIMIT ? OFFSET ?`).all(...args).map(row);
    },
  };

  const media = {
    add({ id, fileName, originalName, mime, size, sha256, width = null, height = null, createdBy = null }) {
      q('INSERT INTO media (id, file_name, original_name, mime, size, sha256, width, height, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(id, fileName, originalName, mime, size, sha256, width, height, createdBy, now());
    },
    get: (id) => row(q('SELECT * FROM media WHERE id = ?').get(String(id))),
    list: (limit = 200) => q('SELECT * FROM media ORDER BY created_at DESC LIMIT ?').all(limit).map(row),
  };

  // First run: import every content/*.json (draft = published = file contents).
  // After this the database is the source of truth; content/ stays the seed.
  function importContent(dir) {
    if (content.count() > 0) return 0;
    const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
    tx(() => { for (const f of files) content.insert(f.replace(/\.json$/, ''), JSON.parse(readFileSync(join(dir, f), 'utf8'))); });
    audit.add({ action: 'content.import', entityType: 'content', entityId: dir, diff: { files: files.length } });
    return files.length;
  }
  if (contentDir) importContent(contentDir);

  return { db, path, tx, users, sessions, audit, content, publishes, settings, leads, outbox, partners, partnerSessions, partnerResources, partnerAccess, accessLog, media, importContent, close: () => db.close() };
}

// ---------------------------------------------------------------- backup helpers (server/backup.mjs)
// Consistent copy of a live database: VACUUM INTO works on a read-only connection while the server
// keeps writing (WAL), and the copy is compacted, defragmented and has no -wal/-shm companions.
// The source is opened read-only, so no migration or chmod ever runs against it.
export function vacuumInto(srcPath, destPath) {
  if (existsSync(destPath)) throw new Error(`vacuumInto: ${destPath} already exists`);
  const db = new DatabaseSync(srcPath, { readOnly: true });
  try {
    db.exec('PRAGMA busy_timeout = 5000');
    db.prepare('VACUUM INTO ?').run(destPath);
  } finally { db.close(); }
  privateFile(destPath);
}

// { table: rowCount } for every user table, plus the schema version and integrity_check result.
export function databaseSummary(path) {
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((r) => r.name);
    const counts = Object.fromEntries(tables.map((t) => [t, Number(db.prepare(`SELECT COUNT(*) AS n FROM "${t.replace(/"/g, '""')}"`).get().n)]));
    let schemaVersion = null;
    try { schemaVersion = Number(db.prepare('SELECT MAX(version) AS v FROM migrations').get().v) || null; } catch { /* no migrations table */ }
    const integrity = db.prepare('PRAGMA integrity_check').get();
    return { counts, schemaVersion, integrity: Object.values(integrity || {})[0] || 'unknown' };
  } finally { db.close(); }
}
