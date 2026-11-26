// Data protection (Sprint 3, privacy audit 05 P1-1, P1-2, P1-3, P1-6):
//
//   Retention per store   RETENTION (periods, Admin › Settings), runStoreRetention (called by the one
//                         daily job, lead-store.mjs runRetention), purgeEvents (events.jsonl).
//   Screening             screenText / screenSubmission: adverse-event and health-data heuristics on
//                         free text. A match stores the lead flagged `sensitive`, masked in lists and CSV.
//   Consent ledger        recordLeadConsent, withdrawMarketing, canSendMarketing (suppression check for
//                         any future email send). Keyed by an HMAC of the address, never the address.
//   Unsubscribe           unsubscribeToken / verifyUnsubscribeToken, handleUnsubscribe (/api/unsubscribe).
//   Data requests         findSubject, subjectExport, eraseSubject (admin screens: admin-privacy.mjs).
//
// The HMAC key is PRIVACY_HMAC_SECRET (32+ characters) or, if unset, a random key generated once
// and kept in the settings table. Changing it breaks the link between old ledger rows and addresses.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, renameSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { FORMS } from '../src/lib/form-schema.mjs';
import { SENSITIVE_NOTICE } from '../src/lib/privacy-notice.mjs';

export { SENSITIVE_NOTICE };
export const DAY_MS = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------- retention periods
// `external`: not stored by the application; the period is the host's log-rotation policy.
export const RETENTION = [
  { id: 'leads', key: 'lead_retention_days', label: 'Leads', def: 365, help: 'Lead records: contact details, message, consent copy, source. Leads on legal hold are kept. Archived lead import files follow the same period. The notice under public forms states this period (updated at the next publish).' },
  { id: 'accessLog', key: 'retention_access_log_days', label: 'Partner access log', def: 365, help: 'Partner sign-ins, failed sign-ins and file views, with IP address and browser. Rows are deleted.' },
  { id: 'auditIp', key: 'retention_audit_ip_days', label: 'Addresses in the audit log', def: 365, help: 'After this, IP addresses and browsers (and a deleted partner’s name and organisation) are removed from audit entries. The entries (who did what, when) are kept.' },
  { id: 'events', key: 'retention_events_days', label: 'Analytics events', def: 396, help: 'Consented, first-party page events in events.jsonl (no name, email, IP or ID). 13 months, then deleted.' },
  { id: 'outbox', key: 'retention_outbox_days', label: 'Alert outbox', def: 90, help: 'Copies of lead alert emails (reference, form, grade and a link; no contact details).' },
  { id: 'logs', key: 'retention_logs_days', label: 'Server logs and CSP reports', def: 30, external: true, help: 'Not stored by the application: access logs (truncated IP) and CSP violation reports (no personal data) go to standard output. Set the host or container log rotation to this period.' },
];
export const FIXED_RETENTION = [
  ['Admin and partner sessions', 'Deleted by the daily job once expired (8 hours at most; 30 minutes idle).'],
  ['Consent ledger', 'Kept independently of leads as proof of consent and for the unsubscribe list. Holds a keyed hash of the email address, never the address. Deleted on erasure (a hashed suppression entry stays).'],
  ['Data requests register', 'Kept as the record of requests. The email address is cleared when a request is closed; the hash, dates and outcome stay.'],
  ['Erasure tombstones', 'A keyed hash of each erased address, and of the reference of each deleted lead, so an import or restore cannot bring the person or the lead back.'],
  ['Backups', 'Never kept longer than the lead period (docs/backend/RUNBOOK.md §5).'],
];
export const RETENTION_MIN = 1;
export const RETENTION_MAX = 3650;
export function retentionValue(repo, item) {
  const n = parseInt(repo.settings.get(item.key) || '', 10);
  return Number.isFinite(n) && n >= RETENTION_MIN && n <= RETENTION_MAX ? n : item.def;
}
export const retentionValues = (repo) => Object.fromEntries(RETENTION.map((it) => [it.id, retentionValue(repo, it)]));
export const retentionItem = (id) => RETENTION.find((it) => it.id === id);

