// Privacy re-audit (05), part 2: store-level checks on the PRIVATE throwaway DATA_DIR only.
// Usage: node docs/reaudit-2026-10/scripts/privacy-reaudit-db.mjs <base> <dataDir> <adminEmail> <adminPassword>
import { writeFileSync, readFileSync, existsSync, readdirSync, copyFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { openDb } from '../../../server/db.mjs';
import { importLeadsJsonl, runRetention } from '../../../server/lead-store.mjs';
import { privacySecret, emailHash, unsubscribeToken, canSendMarketing, findSubject, eraseSubject } from '../../../server/privacy.mjs';

const [BASE, DATA, EMAIL, PW] = process.argv.slice(2);
const R = {};
const DAY = 86400000;
const repo = openDb({ dataDir: DATA });
const secret = privacySecret(repo);
const subj = 'dsar.subject@audit-pharma.example';

// ---- A. Erased subject: what is left anywhere?
const h = emailHash(secret, subj);
const auditHits = repo.db.prepare("SELECT action, entity_id, diff_json FROM audit_log WHERE lower(coalesce(entity_id,'') || coalesce(diff_json,'')) LIKE '%dsar.subject%'").all();
R.erased = {
  leadsLeft: repo.db.prepare("SELECT COUNT(*) n FROM leads WHERE lower(email) = ?").get(subj)?.n ?? repo.leads.byEmail(subj).length,
  ledgerLeft: repo.consent.forHash(h).length,
  tombstone: repo.tombstones.has(h),
  dsarRows: repo.db.prepare('SELECT reference, type, status, email, notes FROM dsar_requests').all(),
  auditHits: auditHits.map((a) => a.action),
  outboxLeft: repo.db.prepare("SELECT COUNT(*) n FROM outbox WHERE body LIKE '%0BC65E%' OR body LIKE '%0202C6%'").get().n,
  canSendMarketing: canSendMarketing(repo, secret, subj),
  secureDelete: repo.db.prepare('PRAGMA secure_delete').get(),
};
repo.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
const rawHit = (f) => existsSync(f) && readFileSync(f).includes(Buffer.from('dsar.subject@audit-pharma.example'));
R.erased.rawBytes = { db: rawHit(join(DATA, 'oco.db')), wal: rawHit(join(DATA, 'oco.db-wal')) };
R.erased.secondLookupTombstoned = findSubject(repo, secret, subj).tombstoned;

// ---- B. Filtered CSV export before erasure: does the address linger in the audit log?
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await browser.newContext(); const page = await ctx.newPage();
await page.goto(BASE + '/admin/login'); await page.fill('#email', EMAIL); await page.fill('#password', PW);
await page.click('form:has(#email) button[type=submit]'); await page.waitForLoadState('networkidle');
const subj2 = 'aestrong@audit-pharma.example';
await ctx.request.get(BASE + '/admin/leads.csv?q=' + encodeURIComponent(subj2));
await page.goto(BASE + '/admin/leads?q=' + encodeURIComponent(subj2));
// Single-lead delete via the admin UI (no DSAR): the legacy imported "Legacy Bob"
const bob = repo.leads.byReference('IND-250101-BBBB02');
R.legacyBobBeforeDelete = { present: !!bob, sensitive: !!bob?.sensitive, route: bob?.route };
if (bob) {
  await page.goto(BASE + '/admin/leads/' + bob.id);
  const del = await page.$('form[action$="/delete"] button');
  if (del) { page.once('dialog', (d) => d.accept()); await del.click(); await page.waitForLoadState('networkidle'); }
  const conf = await page.$('form[action$="/delete"] button:has-text("Yes")'); if (conf) { await conf.click(); await page.waitForLoadState('networkidle'); }
}
await browser.close();
R.legacyBobAfterUiDelete = !!repo.leads.byReference('IND-250101-BBBB02');
// Erase subj2 through the same function the DSAR screen uses
const f2 = findSubject(repo, secret, subj2);
const er2 = eraseSubject(repo, secret, f2, { requestRef: 'DSR-AUDIT-2' });
R.erase2 = { leads: er2.leads, auditStillHasAddress: repo.db.prepare("SELECT action, entity_id FROM audit_log WHERE lower(coalesce(entity_id,'') || coalesce(diff_json,'')) LIKE '%aestrong%'").all() };

// ---- C. Legacy leads.jsonl: erase Alice (DSAR), Bob was single-deleted above; then bring the file back.
const alice = 'legacy.alice@pharma-test.example';
eraseSubject(repo, secret, findSubject(repo, secret, alice), { requestRef: 'DSR-AUDIT-ALICE' });
const bdir = join(DATA, 'backups');
const bak = readdirSync(bdir).find((n) => n.startsWith('leads-imported-'));
copyFileSync(join(bdir, bak), join(DATA, 'leads.jsonl'));
R.reimportSameFile = importLeadsJsonl(repo, DATA);
R.afterSameFile = { alice: repo.leads.byEmail(alice).length, bob: !!repo.leads.byReference('IND-250101-BBBB02') };
// A changed copy (different hash): e.g. an export re-saved by an editor, or a CRM_ADAPTER=jsonl file
const text = readFileSync(join(bdir, bak), 'utf8');
writeFileSync(join(DATA, 'leads.jsonl'), text.split('\n').filter(Boolean).reverse().join('\n') + '\n');
R.reimportChangedFile = importLeadsJsonl(repo, DATA);
R.afterChangedFile = { alice: repo.leads.byEmail(alice).length, bob: !!repo.leads.byReference('IND-250101-BBBB02') };
R.leadsJsonlLeftInDataDir = existsSync(join(DATA, 'leads.jsonl'));

// ---- D. Unsubscribe
const usub = 'unsub.subject@audit-pharma.example';
const tok = unsubscribeToken(secret, usub);
const before = canSendMarketing(repo, secret, usub);
const g = await fetch(`${BASE}/api/unsubscribe?token=${tok}`);
const gBody = await g.text();
const afterGet = canSendMarketing(repo, secret, usub);
const bad = await fetch(`${BASE}/api/unsubscribe?token=${tok.slice(0, -2)}xx`);
const p = await fetch(`${BASE}/api/unsubscribe`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `token=${tok}` });
const afterPost = canSendMarketing(repo, secret, usub);
const oneClick = await fetch(`${BASE}/api/unsubscribe?token=${unsubscribeToken(secret, 'nobody@audit-pharma.example')}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'List-Unsubscribe=One-Click' });
R.unsubscribe = {
  canSendBefore: before, getStatus: g.status, getHasButton: /<button type="submit">Unsubscribe/.test(gBody), canSendAfterGet: afterGet,
  headers: { cache: g.headers.get('cache-control'), robots: g.headers.get('x-robots-tag'), referrer: g.headers.get('referrer-policy') },
  tamperedStatus: bad.status, postStatus: p.status, canSendAfterPost: afterPost, oneClickStatus: oneClick.status,
  ledger: repo.consent.forHash(emailHash(secret, usub)).map((c) => `${c.consent_type}:${c.action}`),
  addressInUrl: tok.includes('@'),
  reOptInAfterErasure: (() => { repo.consent.add({ emailHash: h, type: 'marketing', version: 'x', action: 'given', source: 'form:test' }); const v = canSendMarketing(repo, secret, subj); repo.consent.deleteForHash(h); return v; })(),
};

// ---- E. Retention across stores (rows back-dated, real "now")
const now = Date.now();
const old = now - 500 * DAY;
appendFileSync(join(DATA, 'events.jsonl'), JSON.stringify({ event: 'page_view', page: '/', ts: new Date(old).toISOString() }) + '\n' + JSON.stringify({ event: 'page_view', page: '/', ts: new Date(now).toISOString() }) + '\n');
repo.db.prepare('INSERT INTO partner_access_log (partner_id, resource_id, action, ip, ua, at) VALUES (NULL, NULL, ?, ?, ?, ?)').run('signin', '203.0.113.9', 'UA-old', old);
repo.db.prepare('INSERT INTO partner_access_log (partner_id, resource_id, action, ip, ua, at) VALUES (NULL, NULL, ?, ?, ?, ?)').run('signin', '203.0.113.10', 'UA-new', now);
repo.db.prepare('INSERT INTO audit_log (user_id, action, entity_type, entity_id, diff_json, created_at) VALUES (NULL, ?, ?, ?, ?, ?)').run('login.success', 'user', '1', JSON.stringify({ ip: '203.0.113.9' }), old);
repo.db.prepare('INSERT INTO audit_log (user_id, action, entity_type, entity_id, diff_json, created_at) VALUES (NULL, ?, ?, ?, ?, ?)').run('login.failed', 'ip', '203.0.113.9', null, old);
repo.db.prepare('INSERT INTO audit_log (user_id, action, entity_type, entity_id, diff_json, created_at) VALUES (NULL, ?, ?, ?, ?, ?)').run('partner.delete', 'partner', 'old.partner@x.example', JSON.stringify({ name: 'Old Partner', organisation: 'Old Org' }), old);
repo.db.prepare("INSERT INTO outbox (kind, to_addr, subject, body, ref, status, created_at) VALUES ('lead_alert', NULL, 's', 'b', 'IND-OLD', 'no_recipient', ?)").run(old);
// an old lead (and one on legal hold)
const mk = (id, ref, hold) => repo.leads.insert({ id, reference: ref, receivedAt: new Date(old).toISOString(), formType: 'expert', route: 'practice:general', score: 1, grade: 'C', data: { fullName: 'Old Lead', email: `${id}@old.example`, company: 'Old' }, consent: { marketing: { given: true, version: 'v', at: new Date(old).toISOString() } }, source: {}, spam: {} });
mk('0ld0ld0ld0ld0001', 'IND-OLD-0001'); mk('0ld0ld0ld0ld0002', 'IND-OLD-0002');
repo.db.prepare('UPDATE leads SET created_at = ? WHERE reference LIKE ?').run(old, 'IND-OLD-%');
repo.db.prepare('UPDATE leads SET legal_hold = 1 WHERE reference = ?').run('IND-OLD-0002');
R.retention = runRetention(repo, { now, dataDir: DATA });
R.afterRetention = {
  oldLeadGone: !repo.leads.byReference('IND-OLD-0001'), heldLeadKept: !!repo.leads.byReference('IND-OLD-0002'),
  events: readFileSync(join(DATA, 'events.jsonl'), 'utf8').trim().split('\n').filter((l) => l.includes('page_view')).map((l) => JSON.parse(l).ts.slice(0, 10)),
  accessLog: repo.db.prepare('SELECT ip FROM partner_access_log').all().map((r) => r.ip),
  auditOldIp: repo.db.prepare("SELECT action, entity_id, diff_json FROM audit_log WHERE created_at = ?").all(old),
  outboxOld: repo.db.prepare("SELECT COUNT(*) n FROM outbox WHERE ref = 'IND-OLD'").get().n,
  ledgerForOldLead: repo.db.prepare("SELECT COUNT(*) n FROM consent_ledger WHERE lead_ref = 'IND-OLD-0001'").get().n,
  lastAudit: repo.db.prepare("SELECT diff_json FROM audit_log WHERE action = 'retention.run' ORDER BY id DESC LIMIT 1").get()?.diff_json?.slice(0, 400),
};
// Lead record: what is stored for source/UA
const anyLead = repo.db.prepare("SELECT source_json FROM leads WHERE source_json LIKE '%ReauditAgent%' LIMIT 1").get();
R.storedSource = anyLead?.source_json;
repo.close();
writeFileSync(join(process.cwd(), 'docs/reaudit-2026-10/scripts/privacy-reaudit-db-results.json'), JSON.stringify(R, null, 2));
console.log(JSON.stringify(R, null, 2));
