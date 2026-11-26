// Sprint 3 data protection: AE/PHI classifier, retention per store, consent ledger and unsubscribe,
// data requests (find, export, erase, tombstone), sensitive leads in the admin, notice at collection.
//   node --test tests/privacy.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer, request } from 'node:http';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { openDb } from '../server/db.mjs';
import { hashPassword } from '../server/auth.mjs';
import { mockVerifier, handleLead } from '../server/leads.mjs';
import { createLeadStore, importLeadsJsonl, runRetention, leadsCsv, DAY_MS } from '../server/lead-store.mjs';
import {
  screenText, screenSubmission, maskedData, MASKED_TEXT, purgeEvents, privacySecret, emailHash, canSendMarketing, withdrawMarketing,
  unsubscribeToken, verifyUnsubscribeToken, findSubject, subjectExport, eraseSubject, RETENTION, SENSITIVE_NOTICE,
} from '../server/privacy.mjs';
import { dueState } from '../server/admin-privacy.mjs';
import { leadForm } from '../src/templates/forms.mjs';
import { FREE_TEXT_NOTICE } from '../src/lib/form-schema.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const memRepo = () => openDb({ file: ':memory:' });
const call = (port, path, { method = 'GET', headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const req = request({ host: '127.0.0.1', port, path, method, headers, agent: false }, (res) => { let data = ''; res.on('data', (c) => { data += c; }); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data })); });
  req.on('error', reject);
  if (body) req.write(body);
  req.end();
});

// ---------------------------------------------------------------- classifier
const POSITIVES = [
  ['Patient John Doe, DOB 03/04/1961, MRN 12345, had a severe rash after taking the drug.', { ae: true, phi: true }],
  ['My mother had a bad side effect after her second dose.', { ae: true }],
  ['A colleague reported an adverse reaction to the product.', { ae: true }],
  ['He was hospitalised after the injection last week.', { ae: true }],
  ['She took two pills and had an allergic reaction.', { ae: true }],
  ['Possible overdose in a child, please advise.', { ae: true }],
  ['I am pregnant and took this medication, is it safe?', { ae: true }],
  ['I had a reaction after starting the tablets.', { ae: true }],
  ['After using the cream I developed symptoms of swelling', { ae: true }],
  ['I felt very sick after the second dose.', { ae: true }],
  ['My son vomited and felt dizzy after the vaccination.', { ae: true }],
  ['She had a headache and chest pain after taking the tablets.', { ae: true }],
  ['Date of birth: 12 March 1974, please update my records', { phi: true }],
  ['Patient: Mrs Smith needs a follow-up', { phi: true }],
  ['patient id: AB-99812 attached', { phi: true }],
  ['born on 1980-05-02 in Leeds', { phi: true }],
];
const NEGATIVES = [
  'We need help with campaign operations across five markets in 2027.',
  'Looking for support on adverse event reporting workflows in Veeva.',
  'Our side-effect data processes need automation for safety compliance.',
  'We run patient support programs and patient engagement campaigns.',
  'Patient services and HCP portals across EU markets; timing Q1 2027.',
  'We had a rash of last-minute RFP changes this quarter.',
  'Our response rates dropped; we want better reactions from HCPs to emails.',
  'Launch planned for 15/06/2027 with a budget review on 2026-11-01.',
  'Please call me about pricing.',
  'We want to reduce HCP email fatigue and improve open rates.',
  'Our dosing calculator page needs a refresh before launch.',
  '',
];
test('screening: adverse-event and health-data positives are caught', () => {
  for (const [text, want] of POSITIVES) {
    const r = screenText(text);
    if (want.ae) assert.ok(r.ae.length, `AE expected: ${text}`);
    if (want.phi) assert.ok(r.phi.length, `PHI expected: ${text}`);
  }
});
test('screening: ordinary business messages are not flagged', () => {
  for (const text of NEGATIVES) { const r = screenText(text); assert.deepEqual([r.ae, r.phi], [[], []], `false positive: ${text} -> ${JSON.stringify(r)}`); }
});
test('screening: submission level, labels only, masking', () => {
  assert.equal(screenSubmission('expert', { message: 'Campaign help please' }), null);
  const s = screenSubmission('expert', { message: 'Patient Jane Roe had a rash', company: 'rash Co' });
  assert.deepEqual(s.fields, ['message']);
  assert.ok(!JSON.stringify(s).includes('Jane'), 'screening result never holds the matched text');
  const lead = { sensitive: true, screening: s, data: { message: 'Patient Jane Roe had a rash', company: 'X' } };
  assert.equal(maskedData(lead).message, MASKED_TEXT); assert.equal(maskedData(lead).company, 'X');
  assert.equal(maskedData({ data: { message: 'hi' } }).message, 'hi');
  assert.ok(SENSITIVE_NOTICE.endsWith(FREE_TEXT_NOTICE), 'visitor notice reuses the site\'s pharmacovigilance wording');
});

