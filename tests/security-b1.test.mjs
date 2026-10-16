// Final round, Squad B1 (security and privacy): production secrets, the email download gate, preview
// isolation, Trusted Types (report-only), erasure completeness (legacy archive, export audit, delete
// tombstones), safety review / forward state on flagged leads, and Global Privacy Control.
//   node --test tests/security-b1.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { createServer, request } from 'node:http';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { hashPassword } from '../server/auth.mjs';
import { openDb } from '../server/db.mjs';
import { checkProductionSecrets, assertProductionSecrets, secretProblem } from '../server/runtime-check.mjs';
import { importLeadsJsonl, runRetention } from '../server/lead-store.mjs';
import { privacySecret, findSubject, subjectExport, eraseSubject, referenceHash, exportAuditFilters, redactExportSearches } from '../server/privacy.mjs';
import { SECURITY_HEADERS } from '../server/security-headers.mjs';
import { ADMIN_HEADERS } from '../server/admin-http.mjs';

const call = (port, path, { method = 'GET', headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const req = request({ host: '127.0.0.1', port, path, method, headers, agent: false }, (res) => { const chunks = []; res.on('data', (c) => chunks.push(c)); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') })); });
  req.on('error', reject);
  if (body) req.write(body);
  req.end();
});
const cookieOf = (r, name) => [].concat(r.headers['set-cookie'] || []).map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`));
const form = (o) => new URLSearchParams(o).toString();
const FORM = { 'content-type': 'application/x-www-form-urlencoded' };
const GOOD = { a: 'Qm9vdHN0cmFwLXNlY3JldC1vbmUtMTIzNDU2Nzg5MA', b: 'U2Vjb25kLWtleS1mb3ItcGFydG5lcnMtOTg3NjU0MzIx', c: 'VGhpcmQta2V5LWZvci1kb3dubG9hZHMtNTU1NTU1NTU1' };

async function site(extra = {}, { legacy = null } = {}) {
  const { createHandler } = await import('../server/server.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'ommo-b1-site-'));
  const data = mkdtempSync(join(tmpdir(), 'ommo-b1-data-'));
  writeFileSync(join(dir, 'index.html'), '<h1>home</h1>'); writeFileSync(join(dir, '404.html'), 'missing page');
  mkdirSync(join(dir, 'private', 'downloads'), { recursive: true });
  writeFileSync(join(dir, 'private', 'downloads', 'case-study-compendium.pdf'), '%PDF-1.4 test');
  if (legacy) writeFileSync(join(data, 'leads.jsonl'), legacy);
  const logs = [];
  const log = { log: (m) => logs.push(String(m)), error: (m) => logs.push(String(m?.stack || m)), warn: (m) => logs.push(String(m)) };
  const handler = createHandler({ dist: dir, privateDir: join(dir, 'private'), dataDir: data, secret: GOOD.c, log, publicBaseUrl: 'https://site.example', ...extra });
  const repo = handler.backend().repo;
  repo.users.create({ email: 'admin@ommo.local', name: 'Admin', passwordHash: await hashPassword('the right password'), mustChangePassword: false });
  const server = createServer(handler);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const consent = () => repo.content.get('site').published.consentText.version;
  const solve = async () => { const r = await call(port, '/api/pow?for=lead'); const j = JSON.parse(r.body); return handler.verifierPow().solve(j.challenge); };
  const lead = async (fields = {}) => call(port, '/api/leads', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ formType: 'expert', fullName: 'Jo Buyer', email: 'jo@pharma.example', company: 'Pharma Co', role: 'director', topic: 'campaign-operations', message: 'Hello', privacy: true, privacyVersion: consent(), fillMs: 9000, pow: await solve(), ...fields }) });
  const signIn = async (email) => {
    const g = await call(port, '/admin/login');
    const token = /name="_login" value="([^"]+)"/.exec(g.body)[1];
    const r = await call(port, '/admin/login', { method: 'POST', headers: { ...FORM, cookie: cookieOf(g, 'ommo_login') }, body: form({ _login: token, email, password: 'the right password' }) });
    const c = cookieOf(r, 'ommo_admin');
    const d = await call(port, '/admin', { headers: { cookie: c } });
    return { c, csrf: /name="_csrf" value="([^"]+)"/.exec(d.body)?.[1] };
  };
  const close = async () => { await new Promise((r) => server.close(r)); handler.close(); rmSync(dir, { recursive: true, force: true }); rmSync(data, { recursive: true, force: true }); };
  return { handler, repo, port, lead, signIn, close, logs, dir, data };
}

// ---------------------------------------------------------------- 1. production secrets
test('production secrets: missing, short, repetitive, placeholder or reused secrets are refused; dev is unaffected', () => {
  assert.match(checkProductionSecrets({}).join('\n'), /ADMIN_SESSION_SECRET is not set/);
  assert.equal(secretProblem('short'), 'is shorter than 32 characters');
  assert.match(secretProblem('a'.repeat(40)), /repetitive/);
  assert.match(secretProblem('change-me-to-a-long-random-value-0123456789'), /placeholder/);
  assert.deepEqual(checkProductionSecrets({ DOWNLOAD_SECRET: GOOD.c, ADMIN_SESSION_SECRET: GOOD.a, PARTNER_SESSION_SECRET: GOOD.b }), []);
  assert.match(checkProductionSecrets({ DOWNLOAD_SECRET: GOOD.c, ADMIN_SESSION_SECRET: GOOD.a, PARTNER_SESSION_SECRET: GOOD.a }).join(), /must all be different/);
  let code = null; const errs = [];
  assertProductionSecrets({ env: { NODE_ENV: 'production', DOWNLOAD_SECRET: GOOD.c }, exit: (c) => { code = c; }, log: { error: (m) => errs.push(m) } });
  assert.equal(code, 1); assert.ok(errs.some((e) => /Refusing to start/.test(e)));
  code = null;
  assert.deepEqual(assertProductionSecrets({ env: {}, exit: (c) => { code = c; } }), []);
  assert.equal(code, null, 'development keeps the generated fallbacks');
});

// ---------------------------------------------------------------- 2. download gate
test('download gate: the signed link is emailed (outbox), never returned; the emailed link works', async () => {
  const s = await site();
  try {
    const r = await s.lead({ formType: 'download', asset: 'case-study-compendium', email: 'reader@pharma.example', message: undefined, topic: undefined, role: undefined, fullName: undefined });
    assert.equal(r.status, 200, r.body);
    const body = JSON.parse(r.body);
    assert.equal(body.emailed, true);
    assert.ok(!('download' in body) && !/api\/download/.test(r.body), 'no link in the response');
    await s.handler.backend().leadStore.flush();
    const row = s.repo.outbox.list(10).find((o) => o.kind === 'download_link');
    assert.ok(row, 'outbox row'); assert.equal(row.to_addr, 'reader@pharma.example'); assert.equal(row.ref, body.reference);
    const link = /https:\/\/site\.example(\/api\/download\/\S+)/.exec(row.body)[1];
    const ok = await call(s.port, link);
    assert.equal(ok.status, 200); assert.equal(ok.headers['content-type'], 'application/pdf');
    const exp = Number(new URL(link, 'http://x').searchParams.get('exp'));
    assert.ok(exp - Date.now() > 71 * 3600 * 1000, 'link valid about 72 hours');
    assert.equal((await call(s.port, link.replace(/sig=[^&]+/, 'sig=bad'))).status, 403);
  } finally { await s.close(); }
});

// ---------------------------------------------------------------- 3. preview isolation
test('preview: served under /preview/<token>/ with a sandboxed CSP, no admin cookie needed, ends at sign-out', async () => {
  const s = await site();
  try {
    const prev = join(s.data, 'preview', 'site');
    mkdirSync(join(prev, 'about'), { recursive: true });
    writeFileSync(join(prev, 'about', 'index.html'), '<html><head></head><body><a href="/contact/">c</a><script src="/assets/x.js"></script></body></html>');
    writeFileSync(join(prev, '404.html'), 'nf');
    assert.equal((await call(s.port, '/admin/preview/about/')).status, 404, 'anonymous: 404');
    const ad = await s.signIn('admin@ommo.local');
    const r = await call(s.port, '/admin/preview/about/', { headers: { cookie: ad.c } });
    assert.equal(r.status, 303);
    const loc = r.headers.location; assert.match(loc, /^\/preview\/[A-Za-z0-9_-]{32}\/about\/$/);
    const p = await call(s.port, loc);   // no cookie at all
    assert.equal(p.status, 200);
    assert.match(p.headers['content-security-policy'], /sandbox allow-scripts/);
    assert.ok(!/allow-same-origin/.test(p.headers['content-security-policy']));
    assert.equal(p.headers['referrer-policy'], 'no-referrer');
    const root = loc.slice(0, loc.indexOf('/about/'));
    assert.ok(p.body.includes(`href="${root}/contact/"`) && p.body.includes(`src="${root}/assets/x.js"`) && p.body.includes(`${root}/__preview.css`), 'links stay in the token path');
    assert.equal((await call(s.port, `${root}/__preview.css`)).status, 200);
    assert.equal((await call(s.port, '/preview/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/about/')).status, 404, 'unknown token');
    await call(s.port, '/admin/logout', { method: 'POST', headers: { ...FORM, cookie: ad.c }, body: form({ _csrf: ad.csrf }) });
    assert.equal((await call(s.port, loc)).status, 404, 'token ends with the session');
  } finally { await s.close(); }
});

// ---------------------------------------------------------------- 4. trusted types
test('Trusted Types: report-only on the public site and the admin, reports to /api/csp-report', () => {
  for (const h of [SECURITY_HEADERS, ADMIN_HEADERS]) {
    assert.match(h['Content-Security-Policy-Report-Only'], /require-trusted-types-for 'script'/);
    assert.match(h['Content-Security-Policy-Report-Only'], /report-uri \/api\/csp-report/);
  }
});

// ---------------------------------------------------------------- 5. erasure completeness
const legacyLine = (o) => JSON.stringify({ id: o.id, reference: o.ref, formType: 'expert', route: 'practice:campaign-operations', receivedAt: new Date().toISOString(), data: { email: o.email, fullName: 'Legacy', company: 'Co', message: 'hi' }, consent: { privacy: { given: true, version: 'v', at: new Date().toISOString() } } });

test('erasure: DSAR erase purges the legacy import archive; the export lists it; other people stay', async () => {
  const data = mkdtempSync(join(tmpdir(), 'ommo-b1-arch-'));
  try {
    const repo = openDb({ dataDir: data });
    writeFileSync(join(data, 'leads.jsonl'), [legacyLine({ id: 'a1', ref: 'IND-LEG-A1', email: 'gone@pharma.example' }), legacyLine({ id: 'b1', ref: 'IND-LEG-B1', email: 'stay@pharma.example' })].join('\n') + '\n');
    writeFileSync(join(data, 'notifications.jsonl'), JSON.stringify({ reference: 'IND-LEG-A1', subject: 'lead from Co' }) + '\n' + JSON.stringify({ reference: 'IND-LEG-B1', subject: 'lead from Other' }) + '\n');
    assert.equal(importLeadsJsonl(repo, data).imported, 2);
    const secret = privacySecret(repo);
    const found = findSubject(repo, secret, 'GONE@pharma.example', { dataDir: data });
    assert.equal(found.archived.reduce((n, a) => n + a.records.length, 0), 2, 'lead line + its notification line');
    assert.equal(subjectExport(found, null).legacyImportArchive.length, 2);
    const r = eraseSubject(repo, secret, found, { requestRef: 'DSR-X' });
    assert.equal(r.archived, 2);
    const dir = join(data, 'backups');
    const all = readdirSync(dir).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    assert.ok(!all.includes('gone@pharma.example') && !all.includes('IND-LEG-A1'), 'archive purged');
    assert.ok(all.includes('stay@pharma.example') && all.includes('IND-LEG-B1'), 'others kept');
    assert.ok(repo.tombstones.has(referenceHash(secret, 'IND-LEG-A1')));
    repo.close();
  } finally { rmSync(data, { recursive: true, force: true }); }
});

test('erasure: a plain Delete is final, a changed legacy file does not re-import it (tombstone by reference)', async () => {
  const lines = [legacyLine({ id: 'c1c1c1c1c1c1c1c1', ref: 'IND-LEG-C1', email: 'del@pharma.example' }), legacyLine({ id: 'd1d1d1d1d1d1d1d1', ref: 'IND-LEG-D1', email: 'other@pharma.example' })];
  const s = await site({}, { legacy: lines.join('\n') + '\n' });
  try {
    const l = s.repo.leads.byReference('IND-LEG-C1');
    assert.ok(l, 'imported at start-up');
    const ad = await s.signIn('admin@ommo.local');
    const d = await call(s.port, `/admin/leads/${l.id}/delete`, { method: 'POST', headers: { ...FORM, cookie: ad.c }, body: form({ _csrf: ad.csrf }) });
    assert.equal(d.status, 303);
    assert.ok(s.repo.tombstones.has(referenceHash(privacySecret(s.repo), 'IND-LEG-C1')));
    // A changed copy (new hash) with the deleted lead and one new lead.
    writeFileSync(join(s.data, 'leads.jsonl'), '\n' + lines[0] + '\n' + legacyLine({ id: 'e1e1e1e1e1e1e1e1', ref: 'IND-LEG-E1', email: 'new@pharma.example' }) + '\n');
    const r = importLeadsJsonl(s.repo, s.data);
    assert.equal(r.imported, 1); assert.equal(r.deleted, 1);
    assert.equal(s.repo.leads.byReference('IND-LEG-C1'), null, 'deleted lead stays deleted');
    assert.ok(s.repo.leads.byReference('IND-LEG-E1'));
    // Retention deletes are final too.
    s.repo.db.prepare("UPDATE leads SET created_at = 0 WHERE reference = 'IND-LEG-D1'").run();
    runRetention(s.repo, { dataDir: s.data });
    assert.ok(s.repo.tombstones.has(referenceHash(privacySecret(s.repo), 'IND-LEG-D1')));
  } finally { await s.close(); }
});

test('erasure: the email searched in a filtered CSV export is not stored in the audit log; old rows are redacted', async () => {
  const s = await site();
  try {
    const ad = await s.signIn('admin@ommo.local');
    const r = await call(s.port, '/admin/leads.csv?q=secret.person%40pharma.example&form=expert', { headers: { cookie: ad.c } });
    assert.equal(r.status, 200);
    const rows = JSON.stringify(s.repo.db.prepare("SELECT * FROM audit_log WHERE action = 'leads.export'").all());
    assert.ok(!rows.includes('secret.person') && !rows.includes('secret.person%40'), rows);
    assert.match(rows, /search redacted/); assert.match(rows, /expert/);
    assert.deepEqual(exportAuditFilters({ q: 'x@y.z', form: 'expert', status: '' }), { q: '[search redacted]', form: 'expert' });
    s.repo.audit.add({ action: 'leads.export', entityType: 'leads', entityId: 'q=old%40pharma.example&status=new' });
    assert.equal(redactExportSearches(s.repo), 1);
    assert.ok(!JSON.stringify(s.repo.db.prepare('SELECT entity_id FROM audit_log').all()).includes('old%40'));
  } finally { await s.close(); }
});

// ---------------------------------------------------------------- 6. adverse-event review and forward
test('possible adverse event: review and forward are recorded on the lead and in the audit log; recipient is a setting', async () => {
  const s = await site();
  try {
    s.repo.settings.set('lead_alert_to', 'inbox@example.com');
    const r = await s.lead({ message: 'My mother had a bad side effect after her second dose.' });
    const ref = JSON.parse(r.body).reference;
    const l = s.repo.leads.byReference(ref);
    assert.ok(l.sensitive);
    const ad = await s.signIn('admin@ommo.local');
    let page = await call(s.port, `/admin/leads/${l.id}`, { headers: { cookie: ad.c } });
    assert.match(page.body, /Not reviewed yet/); assert.match(page.body, /Forward to inbox@example\.com/);
    await call(s.port, '/admin/settings', { method: 'POST', headers: { ...FORM, cookie: ad.c }, body: form({ _csrf: ad.csrf, alert: 'inbox@example.com', pv: 'safety@example.com' }) });
    assert.equal(s.repo.settings.get('pv_review_to'), 'safety@example.com');
    let p = await call(s.port, `/admin/leads/${l.id}/pv`, { method: 'POST', headers: { ...FORM, cookie: ad.c }, body: form({ _csrf: ad.csrf, pv: 'possible_ae' }) });
    assert.equal(p.status, 303);
    p = await call(s.port, `/admin/leads/${l.id}/pv`, { method: 'POST', headers: { ...FORM, cookie: ad.c }, body: form({ _csrf: ad.csrf, pv: 'forward' }) });
    assert.equal(p.status, 303);
    const after = s.repo.leads.get(l.id).screening.review;
    assert.equal(after.outcome, 'possible_ae'); assert.ok(after.reviewedAt); assert.equal(after.reviewedBy, 'admin@ommo.local');
    assert.equal(after.forwards.length, 1); assert.equal(after.forwards[0].to, 'safety@example.com');
    const audit = s.repo.db.prepare("SELECT action, diff_json FROM audit_log WHERE action LIKE 'lead.pv_%' ORDER BY id").all();
    assert.deepEqual(audit.map((a) => a.action), ['lead.pv_review', 'lead.pv_forward']);
    const fwd = s.repo.outbox.list(20).find((o) => o.kind === 'pv_forward');
    assert.equal(fwd.to_addr, 'safety@example.com');
    assert.ok(!fwd.body.includes('side effect') && !fwd.body.includes('jo@pharma.example'), 'no message or contact details in the forward');
    page = await call(s.port, `/admin/leads/${l.id}`, { headers: { cookie: ad.c } });
    assert.match(page.body, /Reviewed: possible adverse event/); assert.match(page.body, /to safety@example\.com by admin@ommo\.local/);
    const list = await call(s.port, '/admin/leads?queue=pv', { headers: { cookie: ad.c } });
    assert.match(list.body, /Reviewed, forwarded/);
  } finally { await s.close(); }
});

// ---------------------------------------------------------------- 7. GPC
test('Global Privacy Control: Sec-GPC: 1 events are not recorded; analytics.js treats GPC as denied', async () => {
  const s = await site();
  try {
    const ev = JSON.stringify({ events: [{ event: 'page_view', page: '/' }] });
    const r = await call(s.port, '/api/events', { method: 'POST', headers: { 'content-type': 'application/json', 'sec-gpc': '1' }, body: ev });
    assert.equal(r.status, 204);
    assert.ok(!existsSync(join(s.data, 'events.jsonl')), 'nothing stored under GPC');
    await call(s.port, '/api/events', { method: 'POST', headers: { 'content-type': 'application/json' }, body: ev });
    assert.ok(existsSync(join(s.data, 'events.jsonl')), 'stored without GPC');
  } finally { await s.close(); }
  const js = readFileSync(new URL('../src/assets/js/analytics.js', import.meta.url), 'utf8');
  assert.match(js, /navigator\.globalPrivacyControl === true/);
  assert.match(js, /if \(gpc\) return 'denied'/);
});