// events.jsonl: keep lines whose `ts` is inside the period. Lines without a readable time are dropped
// (their age cannot be shown). Rewritten through a temp file and a rename. Returns the lines removed.
export function purgeEvents(dataDir, cutoff) {
  if (!dataDir) return 0;
  const file = join(dataDir, 'events.jsonl');
  if (!existsSync(file)) return 0;
  const keep = []; let removed = 0;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let t = NaN; try { t = Date.parse(JSON.parse(line).ts); } catch { /* unreadable line */ }
    if (Number.isFinite(t) && t >= cutoff) keep.push(line); else removed++;
  }
  if (!removed) return 0;
  const tmp = `${file}.retention-${process.pid}`;
  writeFileSync(tmp, keep.length ? `${keep.join('\n')}\n` : '', { mode: 0o600 });
  renameSync(tmp, file);
  return removed;
}

// Every store except leads and lead archives (lead-store.mjs runRetention does those and calls this).
// Never touches content, publish history, releases or media.
export function runStoreRetention(repo, { now = Date.now(), dataDir = null } = {}) {
  const v = retentionValues(repo);
  const cut = (id) => now - v[id] * DAY_MS;
  const out = {
    accessLogDeleted: repo.accessLog.purgeOlderThan(cut('accessLog')),
    auditAnonymized: repo.audit.anonymizeOlderThan(cut('auditIp')) + redactExportSearches(repo),
    outboxDeleted: repo.outbox.purgeOlderThan(cut('outbox')),
    sessionsDeleted: repo.sessions.purgeExpired(now) + repo.partnerSessions.purgeExpired(now),
    eventsDeleted: 0,
  };
  try { out.eventsDeleted = purgeEvents(dataDir, cut('events')); } catch (e) { out.eventsError = String(e.message).slice(0, 200); }
  return { periods: v, ...out };
}

// ---------------------------------------------------------------- keyed email hash
export const normEmail = (e) => String(e || '').trim().toLowerCase();
export function privacySecret(repo, env = process.env) {
  if (env.PRIVACY_HMAC_SECRET && env.PRIVACY_HMAC_SECRET.length >= 32) return env.PRIVACY_HMAC_SECRET;
  let s = repo.settings.get('privacy_hmac_secret');
  if (!s) { s = randomBytes(32).toString('base64url'); repo.settings.set('privacy_hmac_secret', s); }
  return s;
}
export const emailHash = (secret, email) => createHmac('sha256', secret).update(`email|${normEmail(email)}`).digest('hex');

// ---------------------------------------------------------------- deleted-lead tombstones
// A plain Delete (or a retention delete) is final (final round B1, privacy re-audit P1-1c): a keyed hash
// of the lead's reference, its stable key, goes into erasure_tombstones, and the legacy importer refuses
// a tombstoned reference even from a changed copy of leads.jsonl. The reference, not the email, so a person
// who sends a new enquiry later is not blocked.
export const referenceHash = (secret, ref) => createHmac('sha256', secret).update(`lead-ref|${String(ref || '').trim()}`).digest('hex');
export function tombstoneLeadRefs(repo, secret, refs, why = 'lead.delete') {
  let n = 0;
  for (const ref of refs || []) if (ref) { repo.tombstones.add(referenceHash(secret, ref), why); n++; }
  return n;
}
export const leadRefTombstoned = (repo, secret, ref) => !!ref && repo.tombstones.has(referenceHash(secret, ref));

