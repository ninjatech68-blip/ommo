// Leads in SQLite: the CRM adapter the server uses by default (server/crm-adapter.mjs
// interface: createLead + notify), the one-off import of the old leads.jsonl,
// the alert email to the shared inbox, retention, and CSV export.
import { existsSync, readFileSync, statSync, renameSync, copyFileSync, unlinkSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { privateDir, privateFile } from './db.mjs';
import { practiceGroup, PRACTICE_GROUPS } from './leads.mjs';
import { resolveTopic } from '../src/lib/form-schema.mjs';
import { validEmail } from './mailer.mjs';
import { RETENTION, retentionValue, runStoreRetention, privacySecret, emailHash, recordLeadConsent, screenSubmission, maskedData, screeningSummary, leadRefTombstoned, tombstoneLeadRefs } from './privacy.mjs';

export const DEFAULT_RETENTION_DAYS = RETENTION.find((r) => r.id === 'leads').def;
export const DAY_MS = 24 * 60 * 60 * 1000;
export const OFFER_GROUPS = {
  operations: 'Campaign & Event Operations', 'strategy-activation': 'Omnichannel Strategy & Activation', 'marketing-media': 'Marketing & Media Operations',
  growth: 'Growth & Visibility', ai: 'AI and Indegene Cortex', general: 'General',
};

// Offer group(s) for filtering: the practice group of the topic, or of each RFP scope item.
export function offerGroupOf(rec) {
  if (rec.practiceGroup) return rec.practiceGroup;
  const d = rec.data || {};
  if (d.topic) return practiceGroup(d.topic);
  if (Array.isArray(d.scope) && d.scope.length) {
    const groups = [...new Set(d.scope.map((s) => PRACTICE_GROUPS[resolveTopic(s)] || (s === 'ai' ? 'ai' : 'general')))];
    return groups.join(',');
  }
  return null;
}

export const retentionDays = (repo) => retentionValue(repo, RETENTION.find((r) => r.id === 'leads'));
export const alertAddress = (repo) => repo.settings.get('lead_alert_to') || '';
// Possible adverse events (final round B1, privacy re-audit P1-2): the recipient is a setting, never a named
// owner in code. "Safety review address" (Admin > Settings), else the lead alert address.
export const safetyAddressSetting = (repo) => repo.settings.get('pv_review_to') || '';
export const safetyAddress = (repo) => safetyAddressSetting(repo) || alertAddress(repo);

// The forward of a reviewed possible adverse event: reference, form, received time, who forwarded it and a
// link. Never the message or contact details (the recipient reads them in the admin).
export function pvForwardMessage(rec, { by, adminBase }) {
  const link = `${String(adminBase || '').replace(/\/$/, '')}/admin/leads/${encodeURIComponent(rec.id)}`;
  return {
    subject: `Forwarded for safety review: possible adverse event in lead ${rec.reference}`,
    text: [
      'A lead on the Omnichannel Marketing & Media Operations site was reviewed and may describe an adverse event.',
      'It is forwarded to this safety review address for your pharmacovigilance procedure.',
      '',
      `Reference:   ${rec.reference}`,
      `Form:        ${rec.formType}`,
      `Received:    ${rec.receivedAt}`,
      `Forwarded by: ${by || '-'}`,
      '',
      `Open it in the admin (sign-in required): ${link}`,
      '',
      'Contact details and the message are not included in this email.',
    ].join('\n'),
  };
}

// Alert text: reference, form, offer group, grade and a link. Never the visitor's
// message, name, email or company: the full record stays in the admin.
export function alertMessage(rec, adminBase) {
  const group = (rec.offerGroup || '').split(',').filter(Boolean).map((g) => OFFER_GROUPS[g] || g).join(', ') || 'None';
  const link = `${String(adminBase || '').replace(/\/$/, '')}/admin/leads/${encodeURIComponent(rec.id)}`;
  return {
    subject: rec.sensitive ? `Review: possible adverse event in ${rec.formType} lead ${rec.reference}` : `New ${rec.formType} lead ${rec.reference}`,
    text: [
      'A new lead arrived on the Omnichannel Marketing & Media Operations site.',
      ...(rec.sensitive ? ['', 'REVIEW FIRST: the message may describe an adverse event or contain health data.', 'It is hidden in lists and exports; open the lead to review it before any follow-up.'] : []),
      '',
      `Reference:   ${rec.reference}`,
      `Form:        ${rec.formType}`,
      `Offer group: ${group}`,
      `Grade:       ${rec.grade ?? '-'}`,
      '',
      `Open it in the admin (sign-in required): ${link}`,
      '',
      'Contact details and the message are not included in this email.',
    ].join('\n'),
  };
}

// Email with the signed download link (the email gate). Sent to the address the visitor typed; holds
// the link and nothing else about the person.
export function downloadMessage(rec, dl) {
  return {
    subject: `Your download: ${dl.title}`,
    text: [
      `You asked for "${dl.title}" on the Omnichannel Marketing & Media Operations site.`,
      '',
      `Download it here (the link works until ${dl.expiresAt.slice(0, 16).replace('T', ' ')} UTC):`,
      dl.url,
      '',
      `Reference: ${rec.reference}`,
      'If you did not ask for this, you can ignore this email.',
    ].join('\n'),
  };
}

export function createLeadStore({ repo, mailer = null, adminBase = '', log = console }) {
  const pending = new Set();
  async function deliver(rec) {
    const to = rec.sensitive ? safetyAddress(repo) : alertAddress(repo);
    const { subject, text } = alertMessage(rec, adminBase);
    if (!to || !validEmail(to)) { repo.outbox.add({ kind: 'lead_alert', to: to || null, subject, body: text, ref: rec.reference, status: 'no_recipient', error: 'No alert address set (Admin > Settings).' }); return; }
    if (!mailer || !mailer.configured) { repo.outbox.add({ kind: 'lead_alert', to, subject, body: text, ref: rec.reference, status: 'not_configured', error: 'Not sent: email not configured (SMTP_* environment variables).' }); return; }
    try {
      await mailer.send({ to, subject, text });
      repo.outbox.add({ kind: 'lead_alert', to, subject, body: text, ref: rec.reference, status: 'sent' });
    } catch (e) {
      log.error?.(`[leads] alert for ${rec.reference} not sent: ${e.message}`);
      repo.outbox.add({ kind: 'lead_alert', to, subject, body: text, ref: rec.reference, status: 'failed', error: String(e.message).slice(0, 500) });
    }
  }
  return {
    name: 'database (SQLite)',
    async createLead(record) {
      record.offerGroup = offerGroupOf(record);
      // The lead and its consent ledger entries are written together; the ledger outlives the lead.
      const secret = privacySecret(repo);
      repo.tx(() => { if (repo.leads.insert(record)) recordLeadConsent(repo, secret, record); });
      return { id: record.id };
    },
    // Sending runs in the background so the visitor never waits for SMTP.
    async notify(record) {
      const p = deliver({ ...record, offerGroup: record.offerGroup ?? offerGroupOf(record) }).catch((e) => log.error?.(e)).finally(() => pending.delete(p));
      pending.add(p);
    },
    // The email gate: the signed link goes only to the submitted address, recorded in the outbox
    // (kind download_link, erased with the person, purged by outbox retention).
    async sendDownloadLink(record, dl) {
      const p = (async () => {
        const to = String(record?.data?.email || '').trim();
        const { subject, text } = downloadMessage(record, dl);
        if (!validEmail(to)) { repo.outbox.add({ kind: 'download_link', to: to || null, subject, body: text, ref: record.reference, status: 'no_recipient', error: 'No valid address on the lead.' }); return; }
        if (!mailer || !mailer.configured) { repo.outbox.add({ kind: 'download_link', to, subject, body: text, ref: record.reference, status: 'not_configured', error: 'Not sent: email not configured (SMTP_* environment variables).' }); return; }
        try {
          await mailer.send({ to, subject, text });
          repo.outbox.add({ kind: 'download_link', to, subject, body: text, ref: record.reference, status: 'sent' });
        } catch (e) {
          log.error?.(`[leads] download link for ${record.reference} not sent: ${e.message}`);
          repo.outbox.add({ kind: 'download_link', to, subject, body: text, ref: record.reference, status: 'failed', error: String(e.message).slice(0, 500) });
        }
      })().catch((e) => log.error?.(e)).finally(() => pending.delete(p));
      pending.add(p);
    },
    // Forward a reviewed possible adverse event to the safety review address (awaited: the result is shown
    // and recorded on the lead). Returns { to, status, error, outboxId }.
    async forwardPv(rec, { by } = {}) {
      const to = safetyAddress(repo);
      const { subject, text } = pvForwardMessage(rec, { by, adminBase });
      const row = (status, error = null) => ({ to: to || null, status, error, outboxId: repo.outbox.add({ kind: 'pv_forward', to: to || null, subject, body: text, ref: rec.reference, status, error }) });
      if (!to || !validEmail(to)) return row('no_recipient', 'No safety review or alert address set (Admin > Settings).');
      if (!mailer || !mailer.configured) return row('not_configured', 'Not sent: email not configured (SMTP_* environment variables).');
      try { await mailer.send({ to, subject, text }); return row('sent'); } catch (e) {
        log.error?.(`[leads] safety forward for ${rec.reference} not sent: ${e.message}`);
        return row('failed', String(e.message).slice(0, 500));
      }
    },
    flush: () => Promise.all([...pending]),
  };
}

// One-off import of local-data/leads.jsonl (wave-1 mock CRM).
// Erasure-safe (privacy audit P0-1): a file is imported at most once. After the import is
// verified (every valid reference is in the table), leads.jsonl and its companion
// notifications.jsonl are moved to DATA_DIR/backups/*.jsonl.bak, which nothing re-imports,
// and the file's SHA-256 is recorded in the import marker (settings 'leads_jsonl_imports').
// A file whose hash is in the marker, or any file once the legacy single-stamp marker
// exists, is archived again without importing, so a lead deleted (erasure or retention)
// never comes back from a copy, restore or touched mtime. runRetention deletes the archives.
export const LEADS_ARCHIVE_DIR = 'backups';
const ARCHIVE_RE = /^(leads-imported|notifications-archived)-(\d{8}T\d{6}Z)(?:-\d+)?\.jsonl\.bak$/;
const archiveStamp = (t) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const stampTime = (s) => Date.parse(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T${s.slice(9, 11)}:${s.slice(11, 13)}:${s.slice(13, 15)}Z`);
const importMarker = (repo) => { try { const v = JSON.parse(repo.settings.get('leads_jsonl_imports') || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

// Move a file into the archive folder (never overwriting); returns the archive file name.
function archiveFile(dataDir, src, prefix, now) {
  const dir = privateDir(join(dataDir, LEADS_ARCHIVE_DIR));
  let name = `${prefix}-${archiveStamp(now)}.jsonl.bak`;
  for (let n = 1; existsSync(join(dir, name)); n++) name = `${prefix}-${archiveStamp(now)}-${n}.jsonl.bak`;
  const dest = join(dir, name);
  try { renameSync(src, dest); } catch {
    copyFileSync(src, dest);
    if (statSync(dest).size !== statSync(src).size) { unlinkSync(dest); throw new Error(`archive copy of ${src} is incomplete`); }
    unlinkSync(src);
  }
  privateFile(dest);
  return name;
}

export function importLeadsJsonl(repo, dataDir, { now = Date.now() } = {}) {
  const file = join(dataDir, 'leads.jsonl');
  const notes = join(dataDir, 'notifications.jsonl');
  if (!existsSync(file)) {
    // A notifications.jsonl left without its leads file is archived too (it holds company names).
    if (existsSync(notes)) return { imported: 0, skipped: 0, archived: { notifications: archiveFile(dataDir, notes, 'notifications-archived', now) } };
    return { imported: 0, skipped: 0 };
  }
  const text = readFileSync(file, 'utf8');
  const sha256 = createHash('sha256').update(text).digest('hex');
  const marker = importMarker(repo);
  const legacy = repo.settings.get('leads_jsonl_imported'); // wave-2 marker (size:mtime): the file was imported before
  let imported = 0; let skipped = 0; let bad = 0; let erased = 0; let deletedRefs = 0; let newest = 0; const refs = [];
  const already = !!legacy || marker.some((m) => m.sha256 === sha256);
  if (!already) {
    const secret = privacySecret(repo);
    const deletedInAudit = new Set(repo.db.prepare("SELECT entity_id FROM audit_log WHERE action = 'lead.delete' AND entity_id IS NOT NULL").all().map((r) => r.entity_id));
    repo.tx(() => {
      for (const line of text.split('\n')) {
        if (!line.trim()) continue;
        let rec; try { rec = JSON.parse(line); } catch { bad++; continue; }
        if (!rec || !rec.reference || !rec.id || !rec.formType || !rec.route) { bad++; continue; }
        // A person erased on request never comes back from a file (erasure tombstone, privacy.mjs).
        if (rec.data?.email && repo.tombstones.has(emailHash(secret, rec.data.email))) { erased++; continue; }
        // A lead deleted in the admin (or by retention) stays deleted: its reference is tombstoned.
        // Deletes from before the tombstone existed are known from their audit entry (entity id = reference).
        if (leadRefTombstoned(repo, secret, rec.reference) || deletedInAudit.has(String(rec.reference))) { deletedRefs++; continue; }
        rec.offerGroup = offerGroupOf(rec);
        if (rec.sensitive === undefined) { const sc = screenSubmission(rec.formType, rec.data); if (sc) { rec.sensitive = true; rec.screening = sc; } }
        refs.push(rec.reference);
        const t = Date.parse(rec.receivedAt); if (t > newest) newest = t;
        if (repo.leads.insert(rec, { importedFrom: 'leads.jsonl' })) { imported++; recordLeadConsent(repo, secret, rec); } else skipped++;
      }
      repo.audit.add({ action: 'leads.import', entityType: 'leads', entityId: 'leads.jsonl', diff: { imported, skipped, unreadable: bad, erasedNotImported: erased, deletedNotImported: deletedRefs, sha256 } });
    });
    // Verify before the file leaves DATA_DIR: every valid record must now be in the table.
    const missing = refs.filter((r) => !repo.leads.byReference(r));
    if (missing.length) throw new Error(`leads.jsonl import not verified: ${missing.length} reference(s) missing; file left in place`);
  }
  const archive = archiveFile(dataDir, file, 'leads-imported', now);
  const archivedNotes = existsSync(notes) ? archiveFile(dataDir, notes, 'notifications-archived', now) : null;
  const entry = { sha256, at: new Date(now).toISOString(), archive, notifications: archivedNotes, imported, skipped, unreadable: bad, erased, newest: newest ? new Date(newest).toISOString() : null, reimport: already };
  repo.tx(() => {
    repo.settings.set('leads_jsonl_imports', JSON.stringify([...marker, entry].slice(-50)));
    if (legacy) repo.settings.set('leads_jsonl_imported', ''); // superseded by the hash marker
    repo.audit.add({ action: 'leads.archive', entityType: 'leads', entityId: 'leads.jsonl', diff: { archive, notifications: archivedNotes, sha256, imported: already ? 'not imported again (already imported)' : imported } });
  });
  return already ? { imported: 0, skipped: 0, already: true, archive } : { imported, skipped, bad, erased, deleted: deletedRefs, archive };
}

// Archived jsonl files (backups/) past the retention period: archived before the cutoff,
// or holding only leads older than the cutoff. Returns the deleted file names.
export function purgeLeadArchives(repo, dataDir, cutoff) {
  if (!dataDir) return [];
  const dir = join(dataDir, LEADS_ARCHIVE_DIR);
  if (!existsSync(dir)) return [];
  const marker = importMarker(repo);
  const deleted = [];
  for (const name of readdirSync(dir)) {
    const m = ARCHIVE_RE.exec(name);
    if (!m) continue;
    const archivedAt = stampTime(m[2]);
    const entry = marker.find((e) => e.archive === name || e.notifications === name);
    const newest = entry?.newest ? Date.parse(entry.newest) : NaN;
    if (archivedAt < cutoff || (Number.isFinite(newest) && newest < cutoff)) {
      try { unlinkSync(join(dir, name)); deleted.push(name); } catch { /* retried on the next run */ }
    }
  }
  return deleted;
}

// The one daily retention job (server start-up, then every 24 h; "Run retention now" in Settings).
// Leads older than the lead period (legal hold excepted) and archived lead import files, then every
// other store (privacy.mjs runStoreRetention: partner access log, audit addresses, events, outbox,
// expired sessions). Each run is audit logged with its counts ('retention.run'). Published content,
// publish history, releases and media are never touched.
export function runRetention(repo, { now = Date.now(), userId = null, dataDir = null } = {}) {
  const days = retentionDays(repo);
  const cutoff = now - days * DAY_MS;
  const refs = repo.leads.deleteOlderThan(cutoff);
  if (refs.length) tombstoneLeadRefs(repo, privacySecret(repo), refs, 'retention');
  const archives = purgeLeadArchives(repo, dataDir, cutoff);
  const stores = runStoreRetention(repo, { now, dataDir });
  const counts = { leadsDeleted: refs.length, archivesDeleted: archives.length, outboxDeleted: stores.outboxDeleted, accessLogDeleted: stores.accessLogDeleted, auditAnonymized: stores.auditAnonymized, eventsDeleted: stores.eventsDeleted, sessionsDeleted: stores.sessionsDeleted };
  repo.settings.set('retention_last_run', String(now));
  repo.settings.set('retention_last_result', JSON.stringify(counts));
  repo.audit.add({ userId, action: 'retention.run', entityType: 'retention', entityId: userId ? 'manual' : 'scheduled', diff: { ...counts, periodsDays: stores.periods, references: refs.slice(0, 100), archives, ...(stores.eventsError ? { eventsError: stores.eventsError } : {}), leadCutoff: new Date(cutoff).toISOString() } });
  return { days, deleted: refs.length, references: refs, ...counts, archivesDeleted: archives, periods: stores.periods };
}

// ---------------------------------------------------------------- CSV
// Cells that a spreadsheet would treat as a formula are prefixed with an apostrophe
// (OWASP CSV injection guidance): = + - @ and the tab / carriage return variants.
export function csvCell(v) {
  let s = v == null ? '' : Array.isArray(v) ? v.join('; ') : typeof v === 'object' ? JSON.stringify(v) : String(v);
  // Also after leading spaces or line breaks, and the full-width forms some spreadsheets accept (SR-09).
  if (/^[\s 　]*[=+\-@＝＋－＠]/.test(s) || /^[\t\r\n]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const csvRow = (cells) => cells.map(csvCell).join(',');

export const LEAD_CSV_COLUMNS = [
  ['Reference', (l) => l.reference], ['Received (UTC)', (l) => l.receivedAt], ['Status', (l) => l.status], ['Form', (l) => l.formType],
  ['Offer group', (l) => (l.offerGroup || '').split(',').filter(Boolean).map((g) => OFFER_GROUPS[g] || g).join('; ')], ['Route', (l) => l.route],
  ['Grade', (l) => l.grade], ['Score', (l) => l.score], ['Name', (l) => l.data.fullName], ['Email', (l) => l.data.email], ['Company', (l) => l.data.company],
  ['Role', (l) => l.data.role], ['Topic', (l) => l.data.topic], ['Scope', (l) => l.data.scope], ['Asset', (l) => l.data.asset], ['Timeline', (l) => l.data.timeline],
  ['RFP stage', (l) => l.data.rfpStage], ['Message', (l) => maskedData(l).message],
  ['Possible adverse event or health data', (l) => (l.sensitive ? `yes: ${screeningSummary(l.screening) || 'flagged'}` : 'no')],
  ['Privacy consent', (l) => (l.consent?.privacy?.given ? `yes (${l.consent.privacy.version || '?'})` : 'no')], ['Marketing opt-in', (l) => (l.consent?.marketing?.given ? 'yes' : 'no')],
  ['Source page', (l) => l.source?.page], ['UTM', (l) => Object.entries(l.source?.utm || {}).map(([k, v]) => `${k}=${v}`).join('; ')],
  ['Flagged for review', (l) => (l.spam?.suspect ? 'yes' : 'no')], ['Notes', (l) => l.notes],
];
export function leadsCsv(rows) {
  return String.fromCharCode(0xfeff) + [csvRow(LEAD_CSV_COLUMNS.map(([h]) => h)), ...rows.map((l) => csvRow(LEAD_CSV_COLUMNS.map(([, f]) => f(l))))].join('\r\n') + '\r\n';
}