// ---------------------------------------------------------------- lead pipeline
const baseLead = (over = {}) => ({ formType: 'expert', fullName: 'Ana Buyer', email: 'ana@pharma.example', company: 'Pharma', role: 'director', topic: 'campaign-operations', message: 'Need help', privacy: true, privacyVersion: 'v1', marketing: true, marketingVersion: 'v1', fillMs: 9000, ...over });
async function submit(repo, over) {
  const store = createLeadStore({ repo, log: { error() {} } });
  const r = await handleLead(baseLead(over), { adapter: store, verifier: mockVerifier, downloads: [], secret: 's', consentVersion: 'v1', userAgent: 'UA', referer: '' });
  await store.flush();
  return r;
}
test('sensitive lead: flagged, review:pv route, notice to the visitor, masked in CSV, alert marked Review without PII', async () => {
  const repo = memRepo();
  repo.settings.set('lead_alert_to', 'inbox@example.com');
  const r = await submit(repo, { message: 'Patient John Doe, DOB 03/04/1961, had a severe rash after taking the drug.' });
  assert.equal(r.status, 200); assert.equal(r.body.review, 'sensitive'); assert.equal(r.body.notice, SENSITIVE_NOTICE);
  assert.equal(r.body.route, 'practice:campaign-operations', 'public route never says review');
  const l = repo.leads.byReference(r.body.reference);
  assert.ok(l.sensitive); assert.match(l.route, /^review:pv:practice:/); assert.ok(l.screening.ae.includes('rash'));
  assert.equal(repo.leads.count({ sensitive: true }), 1);
  const csv = leadsCsv([l]);
  assert.ok(!csv.includes('John Doe') && csv.includes('Hidden: may contain'), 'message masked in CSV');
  const out = repo.outbox.list(5)[0];
  assert.match(out.subject, /^Review: possible adverse event/); assert.ok(!out.body.includes('John') && !out.body.includes('ana@'));
  const ok = await submit(repo, { message: 'Campaign operations help' });
  assert.equal(ok.body.review, undefined); assert.ok(!repo.leads.byReference(ok.body.reference).sensitive);
  repo.close();
});

// ---------------------------------------------------------------- consent ledger and unsubscribe
test('consent ledger: written with each lead, keyed by HMAC, survives lead deletion; withdrawal and suppression', async () => {
  const repo = memRepo();
  const r = await submit(repo, {});
  const secret = privacySecret(repo);
  const h = emailHash(secret, 'ANA@pharma.example ');
  const rows = repo.consent.forHash(h);
  assert.deepEqual(rows.map((x) => [x.consent_type, x.action, x.text_version, x.source]), [['privacy', 'given', 'v1', 'form:expert'], ['marketing', 'given', 'v1', 'form:expert']]);
  assert.ok(!JSON.stringify(repo.db.prepare('SELECT * FROM consent_ledger').all()).includes('ana@'), 'no address in the ledger');
  assert.ok(canSendMarketing(repo, secret, 'ana@pharma.example'));
  // Lead retention removes the lead; the ledger stays.
  repo.settings.set('lead_retention_days', '1');
  runRetention(repo, { now: Date.now() + 3 * DAY_MS });
  assert.equal(repo.leads.byReference(r.body.reference), null);
  assert.equal(repo.consent.forHash(h).length, 2, 'ledger survives lead retention');
  // Unsubscribe tokens: valid, tamper-proof, no address in the token.
  const tok = unsubscribeToken(secret, 'ana@pharma.example');
  assert.ok(!tok.includes('ana') && verifyUnsubscribeToken(secret, tok) === h);
  assert.equal(verifyUnsubscribeToken(secret, tok.slice(0, -1) + (tok.endsWith('A') ? 'B' : 'A')), null);
  assert.equal(verifyUnsubscribeToken('other-secret-other-secret-other-secret', tok), null);
  assert.ok(withdrawMarketing(repo, h)); assert.ok(!withdrawMarketing(repo, h), 'second withdrawal is a no-op');
  assert.ok(!canSendMarketing(repo, secret, 'ana@pharma.example'), 'suppressed after withdrawal');
  assert.ok(!canSendMarketing(repo, secret, 'nobody@pharma.example'), 'no opt-in: suppressed');
  repo.close();
});