// ---------------------------------------------------------------- legacy import archive (DATA_DIR/backups)
// The one-off leads.jsonl import leaves its file in backups/leads-imported-*.jsonl.bak (and the companion
// notifications-archived-*.jsonl.bak) until lead retention deletes it. Erasure must reach it too (P1-1a).
export const ARCHIVE_DIR = 'backups';
const ARCHIVE_FILE = /^(leads-imported|notifications-archived)-.*\.jsonl\.bak$/;
function archiveLineMatches(kind, obj, email, refs) {
  if (!obj || typeof obj !== 'object') return false;
  if (kind === 'leads-imported') return normEmail(obj.data?.email) === email || refs.has(String(obj.reference || ''));
  return refs.has(String(obj.reference || '')) || String(obj.subject || '').toLowerCase().includes(email);
}
function scanArchives(dataDir, email, refs) {
  const dir = dataDir ? join(dataDir, ARCHIVE_DIR) : null;
  if (!dir || !existsSync(dir) || !email) return [];
  const out = [];
  for (const name of readdirSync(dir)) {
    const m = ARCHIVE_FILE.exec(name);
    if (!m) continue;
    const file = join(dir, name);
    const lines = readFileSync(file, 'utf8').split('\n');
    const hits = []; const keep = [];
    for (const line of lines) {
      if (!line.trim()) continue;
      let obj = null; try { obj = JSON.parse(line); } catch { /* unreadable line: kept, it cannot be attributed */ }
      if (archiveLineMatches(m[1], obj, email, refs)) hits.push(obj); else keep.push(line);
    }
    if (hits.length) out.push({ file, name, kind: m[1], hits, keep });
  }
  return out;
}
// Records about one address in the archive files (for "data held" and the export).
export function archivedFor(dataDir, email, refs = []) {
  const e = normEmail(email);
  const leadRefs = new Set(refs.map(String));
  const leads = scanArchives(dataDir, e, leadRefs).filter((a) => a.kind === 'leads-imported');
  for (const a of leads) for (const r of a.hits) if (r.reference) leadRefs.add(String(r.reference));
  return scanArchives(dataDir, e, leadRefs).map(({ name, kind, hits }) => ({ file: name, kind, records: hits }));
}
// Rewrite each archive file without the person's lines (temp file + rename). Returns the lines removed.
export function purgeArchivesFor(dataDir, email, refs = []) {
  const e = normEmail(email);
  const leadRefs = new Set(refs.map(String));
  for (const a of scanArchives(dataDir, e, leadRefs)) if (a.kind === 'leads-imported') for (const r of a.hits) if (r?.reference) leadRefs.add(String(r.reference));
  let removed = 0;
  for (const a of scanArchives(dataDir, e, leadRefs)) {
    const tmp = `${a.file}.erase-${process.pid}`;
    writeFileSync(tmp, a.keep.length ? `${a.keep.join('\n')}\n` : '', { mode: 0o600 });
    renameSync(tmp, a.file);
    removed += a.hits.length;
  }
  return removed;
}

// ---------------------------------------------------------------- lead export audit
// A filtered CSV export is audited with the filter names and non-personal values only: the search text
// (often an email address) is never stored (P1-1b). Older rows that kept the query string are redacted
// by the retention job and on erasure.
export const EXPORT_SEARCH_REDACTED = '[search redacted]';
export function exportAuditFilters(f) {
  const out = {};
  for (const [k, v] of Object.entries(f || {})) {
    if (!v) continue;
    out[k] = k === 'q' ? EXPORT_SEARCH_REDACTED : v;
  }
  return out;
}
export function redactExportSearches(repo) {
  const rows = repo.db.prepare("SELECT id, entity_id FROM audit_log WHERE action = 'leads.export' AND entity_id LIKE '%q=%'").all();
  const upd = repo.db.prepare('UPDATE audit_log SET entity_id = ? WHERE id = ?');
  for (const r of rows) {
    const sp = new URLSearchParams(String(r.entity_id));
    sp.set('q', EXPORT_SEARCH_REDACTED);
    upd.run(sp.toString(), r.id);
  }
  return rows.length;
}

// ---------------------------------------------------------------- consent ledger
// One "given" row per consent on the lead (privacy notice acknowledgement, marketing opt-in).
export function recordLeadConsent(repo, secret, rec) {
  const email = rec?.data?.email;
  if (!email) return 0;
  const h = emailHash(secret, email);
  let n = 0;
  for (const type of ['privacy', 'marketing']) {
    const c = rec.consent?.[type];
    if (!c?.given) continue;
    repo.consent.add({ emailHash: h, type, version: c.version, action: 'given', source: `form:${rec.formType}`, leadRef: rec.reference, at: Date.parse(c.at) || null });
    n++;
  }
  return n;
}
// Marketing withdrawal; returns false when the latest entry is already a withdrawal.
export function withdrawMarketing(repo, h, source = 'unsubscribe') {
  const last = repo.consent.latest(h, 'marketing');
  if (last && last.action === 'withdrawn') return false;
  repo.consent.add({ emailHash: h, type: 'marketing', action: 'withdrawn', source });
  return true;
}
// Suppression check for any future marketing send: true only with a standing opt-in and no erasure.
export function canSendMarketing(repo, secret, email) {
  const h = emailHash(secret, email);
  if (repo.tombstones.has(h)) return false;
  const last = repo.consent.latest(h, 'marketing');
  return !!last && last.action === 'given';
}
export const isSuppressed = (repo, secret, email) => !canSendMarketing(repo, secret, email);

// ---------------------------------------------------------------- unsubscribe links
// Token = <email HMAC>.<signature>: no address in the URL, cannot be forged without the key, no expiry
// (an unsubscribe link must keep working).
const tokenSig = (secret, h) => createHmac('sha256', secret).update(`unsubscribe|${h}`).digest('base64url').slice(0, 32);
export const unsubscribeToken = (secret, email) => { const h = emailHash(secret, email); return `${h}.${tokenSig(secret, h)}`; };
export const unsubscribeUrl = (baseUrl, secret, email) => `${String(baseUrl).replace(/\/$/, '')}/api/unsubscribe?token=${unsubscribeToken(secret, email)}`;
export function verifyUnsubscribeToken(secret, token) {
  const m = /^([a-f0-9]{64})\.([A-Za-z0-9_-]{32})$/.exec(String(token || ''));
  if (!m) return null;
  const a = Buffer.from(tokenSig(secret, m[1])); const b = Buffer.from(m[2]);
  return a.length === b.length && timingSafeEqual(a, b) ? m[1] : null;
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function unsubscribePage(title, body) {
  return `<!doctype html><html lang="en-US"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title></head>
<body><main><h1>${esc(title)}</h1>${body}<p><a href="/">Go to the home page</a> · <a href="/cookies/">Cookie Policy</a></p></main></body></html>`;
}

// GET shows a confirmation button (link scanners never unsubscribe anyone); POST records the withdrawal.
// RFC 8058 one-click (POST "List-Unsubscribe=One-Click" to the same URL) is accepted too.
// ctx: { url, repo, secret, send, readBody, limited(bucket) -> bool, audit? }
export async function handleUnsubscribe(req, res, { url, repo, secret, send, readBody, limited }) {
  const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' };
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'POST') return send(res, 405, 'Method not allowed', { Allow: 'GET, HEAD, POST', 'Content-Type': 'text/plain; charset=utf-8' });
  if (limited?.()) return send(res, 429, unsubscribePage('Too many requests', '<p>Please wait a few minutes and try again.</p>'), headers);
  let token = url.searchParams.get('token') || '';
  if (req.method === 'POST') {
    const raw = await readBody(req, 4 * 1024);
    const form = new URLSearchParams(raw);
    token = form.get('token') || token;
  }
  const h = verifyUnsubscribeToken(secret, token);
  if (!h) return send(res, 400, unsubscribePage('This link is not valid', '<p>The unsubscribe link is incomplete or has been changed. Copy the whole link from the email, or tell us through the <a href="/contact/?topic=other">contact form</a> and we will remove you.</p>'), headers);
  if (req.method !== 'POST') {
    return send(res, 200, req.method === 'HEAD' ? undefined : unsubscribePage('Unsubscribe from marketing emails', `<p>Confirm that you no longer want occasional insights and event invitations from Indegene. Replies to your own enquiries are not affected.</p>
<form method="post" action="/api/unsubscribe"><input type="hidden" name="token" value="${esc(token)}"><button type="submit">Unsubscribe</button></form>`), headers);
  }
  const changed = withdrawMarketing(repo, h, 'unsubscribe');
  if (changed) repo.audit.add({ action: 'consent.withdrawn', entityType: 'consent', entityId: h.slice(0, 12), diff: { type: 'marketing', source: 'unsubscribe link' } });
  return send(res, 200, unsubscribePage('You are unsubscribed', '<p>We will not send you marketing emails. If you change your mind, tick the marketing box the next time you use one of our forms.</p>'), headers);
}