// ---------------------------------------------------------------- retention
test('retention: one job covers every store, audit-logged with counts, content untouched', () => {
  const data = mkdtempSync(join(tmpdir(), 'ommo-ret-'));
  try {
    const repo = openDb({ dataDir: data, contentDir: join(ROOT, 'content') });
    const now = Date.UTC(2026, 9, 14);
    const old = now - 400 * DAY_MS;
    const contentBefore = JSON.stringify(repo.content.all());
    repo.accessLog.add({ action: 'login', ip: '10.0.0.1', ua: 'X' });
    repo.db.prepare('UPDATE partner_access_log SET at = ?').run(old);
    repo.accessLog.add({ action: 'login', ip: '10.0.0.2', ua: 'Y' });
    repo.audit.add({ action: 'login.success', entityType: 'user', entityId: 1, diff: { ip: '10.0.0.3', mfa: 'totp' } });
    repo.audit.add({ action: 'login.failed', entityType: 'ip', entityId: '10.0.0.4' });
    repo.audit.add({ action: 'partner.delete', entityType: 'partner', entityId: 'p1', diff: { name: 'Pat', organisation: 'Org' } });
    repo.db.prepare('UPDATE audit_log SET created_at = ?').run(old);
    repo.audit.add({ action: 'login.success', entityType: 'user', entityId: 1, diff: { ip: '10.0.0.9' } });
    repo.outbox.add({ kind: 'lead_alert', subject: 's', body: 'b', status: 'not_configured' });
    repo.db.prepare('UPDATE outbox SET created_at = ?').run(now - 100 * DAY_MS);
    repo.outbox.add({ kind: 'lead_alert', subject: 's2', body: 'b', status: 'not_configured' });
    const uid = repo.users.create({ email: 'a@b.c', name: 'A', passwordHash: 'x' });
    repo.sessions.create({ idHash: 'old', userId: uid, csrf: 'c', expiresAt: now - 1 });
    repo.sessions.create({ idHash: 'live', userId: uid, csrf: 'c', expiresAt: now + DAY_MS });
    writeFileSync(join(data, 'events.jsonl'), [
      { event: 'page_view', ts: new Date(now - 400 * DAY_MS).toISOString() }, { event: 'page_view', ts: new Date(now - 10 * DAY_MS).toISOString() }, 'not json',
    ].map((e) => (typeof e === 'string' ? e : JSON.stringify(e))).join('\n') + '\n');
    const r = runRetention(repo, { now, dataDir: data });
    assert.equal(r.accessLogDeleted, 1); assert.equal(r.outboxDeleted, 1); assert.equal(r.sessionsDeleted, 1); assert.equal(r.eventsDeleted, 2);
    assert.equal(r.auditAnonymized, 3);
    assert.equal(repo.db.prepare('SELECT COUNT(*) AS n FROM partner_access_log').get().n, 1);
    const audit = JSON.stringify(repo.db.prepare('SELECT * FROM audit_log').all());
    for (const s of ['10.0.0.3', '10.0.0.4', '"Pat"', 'Org']) assert.ok(!audit.includes(s), `${s} removed`);
    assert.ok(audit.includes('10.0.0.9'), 'recent addresses kept'); assert.ok(audit.includes('totp') && audit.includes('login.failed'), 'actions kept');
    assert.equal(readFileSync(join(data, 'events.jsonl'), 'utf8').trim().split('\n').length, 1);
    assert.equal(repo.sessions.get('live')?.id_hash, 'live');
    const run = repo.audit.list({ action: 'retention.run' })[0];
    assert.ok(run && JSON.parse(run.diff_json).eventsDeleted === 2, 'run audited with counts');
    assert.equal(JSON.stringify(repo.content.all()), contentBefore, 'published content untouched');
    assert.deepEqual(RETENTION.map((x) => [x.id, x.def]), [['leads', 365], ['accessLog', 365], ['auditIp', 365], ['events', 396], ['outbox', 90], ['logs', 30]]);
    assert.equal(purgeEvents(data, now + 1000 * DAY_MS), 1); assert.equal(purgeEvents(data, 0), 0);
    repo.close();
  } finally { rmSync(data, { recursive: true, force: true }); }
});