// ---------------------------------------------------------------- adverse-event / health-data screening
// A heuristic, tuned to catch rather than to miss: a false positive only means the message is hidden
// in lists and exports and reviewed. Business talk about safety work ("adverse event reporting",
// "side-effect data", "patient support programs") is not a match.
const BUSINESS_PHRASES = /\b(?:adverse\s+(?:drug\s+)?(?:events?|reactions?)|AEs?|side[\s-]effects?)\s+(?:reporting|reports?\s+(?:process|form|workflow)s?|management|case\s+processing|processing|workflows?|process(?:es)?|intake|data(?:base)?s?|systems?|services|automation|compliance|training|handling|volumes?|triage|monitoring|capture|reconciliation|listings?|signal(?:s|ling)?)\b|\ba\s+rash\s+of\b|\brash\s+(?:decisions?|choices?|moves?|promises?)\b/gi;
const AE_STRONG = [
  ['side effect', /\bside[\s-]?effects?\b/i],
  ['adverse event', /\badverse\s+(?:drug\s+)?(?:events?|reactions?|effects?|experiences?|outcomes?)\b/i],
  ['allergic reaction', /\ballergic\s+reactions?\b/i],
  ['rash', /\brash(?:es)?\b/i],
  ['hospitalised', /\bhospitali[sz](?:ed|ation)\b|\b(?:admitted|rushed|taken)\s+to\s+(?:the\s+)?(?:hospital|emergency|ER|A&E)\b|\bemergency\s+room\b/i],
  ['overdose', /\boverdos(?:e|ed|es|ing)\b/i],
  ['pregnancy', /\bpregnan(?:t|cy|cies)\b/i],
  ['anaphylaxis', /\banaphyla(?:xis|ctic)\b/i],
];
// Weak terms only count next to personal medical context (AE_CONTEXT), so business copy is not flagged.
// Symptom words (grading Nov 2026: "felt very sick after the second dose" was missed).
const AE_WEAK = [
  ['adverse', /\badverse(?:ly)?\b/i], ['reaction', /\breactions?\b|\breacted\b/i], ['symptoms', /\bsymptoms?\b/i],
  ['felt unwell', /\b(?:sick|ill|unwell|poorly|nause(?:a|ous|ated)|vomit(?:ed|ing|s)?|threw\s+up|throwing\s+up|dizz(?:y|iness)|faint(?:ed|ing)?|passed\s+out|headaches?|migraines?|fever(?:ish)?|chills|itch(?:y|ing)|hives|swell(?:ing|ed)|swollen|palpitations?|seizures?|breathless(?:ness)?|short(?:ness)?\s+of\s+breath|chest\s+pain|bleeding|blood\s+clots?|diarrh(?:o)?ea|fatigue|exhausted)\b/i],
];
// Personal medical context that turns a weak term into a match.
const AE_CONTEXT = /\b(?:took|taking|take|after\s+(?:using|starting|stopping)|dose|doses|dosage|dosing|tablets?|pills?|injections?|injected|vaccinat\w*|prescribed|medication|my\s+(?:mother|father|mum|mom|dad|son|daughter|wife|husband|partner|child|baby|sister|brother|patient)|i\s+(?:had|have|got|developed|felt|experienced)|(?:he|she|they)\s+(?:had|has|got|developed|experienced))\b/i;