// ---------------------------------------------------------------- data requests
test('DSAR: find, export, erase with tombstone; import cannot resurrect; legal hold kept', async () => {
  const data = mkdtempSync(join(tmpdir(), 'ommo-dsar-'));
  try {
    const repo = openDb({ dataDir: data });
    const a = await submit(repo, { email: 'Erase.Me@pharma.example' });
    const b = await submit(repo, { email: 'erase.me@pharma.example', message: 'second' });
    const keep = await submit(repo, { email: 'keep@pharma.example' });
    repo.leads.update(repo.leads.byReference(b.body.reference).id, { legalHold: true });
    const pid = repo.partners.create({ name: 'Erase Me', organisation: 'Org', username: 'erase.me@pharma.example', passwordHash: 'x' });
    repo.accessLog.add({ partnerId: pid, action: 'login', ip: '1.2.3.4' });
    repo.audit.add({ action: 'partner.create', entityType: 'partner', entityId: 'erase.me@pharma.example', diff: { name: 'Erase Me', organisation: 'Org' } });
    const secret = privacySecret(repo);
    const found = findSubject(repo, secret, ' ERASE.me@pharma.example');
    assert.equal(found.leads.length, 2); assert.equal(found.consent.length, 4); assert.ok(found.partner && !('password_hash' in found.partner)); assert.equal(found.accessLog.length, 1);
    const exp = subjectExport(found, { reference: 'DSR-1', type: 'access', received_at: Date.now() });
    assert.equal(exp.leads.length, 2); assert.ok(exp.leads[0].source.userAgent === 'UA' && exp.leads[0].consent.privacy.at, 'export holds UA and consent times');
    assert.equal(exp.partnerAccessLog[0].ip, '1.2.3.4');
    const res = eraseSubject(repo, secret, found, { requestRef: 'DSR-1', userId: null });
    assert.equal(res.leads, 1); assert.deepEqual(res.heldOnLegalHold, [b.body.reference]); assert.equal(res.partner, 1); assert.equal(res.consent, 4);
    assert.equal(repo.leads.byReference(a.body.reference), null); assert.ok(repo.leads.byReference(b.body.reference), 'held lead kept');
    assert.ok(repo.leads.byReference(keep.body.reference));
    assert.ok(repo.tombstones.has(emailHash(secret, 'erase.me@pharma.example')));
    const audit = JSON.stringify(repo.db.prepare("SELECT * FROM audit_log WHERE entity_type = 'partner'").all());
    assert.ok(!audit.includes('Erase Me') && !audit.includes('erase.me@'), 'partner audit entries scrubbed');
    assert.ok(repo.audit.list({ action: 'dsar.erase' }).some((x) => x.entity_id === 'DSR-1'));
    assert.ok(!canSendMarketing(repo, secret, 'erase.me@pharma.example'), 'erased person suppressed');
    // An old import file holding the erased person is refused.
    const rec = { id: 'abababababababab', reference: 'IND-250101-ZZZZZZ', receivedAt: new Date().toISOString(), formType: 'expert', route: 'practice:general', data: { email: 'erase.me@pharma.example' }, consent: {} };
    writeFileSync(join(data, 'leads.jsonl'), `${JSON.stringify(rec)}\n`);
    const imp = importLeadsJsonl(repo, data);
    assert.equal(imp.imported, 0); assert.equal(repo.leads.byReference('IND-250101-ZZZZZZ'), null, 'tombstone blocks re-import');
    // Due-date indicator.
    const t = Date.now();
    assert.equal(dueState({ status: 'open', due_at: t + 20 * DAY_MS }, t).kind, 'ok');
    assert.equal(dueState({ status: 'open', due_at: t + 3 * DAY_MS }, t).kind, 'soon');
    assert.equal(dueState({ status: 'open', due_at: t - 2 * DAY_MS }, t).text, 'Overdue by 2 days');
    repo.close();
  } finally { rmSync(data, { recursive: true, force: true }); }
});

// ---------------------------------------------------------------- HTTP: admin screens and unsubscribe
test('HTTP: DSAR screens Admin-only, export download, erase confirm step; reveal audit-logged; unsubscribe page', async () => {
  const { createHandler } = await import('../server/server.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'ommo-site-'));
  const data = mkdtempSync(join(tmpdir(), 'ommo-priv-'));
  writeFileSync(join(dir, 'index.html'), '<h1>home</h1>'); writeFileSync(join(dir, '404.html'), 'missing');
  const handler = createHandler({ dist: dir, privateDir: join(dir, 'private'), dataDir: data, secret: 'x', verifier: mockVerifier, log: { log() {}, error() {}, warn() {} } });
  const repo = handler.backend().repo;
  const consent = repo.content.get('site').published.consentText.version;
  repo.users.create({ email: 'admin@ommo.local', name: 'Admin', passwordHash: await hashPassword('the right password'), mustChangePassword: false });
  repo.users.create({ email: 'editor@ommo.local', name: 'Editor', role: 'editor', passwordHash: await hashPassword('the right password'), mustChangePassword: false });
  const server = createServer(handler);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const cookieOf = (r, name) => [].concat(r.headers['set-cookie'] || []).map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`));
  const signIn = async (email) => {
    const g = await call(port, '/admin/login');
    const token = /name="_login" value="([^"]+)"/.exec(g.body)[1];
    const r = await call(port, '/admin/login', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: cookieOf(g, 'ommo_login') }, body: new URLSearchParams({ _login: token, email, password: 'the right password' }).toString() });
    const c = cookieOf(r, 'ommo_admin');
    const d = await call(port, '/admin', { headers: { cookie: c } });
    return { c, csrf: /name="_csrf" value="([^"]+)"/.exec(d.body)[1] };
  };
  const post = (s, path, fields) => call(port, path, { method: 'POST', headers: { cookie: s.c, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ _csrf: s.csrf, ...fields }).toString() });
  try {
    const lead = { formType: 'expert', fullName: 'Pv Person', email: 'pv@pharma.example', company: 'Pharma Co', role: 'director', topic: 'campaign-operations', message: 'My father was hospitalised after the second dose', privacy: true, privacyVersion: consent, marketing: true, marketingVersion: consent, fillMs: 9000 };
    let r = await call(port, '/api/leads', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(lead) });
    assert.equal(r.status, 200); assert.equal(JSON.parse(r.body).review, 'sensitive');
    const l = repo.leads.byReference(JSON.parse(r.body).reference);
    const ed = await signIn('editor@ommo.local');
    r = await call(port, '/admin/leads?queue=pv', { headers: { cookie: ed.c } });
    assert.ok(r.body.includes(l.reference) && r.body.includes('Possible adverse event') && !r.body.includes('My father'), 'review queue lists it, message not shown');
    r = await call(port, `/admin/leads/${l.id}`, { headers: { cookie: ed.c } });
    assert.ok(!r.body.includes('My father') && r.body.includes('Show the message'), 'detail hides the message behind a reveal');
    r = await post(ed, `/admin/leads/${l.id}/reveal`, {});
    assert.ok(r.body.includes('My father was hospitalised'));
    assert.ok(repo.audit.list({ action: 'lead.reveal' }).length === 1, 'reveal audit-logged');
    assert.equal((await call(port, '/admin/leads/requests', { headers: { cookie: ed.c } })).status, 404, 'editors cannot open data requests');
    const adm = await signIn('admin@ommo.local');
    r = await call(port, '/admin/leads/requests', { headers: { cookie: adm.c } });
    assert.equal(r.status, 200); assert.match(r.body, /Log a new request/);
    r = await post(adm, '/admin/leads/requests/new', { email: 'bad', type: 'erasure', received: '2026-10-01' });
    assert.equal(r.status, 422);
    const received = new Date().toISOString().slice(0, 10);
    r = await post(adm, '/admin/leads/requests/new', { email: 'PV@pharma.example', type: 'erasure', received, notes: 'via contact form' });
    assert.equal(r.status, 303); const reqPath = r.headers.location.split('?')[0];
    r = await call(port, reqPath, { headers: { cookie: adm.c } });
    assert.match(r.body, /Due in 30 days/); assert.match(r.body, /Consent ledger<\/th><td>2/);
    r = await call(port, `${reqPath}/export.json`, { headers: { cookie: adm.c } });
    assert.equal(r.status, 200); assert.match(r.headers['content-disposition'], /attachment; filename="DSR-/);
    assert.equal(JSON.parse(r.body).leads[0].data.message, lead.message, 'export is complete (the person gets their own message)');
    r = await post(adm, `${reqPath}/erase`, {});
    assert.match(r.body, /Yes, erase permanently/); assert.ok(repo.leads.byReference(l.reference), 'nothing erased before confirmation');
    const refMatch = /name="confirm" value="(DSR-[^"]+)"/.exec(r.body)[1];
    r = await post(adm, `${reqPath}/erase`, { confirm: refMatch });
    assert.equal(r.status, 303);
    assert.equal(repo.leads.byReference(l.reference), null);
    const dr = repo.dsar.list()[0];
    assert.equal(dr.status, 'completed'); assert.equal(dr.email, null, 'address cleared from the register'); assert.ok(dr.completed_at && dr.completed_by);
    assert.ok(repo.audit.list({ action: 'dsar.erase' }).some((x) => x.entity_id === refMatch));
    // Unsubscribe: GET confirms, POST withdraws; bad tokens refused; nothing about the address in the page.
    const secret = privacySecret(repo);
    await call(port, '/api/leads', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ ...lead, email: 'mkt@pharma.example', message: 'campaign help' }) });
    assert.ok(canSendMarketing(repo, secret, 'mkt@pharma.example'));
    const tok = unsubscribeToken(secret, 'mkt@pharma.example');
    r = await call(port, `/api/unsubscribe?token=${tok}`);
    assert.equal(r.status, 200); assert.match(r.body, /<form method="post"/); assert.ok(!r.body.includes('mkt@'));
    assert.ok(canSendMarketing(repo, secret, 'mkt@pharma.example'), 'GET alone does not unsubscribe');
    r = await call(port, '/api/unsubscribe', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `token=${tok}` });
    assert.equal(r.status, 200); assert.match(r.body, /You are unsubscribed/);
    assert.ok(!canSendMarketing(repo, secret, 'mkt@pharma.example'));
    assert.equal((await call(port, '/api/unsubscribe?token=nope')).status, 400);
    // Settings show every retention period; an invalid value is refused.
    r = await call(port, '/admin/settings', { headers: { cookie: adm.c } });
    for (const it of RETENTION) assert.ok(r.body.includes(it.label), `settings show ${it.label}`);
    r = await post(adm, '/admin/settings', { alert: '', retention: '365', ret_accessLog: '0', ret_auditIp: '365', ret_events: '396', ret_outbox: '90', ret_logs: '30' });
    assert.equal(r.status, 422);
    r = await post(adm, '/admin/settings', { alert: '', retention: '200', ret_accessLog: '180', ret_auditIp: '365', ret_events: '396', ret_outbox: '90', ret_logs: '30' });
    assert.equal(r.status, 303); assert.equal(repo.settings.get('retention_access_log_days'), '180'); assert.equal(repo.settings.get('lead_retention_days'), '200');
  } finally {
    server.close(); handler.close();
    rmSync(dir, { recursive: true, force: true }); rmSync(data, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------- notice at collection
test('forms: layered notice names the practice, purpose, grading, retention, policies and grievance route', () => {
  const site = JSON.parse(readFileSync(join(ROOT, 'content', 'site.json'), 'utf8'));
  const out = String(leadForm('expert', site));
  const notice = /<div class="form__notice"[\s\S]*?<\/div>/.exec(out)[0];
  assert.match(notice, /a practice of Indegene receives these details/);
  assert.match(notice, /grade enquiries/); assert.match(notice, /Kept for \d+ days, then deleted/);
  assert.match(notice, /href="\/cookies\/"/); assert.match(notice, /Privacy Policy/); assert.match(notice, /href="\/contact\/\?topic=other"/);
  assert.match(notice, /Data Protection Board of India/);
  assert.match(out, /data-review-notice/);
});