const YEAR = '(?:19\\d{2}|200\\d|201[0-5])';
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const PHI = [
  ['date of birth', /\b(?:dob|d\.o\.b\.?)(?![a-z])|\bdate\s+of\s+birth\b|\bbirth\s*date\b|\bborn\s+(?:on|in)\s+\d/i],
  ['birth-date-like date', new RegExp(`\\b\\d{1,2}[/.-]\\d{1,2}[/.-]${YEAR}\\b|\\b${YEAR}-\\d{2}-\\d{2}\\b|\\b\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTH}\\.?,?\\s+${YEAR}\\b|\\b${MONTH}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+${YEAR}\\b`, 'i')],
  ['record number', /\b(?:mrn|medical\s+record(?:\s+(?:number|no\.?|#))?|patient\s+(?:id|number|no\.?|#)|hospital\s+(?:number|no\.?|#)|nhs\s+(?:number|no\.?)|health\s+(?:id|card)(?:\s+(?:number|no\.?))?)\s*[:#]?\s*(?=[A-Z0-9-]*\d)[A-Z0-9][A-Z0-9-]{3,}/i],
];
// "patient" followed by a capitalised name ("patient John Doe", "Patient: Mrs Smith"), not by a business noun.
const PATIENT_NAME = /\b[Pp]atient\b(?:\s+(?:named|called|is|was))?\s*[:,-]?\s+(?:(?:Mr|Mrs|Ms|Miss|Dr|Mx)\.?\s+)?([A-Z][a-z'’-]+)(?:\s+([A-Z][a-z'’-]+))?/g;
const NOT_NAMES = new Set(['support', 'services', 'service', 'engagement', 'journey', 'journeys', 'experience', 'experiences', 'portal', 'portals', 'program', 'programs', 'programme', 'programmes', 'hub', 'education', 'access', 'advocacy', 'centric', 'centricity', 'insights', 'insight', 'data', 'recruitment', 'communications', 'communication', 'materials', 'outreach', 'app', 'apps', 'platform', 'platforms', 'safety', 'assistance', 'adherence', 'care', 'content', 'marketing', 'campaign', 'campaigns', 'population', 'populations', 'group', 'groups', 'facing', 'focused', 'level', 'services', 'organizations', 'organisations', 'organization', 'organisation', 'and', 'or', 'the', 'a', 'an', 'in', 'of', 'to', 'for', 'with', 'on', 'at', 'is', 'are', 'was', 'were', 'identification', 'identifiable', 'privacy', 'information', 'info', 'records', 'record', 'reported', 'outcomes', 'outcome', 'voice', 'feedback', 'testimonials', 'stories', 'story', 'onboarding', 'finder', 'segments', 'segment', 'personas', 'persona', 'materials', 'resources', 'leaflets', 'leaflet', 'brochures', 'websites', 'website', 'email', 'emails', 'channels', 'channel', 'retention', 'acquisition', 'enrollment', 'enrolment', 'registry', 'registries', 'flow', 'flows', 'path', 'pathway', 'pathways', 'touchpoints', 'activation', 'analytics', 'audiences', 'audience', 'crm', 'hcp', 'hcps', 'marketing', 'strategy', 'operations', 'consent', 'consents', 'surveys', 'survey', 'insight', 'liaison', 'navigators', 'navigator', 'navigation', 'groups', 'events', 'event', 'webinars', 'webinar', 'portfolio']);

export function screenText(text) {
  const s = String(text || '');
  const ae = []; const phi = [];
  if (!s.trim()) return { ae, phi };
  const cleaned = s.replace(BUSINESS_PHRASES, ' ');
  for (const [label, re] of AE_STRONG) if (re.test(cleaned)) ae.push(label);
  if (AE_CONTEXT.test(cleaned)) for (const [label, re] of AE_WEAK) if (re.test(cleaned) && !ae.includes(label)) ae.push(label);
  for (const [label, re] of PHI) if (re.test(s)) phi.push(label);
  for (const m of s.matchAll(PATIENT_NAME)) {
    if (!NOT_NAMES.has(m[1].toLowerCase())) { phi.push('patient name'); break; }
  }
  return { ae, phi };
}

// Free-text fields of a form (textareas) screened together. Returns null when nothing matches,
// else { ae: [...], phi: [...], fields: [...], at } (labels only, never the matched text).
export function screenSubmission(formType, data) {
  const fields = Object.entries(FORMS[formType]?.fields || {}).filter(([, f]) => f.type === 'textarea').map(([k]) => k);
  if (!fields.includes('message') && typeof data?.message === 'string') fields.push('message');
  const ae = new Set(); const phi = new Set(); const hit = [];
  for (const k of fields) {
    const v = data?.[k];
    if (typeof v !== 'string' || !v.trim()) continue;
    const r = screenText(v);
    if (r.ae.length || r.phi.length) { hit.push(k); r.ae.forEach((x) => ae.add(x)); r.phi.forEach((x) => phi.add(x)); }
  }
  return hit.length ? { ae: [...ae], phi: [...phi], fields: hit } : null;
}
export const screeningSummary = (s) => [s?.ae?.length ? `possible adverse event (${s.ae.join(', ')})` : '', s?.phi?.length ? `possible health data (${s.phi.join(', ')})` : ''].filter(Boolean).join('; ');
export const MASKED_TEXT = '[Hidden: may contain adverse-event or health information. Open the lead in the admin to review it.]';
// The lead's free text with sensitive fields masked (CSV, lists).
export function maskedData(lead) {
  if (!lead?.sensitive) return lead?.data || {};
  const fields = lead.screening?.fields?.length ? lead.screening.fields : ['message'];
  const out = { ...lead.data };
  for (const k of fields) if (out[k]) out[k] = MASKED_TEXT;
  return out;
}

// ---------------------------------------------------------------- data subject requests
export const DSAR_DUE_DAYS = 30;
export const dsarReference = (t = Date.now()) => `DSR-${new Date(t).toISOString().slice(2, 10).replace(/-/g, '')}-${randomBytes(2).toString('hex').toUpperCase()}`;
const EVENTS_NOTE = 'Analytics events (events.jsonl) carry no name, email, IP address or identifier, so none can be linked to a person.';
const partnerPublic = (p) => { if (!p) return null; const { password_hash, ...rest } = p; return rest; };

// Everything held about one address.
export function findSubject(repo, secret, email, { dataDir = null } = {}) {
  const e = normEmail(email);
  const h = emailHash(secret, e);
  const leads = repo.leads.byEmail(e);
  const partner = partnerPublic(repo.partners.byUsername(e));
  return {
    email: e, emailHash: h,
    leads,
    consent: repo.consent.forHash(h),
    outbox: repo.outbox.forSubject(leads.map((l) => l.reference), e),
    partner,
    accessLog: partner ? repo.accessLog.list({ partnerId: partner.id, limit: 100000 }) : [],
    tombstoned: repo.tombstones.has(h),
    archived: archivedFor(dataDir, e, leads.map((l) => l.reference)),
    dataDir,
    events: EVENTS_NOTE,
  };
}
export const subjectCounts = (f) => ({ leads: f.leads.length, consent: f.consent.length, outbox: f.outbox.length, partner: f.partner ? 1 : 0, accessLog: f.accessLog.length, archived: (f.archived || []).reduce((n, a) => n + a.records.length, 0), onHold: f.leads.filter((l) => l.legalHold).length });

// The JSON export handed to the person (Art. 15 / 20): every field, including consent times, browser and referrer.
export function subjectExport(found, request, { generatedBy = null, now = Date.now() } = {}) {
  const iso = (t) => (t ? new Date(Number(t)).toISOString() : null);
  return {
    request: request ? { reference: request.reference, type: request.type, received: iso(request.received_at) } : null,
    generatedAt: iso(now), generatedBy,
    controller: 'Omnichannel Marketing & Media Operations, a practice of Indegene',
    subject: { email: found.email },
    leads: found.leads.map((l) => ({ reference: l.reference, receivedAt: l.receivedAt, form: l.formType, route: l.route.replace(/^review:(?:pv:)?/, ''), grade: l.grade, score: l.score, data: l.data, consent: l.consent, source: l.source, status: l.status, legalHold: l.legalHold })),
    consentLedger: found.consent.map((c) => ({ type: c.consent_type, action: c.action, textVersion: c.text_version, source: c.source, lead: c.lead_ref, at: iso(c.created_at) })),
    alertEmails: found.outbox.map((o) => ({ kind: o.kind, subject: o.subject, status: o.status, at: iso(o.created_at), note: 'Internal alert to the shared inbox; contains the reference only.' })),
    partnerAccount: found.partner ? { name: found.partner.name, organisation: found.partner.organisation, username: found.partner.username, active: !!found.partner.active, created: iso(found.partner.created_at), lastSignIn: iso(found.partner.last_login_at), expires: iso(found.partner.expires_at) } : null,
    partnerAccessLog: found.accessLog.map((a) => ({ action: a.action, resource: a.resource_title, ip: a.ip, browser: a.ua, at: iso(a.at) })),
    analyticsEvents: found.events,
    legacyImportArchive: (found.archived || []).map((a) => ({ file: a.file, kind: a.kind === 'leads-imported' ? 'imported lead records' : 'old alert notes', records: a.records })),
    backups: 'Backups made before an erasure keep the data until they age out (never longer than the lead retention period).',
  };
}

// Erase everything about the person (hard delete), keep a hashed tombstone, audit with the request reference.
// Leads on legal hold are not deleted (reported back). Returns the counts.
export function eraseSubject(repo, secret, found, { requestRef, userId = null, dataDir = found.dataDir ?? null } = {}) {
  const result = repo.tx(() => {
    const held = found.leads.filter((l) => l.legalHold).map((l) => l.reference);
    let leads = 0;
    for (const l of found.leads) if (!l.legalHold && repo.leads.delete(l.id)) leads++;
    const outbox = repo.outbox.deleteIds(found.outbox.filter((o) => !held.includes(o.ref)).map((o) => o.id));
    const consent = repo.consent.deleteForHash(found.emailHash);
    let partner = 0; let accessLog = 0; let auditScrubbed = 0;
    if (found.partner) {
      accessLog = repo.accessLog.deleteForPartner(found.partner.id);
      auditScrubbed = repo.audit.scrubEntity('partner', found.partner.username, { replaceId: `erased:${requestRef}` });
      partner = repo.partners.delete(found.partner.id) ? 1 : 0;
    }
    repo.tombstones.add(found.emailHash, requestRef);
    // Every deleted reference is tombstoned too, so a changed legacy file cannot bring a lead back.
    tombstoneLeadRefs(repo, secret, found.leads.filter((l) => !l.legalHold).map((l) => l.reference), `erased:${requestRef}`);
    const exportSearches = redactExportSearches(repo);
    // Legacy import archive (backups/*.jsonl.bak): rewritten without the person's lines.
    const archived = purgeArchivesFor(dataDir, found.email, found.leads.filter((l) => !l.legalHold).map((l) => l.reference));
    const r = { leads, archived, exportSearchesRedacted: exportSearches, leadReferences: found.leads.filter((l) => !l.legalHold).map((l) => l.reference), heldOnLegalHold: held, outbox, consent, partner, accessLog, auditScrubbed };
    repo.audit.add({ userId, action: 'dsar.erase', entityType: 'dsar', entityId: requestRef, diff: r });
    return r;
  });
  // Deleted pages are zeroed (secure_delete); fold the WAL back so no copy lingers there either.
  try { repo.db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch { /* busy: the next checkpoint does it */ }
  return result;
}
